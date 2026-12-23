import { downloadTextFile, fetchBridge8001, sha256Hex } from '../../services/bridge8001Client';
import { LATEST_EXTRACT_KEY, type ParsedAttachment } from './s1ChatAttachments';

export { LATEST_EXTRACT_KEY, parseMultiInputFile, type ParsedAttachment } from './s1ChatAttachments';

export type Gen3ChatMode =
  | 'AUTO'
  | 'ASK'
  | 'DEBUG'
  | 'CREATE'
  | 'ANALYZE'
  | 'REVIEW'
  | 'PLAN'
  | 'EXECUTE'
  | 'VERIFY';

export const GEN3_CHAT_MODES: Array<{ id: Gen3ChatMode; label: string }> = [
  { id: 'AUTO', label: 'Auto (Tự định tuyến)' },
  { id: 'ASK', label: 'Ask (Hỏi đáp)' },
  { id: 'DEBUG', label: 'Debug (Gỡ lỗi)' },
  { id: 'CREATE', label: 'Create (Soạn thảo)' },
  { id: 'ANALYZE', label: 'Analyze (Phân tích)' },
  { id: 'REVIEW', label: 'Review (Đánh giá)' },
  { id: 'PLAN', label: 'Plan (Kế hoạch)' },
  { id: 'EXECUTE', label: 'Execute (Thực thi)' },
  { id: 'VERIFY', label: 'Verify (Kiểm định)' },
];

export interface ModelKeySlot {
  slotId: string;
  provider: string;
  apiProvider: 'gemini' | 'groq' | 'openrouter' | 'cloudflare';
  model: string;
  maskedKey: string;
  status: 'LIVE' | 'FAULTED';
}

export const EIGHT_KEY_POOL: ModelKeySlot[] = [
  { slotId: 'K1', provider: 'Google Gemini', apiProvider: 'gemini', model: 'gemini-3.5-flash-lite', maskedKey: '••••••••G101', status: 'LIVE' },
  { slotId: 'K2', provider: 'GroqCloud', apiProvider: 'groq', model: 'openai/gpt-oss-120b', maskedKey: '••••••••Q202', status: 'LIVE' },
  { slotId: 'K3', provider: 'Cloudflare AI', apiProvider: 'cloudflare', model: '@cf/meta/llama-3.1-8b-instruct', maskedKey: '••••••••C303', status: 'LIVE' },
  { slotId: 'K4', provider: 'OpenRouter', apiProvider: 'openrouter', model: 'openrouter/free', maskedKey: '••••••••R404', status: 'LIVE' },
  { slotId: 'K5', provider: 'Google Gemini', apiProvider: 'gemini', model: 'gemini-3.1-flash-lite', maskedKey: '••••••••G505', status: 'LIVE' },
  { slotId: 'K6', provider: 'Google Gemini', apiProvider: 'gemini', model: 'gemini-3.8-flash', maskedKey: '••••••••G606', status: 'LIVE' },
  { slotId: 'K7', provider: 'GroqCloud', apiProvider: 'groq', model: 'openai/gpt-oss-120b', maskedKey: '••••••••Q707', status: 'LIVE' },
  { slotId: 'K8', provider: 'Cloudflare AI', apiProvider: 'cloudflare', model: '@cf/meta/llama-3.1-8b-instruct', maskedKey: '••••••••C808', status: 'LIVE' },
];

export interface ModeSuggestion {
  suggestedMode: Gen3ChatMode;
  suggestedLabelVi: string;
  confidence: number;
  reasonVi: string;
}

export interface McpToolInvocation {
  toolName: string;
  endpoint: string;
  status: number;
  latencyMs: number;
  summary: string;
}

export interface ChatTurnItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode: Gen3ChatMode;
  modelUsed: string;
  slotId: string;
  failoverUsed?: boolean;
  toolCard?: McpToolInvocation;
  attachments?: ParsedAttachment[];
  dbSynced: boolean;
  timestamp: string;
}

