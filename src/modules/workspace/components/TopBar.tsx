import React, { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  ChevronLeft,
  Columns2,
  Copy,
  Download,
  FileCode2,
  FolderOpen,
  Hash,
  MoreVertical,
  Moon,
  PanelLeft,
  PanelRight,
  Pencil,
  Pin,
  Plug,
  Plus,
  Settings,
  Smartphone,
  SquarePen,
  Sun,
} from "lucide-react";
import type {
  HarnessMode,
  WorkspaceDescriptor,
  WorkspaceMessage,
} from "../contracts/harness";
import type { DiffTotals } from "../utils/workspaceTelemetry";
import { BrandMark } from "./BrandMark";
import { MessageUsagePopover } from "./MessageUsagePopover";

interface TopBarProps {
  harnessMode: HarnessMode;
  resolvedBaseUrl: string;
  workspaces: WorkspaceDescriptor[];
  activeWorkspaceId: string;
  activeBranch: string;
  sidebarOpen: boolean;
  inspectorOpen: boolean;
  diffTotals: DiffTotals;
  changesTabActive: boolean;
  activeSessionId?: string;
  activeSessionTitle?: string;
  activeSessionPinned?: boolean;
  hasActiveSession?: boolean;
  contextBreadcrumb?: { primary: string; secondary?: string } | null;
  latestAssistantMessage?: WorkspaceMessage | null;
  isDarkTheme?: boolean;
  onToggleTheme?: () => void;
  mobileTitle?: string;
  mobileCanGoBack?: boolean;
  onMobileBack?: () => void;
  onMobileOpenSettings?: () => void;
  onToggleSidebar: () => void;
  onToggleInspector: () => void;
  onOpenChanges: () => void;
  onChangeWorkspace: (workspaceId: string) => void;
  onChangeBranch: (branch: string) => void;
  onRenameActiveSession?: (nextTitle: string) => void;
  onTogglePinActiveSession?: () => void;
  onOpenRemoteControl?: () => void;
  onCopyActiveChatId?: () => void;
  onCopyActiveWorkspace?: () => void;
  onCopyActiveTranscript?: () => void;
  onDownloadActiveMarkdown?: () => void;
  onNewSession?: () => void;
  onOpenLiveVoice?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  harnessMode,
  resolvedBaseUrl,
  workspaces,
  activeWorkspaceId,
  activeBranch,
  sidebarOpen,
  inspectorOpen,
  activeSessionId,
  activeSessionTitle,
  activeSessionPinned = false,
  hasActiveSession = false,
  contextBreadcrumb = null,
  latestAssistantMessage = null,
  isDarkTheme = true,
  onToggleTheme,
  mobileTitle = "RON-SHO",
  mobileCanGoBack = false,
  onMobileBack,
  onMobileOpenSettings,
  onToggleSidebar,
  onToggleInspector,
  onRenameActiveSession,
  onTogglePinActiveSession,
  onOpenRemoteControl,
  onCopyActiveChatId,
  onCopyActiveWorkspace,
  onCopyActiveTranscript,
  onDownloadActiveMarkdown,
  onNewSession,
  onOpenLiveVoice,
}) => {
  const [badgeHovered, setBadgeHovered] = useState(false);
  const [sessionMenuOpen, setSessionMenuOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const sessionMenuRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  // Escape-cancel flag: the rename input commits on blur, and unmounting it
  // via Escape fires blur too — without this flag Escape would still rename.
  const renameCancelledRef = useRef(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    setEditingTitle(false);
  }, [activeSessionId]);

  useEffect(() => {
    if (editingTitle && titleInputRef.current) {
      titleInputRef.current.focus();
      titleInputRef.current.select();
    }
  }, [editingTitle]);

  const startInlineRename = () => {
    if (!hasActiveSession || !onRenameActiveSession) return;
    renameCancelledRef.current = false;
    setDraftTitle(activeSessionTitle ?? "");
    setEditingTitle(true);
  };

  const commitInlineRename = () => {
    if (renameCancelledRef.current) {
      renameCancelledRef.current = false;
      setEditingTitle(false);
      return;
    }
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== (activeSessionTitle ?? "").trim()) {
      onRenameActiveSession?.(trimmed);
    }
    setEditingTitle(false);
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!sessionMenuOpen && !badgeHovered) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (sessionMenuOpen && sessionMenuRef.current && !sessionMenuRef.current.contains(target)) {
        setSessionMenuOpen(false);
      }
      if (badgeHovered && target && !target.closest('[data-testid="topbar-status-popover"]')) {
        setBadgeHovered(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSessionMenuOpen(false);
        setBadgeHovered(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [sessionMenuOpen, badgeHovered]);

  const activeWorkspace =
    workspaces.find((w) => w.workspace_id === activeWorkspaceId) ?? workspaces[0];
  const isLive = harnessMode === "live";
  const statusKind: "offline" | "live" | "mock" = !isOnline
    ? "offline"
    : isLive
      ? "live"
      : "mock";
  const statusDotClass =
    statusKind === "live"
      ? "bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.55)]"
      : statusKind === "mock"
        ? "bg-[#F59E0B] shadow-[0_0_8px_rgba(245,158,11,0.5)]"
        : "bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.55)]";
  const statusTextClass =
    statusKind === "live"
      ? "text-[#22C55E]"
      : statusKind === "mock"
        ? "text-[#F59E0B]"
        : "text-[#EF4444]";
  const statusLabel =
    statusKind === "live"
      ? "LIVE · Đang kết nối"
      : statusKind === "mock"
        ? "MOCK · Chế độ giả lập"
        : "OFFLINE · Không có mạng";
  const statusTransport =
    statusKind === "live"
      ? "HttpHarnessClient"
      : statusKind === "mock"
        ? "MockHarnessClient"
        : "Network Offline";

  return (
    <header className="min-h-11 py-1 lg:h-11 lg:py-0 shrink-0 border-b border-[#222222] bg-[#101010] px-3.5 lg:px-4 flex items-center justify-between gap-2 z-20">
      {/* ── MOBILE SLIM HEADER (< lg): GPT-style Drawer (left) + Live Voice & New Chat (right) ── */}
      <div className="flex lg:hidden items-center justify-between gap-2 w-full min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          {mobileCanGoBack && onMobileBack ? (
            <button
              type="button"
              onClick={onMobileBack}
              aria-label="Back"
              className="h-10 w-10 -ml-1.5 inline-flex items-center justify-center rounded-full text-[#E8E8E8] hover:bg-[#1E1E1E] shrink-0 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleSidebar}
              data-testid="mobile-open-drawer"
              aria-label="Mở danh sách chat"
              title="Danh sách chat"
              aria-expanded={sidebarOpen}
              className="h-10 w-10 -ml-1.5 inline-flex items-center justify-center rounded-full text-[#E8E8E8] hover:bg-[#1E1E1E] active:scale-95 shrink-0 transition-all"
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="4" y1="8.5" x2="20" y2="8.5" />
                <line x1="4" y1="15.5" x2="14" y2="15.5" />
              </svg>
            </button>
          )}
          <span className="font-display text-[15px] font-semibold tracking-tight text-[#E8E8E8] truncate">
            {mobileTitle}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setBadgeHovered((prev) => !prev)}
            title={`${statusLabel} — ${resolvedBaseUrl}`}
            aria-label={`${statusLabel}, ${resolvedBaseUrl}`}
            className="h-9 w-8 rounded-full inline-flex items-center justify-center hover:bg-[#1E1E1E] transition-colors shrink-0"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${statusDotClass}`}
              aria-hidden="true"
            />
          </button>

          {onOpenLiveVoice && (
            <button
              type="button"
              onClick={onOpenLiveVoice}
              data-testid="mobile-live-voice-btn"
              aria-label="Live Voice"
              title="Live Voice (Studio)"
              className="h-10 w-10 inline-flex items-center justify-center rounded-full text-[#D4D4D4] hover:text-white hover:bg-[#1E1E1E] active:scale-95 shrink-0 transition-all"
            >
              <AudioLines className="w-[18px] h-[18px]" />
            </button>
          )}

          {onNewSession ? (
            <button
              type="button"
              onClick={onNewSession}
              data-testid="mobile-new-chat-btn"
              aria-label="Cuộc trò chuyện mới"
              title="Chat mới"
              className="h-10 w-10 -mr-1 inline-flex items-center justify-center rounded-full text-[#E8E8E8] hover:bg-[#1E1E1E] active:scale-95 shrink-0 transition-all"
            >
              <SquarePen className="w-[18px] h-[18px]" />
            </button>
          ) : onMobileOpenSettings ? (
            <button
              type="button"
              onClick={onMobileOpenSettings}
              aria-label="Open settings"
              className="h-10 w-10 inline-flex items-center justify-center rounded-full text-[#9A9A9A] hover:text-[#E8E8E8] hover:bg-[#1E1E1E] shrink-0 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* ── DESKTOP HEADER (>= lg): Antigravity Clean Calm Bar ── */}
      <div className="hidden lg:flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? "Ẩn thanh bên" : "Hiện thanh bên"}
          aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          aria-expanded={sidebarOpen}
          className="h-7 w-7 -ml-1 inline-flex items-center justify-center rounded-md text-[#767676] hover:text-[#E8E8E8] hover:bg-[#1E1E1E] transition-colors shrink-0"
        >
          <PanelLeft className="w-3.5 h-3.5" />
        </button>

        {contextBreadcrumb ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A9A9A] truncate">
            <span className="text-[#E8E8E8] font-medium truncate">{contextBreadcrumb.primary}</span>
            {contextBreadcrumb.secondary && (<><span className="text-[#82877D]">/</span><span className="text-[#9A9A9A] truncate max-w-[320px]">{contextBreadcrumb.secondary}</span></>) }
          </span>
        ) : (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A9A9A] truncate">
          <span className="text-[#E8E8E8] font-medium truncate">
            {activeWorkspaceId === "__none__" ? "No Project" : (activeWorkspace?.name ?? "System_AIOS")}
          </span>
          {activeSessionTitle && (
            <>
              <span className="text-[#82877D]">/</span>
              {editingTitle ? (
                <input
                  ref={titleInputRef}
                  data-testid="topbar-rename-input"
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onBlur={commitInlineRename}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitInlineRename();
                    } else if (e.key === "Escape") {
                      renameCancelledRef.current = true;
                      setEditingTitle(false);
                    }
                  }}
                  className="h-6 px-2 rounded-md border border-[#FF790F]/70 bg-[#181A18] text-xs text-[#E8E8E8] focus:outline-none w-[220px]"
                  aria-label="Đổi tên cuộc trò chuyện"
                />
              ) : (
                <button
                  type="button"
                  data-testid="topbar-session-title-btn"
                  disabled={!hasActiveSession || !onRenameActiveSession}
                  onClick={startInlineRename}
                  title="Bấm để đổi tên cuộc trò chuyện"
                  className="group inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md text-[#8E8E8E] hover:text-[#E8E8E8] hover:bg-[#1E1E1E] transition-colors max-w-[320px] min-w-0 disabled:hover:bg-transparent disabled:cursor-default"
                >
                  <span className="truncate">{activeSessionTitle}</span>
                  {hasActiveSession && onRenameActiveSession && (
                    <Pencil
                      className="w-3 h-3 shrink-0 opacity-45 group-hover:opacity-100 transition-opacity"
                      aria-hidden="true"
                    />
                  )}
                </button>
              )}
            </>
          )}
        </span>
        )}
      </div>

      {/* Desktop Right: Status dot + ⋮ Action Menu + Theme + Inspector */}
      <div className="hidden lg:flex items-center gap-1 shrink-0">
        <div
          className="relative shrink-0"
          onMouseEnter={() => setBadgeHovered(true)}
          onMouseLeave={() => setBadgeHovered(false)}
        >
          <button
            type="button"
            onFocus={() => setBadgeHovered(true)}
            onBlur={() => setBadgeHovered(false)}
            onClick={() => setBadgeHovered((prev) => !prev)}
            title={`${statusLabel} — ${resolvedBaseUrl}`}
            aria-label={`${statusLabel}, ${resolvedBaseUrl}`}
            className="h-7 w-7 rounded-md hover:bg-[#1E1E1E] inline-flex items-center justify-center transition-colors shrink-0"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${statusDotClass}`}
              aria-hidden="true"
            />
          </button>

          {badgeHovered && (
            <div
              role="tooltip"
              className="absolute right-0 mt-2 w-72 rounded-xl border border-[#262626] bg-[#161616] p-3 shadow-2xl z-40"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-medium text-[#9A9A9A] inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
                  {statusLabel}
                </span>
                <span className={`text-[11px] font-mono font-semibold ${statusTextClass}`}>
                  {statusTransport}
                </span>
              </div>
              <div className="text-[11px] font-mono text-[#E8E8E8] bg-[#101010] border border-[#262626] rounded px-2 py-1.5 break-all">
                {resolvedBaseUrl}
              </div>
              <p className="mt-1.5 text-[10.5px] text-[#767676] leading-snug">
                Xanh: Live · Cam: Mock · Đỏ: Không có mạng
              </p>
            </div>
          )}
        </div>

        {/* Antigravity ⋮ Session Action Menu */}
        <div ref={sessionMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setSessionMenuOpen((prev) => !prev)}
            title="Session Actions"
            aria-label="Session Actions"
            aria-expanded={sessionMenuOpen}
            aria-haspopup="menu"
            className={`h-7 w-7 rounded-md inline-flex items-center justify-center transition-colors ${
              sessionMenuOpen
                ? "bg-[#1E1E1E] text-[#E8E8E8]"
                : "text-[#8E8E8E] hover:text-[#E8E8E8] hover:bg-[#1E1E1E]"
            }`}
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>

          {sessionMenuOpen && (
            <div
              role="menu"
              aria-label="Session Actions"
              className="absolute right-0 top-full mt-1.5 w-52 rounded-xl border border-[#2A2A2A] bg-[#161616] shadow-2xl py-1.5 z-50"
            >
              <button
                type="button"
                role="menuitem"
                disabled={!hasActiveSession || !onRenameActiveSession}
                onClick={() => {
                  setSessionMenuOpen(false);
                  startInlineRename();
                }}
                className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2.5 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 text-[#8E8E8E]" />
                <span>Rename</span>
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={!hasActiveSession || !onTogglePinActiveSession}
                onClick={() => {
                  setSessionMenuOpen(false);
                  onTogglePinActiveSession?.();
                }}
                className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2.5 transition-colors"
              >
                <Pin className="w-3.5 h-3.5 text-[#8E8E8E]" />
                <span>{activeSessionPinned ? "Unpin" : "Pin"}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSessionMenuOpen(false);
                  onOpenRemoteControl?.();
                }}
                className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] flex items-center gap-2.5 transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#8E8E8E]" />
                <span>Remote Control</span>
              </button>

              <div className="my-1 border-t border-[#262626]" />

              <button
                type="button"
                role="menuitem"
                disabled={!hasActiveSession || !onCopyActiveChatId}
                onClick={() => {
                  onCopyActiveChatId?.();
                  setCopiedKey("chat_id");
                  window.setTimeout(() => setCopiedKey(null), 1400);
                  setSessionMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-between gap-2 transition-colors"
                title={activeSessionId ? `Copy Chat ID: ${activeSessionId}` : "Copy Chat ID"}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Hash className="w-3.5 h-3.5 text-[#8E8E8E]" />
                  <span>{copiedKey === "chat_id" ? "Đã copy Chat ID!" : "Copy Chat ID"}</span>
                </span>
                {activeSessionId && (
                  <span className="text-[10px] font-mono text-[#737373] truncate max-w-[76px]">
                    {activeSessionId.slice(0, 8)}
                  </span>
                )}
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={!onCopyActiveWorkspace}
                onClick={() => {
                  onCopyActiveWorkspace?.();
                  setCopiedKey("workspace");
                  window.setTimeout(() => setCopiedKey(null), 1400);
                  setSessionMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-between gap-2 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <FolderOpen className="w-3.5 h-3.5 text-[#8E8E8E]" />
                  <span>{copiedKey === "workspace" ? "Đã copy Workspace!" : "Copy Workspace"}</span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={!hasActiveSession || !onCopyActiveTranscript}
                onClick={() => {
                  onCopyActiveTranscript?.();
                  setCopiedKey("markdown");
                  window.setTimeout(() => setCopiedKey(null), 1400);
                  setSessionMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-between gap-2 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <FileCode2 className="w-3.5 h-3.5 text-[#8E8E8E]" />
                  <span>{copiedKey === "markdown" ? "Đã copy Markdown!" : "Copy Markdown"}</span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={!hasActiveSession || !onDownloadActiveMarkdown}
                onClick={() => {
                  onDownloadActiveMarkdown?.();
                  setSessionMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-between gap-2 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Download className="w-3.5 h-3.5 text-[#8E8E8E]" />
                  <span>Tải xuống Markdown (.md)</span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSessionMenuOpen(false);
                  onNewSession?.();
                }}
                className="w-full px-3 py-1.5 text-left text-xs text-[#E8E8E8] hover:bg-[#222222] flex items-center gap-2.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-[#8E8E8E]" />
                <span>New Session</span>
              </button>

              <div className="my-1 border-t border-[#262626]" />

              <button
                type="button"
                role="menuitem"
                disabled
                title="Chưa hỗ trợ chia đôi khung chat (MOCK)"
                className="w-full px-3 py-1.5 text-left text-xs text-[#8E8E8E] opacity-75 cursor-not-allowed flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Columns2 className="w-3.5 h-3.5 text-[#767676]" />
                  <span>Split</span>
                </span>
                <span className="px-1 py-0.5 rounded bg-[#DC2626] text-[8px] font-mono font-bold text-white leading-none">
                  MOCK
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                disabled
                title="Plugins marketplace đang phát triển (MOCK)"
                className="w-full px-3 py-1.5 text-left text-xs text-[#8E8E8E] opacity-75 cursor-not-allowed flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Plug className="w-3.5 h-3.5 text-[#767676]" />
                  <span>Plugins</span>
                </span>
                <span className="px-1 py-0.5 rounded bg-[#DC2626] text-[8px] font-mono font-bold text-white leading-none">
                  MOCK
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Compact Right-Corner Telemetry Summary (Hình 6) */}
        {latestAssistantMessage && (
          <div className="hidden md:inline-flex items-center shrink-0">
            <MessageUsagePopover
              message={latestAssistantMessage}
              placement="bottom"
            />
          </div>
        )}

        {/* 1-Click Dark Obsidian <-> Light Work Command Theme Toggle (Hình 8-9) */}
        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            data-testid="topbar-theme-toggle"
            title={
              isDarkTheme
                ? "Chuyển sang Light · Work Command"
                : "Chuyển sang Dark · Obsidian"
            }
            aria-label={
              isDarkTheme
                ? "Switch to Light Work Command theme"
                : "Switch to Dark Obsidian theme"
            }
            className="h-7 w-7 rounded-md inline-flex items-center justify-center text-[#8E8E8E] hover:text-[#FF790F] hover:bg-[#1E1E1E] transition-colors shrink-0"
          >
            {isDarkTheme ? (
              <Sun className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Moon className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>
        )}

        {/* Antigravity Compact Overview Panel Toggle Icon */}
        <button
          type="button"
          onClick={onToggleInspector}
          title="Mở/Đóng bảng Inspector chi tiết (Ctrl+Alt+O)"
          aria-label="Toggle Overview Panel"
          aria-expanded={inspectorOpen}
          className={`h-7 w-7 rounded-md inline-flex items-center justify-center transition-colors shrink-0 ${
            inspectorOpen
              ? "bg-[#1E1E1E] text-[#E8E8E8]"
              : "text-[#8E8E8E] hover:text-[#E8E8E8] hover:bg-[#1E1E1E]"
          }`}
        >
          <PanelRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {/* Mobile Status Popover when dot is tapped */}
      {badgeHovered && (
        <div
          role="tooltip"
          data-testid="topbar-status-popover"
          onClick={() => setBadgeHovered(false)}
          className="lg:hidden fixed left-3.5 right-3.5 top-14 rounded-2xl border border-[#262626] bg-[#161616] p-3.5 shadow-2xl z-40"
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-medium text-[#E8E8E8] inline-flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
              {statusLabel}
            </span>
            <span className={`text-[11px] font-mono font-semibold ${statusTextClass}`}>
              {statusTransport}
            </span>
          </div>
          <div className="text-[11px] font-mono text-[#E8E8E8] bg-[#101010] border border-[#262626] rounded-lg px-2.5 py-1.5 break-all">
            {resolvedBaseUrl}
          </div>
          <p className="mt-1.5 text-[10.5px] text-[#767676]">
            Xanh: Live · Cam: Mock · Đỏ: Không có mạng (Chạm để đóng)
          </p>
        </div>
      )}
    </header>
  );
};
