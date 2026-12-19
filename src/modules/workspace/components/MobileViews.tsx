import React, { useState } from "react";
import {
  Plus,
  ChevronRight,
  Users,
  KanbanSquare,
  BookOpen,
  Workflow,
  Activity,
  Plug,
  Settings,
  Search,
  FolderGit2,
  GitBranch,
  Pin,
  FileCode2,
  ShieldCheck,
} from "lucide-react";
import type {
  HarnessMode,
  SourceChip,
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../contracts/harness";
import type { PrimaryNavView } from "./Sidebar";
import type { ModifiedFileEntry } from "../utils/workspaceTelemetry";
import type { HarnessActivityEntry } from "./RightInspector";
import { formatRelativeTime } from "../utils/relativeTime";
import { ChangesPanel } from "./ChangesPanel";
import { ArtifactPanel } from "./ArtifactPanel";
import { SourcesPanel } from "./SourcesPanel";

/* ── 1. Mobile Home View (Kilo-style clean LIVE NOW + New Session + Explore) ── */

interface MobileHomeViewProps {
  sessions: WorkspaceSession[];
  workspaces: WorkspaceDescriptor[];
  activeWorkspaceId: string;
  activeBranch: string;
  pendingAlertsCount: number;
  onNewSession: () => void;
  onSelectSession: (session: WorkspaceSession) => void;
  onOpenBotRoom: () => void;
  onOpenWorkspaceSection: (section: PrimaryNavView) => void;
  onOpenSettings: () => void;
}

export const MobileHomeView: React.FC<MobileHomeViewProps> = ({
  sessions,
  workspaces,
  activeWorkspaceId,
  activeBranch,
  pendingAlertsCount,
  onNewSession,
  onSelectSession,
  onOpenBotRoom,
  onOpenWorkspaceSection,
  onOpenSettings,
}) => {
  const [query, setQuery] = useState("");
  const [showAllSessions, setShowAllSessions] = useState(false);

  const activeWs =
    workspaces.find((w) => w.workspace_id === activeWorkspaceId) ??
    workspaces[0];

  const filtered = query.trim()
    ? sessions.filter((s) =>
        `${s.title} ${s.work_id} ${s.branch}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())
      )
    : sessions;

  const visibleSessions = showAllSessions ? filtered : filtered.slice(0, 3);

  const getWorkspaceName = (wsId: string) =>
    workspaces.find((w) => w.workspace_id === wsId)?.name ?? "Workspace";

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-5 bg-[#080A09]">
      {/* Subtle Search Bar */}
      <div className="relative">
        <Search
          className="w-4 h-4 text-[#82877D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search sessions or Work IDs…"
          aria-label="Search mobile sessions"
          className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-[#121413] border border-[#252824] text-[13px] text-[#F3EEDF] placeholder:text-[#7A7E76] focus:outline-none focus:border-[#FF790F]/70 transition-colors"
        />
      </div>

      {/* LIVE NOW / Recent Sessions */}
      <section aria-label="Live and recent sessions" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-mono font-semibold tracking-wider text-[#82877D]">
            LIVE NOW
          </span>
          {filtered.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllSessions((prev) => !prev)}
              className="text-[11px] font-mono font-medium text-[#87C9AB] hover:text-[#F3EEDF]"
            >
              {showAllSessions ? "SHOW LESS" : `SEE ALL (${filtered.length})`}
            </button>
          )}
        </div>

        <div className="space-y-2">
          {visibleSessions.length === 0 ? (
            <div className="rounded-2xl border border-[#232623] bg-[#101211] p-4 text-center text-xs text-[#82877D]">
              No matching sessions found.
            </div>
          ) : (
            visibleSessions.map((session) => {
              const isRunning = session.status === "IN_PROCESS";
              return (
                <button
                  key={session.session_id}
                  type="button"
                  onClick={() => onSelectSession(session)}
                  className="w-full rounded-2xl border border-[#252824] bg-[#121413] hover:bg-[#171A18] pl-3.5 pr-3 py-3 text-left flex items-center gap-3 transition-colors relative overflow-hidden"
                >
                  <span
                    aria-hidden="true"
                    className={`w-1 self-stretch rounded-full shrink-0 ${
                      isRunning ? "bg-[#FF790F]" : "bg-[#87C9AB]"
                    }`}
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-[#87C9AB] truncate">
                        {getWorkspaceName(session.workspace_id)}
                      </span>
                      <span className="text-[#82877D] tabular-nums shrink-0 inline-flex items-center gap-1.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isRunning ? "bg-[#FF790F]" : "bg-[#87C9AB]"
                          }`}
                        />
                        {formatRelativeTime(session.updated_at_utc)}
                      </span>
                    </div>
                    <div className="text-[13.5px] font-medium text-[#F3EEDF] truncate">
                      {session.title}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-[#7A7E76]">
                      <span className="truncate">{session.branch}</span>
                      <span>·</span>
                      <span className="tabular-nums shrink-0">
                        {session.work_id}
                      </span>
                      {session.saved && (
                        <Pin className="w-2.5 h-2.5 text-[#FF790F] fill-current shrink-0" />
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#5A5F58] shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Primary Full-Width CTA: + New session */}
      <button
        type="button"
        onClick={onNewSession}
        className="w-full h-12 rounded-2xl bg-[#FF790F] hover:bg-[#FF8C31] active:scale-[0.99] text-[#080A09] font-display text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-lg"
      >
        <Plus className="w-4 h-4 stroke-[2.5]" />
        New session
      </button>

      {/* Active Workspace Quiet Strip */}
      <div className="px-1 flex items-center justify-between text-[11.5px] font-mono text-[#82877D]">
        <span className="inline-flex items-center gap-1.5 truncate">
          <FolderGit2 className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
          <span className="text-[#DFDCD0] truncate">
            {activeWs?.name ?? "RONSHO-AIOS"}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          <GitBranch className="w-3 h-3" />
          <span>{activeBranch}</span>
        </span>
      </div>

      {/* EXPLORE Section */}
      <section aria-label="Explore workspace modules" className="space-y-2.5">
        <div className="px-0.5 text-[11px] font-mono font-semibold tracking-wider text-[#82877D]">
          EXPLORE
        </div>
        <div className="rounded-2xl border border-[#252824] bg-[#121413] divide-y divide-[#222521] overflow-hidden">
          <button
            type="button"
            onClick={() => onOpenWorkspaceSection("arsenal")}
            className="w-full px-3.5 py-3 text-left flex items-center gap-3 hover:bg-[#181B19] transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#164E3F]/45 border border-[#87C9AB]/40 text-[#87C9AB] inline-flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium text-[#F3EEDF]">
                System Arsenal (/arsenal)
              </div>
              <div className="text-[11.5px] text-[#82877D] truncate">
                28 AI Tools, 79 Skills, Vault DBs &amp; Infra live
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#5A5F58] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenBotRoom}
            className="w-full px-3.5 py-3 text-left flex items-center gap-3 hover:bg-[#181B19] transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#24160B] border border-[#FF790F]/30 text-[#FF790F] inline-flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium text-[#F3EEDF]">
                Bot Room Council
              </div>
              <div className="text-[11.5px] text-[#82877D] truncate">
                Multi-AI @architect, @auditor &amp; @council
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#5A5F58] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onOpenWorkspaceSection("plan")}
            className="w-full px-3.5 py-3 text-left flex items-center gap-3 hover:bg-[#181B19] transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#164E3F]/35 border border-[#87C9AB]/30 text-[#87C9AB] inline-flex items-center justify-center shrink-0">
              <KanbanSquare className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium text-[#F3EEDF]">
                Plan &amp; Issues
              </div>
              <div className="text-[11.5px] text-[#82877D] truncate">
                Cycles, AI contributors &amp; Handoff cards
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#5A5F58] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onOpenWorkspaceSection("automations")}
            className="w-full px-3.5 py-3 text-left flex items-center gap-3 hover:bg-[#181B19] transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#1A1C1A] border border-[#30332E] text-[#F5B942] inline-flex items-center justify-center shrink-0">
              <Workflow className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium text-[#F3EEDF] flex items-center gap-2">
                <span>Automations &amp; Watchlist</span>
                {pendingAlertsCount > 0 && (
                  <span className="font-mono text-[10.5px] text-[#FF790F]">
                    · {pendingAlertsCount} pending
                  </span>
                )}
              </div>
              <div className="text-[11.5px] text-[#82877D] truncate">
                1-click recipes &amp; 24/7 alert approvals
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#5A5F58] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full px-3.5 py-3 text-left flex items-center gap-3 hover:bg-[#181B19] transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-[#1A1C1A] border border-[#30332E] text-[#A8ACA3] inline-flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium text-[#F3EEDF]">
                Settings &amp; Tailscale QR
              </div>
              <div className="text-[11.5px] text-[#82877D] truncate">
                MOCK/LIVE harness, 4-provider pools &amp; mobile pairing
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#5A5F58] shrink-0" />
          </button>
        </div>
      </section>
    </div>
  );
};

/* ── 2. Mobile Review View (Kilo-style clean Diffs / Artifact / Sources) ────── */

interface MobileReviewViewProps {
  workspaceName: string;
  activeBranch: string;
  modifiedFiles: ModifiedFileEntry[];
  sessionSources: SourceChip[];
  highlightedSourceTitle: string | null;
  activityLog: HarnessActivityEntry[];
  onInsertFileMention: (path: string) => void;
  onAskAiToEditArtifact: (selectedText: string, instruction: string) => void;
}

export const MobileReviewView: React.FC<MobileReviewViewProps> = ({
  workspaceName,
  activeBranch,
  modifiedFiles,
  sessionSources,
  highlightedSourceTitle,
  activityLog,
  onInsertFileMention,
  onAskAiToEditArtifact,
}) => {
  const [subTab, setSubTab] = useState<
    "diffs" | "artifact" | "sources" | "logs"
  >("diffs");
  const [selectedDiffPath, setSelectedDiffPath] = useState<string | null>(
    modifiedFiles[0]?.path ?? null
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#080A09]">
      {/* Clean Segmented Control Bar */}
      <div className="px-4 pt-3 pb-2.5 border-b border-[#232623] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#82877D]">
          <span className="truncate text-[#A8ACA3]">
            {workspaceName} · {activeBranch}
          </span>
          <span className="tabular-nums text-[#87C9AB] shrink-0">
            {modifiedFiles.length} changed
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Mobile review tabs"
          className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#121413] border border-[#252824]"
        >
          {(
            [
              { id: "diffs", label: "Files" },
              { id: "artifact", label: "Artifact" },
              { id: "sources", label: "Sources" },
              { id: "logs", label: "SSE Log" },
            ] as const
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#222622] text-[#F3EEDF] shadow-xs"
                    : "text-[#82877D] hover:text-[#DFDCD0]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {subTab === "diffs" && (
          <ChangesPanel
            modifiedFiles={modifiedFiles}
            selectedPath={selectedDiffPath}
            onSelectPath={setSelectedDiffPath}
          />
        )}

        {subTab === "artifact" && (
          <ArtifactPanel onAskAiToEdit={onAskAiToEditArtifact} />
        )}

        {subTab === "sources" && (
          <SourcesPanel
            sessionSources={sessionSources}
            highlightedSourceTitle={highlightedSourceTitle}
            onInsertFileMention={onInsertFileMention}
          />
        )}

        {subTab === "logs" && (
          <div className="p-4 font-mono text-[11.5px] space-y-2">
            {activityLog.length === 0 ? (
              <p className="text-[#82877D]">No harness requests logged yet.</p>
            ) : (
              activityLog.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-[#252824] bg-[#121413] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#FF790F] font-semibold">
                      {entry.method}
                    </span>
                    <span className="text-[#82877D] tabular-nums text-[10.5px]">
                      {entry.timestamp}
                    </span>
                  </div>
                  <div className="text-[#F3EEDF] break-all">
                    {entry.endpoint}
                  </div>
                  <div className="text-[#87C9AB] break-words">
                    {entry.detail}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ── 3. Mobile Hub View (Clean grouped access to Cockpit, Plan, Spaces, Settings) */

interface MobileHubViewProps {
  harnessMode: HarnessMode;
  resolvedBaseUrl: string;
  activeEpoch: string;
  pendingAlertsCount: number;
  connectedPluginsCount: number;
  totalPluginsCount: number;
  onOpenSection: (section: PrimaryNavView) => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
}

export const MobileHubView: React.FC<MobileHubViewProps> = ({
  harnessMode,
  resolvedBaseUrl,
  activeEpoch,
  pendingAlertsCount,
  connectedPluginsCount,
  totalPluginsCount,
  onOpenSection,
  onOpenSettings,
  onOpenCommandPalette,
}) => {
  const isLive = harnessMode === "live";

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-5 bg-[#080A09]">
      {/* Sovereign Identity & Transport Card */}
      <div className="rounded-2xl border border-[#252824] bg-[#121413] p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-[#164E3F] border border-[#87C9AB]/40 text-[#87C9AB] font-display text-sm font-bold inline-flex items-center justify-center shrink-0">
            TR
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#F3EEDF] truncate">
              Workspace Owner
            </div>
            <div className="text-[11px] font-mono text-[#82877D] truncate">
              {activeEpoch} · {resolvedBaseUrl}
            </div>
          </div>
        </div>
        <span
          className={`px-2 py-1 rounded-md border text-[10.5px] font-mono font-semibold shrink-0 ${
            isLive
              ? "bg-[#164E3F] border-[#87C9AB]/40 text-[#87C9AB]"
              : "bg-[#221A0E] border-[#6B4A16] text-[#F5B942]"
          }`}
        >
          {isLive ? "LIVE" : "MOCK"}
        </span>
      </div>

      {/* Workspace Modules */}
      <section className="space-y-2">
        <div className="px-1 text-[11px] font-mono font-semibold tracking-wider text-[#82877D]">
          WORKSPACE
        </div>
        <div className="rounded-2xl border border-[#252824] bg-[#121413] divide-y divide-[#222521] overflow-hidden">
          {[
            {
              id: "arsenal" as const,
              title: "System Arsenal (/arsenal)",
              subtitle: "28 AI Tools, 79 Skills, Vault DBs & Infra live",
              icon: ShieldCheck,
              accent: "text-[#87C9AB]",
            },
            {
              id: "cockpit" as const,
              title: "RON-SHO Cockpit",
              subtitle: "Agent Fleet CLI worktrees & Trace/Eval leaderboard",
              icon: Activity,
              accent: "text-[#FF790F]",
            },
            {
              id: "plan" as const,
              title: "Plan & Issues",
              subtitle: "Linear-style cycles, assignees & handoff cards",
              icon: KanbanSquare,
              accent: "text-[#87C9AB]",
            },
            {
              id: "spaces" as const,
              title: "Knowledge Spaces",
              subtitle: "Pinned source docs & project guardrail rules",
              icon: BookOpen,
              accent: "text-[#F5B942]",
            },
            {
              id: "automations" as const,
              title: "Automations & Watchlist",
              subtitle: `${pendingAlertsCount} alerts waiting · 1-click recipes`,
              icon: Workflow,
              accent: "text-[#87C9AB]",
            },
            {
              id: "plugins" as const,
              title: "Plugins (MCP)",
              subtitle: `${connectedPluginsCount}/${totalPluginsCount} MCP servers active`,
              icon: Plug,
              accent: "text-[#A8ACA3]",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenSection(item.id)}
                className="w-full px-4 py-3.5 text-left flex items-center gap-3 hover:bg-[#181B19] transition-colors"
              >
                <Icon className={`w-4 h-4 shrink-0 ${item.accent}`} />
                <div className="flex-1 min-w-0">
                  <div className="text-[13.5px] font-medium text-[#F3EEDF]">
                    {item.title}
                  </div>
                  <div className="text-[11.5px] text-[#82877D] truncate">
                    {item.subtitle}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#5A5F58] shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Utilities */}
      <section className="space-y-2">
        <div className="px-1 text-[11px] font-mono font-semibold tracking-wider text-[#82877D]">
          SYSTEM
        </div>
        <div className="rounded-2xl border border-[#252824] bg-[#121413] divide-y divide-[#222521] overflow-hidden">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="w-full px-4 py-3.5 text-left flex items-center gap-3 hover:bg-[#181B19] transition-colors"
          >
            <FileCode2 className="w-4 h-4 text-[#FF790F] shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-[13.5px] font-medium text-[#F3EEDF]">
                Quick Jump (Command Palette)
              </div>
              <div className="text-[11.5px] text-[#82877D] truncate">
                Jump across sessions, issues, spaces &amp; settings
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#5A5F58] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full px-4 py-3.5 text-left flex items-center gap-3 hover:bg-[#181B19] transition-colors"
          >
            <Settings className="w-4 h-4 text-[#87C9AB] shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-[13.5px] font-medium text-[#F3EEDF]">
                Settings Center
              </div>
              <div className="text-[11.5px] text-[#82877D] truncate">
                Harness URL, Tailscale QR, Providers, Theme &amp; Memory
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#5A5F58] shrink-0" />
          </button>
        </div>
      </section>
    </div>
  );
};
