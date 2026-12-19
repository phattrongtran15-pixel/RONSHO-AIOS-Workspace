import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Folder,
  FolderPlus,
  FolderX,
  GitBranch,
  GitFork,
  Loader2,
  Monitor,
  Settings,
  Terminal,
} from "lucide-react";
import type { WorkspaceDescriptor } from "../contracts/harness";

export type ExecutionHostMode = "local" | "remote" | "ssh";

export const NO_PROJECT_ID = "__none__";

interface WorkspaceContextBarProps {
  executionHost: ExecutionHostMode;
  onChangeExecutionHost: (host: ExecutionHostMode) => void;
  workspaces: WorkspaceDescriptor[];
  activeWorkspaceId: string;
  activeBranch: string;
  onChangeWorkspace: (workspaceId: string) => void;
  onChangeBranch: (branch: string) => void;
  onAddWorkspace: (repoPath: string, name?: string) => Promise<{ ok: boolean; error?: string }>;
  onCloneWorkspace: (gitUrl: string, destDir?: string, name?: string) => Promise<{ ok: boolean; error?: string }>;
  onCreateWorktree: (workspaceId: string, branchName: string) => Promise<{ ok: boolean; error?: string }>;
  onOpenProjectsSettings: () => void;
  onOpenRemoteSettings: () => void;
}

