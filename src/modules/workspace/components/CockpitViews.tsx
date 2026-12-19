import React, { useEffect, useState } from "react";
import {
  Play,
  Plug,
  Clock,
  CheckCircle2,
  PauseCircle,
  GitBranch,
  Terminal,
  MessageSquare,
  ShieldCheck,
  AlertTriangle,
  Bell,
  Check,
  X,
  Activity,
  Award,
} from "lucide-react";
import type {
  HarnessMode,
  ProviderQuota,
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../contracts/harness";
import {
  GOLDEN_EVAL_LEADERBOARD,
  INITIAL_AGENT_FLEET,
  TRACE_WATERFALL_SPANS,
  type WatchlistAlert,
} from "../utils/workspaceShellData";
import { FleetPanel } from "./FleetPanel";
import { AutoSchedulerPanel } from "./AutoSchedulerPanel";

export interface AutomationRecipe {
  id: string;
  name: string;
  schedule: string;
  workspace: string;
  enabled: boolean;
  lastRun: string;
  prompt: string;
  lastStatus?: string;
  lastResult?: string;
}

export interface McpPluginEntry {
  id: string;
  name: string;
  transport: string;
  toolsCount: number;
  connected: boolean;
  scope: string;
}

export const INITIAL_RECIPES: AutomationRecipe[] = [
  {
    id: "auto-quota-watch",
    name: "24/7 Quota Failover Watchdog",
    schedule: "Every 15m",
    workspace: "Control Hub V3",
    enabled: true,
    lastRun: "4m ago",
    prompt:
      "Run a quota health check across Gemini Free Pool and OpenRouter Free and summarize failover readiness.",
  },
  {
    id: "auto-sse-heartbeat",
    name: "Tailscale SSE Keep-Alive Probe",
    schedule: "Hourly",
    workspace: "Personal Ops",
    enabled: true,
    lastRun: "28m ago",
    prompt:
      "Verify X-Accel-Buffering and 15-second keep-alive comment frames on the Tailscale gateway.",
  },
  {
    id: "auto-work-digest",
    name: "Nightly Work ID Ledger Digest",
    schedule: "Daily 00:00 UTC",
    workspace: "RONSHO-AIOS",
    enabled: false,
    lastRun: "1d ago",
    prompt:
      "Summarize completed and in-process Work IDs across RONSHO-AIOS for the current epoch.",
  },
];

export const INITIAL_MCP_PLUGINS: McpPluginEntry[] = [
  {
    id: "mcp-git-diff",
    name: "git-workspace-mcp",
    transport: "stdio · local",
    toolsCount: 6,
    connected: true,
    scope: "Branch status, file diffs, patch review",
  },
  {
    id: "mcp-work-ledger",
    name: "ronsho-ledger-mcp",
    transport: "sse · 127.0.0.1:8791",
    toolsCount: 4,
    connected: true,
    scope: "Work ID indexing, epoch snapshots, provenance",
  },
  {
    id: "mcp-tailscale-edge",
    name: "tailscale-probe-mcp",
    transport: "http · tailnet",
    toolsCount: 3,
    connected: true,
    scope: "Peer reachability, Caddy buffering verification",
  },
  {
    id: "mcp-browser-capture",
    name: "headless-browser-mcp",
    transport: "stdio · sandbox",
    toolsCount: 5,
    connected: false,
    scope: "DOM inspection & viewport capture (Wave 2)",
  },
];

/* ── Automations (Goose-style Recipes + Watchlist 24/7 Alert Feed) ───────── */

interface AutomationsViewProps {
  recipes: AutomationRecipe[];
  alerts: WatchlistAlert[];
  onToggleRecipe: (id: string) => void;
  onRunRecipe: (recipe: AutomationRecipe) => void;
  onApproveAlert: (alertId: string) => void;
  onDismissAlert: (alertId: string) => void;
}

export const AutomationsView: React.FC<AutomationsViewProps> = ({
  recipes,
  alerts,
  onToggleRecipe,
  onRunRecipe,
  onApproveAlert,
  onDismissAlert,
}) => {
  const pendingCount = alerts.filter((a) => a.status === "PENDING").length;

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#30332E] pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-xl font-semibold text-[#F3EEDF]">
                Automations
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#164E3F]/50 border border-[#87C9AB]/40 text-[#87C9AB] text-[10px] font-mono font-semibold uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#87C9AB] animate-pulse" />
                LIVE 24/7
              </span>
            </div>
            <p className="mt-1 text-xs text-[#A8ACA3]">
              Lịch chạy nền 24/7 thực lưu SQLite AIOS.db &amp; Watchlist cảnh báo trực tiếp trên PC.
            </p>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span className="text-[#87C9AB]">
              {recipes.filter((r) => r.enabled).length}/{recipes.length} recipes
            </span>
            <span className="text-[#30332E]">·</span>
            <span className="text-[#FF790F]">{pendingCount} alerts pending</span>
          </div>
        </div>

        {/* Real SQLite Scheduler (Cron + Once + Run History + Quota Auto-Cutoff) */}
        <AutoSchedulerPanel />

        {/* Section 1: Goose-style 1-click Recipe Cards */}
        <section className="space-y-2.5" aria-label="Automation recipes">
          <div className="text-xs font-semibold text-[#A8ACA3] px-0.5">
            1-Click Recipes
          </div>
          <div className="space-y-2.5">
            {recipes.map((recipe) => (
              <div
                key={recipe.id}
                className="rounded-xl border border-[#30332E] bg-[#101211] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    {recipe.enabled ? (
                      <CheckCircle2 className="w-4 h-4 text-[#87C9AB] shrink-0" />
                    ) : (
                      <PauseCircle className="w-4 h-4 text-[#82877D] shrink-0" />
                    )}
                    <h2 className="text-sm font-medium text-[#F3EEDF] truncate">
                      {recipe.name}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-mono text-[#82877D] sm:pl-6">
                    <span className="inline-flex items-center gap-1 text-[#A8ACA3]">
                      <Clock className="w-3 h-3" />
                      {recipe.schedule}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{recipe.workspace}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Last: {recipe.lastRun}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleRecipe(recipe.id)}
                    aria-pressed={recipe.enabled}
                    className={`h-8 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      recipe.enabled
                        ? "bg-[#164E3F]/50 border-[#87C9AB]/40 text-[#87C9AB]"
                        : "bg-[#080A09] border-[#30332E] text-[#A8ACA3] hover:text-[#F3EEDF]"
                    }`}
                  >
                    {recipe.enabled ? "Active" : "Paused"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRunRecipe(recipe)}
                    className="h-8 px-3 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Run Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: Watchlist 24/7 Alert Feed with 1-click Approve */}
        <section className="space-y-2.5" aria-label="Watchlist 24/7 alert feed">
          <div className="flex flex-wrap items-center justify-between gap-1.5 px-0.5">
            <span className="text-xs font-semibold text-[#A8ACA3] inline-flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
              Watchlist 24/7 Alert Feed
            </span>
            <span className="font-mono text-[11px] text-[#82877D]">
              Sovereign 1-click approval queue
            </span>
          </div>

          <div className="space-y-2.5">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="rounded-xl border border-[#30332E] bg-[#101211] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTriangle
                      className={`w-3.5 h-3.5 shrink-0 ${
                        alert.severity === "critical"
                          ? "text-[#F87171]"
                          : alert.severity === "warning"
                          ? "text-[#F5B942]"
                          : "text-[#87C9AB]"
                      }`}
                    />
                    <span className="text-xs font-semibold text-[#F3EEDF]">
                      {alert.title}
                    </span>
                    <span className="font-mono text-[10.5px] text-[#82877D]">
                      {alert.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-[#A8ACA3] sm:pl-5.5 leading-snug">
                    {alert.detail}
                  </p>
                  <div className="sm:pl-5.5 text-[11px] font-mono text-[#82877D]">
                    {alert.source} · Action:{" "}
                    <span className="text-[#DFDCD0]">{alert.suggestedAction}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {alert.status === "PENDING" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onApproveAlert(alert.id)}
                        className="h-8 px-3 rounded-lg bg-[#164E3F] hover:bg-[#1C6350] border border-[#87C9AB]/40 text-[#87C9AB] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissAlert(alert.id)}
                        aria-label={`Dismiss ${alert.title}`}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#30332E] bg-[#080A09] hover:bg-[#1A1C1A] text-[#82877D] hover:text-[#F3EEDF]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <span
                      className={`px-2.5 py-1 rounded-md border font-mono text-[11px] ${
                        alert.status === "APPROVED"
                          ? "bg-[#164E3F]/40 border-[#87C9AB]/40 text-[#87C9AB]"
                          : "bg-[#1A1C1A] border-[#30332E] text-[#82877D]"
                      }`}
                    >
                      {alert.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

/* ── Plugins (MCP) View ──────────────────────────────────────────────────── */

interface PluginsViewProps {
  plugins: McpPluginEntry[];
  onTogglePlugin: (id: string) => void;
}

export const PluginsView: React.FC<PluginsViewProps> = ({
  plugins,
  onTogglePlugin,
}) => {
  const [filter, setFilter] = useState("");
  const visible = plugins.filter((p) =>
    `${p.name} ${p.scope}`.toLowerCase().includes(filter.trim().toLowerCase())
  );

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#30332E] pb-4">
          <div>
            <h1 className="font-display text-xl font-semibold text-[#F3EEDF]">
              Plugins (MCP)
            </h1>
            <p className="mt-1 text-xs text-[#A8ACA3]">
              Model Context Protocol servers orchestrated behind the headless RON-SHO daemon.
            </p>
          </div>
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter MCP servers..."
            aria-label="Filter MCP plugins"
            className="h-8 w-full sm:w-52 px-3 rounded-lg bg-[#101211] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]/70"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visible.map((plugin) => (
            <div
              key={plugin.id}
              className="rounded-xl border border-[#30332E] bg-[#101211] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#F3EEDF]">
                    <Plug
                      className={`w-3.5 h-3.5 ${
                        plugin.connected ? "text-[#87C9AB]" : "text-[#82877D]"
                      }`}
                    />
                    {plugin.name}
                  </span>
                  <span
                    className={`font-mono text-[11px] ${
                      plugin.connected ? "text-[#87C9AB]" : "text-[#82877D]"
                    }`}
                  >
                    {plugin.connected ? "Connected" : "Standby"}
                  </span>
                </div>
                <p className="text-xs text-[#A8ACA3] leading-relaxed">
                  {plugin.scope}
                </p>
              </div>

              <div className="pt-2 border-t border-[#30332E]/60 flex items-center justify-between text-[11px] font-mono text-[#82877D]">
                <span>
                  {plugin.transport} · {plugin.toolsCount} tools
                </span>
                <button
                  type="button"
                  onClick={() => onTogglePlugin(plugin.id)}
                  className="text-xs font-sans font-medium text-[#FF790F] hover:underline"
                >
                  {plugin.connected ? "Disconnect" : "Enable"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ── RON-SHO Cockpit (2 Sub-Tabs: Agent Fleet + Trace & Eval) ────────────── */

interface CockpitOverviewProps {
  activeEpoch: string;
  harnessMode: HarnessMode;
  workspaces: WorkspaceDescriptor[];
  sessions: WorkspaceSession[];
  quotaStatus: ProviderQuota[];
  onOpenSession: (session: WorkspaceSession) => void;
  onNewSession: () => void;
}

export const CockpitOverview: React.FC<CockpitOverviewProps> = ({
  activeEpoch,
  harnessMode,
  workspaces,
  sessions,
  onNewSession,
}) => {
  const [subTab, setSubTab] = useState<"fleet" | "trace">("fleet");
  const [fleetViewMode, setFleetViewMode] = useState<"chat" | "cli">("chat");
  const [liveTraceSummary, setLiveTraceSummary] = useState<{
    total_runs: number;
    avg_latency_ms: number;
    failover_count: number;
    total_tokens_out: number;
  } | null>(null);
  const [liveEvalTop, setLiveEvalTop] = useState<{
    total_models_scored: number;
    recommended_auto_ask: string;
  } | null>(null);

  useEffect(() => {
    if (subTab !== "trace") return;
    fetch("/api/v1/workspace/traces?limit=30")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.summary) setLiveTraceSummary(d.summary);
      })
      .catch(() => {});
    fetch("/api/v1/workspace/evals")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.total_models_scored) {
          setLiveEvalTop({
            total_models_scored: d.total_models_scored,
            recommended_auto_ask: d.recommended_auto_ask,
          });
        }
      })
      .catch(() => {});
  }, [subTab]);

  const totalTraceMs = TRACE_WATERFALL_SPANS.reduce(
    (max, span) => Math.max(max, span.startMs + span.durationMs),
    1
  );

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Header + Sub-tabs */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#30332E] pb-4">
          <div>
            <h1 className="font-display text-xl font-semibold text-[#F3EEDF]">
              RON-SHO Cockpit
            </h1>
            <p className="mt-1 text-xs font-mono text-[#82877D]">
              Epoch {activeEpoch} · {harnessMode.toUpperCase()} Transport ·{" "}
              {workspaces.length} Projects · {sessions.length} Sessions
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Cockpit sub-tabs"
              className="inline-flex rounded-lg border border-[#30332E] bg-[#101211] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={subTab === "fleet"}
                onClick={() => setSubTab("fleet")}
                className={`h-7 px-3 rounded-md text-xs font-medium transition-colors ${
                  subTab === "fleet"
                    ? "bg-[#FF790F] text-[#080A09] font-semibold"
                    : "text-[#A8ACA3] hover:text-[#F3EEDF]"
                }`}
              >
                Agent Fleet
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === "trace"}
                onClick={() => setSubTab("trace")}
                className={`h-7 px-3 rounded-md text-xs font-medium transition-colors ${
                  subTab === "trace"
                    ? "bg-[#FF790F] text-[#080A09] font-semibold"
                    : "text-[#A8ACA3] hover:text-[#F3EEDF]"
                }`}
              >
                Trace &amp; Eval
              </button>
            </div>

            <button
              type="button"
              onClick={onNewSession}
              className="h-8 px-3 rounded-lg border border-[#30332E] bg-[#101211] hover:bg-[#1A1C1A] text-[#F3EEDF] text-xs font-medium transition-colors whitespace-nowrap"
            >
              New Session
            </button>
          </div>
        </div>

        {/* SUB-TAB 1: AGENT FLEET (3-Role Parallel Orchestrator + Orca CLI worktrees) */}
        {subTab === "fleet" && (
          <div className="space-y-4">
            <FleetPanel />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#30332E] bg-[#101211] px-4 py-3">
              <div>
                <div className="text-xs font-semibold text-[#F3EEDF]">
                  Parallel CLI Worktrees (Orca Fleet)
                </div>
                <p className="text-[11px] text-[#82877D]">
                  Isolated git worktrees executing behind the sovereign harness daemon.
                </p>
              </div>

              {/* Chat UI <-> Raw CLI Toggle */}
              <div
                role="group"
                aria-label="Fleet output view mode"
                className="inline-flex rounded-lg border border-[#30332E] bg-[#080A09] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setFleetViewMode("chat")}
                  aria-pressed={fleetViewMode === "chat"}
                  className={`h-7 px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                    fleetViewMode === "chat"
                      ? "bg-[#1A1C1A] text-[#F3EEDF] border border-[#30332E]"
                      : "text-[#82877D] hover:text-[#F3EEDF]"
                  }`}
                >
                  <MessageSquare className="w-3 h-3 text-[#FF790F]" />
                  Chat UI
                </button>
                <button
                  type="button"
                  onClick={() => setFleetViewMode("cli")}
                  aria-pressed={fleetViewMode === "cli"}
                  className={`h-7 px-2.5 rounded-md text-[11px] font-mono inline-flex items-center gap-1.5 transition-colors ${
                    fleetViewMode === "cli"
                      ? "bg-[#164E3F] text-[#87C9AB] border border-[#87C9AB]/40"
                      : "text-[#82877D] hover:text-[#F3EEDF]"
                  }`}
                >
                  <Terminal className="w-3 h-3" />
                  Raw CLI
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {INITIAL_AGENT_FLEET.map((wt) => (
                <div
                  key={wt.id}
                  className="rounded-xl border border-[#30332E] bg-[#101211] overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[#30332E]/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#F3EEDF]">
                        {wt.agentRole}
                      </span>
                      <span className="font-mono text-[11px] text-[#87C9AB]">
                        {wt.model}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#A8ACA3]">
                        <GitBranch className="w-3 h-3 text-[#82877D]" />
                        {wt.branch}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-[10.5px] tabular-nums">
                      <span className="text-[#82877D]">{wt.worktree}</span>
                      <span
                        className={`px-2 py-0.5 rounded border ${
                          wt.status === "RUNNING"
                            ? "bg-[#24160B] border-[#FF790F]/45 text-[#FF790F]"
                            : wt.status === "WAITING_GATE"
                            ? "bg-[#221A0E] border-[#6B4A16] text-[#F5B942]"
                            : "bg-[#164E3F]/40 border-[#87C9AB]/35 text-[#87C9AB]"
                        }`}
                      >
                        {wt.status}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 bg-[#080A09]">
                    {fleetViewMode === "chat" ? (
                      <p className="text-xs text-[#DFDCD0] leading-relaxed">
                        {wt.chatSummary}
                      </p>
                    ) : (
                      <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[#A8ACA3]">
                        {wt.cliLines.map((line, i) => (
                          <div
                            key={i}
                            className={
                              line.startsWith("$")
                                ? "text-[#F3EEDF]"
                                : line.startsWith("[GATE]")
                                ? "text-[#FF790F]"
                                : "text-[#87C9AB]"
                            }
                          >
                            {line}
                          </div>
                        ))}
                      </pre>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUB-TAB 2: TRACE & EVAL (LangSmith-style Latency Waterfall, Guardrails CLEAN, 37-Model Golden Eval) */}
        {subTab === "trace" && (
          <div className="space-y-4">
            {/* Guardrails Status: CLEAN Banner */}
            <div className="rounded-xl border border-[#87C9AB]/40 bg-[#164E3F]/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#87C9AB] shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-[#F3EEDF] flex items-center gap-2">
                    Sovereign Guardrails Status
                    <span className="px-2 py-0.5 rounded bg-[#164E3F] border border-[#87C9AB]/50 font-mono text-[10.5px] text-[#87C9AB]">
                      CLEAN
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A8ACA3] mt-0.5">
                    0 secret leaks · 0 direct LLM SDK imports · PII redaction &amp; Approval Gate active
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#87C9AB]">
                Total Trace: {liveTraceSummary ? `${liveTraceSummary.avg_latency_ms}ms avg · ${liveTraceSummary.total_runs} live runs` : `${totalTraceMs}ms`}
              {liveEvalTop ? ` · Eval: ${liveEvalTop.total_models_scored} models (Auto: ${liveEvalTop.recommended_auto_ask})` : ""}
              </span>
            </div>

            {/* Latency Waterfall */}
            <div className="rounded-xl border border-[#30332E] bg-[#101211] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                <span className="font-semibold text-[#F3EEDF] inline-flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
                  Run Latency Waterfall
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#82877D]">
                  run_id · WRK-2026-0418
                </span>
              </div>

              <div className="space-y-2.5 sm:space-y-2">
                {TRACE_WATERFALL_SPANS.map((span) => {
                  const leftPct = (span.startMs / totalTraceMs) * 100;
                  const widthPct = Math.max(
                    3,
                    (span.durationMs / totalTraceMs) * 100
                  );
                  return (
                    <div
                      key={span.id}
                      className="flex flex-col gap-1 sm:grid sm:grid-cols-[200px_1fr_64px] sm:items-center sm:gap-2 text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-2 sm:block min-w-0">
                        <span className="truncate font-medium text-[#DFDCD0]">
                          {span.label}
                        </span>
                        <span className="sm:hidden font-mono tabular-nums text-[#A8ACA3] shrink-0">
                          {span.durationMs}ms
                        </span>
                      </div>
                      <div className="h-4 rounded bg-[#080A09] border border-[#30332E]/70 relative overflow-hidden">
                        <div
                          className={`absolute top-0.5 bottom-0.5 rounded-sm ${
                            span.status === "CLEAN"
                              ? "bg-[#87C9AB]"
                              : "bg-[#FF790F]"
                          }`}
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                          }}
                        />
                      </div>
                      <div className="hidden sm:block text-right font-mono tabular-nums text-[#A8ACA3]">
                        {span.durationMs}ms
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 37-Model Golden Eval Leaderboard */}
            <div className="rounded-xl border border-[#30332E] bg-[#101211] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#30332E] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#F3EEDF] inline-flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#FF790F]" />
                  37-Model Golden Eval Leaderboard
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#82877D]">
                  Showing top 6 of 37 evaluated models
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0B0D0C] border-b border-[#30332E] font-mono text-[10.5px] text-[#82877D]">
                      <th className="px-3.5 py-2">#</th>
                      <th className="px-3.5 py-2">Model</th>
                      <th className="px-3.5 py-2">Provider Pool</th>
                      <th className="px-3.5 py-2 text-right">Golden</th>
                      <th className="px-3.5 py-2 text-right">Pass@1</th>
                      <th className="px-3.5 py-2 text-right">Latency</th>
                      <th className="px-3.5 py-2 text-right">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#30332E]/60 font-mono text-[11.5px] tabular-nums">
                    {GOLDEN_EVAL_LEADERBOARD.map((row) => (
                      <tr
                        key={row.model}
                        className="hover:bg-[#161816] transition-colors"
                      >
                        <td className="px-3.5 py-2.5 text-[#FF790F] font-semibold">
                          {row.rank}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#F3EEDF] font-medium">
                          {row.model}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#A8ACA3] font-sans text-xs">
                          {row.provider}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-[#87C9AB] font-semibold">
                          {row.score.toFixed(1)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-[#DFDCD0]">
                          {row.passAt1}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-[#A8ACA3]">
                          {row.medianMs}ms
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-[#87C9AB]">
                          {row.cost}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
