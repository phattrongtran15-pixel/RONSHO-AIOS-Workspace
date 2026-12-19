import type { SourceChip, WorkspaceSession } from "../contracts/harness";
import type { AutomationRecipe } from "../components/CockpitViews";

/* ── Bot Room Multi-AI Members ───────────────────────────────────────────── */

export interface BotMember {
  handle: string; // e.g. "@architect"
  name: string;
  role: string;
  model: string;
  initials: string;
  accentBg: string;
  accentText: string;
}

export const BOT_ROOM_MEMBERS: BotMember[] = [
  {
    handle: "@architect",
    name: "Architect",
    role: "Systems Design",
    model: "gemini-4-argon",
    initials: "AR",
    accentBg: "bg-[#24160B] border-[#FF790F]/50",
    accentText: "text-[#FF790F]",
  },
  {
    handle: "@auditor",
    name: "Auditor",
    role: "Security & Invariants",
    model: "deepseek-r1-free",
    initials: "AU",
    accentBg: "bg-[#164E3F]/60 border-[#87C9AB]/50",
    accentText: "text-[#87C9AB]",
  },
  {
    handle: "@council",
    name: "Council",
    role: "Consensus Synthesizer",
    model: "auto-council",
    initials: "CN",
    accentBg: "bg-[#221A0E] border-[#F5B942]/50",
    accentText: "text-[#F5B942]",
  },
  {
    handle: "@ops",
    name: "Ops Runner",
    role: "Tailscale & CI",
    model: "llama-3.3-70b-groq",
    initials: "OP",
    accentBg: "bg-[#121D2B] border-[#60A5FA]/50",
    accentText: "text-[#93C5FD]",
  },
];

export function matchBotMentions(prompt: string): BotMember[] {
  const match = prompt.match(/(?:^|\s)@([\w-]*)$/);
  if (!match) return [];
  const query = (match[1] ?? "").toLowerCase();
  return BOT_ROOM_MEMBERS.filter(
    (bot) =>
      bot.handle.slice(1).toLowerCase().includes(query) ||
      bot.name.toLowerCase().includes(query) ||
      bot.role.toLowerCase().includes(query)
  );
}

/* ── Plan & Issues (Linear-style Project -> Cycle -> Issue) ──────────────── */

export type IssueStatus = "Backlog" | "In Progress" | "In Review" | "Done";

export interface AiContributorBadge {
  role: string;
  model: string;
}

export interface WorkspaceIssue {
  id: string;
  key: string;
  title: string;
  projectId: string;
  projectName: string;
  cycle: string;
  status: IssueStatus;
  priority: "P0" | "P1" | "P2";
  primaryAssignee: string;
  aiContributors: AiContributorBadge[];
  workId: string;
  handoff?: {
    from: string;
    to: string;
    summary: string;
    readyForReview: boolean;
  };
}

export const INITIAL_ISSUES: WorkspaceIssue[] = [
  {
    id: "iss-1",
    key: "RON-104",
    title: "Enforce client_run_id pre-handshake SSE cancel guarantee",
    projectId: "ws-ronsho-aios",
    projectName: "RONSHO-AIOS",
    cycle: "Cycle 14 · Wave 1A",
    status: "In Review",
    priority: "P0",
    primaryAssignee: "Captain Ron",
    aiContributors: [
      { role: "Architect", model: "gemini-4-argon" },
      { role: "Auditor", model: "deepseek-r1" },
    ],
    workId: "WRK-2026-0418",
    handoff: {
      from: "Auditor (deepseek-r1)",
      to: "Captain Ron",
      summary: "All 3 cancel race tests green; ready for Sovereign Approval Gate.",
      readyForReview: true,
    },
  },
  {
    id: "iss-2",
    key: "RON-108",
    title: "Wire 4-provider quota circuit breaker with <15% failover",
    projectId: "ws-control-hub-v3",
    projectName: "Control Hub V3",
    cycle: "Cycle 14 · Wave 1A",
    status: "In Progress",
    priority: "P0",
    primaryAssignee: "Captain Ron",
    aiContributors: [
      { role: "Builder", model: "qwen2.5-coder" },
      { role: "Council", model: "auto-quota" },
    ],
    workId: "WRK-2026-0419",
    handoff: {
      from: "Builder (qwen2.5-coder)",
      to: "Auditor (deepseek-r1)",
      summary: "Patch staged on main (+31 -9); awaiting invariant check.",
      readyForReview: false,
    },
  },
  {
    id: "iss-3",
    key: "RON-112",
    title: "Caddy X-Accel-Buffering: no & 15s mobile Tailscale keep-alive",
    projectId: "ws-personal-ops",
    projectName: "Personal Ops",
    cycle: "Cycle 14 · Wave 1A",
    status: "Done",
    priority: "P1",
    primaryAssignee: "Captain Ron",
    aiContributors: [{ role: "Ops", model: "llama-3.3-groq" }],
    workId: "WRK-2026-0420",
  },
  {
    id: "iss-4",
    key: "RON-119",
    title: "Wave 1B persistent cross-session personal memory ledger",
    projectId: "ws-ronsho-aios",
    projectName: "RONSHO-AIOS",
    cycle: "Cycle 15 · Wave 1B",
    status: "Backlog",
    priority: "P1",
    primaryAssignee: "Captain Ron",
    aiContributors: [{ role: "Architect", model: "gemini-3.8-flash" }],
    workId: "WRK-2026-0424",
  },
];

