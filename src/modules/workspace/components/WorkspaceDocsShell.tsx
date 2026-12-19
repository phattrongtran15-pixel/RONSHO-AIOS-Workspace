import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  ChevronDown,
  Columns2,
  FilePlus2,
  FileText,
  Heading1,
  Heading2,
  List,
  ListChecks,
  Maximize2,
  MessageSquare,
  Minimize2,
  MoreHorizontal,
  PanelRight,
  Plus,
  Quote,
  Save,
  Search,
  Sparkles,
  Table2,
  X,
} from "lucide-react";
import type { WorkspaceActionPayload, WorkspaceMessage, WorkspaceSession } from "../contracts/harness";
import {
  fetchLibrarianBundle,
  saveLibrarianNote,
  type LibrarianNote,
} from "../utils/librarianApi";
import {
  blocksToMarkdown,
  createEmptyBlock,
  markdownToBlocks,
  WorkspaceBlockEditor,
  type WorkspaceBlock,
  type WorkspaceBlockType,
} from "./WorkspaceBlockEditor";

export type WorkspaceAiDisplayMode = "floating" | "sidebar" | "fullscreen";

interface WorkspaceDocsShellProps {
  isDesktopViewport: boolean;
  sessions: WorkspaceSession[];
  activeSession: WorkspaceSession | null;
  messages: WorkspaceMessage[];
  isRunning: boolean;
  chatSurface: React.ReactNode;
  onSelectSession: (session: WorkspaceSession) => void;
  onNewSession: () => void;
  onQuickSend: (promptText: string) => void;
  onActiveNoteContextChange?: (ctx: { slug?: string | null; title: string; body_md: string } | null) => void;
  incomingWorkspaceAction?: { seq: number; action: WorkspaceActionPayload } | null;
  onWorkspaceActionConsumed?: () => void;
}

const ACTIVE_NOTE_STORAGE_KEY = "ronsho_ws_active_note_slug";
const OPEN_TABS_STORAGE_KEY = "ronsho_ws_open_tabs_v1";
const AI_DISPLAY_MODE_STORAGE_KEY = "ronsho_ws_ai_display_mode";
const AI_FLOATING_SIZE_STORAGE_KEY = "ronsho_ws_ai_floating_size_v1";
const AI_SIDEBAR_WIDTH_STORAGE_KEY = "ronsho_ws_ai_sidebar_width_v1";
const FULL_WIDTH_STORAGE_KEY = "ronsho_ws_full_width_v1";
const MAX_OPEN_TABS = 6;
const DEFAULT_FLOATING_SIZE = { width: 460, height: 600 };
const DEFAULT_SIDEBAR_WIDTH = 440;

function formatShortDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

