import { PipelineSidebarSection } from "./pipeline/PipelineSidebarSection";
import React, { useState, useRef, useEffect } from "react";
import {
  Plus,
  Search,
  Star,
  Pencil,
  Check,
  X,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  Workflow,
  LayoutDashboard,
  Settings,
  Pin,
  Folder,
  FolderOpen,
  Copy,
  MoreVertical,
  MessageSquare,
  KanbanSquare,
  BookOpen,
  Command,
  Users,
  Crown,
  ShieldCheck,
  Archive,
  ArchiveRestore,
  Trash2,
  FolderInput,
  LayoutGrid,
  SquarePen,
  FileText,
  CheckSquare,
} from "lucide-react";
import type { AgentRosterItem } from "./AgentRosterModal";
import { PINNABLE_HUB_MAP, type PinnableHubId } from "./MoreHubView";
import type {
  SessionStatus,
  WorkspaceDescriptor,
  WorkspaceSession,
} from "../contracts/harness";
import { formatRelativeTime } from "../utils/relativeTime";
import { BrandMark } from "./BrandMark";

export type PrimaryNavView =
  | "chat"
  | "pipeline-chat"
  | "notes"
  | "plan"
  | "spaces"
  | "automations"
  | "cockpit"
  | "arsenal"
  | "plugins"
  | "five-layers"
  | "memory"
  | "agent-behavior"
  | "more";

const DEFAULT_VISIBLE_SESSIONS = 6;

interface SidebarProps {
  desktopOpen: boolean;
  widthPx?: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeNav: PrimaryNavView;
  onSelectNav: (nav: PrimaryNavView) => void;
  pinnedHubs?: PinnableHubId[];
  chatMode: "session" | "room";
  sessions: WorkspaceSession[];
  activeSessionId: string | null;
  workspaces: WorkspaceDescriptor[];
  searchQuery: string;
  loading: boolean;
  pendingAlertsCount: number;
  onSearchChange: (q: string) => void;
  onNewSession: () => void;
  onOpenCommandPalette: () => void;
  onSelectSession: (session: WorkspaceSession) => void;
  onRenameSession: (sessionId: string, title: string) => Promise<void>;
  onToggleBookmark: (session: WorkspaceSession) => Promise<void>;
  onArchiveSession?: (session: WorkspaceSession) => Promise<void>;
  onDeleteSession?: (session: WorkspaceSession) => Promise<void>;
  onBulkDeleteSessions?: (sessions: WorkspaceSession[]) => void;
  onMoveSessionToWorkspace?: (session: WorkspaceSession, targetWorkspaceId: string) => Promise<void>;
  resolvedBaseUrl?: string;
  activePipelineSessionId?: string | null;
  onSelectPipelineSession?: (pipelineId: string, sessionId: string, pipelineName?: string, sessionTitle?: string) => void;
  onOpenSettings: () => void;
  onClearSearch: () => void;
  onNewSessionInWorkspace?: (workspaceId: string) => void;
  onAddProject?: () => void;
  onOpenProjectSettings?: (workspace: WorkspaceDescriptor) => void;
  onOpenInExplorer?: (workspace: WorkspaceDescriptor) => void;
  aiTeam?: AgentRosterItem[];
  availableStarterCount?: number;
  autonomyMode?: "manual" | "auto";
  onOpenOnboarding?: () => void;
  onOpenRoster?: () => void;
  onOpenServiceModels?: () => void;
  onAddStarter4?: () => void;
  onMentionAgent?: (slug: string) => void;
  onToggleAutonomy?: () => void;
}

const STATUS_STYLE: Record<SessionStatus, { dot: string; label: string }> = {
  IN_PROCESS: { dot: "bg-[#FF790F]", label: "In process" },
  DONE: { dot: "bg-[#87C9AB]", label: "Done" },
  CANCELLED: { dot: "bg-[#82877D]", label: "Cancelled" },
  BLOCKED: { dot: "bg-[#EF4444]", label: "Blocked" },
  ARCHIVED: { dot: "bg-[#6A6E65]", label: "Archived" },
};

