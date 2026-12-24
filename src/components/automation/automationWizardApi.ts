import { fetchBridge8001 } from '../../services/bridge8001Client';

export type AutomationActionType = 'health_probe' | 'ai_prompt' | 'webhook_post' | 'ledger_digest';
export type SchedulePresetId = '15m' | 'hourly' | 'daily_08' | 'daily_1730' | 'once' | 'custom_cron';

export interface AutomationRecipeItem {
  id: string;
  name: string;
  nameEn?: string;
  purpose?: string;
  purposeEn?: string;
  schedule: string;
  schedule_type?: 'cron' | 'once' | 'interval';
  cron_expr?: string;
  run_at_utc?: string;
  action_type?: AutomationActionType;
  action_config?: { prompt?: string; webhook_url?: string; secret?: string };
  min_quota_pct?: number;
  max_retries?: number;
  enabled: boolean;
  lastRun?: string;
  lastRunUtc?: string;
  lastStatus?: string;
  lastResult?: string;
}

export interface AutomationRunHistoryRow {
  run_id?: string;
  recipe_id: string;
  recipe_name?: string;
  trigger?: string;
  status: string;
  elapsed_ms?: number;
  summary?: string;
  started_at_utc?: string;
}

export interface SchedulePresetMeta {
  id: SchedulePresetId;
  labelVi: string;
  labelEn: string;
  cronExpr: string;
  scheduleType: 'cron' | 'once' | 'interval';
  scheduleLabel: string;
}

export const SCHEDULE_PRESETS: readonly SchedulePresetMeta[] = [
  { id: '15m', labelVi: 'Mỗi 15 phút', labelEn: 'Every 15m', cronExpr: '*/15 * * * *', scheduleType: 'cron', scheduleLabel: 'Every 15m' },
  { id: 'hourly', labelVi: 'Mỗi giờ', labelEn: 'Hourly', cronExpr: '0 * * * *', scheduleType: 'cron', scheduleLabel: 'Hourly' },
  { id: 'daily_08', labelVi: '08:00 Sáng', labelEn: 'Daily 08:00', cronExpr: '0 1 * * *', scheduleType: 'cron', scheduleLabel: 'Daily 08:00 (+07)' },
  { id: 'daily_1730', labelVi: '17:30 Cuối ca', labelEn: 'Daily 17:30', cronExpr: '30 10 * * *', scheduleType: 'cron', scheduleLabel: 'Daily 17:30 (+07)' },
  { id: 'once', labelVi: 'Chạy 1 lần', labelEn: 'One-Time', cronExpr: '', scheduleType: 'once', scheduleLabel: 'One-Time' },
  { id: 'custom_cron', labelVi: 'Cron 5 trường', labelEn: 'Custom Cron', cronExpr: '0 9 * * 1-5', scheduleType: 'cron', scheduleLabel: 'Custom Cron' },
];

export async function listAutomations(): Promise<AutomationRecipeItem[]> {
  const res = await fetchBridge8001<{ items?: AutomationRecipeItem[] }>('/api/v1/workspace/automations');
  return Array.isArray(res.data?.items) ? res.data.items : [];
}

export async function listAutomationRuns(limit = 15): Promise<AutomationRunHistoryRow[]> {
  const res = await fetchBridge8001<{ runs?: AutomationRunHistoryRow[] }>(
    `/api/v1/workspace/automations/runs?limit=${limit}`
  );
  return Array.isArray(res.data?.runs) ? res.data.runs : [];
}

export async function saveAutomationRecipe(
  item: AutomationRecipeItem
): Promise<{ ok: boolean; items?: AutomationRecipeItem[]; error?: string }> {
  const res = await fetchBridge8001<{ ok?: boolean; items?: AutomationRecipeItem[]; error?: string }>(
    '/api/v1/workspace/automations',
    { method: 'POST', body: JSON.stringify(item) }
  );
  return { ok: Boolean(res.ok), items: res.data?.items, error: res.data?.error || res.error || undefined };
}

export async function deleteAutomationRecipe(id: string): Promise<boolean> {
  const res = await fetchBridge8001(`/api/v1/workspace/automations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return Boolean(res.ok);
}

export async function runAutomationNow(
  id: string
): Promise<{ ok: boolean; status?: string; summary?: string; elapsed_ms?: number }> {
  const res = await fetchBridge8001<{ ok?: boolean; status?: string; summary?: string; elapsed_ms?: number }>(
    `/api/v1/workspace/automations/${encodeURIComponent(id)}/run`,
    { method: 'POST', body: JSON.stringify({ trigger: 'manual_wizard' }) }
  );
  return {
    ok: Boolean(res.ok && res.data?.ok !== false),
    status: res.data?.status || (res.ok ? 'OK' : 'FAILED'),
    summary: res.data?.summary || res.error || 'Done',
    elapsed_ms: res.data?.elapsed_ms ?? res.latencyMs,
  };
}

export async function testLiveActionNow(payload: {
  action_type: AutomationActionType;
  recipe_name: string;
  action_config: { prompt?: string; webhook_url?: string; secret?: string };
}): Promise<{ ok: boolean; status: string; summary: string; elapsed_ms: number }> {
  try {
    const r = await fetch('/api/automation/test-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const j = (await r.json()) as { ok?: boolean; status?: string; summary?: string; elapsed_ms?: number };
    return {
      ok: Boolean(r.ok && j.ok),
      status: j.status || (r.ok ? 'OK' : 'FAILED'),
      summary: j.summary || `HTTP ${r.status}`,
      elapsed_ms: j.elapsed_ms ?? 0,
    };
  } catch (err) {
    return { ok: false, status: 'FAILED', summary: err instanceof Error ? err.message : String(err), elapsed_ms: 0 };
  }
}