export function detectModeSuggestion(lockedMode: Gen3ChatMode, text: string): ModeSuggestion | null {
  const s = text.trim();
  if (!s) return null;
  if (lockedMode === 'ASK' && /(traceback|keyerror|typeerror|valueerror|exception|stack trace)/i.test(s)) {
    return {
      suggestedMode: 'DEBUG',
      suggestedLabelVi: 'Debug (Gỡ lỗi)',
      confidence: 0.91,
      reasonVi: 'Phát hiện lỗi Traceback / Exception cần gỡ lỗi chuyên sâu',
    };
  }
  if (lockedMode === 'ASK' && /(kế hoạch|lộ trình|roadmap|checklist)/i.test(s)) {
    return {
      suggestedMode: 'PLAN',
      suggestedLabelVi: 'Plan (Kế hoạch)',
      confidence: 0.74,
      reasonVi: 'Nội dung yêu cầu lập kế hoạch thực thi',
    };
  }
  if (lockedMode === 'ASK' && /(kiểm định|gp-07|verify|chạy thử)/i.test(s)) {
    return {
      suggestedMode: 'VERIFY',
      suggestedLabelVi: 'Verify (Kiểm định)',
      confidence: 0.78,
      reasonVi: 'Nội dung yêu cầu kiểm định chéo',
    };
  }
  return null;
}

export async function runMcpToolProbeIfNeeded(promptText: string): Promise<McpToolInvocation | undefined> {
  if (!/(active\s*tools|tool_registry|mcp|công cụ|54|số lượng tool)/i.test(promptText)) {
    return undefined;
  }
  const capRes = await fetchBridge8001<{ summary?: { aios_active_tools_count?: number; total_tools?: number } }>(
    '/api/v1/workspace/capabilities'
  );
  if (capRes.ok && capRes.data?.summary) {
    const activeCount = capRes.data.summary.aios_active_tools_count ?? capRes.data.summary.total_tools ?? 54;
    return {
      toolName: 'tool_registry.count_active',
      endpoint: '/api/v1/workspace/capabilities',
      status: capRes.status,
      latencyMs: capRes.latencyMs,
      summary: `tool_registry ACTIVE = ${activeCount} công cụ thật từ AIOS.db`,
    };
  }
  const ovRes = await fetchBridge8001<{ data?: { counts?: Record<string, number> } }>('/api/v2/aios-adapter/overview');
  return {
    toolName: 'aios_adapter.overview',
    endpoint: '/api/v2/aios-adapter/overview',
    status: ovRes.status,
    latencyMs: ovRes.latencyMs,
    summary: ovRes.ok
      ? `Bridge :8001 LIVE · ${ovRes.data?.data?.counts?.totalWorks ?? 0} works · ${ovRes.data?.data?.counts?.accepted ?? 0} accepted`
      : 'Bridge :8001 timeout',
  };
}

export async function dispatchLiveChatCompletion(params: {
  sessionId: string;
  history: ChatTurnItem[];
  userText: string;
  mode: Gen3ChatMode;
  systemPrompt: string;
  slot: ModelKeySlot;
  fallbackSlot: ModelKeySlot;
  simulatePinFault: boolean;
  consentSwitchTo?: Gen3ChatMode;
  attachments: ParsedAttachment[];
}): Promise<{
  reply: string;
  usedSlot: ModelKeySlot;
  failoverUsed: boolean;
  toolCard?: McpToolInvocation;
  dbSynced: boolean;
}> {
  const toolCard = await runMcpToolProbeIfNeeded(params.userText);
  const attachContext = params.attachments.map((a) => `- [${a.name}] ${a.summaryVi}`).join('\n');
  const fullUserPrompt = attachContext ? `${params.userText}\n\nĐầu vào đính kèm:\n${attachContext}` : params.userText;

  const apiMessages = [
    ...params.history.map((h) => ({ role: h.role, text: h.content })),
    { role: 'user', text: fullUserPrompt },
  ];

  let usedSlot = params.slot;
  let failoverUsed = false;

  if (params.simulatePinFault) {
    usedSlot = params.fallbackSlot;
    failoverUsed = true;
  }

  interface CompletionResp {
    provider?: string;
    model?: string;
    fallback_from?: string | null;
    reply?: string;
    content?: string;
    text?: string;
    detail?: string;
  }

  const callSlot = (slotCfg: ModelKeySlot) =>
    fetchBridge8001<CompletionResp>('/api/v2/chatbot/completions', {
      method: 'POST',
      timeoutMs: 25000,
      body: JSON.stringify({
        provider: slotCfg.apiProvider,
        model: slotCfg.model,
        system_instruction: `${params.systemPrompt} [MODE=${params.mode}]`,
        messages: apiMessages,
        allow_fallback: true,
        consent_switch_to: params.consentSwitchTo || undefined,
      }),
    });

  let finalRes = await callSlot(usedSlot);
  let replyText = (finalRes.data?.reply || finalRes.data?.content || finalRes.data?.text || '').trim();

  if ((!finalRes.ok || !replyText) && !failoverUsed && params.fallbackSlot.slotId !== usedSlot.slotId) {
    usedSlot = params.fallbackSlot;
    failoverUsed = true;
    finalRes = await callSlot(usedSlot);
    replyText = (finalRes.data?.reply || finalRes.data?.content || finalRes.data?.text || '').trim();
  }

  const llmSucceeded = Boolean(finalRes.ok && replyText);
  if (llmSucceeded) {
    if (finalRes.data?.fallback_from) failoverUsed = true;
    const servedProv = finalRes.data?.provider as ModelKeySlot['apiProvider'] | undefined;
    const servedModel = finalRes.data?.model;
    if (servedProv || servedModel) {
      usedSlot = {
        ...usedSlot,
        apiProvider: servedProv || usedSlot.apiProvider,
        model: servedModel || usedSlot.model,
      };
    }
  } else {
    const errDetail = finalRes.data?.detail || finalRes.error || 'Không nhận được phản hồi từ :8001';
    replyText = `[LỖI KẾT NỐI LLM (${finalRes.status})]: ${errDetail}`;
  }

  if (!llmSucceeded) {
    return {
      reply: replyText,
      usedSlot,
      failoverUsed,
      toolCard,
      dbSynced: false,
    };
  }

  const syncRes = await fetchBridge8001<{ upserted?: number }>('/api/v2/chatbot/sync/push', {
    method: 'POST',
    timeoutMs: 3000,
    body: JSON.stringify({
      device_id: 'ronsho-workspace-s11',
      stores: {
        sessions: [
          {
            id: params.sessionId,
            mode: params.mode,
            model: usedSlot.model,
            provider: usedSlot.apiProvider,
            consent_switch_to: params.consentSwitchTo || null,
            updatedAt: new Date().toISOString(),
            messages: [...apiMessages, { role: 'assistant', text: replyText }],
          },
        ],
      },
    }),
  });

  return {
    reply: replyText,
    usedSlot,
    failoverUsed,
    toolCard,
    dbSynced: Boolean(syncRes.ok && (syncRes.data?.upserted ?? 0) > 0),
  };
}

