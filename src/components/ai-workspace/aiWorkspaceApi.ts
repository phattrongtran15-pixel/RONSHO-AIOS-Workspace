/**
 * Real Backend Client for Domain 2 AI Workspace (:3001 / :3000 -> /api/v1/workspace/* on :8791).
 * Honors Sovereign Kill-Switch HTTP 423 (TC-06), No-AI Detection (TC-04), and Run Cancel (TC-07).
 */
import type {
  WsAgentModeSpec,
  WsChatMessage,
  WsKeySignalSummary,
  WsModeQueueItem,
  WsModelItem,
  WsPingModelResult,
  WsProjectItem,
  WsSessionItem,
  WsSessionPinInfo,
} from './aiWorkspaceTypes';

export interface WsBootstrapResult {
  online: boolean;
  killSwitchLocked: boolean;
  noAiAvailable: boolean;
  workspaces: WsProjectItem[];
  models: WsModelItem[];
  activeEpoch: string;
  errorDetail: string | null;
}

export interface WsBrainOverviewPayload {
  ok: boolean;
  key_pool?: WsKeySignalSummary;
  key_signal?: WsKeySignalSummary;
  tier_breakdown?: Record<string, number>;
  radar_schedule?: { interval_hours?: number; last_radar_utc?: string; next_radar_utc?: string };
  model_cards?: Array<{
    card_key: string;
    provider: string;
    model_id: string;
    display_name?: string;
    tier?: string;
    context_window?: string;
    role_group: string;
    enabled?: boolean;
    specialty?: Record<string, unknown>;
  }>;
  modes?: Array<{ mode_id: string; name_vi?: string; label_vi?: string; summary_vi?: string; thinking_budget?: string }>;
  agent_modes?: WsAgentModeSpec[];
  mode_queues?: Record<string, WsModeQueueItem[]>;
  session_pin?: WsSessionPinInfo | null;
  industry_packs?: Array<{ pack_id: string; name_vi: string; disc_code?: string; enabled?: boolean }>;
  ld_summary?: { total_turns?: number; win_count?: number; loss_count?: number; error_count?: number };
  operating_pipeline?: { steps?: Array<{ step_id?: string; title?: string; role?: string }> };
}

export async function probeKillSwitch423(): Promise<boolean> {
  try {
    const r = await fetch('/health/kill-switch', { cache: 'no-store' });
    if (!r.ok) return false;
    const j = (await r.json()) as { enabled?: boolean };
    return Boolean(j?.enabled);
  } catch {
    return false;
  }
}

export async function fetchWsJson<T>(url: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (resp.status === 423) {
    throw new Error('KILL_SWITCH_423: Hệ thống đang đóng băng khẩn cấp (HTTP 423) — chặn mọi lệnh ghi.');
  }
  const text = await resp.text();
  const parsed = text ? (JSON.parse(text) as T & { error?: string; detail?: string }) : ({} as T & { error?: string; detail?: string });
  if (!resp.ok) {
    throw new Error(parsed.detail || parsed.error || `HTTP ${resp.status}`);
  }
  return parsed;
}