/* ── Knowledge Spaces (Perplexity-style) ─────────────────────────────────── */

export interface KnowledgeSpace {
  id: string;
  name: string;
  projectId: string;
  projectName: string;
  description: string;
  pinnedDocs: Array<{ id: string; title: string; path: string; kind: "spec" | "code" | "ops" }>;
  rules: string[];
}

export const INITIAL_SPACES: KnowledgeSpace[] = [
  {
    id: "spc-aios",
    name: "RONSHO-AIOS Architecture",
    projectId: "ws-ronsho-aios",
    projectName: "RONSHO-AIOS",
    description: "Headless HarnessClient contracts, SSE framing specs, and Work ID ledger invariants.",
    pinnedDocs: [
      { id: "doc-1", title: "harness.ts (Locked Contract)", path: "src/contracts/harness.ts", kind: "code" },
      { id: "doc-2", title: "SSE Cancel Race Spec", path: "docs/ADR-014-sse-cancel.md", kind: "spec" },
      { id: "doc-3", title: "Stream Hub Implementation", path: "daemon/sse/stream_hub.go", kind: "code" },
    ],
    rules: [
      "Never import LLM SDKs directly in frontend bundles — all transport routes via /api/v1/workspace.",
      "Always emit client_run_id before POST /sessions/:id/runs for instant Stop/Cancel.",
    ],
  },
  {
    id: "spc-hub",
    name: "Control Hub Quota Mesh",
    projectId: "ws-control-hub-v3",
    projectName: "Control Hub V3",
    description: "4-provider free pool rotation rules, 429 failover ladders, and local Ollama fallback.",
    pinnedDocs: [
      { id: "doc-4", title: "circuit_breaker.rs", path: "mesh/failover/circuit_breaker.rs", kind: "code" },
      { id: "doc-5", title: "providers.toml", path: "config/providers.toml", kind: "ops" },
    ],
    rules: [
      "Fail over automatically when remaining_pct drops below 15% or HTTP 429 occurs.",
      "Prefer $0.00 sovereign pools; escalate to local/deepseek-r1-8b on full exhaustion.",
    ],
  },
  {
    id: "spc-ops",
    name: "Tailscale & Personal Ops",
    projectId: "ws-personal-ops",
    projectName: "Personal Ops",
    description: "Private WireGuard routing, Caddy reverse-proxy buffering, and mobile PWA rules.",
    pinnedDocs: [
      { id: "doc-6", title: "Caddyfile (No Buffering)", path: "caddy/Caddyfile", kind: "ops" },
      { id: "doc-7", title: "Tailscale ACL Policy", path: "ops/tailnet-acl.hujson", kind: "ops" },
    ],
    rules: [
      "Keep X-Accel-Buffering: no and 15-second : keep-alive comment frames active.",
    ],
  },
];

/* ── Automations Watchlist 24/7 Alerts ───────────────────────────────────── */

export interface WatchlistAlert {
  id: string;
  severity: "warning" | "info" | "critical";
  title: string;
  detail: string;
  source: string;
  timestamp: string;
  status: "PENDING" | "APPROVED" | "DISMISSED";
  suggestedAction: string;
}

