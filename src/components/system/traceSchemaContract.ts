/**
 * RON-SHO AIOS — Live Trace 14-Column 3-Zone Schema Contract & Active Fleet Resolver (v4.1)
 * Prevents column mixups between External Platform Thread/Msg ID (Zone 1),
 * RON-SHO Session ID (`AI-CHAT-*` / `KIL-A2A` / `UNBOUND`, never `trc_*`) & Role (`ronsho_actor`) (Zone 2),
 * and Execution Telemetry (Zone 3). Enforces zero phantom `Claude` runtime labels.
 */

export const ACTIVE_RONSHO_AI_FLEET = [
  'ANTIGRAVITY',
  'GEMINI',
  'KILO',
  'GPT',
  'CODEX',
  'GOOSE',
  'OPENCLAW',
  'OPENCODE',
  'HERMES',
] as const;

export type ActiveFleetPlatform = (typeof ACTIVE_RONSHO_AI_FLEET)[number];
export type ResolvedTracePlatform = ActiveFleetPlatform | 'RON_SOVEREIGN' | 'LEGACY_OFF';

export const RETIRED_AI_PLATFORMS = ['CLAUDE'] as const;

export const ACTIVE_TRACE_PLATFORM_FILTERS: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'ALL', label: 'ALL' },
  { key: 'ANTIGRAVITY', label: 'AGY' },
  { key: 'GEMINI', label: 'GEM' },
  { key: 'KILO', label: 'KLO' },
  { key: 'GPT', label: 'GPT' },
  { key: 'CODEX', label: 'CDX' },
  { key: 'GOOSE', label: 'GSE' },
  { key: 'OPENCLAW', label: 'OCL' },
  { key: 'OPENCODE', label: 'OPC' },
  { key: 'HERMES', label: 'HRM' },
] as const;

export interface TraceColumnContractSpec {
  colIndex: number;
  zone: 'Z1_AI_HOUSE' | 'Z2_RONSHO_HOUSE' | 'Z3_EXECUTION';
  headerVi: string;
  fieldKey: string;
  sqliteSource: string;
  invariantVi: string;
}

export const TRACE_14COL_SCHEMA_CONTRACT: readonly TraceColumnContractSpec[] = [
  { colIndex: 1, zone: 'Z1_AI_HOUSE', headerVi: 'AI', fieldKey: 'ai_platform', sqliteSource: 'mcp_execution_traces.client_source', invariantVi: 'Chỉ thuộc 9 AI đang hoạt động (cấm CLAUDE ảo; không quét target_path/chat_name)' },
  { colIndex: 2, zone: 'Z1_AI_HOUSE', headerVi: 'ENV', fieldKey: 'env', sqliteSource: 'derived(client_source)', invariantVi: 'BROWSER | WEB | CLI | IDE | STUDIO | WORKER | BRIDGE' },
  { colIndex: 3, zone: 'Z1_AI_HOUSE', headerVi: 'Thread / Msg ID', fieldKey: 'platform_chat_id', sqliteSource: 'platform_chat_id / envelope_msg_id', invariantVi: 'Mã luồng chat web hoặc MSG-* A2A; cấm trộn RON-SHO role hoặc AI-CHAT-*' },
  { colIndex: 4, zone: 'Z1_AI_HOUSE', headerVi: 'Chat Name', fieldKey: 'chat_name', sqliteSource: 'workspace_sessions.chat_name', invariantVi: 'Tên phiên hội thoại thực tế hoặc tiêu đề gói A2A' },
  { colIndex: 5, zone: 'Z2_RONSHO_HOUSE', headerVi: 'Phiên / Vai trò', fieldKey: 'id_ai + ronsho_actor', sqliteSource: 'sessions.session_id + actor_id', invariantVi: 'AI-CHAT-* / KIL-A2A + vai trò *_EXEC; cấm lấy tiền tố trc_* làm ID phiên (phải trả UNBOUND)' },
  { colIndex: 6, zone: 'Z2_RONSHO_HOUSE', headerVi: 'Quyền', fieldKey: 'authority', sqliteSource: 'capability_manifest.authority_scope', invariantVi: 'RO | R+VRF | R+W | R+W+X' },
  { colIndex: 7, zone: 'Z2_RONSHO_HOUSE', headerVi: 'Tools', fieldKey: 'allowed_tools', sqliteSource: 'capability_manifest.authorized_capabilities', invariantVi: 'Số lượng công cụ được cấp theo phiên' },
  { colIndex: 8, zone: 'Z3_EXECUTION', headerVi: 'Status', fieldKey: 'status', sqliteSource: 'mcp_execution_traces.status', invariantVi: 'OK/SUCCESS | RUNNING | BLOCKED | ERROR + cờ !anomalies' },
  { colIndex: 9, zone: 'Z3_EXECUTION', headerVi: 'ACT', fieldKey: 'action_type', sqliteSource: 'mcp_execution_traces.action_type', invariantVi: 'READ | WRITE | EXEC | TEST | VERIFY | OPS | AUDIT' },
  { colIndex: 10, zone: 'Z3_EXECUTION', headerVi: 'Tool', fieldKey: 'tool_name', sqliteSource: 'mcp_execution_traces.tool_name', invariantVi: 'Tên hàm MCP thực thi thực tế + cờ đụng file COL' },
  { colIndex: 11, zone: 'Z3_EXECUTION', headerVi: 'Target', fieldKey: 'target_path', sqliteSource: 'mcp_execution_traces.target_path / args', invariantVi: 'Đường dẫn tệp, lệnh hoặc mission mục tiêu' },
  { colIndex: 12, zone: 'Z3_EXECUTION', headerVi: 'Work ID', fieldKey: 'work_id', sqliteSource: 'mcp_execution_traces.work_id', invariantVi: 'Mã WRK-* từ work_register (hoặc — nếu truy vấn lẻ)' },
  { colIndex: 13, zone: 'Z3_EXECUTION', headerVi: 'MS', fieldKey: 'duration_ms', sqliteSource: 'mcp_execution_traces.duration_ms', invariantVi: 'Thời gian thực thi tính bằng mili-giây' },
  { colIndex: 14, zone: 'Z3_EXECUTION', headerVi: 'Giờ', fieldKey: 'started_at', sqliteSource: 'mcp_execution_traces.started_at', invariantVi: 'Mốc thời gian bắt đầu (HH:mm:ss)' },
] as const;

