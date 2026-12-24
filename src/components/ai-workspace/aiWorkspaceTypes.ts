/**
 * Shared types & 9-card More catalog for Domain 2 — AI Workspace (:3001 / :3000 -> proxy :8791).
 */

export type AiWorkspaceMainTab = 'comm' | 'note' | 'more';

export type AiExecutionMode =
  | 'single'
  | 'council_3'
  | 'council_5'
  | 'arena_gp07'
  | 'pipeline';

export type AgentModeId =
  | 'auto'
  | 'ask'
  | 'plan'
  | 'build'
  | 'debug'
  | 'test'
  | 'deep_research'
  | 'docs'
  | 'learn'
  | string;

export interface WsAgentModeSpec {
  mode_id: AgentModeId;
  label?: string;
  label_vi: string;
  description?: string;
  primary_axis?: string;
  secondary_axis?: string;
  allow_tools?: boolean;
  allow_write?: boolean;
  enabled?: boolean;
}

export interface WsKeySignalSlot {
  slot_id: string;
  provider: string;
  label: string;
  masked: string;
  present: boolean;
  http_status?: number;
  latency_ms?: number;
  ok_count?: number;
  fail_count?: number;
  stability_pct?: number;
  signal_state?: string;
  cooldown_sec?: number;
  last_error?: string;
  last_checked_utc?: string;
}

export interface WsKeySignalSummary {
  total_keys: number;
  ready_keys: number;
  healthy_probed_keys?: number;
  avg_stability_pct?: number;
  providers_ready: Record<string, boolean>;
  slots: WsKeySignalSlot[];
  checked_at_utc?: string;
}

export interface WsModeQueueItem {
  mode_id: string;
  slot_rank: number;
  card_key: string;
  provider: string;
  model_id: string;
  display_name: string;
  tier: string;
  fit_score: number;
  win_rate_pct?: number;
  reason_vi?: string;
}

export interface WsSessionPinInfo {
  session_id: string;
  pin_locked: boolean;
  pinned_provider: string;
  pinned_model_id: string;
  pinned_key_slot?: string;
  last_mode?: string;
  turn_count?: number;
  context_digest?: string;
  updated_at_utc?: string;
}

export interface WsModeSuggestion {
  run_id?: string;
  current_mode: string;
  current_label_vi: string;
  suggested_mode: string;
  suggested_label_vi: string;
  confidence: number;
  detector?: string;
  reason_vi: string;
}

export interface WsWeaponsState {
  tools: boolean;
  skills: boolean;
  mcp: boolean;
}

export interface WsPingModelResult {
  ok: boolean;
  provider: string;
  model_id: string;
  latency_ms: number;
  reply_preview?: string;
  error?: string;
  pinged_at_utc?: string;
}

export type MoreToolId =
  | 'routing-models'
  | 'pipeline-chat'
  | 'spaces'
  | 'plan'
  | 'auto-247'
  | 'fleet'
  | 'plugins'
  | 'app-updates'
  | 'design-contract';

export interface MoreToolCardSpec {
  id: MoreToolId;
  titleVi: string;
  titleEn: string;
  shortVi: string;
  shortEn: string;
  badge: string;
  descriptionVi: string;
  descriptionEn: string;
  endpointHint: string;
}