export const INITIAL_WATCHLIST_ALERTS: WatchlistAlert[] = [
  {
    id: "wl-1",
    severity: "warning",
    title: "OpenRouter Free pool dropped to 18% remaining",
    detail: "Auto Quota Saver recommends pre-warming Groq / Cerebras for upcoming Council runs.",
    source: "Quota Watchdog · Control Hub V3",
    timestamp: "3m ago",
    status: "PENDING",
    suggestedAction: "Shift priority weight to Groq / Cerebras",
  },
  {
    id: "wl-2",
    severity: "info",
    title: "Caddy mobile SSE keep-alive verified (14.9s cadence)",
    detail: "Zero dropped frames across 24 consecutive Tailscale iOS probes.",
    source: "Tailscale Probe · Personal Ops",
    timestamp: "19m ago",
    status: "PENDING",
    suggestedAction: "Record green snapshot in AIOS.db",
  },
  {
    id: "wl-3",
    severity: "critical",
    title: "Pending WAL checkpoint on AIOS.db (>42MB journal)",
    detail: "Approve safe TRUNCATE checkpoint during idle window to keep read latency <2ms.",
    source: "Ledger Daemon · RONSHO-AIOS",
    timestamp: "41m ago",
    status: "PENDING",
    suggestedAction: "Run PRAGMA wal_checkpoint(TRUNCATE)",
  },
];

/* ── Cockpit: Agent Fleet (Orca) & Trace & Eval (LangSmith) ──────────────── */

export interface AgentWorktree {
  id: string;
  worktree: string;
  branch: string;
  agentRole: string;
  model: string;
  status: "RUNNING" | "IDLE" | "WAITING_GATE";
  cpuPct: number;
  chatSummary: string;
  cliLines: string[];
}

export const INITIAL_AGENT_FLEET: AgentWorktree[] = [
  {
    id: "wt-1",
    worktree: "~/worktrees/ronsho-sse-cancel",
    branch: "feat/sse-cancel",
    agentRole: "Auditor Agent",
    model: "deepseek-r1-free",
    status: "RUNNING",
    cpuPct: 34,
    chatSummary:
      "Validating pre-start cancel race window across MockHarnessClient and stream_hub.go. 14/14 assertions passing.",
    cliLines: [
      "$ git worktree list --porcelain | grep sse-cancel",
      "worktree /srv/ronsho/wt-sse-cancel [branch refs/heads/feat/sse-cancel]",
      "$ go test ./daemon/sse/... -race -count=1",
      "ok   ronsho/daemon/sse   0.418s  (client_run_id cancel verified)",
    ],
  },
  {
    id: "wt-2",
    worktree: "~/worktrees/control-hub-failover",
    branch: "main",
    agentRole: "Builder Agent",
    model: "gemini-4-argon",
    status: "WAITING_GATE",
    cpuPct: 12,
    chatSummary:
      "Staged circuit breaker threshold update (<15% + HTTP 429). Waiting on Captain Ron's Sovereign Approval Gate.",
    cliLines: [
      "$ cargo test --package failover-mesh",
      "test ladder::auto_failover_on_429 ... ok",
      "[GATE] Awaiting RON_HUMAN_SOVEREIGN approval before git push",
    ],
  },
  {
    id: "wt-3",
    worktree: "~/worktrees/ops-tailscale-edge",
    branch: "prod-gateway",
    agentRole: "Ops Watchdog",
    model: "llama-3.3-70b-groq",
    status: "IDLE",
    cpuPct: 4,
    chatSummary:
      "Hourly Caddy SSE buffering probe healthy. X-Accel-Buffering: no confirmed on all tailnet peers.",
    cliLines: [
      "$ curl -sI https://ronsho-workstation.tail9a2f.ts.net/api/v1/workspace/bootstrap",
      "HTTP/2 200 · x-accel-buffering: no · latency: 21ms",
    ],
  },
];

export interface TraceSpan {
  id: string;
  label: string;
  service: string;
  startMs: number;
  durationMs: number;
  status: "OK" | "CLEAN";
}

export const TRACE_WATERFALL_SPANS: TraceSpan[] = [
  { id: "sp-1", label: "Harness Auth & Epoch Check", service: "gateway", startMs: 0, durationMs: 28, status: "OK" },
  { id: "sp-2", label: "AIOS.db Context & Space Retrieval", service: "memory", startMs: 28, durationMs: 74, status: "OK" },
  { id: "sp-3", label: "Auto Quota Router + Prefill", service: "router", startMs: 102, durationMs: 186, status: "OK" },
  { id: "sp-4", label: "SSE Token Stream (412 tok)", service: "gemini-pool", startMs: 288, durationMs: 640, status: "OK" },
  { id: "sp-5", label: "Sovereign Guardrails Scan", service: "guardrails", startMs: 928, durationMs: 36, status: "CLEAN" },
];

export interface GoldenEvalModel {
  rank: number;
  model: string;
  provider: string;
  score: number;
  passAt1: string;
  medianMs: number;
  cost: string;
}

