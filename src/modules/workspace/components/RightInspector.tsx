import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  GitCompare,
  FolderOpen,
  Terminal,
  Globe,
  MessageSquarePlus,
  Plug,
  Database,
  ChevronRight,
  FileCode2,
  Plus,
  Paperclip,
  Image as ImageIcon,
  X,
  Send,
  Copy,
  Check,
  PanelRightClose,
  Activity,
  FileText,
  BookMarked,
  Crosshair,
  MoreVertical,
} from "lucide-react";
import type {
  HarnessMode,
  ProviderQuota,
  SourceChip,
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../contracts/harness";
import type { McpPluginEntry } from "./CockpitViews";
import { isLikelyUrl, normalizePreviewUrl } from "../utils/relativeTime";
import type { ModifiedFileEntry } from "../utils/workspaceTelemetry";
import { ChangesPanel } from "./ChangesPanel";
import { ArtifactPanel } from "./ArtifactPanel";
import { SourcesPanel } from "./SourcesPanel";
import { SessionMemoryCheckpointsCard } from "./SessionMemoryCheckpointsCard";
import {
  LiveApprovalsHistory,
  LiveFileSearchAndReader,
  LiveGrepAndMcpPanel,
  LiveTerminalRunner,
} from "./Wave2LiveDocks";

export type InspectorToolTab =
  | "overview"
  | "changes"
  | "artifact"
  | "sources"
  | "terminal"
  | "work"
  | "browser"
  | "files"
  | "side-question"
  | "plugins";

export interface HarnessActivityEntry {
  id: string;
  timestamp: string;
  method: string;
  endpoint: string;
  detail: string;
}

export interface BackgroundTaskItem {
  id: string;
  workId: string;
  title: string;
  status: "RUNNING" | "DONE" | "CANCELLED" | "ERROR";
  provider: string;
  progressPct: number;
}

export interface SessionUploadItem {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  previewUrl?: string;
}

interface SideChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export const MODIFIED_FILES_BY_WORKSPACE: Record<string, ModifiedFileEntry[]> = {
  "ws-ronsho-aios": [
    {
      path: "src/contracts/harness.ts",
      status: "M",
      additions: 37,
      deletions: 27,
      diffLines: [
        "@@ -58,9 +58,14 @@ export interface RunRequest {",
        "   mode: SovereignMode;",
        "   model_id: string;",
        "   thinking_budget: ThinkingBudget;",
        "-  legacy_stream_poll?: boolean;",
        "-  fallback_timeout?: number;",
        "+  focus_mode?: FocusMode;",
        "+  workspace_id: string;",
        "+  branch: string;",
        "+  budget?: {",
        "+    max_tokens?: number;",
        "+    timeout_sec?: number;",
        "+  };",
        " }",
      ],
    },
    {
      path: "daemon/sse/stream_hub.go",
      status: "M",
      additions: 31,
      deletions: 24,
      diffLines: [
        "@@ -41,6 +41,11 @@ func (h *Hub) Cancel(id string) error {",
        "   h.mu.Lock()",
        "   defer h.mu.Unlock()",
        "-  run, ok := h.byServerID[id]",
        "+  run, ok := h.byServerID[id]",
        "+  if !ok {",
        "+    run, ok = h.byClientID[id]",
        "+  }",
        "+  if ok { run.EmitCancelled() }",
        "   if !ok { return ErrRunNotFound }",
      ],
    },
    {
      path: "src/utils/workspaceTelemetry.ts",
      status: "A",
      additions: 37,
      deletions: 0,
      diffLines: [
        "@@ -1,0 +1,9 @@",
        "+export function summarizeDiffTotals(files: DiffInput[]) {",
        "+  let additions = 0;",
        "+  let deletions = 0;",
        "+  for (const f of files) {",
        "+    additions += f.additions;",
        "+    deletions += f.deletions;",
        "+  }",
        "+  return { fileCount: files.length, additions, deletions };",
        "+}",
      ],
    },
    {
      path: "daemon/legacy/poll_bridge.go",
      status: "D",
      additions: 0,
      deletions: 37,
      diffLines: [
        "@@ -1,7 +1,0 @@",
        "-package legacy",
        "-",
        "-// Deprecated short-polling bridge removed in Wave 1A.",
        "-func PollRunStatus(runID string) (string, error) {",
        "-  return \"PENDING\", nil",
        "-}",
      ],
    },
  ],
  "ws-control-hub-v3": [
    {
      path: "mesh/failover/circuit_breaker.rs",
      status: "M",
      additions: 31,
      deletions: 9,
      diffLines: [
        "@@ -112,4 +112,8 @@ impl FailoverRouter {",
        "-  if quota.remaining_pct < 10 {",
        "+  if quota.remaining_pct < 15 || status == 429 {",
        "+    emit_quota_update(next_pool, Some(current_pool));",
        "     return self.step_pool();",
        "   }",
      ],
    },
    {
      path: "config/providers.toml",
      status: "M",
      additions: 6,
      deletions: 2,
      diffLines: [
        "@@ -14,3 +14,5 @@",
        ' priority = ["gemini_free", "openrouter_free", "groq_cerebras", "local"]',
        '+keepalive_interval_sec = 15',
        '+x_accel_buffering = "no"',
      ],
    },
  ],
  "ws-personal-ops": [
    {
      path: "caddy/Caddyfile",
      status: "M",
      additions: 8,
      deletions: 1,
      diffLines: [
        "@@ -22,3 +22,7 @@ handle /api/v1/workspace/* {",
        "   reverse_proxy 127.0.0.1:8791 {",
        "+    flush_interval -1",
        "+    header_down X-Accel-Buffering no",
        "   }",
        " }",
      ],
    },
  ],
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface RightInspectorProps {
  desktopOpen: boolean;
  widthPx?: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeTab: InspectorToolTab;
  onSelectTab: (tab: InspectorToolTab) => void;
  activeSession: WorkspaceSession | null;
  activeWorkspace: WorkspaceDescriptor | undefined;
  activeEpoch: string;
  activeClientRunId: string | null;
  activeServerRunId: string | null;
  quotaStatus: ProviderQuota[];
  harnessMode: HarnessMode;
  resolvedBaseUrl: string;
  liveModifiedFiles?: ModifiedFileEntry[];
  activityLog: HarnessActivityEntry[];
  backgroundTasks: BackgroundTaskItem[];
  uploads: SessionUploadItem[];
  skillsUsed: string[];
  plugins: McpPluginEntry[];
  sessionSources: SourceChip[];
  highlightedSourceTitle: string | null;
  onTogglePlugin: (id: string) => void;
  onInsertFileMention: (filePath: string) => void;
  onRemoveUpload: (id: string) => void;
  onTriggerUploadPicker: () => void;
  onAskAiToEditArtifact: (selectedText: string, instruction: string) => void;
  onPickDesignElement: (selector: string, label: string) => void;
}

const PRIMARY_TABS: Array<{
  id: "overview" | "changes" | "artifact" | "sources" | "terminal";
  label: string;
}> = [
  { id: "overview", label: "Inspector" },
  { id: "changes", label: "Changes" },
  { id: "artifact", label: "Artifact" },
  { id: "sources", label: "Sources" },
  { id: "terminal", label: "Terminal" },
];

type ExtraToolTabId = "work" | "browser" | "side-question" | "files" | "plugins";

const EXTRA_TOOL_TABS: Array<{
  id: ExtraToolTabId;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "work", label: "Work", icon: Database },
  { id: "browser", label: "Browser", icon: Globe },
  { id: "side-question", label: "Side Question", icon: MessageSquarePlus },
  { id: "files", label: "Open File", icon: FolderOpen },
  { id: "plugins", label: "Plugins", icon: Plug },
];

const QUICK_ACTIONS: Array<{
  id: Exclude<InspectorToolTab, "overview">;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "changes", label: "Review", icon: GitCompare },
  { id: "files", label: "Open File", icon: FolderOpen },
  { id: "terminal", label: "Terminal", icon: Terminal },
  { id: "browser", label: "Browser", icon: Globe },
  { id: "side-question", label: "Side Question", icon: MessageSquarePlus },
  { id: "plugins", label: "Plugins", icon: Plug },
];