export const WorkspaceDocsShell: React.FC<WorkspaceDocsShellProps> = ({
  isDesktopViewport,
  sessions,
  activeSession,
  messages,
  isRunning,
  chatSurface,
  onSelectSession,
  onNewSession,
  onQuickSend,
  onActiveNoteContextChange,
  incomingWorkspaceAction,
  onWorkspaceActionConsumed,
}) => {
  // Notes state (backed by live ws_librarian_notes in AIOS.db)
  const [notes, setNotes] = useState<LibrarianNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [openTabSlugs, setOpenTabSlugs] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(OPEN_TABS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((s): s is string => typeof s === "string" && s.length > 0).slice(0, MAX_OPEN_TABS);
        }
      }
    } catch {
      // ignore storage error
    }
    return [];
  });
  const [title, setTitle] = useState<string>("Ghi chú Workspace mới");
  const [blocks, setBlocks] = useState<WorkspaceBlock[]>(() => [createEmptyBlock("paragraph")]);
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [focusRequestBlockId, setFocusRequestBlockId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [noteDirty, setNoteDirty] = useState(false);

  // Menus & popovers
  const [pageMenuOpen, setPageMenuOpen] = useState(false);
  const [pageSearch, setPageSearch] = useState("");
  const [tocHoverOpen, setTocHoverOpen] = useState(false);
  const pageMenuRef = useRef<HTMLDivElement | null>(null);
  const sessionMenuRef = useRef<HTMLDivElement | null>(null);
  const displayMenuRef = useRef<HTMLDivElement | null>(null);
  const [fullWidth, setFullWidth] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(FULL_WIDTH_STORAGE_KEY);
      if (saved === "0" || saved === "false") return false;
    } catch {
      // ignore storage error
    }
    return true;
  });

  const toggleFullWidth = useCallback(() => {
    setFullWidth((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(FULL_WIDTH_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore storage error
      }
      return next;
    });
  }, []);

  // AI Companion state
  const [aiDisplayMode, setAiDisplayMode] = useState<WorkspaceAiDisplayMode>(() => {
    try {
      const saved = localStorage.getItem(AI_DISPLAY_MODE_STORAGE_KEY);
      if (saved === "floating" || saved === "sidebar" || saved === "fullscreen") {
        return saved;
      }
    } catch {
      // ignore storage error
    }
    return "floating";
  });
  const [aiPanelOpen, setAiPanelOpen] = useState<boolean>(false);
  const [attachPageContext, setAttachPageContext] = useState<boolean>(true);
  const [quickPrompt, setQuickPrompt] = useState<string>("");
  const [sessionMenuOpen, setSessionMenuOpen] = useState<boolean>(false);
  const [sessionSearch, setSessionSearch] = useState<string>("");
  const [displayMenuOpen, setDisplayMenuOpen] = useState<boolean>(false);
  const [insertToast, setInsertToast] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [floatingSize, setFloatingSize] = useState<{ width: number; height: number }>(() => {
    try {
      const raw = localStorage.getItem(AI_FLOATING_SIZE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          typeof parsed.width === "number" &&
          typeof parsed.height === "number" &&
          parsed.width >= 320 &&
          parsed.height >= 320
        ) {
          return { width: parsed.width, height: parsed.height };
        }
      }
    } catch {
      // ignore storage error
    }
    return DEFAULT_FLOATING_SIZE;
  });
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(AI_SIDEBAR_WIDTH_STORAGE_KEY);
      const val = raw ? Number(raw) : NaN;
      if (!Number.isNaN(val) && val >= 320) return val;
    } catch {
      // ignore storage error
    }
    return DEFAULT_SIDEBAR_WIDTH;
  });
  const [isResizingAi, setIsResizingAi] = useState<boolean>(false);

  const autoSaveTimerRef = useRef<number | null>(null);
  const bodyMd = useMemo(() => blocksToMarkdown(blocks), [blocks]);
  const [isCompactPhone, setIsCompactPhone] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  const startAiResize = useCallback(
    (mode: "left" | "top" | "corner" | "sidebar", e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const startW = mode === "sidebar" ? sidebarWidth : floatingSize.width;
      const startH = floatingSize.height;
      setIsResizingAi(true);
      document.body.style.userSelect = "none";

      const onMove = (ev: MouseEvent) => {
        const dx = startX - ev.clientX;
        const dy = startY - ev.clientY;
        if (mode === "sidebar") {
          const maxW = Math.min(920, Math.floor(window.innerWidth * 0.65));
          const nextW = Math.round(Math.min(Math.max(340, startW + dx), maxW));
          setSidebarWidth(nextW);
          try {
            localStorage.setItem(AI_SIDEBAR_WIDTH_STORAGE_KEY, String(nextW));
          } catch {
            // ignore
          }
          return;
        }
        const maxW = Math.max(360, window.innerWidth - 32);
        const maxH = Math.max(380, window.innerHeight - 80);
        const nextW =
          mode === "top" ? startW : Math.round(Math.min(Math.max(340, startW + dx), maxW));
        const nextH =
          mode === "left" ? startH : Math.round(Math.min(Math.max(360, startH + dy), maxH));
        setFloatingSize({ width: nextW, height: nextH });
        try {
          localStorage.setItem(
            AI_FLOATING_SIZE_STORAGE_KEY,
            JSON.stringify({ width: nextW, height: nextH })
          );
        } catch {
          // ignore
        }
      };

      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        setIsResizingAi(false);
        document.body.style.userSelect = "";
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [sidebarWidth, floatingSize]
  );

  const resetFloatingSize = useCallback(() => {
    setFloatingSize(DEFAULT_FLOATING_SIZE);
    try {
      localStorage.setItem(
        AI_FLOATING_SIZE_STORAGE_KEY,
        JSON.stringify(DEFAULT_FLOATING_SIZE)
      );
    } catch {
      // ignore
    }
  }, []);

  const resetSidebarWidth = useCallback(() => {
    setSidebarWidth(DEFAULT_SIDEBAR_WIDTH);
    try {
      localStorage.setItem(AI_SIDEBAR_WIDTH_STORAGE_KEY, String(DEFAULT_SIDEBAR_WIDTH));
    } catch {
      // ignore
    }
  }, []);

  const addOpenTab = useCallback((slug: string) => {
    if (!slug) return;
    setOpenTabSlugs((prev) => {
      const next = prev.includes(slug) ? prev : [...prev, slug].slice(-MAX_OPEN_TABS);
      try {
        localStorage.setItem(OPEN_TABS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onResize = () => setIsCompactPhone(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (pageMenuOpen && pageMenuRef.current && !pageMenuRef.current.contains(target)) {
        setPageMenuOpen(false);
      }
      if (sessionMenuOpen && sessionMenuRef.current && !sessionMenuRef.current.contains(target)) {
        setSessionMenuOpen(false);
      }
      if (displayMenuOpen && displayMenuRef.current && !displayMenuRef.current.contains(target)) {
        setDisplayMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pageMenuOpen || sessionMenuOpen || displayMenuOpen) {
          setPageMenuOpen(false);
          setSessionMenuOpen(false);
          setDisplayMenuOpen(false);
          return;
        }
        if (aiPanelOpen && (aiDisplayMode === "floating" || isCompactPhone)) {
          setAiPanelOpen(false);
        }
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [pageMenuOpen, sessionMenuOpen, displayMenuOpen, aiPanelOpen, aiDisplayMode, isCompactPhone]);

  const [undoSnapshot, setUndoSnapshot] = useState<{
    slug: string | null;
    title: string;
    blocks: WorkspaceBlock[];
  } | null>(null);

  useEffect(() => {
    if (!onActiveNoteContextChange) return;
    if (attachPageContext && (bodyMd.trim() || title.trim() || activeSlug)) {
      onActiveNoteContextChange({
        slug: activeSlug,
        title: title.trim() || "Ghi chú không tiêu đề",
        body_md: bodyMd,
      });
    } else {
      onActiveNoteContextChange(null);
    }
  }, [attachPageContext, activeSlug, title, bodyMd, onActiveNoteContextChange]);

  // Execute live AI Workspace Actions (OPEN_NOTE / UPDATE_NOTE) directly on the real editor
  useEffect(() => {
    if (!incomingWorkspaceAction) return;
    const { action } = incomingWorkspaceAction;
    const note = action.note as LibrarianNote | undefined;
    if ((action.kind === "OPEN_NOTE" || action.kind === "UPDATE_NOTE") && note && note.slug) {
      if (action.kind === "UPDATE_NOTE" && action.undoable) {
        setUndoSnapshot({ slug: activeSlug, title, blocks });
      } else {
        setUndoSnapshot(null);
      }
      const nextBlocks = markdownToBlocks(note.body_md || "");
      const safeBlocks = nextBlocks.length > 0 ? nextBlocks : [createEmptyBlock("paragraph")];
      setNotes((prev) => [note, ...prev.filter((n) => n.slug !== note.slug)]);
      setActiveSlug(note.slug);
      addOpenTab(note.slug);
      setTitle(note.title || "Ghi chú không tiêu đề");
      setBlocks(safeBlocks);
      setNoteDirty(false);
      setSaveState("saved");
      setFocusedBlockId(safeBlocks[0].id);
      setFocusRequestBlockId(safeBlocks[0].id);
      try {
        localStorage.setItem(ACTIVE_NOTE_STORAGE_KEY, note.slug);
      } catch {
        // ignore
      }
      if (action.toast) {
        setInsertToast(action.toast);
        window.setTimeout(() => setInsertToast(null), 5000);
      }
    }
    onWorkspaceActionConsumed?.();
  }, [incomingWorkspaceAction]);

  const updateDisplayMode = useCallback((mode: WorkspaceAiDisplayMode) => {
    setAiDisplayMode(mode);
    setDisplayMenuOpen(false);
    setAiPanelOpen(true);
    try {
      localStorage.setItem(AI_DISPLAY_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  }, []);

  // Load live notes from AIOS.db Librarian store
  const loadNotes = useCallback(async () => {
    setLoadingNotes(true);
    try {
      const bundle = await fetchLibrarianBundle();
      const sorted = [...(bundle.notes || [])].sort((a, b) =>
        (b.updated_at || "").localeCompare(a.updated_at || "")
      );
      setNotes(sorted);
      let preferredSlug: string | null = null;
      try {
        preferredSlug = localStorage.getItem(ACTIVE_NOTE_STORAGE_KEY);
      } catch {
        preferredSlug = null;
      }
      const initial =
        sorted.find((n) => n.slug === preferredSlug) || sorted[0] || null;
      const validSet = new Set(sorted.map((n) => n.slug));
      setOpenTabSlugs((prev) => {
        const filtered = prev.filter((s) => validSet.has(s));
        const next = initial
          ? filtered.includes(initial.slug)
            ? filtered
            : [...filtered, initial.slug].slice(-MAX_OPEN_TABS)
          : filtered;
        try {
          localStorage.setItem(OPEN_TABS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (initial) {
        setActiveSlug(initial.slug);
        setTitle(initial.title || "Ghi chú không tiêu đề");
        setBlocks(markdownToBlocks(initial.body_md || ""));
        setSaveState("saved");
        setNoteDirty(false);
      } else {
        setActiveSlug(null);
        setTitle("Ghi chú Workspace mới");
        setBlocks([createEmptyBlock("paragraph")]);
        setSaveState("idle");
        setNoteDirty(false);
      }
    } catch {
      setSaveState("idle");
    } finally {
      setLoadingNotes(false);
    }
  }, []);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  const activeNote = useMemo(
    () => notes.find((n) => n.slug === activeSlug) || null,
    [notes, activeSlug]
  );

  const persistCurrentNote = useCallback(
    async (nextTitle: string, nextBody: string, slugOverride?: string | null) => {
      const cleanTitle = nextTitle.trim() || "Ghi chú không tiêu đề";
      setSaveState("saving");
      try {
        const targetSlug = slugOverride !== undefined ? slugOverride : activeSlug;
        const existing = notes.find((n) => n.slug === targetSlug);
        const res = await saveLibrarianNote({
          slug: targetSlug || undefined,
          title: cleanTitle,
          body_md: nextBody,
          layer: existing?.layer || "wiki",
          status: existing?.status || "in_progress",
          category: existing?.category || "Workspace",
          project: existing?.project || "RON-SHO AIOS",
          priority: existing?.priority || "medium",
          tags: existing?.tags || ["workspace"],
        });
        if (res.ok && res.note) {
          setActiveSlug(res.note.slug);
          addOpenTab(res.note.slug);
          try {
            localStorage.setItem(ACTIVE_NOTE_STORAGE_KEY, res.note.slug);
          } catch {
            // ignore
          }
          setNotes((prev) => {
            const without = prev.filter((n) => n.slug !== res.note.slug);
            return [res.note, ...without];
          });
          setSaveState("saved");
          setNoteDirty(false);
        } else {
          setSaveState("error");
        }
      } catch {
        setSaveState("error");
      }
    },
    [activeSlug, notes]
  );

  // Debounced auto-save
  useEffect(() => {
    if (!noteDirty) return;
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      void persistCurrentNote(title, bodyMd);
    }, 900);
    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [title, bodyMd, noteDirty, persistCurrentNote]);

  // Ctrl/Cmd + S manual save shortcut with toast feedback
  useEffect(() => {
    let toastTimer: number | null = null;
    const onSaveKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void persistCurrentNote(title, bodyMd);
        setSaveToast("Đã lưu ghi chú (Ctrl+S)");
        if (toastTimer) window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
          setSaveToast(null);
        }, 1800);
      }
    };
    window.addEventListener("keydown", onSaveKey);
    return () => {
      window.removeEventListener("keydown", onSaveKey);
      if (toastTimer) window.clearTimeout(toastTimer);
    };
  }, [title, bodyMd, persistCurrentNote]);

  const handleSelectNote = (note: LibrarianNote) => {
    if (noteDirty && activeSlug && activeSlug !== note.slug) {
      void persistCurrentNote(title, bodyMd, activeSlug);
    }
    setActiveSlug(note.slug);
    addOpenTab(note.slug);
    setTitle(note.title || "Ghi chú không tiêu đề");
    setBlocks(markdownToBlocks(note.body_md || ""));
    setNoteDirty(false);
    setSaveState("saved");
    setPageMenuOpen(false);
    try {
      localStorage.setItem(ACTIVE_NOTE_STORAGE_KEY, note.slug);
    } catch {
      // ignore
    }
  };

  const handleCreateNewNote = async () => {
    if (noteDirty && activeSlug) {
      await persistCurrentNote(title, bodyMd, activeSlug);
    }
    const nowLabel = new Date().toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const newTitle = `Ghi chú mới (${nowLabel})`;
    const uniqueSlug = `note-${Date.now().toString(36)}`;
    const first = createEmptyBlock("paragraph");
    setPageMenuOpen(false);
    setTitle(newTitle);
    setBlocks([first]);
    setFocusedBlockId(first.id);
    setFocusRequestBlockId(first.id);
    setNoteDirty(false);
    try {
      const res = await saveLibrarianNote({
        slug: uniqueSlug,
        title: newTitle,
        body_md: "",
        layer: "wiki",
        status: "in_progress",
        category: "Workspace",
        project: "RON-SHO AIOS",
        priority: "medium",
        tags: ["workspace"],
      });
      if (res.ok && res.note) {
        setNotes((prev) => [res.note, ...prev.filter((n) => n.slug !== res.note.slug)]);
        setActiveSlug(res.note.slug);
        addOpenTab(res.note.slug);
        setSaveState("saved");
        try {
          localStorage.setItem(ACTIVE_NOTE_STORAGE_KEY, res.note.slug);
        } catch {
          // ignore
        }
        return;
      }
    } catch {
      // fallback to unsaved local buffer if network fails
    }
    setActiveSlug(null);
    setSaveState("idle");
  };

  const handleCloseTab = (slugToClose: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (openTabSlugs.length <= 1) return;
    const idx = openTabSlugs.indexOf(slugToClose);
    const nextTabs = openTabSlugs.filter((s) => s !== slugToClose);
    setOpenTabSlugs(nextTabs);
    try {
      localStorage.setItem(OPEN_TABS_STORAGE_KEY, JSON.stringify(nextTabs));
    } catch {
      // ignore
    }
    if (slugToClose === activeSlug) {
      const fallbackSlug = nextTabs[Math.max(0, idx - 1)] || nextTabs[0];
      const targetNote = notes.find((n) => n.slug === fallbackSlug);
      if (targetNote) {
        handleSelectNote(targetNote);
      }
    }
  };

  const handleInsertBlock = (type: WorkspaceBlockType) => {
    setBlocks((prev) => {
      const idx = focusedBlockId
        ? prev.findIndex((b) => b.id === focusedBlockId)
        : prev.length - 1;
      const targetIdx = idx >= 0 ? idx : prev.length - 1;
      const current = prev[targetIdx];
      if (current && current.type === "paragraph" && !current.text.trim() && type !== "table") {
        const updated: WorkspaceBlock = {
          ...current,
          type,
          checked: type === "todo" ? false : undefined,
        };
        setFocusedBlockId(updated.id);
        setFocusRequestBlockId(updated.id);
        return prev.map((b, i) => (i === targetIdx ? updated : b));
      }
      const created = createEmptyBlock(type);
      const next = [...prev];
      next.splice(targetIdx + 1, 0, created);
      setFocusedBlockId(created.id);
      if (type !== "table") setFocusRequestBlockId(created.id);
      return next;
    });
    setNoteDirty(true);
  };

  const scrollToBlock = (blockId: string) => {
    setTocHoverOpen(false);
    const el = document.querySelector(`[data-block-id="${blockId}"]`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    setFocusedBlockId(blockId);
    setFocusRequestBlockId(blockId);
  };

  const headings = useMemo(
    () =>
      blocks
        .filter((b) => (b.type === "h1" || b.type === "h2" || b.type === "h3") && b.text.trim())
        .map((b) => ({
          id: b.id,
          level: b.type === "h1" ? 1 : b.type === "h2" ? 2 : 3,
          text: b.text.trim(),
        })),
    [blocks]
  );
  const wordCount = useMemo(() => {
    const trimmed = bodyMd.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [bodyMd]);

  const filteredNotes = useMemo(() => {
    const q = pageSearch.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        (n.title || "").toLowerCase().includes(q) ||
        (n.body_md || "").toLowerCase().includes(q) ||
        (n.project || "").toLowerCase().includes(q)
    );
  }, [notes, pageSearch]);

  const filteredSessions = useMemo(() => {
    const q = sessionSearch.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => (s.title || "").toLowerCase().includes(q));
  }, [sessions, sessionSearch]);

  const lastAssistantMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant" && messages[i].content?.trim()) {
        return messages[i];
      }
    }
    return null;
  }, [messages]);

  const handleQuickBarSubmit = (customPrompt?: string) => {
    const raw = (customPrompt ?? quickPrompt).trim();
    if (!raw) {
      setAiPanelOpen(true);
      return;
    }
    setQuickPrompt("");
    setAiPanelOpen(true);
    onQuickSend(raw);
  };

  const handleInsertLastReplyToNote = () => {
    if (!lastAssistantMessage?.content) return;
    const added = markdownToBlocks(`## Gợi ý từ Trợ lý AI\n\n${lastAssistantMessage.content.trim()}`);
    const nextBlocks = [...blocks, ...added];
    setBlocks(nextBlocks);
    setNoteDirty(false);
    void persistCurrentNote(title, blocksToMarkdown(nextBlocks));
    setInsertToast("Đã chèn câu trả lời thành các khối đẹp vào Note");
    window.setTimeout(() => setInsertToast(null), 2600);
  };

  const renderAiCompanionHeader = (compact = false) => (
    <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 border-b border-[#222622] bg-[#0D100E]">
      {/* Left: Thread Switcher Dropdown */}
      <div ref={sessionMenuRef} className="relative min-w-0 flex-1">
        <button
          type="button"
          data-testid="ws-ai-thread-switcher"
          onClick={() => {
            setSessionMenuOpen((v) => !v);
            setDisplayMenuOpen(false);
          }}
          className="max-w-full inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium text-[#F3EEDF] hover:bg-[#191D1A] transition-colors"
        >
          <span className="w-5 h-5 rounded-full bg-[#FF790F]/15 border border-[#FF790F]/40 text-[#FF790F] inline-flex items-center justify-center shrink-0">
            <Sparkles className="w-3 h-3" />
          </span>
          <span className="truncate">
            {activeSession?.title || "Chat AI mới"}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-[#8B9186] shrink-0" />
        </button>

        {sessionMenuOpen && (
          <div
            data-testid="ws-ai-thread-dropdown"
            className="absolute left-0 top-full mt-1.5 w-72 max-w-[82vw] rounded-xl border border-[#2B302B] bg-[#101311] shadow-2xl z-50 overflow-hidden"
          >
            <div className="p-2 border-b border-[#222622] flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-[#8B9186] shrink-0" />
              <input
                type="text"
                value={sessionSearch}
                onChange={(e) => setSessionSearch(e.target.value)}
                placeholder="Tìm lịch sử chat..."
                className="w-full bg-transparent text-xs text-[#F3EEDF] placeholder:text-[#6E746B] outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setSessionMenuOpen(false);
                onNewSession();
              }}
              className="w-full px-3 py-2 text-left text-xs font-medium text-[#FF790F] hover:bg-[#1A1E1B] border-b border-[#1E221E] flex items-center gap-2"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tạo cuộc trò chuyện mới</span>
            </button>
            <div className="max-h-60 overflow-y-auto py-1">
              {filteredSessions.length === 0 ? (
                <div className="px-3 py-3 text-[11px] text-[#7D8378] text-center">
                  Không tìm thấy lịch sử chat
                </div>
              ) : (
                filteredSessions.slice(0, 25).map((s) => {
                  const isActive = s.session_id === activeSession?.session_id;
                  return (
                    <button
                      key={s.session_id}
                      type="button"
                      onClick={() => {
                        setSessionMenuOpen(false);
                        onSelectSession(s);
                      }}
                      className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                        isActive
                          ? "bg-[#1D221E] text-[#F3EEDF] font-medium"
                          : "text-[#C5C8BE] hover:bg-[#171B18]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <MessageSquare className="w-3 h-3 text-[#7D8378] shrink-0" />
                        <span className="truncate">{s.title || "Chat không tên"}</span>
                      </span>
                      <span className="text-[10px] text-[#6E746B] shrink-0 font-mono">
                        {formatShortDate(s.updated_at_utc)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right: New Chat + Display Mode Menu + Collapse */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          title="Chat mới"
          onClick={() => onNewSession()}
          className="p-1.5 rounded-lg text-[#9AA095] hover:text-[#F3EEDF] hover:bg-[#191D1A] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        {!isCompactPhone && (
          <div ref={displayMenuRef} className="relative">
            <button
              type="button"
              data-testid="ws-ai-display-menu-btn"
              title="Đổi vị trí khung AI"
              onClick={() => {
                setDisplayMenuOpen((v) => !v);
                setSessionMenuOpen(false);
              }}
              className="p-1.5 rounded-lg text-[#9AA095] hover:text-[#F3EEDF] hover:bg-[#191D1A] transition-colors"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>

            {displayMenuOpen && (
              <div
                data-testid="ws-ai-display-menu"
                className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-[#2B302B] bg-[#101311] shadow-2xl z-50 py-1"
              >
                <button
                  type="button"
                  onClick={() => updateDisplayMode("sidebar")}
                  className="w-full px-3 py-2 text-left text-xs text-[#E4E1D5] hover:bg-[#1A1E1B] flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <PanelRight className="w-3.5 h-3.5 text-[#87C9AB]" />
                    Sidebar (Chia đôi)
                  </span>
                  {aiDisplayMode === "sidebar" && <Check className="w-3.5 h-3.5 text-[#FF790F]" />}
                </button>
                <button
                  type="button"
                  onClick={() => updateDisplayMode("floating")}
                  className="w-full px-3 py-2 text-left text-xs text-[#E4E1D5] hover:bg-[#1A1E1B] flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <Columns2 className="w-3.5 h-3.5 text-[#FF790F]" />
                    Floating (Nổi góc)
                  </span>
                  {aiDisplayMode === "floating" && <Check className="w-3.5 h-3.5 text-[#FF790F]" />}
                </button>
                <button
                  type="button"
                  onClick={() => updateDisplayMode("fullscreen")}
                  className="w-full px-3 py-2 text-left text-xs text-[#E4E1D5] hover:bg-[#1A1E1B] flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <Maximize2 className="w-3.5 h-3.5 text-[#C5C8BE]" />
                    Full screen (Chat)
                  </span>
                  {aiDisplayMode === "fullscreen" && <Check className="w-3.5 h-3.5 text-[#FF790F]" />}
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          title={aiDisplayMode === "fullscreen" ? "Quay lại trang Note" : "Thu gọn khung AI"}
          onClick={() => {
            if (aiDisplayMode === "fullscreen") {
              updateDisplayMode("floating");
              setAiPanelOpen(false);
            } else {
              setAiPanelOpen(false);
            }
          }}
          className="px-2 py-1 rounded-lg text-[11px] text-[#9AA095] hover:text-[#F3EEDF] hover:bg-[#191D1A] inline-flex items-center gap-1 transition-colors"
        >
          {aiDisplayMode === "fullscreen" ? (
            <>
              <FileText className="w-3.5 h-3.5 text-[#FF790F]" />
              {!compact && <span>Về Note</span>}
            </>
          ) : (
            <Minimize2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );

  const renderContextActionBar = () => (
    <div className="shrink-0 px-3 py-1.5 border-b border-[#1D211E] bg-[#0B0D0C] flex items-center justify-between gap-2 flex-wrap">
      <button
        type="button"
        onClick={() => setAttachPageContext((v) => !v)}
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] border transition-colors max-w-[65%] ${
          attachPageContext
            ? "border-[#87C9AB]/40 bg-[#12261F] text-[#87C9AB]"
            : "border-[#2B302B] bg-[#141715] text-[#82877D]"
        }`}
      >
        <FileText className="w-3 h-3 shrink-0" />
        <span className="truncate">
          {attachPageContext ? `Đang gắn: ${title || "Trang hiện tại"}` : "Không gắn trang Note"}
        </span>
      </button>

      {lastAssistantMessage && (
        <button
          type="button"
          data-testid="ws-insert-reply-to-note"
          onClick={handleInsertLastReplyToNote}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border border-[#FF790F]/40 bg-[#24160B] text-[#FF790F] hover:bg-[#311D0E] transition-colors shrink-0"
        >
          <Plus className="w-3 h-3" />
          <span>Chèn vào Note</span>
        </button>
      )}
    </div>
  );

  // FULL SCREEN CHAT MODE (Desktop or explicitly chosen)
  if (aiDisplayMode === "fullscreen" && aiPanelOpen) {
    return (
      <div
        data-testid="workspace-fullscreen-chat"
        className="flex-1 min-h-0 flex flex-col bg-[#FAF9F5] dark:bg-[#080A09] text-[#141715] dark:text-[#F3EEDF] overflow-hidden"
      >
        {renderAiCompanionHeader(false)}
        {renderContextActionBar()}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {chatSurface}
        </div>
      </div>
    );
  }

  const showDesktopSidebarAi = !isCompactPhone && aiPanelOpen && aiDisplayMode === "sidebar";
  const showDesktopFloatingAi = !isCompactPhone && aiPanelOpen && aiDisplayMode === "floating";
  const showMobileAiOverlay = isCompactPhone && aiPanelOpen;

  return (
    <div
      data-testid="workspace-docs-shell"
      className="relative flex-1 min-h-0 flex overflow-hidden bg-[#FAF9F5] dark:bg-[#080A09] text-[#141715] dark:text-[#F3EEDF]"
    >
      {/* LEFT / MAIN: Living Note & Docs Surface */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        {/* Compact Workspace Docs Top Toolbar + Parallel Open Tabs */}
        <div className="shrink-0 px-3 sm:px-4 py-1.5 border-b border-[#DCD8CE] dark:border-[#1D211E] bg-[#F5F3EC]/95 dark:bg-[#0B0D0C]/95 flex items-center justify-between gap-2">
          {/* Left: Compact All-Notes Dropdown + Parallel Tabs + New Tab */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <div ref={pageMenuRef} className="relative shrink-0">
              <button
                type="button"
                data-testid="ws-page-picker-btn"
                title="Tất cả trang ghi chú"
                onClick={() => setPageMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#D5D1C7] dark:border-[#242824] bg-white dark:bg-[#121513] hover:bg-[#ECE9DF] dark:hover:bg-[#191D1A] text-xs font-medium text-[#141715] dark:text-[#F3EEDF] transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
                <ChevronDown className="w-3.5 h-3.5 text-[#6E746B] dark:text-[#8B9186] shrink-0" />
              </button>

              {pageMenuOpen && (
                <div
                  data-testid="ws-page-picker-menu"
                  className="absolute left-0 top-full mt-1.5 w-72 max-w-[85vw] rounded-xl border border-[#D5D1C7] dark:border-[#2B302B] bg-white dark:bg-[#101311] shadow-2xl z-40 overflow-hidden"
                >
                  <div className="p-2 border-b border-[#E5E2D9] dark:border-[#222622] flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-[#6E746B] dark:text-[#8B9186] shrink-0" />
                    <input
                      type="text"
                      value={pageSearch}
                      onChange={(e) => setPageSearch(e.target.value)}
                      placeholder="Tìm trang Note..."
                      className="w-full bg-transparent text-xs text-[#141715] dark:text-[#F3EEDF] placeholder:text-[#8E938A] dark:placeholder:text-[#6E746B] outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCreateNewNote()}
                    className="w-full px-3 py-2 text-left text-xs font-medium text-[#D96200] dark:text-[#FF790F] hover:bg-[#F3EFE4] dark:hover:bg-[#1A1E1B] border-b border-[#E5E2D9] dark:border-[#1E221E] flex items-center gap-2"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    <span>Tạo trang Note mới</span>
                  </button>
                  <div className="max-h-64 overflow-y-auto py-1">
                    {loadingNotes ? (
                      <div className="px-3 py-3 text-[11px] text-[#7D8378] text-center">
                        Đang tải kho Note...
                      </div>
                    ) : filteredNotes.length === 0 ? (
                      <div className="px-3 py-3 text-[11px] text-[#7D8378] text-center">
                        Chưa có trang Note nào
                      </div>
                    ) : (
                      filteredNotes.map((n) => (
                        <button
                          key={n.slug}
                          type="button"
                          onClick={() => handleSelectNote(n)}
                          className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                            n.slug === activeSlug
                              ? "bg-[#ECE9DF] dark:bg-[#1D221E] text-[#141715] dark:text-[#F3EEDF] font-medium"
                              : "text-[#353935] dark:text-[#C5C8BE] hover:bg-[#F5F2EA] dark:hover:bg-[#171B18]"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate">{n.title}</div>
                            <div className="text-[10px] text-[#6E746B] dark:text-[#787E74] truncate">
                              {n.project} · {n.word_count || 0} từ
                            </div>
                          </div>
                          <span className="text-[10px] text-[#6E746B] font-mono shrink-0">
                            {formatShortDate(n.updated_at)}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Parallel Open Note Tabs */}
            <div
              data-testid="ws-note-tabs"
              className="flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar"
            >
              {openTabSlugs.map((slug) => {
                const tabNote = notes.find((n) => n.slug === slug);
                if (!tabNote) return null;
                const isActive = slug === activeSlug;
                const tabLabel = (isActive ? title : tabNote.title) || "Ghi chú mới";
                return (
                  <div
                    key={slug}
                    data-testid={`ws-note-tab-${slug}`}
                    role="tab"
                    aria-selected={isActive}
                    tabIndex={0}
                    onClick={() => {
                      if (!isActive) handleSelectNote(tabNote);
                    }}
                    onKeyDown={(e) => {
                      // Guard: keys pressed on the nested close button must
                      // only close, not also select the tab.
                      if (e.target !== e.currentTarget) return;
                      if ((e.key === "Enter" || e.key === " ") && !isActive) {
                        e.preventDefault();
                        handleSelectNote(tabNote);
                      }
                    }}
                    className={`group/tab inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer shrink-0 transition-colors ${
                      isActive
                        ? "border-[#FF790F]/55 bg-white dark:bg-[#171C19] text-[#141715] dark:text-[#F3EEDF] font-medium shadow-xs"
                        : "border-transparent bg-[#EAE6DB]/75 dark:bg-[#111412] text-[#5B6059] dark:text-[#8E9489] hover:bg-[#E4DFD2] dark:hover:bg-[#181C19] hover:text-[#141715] dark:hover:text-[#F3EEDF]"
                    }`}
                  >
                    <span className="max-w-[120px] sm:max-w-[160px] truncate">
                      {tabLabel}
                    </span>
                    {openTabSlugs.length > 1 && (
                      <button
                        type="button"
                        data-testid={`ws-close-tab-${slug}`}
                        title="Đóng tab"
                        onClick={(e) => handleCloseTab(slug, e)}
                        className="p-0.5 rounded text-[#7D8378] hover:text-[#141715] dark:hover:text-[#F3EEDF] hover:bg-[#DCD7CA] dark:hover:bg-[#252A26] transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                data-testid="ws-new-tab-btn"
                title="Mở tab ghi chú mới"
                onClick={() => void handleCreateNewNote()}
                className="p-1.5 rounded-lg border border-[#D5D1C7] dark:border-[#242824] bg-white dark:bg-[#121513] hover:bg-[#ECE9DF] dark:hover:bg-[#191D1A] text-[#353935] dark:text-[#C5C8BE] hover:text-[#141715] dark:hover:text-[#F3EEDF] shrink-0 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right Controls: Full Width + Save (AI moved solely to bottom-right trigger) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="ws-fullwidth-toggle"
              onClick={toggleFullWidth}
              title={fullWidth ? "Thu gọn cột đọc chuẩn" : "Mở rộng toàn chiều rộng (Full Width)"}
              className={`hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] transition-colors ${
                fullWidth
                  ? "border-[#FF790F]/45 bg-[#FF790F]/10 text-[#D96200] dark:text-[#FF790F]"
                  : "border-[#D5D1C7] dark:border-[#242824] bg-white dark:bg-[#121513] text-[#4A4E48] dark:text-[#9AA095] hover:text-[#141715] dark:hover:text-[#F3EEDF]"
              }`}
            >
              {fullWidth ? (
                <Minimize2 className="w-3 h-3" />
              ) : (
                <Maximize2 className="w-3 h-3" />
              )}
              <span>{fullWidth ? "Full Width" : "Mở rộng"}</span>
            </button>

            <button
              type="button"
              onClick={() => void persistCurrentNote(title, bodyMd)}
              className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] transition-colors ${
                saveState === "saved"
                  ? "border-[#2D7A5E]/40 dark:border-[#1F3A2F] bg-[#E8F5EF] dark:bg-[#0F1E18] text-[#164E3F] dark:text-[#87C9AB]"
                  : saveState === "saving"
                  ? "border-[#FF790F]/40 dark:border-[#3B2A16] bg-[#FFF4E8] dark:bg-[#1D150B] text-[#C85A00] dark:text-[#FF9B4A]"
                  : "border-[#D5D1C7] dark:border-[#242824] bg-white dark:bg-[#121513] text-[#4A4E48] dark:text-[#9AA095] hover:text-[#141715] dark:hover:text-[#F3EEDF]"
              }`}
            >
              {saveState === "saved" ? (
                <Check className="w-3 h-3" />
              ) : (
                <Save className="w-3 h-3" />
              )}
              <span>
                {saveState === "saving"
                  ? "Đang lưu..."
                  : saveState === "saved"
                  ? "Đã lưu"
                  : "Lưu"}
              </span>
            </button>
          </div>
        </div>

        {/* Toast feedback for manual Ctrl+S save */}
        {saveToast && (
          <div
            data-testid="ws-save-toast"
            role="status"
            className="shrink-0 px-4 py-1.5 bg-[#E8F5EF] dark:bg-[#12261F] border-b border-[#2D7A5E]/30 dark:border-[#1F4938] text-[11px] text-[#164E3F] dark:text-[#87C9AB] flex items-center justify-between"
          >
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3 h-3 shrink-0" />
              <span>{saveToast}</span>
            </span>
            <button
              type="button"
              onClick={() => setSaveToast(null)}
              aria-label="Đóng thông báo lưu"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Toast feedback when inserting AI reply into note */}
        {insertToast && (
          <div className="shrink-0 px-4 py-1.5 bg-[#12261F] border-b border-[#1F4938] text-[11px] text-[#87C9AB] flex items-center justify-between">
            <span><span>{insertToast}</span>
          {undoSnapshot && (
            <button
              type="button"
              onClick={() => {
                const snap = undoSnapshot;
                setUndoSnapshot(null);
                setActiveSlug(snap.slug);
                setTitle(snap.title);
                setBlocks(snap.blocks);
                setInsertToast(null);
                void persistCurrentNote(snap.title, blocksToMarkdown(snap.blocks), snap.slug);
              }}
              className="ml-2 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white text-[11px] font-medium transition-colors"
            >
              Hoàn tác
            </button>
          )}</span>
            <button type="button" onClick={() => setInsertToast(null)}>
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Document Canvas + Optional Desktop Mini-TOC */}
        <div className="relative flex-1 min-h-0 flex overflow-hidden">
          <div className="flex-1 min-w-0 overflow-y-auto px-4 sm:px-8 pt-5 pb-40">
            <div
              data-testid="ws-doc-container"
              className={`${fullWidth ? "max-w-[1360px]" : "max-w-[980px]"} mx-auto w-full transition-[max-width] duration-200`}
            >
              {/* Metadata breadcrumb */}
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#5B6059] dark:text-[#7D8378] mb-2">
                <span>
                  Workspace · {activeNote?.project || "RON-SHO AIOS"} · {wordCount} từ
                </span>
                {activeNote?.updated_at && (
                  <span className="font-mono">
                    Cập nhật {formatShortDate(activeNote.updated_at)}
                  </span>
                )}
              </div>

              {/* Editable Document Title */}
              <input
                type="text"
                data-testid="ws-note-title-input"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setNoteDirty(true);
                }}
                placeholder="Tiêu đề trang ghi chú..."
                className="w-full bg-transparent text-2xl sm:text-3xl font-semibold tracking-tight text-[#141715] dark:text-[#F3EEDF] placeholder:text-[#8E938A] dark:placeholder:text-[#555B52] outline-none mb-3"
              />

              {/* Visual Block Insert Suggestions (only when page body is completely empty) */}
              {blocks.every((b) => b.type === "paragraph" && !b.text.trim()) && (
                <div
                  data-testid="ws-empty-suggestions"
                  className="flex flex-wrap items-center gap-1.5 pb-3 mb-4 border-b border-[#E3DFD4] dark:border-[#1A1E1B]"
                >
                  <span className="text-[11px] text-[#6E746B] dark:text-[#7D8378] mr-1">
                    Gợi ý khối:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleInsertBlock("h1")}
                    className="px-2.5 py-1 rounded-md border border-[#D5D1C7] dark:border-[#222622] bg-[#F1EFE8] dark:bg-[#101311] hover:bg-[#E7E3D7] dark:hover:bg-[#191D1A] text-[11px] text-[#353935] dark:text-[#C5C8BE] hover:text-[#141715] dark:hover:text-[#F3EEDF] inline-flex items-center gap-1 shrink-0"
                  >
                    <Heading1 className="w-3 h-3 text-[#FF790F]" /> Mục lớn
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertBlock("h2")}
                    className="px-2.5 py-1 rounded-md border border-[#D5D1C7] dark:border-[#222622] bg-[#F1EFE8] dark:bg-[#101311] hover:bg-[#E7E3D7] dark:hover:bg-[#191D1A] text-[11px] text-[#353935] dark:text-[#C5C8BE] hover:text-[#141715] dark:hover:text-[#F3EEDF] inline-flex items-center gap-1 shrink-0"
                  >
                    <Heading2 className="w-3 h-3 text-[#FF790F]" /> Mục nhỏ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertBlock("todo")}
                    className="px-2.5 py-1 rounded-md border border-[#D5D1C7] dark:border-[#222622] bg-[#F1EFE8] dark:bg-[#101311] hover:bg-[#E7E3D7] dark:hover:bg-[#191D1A] text-[11px] text-[#353935] dark:text-[#C5C8BE] hover:text-[#141715] dark:hover:text-[#F3EEDF] inline-flex items-center gap-1 shrink-0"
                  >
                    <ListChecks className="w-3 h-3 text-[#2D7A5E] dark:text-[#87C9AB]" /> Checklist
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertBlock("bullet")}
                    className="px-2.5 py-1 rounded-md border border-[#D5D1C7] dark:border-[#222622] bg-[#F1EFE8] dark:bg-[#101311] hover:bg-[#E7E3D7] dark:hover:bg-[#191D1A] text-[11px] text-[#353935] dark:text-[#C5C8BE] hover:text-[#141715] dark:hover:text-[#F3EEDF] inline-flex items-center gap-1 shrink-0"
                  >
                    <List className="w-3 h-3 text-[#6E746B] dark:text-[#9AA095]" /> Gạch đầu dòng
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertBlock("table")}
                    className="px-2.5 py-1 rounded-md border border-[#D5D1C7] dark:border-[#222622] bg-[#F1EFE8] dark:bg-[#101311] hover:bg-[#E7E3D7] dark:hover:bg-[#191D1A] text-[11px] text-[#353935] dark:text-[#C5C8BE] hover:text-[#141715] dark:hover:text-[#F3EEDF] inline-flex items-center gap-1 shrink-0"
                  >
                    <Table2 className="w-3 h-3 text-[#2D7A5E] dark:text-[#87C9AB]" /> Bảng
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertBlock("callout")}
                    className="px-2.5 py-1 rounded-md border border-[#D5D1C7] dark:border-[#222622] bg-[#F1EFE8] dark:bg-[#101311] hover:bg-[#E7E3D7] dark:hover:bg-[#191D1A] text-[11px] text-[#353935] dark:text-[#C5C8BE] hover:text-[#141715] dark:hover:text-[#F3EEDF] inline-flex items-center gap-1 shrink-0"
                  >
                    <Quote className="w-3 h-3 text-[#FF790F]" /> Callout
                  </button>
                </div>
              )}

              <WorkspaceBlockEditor
                blocks={blocks}
                focusedBlockId={focusedBlockId}
                onChangeBlocks={(next) => {
                  setBlocks(next);
                  setNoteDirty(true);
                }}
                onFocusBlock={setFocusedBlockId}
                focusRequestBlockId={focusRequestBlockId}
                onClearFocusRequest={() => setFocusRequestBlockId(null)}
              />
            </div>
          </div>

          {/* Notion-Style Right-Edge Mini-TOC (Desktop xl+) */}
          {isDesktopViewport && headings.length > 0 && (
            <div
              className="hidden xl:flex shrink-0 w-8 items-center justify-center relative pr-2"
              onMouseEnter={() => setTocHoverOpen(true)}
              onMouseLeave={() => setTocHoverOpen(false)}
            >
              <div className="flex flex-col items-end gap-2 py-4 cursor-pointer">
                {headings.slice(0, 18).map((h) => (
                  <span
                    key={`tick-${h.id}`}
                    className={`h-[2px] rounded-full transition-colors ${
                      h.level === 1
                        ? "w-4 bg-[#8B9186]"
                        : h.level === 2
                        ? "w-3 bg-[#5A6057]"
                        : "w-2 bg-[#3D423B]"
                    }`}
                  />
                ))}
              </div>

              {tocHoverOpen && (
                <div className="absolute right-6 top-12 w-64 max-h-[60vh] overflow-y-auto rounded-xl border border-[#2B302B] bg-[#101311]/98 shadow-2xl p-3 z-30">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#8B9186] mb-2">
                    Mục lục trang
                  </div>
                  <div className="flex flex-col gap-1">
                    {headings.map((h) => (
                      <button
                        key={`toc-${h.id}`}
                        type="button"
                        onClick={() => scrollToBlock(h.id)}
                        className={`text-left text-xs text-[#C5C8BE] hover:text-[#FF790F] truncate py-0.5 transition-colors ${
                          h.level === 1
                            ? "font-medium"
                            : h.level === 2
                            ? "pl-2.5 text-[#A4A99E]"
                            : "pl-5 text-[#82877D]"
                        }`}
                      >
                        {h.text}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Notion-Style Bottom-Right Corner AI Trigger (never obstructs document lines) */}
          {!aiPanelOpen && (
            <button
              type="button"
              data-testid="ws-corner-ai-trigger"
              onClick={() => setAiPanelOpen(true)}
              title="Hỏi Trợ lý AI"
              aria-label="Hỏi Trợ lý AI"
              className="group absolute bottom-5 right-5 z-20 h-11 w-11 rounded-full border border-[#D5D1C7] dark:border-[#2E342E] bg-white/95 dark:bg-[#141815]/95 text-[#FF790F] shadow-[0_8px_24px_rgba(0,0,0,0.22)] hover:border-[#FF790F] hover:scale-105 inline-flex items-center justify-center transition-all"
            >
              <Sparkles className="w-5 h-5" />
              {isRunning && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF790F] animate-pulse" />
              )}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 absolute right-13 whitespace-nowrap px-2.5 py-1 rounded-lg border border-[#D5D1C7] dark:border-[#2B302B] bg-white dark:bg-[#101311] text-[11px] font-medium text-[#141715] dark:text-[#F3EEDF] shadow-lg transition-opacity">
                Hỏi Trợ lý AI
              </span>
            </button>
          )}
        </div>
      </div>

      {/* DESKTOP SIDEBAR MODE (Split-screen docked right, resizable left edge) */}
      {showDesktopSidebarAi && (
        <aside
          data-testid="ws-ai-sidebar-panel"
          style={{ width: `min(${sidebarWidth}px, 65vw)` }}
          className={`relative shrink-0 min-h-0 flex flex-col border-l border-[#222622] bg-[#0B0D0C] overflow-hidden ${
            isResizingAi ? "select-none" : ""
          }`}
        >
          <div
            data-testid="ws-ai-sidebar-resize"
            title="Kéo trái/phải để đổi chiều rộng · Nhấp đúp để đặt lại"
            onMouseDown={(e) => startAiResize("sidebar", e)}
            onDoubleClick={resetSidebarWidth}
            className="group/resizer absolute left-0 top-0 bottom-0 w-2 -ml-1 cursor-ew-resize z-30 flex items-center justify-center"
          >
            <span className="w-[3px] h-14 rounded-full bg-transparent group-hover/resizer:bg-[#FF790F]/80 transition-colors" />
          </div>
          {renderAiCompanionHeader(false)}
          {renderContextActionBar()}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {chatSurface}
          </div>
        </aside>
      )}

      {/* DESKTOP FLOATING MODE (Notion-style corner card, resizable width & height) */}
      {showDesktopFloatingAi && (
        <section
          data-testid="ws-ai-floating-panel"
          style={{
            width: `min(${floatingSize.width}px, calc(100% - 2rem))`,
            height: `min(${floatingSize.height}px, calc(100% - 5rem))`,
          }}
          className={`absolute right-4 bottom-4 rounded-2xl border ${
            isResizingAi ? "border-[#FF790F]/70 select-none" : "border-[#2F362F]"
          } bg-[#0B0D0C]/98 backdrop-blur-md shadow-[0_20px_64px_rgba(0,0,0,0.78)] z-30 flex flex-col overflow-hidden`}
        >
          {/* Left-edge width handle */}
          <div
            data-testid="ws-ai-resize-left"
            title="Kéo ngang để đổi chiều rộng"
            onMouseDown={(e) => startAiResize("left", e)}
            onDoubleClick={resetFloatingSize}
            className="group/resize-l absolute left-0 top-4 bottom-4 w-2 cursor-ew-resize z-30 flex items-center justify-start pl-[2px]"
          >
            <span className="w-[3px] h-12 rounded-full bg-transparent group-hover/resize-l:bg-[#FF790F]/80 transition-colors" />
          </div>
          {/* Top-edge height handle */}
          <div
            data-testid="ws-ai-resize-top"
            title="Kéo lên/xuống để đổi chiều cao"
            onMouseDown={(e) => startAiResize("top", e)}
            onDoubleClick={resetFloatingSize}
            className="group/resize-t absolute top-0 left-4 right-4 h-2 cursor-ns-resize z-30 flex items-start justify-center pt-[2px]"
          >
            <span className="h-[3px] w-12 rounded-full bg-transparent group-hover/resize-t:bg-[#FF790F]/80 transition-colors" />
          </div>
          {/* Top-left corner handle (resize both width & height) */}
          <div
            data-testid="ws-ai-resize-corner"
            title="Kéo góc để đổi cả chiều rộng & chiều cao · Nhấp đúp để đặt lại"
            onMouseDown={(e) => startAiResize("corner", e)}
            onDoubleClick={resetFloatingSize}
            className="group/resize-c absolute top-0 left-0 w-4 h-4 cursor-nwse-resize z-40 flex items-start justify-start p-1.5"
          >
            <span className="w-2 h-2 rounded-tl-[3px] border-t-2 border-l-2 border-[#6E746B]/55 group-hover/resize-c:border-[#FF790F] transition-colors" />
          </div>
          {renderAiCompanionHeader(false)}
          {renderContextActionBar()}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {chatSurface}
          </div>
        </section>
      )}

      {/* MOBILE AI BOTTOM SHEET (68% height so Note stays visible above; tap top to collapse) */}
      {showMobileAiOverlay && (
        <div className="absolute inset-0 z-30 flex flex-col justify-end">
          <button
            type="button"
            aria-label="Thu gọn về trang Note"
            onClick={() => setAiPanelOpen(false)}
            className="flex-1 bg-black/35 backdrop-blur-[1px]"
          />
          <section
            data-testid="ws-ai-mobile-sheet"
            className="h-[68%] rounded-t-2xl border-t border-[#2F362F] bg-[#0B0D0C] shadow-[0_-12px_40px_rgba(0,0,0,0.7)] flex flex-col overflow-hidden"
          >
            {renderAiCompanionHeader(true)}
            {renderContextActionBar()}
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {chatSurface}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