export const WorkspaceContextBar: React.FC<WorkspaceContextBarProps> = ({
  executionHost,
  onChangeExecutionHost,
  workspaces,
  activeWorkspaceId,
  activeBranch,
  onChangeWorkspace,
  onChangeBranch,
  onAddWorkspace,
  onCloneWorkspace,
  onCreateWorktree,
  onOpenProjectsSettings,
  onOpenRemoteSettings,
}) => {
  const [openMenu, setOpenMenu] = useState<"host" | "workspace" | "branch" | null>(null);
  const [wsSubForm, setWsSubForm] = useState<"none" | "add" | "clone">("none");
  const [newPath, setNewPath] = useState("");
  const [newName, setNewName] = useState("");
  const [gitUrl, setGitUrl] = useState("");
  const [destDir, setDestDir] = useState("");
  const [wtFormOpen, setWtFormOpen] = useState(false);
  const [wtBranchName, setWtBranchName] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [browsePath, setBrowsePath] = useState<string>("");
  const [browseParent, setBrowseParent] = useState<string>("");
  const [browseDrives, setBrowseDrives] = useState<string[]>([]);
  const [browseDirs, setBrowseDirs] = useState<Array<{ name: string; path: string; is_git: boolean }>>([]);
  const [browseLoading, setBrowseLoading] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);

  const loadBrowseDirs = async (targetPath?: string) => {
    setBrowseLoading(true);
    try {
      const qs = targetPath ? `?path=${encodeURIComponent(targetPath)}` : "";
      const res = await fetch(`/api/v1/workspace/browse-dirs${qs}`);
      if (!res.ok) return;
      const data = await res.json();
      setBrowsePath(String(data.current_path || ""));
      setBrowseParent(String(data.parent_path || ""));
      setBrowseDrives(Array.isArray(data.drives) ? data.drives : []);
      setBrowseDirs(Array.isArray(data.dirs) ? data.dirs : []);
      if (data.current_path) {
        setNewPath(String(data.current_path));
      }
    } catch {
      // ignore
    } finally {
      setBrowseLoading(false);
    }
  };

  useEffect(() => {
    if (openMenu === "workspace" && wsSubForm === "add") {
      void loadBrowseDirs(browsePath || undefined);
    }
  }, [openMenu, wsSubForm]);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setWsSubForm("none");
        setWtFormOpen(false);
        setErrorMsg(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setWsSubForm("none");
        setWtFormOpen(false);
        setErrorMsg(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const isNoProject = activeWorkspaceId === NO_PROJECT_ID;
  const activeWorkspace = isNoProject
    ? undefined
    : workspaces.find((w) => w.workspace_id === activeWorkspaceId) ?? workspaces[0];

  const hostLabel =
    executionHost === "remote"
      ? "Remote"
      : executionHost === "ssh"
      ? "SSH Host"
      : "This Computer";

  const HostIcon =
    executionHost === "remote" ? Cloud : executionHost === "ssh" ? Terminal : Monitor;

  const branches = activeWorkspace?.branches ?? [activeBranch || "master"];
  const worktrees = activeWorkspace?.worktrees ?? [];
  const extraWorktrees = worktrees.filter((w) => !w.is_main);

  const handleSubmitAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPath.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await onAddWorkspace(newPath.trim(), newName.trim() || undefined);
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Không thể thêm thư mục.");
      return;
    }
    setNewPath("");
    setNewName("");
    setWsSubForm("none");
    setOpenMenu(null);
  };

  const handleSubmitClone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gitUrl.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await onCloneWorkspace(
      gitUrl.trim(),
      destDir.trim() || undefined,
      newName.trim() || undefined
    );
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Clone thất bại.");
      return;
    }
    setGitUrl("");
    setDestDir("");
    setNewName("");
    setWsSubForm("none");
    setOpenMenu(null);
  };

  const handleSubmitWorktree = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !wtBranchName.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await onCreateWorktree(activeWorkspace.workspace_id, wtBranchName.trim());
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Không thể tạo worktree.");
      return;
    }
    setWtBranchName("");
    setWtFormOpen(false);
    setOpenMenu(null);
  };

  return (
    <div
      ref={barRef}
      aria-label="Workspace execution context"
      className="px-3 sm:px-3.5 pt-2 pb-1.5 flex flex-wrap items-center gap-1 border-b border-[#242424] text-[11.5px] relative"
    >
      {/* 1. Host Selector: This Computer / Remote / SSH Host */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setOpenMenu((prev) => (prev === "host" ? null : "host"));
          }}
          aria-expanded={openMenu === "host"}
          className={`h-7 px-2 rounded-lg inline-flex items-center gap-1.5 transition-colors ${
            openMenu === "host"
              ? "bg-[#1F221F] text-[#F3EEDF]"
              : "text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A]"
          }`}
        >
          <HostIcon className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
          <span className="font-medium">{hostLabel}</span>
          <ChevronDown className="w-3 h-3 text-[#82877D]" />
        </button>

        {openMenu === "host" && (
          <div className="absolute left-0 bottom-full mb-2 w-64 rounded-xl border border-[#30332E] bg-[#141715] p-1.5 shadow-2xl z-40">
            <button
              type="button"
              onClick={() => {
                onChangeExecutionHost("local");
                setOpenMenu(null);
              }}
              className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[#1E211E] flex items-center justify-between gap-2 transition-colors"
            >
              <span className="flex items-start gap-2.5">
                <Monitor className="w-4 h-4 text-[#A8ACA3] mt-0.5 shrink-0" />
                <span>
                  <span className="block text-xs font-medium text-[#F3EEDF]">This Computer</span>
                  <span className="block text-[10.5px] text-[#82877D]">Runs on this machine</span>
                </span>
              </span>
              {executionHost === "local" && <Check className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />}
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeExecutionHost("remote");
                setOpenMenu(null);
              }}
              className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[#1E211E] flex items-center justify-between gap-2 transition-colors"
            >
              <span className="flex items-start gap-2.5">
                <Cloud className="w-4 h-4 text-[#A8ACA3] mt-0.5 shrink-0" />
                <span>
                  <span className="block text-xs font-medium text-[#F3EEDF]">Remote</span>
                  <span className="block text-[10.5px] text-[#82877D]">Runs in a cloud / Tailnet</span>
                </span>
              </span>
              {executionHost === "remote" && <Check className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />}
            </button>

            <div className="my-1 border-t border-[#30332E]/70" />

            <button
              type="button"
              onClick={() => {
                onChangeExecutionHost("ssh");
                setOpenMenu(null);
                onOpenRemoteSettings();
              }}
              className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[#1E211E] flex items-center justify-between gap-2 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 text-xs text-[#DFDCD0]">
                <Terminal className="w-3.5 h-3.5 text-[#82877D]" />
                SSH Host
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[#82877D]" />
            </button>
          </div>
        )}
      </div>

      {/* 2. Workspace / Project Selector */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setWsSubForm("none");
            setOpenMenu((prev) => (prev === "workspace" ? null : "workspace"));
          }}
          aria-expanded={openMenu === "workspace"}
          className={`h-7 px-2 rounded-lg inline-flex items-center gap-1.5 transition-colors max-w-[190px] ${
            openMenu === "workspace"
              ? "bg-[#1F221F] text-[#F3EEDF]"
              : "text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A]"
          }`}
        >
          {isNoProject ? (
            <FolderX className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
          ) : (
            <Folder className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
          )}
          <span className="font-medium truncate">
            {isNoProject ? "No Project" : activeWorkspace?.name ?? "System_AIOS"}
          </span>
          <ChevronDown className="w-3 h-3 text-[#82877D] shrink-0" />
        </button>

        {openMenu === "workspace" && (
          <div
            className={`absolute left-0 bottom-full mb-2 rounded-xl border border-[#30332E] bg-[#141715] p-1.5 shadow-2xl z-40 ${
              wsSubForm === "add" ? "w-80 sm:w-96" : "w-72"
            }`}
          >
            {wsSubForm === "none" ? (
              <>
                <div className="max-h-48 overflow-y-auto space-y-0.5">
                  {workspaces.map((ws) => {
                    const selected = !isNoProject && ws.workspace_id === activeWorkspace?.workspace_id;
                    return (
                      <button
                        key={ws.workspace_id}
                        type="button"
                        onClick={() => {
                          onChangeWorkspace(ws.workspace_id);
                          setOpenMenu(null);
                        }}
                        title={ws.repo_path}
                        className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[#1E211E] flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <Folder className="w-3.5 h-3.5 text-[#A8ACA3] shrink-0" />
                          <span className="text-xs font-medium text-[#F3EEDF] truncate">
                            {ws.name}
                          </span>
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="my-1 border-t border-[#30332E]/70" />

                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setWsSubForm("add");
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[#1E211E] flex items-center gap-2 text-xs text-[#DFDCD0] transition-colors"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
                  <span>Add Workspace</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setWsSubForm("clone");
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[#1E211E] flex items-center justify-between gap-2 text-xs text-[#DFDCD0] transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Cloud className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
                    <span>Clone from Remote</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#82877D]" />
                </button>

                <div className="my-1 border-t border-[#30332E]/70" />

                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeWorkspace(NO_PROJECT_ID);
                      setOpenMenu(null);
                    }}
                    className={`flex-1 px-2.5 py-2 rounded-lg text-left hover:bg-[#1E211E] flex items-center justify-between gap-2 text-xs transition-colors ${
                      isNoProject ? "bg-[#1E211E] text-[#F3EEDF]" : "text-[#DFDCD0]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <FolderX className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
                      <span>No Project</span>
                    </span>
                    {isNoProject && <Check className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenProjectsSettings();
                    }}
                    title="Manage workspaces in Settings"
                    aria-label="Manage workspaces"
                    className="h-8 w-8 rounded-lg hover:bg-[#1E211E] text-[#82877D] hover:text-[#F3EEDF] inline-flex items-center justify-center shrink-0"
                  >
                    <Settings className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : wsSubForm === "add" ? (
              <form onSubmit={(e) => void handleSubmitAdd(e)} className="p-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#F3EEDF]">Chọn thư mục dự án</div>
                  <div className="flex items-center gap-1">
                    {browseDrives.map((drv) => (
                      <button
                        key={drv}
                        type="button"
                        onClick={() => void loadBrowseDirs(drv)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                          browsePath.toUpperCase().startsWith(drv.toUpperCase())
                            ? "border-[#FF790F]/70 bg-[#FF790F]/15 text-[#FF790F]"
                            : "border-[#30332E] bg-[#080A09] text-[#A8ACA3] hover:text-[#F3EEDF]"
                        }`}
                      >
                        {drv.replace("\\", "")}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Current Path Bar + Up Button */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!browseParent || browseLoading}
                    onClick={() => browseParent && void loadBrowseDirs(browseParent)}
                    title="Lên thư mục cha"
                    className="h-7 px-2 rounded-md border border-[#30332E] bg-[#080A09] text-[11px] text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] disabled:opacity-40 shrink-0 transition-colors"
                  >
                    ↑ Lên
                  </button>
                  <div
                    title={browsePath}
                    className="flex-1 min-w-0 h-7 px-2 rounded-md bg-[#080A09] border border-[#262925] flex items-center text-[11px] font-mono text-[#A8ACA3] truncate"
                  >
                    {browsePath || "Đang tải thư mục..."}
                  </div>
                </div>

                {/* Interactive Folder List */}
                <div className="max-h-48 overflow-y-auto rounded-lg border border-[#262925] bg-[#080A09] p-1 space-y-0.5">
                  {browseLoading ? (
                    <div className="py-6 flex items-center justify-center gap-1.5 text-[11px] text-[#82877D]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang đọc ổ đĩa...</span>
                    </div>
                  ) : browseDirs.length === 0 ? (
                    <div className="py-5 text-center text-[11px] text-[#82877D]">
                      Không có thư mục con.
                    </div>
                  ) : (
                    browseDirs.map((dir) => (
                      <div
                        key={dir.path}
                        className="group flex items-center justify-between gap-1 rounded-md hover:bg-[#1A1C1A] px-1.5 py-1 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => void loadBrowseDirs(dir.path)}
                          title={`Mở ${dir.path}`}
                          className="flex-1 min-w-0 flex items-center gap-1.5 text-left text-xs text-[#DFDCD0] hover:text-[#F3EEDF]"
                        >
                          <Folder className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                          <span className="truncate">{dir.name}</span>
                          {dir.is_git && (
                            <span className="px-1 py-0.5 rounded bg-[#164E3F]/50 border border-[#87C9AB]/40 text-[9px] font-mono text-[#87C9AB] leading-none shrink-0">
                              git
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            setErrorMsg(null);
                            try {
                              await onAddWorkspace(dir.path, dir.name);
                              setNewPath("");
                              setNewName("");
                              setWsSubForm("none");
                              setOpenMenu(null);
                            } catch (err) {
                              setErrorMsg(err instanceof Error ? err.message : "Failed to add workspace");
                            } finally {
                              setBusy(false);
                            }
                          }}
                          className="px-2 py-0.5 rounded bg-[#1A1C1A] group-hover:bg-[#FF790F] group-hover:text-[#080A09] text-[10.5px] font-medium text-[#A8ACA3] shrink-0 transition-colors"
                        >
                          Chọn
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Quick Add Currently Opened Folder */}
                {browsePath && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      setErrorMsg(null);
                      try {
                        const folderName =
                          browsePath.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || "Workspace";
                        await onAddWorkspace(browsePath, newName.trim() || folderName);
                        setNewPath("");
                        setNewName("");
                        setWsSubForm("none");
                        setOpenMenu(null);
                      } catch (err) {
                        setErrorMsg(err instanceof Error ? err.message : "Failed to add workspace");
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="w-full h-7 px-2.5 rounded-md bg-[#164E3F]/40 hover:bg-[#164E3F]/70 border border-[#87C9AB]/30 text-[11px] font-medium text-[#87C9AB] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Check className="w-3 h-3" />
                    <span className="truncate">
                      + Thêm thư mục đang mở ({browsePath.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || browsePath})
                    </span>
                  </button>
                )}

                {/* Optional Manual Path Fallback */}
                <div className="pt-1 border-t border-[#262925] space-y-1.5">
                  <input
                    type="text"
                    value={newPath}
                    onChange={(e) => setNewPath(e.target.value)}
                    placeholder="Hoặc dán đường dẫn thủ công (VD: <USER_HOME>\my_project)"
                    aria-label="Local workspace folder path"
                    className="w-full h-7 px-2 rounded-md bg-[#080A09] border border-[#30332E] text-[11px] font-mono text-[#F3EEDF] placeholder:text-[#767676] focus:outline-none focus:border-[#FF790F]"
                  />
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Tên hiển thị (tuỳ chọn)"
                    aria-label="Workspace display name"
                    className="w-full h-7 px-2 rounded-md bg-[#080A09] border border-[#30332E] text-[11px] text-[#F3EEDF] placeholder:text-[#767676] focus:outline-none focus:border-[#FF790F]"
                  />
                </div>
                {errorMsg && <div className="text-[11px] text-[#F87171]">{errorMsg}</div>}
                <div className="flex items-center justify-end gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setWsSubForm("none");
                      setErrorMsg(null);
                    }}
                    className="h-7 px-2.5 rounded-md border border-[#30332E] text-[11px] text-[#A8ACA3] hover:text-[#F3EEDF]"
                  >
                    Quay lại
                  </button>
                  {newPath.trim() && (
                    <button
                      type="submit"
                      disabled={busy}
                      className="h-7 px-3 rounded-md bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      {busy && <Loader2 className="w-3 h-3 animate-spin" />}
                      Thêm
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <form onSubmit={(e) => void handleSubmitClone(e)} className="p-2 space-y-2">
                <div className="text-xs font-semibold text-[#F3EEDF]">Clone from Remote</div>
                <input
                  type="text"
                  required
                  autoFocus
                  value={gitUrl}
                  onChange={(e) => setGitUrl(e.target.value)}
                  placeholder="https://github.com/org/repo.git"
                  aria-label="Git repository URL"
                  className="w-full h-8 px-2.5 rounded-lg bg-[#080A09] border border-[#30332E] text-xs font-mono text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
                />
                <input
                  type="text"
                  value={destDir}
                  onChange={(e) => setDestDir(e.target.value)}
                  placeholder="Parent folder (default: <USER_HOME>)"
                  aria-label="Destination parent folder"
                  className="w-full h-8 px-2.5 rounded-lg bg-[#080A09] border border-[#30332E] text-xs font-mono text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
                />
                {errorMsg && <div className="text-[11px] text-[#F87171]">{errorMsg}</div>}
                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setWsSubForm("none");
                      setErrorMsg(null);
                    }}
                    className="h-7 px-2.5 rounded-md border border-[#30332E] text-[11px] text-[#A8ACA3]"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-7 px-3 rounded-md bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    {busy && <Loader2 className="w-3 h-3 animate-spin" />}
                    Clone
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* 3. Branch & Worktree Selector (hidden in No Project mode) */}
      {!isNoProject && activeWorkspace && (
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setWtFormOpen(false);
              setOpenMenu((prev) => (prev === "branch" ? null : "branch"));
            }}
            aria-expanded={openMenu === "branch"}
            className={`h-7 px-2 rounded-lg inline-flex items-center gap-1.5 font-mono transition-colors max-w-[200px] ${
              openMenu === "branch"
                ? "bg-[#1F221F] text-[#F3EEDF]"
                : "text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A]"
            }`}
          >
            <GitBranch className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
            <span className="truncate">{activeBranch || activeWorkspace.default_branch}</span>
            <ChevronDown className="w-3 h-3 text-[#82877D] shrink-0" />
          </button>

          {openMenu === "branch" && (
            <div className="absolute left-0 bottom-full mb-2 w-72 rounded-xl border border-[#30332E] bg-[#141715] p-1.5 shadow-2xl z-40">
              {activeWorkspace.is_git !== false && (
                <>
                  {!wtFormOpen ? (
                    <button
                      type="button"
                      onClick={() => setWtFormOpen(true)}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[#1E211E] flex items-start gap-2.5 transition-colors"
                    >
                      <GitFork className="w-3.5 h-3.5 text-[#FF790F] mt-0.5 shrink-0" />
                      <span>
                        <span className="block text-xs font-medium text-[#F3EEDF]">
                          Work in a New Worktree
                        </span>
                        <span className="block text-[10.5px] text-[#82877D]">
                          Keeps your checkout untouched
                        </span>
                      </span>
                    </button>
                  ) : (
                    <form onSubmit={(e) => void handleSubmitWorktree(e)} className="p-2 space-y-2">
                      <div className="text-xs font-semibold text-[#F3EEDF]">New Git Worktree</div>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={wtBranchName}
                        onChange={(e) => setWtBranchName(e.target.value)}
                        placeholder="feat/new-branch-name"
                        aria-label="New worktree branch name"
                        className="w-full h-8 px-2.5 rounded-lg bg-[#080A09] border border-[#30332E] text-xs font-mono text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
                      />
                      {errorMsg && <div className="text-[11px] text-[#F87171]">{errorMsg}</div>}
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setWtFormOpen(false);
                            setErrorMsg(null);
                          }}
                          className="h-7 px-2.5 rounded-md border border-[#30332E] text-[11px] text-[#A8ACA3]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          className="h-7 px-3 rounded-md bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          {busy && <Loader2 className="w-3 h-3 animate-spin" />}
                          Create
                        </button>
                      </div>
                    </form>
                  )}
                  <div className="my-1 border-t border-[#30332E]/70" />
                </>
              )}

              <div className="max-h-56 overflow-y-auto space-y-0.5">
                <div className="px-2.5 py-1 text-[10.5px] font-mono text-[#82877D]">Branches</div>
                {branches.map((br) => (
                  <button
                    key={br}
                    type="button"
                    onClick={() => {
                      onChangeBranch(br);
                      setOpenMenu(null);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-[#1E211E] flex items-center justify-between gap-2 text-xs font-mono text-[#DFDCD0] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <GitBranch className="w-3 h-3 text-[#82877D] shrink-0" />
                      <span className="truncate">{br}</span>
                    </span>
                    {br === activeBranch && <Check className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />}
                  </button>
                ))}

                {extraWorktrees.length > 0 && (
                  <>
                    <div className="px-2.5 pt-2 pb-1 text-[10.5px] font-mono text-[#82877D]">
                      Previous Worktrees
                    </div>
                    {extraWorktrees.map((wt) => (
                      <button
                        key={wt.path}
                        type="button"
                        onClick={() => {
                          onChangeBranch(wt.branch || wt.name);
                          setOpenMenu(null);
                        }}
                        title={wt.path}
                        className="w-full px-2.5 py-1.5 rounded-lg text-left hover:bg-[#1E211E] flex items-center justify-between gap-2 text-xs font-mono text-[#DFDCD0] transition-colors"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <GitFork className="w-3 h-3 text-[#82877D] shrink-0" />
                          <span className="truncate">{wt.branch || wt.name}</span>
                        </span>
                        {(wt.branch || wt.name) === activeBranch && (
                          <Check className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                        )}
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