export async function loadWorkspaceBootstrap(): Promise<WsBootstrapResult> {
  const ks = await probeKillSwitch423();
  const fallbackWs: WsProjectItem = {
    workspace_id: 'System_AIOS',
    name: 'System_AIOS',
    repo_path: '<WORKSPACE_ROOT>',
    default_branch: 'master',
    branches: ['master', 'forge/200r'],
    is_git: true,
  };
  try {
    const [boot, health] = await Promise.all([
      fetchWsJson<{ workspaces?: WsProjectItem[]; models?: WsModelItem[]; active_epoch?: string }>('/api/v1/workspace/bootstrap'),
      fetch('/api/v1/workspace/brain/overview', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    const readyMap = (health as WsBrainOverviewPayload | null)?.key_pool?.providers_ready;
    const anyProviderReady = readyMap ? Object.values(readyMap).some(Boolean) : (boot.models?.length ?? 0) > 0;
    return {
      online: true,
      killSwitchLocked: ks,
      noAiAvailable: !anyProviderReady,
      workspaces: Array.isArray(boot.workspaces) && boot.workspaces.length > 0 ? boot.workspaces : [fallbackWs],
      models: Array.isArray(boot.models) ? boot.models : [],
      activeEpoch: boot.active_epoch || 'EPOCH-5',
      errorDetail: null,
    };
  } catch (err) {
    return {
      online: false,
      killSwitchLocked: ks,
      noAiAvailable: true,
      workspaces: [fallbackWs],
      models: [],
      activeEpoch: 'OFFLINE',
      errorDetail: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function fetchStewardBrainOverview(sessionId?: string | null): Promise<WsBrainOverviewPayload> {
  const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : '';
  return fetchWsJson<WsBrainOverviewPayload>(`/api/v1/workspace/brain/overview${qs}`);
}

export async function runKeySignalCheck(): Promise<WsKeySignalSummary> {
  return fetchWsJson<WsKeySignalSummary>('/api/v1/workspace/brain/key-check', {
    method: 'POST',
    body: JSON.stringify({ allow_network: true }),
  });
}

export async function runRadar6hScan(): Promise<Record<string, unknown>> {
  return fetchWsJson<Record<string, unknown>>('/api/v1/workspace/brain/radar-6h', {
    method: 'POST',
    body: JSON.stringify({ force: true, allow_network: true }),
  });
}

export async function pingStewardModel(input: { model_id?: string; provider?: string; mode_id?: string }): Promise<WsPingModelResult> {
  return fetchWsJson<WsPingModelResult>('/api/v1/workspace/brain/ping-model', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchSessionPin(sessionId: string): Promise<WsSessionPinInfo | null> {
  if (!sessionId) return null;
  const res = await fetchWsJson<{ ok?: boolean; pin?: WsSessionPinInfo }>(`/api/v1/workspace/brain/session-pin?session_id=${encodeURIComponent(sessionId)}`);
  return res.pin ?? null;
}

export async function updateSessionPin(input: {
  session_id: string;
  pin_locked: boolean;
  provider?: string;
  model_id?: string;
  clear_model?: boolean;
}): Promise<WsSessionPinInfo> {
  const res = await fetchWsJson<{ ok?: boolean; pin: WsSessionPinInfo }>('/api/v1/workspace/brain/session-pin', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.pin;
}

export async function listWsSessions(workspaceId?: string): Promise<WsSessionItem[]> {
  const qs = workspaceId ? `?workspace_id=${encodeURIComponent(workspaceId)}` : '';
  const raw = await fetchWsJson<WsSessionItem[] | { sessions?: WsSessionItem[] }>(`/api/v1/workspace/sessions${qs}`);
  return Array.isArray(raw) ? raw : Array.isArray(raw.sessions) ? raw.sessions : [];
}

export async function createWsSession(input: {
  workspace_id: string;
  branch: string;
  mode?: string;
  model_id?: string;
  title?: string;
}): Promise<WsSessionItem> {
  if (await probeKillSwitch423()) {
    throw new Error('KILL_SWITCH_423: Đang bật khóa khẩn cấp — không thể tạo phiên ghi mới.');
  }
  return fetchWsJson<WsSessionItem>('/api/v1/workspace/sessions', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function deleteWsSession(sessionId: string): Promise<void> {
  if (await probeKillSwitch423()) {
    throw new Error('KILL_SWITCH_423: Đang bật khóa khẩn cấp.');
  }
  await fetchWsJson(`/api/v1/workspace/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
}

export async function listWsMessages(sessionId: string): Promise<WsChatMessage[]> {
  const raw = await fetchWsJson<WsChatMessage[] | { messages?: WsChatMessage[] }>(`/api/v1/workspace/sessions/${encodeURIComponent(sessionId)}/messages`);
  return Array.isArray(raw) ? raw : Array.isArray(raw.messages) ? raw.messages : [];
}

export async function cancelWsRun(runOrClientRunId: string): Promise<void> {
  await fetch(`/api/v1/workspace/runs/${encodeURIComponent(runOrClientRunId)}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
}

export async function streamWsSessionRun(
  sessionId: string,
  payload: Record<string, unknown>,
  onEvent: (ev: Record<string, unknown>) => void,
  signal: AbortSignal
): Promise<void> {
  if (await probeKillSwitch423()) {
    throw new Error('KILL_SWITCH_423: Khóa khẩn cấp 423 đang bật — từ chối gửi lệnh chạy AI.');
  }
  const resp = await fetch(`/api/v1/workspace/sessions/${encodeURIComponent(sessionId)}/runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  if (resp.status === 423) {
    throw new Error('KILL_SWITCH_423: Khóa khẩn cấp 423 đang bật.');
  }
  if (!resp.ok || !resp.body) {
    const errTxt = await resp.text().catch(() => '');
    throw new Error(errTxt || `HTTP ${resp.status}`);
  }
  const reader = resp.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';
    for (const block of parts) {
      for (const line of block.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const jsonStr = trimmed.slice(5).trim();
        if (!jsonStr || jsonStr === '[DONE]') continue;
        try {
          onEvent(JSON.parse(jsonStr) as Record<string, unknown>);
        } catch {
          /* skip malformed SSE chunk */
        }
      }
    }
  }
}

export async function runParallelCouncilOrArena(input: {
  session_id: string;
  prompt: string;
  execution_mode: 'council' | 'arena_gp07';
  parallel_count: 3 | 5;
  industry_pack_id: string;
}): Promise<Record<string, unknown>> {
  if (await probeKillSwitch423()) {
    throw new Error('KILL_SWITCH_423: Khóa khẩn cấp 423 đang bật.');
  }
  return fetchWsJson<Record<string, unknown>>('/api/v1/workspace/brain/parallel/run', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