export const GOLDEN_EVAL_LEADERBOARD: GoldenEvalModel[] = [
  { rank: 1, model: "gemini-4-argon", provider: "Gemini Free Pool", score: 94.8, passAt1: "93.2%", medianMs: 820, cost: "$0.00" },
  { rank: 2, model: "deepseek/deepseek-r1:free", provider: "OpenRouter Free", score: 93.1, passAt1: "91.6%", medianMs: 1140, cost: "$0.00" },
  { rank: 3, model: "gemini-3.8-flash", provider: "Gemini Free Pool", score: 91.4, passAt1: "89.8%", medianMs: 410, cost: "$0.00" },
  { rank: 4, model: "qwen/qwen-2.5-coder-32b:free", provider: "OpenRouter Free", score: 90.2, passAt1: "88.9%", medianMs: 690, cost: "$0.00" },
  { rank: 5, model: "llama-3.3-70b-versatile", provider: "Groq / Cerebras", score: 88.7, passAt1: "87.1%", medianMs: 245, cost: "$0.00" },
  { rank: 6, model: "local/deepseek-r1-8b", provider: "Local Offline", score: 83.5, passAt1: "81.4%", medianMs: 530, cost: "$0.00" },
];

/* ── Artifact Panel Version History + Pure Diff Helper ───────────────────── */

export interface ArtifactVersion {
  version: "v1" | "v2" | "v3";
  label: string;
  timestamp: string;
  summary: string;
  content: string;
}

export const INITIAL_ARTIFACT_VERSIONS: ArtifactVersion[] = [
  {
    version: "v1",
    label: "Initial SSE Cancel Draft",
    timestamp: "14:12 UTC",
    summary: "Baseline cancel route using server run_id only.",
    content: `# Sovereign SSE Cancel Contract (v1)

## Cancel Endpoint
POST /api/v1/workspace/runs/:run_id/cancel

## Behavior
1. Abort active browser fetch via AbortController.
2. Wait for run_started event before cancelling on server.
3. Mark assistant message status as CANCELLED.`,
  },
  {
    version: "v2",
    label: "Pre-Handshake client_run_id",
    timestamp: "15:04 UTC",
    summary: "Added synchronous crypto.randomUUID() client_run_id before POST.",
    content: `# Sovereign SSE Cancel Contract (v2)

## Cancel Endpoint
POST /api/v1/workspace/runs/:run_id_or_client_run_id/cancel

## Behavior
1. Generate client_run_id = crypto.randomUUID() before POST.
2. Abort active browser fetch immediately via AbortController.
3. Dispatch cancel using activeRunId || clientRunId (no handshake wait).
4. Mark assistant message status as CANCELLED.`,
  },
  {
    version: "v3",
    label: "Tailscale Keep-Alive Hardened",
    timestamp: "16:40 UTC",
    summary: "Added X-Accel-Buffering: no and 15s SSE comment filtering.",
    content: `# Sovereign SSE Cancel Contract (v3)

## Cancel Endpoint
POST /api/v1/workspace/runs/:run_id_or_client_run_id/cancel

## Behavior
1. Generate client_run_id = crypto.randomUUID() synchronously before POST.
2. Abort active browser fetch immediately via AbortController.
3. Dispatch cancel using activeRunId || clientRunId (idempotent teardown).
4. Enforce X-Accel-Buffering: no and ignore 15s ': keep-alive' SSE comments.
5. Mark assistant message and Work ID ledger status as CANCELLED.`,
  },
];

export interface SimpleDiffLine {
  kind: "same" | "add" | "del";
  text: string;
}

export function computeSimpleLineDiff(
  previousText: string,
  currentText: string
): SimpleDiffLine[] {
  const prevLines = previousText.split("\n");
  const currLines = currentText.split("\n");
  const prevSet = new Set(prevLines);
  const currSet = new Set(currLines);
  const result: SimpleDiffLine[] = [];

  for (const line of prevLines) {
    if (!currSet.has(line)) {
      result.push({ kind: "del", text: line });
    }
  }
  for (const line of currLines) {
    if (prevSet.has(line)) {
      result.push({ kind: "same", text: line });
    } else {
      result.push({ kind: "add", text: line });
    }
  }
  return result;
}

/* ── Ranked Sources (Internal vs Web) ────────────────────────────────────── */

export interface RankedSourceItem {
  rank: number;
  id: string;
  title: string;
  origin: "Internal" | "Web";
  location: string;
  snippet: string;
  score: number;
}

