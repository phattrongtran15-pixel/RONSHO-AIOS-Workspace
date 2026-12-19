export type HarnessMode = "mock" | "live";

export type SovereignMode = "ask" | "plan" | "build" | "audit" | "council";

export type PermissionMode = "review" | "default" | "auto" | "turbo";

export type ThinkingBudget = "off" | "low" | "medium" | "high";

export type ExecutionTopology = "single" | "council" | "gp07_arena";

export type FocusMode = "internal" | "web" | "hybrid" | "deep_research";

export type SessionStatus = "IN_PROCESS" | "DONE" | "CANCELLED" | "BLOCKED" | "ARCHIVED";

export type MessageStatus = "RUNNING" | "DONE" | "CANCELLED" | "ERROR";

export type ProviderGroup =
  | "Auto"
  | "Gemini Free Pool"
  | "OpenRouter Free"
  | "Groq / Cerebras"
  | "Local Offline";

export interface SourceChip {
  id: string;
  title: string;
  kind?: "file" | "web" | "memory" | "doc";
  path?: string;
  url?: string;
  snippet?: string;
}

export interface WorkspaceSession {
  session_id: string;
  work_id: string;
  title: string;
  workspace_id: string;
  branch: string;
  mode: SovereignMode;
  model_id: string;
  saved: boolean;
  status: SessionStatus;
  room_id?: string | null;
  auto_summary?: string;
  parent_conversation_id?: string | null;
  parent_title?: string | null;
  forked_from_message_id?: string | null;
  created_at_utc: string;
  updated_at_utc: string;
}

export interface TraceItemRecord {
  id: string;
  label: string;
  exit_code: number;
  cwd?: string;
  command: string;
  output: string;
  duration_ms: number;
}

export interface TraceGroupRecord {
  id: string;
  type: "phase" | "commands" | "files";
  title: string;
  summary?: string;
  items: TraceItemRecord[];
}

export interface ExecutionTracePayload {
  duration_ms: number;
  steps: RunStepItem[];
  trace_groups: TraceGroupRecord[];
}

export interface WorkspaceMessage {
  message_id: string;
  session_id: string;
  run_id?: string | null;
  role: "user" | "assistant" | "system";
  content: string;
  reasoning_trace?: string | null;
  execution_trace?: ExecutionTracePayload | null;
  sources: SourceChip[];
  provider?: string | null;
  model_id?: string | null;
  latency_ms?: number | null;
  tokens_out?: number | null;
  status: MessageStatus;
  created_at_utc: string;
}

export interface RunImageAttachment {
  name: string;
  mime_type: string;
  data_base64: string;
}

export interface RunRequest {
  client_run_id: string;
  session_id: string;
  prompt: string;
  mode: SovereignMode;
  permission_mode?: PermissionMode;
  model_id: string;
  thinking_budget: ThinkingBudget;
  focus_mode?: FocusMode;
  execution_mode?: ExecutionTopology;
  parallel_count?: number;
  industry_pack_id?: string;
  workspace_id: string;
  branch: string;
  images?: RunImageAttachment[];
  five_layers?: Record<string, unknown>;
  workspace_note_context?: { slug?: string | null; title: string; body_md: string } | null;
  budget?: {
    max_tokens?: number;
    timeout_sec?: number;
  };
}

export interface StageEventRecord {
  stage: string;
  label: string;
  detail: string;
  status: "running" | "done" | "blocked";
  duration_ms: number;
}

export interface RunStepItem {
  id?: string;
  title: string;
  status: "pending" | "in_progress" | "done";
}

export interface ToolCardRecord {
  title: string;
  command: string;
  output: string;
  status: string;
  exit_code?: number;
  cwd?: string;
  group_type?: "phase" | "commands" | "files";
  duration_ms: number;
}

export interface ChangedFileDelta {
  path: string;
  additions: number;
  deletions: number;
}

export interface RunTimelineData {
  startedAtMs: number;
  elapsedMs?: number;
  stages: StageEventRecord[];
  steps: RunStepItem[];
  toolCards: ToolCardRecord[];
  changedFiles: ChangedFileDelta[];
  executionTrace?: ExecutionTracePayload | null;
}

export type DispatchStrategy = "queue" | "steer";

export interface WorkspaceActionPayload {
  kind: "OPEN_NOTE" | "UPDATE_NOTE" | "NAVIGATE";
  note?: Record<string, any>;
  target?: string;
  toast?: string;
  undoable?: boolean;
}