export const Sidebar: React.FC<SidebarProps> = ({
  desktopOpen,
  widthPx,
  mobileOpen,
  onCloseMobile,
  activeNav,
  onSelectNav,
  pinnedHubs = [],
  chatMode,
  sessions,
  activeSessionId,
  workspaces,
  searchQuery,
  loading,
  pendingAlertsCount,
  onSearchChange,
  onNewSession,
  onOpenCommandPalette,
  onSelectSession,
  onRenameSession,
  onToggleBookmark,
  onArchiveSession,
  onDeleteSession,
  onBulkDeleteSessions,
  onMoveSessionToWorkspace,
  resolvedBaseUrl,
  activePipelineSessionId,
  onSelectPipelineSession,
  onOpenSettings,
  onClearSearch,
  onNewSessionInWorkspace,
  onAddProject,
  onOpenProjectSettings,
  onOpenInExplorer,
  aiTeam = [],
  availableStarterCount = 0,
  autonomyMode = "manual",
  onOpenOnboarding,
  onOpenRoster,
  onOpenServiceModels,
  onAddStarter4,
  onMentionAgent,
  onToggleAutonomy,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [savingRename, setSavingRename] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedSessionIds, setSelectedSessionIds] = useState<Set<string>>(() => new Set());
  const [collapsedWorkspaces, setCollapsedWorkspaces] = useState<
    Record<string, boolean>
  >({});
  const [expandedAllProjects, setExpandedAllProjects] = useState<
    Record<string, boolean>
  >({});
  const [showArchived, setShowArchived] = useState(false);
  const [movingSessionId, setMovingSessionId] = useState<string | null>(null);
  const [msgMatches, setMsgMatches] = useState<
    Array<{
      message_id: string;
      session_id: string;
      session_title: string;
      workspace_id: string;
      role: string;
      snippet: string;
      created_at_utc?: string;
    }>
  >([]);
  const [msgSearching, setMsgSearching] = useState(false);
  const [projectMenuWsId, setProjectMenuWsId] = useState<string | null>(null);
  const projectMenuRef = useRef<HTMLDivElement | null>(null);
  const editInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setMsgMatches([]);
      setMsgSearching(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setMsgSearching(true);
      try {
        const base = resolvedBaseUrl || "";
        const res = await fetch(
          `${base}/api/v1/workspace/search?q=${encodeURIComponent(q)}&limit=12`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const rows = Array.isArray(data?.results)
          ? data.results
          : Array.isArray(data?.matches)
            ? data.matches
            : [];
        if (!cancelled) {
          setMsgMatches(rows);
        }
      } catch {
        if (!cancelled) setMsgMatches([]);
      } finally {
        if (!cancelled) setMsgSearching(false);
      }
    }, 260);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, resolvedBaseUrl]);

  useEffect(() => {
    if (!projectMenuWsId) return;
    const onDown = (e: MouseEvent) => {
      if (projectMenuRef.current && !projectMenuRef.current.contains(e.target as Node)) {
        setProjectMenuWsId(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProjectMenuWsId(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [projectMenuWsId]);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  // Mobile drawer is a modal overlay: Escape must close it (backdrop click
  // and the in-drawer close button already did; keyboard users had no exit
  // except tabbing to the close button). Editing rename handles its own
  // Escape first and stops there via the editingId guard.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !editingId && !projectMenuWsId) onCloseMobile();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen, editingId, projectMenuWsId, onCloseMobile]);

  const startEditing = (session: WorkspaceSession) => {
    setEditingId(session.session_id);
    setDraftTitle(session.title);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setDraftTitle("");
  };

  const commitRename = async (sessionId: string) => {
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      cancelEditing();
      return;
    }
    setSavingRename(true);
    try {
      await onRenameSession(sessionId, trimmed);
      setEditingId(null);
    } finally {
      setSavingRename(false);
    }
  };

  const toggleWorkspaceExpand = (workspaceId: string) => {
    setCollapsedWorkspaces((prev) => ({
      ...prev,
      [workspaceId]: !prev[workspaceId],
    }));
  };

  const activeSessions = sessions.filter((s) => s.status !== "ARCHIVED");
  const archivedSessions = sessions.filter((s) => s.status === "ARCHIVED");
  const pinnedSessions = activeSessions.filter((s) => s.saved);

  const renderSessionRow = (session: WorkspaceSession, keyPrefix: string) => {
    const isActive =
      activeNav === "chat" && session.session_id === activeSessionId;
    const isEditing = editingId === session.session_id;
    const statusMeta = STATUS_STYLE[session.status] ?? STATUS_STYLE.DONE;
    const relTime = formatRelativeTime(session.updated_at_utc);

    return (
      <li
        key={`${keyPrefix}-${session.session_id}`}
        className={`group rounded-lg border transition-colors ${
          isActive
            ? "bg-[#1A1C1A] border-[#3E423B]"
            : "bg-transparent border-transparent hover:bg-[#161816]"
        }`}
      >
        {isEditing ? (
          <div className="p-1.5 flex items-center gap-1">
            <input
              ref={editInputRef}
              type="text"
              value={draftTitle}
              disabled={savingRename}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void commitRename(session.session_id);
                } else if (e.key === "Escape") {
                  cancelEditing();
                }
              }}
              aria-label={`Edit title for ${session.title}`}
              className="flex-1 min-w-0 h-7 px-2 rounded bg-[#080A09] border border-[#FF790F]/70 text-xs text-[#F3EEDF] focus:outline-none"
            />
            <button
              type="button"
              disabled={savingRename}
              onClick={() => void commitRename(session.session_id)}
              aria-label="Save session title"
              className="h-7 w-7 inline-flex items-center justify-center rounded bg-[#164E3F] text-[#87C9AB] hover:bg-[#1C6350] shrink-0"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={cancelEditing}
              aria-label="Cancel rename"
              className="h-7 w-7 inline-flex items-center justify-center rounded bg-[#080A09] text-[#A8ACA3] hover:text-[#F3EEDF] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="relative flex items-center px-2 py-1.5 gap-1.5">
            {bulkMode && (
              <input
                type="checkbox"
                checked={selectedSessionIds.has(session.session_id)}
                aria-label={`Chọn ${session.title}`}
                onChange={() => {
                  setSelectedSessionIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(session.session_id)) {
                      next.delete(session.session_id);
                    } else {
                      next.add(session.session_id);
                    }
                    return next;
                  });
                }}
                className="w-3.5 h-3.5 rounded border-[#4A4E48] accent-[#FF790F] shrink-0 cursor-pointer"
              />
            )}
            <button
              type="button"
              title={`${session.title} — ${session.work_id} · ${session.branch}`}
              onClick={() => {
                if (bulkMode) {
                  setSelectedSessionIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(session.session_id)) {
                      next.delete(session.session_id);
                    } else {
                      next.add(session.session_id);
                    }
                    return next;
                  });
                  return;
                }
                onSelectSession(session);
                onCloseMobile();
              }}
              onDoubleClick={() => {
                if (!bulkMode) startEditing(session);
              }}
              className="w-full min-w-0 text-left focus-visible:outline-2 focus-visible:outline-[#FF790F] rounded"
            >
              <div className="flex items-center gap-1.5">
                {((isActive && session.status === "IN_PROCESS") ||
                  session.status === "BLOCKED") && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusMeta.dot}`}
                    title={`Status: ${statusMeta.label}`}
                  />
                )}
                <span className="sr-only">{statusMeta.label}</span>
                <span
                  className={`text-[12.5px] font-medium truncate flex-1 ${
                    isActive ? "text-[#F3EEDF]" : "text-[#D4D1C5]"
                  }`}
                >
                  {session.title}
                </span>
                {session.saved && (
                  <Star
                    aria-hidden="true"
                    className="w-3 h-3 text-[#FF790F] fill-[#FF790F] shrink-0"
                  />
                )}
                <span className="text-[10.5px] font-mono tabular-nums text-[#82877D] shrink-0">
                  {relTime}
                </span>
              </div>
            </button>

            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 px-1 py-0.5 rounded-md bg-[#1A1C1A] border border-[#2D302C] shadow-sm opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto transition-opacity">
              <button
                type="button"
                onClick={() => startEditing(session)}
                title="Đổi tên phiên chat"
                aria-label={`Rename ${session.title}`}
                className="h-6 w-6 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#080A09] transition-colors"
              >
                <Pencil className="w-3 h-3" />
              </button>
              {onMoveSessionToWorkspace && workspaces.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setMovingSessionId((prev) =>
                      prev === session.session_id ? null : session.session_id
                    )
                  }
                  title="Chuyển sang Project khác"
                  aria-label={`Move ${session.title} to another project`}
                  className="h-6 w-6 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#080A09] transition-colors"
                >
                  <FolderInput className="w-3 h-3" />
                </button>
              )}
              {onArchiveSession && (
                <button
                  type="button"
                  onClick={() => void onArchiveSession(session)}
                  title={
                    session.status === "ARCHIVED"
                      ? "Khôi phục phiên chat"
                      : "Lưu trữ (Archive)"
                  }
                  aria-label={
                    session.status === "ARCHIVED"
                      ? `Restore ${session.title}`
                      : `Archive ${session.title}`
                  }
                  className="h-6 w-6 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#080A09] transition-colors"
                >
                  {session.status === "ARCHIVED" ? (
                    <ArchiveRestore className="w-3 h-3" />
                  ) : (
                    <Archive className="w-3 h-3" />
                  )}
                </button>
              )}
              {onDeleteSession && (
                <button
                  type="button"
                  onClick={() => void onDeleteSession(session)}
                  title="Xóa phiên chat"
                  aria-label={`Delete ${session.title}`}
                  className="h-6 w-6 inline-flex items-center justify-center rounded text-[#82877D] hover:text-[#EF4444] hover:bg-[#080A09] transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => void onToggleBookmark(session)}
                aria-pressed={session.saved}
                aria-label={
                  session.saved
                    ? `Unpin ${session.title}`
                    : `Pin ${session.title}`
                }
                className={`h-6 w-6 inline-flex items-center justify-center rounded transition-colors hover:bg-[#080A09] ${
                  session.saved
                    ? "text-[#FF790F]"
                    : "text-[#82877D] hover:text-[#F3EEDF]"
                }`}
              >
                <Star
                  className={`w-3 h-3 ${session.saved ? "fill-[#FF790F]" : ""}`}
                />
              </button>
            </div>
          </div>
        )}
        {movingSessionId === session.session_id && onMoveSessionToWorkspace && (
          <div className="px-2 pb-1.5 pt-1 flex items-center gap-1.5">
            <select
              aria-label={`Select target project for ${session.title}`}
              defaultValue={session.workspace_id || ""}
              onChange={(e) => {
                const target = e.target.value;
                setMovingSessionId(null);
                if (target && target !== session.workspace_id) {
                  void onMoveSessionToWorkspace(session, target);
                }
              }}
              className="flex-1 min-w-0 h-7 px-2 rounded bg-[#0F1110] border border-[#30332E] text-[11px] text-[#E8E8E8] focus:outline-none focus:border-[#FF790F]"
            >
              {workspaces.map((w) => (
                <option key={w.workspace_id} value={w.workspace_id}>
                  {w.name || w.workspace_id}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setMovingSessionId(null)}
              className="h-7 px-2 rounded text-[11px] text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1E221F]"
            >
              Hủy
            </button>
          </div>
        )}
      </li>
    );
  };

  const sidebarContent = (
    <aside
      aria-label="Workspace navigation and projects"
      className="h-full w-[264px] lg:w-full bg-[#141414] border-r border-[#242424] flex flex-col shrink-0"
    >
      {/* Brand header */}
      <div className="h-11 px-3.5 border-b border-[#222222] flex items-center justify-between gap-2 shrink-0">
        <BrandMark size={22} showWordmark />
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-md text-[#9A9A9A] hover:text-[#E8E8E8] hover:bg-[#1E1E1E] transition-colors"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* Tier 1: Antigravity-style New Conversation + Search + Compact 1-Row Hub Switcher */}
      <nav
        aria-label="Primary workspace navigation"
        className="p-2.5 space-y-2 border-b border-[#222222] shrink-0"
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onNewSession();
              onCloseMobile();
            }}
            className="flex-1 h-8 px-2.5 rounded-lg bg-[#1E1E1E] hover:bg-[#262626] border border-[#2A2A2A] text-xs font-medium text-[#E8E8E8] inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF790F]"
          >
            <Plus className="w-3.5 h-3.5 text-[#9A9A9A]" aria-hidden="true" />
            <span className="truncate">New Conversation</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenCommandPalette();
              onCloseMobile();
            }}
            title="Tìm toàn hệ thống (Ctrl+K)"
            aria-label="Tìm toàn hệ thống (Ctrl+K)"
            className="h-8 px-2 rounded-lg bg-[#101010] hover:bg-[#1E1E1E] border border-[#262626] text-[10.5px] font-mono text-[#9A9A9A] hover:text-[#E8E8E8] inline-flex items-center gap-1 shrink-0 transition-colors"
          >
            <Command className="w-3 h-3 text-[#767676]" />
            <span>K</span>
          </button>
        </div>

        {/* Antigravity Clean Vertical Hub Navigation: Notes · [Pinned] · Arsenal · More */}
        <div className="space-y-0.5" role="navigation" aria-label="Workspace sections">
          {[
            {
              id: "notes" as PrimaryNavView,
              label: "Notes",
              title: "Trang ghi chú & Tài liệu (Docs/Notion)",
              icon: FileText,
              active: activeNav === "notes",
              hasAlert: false,
            },
            {
              id: "arsenal" as PrimaryNavView,
              label: "Arsenal",
              title: "System Arsenal & Cập nhật App",
              icon: ShieldCheck,
              active: activeNav === "arsenal",
              hasAlert: false,
            },
            ...pinnedHubs.slice(0, 2).map((pid) => {
              const meta = PINNABLE_HUB_MAP[pid];
              return {
                id: pid as PrimaryNavView,
                label: meta.shortLabel,
                title: `${meta.label} — ${meta.subtitle}`,
                icon: meta.icon,
                active: activeNav === pid,
                hasAlert: pid === "automations" && pendingAlertsCount > 0,
              };
            }),
            {
              id: "more" as PrimaryNavView,
              label: "More",
              title: "Khám phá & Công cụ (Spaces, Plan, Auto, Fleet, Cập nhật App)",
              icon: LayoutGrid,
              active:
                activeNav === "more" ||
                (!pinnedHubs.includes(activeNav as PinnableHubId) &&
                  (activeNav === "plan" ||
                    activeNav === "spaces" ||
                    activeNav === "automations" ||
                    activeNav === "cockpit" ||
                    activeNav === "plugins")),
              hasAlert: !pinnedHubs.includes("automations") && pendingAlertsCount > 0,
            },
          ].map((hub) => {
            const Icon = hub.icon;
            return (
              <button
                key={hub.id}
                type="button"
                data-testid={`sidebar-hub-${hub.id}`}
                aria-current={hub.active ? "page" : undefined}
                title={hub.title}
                onClick={() => {
                  onSelectNav(hub.id);
                  onCloseMobile();
                }}
                className={`w-full h-8 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs font-medium transition-colors ${
                  hub.active
                    ? "bg-[#242424] text-[#E8E8E8]"
                    : "text-[#9A9A9A] hover:text-[#E8E8E8] hover:bg-[#1E1E1E]"
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Icon className="w-3.5 h-3.5 shrink-0 text-[#767676]" />
                  <span className="truncate">{hub.label}</span>
                </span>
                {hub.hasAlert && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#FF790F] shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Search input */}
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-[#767676] absolute left-2.5 top-[7px] pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm trong cuộc trò chuyện..."
            aria-label="Tìm trong vùng chat"
            className="w-full h-7 pl-8 pr-7 rounded-md bg-[#101010] border border-[#242424] text-xs text-[#E8E8E8] placeholder:text-[#767676] focus:outline-none focus:border-[#444444] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search"
              className="absolute right-1.5 top-[3px] h-5 w-5 inline-flex items-center justify-center rounded text-[#767676] hover:text-[#E8E8E8]"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </nav>

      {/* Scrollable Tier 2 (Pinned) + Tier 3 (Collapsible Projects Tree) */}
      <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-4">
        {loading ? (
          <div className="space-y-1.5 px-1" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-11 rounded-lg bg-[#1A1C1A]/60 border border-[#30332E]/50 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {searchQuery.trim().length >= 2 && (
              <section
                aria-label="Message content search results"
                className="rounded-lg border border-[#30332E]/70 bg-[#1A1C1A]/60 p-2 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] text-[#82877D]">
                  <span className="font-medium text-[#E8E8E8]">
                    Nội dung tin nhắn khớp
                  </span>
                  <span className="font-mono tabular-nums">
                    {msgSearching ? "..." : msgMatches.length}
                  </span>
                </div>
                {msgMatches.length === 0 && !msgSearching ? (
                  <p className="text-[11px] text-[#82877D]">
                    Không thấy nội dung tin nhắn khớp &ldquo;{searchQuery.trim()}&rdquo;.
                  </p>
                ) : (
                  <ul className="space-y-1 max-h-44 overflow-y-auto" role="list">
                    {msgMatches.map((m) => {
                      const targetSession = sessions.find(
                        (s) => s.session_id === m.session_id
                      );
                      return (
                        <li key={m.message_id}>
                          <button
                            type="button"
                            onClick={() => {
                              if (targetSession) {
                                onSelectSession(targetSession);
                              } else {
                                onSelectSession({
                                  session_id: m.session_id,
                                  work_id: "",
                                  title: m.session_title || "Session",
                                  workspace_id: m.workspace_id,
                                  branch: "master",
                                  mode: "ask",
                                  model_id: "auto",
                                  status: "IN_PROCESS",
                                  saved: false,
                                  created_at_utc: m.created_at_utc || "",
                                  updated_at_utc: m.created_at_utc || "",
                                });
                              }
                              onCloseMobile();
                            }}
                            className="w-full text-left px-2 py-1.5 rounded hover:bg-[#1E221F] transition-colors"
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px]">
                              <span className="font-medium text-[#F3EEDF] truncate">
                                {m.session_title || m.session_id}
                              </span>
                              <span className="text-[10px] text-[#82877D] uppercase shrink-0">
                                {m.role}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#9A9A9A] line-clamp-2 mt-0.5">
                              {m.snippet}
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}

            {pinnedSessions.length > 0 && (
              <section aria-label="Pinned sessions">
                <div className="px-2 pb-1 flex items-center justify-between text-[11px] text-[#82877D]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Pin className="w-3 h-3 text-[#FF790F]" aria-hidden="true" />
                    Pinned
                  </span>
                  <span className="font-mono tabular-nums">
                    {pinnedSessions.length}
                  </span>
                </div>

                <ul className="space-y-0.5" role="list">
                  {pinnedSessions.map((session) =>
                    renderSessionRow(session, "pinned")
                  )}
                </ul>
              </section>
            )}

            <section aria-label="Projects tree">
              <div className="px-2 pb-1 flex items-center justify-between text-[11px] text-[#82877D]">
                <span className="font-medium">Projects</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono tabular-nums mr-0.5">{activeSessions.length}</span>
                  {(onBulkDeleteSessions || onDeleteSession) && activeSessions.length > 0 && (
                    <button
                      type="button"
                      data-testid="sidebar-bulk-select-btn"
                      onClick={() => {
                        setBulkMode((prev) => {
                          if (prev) setSelectedSessionIds(new Set());
                          return !prev;
                        });
                      }}
                      title={bulkMode ? "Thoát chọn nhiều" : "Chọn nhiều cuộc trò chuyện để xóa"}
                      aria-label="Chọn nhiều để xóa"
                      className={`h-5 w-5 rounded inline-flex items-center justify-center transition-colors ${
                        bulkMode
                          ? "bg-[#FF790F]/20 text-[#FF790F]"
                          : "text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1E221F]"
                      }`}
                    >
                      <CheckSquare className="w-3 h-3" />
                    </button>
                  )}
                  {onAddProject && (
                    <button
                      type="button"
                      onClick={onAddProject}
                      title="Tạo Project mới"
                      aria-label="Add project"
                      data-testid="sidebar-add-project-btn"
                      className="h-5 w-5 rounded inline-flex items-center justify-center text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1E221F] transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {bulkMode && (
                <div
                  data-testid="sidebar-bulk-bar"
                  className="mx-1 mb-2 px-2 py-1.5 rounded-lg border border-[#30332E] bg-[#1A1C1A] flex items-center justify-between gap-1.5 text-[11px]"
                >
                  <button
                    type="button"
                    data-testid="sidebar-bulk-toggle-all"
                    onClick={() => {
                      if (selectedSessionIds.size === activeSessions.length) {
                        setSelectedSessionIds(new Set());
                      } else {
                        setSelectedSessionIds(new Set(activeSessions.map((s) => s.session_id)));
                      }
                    }}
                    className="text-[#9A9A9A] hover:text-[#F3EEDF] font-medium"
                  >
                    {selectedSessionIds.size === activeSessions.length
                      ? "Bỏ chọn"
                      : `Chọn hết (${activeSessions.length})`}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-testid="sidebar-bulk-delete-submit"
                      disabled={selectedSessionIds.size === 0}
                      onClick={() => {
                        const targets = activeSessions.filter((s) =>
                          selectedSessionIds.has(s.session_id)
                        );
                        if (targets.length > 0 && onBulkDeleteSessions) {
                          onBulkDeleteSessions(targets);
                          setBulkMode(false);
                          setSelectedSessionIds(new Set());
                        }
                      }}
                      className="px-2 py-0.5 rounded bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-40 text-white font-semibold"
                    >
                      Xóa ({selectedSessionIds.size})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBulkMode(false);
                        setSelectedSessionIds(new Set());
                      }}
                      className="px-1.5 py-0.5 rounded text-[#82877D] hover:text-[#F3EEDF]"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              )}

              {sessions.length === 0 && searchQuery ? (
                <div className="px-2 py-4 text-center">
                  <p className="text-xs text-[#82877D]">
                    No sessions match &ldquo;{searchQuery}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={onClearSearch}
                    className="mt-1.5 text-xs text-[#FF790F] hover:underline"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {workspaces.map((ws) => {
                    const wsSessions = activeSessions.filter(
                      (s) => s.workspace_id === ws.workspace_id
                    );
                    const isCollapsed = Boolean(
                      collapsedWorkspaces[ws.workspace_id]
                    );

                    const menuOpen = projectMenuWsId === ws.workspace_id;

                    return (
                      <div key={ws.workspace_id} className="relative">
                        <div className="group flex items-center justify-between gap-1 rounded-md hover:bg-[#161816] pr-1 transition-colors">
                          <button
                            type="button"
                            onClick={() => toggleWorkspaceExpand(ws.workspace_id)}
                            aria-expanded={!isCollapsed}
                            className="flex-1 min-w-0 px-2 py-1 text-xs font-medium text-[#A8ACA3] group-hover:text-[#F3EEDF] flex items-center gap-1.5 transition-colors"
                          >
                            {isCollapsed ? (
                              <ChevronRight className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
                            )}
                            <Folder className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                            <span className="truncate">{ws.name}</span>
                          </button>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <div
                              ref={menuOpen ? projectMenuRef : undefined}
                              className="relative"
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setProjectMenuWsId((prev) =>
                                    prev === ws.workspace_id ? null : ws.workspace_id
                                  );
                                }}
                                title="Project Actions"
                                aria-label={`Project actions for ${ws.name}`}
                                className={`h-5 w-5 rounded inline-flex items-center justify-center transition-all ${
                                  menuOpen
                                    ? "opacity-100 bg-[#222222] text-[#F3EEDF]"
                                    : "opacity-0 group-hover:opacity-100 text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#222222]"
                                }`}
                              >
                                <MoreVertical className="w-3 h-3" />
                              </button>

                              {menuOpen && (
                                <div
                                  role="menu"
                                  aria-label={`Project actions for ${ws.name}`}
                                  className="absolute right-0 top-full mt-1 w-48 rounded-xl border border-[#2A2A2A] bg-[#161616] shadow-2xl py-1 z-50"
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      void navigator.clipboard?.writeText(ws.name);
                                      setProjectMenuWsId(null);
                                    }}
                                    className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] flex items-center gap-2 transition-colors"
                                  >
                                    <Copy className="w-3.5 h-3.5 text-[#8E8E8E]" />
                                    <span>Copy Project Name</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setProjectMenuWsId(null);
                                      onOpenProjectSettings?.(ws);
                                    }}
                                    className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] flex items-center gap-2 transition-colors"
                                  >
                                    <Settings className="w-3.5 h-3.5 text-[#8E8E8E]" />
                                    <span>Project Settings</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setProjectMenuWsId(null);
                                      onOpenInExplorer?.(ws);
                                    }}
                                    className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] flex items-center gap-2 transition-colors"
                                  >
                                    <FolderOpen className="w-3.5 h-3.5 text-[#8E8E8E]" />
                                    <span>Show in File Explorer</span>
                                  </button>
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onNewSessionInWorkspace) {
                                  onNewSessionInWorkspace(ws.workspace_id);
                                } else {
                                  onNewSession();
                                }
                              }}
                              title={`New conversation in ${ws.name}`}
                              aria-label={`New conversation in ${ws.name}`}
                              className="h-5 w-5 rounded opacity-0 group-hover:opacity-100 inline-flex items-center justify-center text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#222222] transition-all"
                            >
                              <Plus className="w-3 h-3" />
                            </button>

                            <span className="font-mono text-[10.5px] tabular-nums text-[#82877D] group-hover:hidden pr-1">
                              {wsSessions.length}
                            </span>
                          </div>
                        </div>

                        {!isCollapsed && (
                          <div className="mt-0.5 pl-2">
                            {wsSessions.length === 0 ? (
                              <p className="px-3 py-1 text-[11px] text-[#82877D]">
                                No sessions yet
                              </p>
                            ) : (
                              <>
                                <ul className="space-y-0.5" role="list">
                                  {(expandedAllProjects[ws.workspace_id]
                                    ? wsSessions
                                    : wsSessions.slice(0, DEFAULT_VISIBLE_SESSIONS)
                                  ).map((session) =>
                                    renderSessionRow(session, ws.workspace_id)
                                  )}
                                </ul>
                                {wsSessions.length > DEFAULT_VISIBLE_SESSIONS && (
                                  <button
                                    type="button"
                                    data-testid={`sidebar-project-more-${ws.workspace_id}`}
                                    onClick={() =>
                                      setExpandedAllProjects((prev) => ({
                                        ...prev,
                                        [ws.workspace_id]: !prev[ws.workspace_id],
                                      }))
                                    }
                                    className="mt-1 w-full px-2.5 py-1 rounded-md text-left text-[11px] font-medium text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1E1E1E] transition-colors"
                                  >
                                    {expandedAllProjects[ws.workspace_id]
                                      ? "Thu gọn"
                                      : `Xem thêm (${wsSessions.length - DEFAULT_VISIBLE_SESSIONS})`}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <PipelineSidebarSection
              baseUrl={resolvedBaseUrl || ""}
              activeView={activeNav}
              activeSessionId={activePipelineSessionId}
              onSelectSession={(pid, sid, pName, sTitle) => {
                onSelectPipelineSession?.(pid, sid, pName, sTitle);
                onCloseMobile();
              }}
            />

            {archivedSessions.length > 0 && (
              <section aria-label="Archived sessions" className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowArchived((prev) => !prev)}
                  className="w-full px-2 py-1 flex items-center justify-between text-[11px] text-[#82877D] hover:text-[#F3EEDF] transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    {showArchived ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRight className="w-3 h-3" />
                    )}
                    <Archive className="w-3 h-3" aria-hidden="true" />
                    Archived
                  </span>
                  <span className="font-mono tabular-nums">
                    {archivedSessions.length}
                  </span>
                </button>
                {showArchived && (
                  <ul className="mt-1 space-y-0.5 opacity-80" role="list">
                    {archivedSessions.map((session) =>
                      renderSessionRow(session, "archived")
                    )}
                  </ul>
                )}
              </section>
            )}
          </>
        )}
      </div>

      {/* Antigravity Clean Single-Row Settings Footer */}
      <div
        data-testid="sidebar-bottom-bar"
        className="shrink-0 p-2 border-t border-[#222222] bg-[#141414]/95 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <button
          type="button"
          data-testid="sidebar-fab-settings"
          title="Cài đặt Workspace"
          aria-label="Cài đặt Workspace"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="w-full h-8 px-2.5 rounded-lg inline-flex items-center gap-2 text-xs font-medium text-[#9A9A9A] hover:text-[#E8E8E8] hover:bg-[#1E1E1E] transition-colors"
        >
          <Settings className="w-3.5 h-3.5 text-[#767676] shrink-0" />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div
        style={{ width: desktopOpen ? `${widthPx ?? 252}px` : "0px" }}
        className="hidden lg:block h-full shrink-0 overflow-hidden"
      >
        {desktopOpen && sidebarContent}
      </div>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full max-w-[85vw]">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