const DESIGN_PREVIEW_ELEMENTS = [
  {
    selector: "header.top-bar",
    label: "Top Navigation & Git Diff Pill",
    dims: "100% × 48px",
  },
  {
    selector: "section.bot-room-header",
    label: "Chat & Rooms Header Bar",
    dims: "768px × 44px",
  },
  {
    selector: "article.sovereign-gate",
    label: "Sovereign Approval Gate Card",
    dims: "768px × 116px",
  },
  {
    selector: "footer.composer-telemetry",
    label: "Composer Footer & /compact",
    dims: "768px × 32px",
  },
];

export const RightInspector: React.FC<RightInspectorProps> = ({
  desktopOpen,
  widthPx,
  mobileOpen,
  onCloseMobile,
  activeTab,
  onSelectTab,
  activeSession,
  activeWorkspace,
  activeEpoch,
  activeClientRunId,
  activeServerRunId,
  quotaStatus,
  harnessMode,
  resolvedBaseUrl,
  liveModifiedFiles,
  activityLog,
  backgroundTasks,
  uploads,
  skillsUsed,
  plugins,
  sessionSources,
  highlightedSourceTitle,
  onTogglePlugin,
  onInsertFileMention,
  onRemoveUpload,
  onTriggerUploadPicker,
  onAskAiToEditArtifact,
  onPickDesignElement,
}) => {
  const [quickBarValue, setQuickBarValue] = useState("");
  const [browserUrl, setBrowserUrl] = useState(resolvedBaseUrl);
  const [designModeActive, setDesignModeActive] = useState(false);
  const [pickedElement, setPickedElement] = useState<
    (typeof DESIGN_PREVIEW_ELEMENTS)[number] | null
  >(null);
  const [selectedDiffPath, setSelectedDiffPath] = useState<string | null>(null);
  const [copiedWorkId, setCopiedWorkId] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [pinnedExtras, setPinnedExtras] = useState<Array<ExtraToolTabId>>([]);
  const [showAllModified, setShowAllModified] = useState(false);
  const [showAllUploads, setShowAllUploads] = useState(false);
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [capturingBrowser, setCapturingBrowser] = useState(false);
  const [browserCapture, setBrowserCapture] = useState<{
    title?: string;
    screenshot_url?: string;
    text_excerpt?: string;
    engine?: string;
    error?: string;
  } | null>(null);
  const [liveMcpServers, setLiveMcpServers] = useState<
    Array<{ server_id: string; transport: string; url: string; enabled: boolean }>
  >([]);
  const addMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeTab !== "plugins") return;
    fetch("/api/v1/workspace/capabilities/lazy?source=mcp&limit=40")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.mcp_servers_detail)) {
          setLiveMcpServers(d.mcp_servers_detail);
        }
      })
      .catch(() => {});
  }, [activeTab]);

  const handleCaptureLiveBrowser = async () => {
    const target = (browserUrl || resolvedBaseUrl || "http://127.0.0.1:8791").trim();
    setCapturingBrowser(true);
    try {
      const resp = await fetch("/api/v1/workspace/browser/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target, viewport: "desktop" }),
      });
      const json = await resp.json();
      setBrowserCapture({
        title: json?.title || target,
        screenshot_url: json?.screenshot_url || json?.image_data_url,
        text_excerpt: json?.text_excerpt || json?.dom_text?.slice?.(0, 220),
        engine: json?.engine,
        error: json?.ok === false ? json?.error || "Capture failed" : undefined,
      });
    } catch {
      setBrowserCapture({ error: "Backend browser bridge unreachable." });
    } finally {
      setCapturingBrowser(false);
    }
  };

  const handleToggleLiveMcpInInspector = async (serverId: string, enabled: boolean) => {
    await fetch("/api/v1/workspace/capabilities/mcp-servers/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ server_id: serverId, enabled: !enabled }),
    }).catch(() => {});
    setLiveMcpServers((prev) =>
      prev.map((s) => (s.server_id === serverId ? { ...s, enabled: !enabled } : s))
    );
  };

  // Isolated Side Question state (never mutates main chat thread)
  const [sideInput, setSideInput] = useState("");
  const [sideMessages, setSideMessages] = useState<SideChatMessage[]>([
    {
      id: "side-welcome",
      role: "assistant",
      content:
        "Isolated scratchpad active. Questions asked here stay out of your main session history and Work ID transcript.",
    },
  ]);

  useEffect(() => {
    if (!addMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [addMenuOpen]);

  // If an extra tool tab becomes active via quick action, ensure it appears in the tab bar
  useEffect(() => {
    if (
      (activeTab === "work" ||
        activeTab === "browser" ||
        activeTab === "side-question" ||
        activeTab === "files" ||
        activeTab === "plugins") &&
      !pinnedExtras.includes(activeTab)
    ) {
      setPinnedExtras((prev) => [...prev, activeTab]);
    }
  }, [activeTab, pinnedExtras]);

  const modifiedFiles =
    liveModifiedFiles ??
    MODIFIED_FILES_BY_WORKSPACE[activeWorkspace?.workspace_id ?? "ws-ronsho-aios"] ??
    MODIFIED_FILES_BY_WORKSPACE["ws-ronsho-aios"];

  const handleQuickBarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickBarValue.trim();
    if (!trimmed) return;
    if (isLikelyUrl(trimmed)) {
      setBrowserUrl(normalizePreviewUrl(trimmed));
      onSelectTab("browser");
    } else {
      onSelectTab("files");
    }
  };

  const handleSendSideQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const q = sideInput.trim();
    if (!q) return;

    const wsName = activeWorkspace?.name ?? "RONSHO-AIOS";
    const userEntry: SideChatMessage = {
      id: `sq-u-${Date.now()}`,
      role: "user",
      content: q,
    };
    const replyEntry: SideChatMessage = {
      id: `sq-a-${Date.now() + 1}`,
      role: "assistant",
      content: `Side note (${wsName} · ${activeSession?.work_id ?? activeEpoch}): "${q}" — scoped locally without appending to the main thread. Use @mentions or main composer to commit this to session history.`,
    };
    setSideMessages((prev) => [...prev, userEntry, replyEntry]);
    setSideInput("");
  };

  const copyWorkId = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedWorkId(true);
      setTimeout(() => setCopiedWorkId(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const filteredFiles = (activeWorkspace?.files ?? []).filter((f) =>
    f.toLowerCase().includes(quickBarValue.trim().toLowerCase())
  );

  const openDiffForFile = (filePath: string) => {
    setSelectedDiffPath(filePath);
    onSelectTab("changes");
  };

  type InspectorSectionKey =
    | "pull_requests"
    | "subagents"
    | "side_questions"
    | "background_tasks"
    | "goals"
    | "documents"
    | "artifacts"
    | "links"
    | "modified_files"
    | "uploads"
    | "skills_used";

  const CUSTOMIZE_SECTIONS: Array<{ key: InspectorSectionKey; label: string }> = [
    { key: "pull_requests", label: "Pull Requests" },
    { key: "subagents", label: "Subagents" },
    { key: "side_questions", label: "Side Questions" },
    { key: "background_tasks", label: "Background Tasks" },
    { key: "goals", label: "Goals" },
    { key: "documents", label: "Documents" },
    { key: "artifacts", label: "Artifacts" },
    { key: "links", label: "Links" },
    { key: "modified_files", label: "Modified Files" },
    { key: "uploads", label: "Uploads" },
    { key: "skills_used", label: "Skills Used" },
  ];

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const customizeMenuRef = useRef<HTMLDivElement | null>(null);
  const [visibleSections, setVisibleSections] = useState<
    Record<InspectorSectionKey, boolean>
  >(() => {
    const defaults: Record<InspectorSectionKey, boolean> = {
      pull_requests: true,
      subagents: true,
      side_questions: true,
      background_tasks: true,
      goals: true,
      documents: true,
      artifacts: true,
      links: true,
      modified_files: true,
      uploads: true,
      skills_used: true,
    };
    try {
      const raw = window.localStorage.getItem("ronsho_ws_inspector_sections_v1");
      if (raw) {
        return { ...defaults, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage failure
    }
    return defaults;
  });

  useEffect(() => {
    if (!customizeOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        customizeMenuRef.current &&
        !customizeMenuRef.current.contains(event.target as Node)
      ) {
        setCustomizeOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCustomizeOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [customizeOpen]);

  const toggleSectionVisibility = (key: InspectorSectionKey) => {
    setVisibleSections((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(
          "ronsho_ws_inspector_sections_v1",
          JSON.stringify(next)
        );
      } catch {
        // ignore storage failure
      }
      return next;
    });
  };

  const handleOpenExtraTab = (tabId: ExtraToolTabId) => {
    if (!pinnedExtras.includes(tabId)) {
      setPinnedExtras((prev) => [...prev, tabId]);
    }
    onSelectTab(tabId);
    setAddMenuOpen(false);
  };

  const handleCloseExtraTab = (
    e: React.MouseEvent,
    tabId: ExtraToolTabId
  ) => {
    e.stopPropagation();
    setPinnedExtras((prev) => prev.filter((id) => id !== tabId));
    if (activeTab === tabId) {
      onSelectTab("overview");
    }
  };

  const isChangesExpanded = activeTab === "changes";
  const isWideTab = activeTab === "artifact" || activeTab === "sources";

  const inspectorContent = (
    <aside
      aria-label="Right inspector panel"
      className={`h-full bg-[#101211] border-l border-[#30332E] flex flex-col shrink-0 ${
        isChangesExpanded
          ? "w-[92vw] sm:w-[460px] lg:w-full"
          : isWideTab
          ? "w-[92vw] sm:w-[360px] lg:w-full"
          : "w-[92vw] max-w-[340px] sm:w-[320px] lg:max-w-none lg:w-full"
      }`}
    >
      {/* Top Quick Bar: Search or enter a URL (Antigravity sleek rounded pill) */}
      <div
        className={`h-12 px-3 flex items-center gap-1.5 shrink-0 ${
          activeTab === "overview" ? "" : "border-b border-[#262626]"
        }`}
      >
        <form onSubmit={handleQuickBarSubmit} className="relative flex-1 min-w-0">
          <Search
            className="w-3.5 h-3.5 text-[#767676] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={quickBarValue}
            onChange={(e) => setQuickBarValue(e.target.value)}
            placeholder="Search or enter a URL"
            aria-label="Search or enter a URL"
            className="w-full h-8 pl-8 pr-6 rounded-full bg-[#171717] border border-[#262626] text-xs text-[#E8E8E8] placeholder:text-[#767676] focus:outline-none focus:border-[#444444] transition-colors"
          />
          {quickBarValue && (
            <button
              type="button"
              onClick={() => setQuickBarValue("")}
              aria-label="Clear quick bar"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-5 w-5 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#F3EEDF]"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </form>

        <div ref={customizeMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setCustomizeOpen((prev) => !prev)}
            aria-label="Customize Sections"
            aria-expanded={customizeOpen}
            aria-haspopup="menu"
            title="Customize Sections"
            className={`h-8 w-8 inline-flex items-center justify-center rounded-md transition-colors ${
              customizeOpen
                ? "bg-[#1A1C1A] text-[#F3EEDF]"
                : "text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1C1A]"
            }`}
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {customizeOpen && (
            <div
              role="menu"
              aria-label="Customize Sections"
              className="absolute right-0 top-full mt-1.5 z-40 w-52 rounded-xl border border-[#30332E] bg-[#141615] shadow-2xl py-1.5"
            >
              <div className="px-3 py-1.5 text-[11px] font-medium text-[#82877D] border-b border-[#30332E]/60">
                Customize Sections
              </div>
              <div className="py-1 max-h-[340px] overflow-y-auto">
                {CUSTOMIZE_SECTIONS.map((sec) => {
                  const checked = visibleSections[sec.key];
                  return (
                    <button
                      key={sec.key}
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={checked}
                      onClick={() => toggleSectionVisibility(sec.key)}
                      className="w-full px-3 py-1.5 text-left text-[12px] text-[#DFDCD0] hover:bg-[#1E211F] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span>{sec.label}</span>
                      {checked && (
                        <Check className="w-3.5 h-3.5 text-[#F3EEDF] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close inspector"
          className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-md text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] shrink-0"
        >
          <PanelRightClose className="w-4 h-4" />
        </button>
      </div>

      {/* Tabbed Right Panel Navigation Bar + '+' Tab Button — hidden on clean overview drawer (Ảnh 4), shown once a tool is selected */}
      {activeTab !== "overview" && (
      <div
        role="tablist"
        aria-label="Right panel tabs"
        className="h-9 px-1.5 border-b border-[#30332E] bg-[#0B0D0C] flex items-center gap-1 shrink-0"
      >
        <div className="flex-1 min-w-0 flex flex-nowrap items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {PRIMARY_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSelectTab(tab.id)}
                className={`h-6 px-1.5 rounded-md text-[10.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  selected
                    ? "bg-[#1A1C1A] text-[#F3EEDF] border border-[#30332E]"
                    : "text-[#82877D] hover:text-[#DFDCD0] hover:bg-[#141715] border border-transparent"
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === "changes" && (
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      selected ? "text-[#FF790F]" : "text-[#87C9AB]"
                    }`}
                  >
                    {modifiedFiles.length}
                  </span>
                )}
              </button>
            );
          })}

          {pinnedExtras.map((extraId) => {
            const meta = EXTRA_TOOL_TABS.find((t) => t.id === extraId);
            if (!meta) return null;
            const selected = activeTab === extraId;
            return (
              <button
                key={extraId}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSelectTab(extraId)}
                className={`relative h-7 pl-2 pr-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                  selected
                    ? "bg-[#1A1C1A] text-[#F3EEDF] border border-[#30332E]"
                    : "text-[#82877D] hover:text-[#DFDCD0] hover:bg-[#141715] border border-transparent"
                }`}
              >
                <span>{meta.label}</span>
                <span
                  role="button"
                  tabIndex={0}
                  aria-label={`Close ${meta.label} tab`}
                  onClick={(e) => handleCloseExtraTab(e, extraId)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      handleCloseExtraTab(
                        e as unknown as React.MouseEvent,
                        extraId
                      );
                    }
                  }}
                  className="h-4 w-4 inline-flex items-center justify-center rounded hover:bg-[#2A2D29] text-[#82877D] hover:text-[#F3EEDF]"
                >
                  <X className="w-2.5 h-2.5" />
                </span>
              </button>
            );
          })}
        </div>

        {/* '+' New Tab Popover Button */}
        <div ref={addMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setAddMenuOpen((prev) => !prev)}
            aria-label="Add panel tab"
            aria-expanded={addMenuOpen}
            title="Open additional tool tab"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#A8ACA3] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          {addMenuOpen && (
            <div
              role="menu"
              aria-label="Open tool tab"
              className="absolute right-0 mt-1.5 w-44 rounded-lg border border-[#30332E] bg-[#1A1C1A] p-1 shadow-2xl z-40"
            >
              {EXTRA_TOOL_TABS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleOpenExtraTab(item.id)}
                    className="w-full px-2.5 py-1.5 rounded-md text-left text-xs text-[#DFDCD0] hover:text-[#F3EEDF] hover:bg-[#101211] flex items-center gap-2 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      )}

      {/* Main Panel Body */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {activeTab === "overview" && (
          <div className="px-3 py-2.5 space-y-5">
            {/* Flat Borderless Quick-Actions List (Antigravity Style) */}
            <section aria-label="Inspector quick actions">
              <div className="space-y-0.5">
                {QUICK_ACTIONS.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onClick={() => onSelectTab(action.id)}
                      className="w-full h-8 px-2 rounded-lg text-[12.5px] text-[#D8D8D8] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] flex items-center justify-between gap-2 transition-colors group"
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Icon className="w-3.5 h-3.5 text-[#8E8E8E] group-hover:text-[#F3EEDF] shrink-0 transition-colors" />
                        <span className="truncate">{action.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Editable Session Auto-Summary & Layer-5 Graph Checkpoints */}
            <SessionMemoryCheckpointsCard
              activeSession={activeSession}
              resolvedBaseUrl={resolvedBaseUrl}
              harnessMode={harnessMode}
            />

            {/* Live Section 1: Background Tasks (Flat 1-line rows) */}
            {visibleSections.background_tasks && backgroundTasks.length > 0 && (
              <section aria-label="Background tasks" className="space-y-1.5">
                <div className="px-2 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#8E8E8E]">
                    Background Tasks
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectTab("work")}
                    className="font-mono text-[10.5px] text-[#767676] hover:text-[#E8E8E8] transition-colors"
                  >
                    {backgroundTasks.length}
                  </button>
                </div>

                <div className="space-y-0.5">
                  {(showAllTasks ? backgroundTasks : backgroundTasks.slice(0, 4)).map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onSelectTab("work")}
                      className="w-full px-2 py-1.5 rounded-lg hover:bg-[#1A1C1A] text-left flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            task.status === "RUNNING"
                              ? "bg-[#FF790F] animate-pulse"
                              : task.status === "DONE"
                                ? "bg-[#22C55E]"
                                : "bg-[#767676]"
                          }`}
                        />
                        <span className="text-xs text-[#DFDCD0] truncate">
                          {task.title}
                        </span>
                      </span>
                      <span className="font-mono text-[10px] text-[#767676] shrink-0">
                        {task.status}
                      </span>
                    </button>
                  ))}
                </div>
                {backgroundTasks.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllTasks((prev) => !prev)}
                    className="px-2 py-0.5 text-[11px] text-[#8E8E8E] hover:text-[#F3EEDF] transition-colors"
                  >
                    {showAllTasks ? "Show less" : `See all (${backgroundTasks.length})`}
                  </button>
                )}
              </section>
            )}

            {/* Live Section 2: Modified Files (Flat Borderless, capped at 4 + See all) */}
            {visibleSections.modified_files && (
              <section aria-label="Modified files" className="space-y-1.5">
                <div className="px-2 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#8E8E8E]">
                    Modified Files
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectTab("changes")}
                    className="font-mono text-[10.5px] tabular-nums text-[#767676] hover:text-[#E8E8E8] transition-colors"
                  >
                    {modifiedFiles.length}
                  </button>
                </div>

                {modifiedFiles.length === 0 ? (
                  <p className="px-2 text-[11.5px] text-[#6E6E6E]">
                    No modified files.
                  </p>
                ) : (
                  <>
                    <div className="space-y-0.5">
                      {(showAllModified ? modifiedFiles : modifiedFiles.slice(0, 4)).map((file) => {
                        const parts = file.path.split("/");
                        const fileName = parts.pop() || file.path;
                        const folderHint = parts.length > 0 ? parts[parts.length - 1] : "";
                        return (
                          <button
                            key={file.path}
                            type="button"
                            onClick={() => openDiffForFile(file.path)}
                            title={file.path}
                            className="w-full px-2 py-1.5 rounded-lg hover:bg-[#1A1C1A] text-left flex items-center justify-between gap-2 transition-colors group"
                          >
                            <span className="inline-flex items-center gap-2 min-w-0">
                              <FileCode2 className="w-3.5 h-3.5 text-[#767676] group-hover:text-[#87C9AB] shrink-0 transition-colors" />
                              <span className="text-xs text-[#DFDCD0] truncate">
                                {fileName}
                              </span>
                              {folderHint && (
                                <span className="text-[10.5px] text-[#666666] truncate hidden xl:inline">
                                  {folderHint}
                                </span>
                              )}
                            </span>
                            <span className="font-mono text-[10.5px] tabular-nums shrink-0 space-x-1">
                              <span className="text-[#87C9AB]">+{file.additions}</span>
                              {file.deletions > 0 && (
                                <span className="text-[#F87171]">-{file.deletions}</span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {modifiedFiles.length > 4 && (
                      <button
                        type="button"
                        onClick={() => setShowAllModified((prev) => !prev)}
                        className="px-2 py-0.5 text-[11px] text-[#8E8E8E] hover:text-[#F3EEDF] transition-colors"
                      >
                        {showAllModified ? "Show less" : `See all (${modifiedFiles.length})`}
                      </button>
                    )}
                  </>
                )}
              </section>
            )}

            {/* Live Section 3: Uploads (Flat Borderless, capped at 4 + See all) */}
            {visibleSections.uploads && (
              <section aria-label="Session uploads" className="space-y-1.5">
                <div className="px-2 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#8E8E8E]">Uploads</span>
                  <button
                    type="button"
                    onClick={onTriggerUploadPicker}
                    className="text-[11px] text-[#8E8E8E] hover:text-[#FF790F] inline-flex items-center gap-0.5 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    Attach
                  </button>
                </div>

                {uploads.length === 0 ? (
                  <p className="px-2 text-[11.5px] text-[#6E6E6E]">
                    No files attached.
                  </p>
                ) : (
                  <>
                    <ul className="space-y-0.5" role="list">
                      {(showAllUploads ? uploads : uploads.slice(0, 4)).map((item) => (
                        <li
                          key={item.id}
                          className="px-2 py-1.5 rounded-lg hover:bg-[#1A1C1A] flex items-center justify-between gap-2 transition-colors group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {item.previewUrl ? (
                              <img
                                src={item.previewUrl}
                                alt={item.name}
                                className="w-5 h-5 rounded object-cover shrink-0"
                              />
                            ) : item.mimeType.startsWith("image/") ? (
                              <ImageIcon className="w-3.5 h-3.5 text-[#8E8E8E] shrink-0" />
                            ) : (
                              <Paperclip className="w-3.5 h-3.5 text-[#8E8E8E] shrink-0" />
                            )}
                            <span className="text-xs text-[#DFDCD0] truncate">
                              {item.name}
                            </span>
                            <span className="text-[10px] font-mono tabular-nums text-[#6E6E6E] shrink-0">
                              {formatBytes(item.sizeBytes)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveUpload(item.id)}
                            aria-label={`Remove upload ${item.name}`}
                            className="h-5 w-5 opacity-0 group-hover:opacity-100 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#F3EEDF] transition-opacity"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    {uploads.length > 4 && (
                      <button
                        type="button"
                        onClick={() => setShowAllUploads((prev) => !prev)}
                        className="px-2 py-0.5 text-[11px] text-[#8E8E8E] hover:text-[#F3EEDF] transition-colors"
                      >
                        {showAllUploads ? "Show less" : `See all (${uploads.length})`}
                      </button>
                    )}
                  </>
                )}
              </section>
            )}

            {/* Live Section 4: Skills Used (Clean inline text, no heavy boxes) */}
            {visibleSections.skills_used && skillsUsed.length > 0 && (
              <section aria-label="Skills used" className="space-y-1.5">
                <div className="px-2 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#8E8E8E]">Skills Used</span>
                  <span className="font-mono tabular-nums text-[#6E6E6E]">
                    {skillsUsed.length}
                  </span>
                </div>
                <div className="px-2 flex flex-wrap gap-x-2.5 gap-y-1">
                  {skillsUsed.map((skill) => (
                    <span
                      key={skill}
                      className="text-[11.5px] text-[#A8ACA3]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Compact Toggleable Sections: Side Questions / Links */}
            {visibleSections.side_questions && sideMessages.length > 0 && (
              <section aria-label="Side questions">
                <button
                  type="button"
                  onClick={() => onSelectTab("side-question")}
                  className="w-full px-2 py-1 rounded-lg hover:bg-[#1A1C1A] flex items-center justify-between text-[11.5px] transition-colors"
                >
                  <span className="font-medium text-[#8E8E8E]">Side Questions</span>
                  <span className="font-mono text-[10.5px] text-[#767676]">
                    {sideMessages.length}
                  </span>
                </button>
              </section>
            )}

            {visibleSections.links && sessionSources.length > 0 && (
              <section aria-label="Links">
                <button
                  type="button"
                  onClick={() => onSelectTab("sources")}
                  className="w-full px-2 py-1 rounded-lg hover:bg-[#1A1C1A] flex items-center justify-between text-[11.5px] transition-colors"
                >
                  <span className="font-medium text-[#8E8E8E]">Links</span>
                  <span className="font-mono text-[10.5px] text-[#767676]">
                    {sessionSources.length}
                  </span>
                </button>
              </section>
            )}
          </div>
        )}

        {/* FOCUSED PANEL: CHANGES (Unified Diff Viewer + Changed Files Tree) */}
        {activeTab === "changes" && (
          <ChangesPanel
            modifiedFiles={modifiedFiles}
            selectedPath={selectedDiffPath}
            onSelectPath={setSelectedDiffPath}
          />
        )}

        {/* FOCUSED PANEL: ARTIFACT (Claude-style v1/v2/v3 Live Preview + Diff + Edit) */}
        {activeTab === "artifact" && (
          <ArtifactPanel onAskAiToEdit={onAskAiToEditArtifact} />
        )}

        {/* FOCUSED PANEL: SOURCES (Perplexity/Liner Ranked Citations Internal vs Web) */}
        {activeTab === "sources" && (
          <SourcesPanel
            sessionSources={sessionSources}
            highlightedSourceTitle={highlightedSourceTitle}
            onInsertFileMention={onInsertFileMention}
          />
        )}

        {/* FOCUSED PANEL: OPEN FILE (Workspace Files) */}
        {activeTab === "files" && (
          <div className="p-3 space-y-2">
            <LiveFileSearchAndReader onInsertMention={onInsertFileMention} />
            <LiveGrepAndMcpPanel />
            <div className="text-[11px] font-mono text-[#82877D] truncate">
              {activeWorkspace?.repo_path ?? "~/src/ronsho-aios"}
            </div>
            <p className="text-[11px] text-[#82877D]">
              Click a file to insert <code className="text-[#A8ACA3]">@path</code> into the command composer.
            </p>
            <div className="space-y-1">
              {filteredFiles.map((filePath) => (
                <button
                  key={filePath}
                  type="button"
                  onClick={() => onInsertFileMention(filePath)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[#30332E] bg-[#080A09] hover:bg-[#1A1C1A] text-left flex items-center justify-between gap-2 transition-colors group"
                >
                  <span className="inline-flex items-center gap-2 min-w-0 font-mono text-[11px] text-[#DFDCD0]">
                    <FileCode2 className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                    <span className="truncate">{filePath}</span>
                  </span>
                  <Plus className="w-3.5 h-3.5 text-[#82877D] group-hover:text-[#FF790F] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* FOCUSED PANEL: TERMINAL (Live B03 Firewall Runner + Harness Request Transcript) */}
        {activeTab === "terminal" && (
          <div className="p-3 font-mono text-[11px] space-y-2">
            <LiveTerminalRunner />
            {activityLog.length === 0 ? (
              <p className="text-[#82877D]">
                No harness requests logged yet.
              </p>
            ) : (
              activityLog.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-md border border-[#30332E]/70 bg-[#080A09] p-2 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#FF790F] font-semibold">
                      {entry.method}
                    </span>
                    <span className="text-[#82877D] tabular-nums text-[10px]">
                      {entry.timestamp}
                    </span>
                  </div>
                  <div className="text-[#F3EEDF] break-all">{entry.endpoint}</div>
                  <div className="text-[#87C9AB] break-words">{entry.detail}</div>
                </div>
              ))
            )}
          </div>
        )}

        {/* FOCUSED PANEL: BROWSER (Headless Endpoint + Design Mode Pick Element) */}
        {activeTab === "browser" && (
          <div className="p-3 space-y-3 text-xs">
            {/* Design Mode (Pick Element) Toggle */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#A8ACA3]">
                  Live DOM Inspector
                </span>
                <span className="font-mono text-[10px] text-[#82877D]">
                  {designModeActive ? "Active" : "Standby"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDesignModeActive((prev) => !prev)}
                aria-pressed={designModeActive}
                className={`w-full h-8 px-3 rounded-lg border text-[11.5px] font-mono font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                  designModeActive
                    ? "bg-[#24160B] border-[#FF790F] text-[#FF790F]"
                    : "bg-[#080A09] border-[#30332E] text-[#DFDCD0] hover:bg-[#1A1C1A]"
                }`}
              >
                <Crosshair className="w-3.5 h-3.5 shrink-0" />
                Design Mode (Pick Element)
              </button>
            </div>

            {designModeActive && (
              <div
                aria-label="Design Mode element picker"
                className="rounded-lg border border-[#FF790F]/45 bg-[#16110B] p-2.5 space-y-2"
              >
                <div className="flex items-center justify-between text-[10.5px] font-mono text-[#FF790F]">
                  <span>PICK ELEMENT ACTIVE</span>
                  <span>Click region below</span>
                </div>
                <div className="space-y-1.5">
                  {DESIGN_PREVIEW_ELEMENTS.map((el) => {
                    const selected = pickedElement?.selector === el.selector;
                    return (
                      <button
                        key={el.selector}
                        type="button"
                        onClick={() => setPickedElement(el)}
                        className={`w-full px-2.5 py-2 rounded-md border text-left transition-colors ${
                          selected
                            ? "border-[#FF790F] bg-[#24160B] text-[#F3EEDF]"
                            : "border-[#30332E] bg-[#080A09] hover:border-[#FF790F]/50 text-[#DFDCD0]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                          <span className="text-[#87C9AB] truncate">
                            {el.selector}
                          </span>
                          <span className="text-[#82877D] tabular-nums shrink-0">
                            {el.dims}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#A8ACA3] mt-0.5 truncate">
                          {el.label}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {pickedElement && (
                  <div className="pt-1.5 border-t border-[#30332E] flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] text-[#F3EEDF] truncate">
                      {pickedElement.selector}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onPickDesignElement(
                          pickedElement.selector,
                          pickedElement.label
                        )
                      }
                      className="h-6 px-2.5 rounded bg-[#FF790F] hover:bg-[#FF8C31] text-[#080A09] font-mono text-[10.5px] font-semibold shrink-0"
                    >
                      Send to Chat
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#82877D]">Target URL (Headless CDP/Chrome)</span>
                <span
                  className={`font-mono font-semibold ${
                    harnessMode === "live"
                      ? "text-[#87C9AB]"
                      : "text-[#F5B942]"
                  }`}
                >
                  {harnessMode.toUpperCase()}
                </span>
              </div>
              <input
                type="text"
                value={browserUrl}
                onChange={(e) => setBrowserUrl(e.target.value)}
                placeholder="http://127.0.0.1:8791"
                aria-label="Browser target URL"
                className="w-full h-8 px-2.5 rounded-md bg-[#101211] border border-[#30332E] font-mono text-[11px] text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]/70"
              />
              <button
                type="button"
                disabled={capturingBrowser}
                onClick={() => void handleCaptureLiveBrowser()}
                className="w-full h-8 px-3 rounded-lg bg-[#164E3F] hover:bg-[#1D6350] disabled:opacity-60 text-[#F3EEDF] text-[11px] font-mono font-semibold transition-colors"
              >
                {capturingBrowser ? "Đang chụp Headless DOM…" : "Chụp DOM & Ảnh Thật"}
              </button>
              {browserCapture && (
                <div className="pt-1.5 border-t border-[#30332E] space-y-1.5">
                  {browserCapture.error ? (
                    <div className="text-[11px] font-mono text-[#F5B942]">
                      {browserCapture.error}
                    </div>
                  ) : (
                    <>
                      <div className="text-[11px] font-semibold text-[#F3EEDF] truncate">
                        {browserCapture.title}
                      </div>
                      {browserCapture.screenshot_url && (
                        <img
                          src={browserCapture.screenshot_url}
                          alt="Live browser capture"
                          className="w-full rounded border border-[#30332E] object-cover max-h-44"
                        />
                      )}
                      {browserCapture.text_excerpt && (
                        <p className="text-[10.5px] text-[#A8ACA3] line-clamp-3">
                          {browserCapture.text_excerpt}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-2.5 space-y-1.5 font-mono text-[11px]">
              <div className="text-[#82877D]">Locked Contract Routes</div>
              <div className="text-[#A8ACA3]">GET  /bootstrap</div>
              <div className="text-[#A8ACA3]">GET  /sessions</div>
              <div className="text-[#A8ACA3]">POST /sessions/:id/runs (SSE)</div>
              <div className="text-[#A8ACA3]">POST /runs/:id/cancel</div>
            </div>
          </div>
        )}

        {/* FOCUSED PANEL: SIDE QUESTION (Isolated Lightweight Side-Chat) */}
        {activeTab === "side-question" && (
          <div className="h-full flex flex-col p-3 gap-2.5">
            <div className="flex-1 overflow-y-auto space-y-2">
              {sideMessages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg p-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#1A1C1A] border border-[#30332E] text-[#F3EEDF] ml-4"
                      : "bg-[#080A09] border border-[#30332E]/70 text-[#A8ACA3] mr-2"
                  }`}
                >
                  {m.content}
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSendSideQuestion}
              className="flex items-center gap-1.5 pt-2 border-t border-[#30332E]"
            >
              <input
                type="text"
                value={sideInput}
                onChange={(e) => setSideInput(e.target.value)}
                placeholder="Ask a side question..."
                aria-label="Side question input"
                className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#080A09] border border-[#30332E] text-xs text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]/70"
              />
              <button
                type="submit"
                disabled={!sideInput.trim()}
                aria-label="Send side question"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-[#FF790F] disabled:bg-[#1A1C1A] disabled:text-[#82877D] text-[#080A09] shrink-0 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* FOCUSED PANEL: PLUGINS (MCP Quick Toggle) */}
        {activeTab === "plugins" && (
          <div className="p-3 space-y-2">
            {liveMcpServers.map((srv) => (
              <div
                key={`live-mcp-${srv.server_id}`}
                className="rounded-lg border border-[#164E3F]/50 bg-[#080A09] p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#87C9AB] truncate">
                    {srv.server_id}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleToggleLiveMcpInInspector(srv.server_id, srv.enabled)}
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                      srv.enabled
                        ? "bg-[#164E3F]/50 border-[#87C9AB]/40 text-[#87C9AB]"
                        : "bg-[#1A1C1A] border-[#30332E] text-[#82877D]"
                    }`}
                  >
                    {srv.enabled ? "LIVE" : "OFF"}
                  </button>
                </div>
                <p className="text-[10.5px] font-mono text-[#82877D] truncate">
                  {srv.transport.toUpperCase()} · {srv.url || "stdio"}
                </p>
              </div>
            ))}
            {plugins.map((plugin) => (
              <div
                key={plugin.id}
                className="rounded-lg border border-[#30332E] bg-[#080A09] p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-[#F3EEDF] truncate">
                    {plugin.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onTogglePlugin(plugin.id)}
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                      plugin.connected
                        ? "bg-[#164E3F]/50 border-[#87C9AB]/40 text-[#87C9AB]"
                        : "bg-[#1A1C1A] border-[#30332E] text-[#82877D]"
                    }`}
                  >
                    {plugin.connected ? "ON" : "OFF"}
                  </button>
                </div>
                <p className="text-[11px] text-[#82877D] leading-snug">
                  {plugin.scope}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* FOCUSED PANEL: WORK & MEMORY (Live Work ID Viewer + Quota) */}
        {activeTab === "work" && (
          <div className="p-3 space-y-3">
            <LiveApprovalsHistory sessionId={activeSession?.session_id} />
            <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#82877D]">
                  Active Work Identity
                </span>
                {activeSession?.work_id && (
                  <button
                    type="button"
                    onClick={() => void copyWorkId(activeSession.work_id)}
                    className="text-[10.5px] font-mono text-[#87C9AB] inline-flex items-center gap-1"
                  >
                    {copiedWorkId ? (
                      <>
                        <Check className="w-3 h-3" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="font-mono text-base font-semibold text-[#F3EEDF] tabular-nums">
                {activeSession?.work_id ?? "Pending first run"}
              </div>

              <dl className="grid grid-cols-2 gap-2 pt-1 text-[10.5px] font-mono">
                <div>
                  <dt className="text-[#82877D]">Epoch</dt>
                  <dd className="text-[#F3EEDF] truncate">{activeEpoch}</dd>
                </div>
                <div>
                  <dt className="text-[#82877D]">Status</dt>
                  <dd className="text-[#87C9AB]">
                    {activeSession?.status ?? "IDLE"}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#82877D]">Active Run ID</dt>
                  <dd className="text-[#A8ACA3] truncate">
                    {activeServerRunId || activeClientRunId || "—"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-3 space-y-2">
              <div className="text-[11px] font-medium text-[#A8ACA3]">
                Provider Quota Pools
              </div>
              {quotaStatus.map((q) => (
                <div key={q.provider} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#DFDCD0] truncate">{q.provider}</span>
                    <span className="font-mono tabular-nums text-[#87C9AB]">
                      {q.remaining_pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1A1C1A] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        q.remaining_pct <= 20 ? "bg-[#F5B942]" : "bg-[#87C9AB]"
                      }`}
                      style={{ width: `${q.remaining_pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop collapsible resizable right panel */}
      <div
        style={{
          width: !desktopOpen
            ? "0px"
            : `${widthPx ?? (isChangesExpanded ? 480 : isWideTab ? 360 : 340)}px`,
        }}
        className="hidden lg:block h-full shrink-0 overflow-hidden"
      >
        {desktopOpen && inspectorContent}
      </div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full max-w-[92vw]">
            {inspectorContent}
          </div>
        </div>
      )}
    </>
  );
};