const TRANSIENT_TRACE_PREFIX_RE = /^trc[_-][0-9a-z_-]+$/i;
const CLIENT_SOURCE_SLUG_RE = /^(gemini|chatgpt|gpt|codex|kilo|goose|antigravity|openclaw|opencode|hermes|unknown)_(web|cli|app|bridge|daemon|api|client)$/i;
const RONSHO_SESSION_ID_RE = /^(AI-CHAT|AGY-CHAT|GPT-CHAT|CODEX-CHAT|KILO-CHAT|OPENCLAW-CHAT|HERMES-CHAT|KIL-A2A|GEM-|AGV-|CDX-|KLO-|GSE-|OCL-|OPC-|HRM-)/i;
const RONSHO_ROLE_ACTOR_RE = /(^(ACTOR-|VERIFIER-|RON_HUMAN_SOVEREIGN$|RON_SOVEREIGN$)|_(EXEC|VERIFIER|BUILDER|ANALYST|ORCHESTRATOR|AUDITOR|WEB|STEWARD)$)/i;

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
}

export function isTransientTraceIdToken(val?: string | null): boolean {
  const s = (val ?? '').trim();
  return Boolean(s) && TRANSIENT_TRACE_PREFIX_RE.test(s);
}

export function isRonshoRoleIdentifier(val?: string | null): boolean {
  const s = (val ?? '').trim();
  return Boolean(s) && (RONSHO_ROLE_ACTOR_RE.test(s) || RONSHO_SESSION_ID_RE.test(s));
}

/**
 * Resolves AI platform strictly from identity columns (`ai_platform`, `ai_source`, `client_source`, `ronsho_actor`).
 * NEVER inspects `target_path`, `args_redacted_json`, or `chat_name` to prevent substring contamination.
 */
