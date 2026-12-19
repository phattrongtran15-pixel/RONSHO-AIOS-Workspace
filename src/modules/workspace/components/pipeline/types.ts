export interface PipelineProject {
  id: string;
  name: string;
  description: string;
  icon: string;
  runbook_md: string;
  step_count?: number;
  created_at: number;
  updated_at: number;
}

export interface PipelineStep {
  id: string;
  pipeline_id: string;
  step_order: number;
  name: string;
  handle: string;
  title: string;
  industry: string;
  identity: string;
  instructions: string;
  provider: string;
  model: string;
  runtime: "api" | "web" | "local" | string;
  tools: string[];
  color: string;
  enabled: boolean;
}

export interface PipelineSession {
  id: string;
  pipeline_id: string;
  pipeline_name?: string;
  pipeline_icon?: string;
  title: string;
  status: string;
  msg_count?: number;
  created_at: number;
  updated_at: number;
}

export interface PipelineMessage {
  id: string;
  session_id: string;
  sender_type: "user" | "agent" | string;
  step_id?: string | null;
  step_order?: number;
  sender_name: string;
  sender_handle: string;
  sender_title: string;
  provider: string;
  model: string;
  runtime: string;
  content: string;
  tools_used: string[];
  latency_ms: number;
  created_at: number;
}

export interface PipelineArtifact {
  id: string;
  session_id: string;
  step_id?: string | null;
  title: string;
  kind: string;
  content: string;
  author_name: string;
  votes: number;
  created_at: number;
}

export interface PipelineStateResponse {
  ok: boolean;
  db: string;
  pipelines: PipelineProject[];
  sessions: PipelineSession[];
  active_pipeline_id: string | null;
  active_session_id: string | null;
  steps: PipelineStep[];
  messages: PipelineMessage[];
  artifacts: PipelineArtifact[];
}

export const PIPELINE_REFRESH_EVENT = "ronsho:pipeline-refresh";

export function normalizeApiBase(rawBaseUrl: string): string {
  return (rawBaseUrl || "")
    .replace(/\/+$/, "")
    .replace(/\/api\/v1\/workspace$/i, "");
}

export function formatShortTime(ts: number): string {
  if (!ts) return "";
  const diff = Math.max(0, Math.floor(Date.now() / 1000 - ts));
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export const AVAILABLE_TOOLS = [
  "web_search",
  "artifacts",
  "ui_spec",
  "code_sandbox",
  "risk_audit",
  "local_mcp",
  "file_io",
];

export const MODEL_PRESETS: Array<{ label: string; provider: string; model: string }> = [
  { label: "Auto (Theo vai trò)", provider: "auto", model: "auto" },
  { label: "Gemini 3.1 Flash Lite", provider: "gemini", model: "gemini-3.1-flash-lite" },
  { label: "Groq · GPT-OSS 120B", provider: "groq", model: "openai/gpt-oss-120b" },
  { label: "OpenRouter · Free", provider: "openrouter", model: "openrouter/free" },
];