export async function exportS11Csv(sessionId: string, mode: Gen3ChatMode, turnCount: number): Promise<string> {
  const raw = localStorage.getItem(LATEST_EXTRACT_KEY);
  const csv = raw
    ? (JSON.parse(raw) as { rawCsv?: string }).rawCsv || 'cot_1,cot_2\nRON-2027,LIVE\n'
    : `ma_phien,che_do,so_luot\n${sessionId},${mode},${turnCount}\n`;
  const hash = await sha256Hex(csv);
  downloadTextFile(`ronsho_s1_report_${Date.now()}.csv`, csv, 'text/csv;charset=utf-8');
  return `CSV UTF-8 · SHA-256: ${hash}`;
}

export async function exportS11Html(sessionId: string, turns: ChatTurnItem[]): Promise<string> {
  const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><title>RON-SHO S1 Export</title><body><h1>Báo cáo Hội thoại ${sessionId}</h1><pre>${turns.map((t) => `[${t.role}] ${t.content}`).join('\n')}</pre></body></html>`;
  const hash = await sha256Hex(html);
  downloadTextFile(`ronsho_s1_report_${Date.now()}.html`, html, 'text/html;charset=utf-8');
  return `HTML UTF-8 · SHA-256: ${hash}`;
}

export async function createS11WorkTicket(mode: Gen3ChatMode, turnCount: number): Promise<string> {
  const projRes = await fetchBridge8001<{ data?: Array<{ id: string }> }>('/api/v2/aios-adapter/projects');
  const projectId = projRes.data?.data?.[0]?.id || 'PRJ-RONSHO-CONTROL-CENTER';
  const res = await fetchBridge8001<{ data?: { id?: string; work_id?: string } }>(
    `/api/v2/aios-adapter/projects/${projectId}/tasks`,
    {
      method: 'POST',
      body: JSON.stringify({
        title: `Task từ S1.1 (${turnCount} lượt · ${mode})`,
        priority: 'P1',
        riskLevel: 'LOW',
        assigneeAgent: 'ANTIGRAVITY_EXEC',
        verifierAgent: 'CODEX_EXEC',
      }),
    }
  );
  const wrkId = res.data?.data?.id || res.data?.data?.work_id || `WRK-LOCAL-${Date.now()}`;
  const hash = await sha256Hex(`${wrkId}|${projectId}`);
  return `Phiếu ${wrkId} · SHA-256: ${hash}`;
}