export const MORE_TOOLS_CATALOG: readonly MoreToolCardSpec[] = [
  { id: 'routing-models', titleVi: 'Định tuyến & Model Card (8 Key · L&D)', titleEn: 'Model Routing & Cards (8 Keys)', shortVi: 'Định tuyến Model', shortEn: 'Model Cards', badge: 'ROUTING', descriptionVi: 'Quản trị bể 8 khóa đa hãng, bảng Model Cards, thứ tự ưu tiên 6-slot và thống kê hiệu năng.', descriptionEn: 'Manage 8 multi-vendor keys, Model Cards, 6-slot routing priority, and performance metrics.', endpointHint: '/api/v1/workspace/brain/overview' },
  { id: 'pipeline-chat', titleVi: 'Pipeline Chat (Chuỗi Chuyên Gia)', titleEn: 'Pipeline Chat (Multi-Stage)', shortVi: 'Pipeline Chat', shortEn: 'Pipeline Chat', badge: 'PIPELINE', descriptionVi: 'Chạy dây chuyền chuyên gia nhiều trạm có Runbook Markdown và lưu vết từng bước.', descriptionEn: 'Execute multi-stage specialist pipelines with Markdown runbooks and step-by-step traces.', endpointHint: '/api/v1/workspace/pipelines' },
  { id: 'spaces', titleVi: 'Spaces (Không gian Tri thức)', titleEn: 'Knowledge Spaces', shortVi: 'Spaces', shortEn: 'Spaces', badge: 'SPACES', descriptionVi: 'Tổ chức không gian ngữ cảnh, tài liệu gắn kết và quy tắc riêng theo từng chuyên đề.', descriptionEn: 'Organize contextual spaces, attached documents, and topic-specific operating rules.', endpointHint: '/api/v1/workspace/spaces' },
  { id: 'plan', titleVi: 'Plan (Kế hoạch Vận hành)', titleEn: 'Operating Plan Pipeline', shortVi: 'Plan', shortEn: 'Plan', badge: 'PLAN', descriptionVi: 'Thiết lập các chặng lập kế hoạch và quy trình vận hành chuẩn của bộ não AI.', descriptionEn: 'Configure structured planning stages and standard operating workflows.', endpointHint: '/api/v1/workspace/brain/pipeline' },
  { id: 'auto-247', titleVi: 'Tự động hóa 24/7 (Wizard & Lịch)', titleEn: '24/7 Automation Builder', shortVi: 'Auto 24/7', shortEn: 'Auto 24/7', badge: 'AUTOMATION', descriptionVi: 'Thiết lập tự động hóa 4 bước: chọn lịch, hành động thật, phanh quota và xem lịch sử chạy.', descriptionEn: '4-step guided automation setup: schedules, live actions, quota guards, and run logs.', endpointHint: '/api/v1/workspace/automations' },
  { id: 'fleet', titleVi: 'Điều phối Đội AI (Multi-Agent)', titleEn: 'Multi-Agent Fleet Dispatch', shortVi: 'Fleet', shortEn: 'Fleet', badge: 'SWARM', descriptionVi: 'Giao mục tiêu đồng thời cho đội hình đa vai trò và theo dõi trạng thái hoàn thành.', descriptionEn: 'Dispatch parallel goals across multi-role agents and track completion states.', endpointHint: '/api/v1/workspace/fleet/runs' },
  { id: 'plugins', titleVi: 'Plugins (MCP & Kết nối)', titleEn: 'Plugins & MCP Integrations', shortVi: 'Plugins', shortEn: 'Plugins', badge: 'MCP', descriptionVi: 'Danh mục MCP Plugins, máy chủ công cụ mở rộng và trạng thái kết nối.', descriptionEn: 'Browse installed MCP plugins, tool servers, and live connection statuses.', endpointHint: '/api/v1/workspace/mcp/plugins' },
  { id: 'app-updates', titleVi: 'Cập nhật App & Changelog', titleEn: 'App Updates & Changelog', shortVi: 'Cập nhật App', shortEn: 'Changelog', badge: 'RELEASE', descriptionVi: 'Theo dõi phiên bản hệ thống, lịch sử nâng cấp và biên bản thay đổi hợp nhất.', descriptionEn: 'Track application releases, upgrade history, and consolidated changelogs.', endpointHint: '/api/v1/workspace/changelog' },
  { id: 'design-contract', titleVi: 'Design Contract (Tokens & Gate)', titleEn: 'Design Contract & System Tokens', shortVi: 'Design Contract', shortEn: 'Design Gate', badge: 'DESIGN', descriptionVi: 'Bảng chuẩn nhận diện giao diện, CSS Tokens sống, kiểm tra tương phản và Design Gate.', descriptionEn: 'Inspect unified UI identity, live CSS tokens, contrast checks, and automated Design Gate.', endpointHint: '/api/v1/workspace/design-gate' },
] as const;

export interface WsProjectItem {
  workspace_id: string;
  name: string;
  repo_path: string;
  default_branch: string;
  branches: string[];
  is_git: boolean;
}

export interface WsModelItem {
  model_id: string;
  provider: string;
  label?: string;
  tier?: string;
}

export interface WsSessionItem {
  session_id: string;
  title: string;
  workspace_id: string;
  branch: string;
  mode: string;
  model_id?: string;
  work_id?: string;
  saved?: boolean;
  updated_at?: string;
}

export interface WsToolCardEvent {
  title: string;
  command?: string;
  output?: string;
  status?: string;
  duration_ms?: number;
}

export interface WsChatMessage {
  message_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoning_trace?: string | null;
  provider?: string;
  model_id?: string;
  tier?: string;
  active_mode?: string;
  mode_label_vi?: string;
  route_source?: string;
  route_confidence?: number;
  slot_rank?: number;
  pin_state?: string;
  continuity_hydrated?: boolean;
  latency_ms?: number;
  status?: string;
  tool_cards?: WsToolCardEvent[];
  sources?: Array<{ id?: string; title?: string; url?: string; snippet?: string }>;
  parallel_branches?: Array<{ branch_id: string; provider: string; model_id: string; status: string; output: string; latency_ms?: number }>;
}
