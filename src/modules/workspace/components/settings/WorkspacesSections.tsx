import React, { useEffect, useState } from "react";
import {
  Cloud,
  Compass,
  FolderGit2,
  FolderPlus,
  GitBranch,
  Loader2,
  Monitor,
  Plug,
  Smartphone,
  Trash2,
  Wand2,
} from "lucide-react";
import type {
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../../contracts/harness";
import type { McpPluginEntry } from "../CockpitViews";
import type { WorkspacePreferences } from "./types";
import { ToggleSwitch } from "./GeneralSections";
import { BrowserEnginePanel, GoogleWorkspacePanel } from "./GoogleAndBrowserCards";

/* ── 9. Projects ─────────────────────────────────────────────────────────── */

interface ProjectsSectionProps {
  workspaces: WorkspaceDescriptor[];
  sessions: WorkspaceSession[];
  onUpdateWorkspaceBranch: (workspaceId: string, branch: string) => void;
  onAddWorkspace?: (repoPath: string, name?: string) => Promise<{ ok: boolean; error?: string }>;
  onCloneWorkspace?: (gitUrl: string, destDir?: string, name?: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteWorkspace?: (workspaceId: string) => Promise<void>;
}

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({
  workspaces,
  sessions,
  onUpdateWorkspaceBranch,
  onAddWorkspace,
  onCloneWorkspace,
  onDeleteWorkspace,
}) => {
  const [formMode, setFormMode] = useState<"none" | "add" | "clone">("none");
  const [repoPath, setRepoPath] = useState("");
  const [wsName, setWsName] = useState("");
  const [gitUrl, setGitUrl] = useState("");
  const [destDir, setDestDir] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddWorkspace || !repoPath.trim()) return;
    setBusy(true);
    setNotice(null);
    const res = await onAddWorkspace(repoPath.trim(), wsName.trim() || undefined);
    setBusy(false);
    if (!res.ok) {
      setNotice({ kind: "err", text: res.error || "Không thể thêm thư mục." });
      return;
    }
    setRepoPath("");
    setWsName("");
    setFormMode("none");
    setNotice({ kind: "ok", text: "Đã thêm workspace mới." });
  };

  const handleClone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCloneWorkspace || !gitUrl.trim()) return;
    setBusy(true);
    setNotice(null);
    const res = await onCloneWorkspace(
      gitUrl.trim(),
      destDir.trim() || undefined,
      wsName.trim() || undefined
    );
    setBusy(false);
    if (!res.ok) {
      setNotice({ kind: "err", text: res.error || "Clone thất bại." });
      return;
    }
    setGitUrl("");
    setDestDir("");
    setWsName("");
    setFormMode("none");
    setNotice({ kind: "ok", text: "Đã clone & gắn workspace mới." });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-[#5B6059] dark:text-[#82877D]">
          Real local folders registered on disk with automatic Git branch &amp; worktree detection.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          {onAddWorkspace && (
            <button
              type="button"
              onClick={() => {
                setNotice(null);
                setFormMode((prev) => (prev === "add" ? "none" : "add"));
              }}
              className="h-8 px-3 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Add Workspace
            </button>
          )}
          {onCloneWorkspace && (
            <button
              type="button"
              onClick={() => {
                setNotice(null);
                setFormMode((prev) => (prev === "clone" ? "none" : "clone"));
              }}
              className="h-8 px-3 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#1A1C1A] hover:bg-[#E7E4DA] dark:hover:bg-[#232623] text-xs font-medium text-[#111312] dark:text-[#F3EEDF] inline-flex items-center gap-1.5 transition-colors"
            >
              <Cloud className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
              Clone Remote
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-lg px-3 py-2 text-xs font-mono ${
            notice.kind === "ok"
              ? "bg-[#164E3F]/15 text-[#164E3F] dark:text-[#87C9AB]"
              : "bg-[#FEE2E2] dark:bg-[#220E0E] text-[#991B1B] dark:text-[#FCA5A5]"
          }`}
        >
          {notice.text}
        </div>
      )}

      {formMode === "add" && (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="rounded-xl border border-[#FF790F]/50 bg-[#FFF8F1] dark:bg-[#16120E] p-4 space-y-3"
        >
          <div className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Register Local Folder
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={repoPath}
              onChange={(e) => setRepoPath(e.target.value)}
              placeholder="<USER_HOME>\my_project"
              aria-label="Workspace folder path"
              className="sm:col-span-2 h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
            <input
              type="text"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              placeholder="Label (optional)"
              aria-label="Workspace label"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormMode("none")}
              className="h-7 px-3 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#4A4E48] dark:text-[#A8ACA3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="h-7 px-3 rounded-lg bg-[#164E3F] text-[#F3EEDF] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#1B5E4C]"
            >
              {busy && <Loader2 className="w-3 h-3 animate-spin" />}
              Save Workspace
            </button>
          </div>
        </form>
      )}

      {formMode === "clone" && (
        <form
          onSubmit={(e) => void handleClone(e)}
          className="rounded-xl border border-[#FF790F]/50 bg-[#FFF8F1] dark:bg-[#16120E] p-4 space-y-3"
        >
          <div className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
            Clone Git Repository
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={gitUrl}
              onChange={(e) => setGitUrl(e.target.value)}
              placeholder="https://github.com/org/repo.git"
              aria-label="Git clone URL"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
            <input
              type="text"
              value={destDir}
              onChange={(e) => setDestDir(e.target.value)}
              placeholder="Parent folder (default: <USER_HOME>)"
              aria-label="Clone destination parent folder"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormMode("none")}
              className="h-7 px-3 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#4A4E48] dark:text-[#A8ACA3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="h-7 px-3 rounded-lg bg-[#164E3F] text-[#F3EEDF] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#1B5E4C]"
            >
              {busy && <Loader2 className="w-3 h-3 animate-spin" />}
              Clone &amp; Register
            </button>
          </div>
        </form>
      )}

      {workspaces.map((ws) => {
        const count = sessions.filter(
          (s) => s.workspace_id === ws.workspace_id
        ).length;
        return (
          <div
            key={ws.workspace_id}
            className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-[#FF790F] shrink-0" />
                <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                  {ws.name}
                </h3>
                <span className="font-mono text-[10.5px] tabular-nums text-[#6E736B] dark:text-[#82877D]">
                  · {count} {count === 1 ? "session" : "sessions"}
                </span>
              </div>
              <p className="text-[11px] font-mono text-[#5B6059] dark:text-[#82877D] truncate sm:pl-6">
                {ws.repo_path}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <GitBranch className="w-3.5 h-3.5 text-[#6E736B] dark:text-[#82877D]" />
              <select
                aria-label={`Default branch for ${ws.name}`}
                value={ws.default_branch}
                onChange={(e) =>
                  onUpdateWorkspaceBranch(ws.workspace_id, e.target.value)
                }
                className="h-8 px-2.5 rounded-lg bg-[#F4F2EC] dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs font-mono text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              >
                {ws.branches.map((br) => (
                  <option key={br} value={br}>
                    {br}
                  </option>
                ))}
              </select>
              {onDeleteWorkspace && workspaces.length > 1 && (
                <button
                  type="button"
                  onClick={() => void onDeleteWorkspace(ws.workspace_id)}
                  aria-label={`Remove workspace ${ws.name}`}
                  className="h-8 w-8 rounded-lg border border-transparent hover:border-[#DC2626]/30 text-[#6E736B] hover:text-[#DC2626] dark:hover:text-[#FCA5A5] inline-flex items-center justify-center transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ── 10. Plugins & MCP ───────────────────────────────────────────────────── */

interface PluginsMcpSectionProps {
  plugins: McpPluginEntry[];
  onTogglePlugin: (id: string) => void;
}

interface LiveMcpServerRow {
  server_id: string;
  transport: string;
  url: string;
  enabled: boolean;
}

export const PluginsMcpSection: React.FC<PluginsMcpSectionProps> = ({
  plugins,
  onTogglePlugin,
}) => {
  const connectedCount = plugins.filter((p) => p.connected).length;
  const [liveMcpServers, setLiveMcpServers] = useState<LiveMcpServerRow[]>([]);
  const [liveMcpToolsCount, setLiveMcpToolsCount] = useState(0);

  const loadLiveMcp = () => {
    fetch("/api/v1/workspace/capabilities/lazy?source=mcp&limit=60")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.mcp_servers_detail)) {
          setLiveMcpServers(d.mcp_servers_detail as LiveMcpServerRow[]);
        }
        if (typeof d?.mcp_entries_count === "number") {
          setLiveMcpToolsCount(d.mcp_entries_count);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadLiveMcp();
  }, []);

  const handleToggleLiveMcpServer = async (srv: LiveMcpServerRow) => {
    await fetch("/api/v1/workspace/capabilities/mcp-servers/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ server_id: srv.server_id, enabled: !srv.enabled }),
    }).catch(() => {});
    loadLiveMcp();
  };

  return (
    <div className="space-y-4">
      <GoogleWorkspacePanel />

      {liveMcpServers.length > 0 && (
        <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#E5E2D9] dark:border-[#30332E]/60 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Discovered Live MCP Servers
            </span>
            <span className="font-mono text-[10.5px] text-[#164E3F] dark:text-[#87C9AB]">
              {liveMcpToolsCount} live tools
            </span>
          </div>
          <div className="divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
            {liveMcpServers.map((srv) => (
              <div
                key={srv.server_id}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-[#111312] dark:text-[#F3EEDF] truncate">
                    {srv.server_id}
                  </div>
                  <div className="text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D] truncate">
                    {srv.transport.toUpperCase()} · {srv.url || "stdio"}
                  </div>
                </div>
                <ToggleSwitch
                  checked={srv.enabled}
                  onChange={() => void handleToggleLiveMcpServer(srv)}
                  ariaLabel={`Toggle live MCP server ${srv.server_id}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5B6059] dark:text-[#82877D]">
        <span>
          MCP tool schemas are lazy-loaded on invocation to protect context token budgets.
        </span>
        <span className="font-mono tabular-nums text-[#164E3F] dark:text-[#87C9AB] shrink-0">
          {connectedCount} / {plugins.length} active
        </span>
      </div>

      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
        {plugins.map((plugin) => (
          <div
            key={plugin.id}
            className="px-4 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Plug
                  className={`w-3.5 h-3.5 shrink-0 ${
                    plugin.connected
                      ? "text-[#164E3F] dark:text-[#87C9AB]"
                      : "text-[#7A7E76] dark:text-[#82877D]"
                  }`}
                />
                <span className="font-mono text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                  {plugin.name}
                </span>
                <span className="text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D]">
                  · {plugin.transport} · {plugin.toolsCount} tools · Lazy
                </span>
              </div>
              <p className="text-[11.5px] text-[#5B6059] dark:text-[#A8ACA3] sm:pl-5.5">
                {plugin.scope}
              </p>
            </div>

            <ToggleSwitch
              checked={plugin.connected}
              onChange={() => onTogglePlugin(plugin.id)}
              ariaLabel={`Toggle MCP plugin ${plugin.name}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── 11. Browser ─────────────────────────────────────────────────────────── */

interface BrowserSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

export const BrowserSection: React.FC<BrowserSectionProps> = ({
  preferences,
  onUpdatePreferences,
}) => {
  return (
    <div className="space-y-4">
      <BrowserEnginePanel defaultViewport={preferences.browserDefaultViewport} />

      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] divide-y divide-[#E5E2D9] dark:divide-[#30332E]/60">
        <div className="p-4 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
              <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                Headless Playwright Inspection
              </h3>
            </div>
            <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
              Allow the Right Inspector Browser tab to capture DOM telemetry, console logs, and screenshots via headless Chromium.
            </p>
          </div>
          <ToggleSwitch
            checked={preferences.playwrightHeadlessEnabled}
            onChange={(next) =>
              onUpdatePreferences({ playwrightHeadlessEnabled: next })
            }
            ariaLabel="Toggle headless Playwright inspection"
          />
        </div>

        <div className="p-4 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Wand2 className="w-3.5 h-3.5 text-[#FF790F]" />
              <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
                Design Mode Preview
              </h3>
            </div>
            <p className="text-[11px] text-[#5B6059] dark:text-[#82877D]">
              Enable live element bounding overlays and Swiss grid ruler inspection inside browser previews.
            </p>
          </div>
          <ToggleSwitch
            checked={preferences.designModePreview}
            onChange={(next) =>
              onUpdatePreferences({ designModePreview: next })
            }
            ariaLabel="Toggle Design Mode preview"
          />
        </div>
      </div>

      {/* Default Viewport Preset */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0C0E0D] p-4 space-y-2.5">
        <h3 className="text-xs font-semibold text-[#111312] dark:text-[#F3EEDF]">
          Default Preview Viewport
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({ browserDefaultViewport: "desktop" })
            }
            className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              preferences.browserDefaultViewport === "desktop"
                ? "border-[#FF790F] bg-[#FFF5EB] dark:bg-[#22160D] text-[#111312] dark:text-[#F3EEDF]"
                : "border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#080A09] text-[#555A53] dark:text-[#A8ACA3]"
            }`}
          >
            <Monitor className="w-3.5 h-3.5 text-[#FF790F]" />
            Desktop · 1440×900
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({ browserDefaultViewport: "mobile" })
            }
            className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors ${
              preferences.browserDefaultViewport === "mobile"
                ? "border-[#FF790F] bg-[#FFF5EB] dark:bg-[#22160D] text-[#111312] dark:text-[#F3EEDF]"
                : "border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#080A09] text-[#555A53] dark:text-[#A8ACA3]"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-[#164E3F] dark:text-[#87C9AB]" />
            Mobile · 390×844
          </button>
        </div>
      </div>
    </div>
  );
};