export type HarnessEvent =
  | {
      type: "run_started";
      run_id: string;
      client_run_id: string;
      work_id: string;
      provider: string;
      model_id: string;
    }
  | {
      type: "stage_event";
      run_id: string;
      stage: string;
      label: string;
      detail: string;
      status: "running" | "done" | "blocked";
      duration_ms: number;
    }
  | {
      type: "step_update";
      run_id: string;
      steps: RunStepItem[];
    }
  | {
      type: "tool_card";
      run_id: string;
      title: string;
      command: string;
      output: string;
      status: string;
      exit_code?: number;
      cwd?: string;
      group_type?: "phase" | "commands" | "files";
      duration_ms: number;
    }
  | {
      type: "files_changed";
      run_id: string;
      files: ChangedFileDelta[];
    }
  | {
      type: "reasoning_delta";
      run_id: string;
      delta: string;
    }
  | {
      type: "message_delta";
      run_id: string;
      delta: string;
    }
  | {
      type: "source_chips";
      run_id: string;
      sources: SourceChip[];
    }
  | {
      type: "workspace_action";
      run_id: string;
      action: WorkspaceActionPayload;
    }
  | {
      type: "quota_update";
      provider: string;
      remaining_pct: number;
      failover_from?: string;
    }
  | {
      type: "run_completed";
      run_id: string;
      status: "DONE" | "CANCELLED" | "ERROR";
      latency_ms: number;
      tokens_out: number;
      execution_trace?: ExecutionTracePayload | null;
      session_title?: string;
      auto_summary?: string;
      error?: string;
    };

export interface WorkspaceWorktree {
  path: string;
  name: string;
  branch: string;
  is_main?: boolean;
}

export interface WorkspaceDescriptor {
  workspace_id: string;
  name: string;
  repo_path: string;
  default_branch: string;
  branches: string[];
  worktrees?: WorkspaceWorktree[];
  is_git?: boolean;
  exists?: boolean;
  files: string[];
}

export interface ModelDescriptor {
  model_id: string;
  label: string;
  provider: ProviderGroup;
  context_window: string;
  supports_thinking: boolean;
  is_auto?: boolean;
  tagline?: string;
}

export interface ProviderQuota {
  provider: Exclude<ProviderGroup, "Auto">;
  remaining_pct: number;
  reset_window: string;
  status: "HEALTHY" | "DEGRADED" | "EXHAUSTED";
}

export interface BootstrapResponse {
  workspaces: WorkspaceDescriptor[];
  models: ModelDescriptor[];
  quota_status: ProviderQuota[];
  active_epoch: string;
}

export interface ListSessionsParams {
  q?: string;
  saved?: boolean;
  workspace_id?: string;
}

export interface CreateSessionPayload {
  title?: string;
  workspace_id: string;
  branch: string;
  mode: SovereignMode;
  model_id: string;
}

export interface PatchSessionPayload {
  title?: string;
  saved?: boolean;
  mode?: SovereignMode;
  branch?: string;
  model_id?: string;
}

export interface CancelRunResponse {
  run_id: string;
  status: "CANCELLED";
}

export interface HarnessClient {
  readonly mode: HarnessMode;
  readonly baseUrl: string;
  getBootstrap(): Promise<BootstrapResponse>;
  listSessions(params?: ListSessionsParams): Promise<WorkspaceSession[]>;
  createSession(payload: CreateSessionPayload): Promise<WorkspaceSession>;
  patchSession(
    sessionId: string,
    payload: PatchSessionPayload
  ): Promise<WorkspaceSession>;
  duplicateSession?(sessionId: string): Promise<WorkspaceSession>;
  forkSession?(
    sessionId: string,
    messageId: string
  ): Promise<WorkspaceSession>;
  listMessages(sessionId: string): Promise<WorkspaceMessage[]>;
  startRun(
    sessionId: string,
    request: RunRequest,
    onEvent: (event: HarnessEvent) => void,
    signal?: AbortSignal
  ): Promise<void>;
  cancelRun(runIdOrClientRunId: string): Promise<CancelRunResponse>;
}

export const WORKSPACE_API_PATH = "/api/v1/workspace";

export function resolveHarnessBaseUrl(rawBaseUrl?: string): string {
  const trimmed = (rawBaseUrl ?? "").trim().replace(/\/+$/, "");
  return `${trimmed}${WORKSPACE_API_PATH}`;
}

export function resolveHarnessMode(rawMode?: string): HarnessMode {
  return rawMode?.trim().toLowerCase() === "mock" ? "mock" : "live";
}