export function resolveCanonicalAiPlatform(input: {
  ai_platform?: unknown;
  ai_source?: unknown;
  client_source?: unknown;
  ronsho_actor?: unknown;
  actor_id?: unknown;
}): ResolvedTracePlatform {
  const actorCandidate = str(input.actor_id);
  const safeActor = RONSHO_ROLE_ACTOR_RE.test(actorCandidate) ? actorCandidate : '';
  const hay = `${str(input.ai_platform)} ${str(input.ai_source)} ${str(input.client_source)} ${str(input.ronsho_actor)} ${safeActor}`.toUpperCase();

  if (hay.includes('ANTIGRAVITY') || /AGY/.test(hay)) return 'ANTIGRAVITY';
  if (hay.includes('KILO') || /KLO/.test(hay) || hay.includes('KIL-')) return 'KILO';
  if (hay.includes('GEMINI') || /GEM/.test(hay)) return 'GEMINI';
  if (hay.includes('CHATGPT') || /GPT/.test(hay) || hay.includes('OPENAI')) return 'GPT';
  if (hay.includes('CODEX') || /CDX/.test(hay)) return 'CODEX';
  if (hay.includes('GOOSE') || /GSE/.test(hay)) return 'GOOSE';
  if (hay.includes('OPENCLAW') || hay.includes('SHERRY') || /OCL/.test(hay)) return 'OPENCLAW';
  if (hay.includes('OPENCODE') || /OPC/.test(hay)) return 'OPENCODE';
  if (hay.includes('HERMES') || /HRM/.test(hay)) return 'HERMES';
  if (hay.includes('RON_HUMAN_SOVEREIGN') || hay.includes('RON_SOVEREIGN')) return 'RON_SOVEREIGN';
  if (hay.includes('CLAUDE') || hay.includes('ANTHROPIC') || hay.includes('CLD-')) return 'LEGACY_OFF';
  return 'GEMINI';
}

const DEFAULT_ROLE_BY_PLATFORM: Record<ResolvedTracePlatform, string> = {
  ANTIGRAVITY: 'ANTIGRAVITY_EXEC',
  GEMINI: 'GEMINI_EXEC',
  KILO: 'KILO_EXEC',
  GPT: 'CHATGPT_WEB',
  CODEX: 'CODEX_EXEC',
  GOOSE: 'GOOSE_EXEC',
  OPENCLAW: 'OPENCLAW_EXEC',
  OPENCODE: 'OPENCODE_EXEC',
  HERMES: 'HERMES_AUDITOR',
  RON_SOVEREIGN: 'RON_HUMAN_SOVEREIGN',
  LEGACY_OFF: 'LEGACY_OFF_ACTOR',
};

export function normalizeCanonicalTraceRecord<T extends Record<string, unknown>>(raw: T): T {
  const aiPlatform = resolveCanonicalAiPlatform(raw);
  const rawActorId = str(raw.actor_id);
  const rawPlatformChatId = str(raw.platform_chat_id);
  const rawSessionId = str(raw.session_id);
  const rawIdAi = str(raw.id_ai);
  const rawRonshoActor = str(raw.ronsho_actor);

  const ronshoActor =
    rawRonshoActor && !/claude/i.test(rawRonshoActor)
      ? rawRonshoActor
      : RONSHO_ROLE_ACTOR_RE.test(rawActorId) && !/claude/i.test(rawActorId)
        ? rawActorId
        : DEFAULT_ROLE_BY_PLATFORM[aiPlatform];

  const platformChatId =
    rawPlatformChatId && !isTransientTraceIdToken(rawPlatformChatId) && !isRonshoRoleIdentifier(rawPlatformChatId)
      ? rawPlatformChatId
      : rawActorId && !isTransientTraceIdToken(rawActorId) && !isRonshoRoleIdentifier(rawActorId) && !CLIENT_SOURCE_SLUG_RE.test(rawActorId)
        ? rawActorId
        : '';

  const validSessionId =
    rawSessionId && !isTransientTraceIdToken(rawSessionId) && !CLIENT_SOURCE_SLUG_RE.test(rawSessionId)
      ? rawSessionId
      : rawIdAi && !isTransientTraceIdToken(rawIdAi) && !CLIENT_SOURCE_SLUG_RE.test(rawIdAi) && !/^(cld-|claude)/i.test(rawIdAi)
        ? rawIdAi
        : RONSHO_SESSION_ID_RE.test(rawActorId)
          ? rawActorId
          : 'UNBOUND';

  return {
    ...raw,
    ai_platform: aiPlatform,
    platform_chat_id: platformChatId,
    actor_id: platformChatId || ronshoActor,
    ronsho_actor: ronshoActor,
    id_ai: validSessionId,
    session_id: validSessionId === 'UNBOUND' ? undefined : validSessionId,
    tool_name: str(raw.tool_name) || str(raw.tool) || '-',
    target_path: str(raw.target_path) || str(raw.target),
    started_at: str(raw.started_at) || str(raw.timestamp_iso) || str(raw.created_at),
    authority: str(raw.authority) || str(raw.permission) || 'READ_ONLY',
    action_type: str(raw.action_type) || str(raw.action) || 'OPS',
    allowed_tools: Array.isArray(raw.allowed_tools)
      ? raw.allowed_tools
      : Array.isArray(raw.tools_allowed)
        ? raw.tools_allowed
        : undefined,
  };
}