export function buildRankedSources(
  sessionSources: readonly SourceChip[]
): RankedSourceItem[] {
  const base: RankedSourceItem[] = [];
  const seen = new Set<string>();

  for (const chip of sessionSources) {
    if (seen.has(chip.title)) continue;
    seen.add(chip.title);
    base.push({
      rank: base.length + 1,
      id: chip.id,
      title: chip.title,
      origin: chip.kind === "web" ? "Web" : "Internal",
      location: chip.path || chip.url || "RONSHO-AIOS Workspace",
      snippet:
        chip.snippet ||
        "Referenced directly by the active harness run in the current Work ID ledger.",
      score: Math.max(82, 99 - base.length * 3),
    });
  }

  const defaults: Array<Omit<RankedSourceItem, "rank">> = [
    {
      id: "src-int-harness",
      title: "src/contracts/harness.ts",
      origin: "Internal",
      location: "RONSHO-AIOS · wave-1a-mvp",
      snippet: "Defines locked HarnessClient endpoints, RunRequest, and client_run_id cancel contract.",
      score: 98,
    },
    {
      id: "src-int-stream",
      title: "daemon/sse/stream_hub.go",
      origin: "Internal",
      location: "RONSHO-AIOS · daemon/sse",
      snippet: "Handles idempotent cancel lookup by server run_id or frontend client_run_id.",
      score: 94,
    },
    {
      id: "src-web-sse",
      title: "WHATWG Server-Sent Events Spec",
      origin: "Web",
      location: "https://html.spec.whatwg.org/multipage/server-sent-events.html",
      snippet: "Lines beginning with a colon (:) are ignored as keep-alive comment frames by compliant parsers.",
      score: 91,
    },
    {
      id: "src-web-caddy",
      title: "Caddy reverse_proxy flush_interval Docs",
      origin: "Web",
      location: "https://caddyserver.com/docs/caddyfile/directives/reverse_proxy",
      snippet: "Setting flush_interval -1 and X-Accel-Buffering: no streams SSE chunks with zero proxy buffering.",
      score: 88,
    },
  ];

  for (const item of defaults) {
    if (seen.has(item.title)) continue;
    seen.add(item.title);
    base.push({ ...item, rank: base.length + 1 });
  }

  return base;
}

/* ── Global Command Palette Search Helper ────────────────────────────────── */

export type CommandPaletteCategory =
  | "Sessions"
  | "Issues"
  | "Spaces"
  | "Recipes"
  | "Settings";

export interface CommandPaletteItem {
  id: string;
  category: CommandPaletteCategory;
  title: string;
  subtitle: string;
  actionKey: string;
}

export function buildCommandPaletteItems(params: {
  sessions: readonly WorkspaceSession[];
  issues: readonly WorkspaceIssue[];
  spaces: readonly KnowledgeSpace[];
  recipes: readonly AutomationRecipe[];
}): CommandPaletteItem[] {
  const items: CommandPaletteItem[] = [];

  for (const s of params.sessions) {
    items.push({
      id: `cmd-ses-${s.session_id}`,
      category: "Sessions",
      title: s.title,
      subtitle: `${s.work_id} · ${s.branch}`,
      actionKey: `session:${s.session_id}`,
    });
  }

  for (const iss of params.issues) {
    items.push({
      id: `cmd-iss-${iss.id}`,
      category: "Issues",
      title: `${iss.key} · ${iss.title}`,
      subtitle: `${iss.projectName} · ${iss.status}`,
      actionKey: `issue:${iss.id}`,
    });
  }

  for (const spc of params.spaces) {
    items.push({
      id: `cmd-spc-${spc.id}`,
      category: "Spaces",
      title: spc.name,
      subtitle: `${spc.projectName} · ${spc.pinnedDocs.length} pinned docs`,
      actionKey: `space:${spc.id}`,
    });
  }

  for (const rec of params.recipes) {
    items.push({
      id: `cmd-rec-${rec.id}`,
      category: "Recipes",
      title: rec.name,
      subtitle: `${rec.schedule} · ${rec.workspace}`,
      actionKey: `recipe:${rec.id}`,
    });
  }

  items.push(
    {
      id: "cmd-set-harness",
      category: "Settings",
      title: "Harness & Connection (MOCK / LIVE)",
      subtitle: "Settings Center · General",
      actionKey: "settings:harness",
    },
    {
      id: "cmd-set-remote",
      category: "Settings",
      title: "Remote & Mobile (Tailscale QR)",
      subtitle: "Settings Center · General",
      actionKey: "settings:remote",
    },
    {
      id: "cmd-set-providers",
      category: "Settings",
      title: "AI Providers & Quota Pools",
      subtitle: "Settings Center · AI & Harness",
      actionKey: "settings:providers",
    }
  );

  return items;
}

export function searchCommandPalette(
  items: readonly CommandPaletteItem[],
  query: string
): CommandPaletteItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...items];
  return items.filter((item) =>
    `${item.category} ${item.title} ${item.subtitle}`
      .toLowerCase()
      .includes(normalized)
  );
}
