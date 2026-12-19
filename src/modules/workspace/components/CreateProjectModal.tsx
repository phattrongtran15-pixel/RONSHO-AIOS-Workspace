import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowUp,
  Cloud,
  Folder,
  FolderGit2,
  FolderPlus,
  HardDrive,
  Laptop,
  Loader2,
  X,
} from "lucide-react";
import type { WorkspaceDescriptor } from "../contracts/harness";

interface DirEntry {
  name: string;
  path: string;
  is_git: boolean;
}

interface BrowseDirsPayload {
  current_path: string;
  parent_path: string;
  drives: string[];
  dirs: DirEntry[];
}

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (workspace: WorkspaceDescriptor) => void;
}

function basenameOfPath(rawPath: string): string {
  const parts = rawPath.replace(/[\\/]+$/, "").split(/[\\/]/);
  return parts[parts.length - 1] || "";
}

// POST /workspaces returns an envelope ({ workspace, workspaces }) — the same
// shape App.handleAddWorkspace/handleCloneWorkspace unwrap. Casting the raw
// body to WorkspaceDescriptor left workspace_id/name undefined in onCreated.
function unwrapCreatedWorkspace(data: unknown): WorkspaceDescriptor {
  if (data && typeof data === "object") {
    const envelope = data as { workspace?: WorkspaceDescriptor };
    if (envelope.workspace && typeof envelope.workspace === "object") {
      return envelope.workspace;
    }
  }
  return data as WorkspaceDescriptor;
}

export const CreateProjectModal: React.FC<CreateProjectModalProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const [tab, setTab] = useState<"local" | "remote">("local");
  const [browseData, setBrowseData] = useState<BrowseDirsPayload>({
    current_path: "",
    parent_path: "",
    drives: [],
    dirs: [],
  });
  const [loadingDirs, setLoadingDirs] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [projectName, setProjectName] = useState<string>("");
  const [customPathInput, setCustomPathInput] = useState<string>("");

  // Remote clone state
  const [gitUrl, setGitUrl] = useState<string>("");
  const [remoteName, setRemoteName] = useState<string>("");
  const [destParent, setDestParent] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const loadDirectory = useCallback(async (targetPath?: string) => {
    setLoadingDirs(true);
    setErrorMsg("");
    try {
      const url = targetPath
        ? `/api/v1/workspace/browse-dirs?path=${encodeURIComponent(targetPath)}`
        : "/api/v1/workspace/browse-dirs";
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as BrowseDirsPayload;
      setBrowseData({
        current_path: data.current_path || "",
        parent_path: data.parent_path || "",
        drives: Array.isArray(data.drives) ? data.drives : [],
        dirs: Array.isArray(data.dirs) ? data.dirs : [],
      });
      setCustomPathInput(data.current_path || "");
      setSelectedFolder("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Không đọc được danh sách thư mục trên máy."
      );
    } finally {
      setLoadingDirs(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setErrorMsg("");
    void loadDirectory();
  }, [open, loadDirectory]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, submitting]);

  if (!open) return null;

  const handleSubmitLocal = async () => {
    const chosenPath = (selectedFolder || customPathInput || browseData.current_path).trim();
    const cleanName = (projectName || basenameOfPath(chosenPath) || "New_Project").trim();
    if (!chosenPath && !cleanName) {
      setErrorMsg("Chọn thư mục hoặc nhập tên Project.");
      return;
    }
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/v1/workspace/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add",
          name: cleanName,
          repo_path: chosenPath,
          create_if_missing: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `HTTP ${res.status}`);
      }
      onCreated(unwrapCreatedWorkspace(data));
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Không thể thêm Project.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitRemote = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = gitUrl.trim();
    if (!url) {
      setErrorMsg("Nhập Git Repository URL để clone.");
      return;
    }
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/v1/workspace/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clone",
          git_url: url,
          dest_dir: destParent.trim(),
          name: remoteName.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `HTTP ${res.status}`);
      }
      onCreated(unwrapCreatedWorkspace(data));
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Clone repository thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const effectiveTarget = selectedFolder || customPathInput || browseData.current_path;

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="create-project-modal"
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/75 p-3 sm:p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[#D8D6CE] dark:border-[#2E302C] bg-[#FAF9F6] dark:bg-[#141615] text-[#1F2320] dark:text-[#F3EEDF] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-[#E7E5DD] dark:border-[#242724]">
          <h2 className="text-base font-semibold tracking-tight">Create Project</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng Create Project"
            className="h-8 w-8 rounded-full inline-flex items-center justify-center text-[#6E746B] hover:text-[#1F2320] dark:text-[#9EA49B] dark:hover:text-[#F3EEDF] hover:bg-[#ECEAE2] dark:hover:bg-[#222622] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Antigravity Segmented Tabs: This Computer | Remote */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#ECEAE2] dark:bg-[#1C1F1D] border border-[#DDDAD0] dark:border-[#2A2D28]">
            <button
              type="button"
              data-testid="create-project-tab-local"
              onClick={() => {
                setTab("local");
                setErrorMsg("");
              }}
              className={`h-8 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all ${
                tab === "local"
                  ? "bg-white dark:bg-[#2A2D2A] text-[#1F2320] dark:text-[#F3EEDF] shadow-xs"
                  : "text-[#5C6159] dark:text-[#9EA49B] hover:text-[#1F2320] dark:hover:text-[#F3EEDF]"
              }`}
            >
              <Laptop className="w-3.5 h-3.5" />
              <span>This Computer</span>
            </button>
            <button
              type="button"
              data-testid="create-project-tab-remote"
              onClick={() => {
                setTab("remote");
                setErrorMsg("");
              }}
              className={`h-8 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all ${
                tab === "remote"
                  ? "bg-white dark:bg-[#2A2D2A] text-[#1F2320] dark:text-[#F3EEDF] shadow-xs"
                  : "text-[#5C6159] dark:text-[#9EA49B] hover:text-[#1F2320] dark:hover:text-[#F3EEDF]"
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Remote</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-3">
          {errorMsg && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {tab === "local" ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#5C6159] dark:text-[#A8ACA3]">
                  Select Folder(s)
                </span>
                <div className="flex items-center gap-1 flex-wrap">
                  {browseData.drives.map((drv) => (
                    <button
                      key={drv}
                      type="button"
                      onClick={() => void loadDirectory(drv)}
                      className="px-2 py-0.5 rounded-md border border-[#DCD9CE] dark:border-[#2C302C] bg-white dark:bg-[#1B1E1C] hover:border-[#FF790F]/60 text-[11px] font-mono inline-flex items-center gap-1"
                    >
                      <HardDrive className="w-3 h-3 text-[#FF790F]" />
                      {drv.replace("\\", "")}
                    </button>
                  ))}
                  {browseData.parent_path && (
                    <button
                      type="button"
                      onClick={() => void loadDirectory(browseData.parent_path)}
                      className="px-2 py-0.5 rounded-md border border-[#DCD9CE] dark:border-[#2C302C] bg-white dark:bg-[#1B1E1C] hover:border-[#FF790F]/60 text-[11px] font-medium inline-flex items-center gap-1"
                    >
                      <ArrowUp className="w-3 h-3" />
                      Up
                    </button>
                  )}
                </div>
              </div>

              {/* Current path / manual path input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void loadDirectory(customPathInput);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={customPathInput}
                  onChange={(e) => {
                    setCustomPathInput(e.target.value);
                    setSelectedFolder("");
                  }}
                  placeholder="C:\Users\..."
                  className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[#DCD9CE] dark:border-[#2D312D] bg-white dark:bg-[#101211] text-xs font-mono text-[#1F2320] dark:text-[#E8E8E8] focus:outline-none focus:border-[#FF790F]"
                />
                <button
                  type="submit"
                  className="h-8 px-2.5 rounded-lg border border-[#DCD9CE] dark:border-[#2D312D] bg-[#ECEAE2] dark:bg-[#1E211E] hover:bg-[#E2DFD5] dark:hover:bg-[#282C28] text-xs font-medium"
                >
                  Mở
                </button>
              </form>

              {/* Real Directory Picker List */}
              <div
                data-testid="create-project-dir-list"
                className="h-44 overflow-y-auto rounded-xl border border-[#DFDDD4] dark:border-[#272A27] bg-white dark:bg-[#101211] divide-y divide-[#F0EFE8] dark:divide-[#1C1F1C]"
              >
                {loadingDirs ? (
                  <div className="h-full flex items-center justify-center gap-2 text-xs text-[#6E746B]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#FF790F]" />
                    <span>Đang quét thư mục trên máy...</span>
                  </div>
                ) : browseData.dirs.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[#6E746B]">
                    Không có thư mục con nào tại đây
                  </div>
                ) : (
                  browseData.dirs.map((d) => {
                    const isPicked = selectedFolder === d.path;
                    return (
                      <div
                        key={d.path}
                        className={`px-3 py-1.5 flex items-center justify-between gap-2 text-xs transition-colors ${
                          isPicked
                            ? "bg-[#FFF3E6] dark:bg-[#24160B] text-[#C85A00] dark:text-[#FF9B4A] font-medium"
                            : "hover:bg-[#F5F4EE] dark:hover:bg-[#181B19]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFolder(d.path);
                            if (!projectName.trim() || projectName === basenameOfPath(selectedFolder)) {
                              setProjectName(d.name);
                            }
                          }}
                          onDoubleClick={() => void loadDirectory(d.path)}
                          className="flex-1 min-w-0 flex items-center gap-2 text-left"
                        >
                          {d.is_git ? (
                            <FolderGit2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                          ) : (
                            <Folder className="w-3.5 h-3.5 text-[#6E746B] shrink-0" />
                          )}
                          <span className="truncate">{d.name}</span>
                          {d.is_git && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E7F6EC] dark:bg-[#143322] text-[10px] font-mono text-[#166534] dark:text-[#87C9AB] shrink-0">
                              git
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void loadDirectory(d.path)}
                          className="text-[11px] text-[#6E746B] hover:text-[#FF790F] px-1.5 py-0.5 rounded shrink-0"
                        >
                          Vào →
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Project Name */}
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-[#5C6159] dark:text-[#A8ACA3]">
                  Tên Project hiển thị
                </label>
                <input
                  type="text"
                  data-testid="create-project-name-input"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder={basenameOfPath(effectiveTarget) || "Ví dụ: DuAn_Moi"}
                  className="w-full h-9 px-3 rounded-lg border border-[#DCD9CE] dark:border-[#2D312D] bg-white dark:bg-[#101211] text-xs text-[#1F2320] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
                />
              </div>

              {/* Footer Actions */}
              <div className="pt-1 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-lg border border-[#DCD9CE] dark:border-[#2E312E] text-xs font-medium text-[#5C6159] dark:text-[#A8ACA3] hover:bg-[#ECEAE2] dark:hover:bg-[#1E211E]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  data-testid="create-project-submit-btn"
                  disabled={submitting}
                  onClick={() => void handleSubmitLocal()}
                  className="h-9 px-4 rounded-lg bg-[#FF790F] hover:bg-[#ff8a2e] text-[#080A09] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 transition-colors"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FolderPlus className="w-3.5 h-3.5" />
                  )}
                  <span>+ Add Folder</span>
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={(e) => void handleSubmitRemote(e)} className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#5C6159] dark:text-[#A8ACA3]">
                  Git Repository URL
                </label>
                <input
                  type="text"
                  value={gitUrl}
                  onChange={(e) => setGitUrl(e.target.value)}
                  placeholder="https://github.com/org/repo.git"
                  className="w-full h-9 px-3 rounded-lg border border-[#DCD9CE] dark:border-[#2D312D] bg-white dark:bg-[#101211] text-xs font-mono focus:outline-none focus:border-[#FF790F]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#5C6159] dark:text-[#A8ACA3]">
                    Tên thư mục / Project (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={remoteName}
                    onChange={(e) => setRemoteName(e.target.value)}
                    placeholder="my-repo"
                    className="w-full h-9 px-3 rounded-lg border border-[#DCD9CE] dark:border-[#2D312D] bg-white dark:bg-[#101211] text-xs focus:outline-none focus:border-[#FF790F]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#5C6159] dark:text-[#A8ACA3]">
                    Thư mục cha lưu về (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={destParent}
                    onChange={(e) => setDestParent(e.target.value)}
                    placeholder="Mặc định projects/"
                    className="w-full h-9 px-3 rounded-lg border border-[#DCD9CE] dark:border-[#2D312D] bg-white dark:bg-[#101211] text-xs font-mono focus:outline-none focus:border-[#FF790F]"
                  />
                </div>
              </div>
              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-lg border border-[#DCD9CE] dark:border-[#2E312E] text-xs font-medium text-[#5C6159] dark:text-[#A8ACA3] hover:bg-[#ECEAE2] dark:hover:bg-[#1E211E]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 px-4 rounded-lg bg-[#FF790F] hover:bg-[#ff8a2e] text-[#080A09] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Clone &amp; Add Project</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
