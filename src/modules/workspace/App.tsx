import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  X,
  FolderGit2,
  GitBranch,
  Brain,
  Compass,
  MessageSquare,
  Users,
  Minimize2,
  Check,
} from "lucide-react";
import { MobileBottomNav, type MobileTabId } from "./components/MobileBottomNav";
import { MobileBottomSheet } from "./components/MobileBottomSheet";
import { MoreHubView, type PinnableHubId } from "./components/MoreHubView";
import { AiBrainPageView } from "./components/AiBrainPageView";
import { WorkspaceDocsShell } from "./components/WorkspaceDocsShell";
import { CreateProjectModal } from "./components/CreateProjectModal";
import type { ArsenalTab } from "./components/SystemArsenalView";
import {
  MobileReviewView,
} from "./components/MobileViews";
import type {
  DispatchStrategy,
  FocusMode,
  HarnessEvent,
  HarnessMode,
  ModelDescriptor,
  ProviderQuota,
  RunRequest,
  RunTimelineData,
  SourceChip,
  PermissionMode,
  SovereignMode,
  ThinkingBudget,
  WorkspaceDescriptor,
  WorkspaceMessage,
  WorkspaceSession,
} from "./contracts/harness";
import { resolveHarnessBaseUrl } from "./contracts/harness";
import {
  createHarnessClient,
  getHarnessEnvironmentConfig,
} from "./clients/createHarnessClient";
import { TopBar } from "./components/TopBar";
import { Unified3DomainBridgeBar } from "./components/shared/Unified3DomainBridgeBar";
import { Sidebar, type PrimaryNavView } from "./components/Sidebar";
import {
  MessageList,
  type FailoverNotice,
  type MessageActionKind,
} from "./components/MessageList";
import { CommandComposer } from "./components/CommandComposer";
import { ApprovalGateBanner } from "./components/ApprovalGateBanner";
import {
  NO_PROJECT_ID,
  WorkspaceContextBar,
  type ExecutionHostMode,
} from "./components/WorkspaceContextBar";
import {
  MODIFIED_FILES_BY_WORKSPACE,
  RightInspector,
  type BackgroundTaskItem,
  type HarnessActivityEntry,
  type InspectorToolTab,
  type SessionUploadItem,
} from "./components/RightInspector";
import {
  estimateSessionTelemetry,
  summarizeDiffTotals,
  type ModifiedFileEntry,
} from "./utils/workspaceTelemetry";
import type { AgentRosterItem } from "./components/AgentRosterModal";
import {
  DEFAULT_WORKSPACE_PREFERENCES,
  type SettingsSectionId,
  type WorkspacePreferences,
} from "./components/settings/types";
import {
  applyArchStyleToDom,
  fetchRemoteUiPrefs,
  mergeWorkspacePreferences,
  pushRemoteUiPrefs,
  sanitizePinnedHubs,
} from "./utils/uiPrefsSync";
import {
  INITIAL_MCP_PLUGINS,
  INITIAL_RECIPES,
  type AutomationRecipe,
  type McpPluginEntry,
} from "./components/CockpitViews";
import {
  buildCommandPaletteItems,
  INITIAL_ISSUES,
  INITIAL_SPACES,
  INITIAL_WATCHLIST_ALERTS,
  type CommandPaletteItem,
  type IssueStatus,
  type KnowledgeSpace,
  type WatchlistAlert,
  type WorkspaceIssue,
} from "./utils/workspaceShellData";

const LiveVoiceModal = lazy(() =>
  import("./components/LiveVoiceModal").then((m) => ({ default: m.LiveVoiceModal }))
);
const SystemArsenalView = lazy(() =>
  import("./components/SystemArsenalView").then((m) => ({ default: m.SystemArsenalView }))
);
const DiscordActiveNowPanel = lazy(() =>
  import("./components/DiscordActiveNowPanel").then((m) => ({ default: m.DiscordActiveNowPanel }))
);
const SettingsModal = lazy(() =>
  import("./components/SettingsModal").then((m) => ({ default: m.SettingsModal }))
);
const OnboardingWizardModal = lazy(() =>
  import("./components/OnboardingWizardModal").then((m) => ({ default: m.OnboardingWizardModal }))
);
const AgentRosterModal = lazy(() =>
  import("./components/AgentRosterModal").then((m) => ({ default: m.AgentRosterModal }))
);
const ServiceModelsModal = lazy(() =>
  import("./components/ServiceModelsModal").then((m) => ({ default: m.ServiceModelsModal }))
);
const PlanIssuesView = lazy(() =>
  import("./components/PlanIssuesView").then((m) => ({ default: m.PlanIssuesView }))
);
const PipelineChatView = lazy(() =>
  import("./components/PipelineChatView").then((m) => ({ default: m.PipelineChatView }))
);
const SpacesView = lazy(() =>
  import("./components/SpacesView").then((m) => ({ default: m.SpacesView }))
);
const CommandPaletteModal = lazy(() =>
  import("./components/CommandPaletteModal").then((m) => ({ default: m.CommandPaletteModal }))
);
const AutomationsView = lazy(() =>
  import("./components/CockpitViews").then((m) => ({ default: m.AutomationsView }))
);
const CockpitOverview = lazy(() =>
  import("./components/CockpitViews").then((m) => ({ default: m.CockpitOverview }))
);
const PluginsView = lazy(() =>
  import("./components/CockpitViews").then((m) => ({ default: m.PluginsView }))
);

interface ActiveRunState {
  clientRunId: string;
  serverRunId: string | null;
  sessionId: string | null;
  assistantMessageId: string;
  controller: AbortController;
  cancelled: boolean;
}

function formatClockTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

export default function App() {
  const initialEnv = useMemo(() => getHarnessEnvironmentConfig(), []);

  // Runtime harness mode & base URL (adjustable via Settings modal)
  const [harnessMode, setHarnessMode] = useState<HarnessMode>(initialEnv.mode);
  const [rawBaseUrl, setRawBaseUrl] = useState<string>(initialEnv.rawBaseUrl);
  const resolvedBaseUrl = useMemo(
    () => resolveHarnessBaseUrl(rawBaseUrl),
    [rawBaseUrl]
  );

  const client = useMemo(
    () => createHarnessClient({ mode: harnessMode, rawBaseUrl }),
    [harnessMode, rawBaseUrl]
  );

  // 3-Column Sovereign Cockpit Layout State (Antigravity left sidebar open on desktop by default)
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem("ronsho.ws.desktopSidebarOpen");
      if (saved === "0") return false;
      if (saved === "1") return true;
    } catch {
      // ignore
    }
    return true;
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [desktopInspectorOpen, setDesktopInspectorOpen] = useState<boolean>(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState<boolean>(false);
  const [activeNowOpen, setActiveNowOpen] = useState<boolean>(false);
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem("ronsho.ws.sidebarWidth"));
      return Number.isFinite(saved) && saved >= 180 && saved <= 480 ? saved : 252;
    } catch {
      return 252;
    }
  });
  const [inspectorWidth, setInspectorWidth] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem("ronsho.ws.inspectorWidth"));
      return Number.isFinite(saved) && saved >= 240 && saved <= 640 ? saved : 340;
    } catch {
      return 340;
    }
  });
  const startResizeSidebar = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture fallback
      }
      const startX = e.clientX;
      const startW = sidebarWidth;
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      const computeNext = (clientX: number) => {
        const rightUsed = desktopInspectorOpen ? inspectorWidth : 0;
        const maxAllowed = Math.min(480, Math.max(180, window.innerWidth - rightUsed - 280));
        return Math.round(Math.min(maxAllowed, Math.max(180, startW + (clientX - startX))));
      };
      const onMove = (ev: PointerEvent) => {
        setSidebarWidth(computeNext(ev.clientX));
      };
      const onUp = (ev: PointerEvent) => {
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        const finalW = computeNext(ev.clientX);
        setSidebarWidth(finalW);
        try {
          window.localStorage.setItem("ronsho.ws.sidebarWidth", String(finalW));
        } catch {
          // ignore storage quota errors
        }
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [sidebarWidth, desktopInspectorOpen, inspectorWidth]
  );
  const startResizeInspector = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore pointer capture fallback
      }
      const startX = e.clientX;
      const startW = inspectorWidth;
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      const computeNext = (clientX: number) => {
        const leftUsed = desktopSidebarOpen ? sidebarWidth : 0;
        const maxAllowed = Math.min(640, Math.max(240, window.innerWidth - leftUsed - 280));
        return Math.round(Math.min(maxAllowed, Math.max(240, startW - (clientX - startX))));
      };
      const onMove = (ev: PointerEvent) => {
        setInspectorWidth(computeNext(ev.clientX));
      };
      const onUp = (ev: PointerEvent) => {
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        const finalW = computeNext(ev.clientX);
        setInspectorWidth(finalW);
        try {
          window.localStorage.setItem("ronsho.ws.inspectorWidth", String(finalW));
        } catch {
          // ignore storage quota errors
        }
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [inspectorWidth, desktopSidebarOpen, sidebarWidth]
  );
  const [inspectorTab, setInspectorTab] = useState<InspectorToolTab>("overview");
  const [activeNav, setActiveNav] = useState<PrimaryNavView>(() => {
    if (typeof window !== "undefined") {
      const p = window.location.pathname.toLowerCase();
      if (p === "/arsenal" || p.startsWith("/arsenal/")) return "arsenal";
    }
    return "chat";
  });
  const [mobileTab, setMobileTab] = useState<MobileTabId>("home");
  const [mobileSubView, setMobileSubView] = useState<PrimaryNavView | null>(() => {
    if (typeof window !== "undefined") {
      const p = window.location.pathname.toLowerCase();
      if (p === "/arsenal" || p.startsWith("/arsenal/")) return "arsenal";
    }
    return null;
  });
  const [arsenalInitialTab, setArsenalInitialTab] = useState<ArsenalTab | undefined>(undefined);
  const [pinnedHubs, setPinnedHubs] = useState<PinnableHubId[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem("ronsho.ws.pinnedHubs");
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      const allowed = new Set<PinnableHubId>([
        "pipeline-chat",
        "spaces",
        "plan",
        "automations",
        "cockpit",
        "plugins",
      ]);
      return parsed
        .filter((x): x is PinnableHubId => typeof x === "string" && allowed.has(x as PinnableHubId))
        .slice(0, 2);
    } catch {
      return [];
    }
  });
  const handleTogglePinHub = useCallback((hubId: PinnableHubId) => {
    setPinnedHubs((prev) => {
      const next = prev.includes(hubId)
        ? prev.filter((id) => id !== hubId)
        : [...prev, hubId].slice(-2);
      try {
        window.localStorage.setItem("ronsho.ws.pinnedHubs", JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isArsenalActive =
      activeNav === "arsenal" || mobileSubView === "arsenal" || mobileTab === "arsenal";
    const targetPath = isArsenalActive ? "/arsenal" : "/";
    if (window.location.pathname !== targetPath && (isArsenalActive || window.location.pathname === "/arsenal")) {
      window.history.replaceState(null, "", targetPath);
    }
  }, [activeNav, mobileSubView, mobileTab]);
  const [mobileContextSheetOpen, setMobileContextSheetOpen] =
    useState<boolean>(false);
  const [chatMode, setChatMode] = useState<"session" | "room">("session");
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [settingsInitialSection, setSettingsInitialSection] = useState<
    SettingsSectionId | undefined
  >(undefined);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [highlightedSourceTitle, setHighlightedSourceTitle] = useState<
    string | null
  >(null);
  const [compactedFactor, setCompactedFactor] = useState<number>(1);
  const [compactedRecently, setCompactedRecently] = useState<boolean>(false);

  // Bootstrap state
  const [workspaces, setWorkspaces] = useState<WorkspaceDescriptor[]>([]);
  const [models, setModels] = useState<ModelDescriptor[]>([]);
  const [quotaStatus, setQuotaStatus] = useState<ProviderQuota[]>([]);
  const [activeEpoch, setActiveEpoch] = useState<string>("EPOCH-2026.12-W1A");

  // Sessions & search state
  const [sessions, setSessions] = useState<WorkspaceSession[]>([]);
  const activeNoteContextRef = useRef<{ slug?: string | null; title: string; body_md: string } | null>(null);
  const [incomingWorkspaceAction, setIncomingWorkspaceAction] = useState<{
    seq: number;
    action: import("./contracts/harness").WorkspaceActionPayload;
  } | null>(null);
  const [sessionsLoading, setSessionsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Active execution context
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activePipelineId, setActivePipelineId] = useState<string | null>(null);
  const [activePipelineSessionId, setActivePipelineSessionId] = useState<string | null>(null);
  const [activePipelineName, setActivePipelineName] = useState<string>("");
  const [activePipelineSessionTitle, setActivePipelineSessionTitle] = useState<string>("");
  const [executionHost, setExecutionHost] = useState<ExecutionHostMode>("local");
  const [activeWorkspaceId, setActiveWorkspaceId] =
    useState<string>("ws-ronsho-aios");
  const [activeBranch, setActiveBranch] = useState<string>("master");
  const [mode, setMode] = useState<SovereignMode>("ask");
  const [permissionMode, setPermissionMode] = useState<PermissionMode>("turbo");
  const [modelId, setModelId] = useState<string>("auto");
  const [thinkingBudget, setThinkingBudget] = useState<ThinkingBudget>("medium");
  const [focusMode, setFocusMode] = useState<FocusMode>("internal");
  const [executionMode, setExecutionMode] = useState<"single" | "council" | "gp07_arena">("single");
  const [parallelCount, setParallelCount] = useState<number>(3);
  const [industryPackId, setIndustryPackId] = useState<string>("auto");

  // Messages, action pills, streaming, uploads & inspector live state
  const [messages, setMessages] = useState<WorkspaceMessage[]>([]);
  const [prompt, setPrompt] = useState<string>("");
  const [aiTeam, setAiTeam] = useState<AgentRosterItem[]>([]);
  const [availableStarterCount, setAvailableStarterCount] = useState<number>(4);
  const [autonomyMode, setAutonomyMode] = useState<"manual" | "auto">("manual");
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(false);
  const [rosterOpen, setRosterOpen] = useState<boolean>(false);
  const [serviceModelsOpen, setServiceModelsOpen] = useState<boolean>(false);
  const [liveVoiceOpen, setLiveVoiceOpen] = useState<boolean>(false);
  const [createProjectModalOpen, setCreateProjectModalOpen] = useState<boolean>(false);
  const [pendingDeleteSessions, setPendingDeleteSessions] = useState<WorkspaceSession[] | null>(null);
  const [deletingSessions, setDeletingSessions] = useState<boolean>(false);

  const refreshRoster = useCallback(() => {
    fetch("/api/v1/workspace/agents")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setAiTeam(Array.isArray(data.agents) ? data.agents : []);
        setAvailableStarterCount(
          Array.isArray(data.available_starters) ? data.available_starters.length : 0
        );
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshRoster();
    fetch("/api/v1/workspace/onboarding")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setAutonomyMode(data.autonomy_mode === "auto" ? "auto" : "manual");
      })
      .catch(() => {});
  }, [refreshRoster]);

  const handleAddStarter4 = useCallback(async () => {
    const res = await fetch("/api/v1/workspace/agents/add-starter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (res.ok) refreshRoster();
  }, [refreshRoster]);

  const handleToggleAutonomy = useCallback(async () => {
    const next: "manual" | "auto" = autonomyMode === "auto" ? "manual" : "auto";
    setAutonomyMode(next);
    await fetch("/api/v1/workspace/onboarding", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autonomy_mode: next }),
    }).catch(() => {});
  }, [autonomyMode]);

  const handleMentionAgent = useCallback((slug: string) => {
    setActiveNav("chat");
    setPrompt((prev) => {
      const token = `@${slug}`;
      if (prev.includes(token)) return prev;
      return prev.trim() ? `${prev.trim()} ${token} ` : `${token} `;
    });
  }, []);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeClientRunId, setActiveClientRunId] = useState<string | null>(null);
  const [activeServerRunId, setActiveServerRunId] = useState<string | null>(null);
  const [failoverByRunId, setFailoverByRunId] = useState<
    Record<string, FailoverNotice>
  >({});
  const [timelineByMessageId, setTimelineByMessageId] = useState<
    Record<string, RunTimelineData>
  >({});
  const [dispatchStrategy, setDispatchStrategy] =
    useState<DispatchStrategy>("queue");
  const [queuedPrompts, setQueuedPrompts] = useState<string[]>([]);
  const queuedPromptsRef = useRef<string[]>([]);
  useEffect(() => {
    queuedPromptsRef.current = queuedPrompts;
  }, [queuedPrompts]);
  const [decisionByMessageId, setDecisionByMessageId] = useState<
    Record<string, "ACCEPTED" | "REJECTED">
  >({});
  const [gateCommentByMessageId, setGateCommentByMessageId] = useState<
    Record<string, string>
  >({});
  const [bookmarkedMessageIds, setBookmarkedMessageIds] = useState<
    Record<string, boolean>
  >({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [activityLog, setActivityLog] = useState<HarnessActivityEntry[]>([]);
  const [backgroundTasks, setBackgroundTasks] = useState<BackgroundTaskItem[]>([
    {
      id: "task-seed-1",
      workId: "WRK-2026-0418",
      title: "SSE Keep-Alive & Pre-Start Cancel Contract",
      status: "DONE",
      provider: "Gemini Free Pool",
      progressPct: 100,
    },
    {
      id: "task-seed-2",
      workId: "WRK-2026-0420",
      title: "Caddy X-Accel-Buffering & Mobile Tailscale",
      status: "DONE",
      provider: "OpenRouter Free",
      progressPct: 100,
    },
  ]);
  const [uploads, setUploads] = useState<SessionUploadItem[]>([]);
  const uploadImageDataRef = useRef<
    Map<string, { name: string; mime_type: string; data_base64: string }>
  >(new Map());
  const [skillsUsed, setSkillsUsed] = useState<string[]>([
    "Ask",
    "Auto Quota Saver",
    "MCP: git-workspace",
  ]);
  const [recipes, setRecipes] = useState<AutomationRecipe[]>(INITIAL_RECIPES);
  const [plugins, setPlugins] = useState<McpPluginEntry[]>(INITIAL_MCP_PLUGINS);
  const [issues, setIssues] = useState<WorkspaceIssue[]>(INITIAL_ISSUES);
  const [spaces, setSpaces] = useState<KnowledgeSpace[]>(INITIAL_SPACES);
  const [watchlistAlerts, setWatchlistAlerts] = useState<WatchlistAlert[]>(
    INITIAL_WATCHLIST_ALERTS
  );
  const [preferences, setPreferences] = useState<WorkspacePreferences>(() => {
    if (typeof window === "undefined") return DEFAULT_WORKSPACE_PREFERENCES;
    try {
      const migratedLight = window.localStorage.getItem("ronsho_ws_antigravity_light_v1");
      const saved = window.localStorage.getItem("ronsho_workspace_prefs_v2");
      if (!saved) {
        if (!migratedLight) {
          window.localStorage.setItem("ronsho_ws_antigravity_light_v1", "1");
        }
        return DEFAULT_WORKSPACE_PREFERENCES;
      }
      const parsed = JSON.parse(saved) as Partial<WorkspacePreferences>;
      const merged: WorkspacePreferences = {
        ...DEFAULT_WORKSPACE_PREFERENCES,
        ...parsed,
        customDarkColors: {
          ...DEFAULT_WORKSPACE_PREFERENCES.customDarkColors,
          ...(parsed.customDarkColors ?? {}),
        },
        customLightColors: {
          ...DEFAULT_WORKSPACE_PREFERENCES.customLightColors,
          ...(parsed.customLightColors ?? {}),
        },
        fiveLayers: {
          ...DEFAULT_WORKSPACE_PREFERENCES.fiveLayers,
          ...(parsed.fiveLayers ?? {}),
        },
      };
      if (!migratedLight) {
        window.localStorage.setItem("ronsho_ws_antigravity_light_v1", "1");
        return { ...merged, themeMode: "light", theme: "swiss-print" };
      }
      return merged;
    } catch {
      return DEFAULT_WORKSPACE_PREFERENCES;
    }
  });
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(min-width: 1024px)").matches
      : true
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (ev: MediaQueryListEvent) => setIsDesktopViewport(ev.matches);
    setIsDesktopViewport(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const activeRunRef = useRef<ActiveRunState | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const remoteHydratedRef = useRef(false);
  const lastRemoteUpdatedAtRef = useRef("");
  const skipNextPushRef = useRef(false);
  const archStyleRef = useRef(
    typeof document !== "undefined"
      ? document.documentElement.getAttribute("data-arch-style") || ""
      : ""
  );

  const applyAppearanceToDocument = useCallback(
    (prefs: WorkspacePreferences) => {
      if (typeof document === "undefined") return;
      const root = document.documentElement;
      const systemDark =
        typeof window !== "undefined"
          ? window.matchMedia("(prefers-color-scheme: dark)").matches
          : true;
      const isDark =
        prefs.themeMode === "dark" ||
        (prefs.themeMode === "system" && systemDark);
      const effectiveTheme = isDark ? "obsidian" : "swiss-print";

      root.classList.toggle("dark", isDark);
      root.dataset.theme = effectiveTheme;
      root.dataset.density = prefs.compactDensity ? "compact" : "comfortable";
      root.dataset.contrast = prefs.contrast ?? "default";

      const fontMap: Record<WorkspacePreferences["fontFamily"], string> = {
        system: '"DM Sans", ui-sans-serif, system-ui, -apple-system, sans-serif',
        inter: '"Inter", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
        "google-sans": '"Google Sans", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
      };
      root.style.setProperty(
        "--rs-font-sans",
        fontMap[prefs.fontFamily ?? "system"] ?? fontMap.system
      );
      root.style.setProperty("--rs-font-size", `${prefs.fontSizePx ?? 14}px`);

      const palette = isDark ? prefs.customDarkColors : prefs.customLightColors;
      const defaultCanvas = isDark ? "#080A09" : "#F4F2EC";
      const defaultFg = isDark ? "#F3EEDF" : "#111312";
      const defaultAccent = "#FF790F";

      if (palette) {
        const isCustomPalette =
          palette.background.toLowerCase() !== defaultCanvas.toLowerCase() ||
          palette.foreground.toLowerCase() !== defaultFg.toLowerCase();
        const isCustomAccent =
          palette.accent.toLowerCase() !== defaultAccent.toLowerCase();

        root.dataset.customPalette = isCustomPalette ? "true" : "false";
        root.dataset.customAccent = isCustomAccent ? "true" : "false";
        root.style.setProperty("--rs-canvas", palette.background);
        root.style.setProperty(
          "--rs-surface",
          isDark
            ? isCustomPalette
              ? palette.background
              : "#101211"
            : isCustomPalette
            ? "#FFFFFF"
            : "#FFFFFF"
        );
        root.style.setProperty("--rs-text", palette.foreground);
        root.style.setProperty("--rs-accent", palette.accent);
      }
    },
    []
  );

  useEffect(() => {
    applyAppearanceToDocument(preferences);
    if (archStyleRef.current) {
      applyArchStyleToDom(archStyleRef.current);
    }
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          "ronsho_workspace_prefs_v2",
          JSON.stringify(preferences)
        );
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [preferences, applyAppearanceToDocument]);

  useEffect(() => {
    let active = true;
    const syncFromRemote = async (isInitial: boolean) => {
      const remote = await fetchRemoteUiPrefs();
      if (!active || !remote) return;
      if (remote.persisted) {
        remoteHydratedRef.current = true;
        if (remote.updated_at && remote.updated_at !== lastRemoteUpdatedAtRef.current) {
          lastRemoteUpdatedAtRef.current = remote.updated_at;
          skipNextPushRef.current = true;
          const hasRemotePrefs =
            remote.preferences && Object.keys(remote.preferences).length > 0;
          if (hasRemotePrefs) {
            setPreferences((prev) => {
              const merged = mergeWorkspacePreferences(prev, remote.preferences);
              try {
                window.localStorage.setItem(
                  "ronsho_workspace_prefs_v2",
                  JSON.stringify(merged)
                );
              } catch {
                // ignore storage quota errors
              }
              return merged;
            });
          }
          const nextHubs = sanitizePinnedHubs(remote.pinned_hubs);
          setPinnedHubs(nextHubs);
          try {
            window.localStorage.setItem("ronsho.ws.pinnedHubs", JSON.stringify(nextHubs));
          } catch {
            // ignore storage quota errors
          }
          if (remote.arch_style) {
            archStyleRef.current = remote.arch_style;
            applyArchStyleToDom(remote.arch_style);
          }
        }
        return;
      }
      if (isInitial) {
        remoteHydratedRef.current = true;
        const seeded = await pushRemoteUiPrefs({
          preferences,
          pinned_hubs: pinnedHubs,
          arch_style:
            document.documentElement.getAttribute("data-arch-style") || "",
        });
        if (seeded?.updated_at) {
          lastRemoteUpdatedAtRef.current = seeded.updated_at;
        }
      }
    };

    void syncFromRemote(true);
    const onFocus = () => void syncFromRemote(false);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void syncFromRemote(false);
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!remoteHydratedRef.current) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const resetLightArch =
        preferences.themeMode === "dark" &&
        (archStyleRef.current === "cozy" || archStyleRef.current === "airy");
      if (resetLightArch) {
        archStyleRef.current = "linear";
      }
      void pushRemoteUiPrefs({
        preferences,
        pinned_hubs: pinnedHubs,
        ...(resetLightArch ? { arch_style: "linear" } : {}),
      }).then((res) => {
        if (res?.updated_at) {
          lastRemoteUpdatedAtRef.current = res.updated_at;
        }
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [preferences, pinnedHubs]);

  const logActivity = useCallback(
    (method: string, endpoint: string, detail: string) => {
      setActivityLog((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: formatClockTime(),
          method,
          endpoint,
          detail,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const trackSkill = useCallback((skill: string) => {
    setSkillsUsed((prev) => (prev.includes(skill) ? prev : [skill, ...prev].slice(0, 10)));
  }, []);

  // Bootstrap load whenever HarnessClient instance changes (e.g., MOCK/LIVE switch)
  useEffect(() => {
    let cancelled = false;

    const loadBootstrap = async () => {
      setErrorBanner(null);
      try {
        const data = await client.getBootstrap();
        if (cancelled) return;
        setWorkspaces(data.workspaces);
        setModels(data.models);
        setQuotaStatus(data.quota_status);
        setActiveEpoch(data.active_epoch);
        if (data.workspaces.length > 0) {
          setActiveWorkspaceId(data.workspaces[0].workspace_id);
          setActiveBranch(data.workspaces[0].default_branch);
        }
        logActivity(
          "GET",
          "/bootstrap",
          `${data.workspaces.length} projects · ${data.models.length} models · ${data.active_epoch}`
        );
      } catch (err) {
        if (!cancelled) {
          setErrorBanner(
            err instanceof Error
              ? err.message
              : "Unable to connect to workspace harness."
          );
        }
      }
    };

    void loadBootstrap();
    return () => {
      cancelled = true;
    };
  }, [client, logActivity]);

  // Fetch sessions whenever search query or client changes
  const refreshSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const list = await client.listSessions({
        q: searchQuery || undefined,
      });
      setSessions(list);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to load sessions."
      );
    } finally {
      setSessionsLoading(false);
    }
  }, [client, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(
      () => {
        void refreshSessions();
      },
      searchQuery ? 120 : 0
    );
    return () => clearTimeout(timer);
  }, [refreshSessions, searchQuery]);

  // New Session handler (also bound to Cmd/Ctrl+K)
  // workspaceIdOverride: create in a specific workspace even though the
  // activeWorkspaceId state update from handleChangeWorkspace has not
  // re-rendered yet (stale closure would otherwise use the old workspace).
  const handleNewSession = useCallback(async (workspaceIdOverride?: string) => {
    setErrorBanner(null);
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("home");
    activeNoteContextRef.current = null;
    const targetWorkspaceId = workspaceIdOverride ?? activeWorkspaceId;
    const targetBranch = workspaceIdOverride
      ? workspaces.find((w) => w.workspace_id === workspaceIdOverride)?.default_branch ?? activeBranch
      : activeBranch;
    if (workspaceIdOverride) {
      setActiveWorkspaceId(targetWorkspaceId);
      setActiveBranch(targetBranch);
    }
    try {
      const created = await client.createSession({
        title: "New Session",
        workspace_id: targetWorkspaceId,
        branch: targetBranch,
        mode,
        model_id: modelId,
      });
      setActiveSessionId(created.session_id);
      setMessages([]);
      setPrompt("");
      logActivity("POST", "/sessions", `${created.work_id} created`);
      await refreshSessions();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to create session."
      );
    }
  }, [
    client,
    activeWorkspaceId,
    activeBranch,
    workspaces,
    mode,
    modelId,
    logActivity,
    refreshSessions,
  ]);

  // Global Ctrl+K / Cmd+K opens Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeSession = useMemo(
    () => sessions.find((s) => s.session_id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  );

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.workspace_id === activeWorkspaceId),
    [workspaces, activeWorkspaceId]
  );

  const activeModel = useMemo(
    () => models.find((m) => m.model_id === modelId),
    [models, modelId]
  );

  const [liveModifiedFiles, setLiveModifiedFiles] = useState<
    ModifiedFileEntry[] | null
  >(null);

  const refreshLiveGitDiff = useCallback(async () => {
    if (harnessMode !== "live") return;
    try {
      const resp = await fetch("/api/v1/workspace/tools/diff");
      if (!resp.ok) return;
      const data = await resp.json();
      if (typeof data.branch === "string" && data.branch.trim()) {
        setActiveBranch(data.branch.trim());
      }
      if (Array.isArray(data.files)) {
        setLiveModifiedFiles(data.files as ModifiedFileEntry[]);
      }
    } catch {
      // ignore offline
    }
  }, [harnessMode]);

  useEffect(() => {
    void refreshLiveGitDiff();
  }, [refreshLiveGitDiff]);

  const activeModifiedFiles = useMemo(
    () =>
      harnessMode === "live"
        ? liveModifiedFiles ?? []
        : MODIFIED_FILES_BY_WORKSPACE[activeWorkspaceId] ??
          MODIFIED_FILES_BY_WORKSPACE["ws-ronsho-aios"],
    [harnessMode, liveModifiedFiles, activeWorkspaceId]
  );

  const diffTotals = useMemo(
    () => summarizeDiffTotals(activeModifiedFiles),
    [activeModifiedFiles]
  );

  const sessionTelemetry = useMemo(() => {
    const base = estimateSessionTelemetry(messages, activeModel);
    if (compactedFactor >= 1) return base;
    const reducedTokens = Math.max(
      400,
      Math.round(base.estimatedTokens * compactedFactor)
    );
    const reducedPct = Math.max(
      3,
      Math.min(99, Math.round(base.contextPct * compactedFactor))
    );
    return {
      ...base,
      estimatedTokens: reducedTokens,
      contextPct: reducedPct,
    };
  }, [messages, activeModel, compactedFactor]);

  const sessionSources = useMemo<SourceChip[]>(() => {
    const seen = new Set<string>();
    const collected: SourceChip[] = [];
    for (const msg of messages) {
      for (const src of msg.sources ?? []) {
        if (!seen.has(src.title)) {
          seen.add(src.title);
          collected.push(src);
        }
      }
    }
    return collected;
  }, [messages]);

  const commandPaletteItems = useMemo(
    () =>
      buildCommandPaletteItems({
        sessions,
        issues,
        spaces,
        recipes,
      }),
    [sessions, issues, spaces, recipes]
  );

  const pendingAlertsCount = useMemo(
    () => watchlistAlerts.filter((a) => a.status === "PENDING").length,
    [watchlistAlerts]
  );

  const openInspectorToTab = useCallback((tab: InspectorToolTab) => {
    setInspectorTab(tab);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileInspectorOpen(true);
    } else {
      setDesktopInspectorOpen(true);
    }
  }, []);

  const handleOpenChanges = useCallback(() => {
    openInspectorToTab("changes");
  }, [openInspectorToTab]);

  const handleSelectSourceChip = useCallback(
    (source: SourceChip) => {
      setHighlightedSourceTitle(source.title);
      openInspectorToTab("sources");
      logActivity("UI", "sources", `Focused citation ${source.title}`);
    },
    [openInspectorToTab, logActivity]
  );

  const handleCompactContext = useCallback(() => {
    setCompactedFactor((prev) => Math.max(0.35, Number((prev * 0.58).toFixed(2))));
    setCompactedRecently(true);
    trackSkill("/compact");
    logActivity("POST", "/compact", "Context window summarized & trimmed");
    window.setTimeout(() => setCompactedRecently(false), 2200);
  }, [logActivity, trackSkill]);

  const handleToggleMessageBookmark = useCallback((messageId: string) => {
    setBookmarkedMessageIds((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }));
  }, []);

  const handleSelectSession = async (session: WorkspaceSession) => {
    setErrorBanner(null);
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("home");
    activeNoteContextRef.current = null;
    setActiveSessionId(session.session_id);
    setActiveWorkspaceId(session.workspace_id);
    setActiveBranch(session.branch);
    setMode(session.mode === "plan" ? "plan" : "ask");
    setModelId(session.model_id);

    try {
      const history = await client.listMessages(session.session_id);
      setMessages(history);
      logActivity(
        "GET",
        `/sessions/${session.session_id}/messages`,
        `${history.length} messages`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to load session messages."
      );
    }
  };

  const handleRenameSession = async (sessionId: string, title: string) => {
    try {
      const updated = await client.patchSession(sessionId, { title });
      setSessions((prev) =>
        prev.map((s) => (s.session_id === sessionId ? updated : s))
      );
      logActivity("PATCH", `/sessions/${sessionId}`, `title="${updated.title}"`);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to rename session."
      );
    }
  };

  const handleDuplicateSession = async (sessionId: string) => {
    try {
      let cloned: WorkspaceSession;
      if (client.duplicateSession) {
        cloned = await client.duplicateSession(sessionId);
      } else {
        const src = sessions.find((s) => s.session_id === sessionId);
        cloned = await client.createSession({
          workspace_id: src?.workspace_id ?? activeWorkspaceId,
          branch: src?.branch ?? activeBranch,
          mode: src?.mode ?? mode,
          model_id: src?.model_id ?? modelId,
          title: `${src?.title ?? "Session"} (Copy)`,
        });
      }
      setSessions((prev) => [cloned, ...prev]);
      setActiveSessionId(cloned.session_id);
      const history = await client.listMessages(cloned.session_id);
      setMessages(history);
      logActivity("POST", `/sessions/${sessionId}/duplicate`, `new=${cloned.session_id}`);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to duplicate session."
      );
    }
  };

  const handleForkFromMessage = async (messageId: string) => {
    if (!activeSessionId) return;
    try {
      let forked: WorkspaceSession;
      if (client.forkSession) {
        forked = await client.forkSession(activeSessionId, messageId);
      } else {
        const src = sessions.find((s) => s.session_id === activeSessionId);
        forked = await client.createSession({
          workspace_id: src?.workspace_id ?? activeWorkspaceId,
          branch: src?.branch ?? activeBranch,
          mode: src?.mode ?? mode,
          model_id: src?.model_id ?? modelId,
          title: `${src?.title ?? "Session"} (Fork)`,
        });
      }
      setSessions((prev) => [forked, ...prev]);
      setActiveSessionId(forked.session_id);
      const history = await client.listMessages(forked.session_id);
      setMessages(history);
      logActivity(
        "POST",
        `/sessions/${activeSessionId}/fork`,
        `msg=${messageId} -> new=${forked.session_id}`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to fork conversation."
      );
    }
  };

  const handleOpenParentSession = async (parentSessionId: string) => {
    const existing = sessions.find((s) => s.session_id === parentSessionId);
    if (existing) {
      await handleSelectSession(existing);
      return;
    }
    try {
      const refreshed = await client.listSessions();
      setSessions(refreshed);
      const found = refreshed.find((s) => s.session_id === parentSessionId);
      if (found) {
        await handleSelectSession(found);
      } else {
        setErrorBanner("Không tìm thấy cuộc trò chuyện gốc.");
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to open parent session."
      );
    }
  };

  const handleToggleBookmark = async (session: WorkspaceSession) => {
    try {
      const updated = await client.patchSession(session.session_id, {
        saved: !session.saved,
      });
      setSessions((prev) =>
        prev.map((s) => (s.session_id === session.session_id ? updated : s))
      );
      logActivity(
        "PATCH",
        `/sessions/${session.session_id}`,
        `saved=${String(updated.saved)}`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to update bookmark."
      );
    }
  };

  const handleArchiveSession = async (session: WorkspaceSession) => {
    const nextStatus = session.status === "ARCHIVED" ? "DONE" : "ARCHIVED";
    try {
      const updated = await client.patchSession(session.session_id, {
        status: nextStatus,
      } as Partial<WorkspaceSession>);
      setSessions((prev) =>
        prev.map((s) => (s.session_id === session.session_id ? updated : s))
      );
      if (nextStatus === "ARCHIVED" && activeSessionId === session.session_id) {
        setActiveSessionId(null);
        setMessages([]);
      }
      logActivity("PATCH", `/sessions/${session.session_id}`, `status=${nextStatus}`);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Không lưu trữ/khôi phục được phiên chat."
      );
    }
  };

  const handleDeleteSession = async (session: WorkspaceSession) => {
    setPendingDeleteSessions([session]);
  };

  const handleBulkDeleteSessions = (targets: WorkspaceSession[]) => {
    if (!targets.length) return;
    setPendingDeleteSessions(targets);
  };

  // Delete-confirm modal Escape: listen at document level. The backdrop
  // div's own onKeyDown never fires unless focus is already inside the
  // modal (the div is not focusable), so Escape appeared to do nothing.
  useEffect(() => {
    if (!pendingDeleteSessions || deletingSessions) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPendingDeleteSessions(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [pendingDeleteSessions, deletingSessions]);

  const confirmDeletePendingSessions = async () => {
    const targets = pendingDeleteSessions;
    if (!targets || targets.length === 0) return;
    setDeletingSessions(true);
    try {
      const deletedIds = new Set<string>();
      for (const s of targets) {
        const res = await fetch(
          `/api/v1/workspace/sessions/${encodeURIComponent(s.session_id)}`,
          { method: "DELETE" }
        );
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.message || `HTTP ${res.status}`);
        }
        deletedIds.add(s.session_id);
      }
      setSessions((prev) => prev.filter((s) => !deletedIds.has(s.session_id)));
      if (activeSessionId && deletedIds.has(activeSessionId)) {
        setActiveSessionId(null);
        setMessages([]);
      }
      logActivity(
        "DELETE",
        "/sessions",
        `deleted ${deletedIds.size} session(s)`
      );
      setPendingDeleteSessions(null);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Không xóa được phiên chat."
      );
    } finally {
      setDeletingSessions(false);
    }
  };

  const handleMoveSessionToWorkspace = async (
    session: WorkspaceSession,
    targetWorkspaceId: string
  ) => {
    if (!targetWorkspaceId || targetWorkspaceId === session.workspace_id) return;
    try {
      const res = await fetch(
        `/api/v1/workspace/sessions/${encodeURIComponent(session.session_id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ workspace_id: targetWorkspaceId }),
        }
      );
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.message || `HTTP ${res.status}`);
      }
      setSessions((prev) =>
        prev.map((s) =>
          s.session_id === session.session_id
            ? { ...s, workspace_id: targetWorkspaceId }
            : s
        )
      );
      logActivity(
        "PATCH",
        `/sessions/${session.session_id}`,
        `moved "${session.title}" -> ${targetWorkspaceId}`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : "Không chuyển được phiên chat sang Project khác."
      );
    }
  };

  const handleAddProject = () => {
    setCreateProjectModalOpen(true);
  };

  const handleChangeWorkspace = (nextWorkspaceId: string) => {
    setActiveWorkspaceId(nextWorkspaceId);
    const targetWs = workspaces.find((w) => w.workspace_id === nextWorkspaceId);
    if (targetWs) {
      setActiveBranch(targetWs.default_branch);
    }
  };

  const handleChangeBranch = async (nextBranch: string) => {
    setActiveBranch(nextBranch);
    if (activeSessionId) {
      try {
        const updated = await client.patchSession(activeSessionId, {
          branch: nextBranch,
        });
        setSessions((prev) =>
          prev.map((s) => (s.session_id === activeSessionId ? updated : s))
        );
        logActivity("PATCH", `/sessions/${activeSessionId}`, `branch=${nextBranch}`);
      } catch {
        // Preserve local branch selection
      }
    }
  };

  const handleModeChange = async (nextMode: SovereignMode) => {
    setMode(nextMode);
    trackSkill(nextMode === "plan" ? "Plan" : "Ask");
    if (activeSessionId) {
      try {
        const updated = await client.patchSession(activeSessionId, {
          mode: nextMode,
        });
        setSessions((prev) =>
          prev.map((s) => (s.session_id === activeSessionId ? updated : s))
        );
      } catch {
        // Preserve local selection
      }
    }
  };

  const handleModelChange = async (nextModelId: string) => {
    setModelId(nextModelId);
    if (activeSessionId) {
      try {
        const updated = await client.patchSession(activeSessionId, {
          model_id: nextModelId,
        });
        setSessions((prev) =>
          prev.map((s) => (s.session_id === activeSessionId ? updated : s))
        );
      } catch {
        // Preserve local selection
      }
    }
  };

  /**
   * STOP / CANCEL REQUIREMENT:
   * Calls POST /runs/${activeRunId || clientRunId}/cancel AND aborts AbortController immediately.
   */
  const handleStop = useCallback(() => {
    const active = activeRunRef.current;
    if (!active) return;

    active.cancelled = true;
    const cancelTarget = active.serverRunId || active.clientRunId;

    active.controller.abort();
    setIsRunning(false);

    setMessages((prev) =>
      prev.map((msg) =>
        msg.message_id === active.assistantMessageId && msg.status === "RUNNING"
          ? { ...msg, status: "CANCELLED" }
          : msg
      )
    );

    setBackgroundTasks((prev) =>
      prev.map((t) =>
        t.id === active.clientRunId
          ? { ...t, status: "CANCELLED", progressPct: 100 }
          : t
      )
    );

    if (active.sessionId) {
      setSessions((prev) =>
        prev.map((s) =>
          s.session_id === active.sessionId
            ? { ...s, status: "CANCELLED" }
            : s
        )
      );
    }

    logActivity("POST", `/runs/${cancelTarget}/cancel`, "status=CANCELLED");
    void client.cancelRun(cancelTarget).catch(() => {
      // Best-effort cancel
    });
  }, [client, logActivity]);

  const handleSubmit = async (overridePrompt?: string, overrideMode?: SovereignMode) => {
    const effectiveMode = overrideMode ?? mode;
    const pendingImages = Array.from(uploadImageDataRef.current.values()).slice(0, 4);
    const rawText = (overridePrompt ?? prompt).trim();
    const text = rawText || (pendingImages.length > 0 ? "Phân tích ảnh đính kèm này giúp anh." : "");
    if (!text) return;
    if (isRunning) {
      if (dispatchStrategy === "queue") {
        setQueuedPrompts((prev) => [...prev, text]);
        if (!overridePrompt) setPrompt("");
        logActivity("QUEUE", "enqueued", text.slice(0, 60));
        return;
      }
      handleStop();
      await new Promise((r) => window.setTimeout(r, 120));
    }

    setErrorBanner(null);
    setActiveNav("chat");

    // Extract slash skill invocations for the Skills Used tracker
    const slashMatch = text.match(/\/[\w-]+/);
    if (slashMatch) {
      trackSkill(slashMatch[0]);
    }
    trackSkill(effectiveMode === "plan" ? "Plan" : effectiveMode === "build" ? "Build" : "Ask");
    if (pendingImages.length > 0) {
      trackSkill("Vision");
    }

    const clientRunId = crypto.randomUUID();
    const controller = new AbortController();
    const assistantMsgId = `msg-stream-${clientRunId.slice(0, 8)}`;
    const runStartedAtMs = Date.now();
    setTimelineByMessageId((prev) => ({
      ...prev,
      [assistantMsgId]: {
        startedAtMs: runStartedAtMs,
        stages: [],
        steps: [
          { title: "PreInvocation Hook & Work ID Admission", status: "in_progress" },
          { title: "Load Soul, User Profile & Workspace Context", status: "pending" },
          { title: "Guardrail Filter & Grounded Source Search", status: "pending" },
          { title: "Route Model & Stream Response", status: "pending" },
          { title: "Stop Hook Verification & Handoff Save", status: "pending" },
        ],
        toolCards: [],
        changedFiles: [],
      },
    }));

    activeRunRef.current = {
      clientRunId,
      serverRunId: null,
      sessionId: activeSessionId,
      assistantMessageId: assistantMsgId,
      controller,
      cancelled: false,
    };
    setActiveClientRunId(clientRunId);
    setActiveServerRunId(null);
    setIsRunning(true);
    setPrompt("");

    let sessionId = activeSessionId;
    let sessionWorkId = activeSession?.work_id ?? "WRK-PENDING";

    try {
      if (!sessionId) {
        const created = await client.createSession({
          title: "New Session",
          workspace_id: activeWorkspaceId,
          branch: activeBranch,
          mode: effectiveMode,
          model_id: modelId,
        });
        sessionId = created.session_id;
        sessionWorkId = created.work_id;
        setActiveSessionId(sessionId);
        if (activeRunRef.current) {
          activeRunRef.current.sessionId = sessionId;
        }
        setSessions((prev) => [created, ...prev]);
        logActivity("POST", "/sessions", `${created.work_id} auto-created`);
      }

      // Register live background task immediately
      setBackgroundTasks((prev) => [
        {
          id: clientRunId,
          workId: sessionWorkId,
          title: text.slice(0, 48),
          status: "RUNNING",
          provider:
            activeModel?.provider === "Auto"
              ? "Auto Quota Saver"
              : activeModel?.provider ?? "Harness",
          progressPct: 20,
        },
        ...prev.slice(0, 7),
      ]);

      const nowIso = new Date().toISOString();
      const userMsg: WorkspaceMessage = {
        message_id: `msg-user-${clientRunId.slice(0, 8)}`,
        session_id: sessionId,
        run_id: null,
        role: "user",
        content: text,
        reasoning_trace: null,
        sources: [],
        provider: null,
        model_id: null,
        latency_ms: null,
        tokens_out: null,
        status: "DONE",
        created_at_utc: nowIso,
      };

      const placeholderAssistant: WorkspaceMessage = {
        message_id: assistantMsgId,
        session_id: sessionId,
        run_id: clientRunId,
        role: "assistant",
        content: "",
        reasoning_trace: thinkingBudget === "off" ? null : "",
        sources: [],
        provider:
          activeModel?.provider === "Auto"
            ? "Routing…"
            : activeModel?.provider ?? "Harness",
        model_id: modelId,
        latency_ms: null,
        tokens_out: null,
        status: activeRunRef.current?.cancelled ? "CANCELLED" : "RUNNING",
        created_at_utc: nowIso,
      };

      setMessages((prev) => [...prev, userMsg, placeholderAssistant]);

      if (activeRunRef.current?.cancelled || controller.signal.aborted) {
        setIsRunning(false);
        return;
      }

      const request: RunRequest = {
        client_run_id: clientRunId,
        session_id: sessionId,
        prompt: text,
        mode: effectiveMode,
        permission_mode: permissionMode,
        model_id: modelId,
        thinking_budget: thinkingBudget,
        focus_mode: focusMode,
        execution_mode: executionMode,
        parallel_count: parallelCount,
        industry_pack_id: industryPackId,
        workspace_id: activeWorkspaceId,
        branch: activeBranch,
        five_layers: preferences.fiveLayers as unknown as Record<string, unknown>,
        ...(activeNoteContextRef.current ? { workspace_note_context: activeNoteContextRef.current } : {}),
        ...(pendingImages.length > 0 ? { images: pendingImages } : {}),
      };
      if (pendingImages.length > 0) {
        uploads.forEach((u) => {
          if (u.previewUrl) URL.revokeObjectURL(u.previewUrl);
        });
        uploadImageDataRef.current.clear();
        setUploads([]);
      }

      logActivity(
        "POST",
        `/sessions/${sessionId}/runs`,
        `client_run_id=${clientRunId.slice(0, 8)} · ${effectiveMode}${pendingImages.length > 0 ? ` · ${pendingImages.length} img` : ""}`
      );

      const handleEvent = (event: HarnessEvent) => {
        switch (event.type) {
          case "run_started": {
            if (activeRunRef.current) {
              activeRunRef.current.serverRunId = event.run_id;
            }
            setActiveServerRunId(event.run_id);
            setMessages((prev) =>
              prev.map((m) =>
                m.message_id === assistantMsgId
                  ? {
                      ...m,
                      run_id: event.run_id,
                      provider: event.provider,
                      model_id: event.model_id,
                    }
                  : m
              )
            );
            setBackgroundTasks((prev) =>
              prev.map((t) =>
                t.id === clientRunId
                  ? {
                      ...t,
                      workId: event.work_id,
                      provider: event.provider,
                      progressPct: 45,
                    }
                  : t
              )
            );
            logActivity(
              "SSE",
              "run_started",
              `${event.run_id} · ${event.provider} (${event.model_id})`
            );
            break;
          }

          case "reasoning_delta": {
            setMessages((prev) =>
              prev.map((m) =>
                m.message_id === assistantMsgId
                  ? {
                      ...m,
                      reasoning_trace: (m.reasoning_trace ?? "") + event.delta,
                    }
                  : m
              )
            );
            break;
          }

          case "message_delta": {
            setMessages((prev) =>
              prev.map((m) =>
                m.message_id === assistantMsgId
                  ? { ...m, content: m.content + event.delta }
                  : m
              )
            );
            setBackgroundTasks((prev) =>
              prev.map((t) =>
                t.id === clientRunId
                  ? { ...t, progressPct: Math.min(92, t.progressPct + 6) }
                  : t
              )
            );
            break;
          }

          case "source_chips": {
            setMessages((prev) =>
              prev.map((m) =>
                m.message_id === assistantMsgId
                  ? { ...m, sources: event.sources }
                  : m
              )
            );
            break;
          }

          case "quota_update": {
            setQuotaStatus((prev) =>
              prev.map((q) =>
                q.provider === event.provider
                  ? {
                      ...q,
                      remaining_pct: event.remaining_pct,
                      status:
                        event.remaining_pct <= 5
                          ? "EXHAUSTED"
                          : event.remaining_pct <= 15
                          ? "DEGRADED"
                          : "HEALTHY",
                    }
                  : q
              )
            );
            if (event.failover_from) {
              const targetRunId =
                activeRunRef.current?.serverRunId || clientRunId;
              setFailoverByRunId((prev) => ({
                ...prev,
                [targetRunId]: {
                  from: event.failover_from!,
                  to: event.provider,
                },
              }));
              trackSkill("Quota Failover");
              logActivity(
                "SSE",
                "quota_update",
                `failover ${event.failover_from} -> ${event.provider} (${event.remaining_pct}%)`
              );
            }
            break;
          }

          case "stage_event": {
            setTimelineByMessageId((prev) => {
              const cur = prev[assistantMsgId] ?? {
                startedAtMs: runStartedAtMs,
                stages: [],
                steps: [],
                toolCards: [],
                changedFiles: [],
              };
              return {
                ...prev,
                [assistantMsgId]: {
                  ...cur,
                  stages: [
                    ...cur.stages,
                    {
                      stage: event.stage,
                      label: event.label,
                      detail: event.detail,
                      status: event.status,
                      duration_ms: event.duration_ms,
                    },
                  ],
                },
              };
            });
            logActivity("HOOK", event.stage, `${event.label} (${event.duration_ms}ms)`);
            break;
          }

          case "step_update": {
            setTimelineByMessageId((prev) => {
              const cur = prev[assistantMsgId] ?? {
                startedAtMs: runStartedAtMs,
                stages: [],
                steps: [],
                toolCards: [],
                changedFiles: [],
              };
              return {
                ...prev,
                [assistantMsgId]: { ...cur, steps: event.steps },
              };
            });
            break;
          }

          case "tool_card": {
            setTimelineByMessageId((prev) => {
              const cur = prev[assistantMsgId] ?? {
                startedAtMs: runStartedAtMs,
                stages: [],
                steps: [],
                toolCards: [],
                changedFiles: [],
              };
              return {
                ...prev,
                [assistantMsgId]: {
                  ...cur,
                  toolCards: [
                    ...cur.toolCards,
                    {
                      title: event.title,
                      command: event.command,
                      output: event.output,
                      status: event.status,
                      exit_code: event.exit_code,
                      cwd: event.cwd,
                      group_type: event.group_type,
                      duration_ms: event.duration_ms,
                    },
                  ],
                },
              };
            });
            break;
          }

          case "workspace_action": {
            const act = event.action;
            if (act.kind === "NAVIGATE" && act.target) {
              const t = act.target;
              if (t === "arsenal") {
                if (isDesktopViewport) setActiveNav("arsenal");
                else { setMobileSubView(null); setMobileTab("arsenal"); }
              } else if (t === "brain" || t === "memory" || t === "behavior") {
                const navTarget: PrimaryNavView =
                  t === "brain" ? "five-layers" : t === "memory" ? "memory" : "agent-behavior";
                if (isDesktopViewport) setActiveNav(navTarget);
                else { setMobileTab("more"); setMobileSubView(navTarget); }
              } else if (t === "workspace") {
                if (isDesktopViewport) setActiveNav("chat");
                else { setMobileSubView(null); setMobileTab("home"); }
              }
            } else {
              setIncomingWorkspaceAction({ seq: Date.now() + Math.random(), action: act });
            }
            break;
          }

          case "files_changed": {
            setTimelineByMessageId((prev) => {
              const cur = prev[assistantMsgId] ?? {
                startedAtMs: runStartedAtMs,
                stages: [],
                steps: [],
                toolCards: [],
                changedFiles: [],
              };
              return {
                ...prev,
                [assistantMsgId]: { ...cur, changedFiles: event.files },
              };
            });
            break;
          }

          case "run_completed": {
            setTimelineByMessageId((prev) => {
              const cur = prev[assistantMsgId];
              if (!cur) return prev;
              return {
                ...prev,
                [assistantMsgId]: {
                  ...cur,
                  elapsedMs: event.latency_ms || Date.now() - cur.startedAtMs,
                  executionTrace: event.execution_trace ?? cur.executionTrace,
                },
              };
            });
            setMessages((prev) =>
              prev.map((m) =>
                m.message_id === assistantMsgId
                  ? {
                      ...m,
                      run_id: event.run_id,
                      status: event.status,
                      latency_ms: event.latency_ms,
                      tokens_out: event.tokens_out,
                      execution_trace: event.execution_trace ?? m.execution_trace,
                      content:
                        event.error && !m.content
                          ? `Harness error: ${event.error}`
                          : m.content,
                    }
                  : m
              )
            );
            setBackgroundTasks((prev) =>
              prev.map((t) =>
                t.id === clientRunId
                  ? { ...t, status: event.status, progressPct: 100 }
                  : t
              )
            );
            setSessions((prev) =>
              prev.map((s) =>
                s.session_id === sessionId
                  ? {
                      ...s,
                      ...(event.session_title ? { title: event.session_title } : {}),
                      ...(typeof event.auto_summary === "string"
                        ? { auto_summary: event.auto_summary }
                        : {}),
                      status:
                        event.status === "DONE"
                          ? "DONE"
                          : event.status === "CANCELLED"
                          ? "CANCELLED"
                          : "BLOCKED",
                      updated_at_utc: new Date().toISOString(),
                    }
                  : s
              )
            );
            logActivity(
              "SSE",
              "run_completed",
              `${event.status} · ${event.latency_ms}ms · ${event.tokens_out} tok`
            );
            break;
          }
        }
      };

      await client.startRun(sessionId, request, handleEvent, controller.signal);
      await refreshSessions();
      void refreshLiveGitDiff();
    } catch (err) {
      const isAbort =
        err instanceof DOMException && err.name === "AbortError";
      if (!isAbort && !activeRunRef.current?.cancelled) {
        const messageText =
          err instanceof Error ? err.message : "Stream execution error.";
        setErrorBanner(messageText);
        setMessages((prev) =>
          prev.map((m) =>
            m.message_id === assistantMsgId
              ? { ...m, status: "ERROR", content: m.content || messageText }
              : m
          )
        );
      }
    } finally {
      const wasCancelled = Boolean(activeRunRef.current?.cancelled);
      if (activeRunRef.current?.clientRunId === clientRunId) {
        activeRunRef.current = null;
      }
      setIsRunning(false);
      if (
        !wasCancelled &&
        preferences.notifyRunComplete &&
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        try {
          new Notification("RON-SHO Workspace", {
            body: "Lượt xử lý AI đã hoàn tất.",
          });
        } catch {
          // ignore notification dispatch errors
        }
      }
      if (!wasCancelled && queuedPromptsRef.current.length > 0) {
        const [nextPrompt, ...rest] = queuedPromptsRef.current;
        queuedPromptsRef.current = rest;
        setQueuedPrompts(rest);
        if (nextPrompt) {
          window.setTimeout(() => {
            void handleSubmit(nextPrompt);
          }, 80);
        }
      }
    }
  };

  // Action Pills + Inline Sovereign Approval Gate below assistant responses
  const handleMessageAction = (
    message: WorkspaceMessage,
    action: MessageActionKind,
    comment?: string
  ) => {
    const trimmedComment = comment?.trim();
    if (action === "ACCEPT") {
      setDecisionByMessageId((prev) => ({
        ...prev,
        [message.message_id]: "ACCEPTED",
      }));
      if (trimmedComment) {
        setGateCommentByMessageId((prev) => ({
          ...prev,
          [message.message_id]: trimmedComment,
        }));
      }
      logActivity(
        "GATE",
        `approval/${message.message_id.slice(0, 8)}`,
        trimmedComment ? `ACCEPTED (${trimmedComment})` : "ACCEPTED"
      );
      if (harnessMode === "live" && activeSessionId) {
        void fetch("/api/v1/workspace/approvals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_id: activeSessionId,
            message_id: message.message_id,
            decision: "ACCEPTED",
            comment: trimmedComment ?? "",
          }),
        }).catch(() => {});
      }
      return;
    }

    if (action === "REJECT") {
      setDecisionByMessageId((prev) => ({
        ...prev,
        [message.message_id]: "REJECTED",
      }));
      if (trimmedComment) {
        setGateCommentByMessageId((prev) => ({
          ...prev,
          [message.message_id]: trimmedComment,
        }));
      }
      logActivity(
        "GATE",
        `approval/${message.message_id.slice(0, 8)}`,
        trimmedComment ? `REJECTED (${trimmedComment})` : "REJECTED"
      );
      if (harnessMode === "live" && activeSessionId) {
        void fetch("/api/v1/workspace/approvals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session_id: activeSessionId,
            message_id: message.message_id,
            decision: "REJECTED",
            comment: trimmedComment ?? "",
          }),
        }).catch(() => {});
      }
      return;
    }

    if (action === "REVIEW") {
      handleOpenChanges();
      trackSkill("Diff Review");
      return;
    }

    const stepCommandMap: Record<"RUN_A1" | "RUN_A2" | "RUN_ALL", string> = {
      RUN_A1: "RUN A1: Execute step 1 (Contract Verification) and report verification output.",
      RUN_A2: "RUN A2: Execute step 2 (Execution Guardrails & SSE cancel checks) and summarize.",
      RUN_ALL: "RUN ALL: Execute full plan sequence (A1 -> A2 -> Verification Gate) and update Work ID ledger.",
    };
    trackSkill(action.replace("_", " "));
    void handleSubmit(stepCommandMap[action]);
  };

  const handleInsertBotMention = (handle: string) => {
    setActiveNav("chat");
    setPrompt((prev) => {
      const spacer = prev.length > 0 && !prev.endsWith(" ") ? " " : "";
      return `${prev}${spacer}${handle} `;
    });
  };

  const handleCycleIssueStatus = (issueId: string) => {
    const cycleOrder: IssueStatus[] = [
      "Backlog",
      "In Progress",
      "In Review",
      "Done",
    ];
    setIssues((prev) =>
      prev.map((iss) => {
        if (iss.id !== issueId) return iss;
        const nextIdx = (cycleOrder.indexOf(iss.status) + 1) % cycleOrder.length;
        return { ...iss, status: cycleOrder[nextIdx] };
      })
    );
  };

  const handleOpenIssueInChat = (issue: WorkspaceIssue) => {
    setActiveWorkspaceId(issue.projectId);
    setActiveNav("chat");
    setPrompt(
      `Work on ${issue.key} (${issue.workId}): ${issue.title}. Review handoff notes and prepare next action.`
    );
    logActivity("PLAN", issue.key, `Opened in chat (${issue.status})`);
  };

  const syncCockpitCollection = useCallback(
    (endpoint: string, items: unknown[]) => {
      if (harnessMode !== "live") return;
      const base = (rawBaseUrl || "").replace(/\/+$/, "");
      void fetch(`${base}/api/v1/workspace/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      }).catch(() => {});
    },
    [harnessMode, rawBaseUrl]
  );

  useEffect(() => {
    if (harnessMode !== "live") return;
    const base = (rawBaseUrl || "").replace(/\/+$/, "");
    let cancelled = false;
    const hydrate = async <T,>(
      endpoint: string,
      fallback: T[],
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      try {
        const res = await fetch(`${base}/api/v1/workspace/${endpoint}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { items?: T[]; persisted?: boolean };
        if (Array.isArray(data.items) && data.items.length > 0) {
          setter(data.items);
        } else if (!data.persisted && fallback.length > 0) {
          void fetch(`${base}/api/v1/workspace/${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: fallback }),
          }).catch(() => {});
        }
      } catch {
        // Keep initial fallback when offline
      }
    };
    void hydrate("spaces", INITIAL_SPACES, setSpaces);
    void hydrate("automations", INITIAL_RECIPES, setRecipes);
    void hydrate("mcp/plugins", INITIAL_MCP_PLUGINS, setPlugins);
    void hydrate("watchlist", INITIAL_WATCHLIST_ALERTS, setWatchlistAlerts);
    return () => {
      cancelled = true;
    };
  }, [harnessMode, rawBaseUrl]);

  const handleAddSpaceRule = (spaceId: string, rule: string) => {
    setSpaces((prev) => {
      const next = prev.map((sp) =>
        sp.id === spaceId ? { ...sp, rules: [...sp.rules, rule] } : sp
      );
      syncCockpitCollection("spaces", next);
      return next;
    });
    logActivity("SPACE", spaceId, `Added guardrail rule`);
  };

  const handleAskInSpace = (space: KnowledgeSpace) => {
    setActiveWorkspaceId(space.projectId);
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("home");
    const firstDoc = space.pinnedDocs[0]?.path;
    setPrompt(
      `Using Space "${space.name}"${firstDoc ? ` (@${firstDoc})` : ""}: `
    );
    trackSkill(`Space: ${space.name.split(" ")[0]}`);
  };

  const handleApproveAlert = (alertId: string) => {
    setWatchlistAlerts((prev) => {
      const next = prev.map((a) =>
        a.id === alertId ? { ...a, status: "APPROVED" as const } : a
      );
      syncCockpitCollection("watchlist", next);
      return next;
    });
    logActivity("WATCH", alertId, "Approved 24/7 Watchlist action");
  };

  const handleDismissAlert = (alertId: string) => {
    setWatchlistAlerts((prev) => {
      const next = prev.map((a) =>
        a.id === alertId ? { ...a, status: "DISMISSED" as const } : a
      );
      syncCockpitCollection("watchlist", next);
      return next;
    });
  };

  const handleAskAiToEditArtifact = (
    selectedText: string,
    instruction: string
  ) => {
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("home");
    setPrompt(
      `Edit artifact selection "${selectedText.slice(0, 90)}": ${instruction}`
    );
    trackSkill("Artifact Edit");
    logActivity("UI", "artifact_edit", instruction);
  };

  const handlePickDesignElement = (selector: string, label: string) => {
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("home");
    setPrompt(`Inspect & refine \`${selector}\` (${label}): `);
    trackSkill("Design Mode");
    logActivity("UI", "design_picker", selector);
  };

  const handleSelectCommandPaletteItem = (item: CommandPaletteItem) => {
    const [kind, targetId] = item.actionKey.split(":");
    if (kind === "session") {
      const target = sessions.find((s) => s.session_id === targetId);
      if (target) {
        setMobileSubView(null);
        setMobileTab("home");
        void handleSelectSession(target);
      }
      return;
    }
    if (kind === "issue") {
      setActiveNav("plan");
      setMobileSubView("plan");
      return;
    }
    if (kind === "space") {
      setActiveNav("spaces");
      setMobileSubView("spaces");
      return;
    }
    if (kind === "recipe") {
      setActiveNav("automations");
      setMobileSubView("automations");
      return;
    }
    if (kind === "settings") {
      setSettingsInitialSection((targetId as SettingsSectionId) ?? "harness");
      setSettingsOpen(true);
    }
  };

  // Uploads handler shared between Composer Paperclip and Right Inspector Uploads
  const handleUploadFiles = (fileList: FileList) => {
    const incoming: SessionUploadItem[] = Array.from(fileList).map((file) => {
      const id = `upl-${crypto.randomUUID().slice(0, 8)}`;
      if (file.type.startsWith("image/") && file.size <= 6 * 1024 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          const raw = typeof reader.result === "string" ? reader.result : "";
          const commaIdx = raw.indexOf(",");
          if (commaIdx > 0) {
            uploadImageDataRef.current.set(id, {
              name: file.name,
              mime_type: file.type || "image/png",
              data_base64: raw.slice(commaIdx + 1),
            });
          }
        };
        reader.readAsDataURL(file);
      }
      return {
        id,
        name: file.name,
        sizeBytes: file.size,
        mimeType: file.type || "application/octet-stream",
        previewUrl: file.type.startsWith("image/")
          ? URL.createObjectURL(file)
          : undefined,
      };
    });
    setUploads((prev) => [...incoming, ...prev]);
    logActivity("UI", "upload", `Attached ${incoming.map((i) => i.name).join(", ")}`);
  };

  const handleRemoveUpload = (id: string) => {
    uploadImageDataRef.current.delete(id);
    setUploads((prev) => {
      const found = prev.find((u) => u.id === id);
      if (found?.previewUrl) {
        URL.revokeObjectURL(found.previewUrl);
      }
      return prev.filter((u) => u.id !== id);
    });
  };

  const handleInsertFileMention = (filePath: string) => {
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("home");
    setPrompt((prev) => {
      const spacer = prev.length > 0 && !prev.endsWith(" ") ? " " : "";
      return `${prev}${spacer}@${filePath} `;
    });
  };

  const handleToggleRecipe = (id: string) => {
    setRecipes((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
      syncCockpitCollection("automations", next);
      return next;
    });
  };

  const handleRunRecipe = (recipe: AutomationRecipe) => {
    const base = resolveHarnessBaseUrl(rawBaseUrl);
    if (harnessMode === "live") {
      void fetch(`${base}/api/v1/workspace/automations/${encodeURIComponent(recipe.id)}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trigger: "manual" }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          if (res && typeof res.summary === "string") {
            setRecipes((prev) =>
              prev.map((r) =>
                r.id === recipe.id
                  ? { ...r, lastRun: "just now", lastStatus: res.status, lastResult: res.summary }
                  : r
              )
            );
          }
        })
        .catch(() => {});
    }
    setRecipes((prev) => {
      const next = prev.map((r) => (r.id === recipe.id ? { ...r, lastRun: "just now" } : r));
      syncCockpitCollection("automations", next);
      return next;
    });
    trackSkill(`Recipe: ${recipe.name.split(" ")[0]}`);
    setActiveNav("chat");
    setMobileSubView(null);
    setMobileTab("home");
    void handleSubmit(recipe.prompt);
  };

  const handleTogglePlugin = (id: string) => {
    setPlugins((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, connected: !p.connected } : p));
      syncCockpitCollection("mcp/plugins", next);
      return next;
    });
  };

  const handleUpdateWorkspaceBranch = (workspaceId: string, branch: string) => {
    setWorkspaces((prev) =>
      prev.map((ws) =>
        ws.workspace_id === workspaceId ? { ...ws, default_branch: branch } : ws
      )
    );
    if (workspaceId === activeWorkspaceId) {
      setActiveBranch(branch);
    }
    if (harnessMode === "live") {
      const base = resolveHarnessBaseUrl(rawBaseUrl);
      void fetch(`${base}/api/v1/workspace/workspaces/${encodeURIComponent(workspaceId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ default_branch: branch }),
      }).catch(() => {});
    }
    logActivity("CONFIG", `/workspaces/${workspaceId}`, `default_branch=${branch}`);
  };

  const handleAddWorkspace = async (
    repoPath: string,
    name?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const base = resolveHarnessBaseUrl(rawBaseUrl);
    try {
      const res = await fetch(`${base}/api/v1/workspace/workspaces`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo_path: repoPath, name: name || "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.detail || data.error || `HTTP ${res.status}` };
      }
      if (Array.isArray(data.workspaces)) {
        setWorkspaces(data.workspaces);
      }
      if (data.workspace?.workspace_id) {
        setActiveWorkspaceId(data.workspace.workspace_id);
        setActiveBranch(data.workspace.default_branch || "main");
      }
      logActivity("POST", "/workspaces", `added=${data.workspace?.name || repoPath}`);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Network error" };
    }
  };

  const handleCloneWorkspace = async (
    gitUrl: string,
    destDir?: string,
    name?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const base = resolveHarnessBaseUrl(rawBaseUrl);
    try {
      const res = await fetch(`${base}/api/v1/workspace/workspaces`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "clone",
          git_url: gitUrl,
          dest_dir: destDir || "",
          name: name || "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.detail || data.error || `HTTP ${res.status}` };
      }
      if (Array.isArray(data.workspaces)) {
        setWorkspaces(data.workspaces);
      }
      if (data.workspace?.workspace_id) {
        setActiveWorkspaceId(data.workspace.workspace_id);
        setActiveBranch(data.workspace.default_branch || "main");
      }
      logActivity("POST", "/workspaces", `cloned=${gitUrl}`);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Network error" };
    }
  };

  const handleDeleteWorkspace = async (workspaceId: string): Promise<void> => {
    const base = resolveHarnessBaseUrl(rawBaseUrl);
    try {
      const res = await fetch(
        `${base}/api/v1/workspace/workspaces/${encodeURIComponent(workspaceId)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.workspaces)) {
        setWorkspaces(data.workspaces);
        if (activeWorkspaceId === workspaceId) {
          const fallback = data.workspaces[0];
          setActiveWorkspaceId(fallback ? fallback.workspace_id : NO_PROJECT_ID);
          setActiveBranch(fallback ? fallback.default_branch : "master");
        }
        logActivity("DELETE", `/workspaces/${workspaceId}`, "removed");
      }
    } catch {
      // ignore network error
    }
  };

  const handleCreateWorktree = async (
    workspaceId: string,
    branchName: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const base = resolveHarnessBaseUrl(rawBaseUrl);
    try {
      const res = await fetch(
        `${base}/api/v1/workspace/workspaces/${encodeURIComponent(workspaceId)}/worktrees`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ branch_name: branchName }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.detail || data.error || `HTTP ${res.status}` };
      }
      if (Array.isArray(data.workspaces)) {
        setWorkspaces(data.workspaces);
      }
      if (data.branch) {
        setActiveBranch(data.branch);
      }
      logActivity("POST", `/workspaces/${workspaceId}/worktrees`, `branch=${branchName}`);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Network error" };
    }
  };

  const handleApplySettings = ({
    mode: nextMode,
    rawBaseUrl: nextRawBaseUrl,
    preferences: nextPreferences,
  }: {
    mode: HarnessMode;
    rawBaseUrl: string;
    preferences: WorkspacePreferences;
  }) => {
    const harnessChanged =
      nextMode !== harnessMode || nextRawBaseUrl.trim() !== rawBaseUrl.trim();

    if (nextPreferences.defaultMode !== preferences.defaultMode) {
      setMode(nextPreferences.defaultMode);
    }
    if (
      nextPreferences.defaultThinkingBudget !==
      preferences.defaultThinkingBudget
    ) {
      setThinkingBudget(nextPreferences.defaultThinkingBudget);
    }

    if (nextPreferences.interfaceLayout !== preferences.interfaceLayout) {
      setDesktopInspectorOpen(nextPreferences.interfaceLayout === "engineering");
    }
    if (nextPreferences.queuedMessageMode !== preferences.queuedMessageMode) {
      setDispatchStrategy(
        nextPreferences.queuedMessageMode === "immediate" ? "steer" : "queue"
      );
    }

    setPreferences(nextPreferences);
    applyAppearanceToDocument(nextPreferences);

    if (harnessChanged) {
      setHarnessMode(nextMode);
      setRawBaseUrl(nextRawBaseUrl);
      setActiveSessionId(null);
      setMessages([]);
      logActivity(
        "CONFIG",
        resolveHarnessBaseUrl(nextRawBaseUrl),
        `Switched to ${nextMode.toUpperCase()} mode`
      );
    } else {
      logActivity(
        "CONFIG",
        "/settings",
        `Updated preferences (${nextPreferences.theme}, compact=${String(
          nextPreferences.compactDensity
        )})`
      );
    }
  };

  const connectedPluginsCount = plugins.filter((p) => p.connected).length;

  const mobileHeaderTitle = (() => {
    const view = mobileSubView ?? (mobileTab !== "home" ? mobileTab : null);
    if (view === "notes") return "Notes";
    if (view === "cockpit") return "RON-SHO Cockpit";
    if (view === "pipeline-chat") return "Pipeline Chat";
    if (view === "plan") return "Plan & Issues";
    if (view === "spaces") return "Knowledge Spaces";
    if (view === "automations") return "Auto 24/7";
    if (view === "plugins") return "Plugins (MCP)";
    if (view === "arsenal") return "System Arsenal";
    if (view === "five-layers") return "Định tuyến & Model Card";
    if (view === "memory") return "Bản sắc & Trí nhớ";
    if (view === "agent-behavior") return "8 Mode & Khung Tư duy";
    if (view === "more") return "More";
    if (activeSession) return activeSession.title;
    return chatMode === "room" ? "Bot Room" : "New session";
  })();

  const mobileCanGoBack = mobileSubView !== null;

  const handleMobileBack = () => {
    if (mobileSubView !== null) {
      setMobileSubView(null);
      return;
    }
    setMobileTab("home");
  };

  const renderSectionView = (section: PrimaryNavView) => {
    if (section === "notes") {
      return (
        <WorkspaceDocsShell
          isDesktopViewport={isDesktopViewport}
          sessions={sessions}
          activeSession={activeSession}
          messages={messages}
          isRunning={isRunning}
          chatSurface={renderChatSurface()}
          onSelectSession={(session) => void handleSelectSession(session)}
          onNewSession={() => void handleNewSession()}
          onQuickSend={(promptText) => void handleSubmit(promptText)}
          onActiveNoteContextChange={(ctx) => { activeNoteContextRef.current = ctx; }}
          incomingWorkspaceAction={incomingWorkspaceAction}
          onWorkspaceActionConsumed={() => setIncomingWorkspaceAction(null)}
        />
      );
    }
    if (section === "more") {
      return (
        <MoreHubView
          pinnedHubs={pinnedHubs}
          onTogglePinHub={handleTogglePinHub}
          onOpenSection={(target) => {
            if (!isDesktopViewport) {
              setMobileSubView(target);
            } else {
              setActiveNav(target);
            }
          }}
          onOpenChangelog={() => {
            setArsenalInitialTab("updates");
            if (!isDesktopViewport) {
              setMobileSubView("arsenal");
            } else {
              setActiveNav("arsenal");
            }
          }}
          onOpenSettings={() => {
            setSettingsInitialSection("harness");
            setSettingsOpen(true);
          }}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          pendingAlertsCount={pendingAlertsCount}
          connectedPluginsCount={connectedPluginsCount}
          totalPluginsCount={plugins.length}
        />
      );
    }
    if (
      section === "five-layers" ||
      section === "memory" ||
      section === "agent-behavior"
    ) {
      return (
        <AiBrainPageView
          activeTab={section}
          onSelectTab={(nextTab) => {
            if (!isDesktopViewport) {
              setMobileSubView(nextTab);
            } else {
              setActiveNav(nextTab);
            }
          }}
          onBackToMore={() => {
            if (!isDesktopViewport) {
              setMobileSubView(null);
            } else {
              setActiveNav("more");
            }
          }}
          preferences={preferences}
          onUpdatePreferences={(patch) => {
            const nextPrefs = { ...preferences, ...patch };
            if (
              patch.defaultMode !== undefined &&
              patch.defaultMode !== preferences.defaultMode
            ) {
              setMode(patch.defaultMode);
            }
            if (
              patch.defaultThinkingBudget !== undefined &&
              patch.defaultThinkingBudget !== preferences.defaultThinkingBudget
            ) {
              setThinkingBudget(patch.defaultThinkingBudget);
            }
            if (
              patch.queuedMessageMode !== undefined &&
              patch.queuedMessageMode !== preferences.queuedMessageMode
            ) {
              setDispatchStrategy(
                patch.queuedMessageMode === "immediate" ? "steer" : "queue"
              );
            }
            setPreferences(nextPrefs);
          }}
        />
      );
    }
    if (section === "arsenal") {
      return (
        <SystemArsenalView
          baseUrl={resolveHarnessBaseUrl(rawBaseUrl)}
          initialTab={arsenalInitialTab}
          onUsePromptInChat={(text) => {
            setActiveNav("chat");
            setMobileSubView(null);
            setMobileTab("home");
            setPrompt(text);
          }}
        />
      );
    }
    if (section === "pipeline-chat") {
      return (
        <PipelineChatView
          baseUrl={resolveHarnessBaseUrl(rawBaseUrl)}
          selectedPipelineId={activePipelineId}
          selectedSessionId={activePipelineSessionId}
          onSessionChange={(pid, sid, pName, sTitle) => {
            setActivePipelineId(pid);
            setActivePipelineSessionId(sid);
            if (pName) setActivePipelineName(pName);
            if (sTitle) setActivePipelineSessionTitle(sTitle);
          }}
        />
      );
    }
    if (section === "plan") {
      return (
        <PlanIssuesView
          issues={issues}
          onCycleIssueStatus={handleCycleIssueStatus}
          onOpenIssueInChat={(issue) => {
            setMobileSubView(null);
            setMobileTab("home");
            handleOpenIssueInChat(issue);
          }}
        />
      );
    }
    if (section === "spaces") {
      return (
        <SpacesView
          spaces={spaces}
          onAddSpaceRule={handleAddSpaceRule}
          onAskInSpace={handleAskInSpace}
          onInsertFileMention={handleInsertFileMention}
        />
      );
    }
    if (section === "automations") {
      return (
        <AutomationsView
          recipes={recipes}
          alerts={watchlistAlerts}
          onToggleRecipe={handleToggleRecipe}
          onRunRecipe={handleRunRecipe}
          onApproveAlert={handleApproveAlert}
          onDismissAlert={handleDismissAlert}
        />
      );
    }
    if (section === "plugins") {
      return (
        <PluginsView
          plugins={plugins}
          onTogglePlugin={handleTogglePlugin}
        />
      );
    }
    return (
      <CockpitOverview
        activeEpoch={activeEpoch}
        harnessMode={harnessMode}
        workspaces={workspaces}
        sessions={sessions}
        quotaStatus={quotaStatus}
        onOpenSession={(session) => {
          setMobileSubView(null);
          setMobileTab("home");
          void handleSelectSession(session);
        }}
        onNewSession={() => {
          setMobileSubView(null);
          setMobileTab("home");
          void handleNewSession();
        }}
      />
    );
  };

  const renderChatSurface = () => (
    <>
      <MessageList
        messages={messages}
        chatMode={chatMode}
        onChatModeChange={setChatMode}
        onInsertBotMention={handleInsertBotMention}
        activeSession={activeSession}
        activeWorkspace={activeWorkspace}
        activeBranch={activeBranch}
        activeMode={mode}
        activeModel={activeModel}
        activeEpoch={activeEpoch}
        failoverByRunId={failoverByRunId}
        timelineByMessageId={timelineByMessageId}
        decisionByMessageId={decisionByMessageId}
        gateCommentByMessageId={gateCommentByMessageId}
        bookmarkedMessageIds={bookmarkedMessageIds}
        isRunning={isRunning}
        conversationStepsMode={preferences.conversationSteps}
        onSelectStarterPrompt={(starter) => {
          void handleSubmit(starter);
        }}
        onToggleMessageBookmark={handleToggleMessageBookmark}
        onSelectSourceChip={handleSelectSourceChip}
        onMessageAction={handleMessageAction}
        onOpenChanges={handleOpenChanges}
        onRenameSession={handleRenameSession}
        onDuplicateSession={handleDuplicateSession}
        onForkFromMessage={(msgId) => void handleForkFromMessage(msgId)}
        onOpenParentSession={(parentId) => void handleOpenParentSession(parentId)}
        onRetryMessage={() => {
          const lastUser = [...messages].reverse().find((m) => m.role === "user");
          if (lastUser?.content) void handleSubmit(lastUser.content);
        }}
        onOpenMobileContextSheet={() => setMobileContextSheetOpen(true)}
      />

      {/* Message Dispatch Strategy (Queue vs Steer) Bar — desktop or when items actually queued */}
      {(isRunning || queuedPrompts.length > 0) && (
        <div
          className={`${
            queuedPrompts.length > 0 ? "flex" : "hidden sm:flex"
          } px-3 sm:px-6 pb-1.5 flex-wrap items-center justify-between gap-2 text-[11px] font-mono`}
        >
          <div className="inline-flex items-center gap-1.5 text-[#A8ACA3]">
            <span>Dispatch while busy:</span>
            <button
              type="button"
              onClick={() => setDispatchStrategy("queue")}
              className={`px-2 py-0.5 rounded border ${
                dispatchStrategy === "queue"
                  ? "border-[#87C9AB]/60 bg-[#164E3F]/50 text-[#87C9AB]"
                  : "border-[#30332E] bg-[#101211] text-[#82877D]"
              }`}
            >
              Queue
            </button>
            <button
              type="button"
              onClick={() => setDispatchStrategy("steer")}
              className={`px-2 py-0.5 rounded border ${
                dispatchStrategy === "steer"
                  ? "border-[#FF790F]/60 bg-[#24160B] text-[#FF790F]"
                  : "border-[#30332E] bg-[#101211] text-[#82877D]"
              }`}
            >
              Steer
            </button>
          </div>
          {queuedPrompts.length > 0 && (
            <span className="text-[#87C9AB]">
              Queued ({queuedPrompts.length}): {queuedPrompts[0].slice(0, 42)}
            </span>
          )}
        </div>
      )}

      {/* Live Tier-1 Approval Gate cards (Approve / Reject pending high-risk tool actions) */}
      <ApprovalGateBanner sessionId={activeSessionId} isRunning={isRunning} />

      {/* Unified Command Composer with @bot mentions, Paperclip Upload, Voice Mic, & /compact */}
      <CommandComposer
        prompt={prompt}
        onPromptChange={setPrompt}
        chatMode={chatMode}
        mode={mode}
        onModeChange={(next) => void handleModeChange(next)}
        permissionMode={permissionMode}
        onPermissionModeChange={setPermissionMode}
        modelId={modelId}
        onModelChange={(next) => void handleModelChange(next)}
        thinkingBudget={thinkingBudget}
        onThinkingBudgetChange={setThinkingBudget}
        focusMode={focusMode}
        onFocusModeChange={setFocusMode}
        executionMode={executionMode}
        onExecutionModeChange={setExecutionMode}
        parallelCount={parallelCount}
        onParallelCountChange={setParallelCount}
        industryPackId={industryPackId}
        onIndustryPackIdChange={setIndustryPackId}
        models={models}
        quotaStatus={quotaStatus}
        workspaceFiles={activeWorkspace?.files ?? []}
        uploads={uploads}
        fileInputRef={fileInputRef}
        onUploadFiles={handleUploadFiles}
        onRemoveUpload={handleRemoveUpload}
        isRunning={isRunning}
        activeBranch={activeBranch}
        sessionTelemetry={sessionTelemetry}
        compactedRecently={compactedRecently}
        onCompactContext={handleCompactContext}
        onSubmit={() => void handleSubmit()}
        onStop={handleStop}
        sendKey={preferences.sendKey}
        onOpenMobileContextSheet={() => setMobileContextSheetOpen(true)}
        onOpenLiveVoice={() => setLiveVoiceOpen(true)}
        showContextBar={messages.length === 0}
        contextBar={
          <WorkspaceContextBar
            executionHost={executionHost}
            onChangeExecutionHost={setExecutionHost}
            workspaces={workspaces}
            activeWorkspaceId={activeWorkspaceId}
            activeBranch={activeBranch}
            onChangeWorkspace={handleChangeWorkspace}
            onChangeBranch={(branch) => void handleChangeBranch(branch)}
            onAddWorkspace={handleAddWorkspace}
            onCloneWorkspace={handleCloneWorkspace}
            onCreateWorktree={handleCreateWorktree}
            onOpenProjectsSettings={() => {
              setSettingsInitialSection("projects");
              setSettingsOpen(true);
            }}
            onOpenRemoteSettings={() => {
              setSettingsInitialSection("remote");
              setSettingsOpen(true);
            }}
          />
        }
      />
    </>
  );

  return (
    <div className="h-dvh w-full bg-[#080A09] text-[#F3EEDF] flex overflow-hidden">
      {/* COLUMN 1: Left 3-Tier Sovereign Sidebar */}
      <Sidebar
        desktopOpen={desktopSidebarOpen}
        widthPx={sidebarWidth}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        activeNav={activeNav}
        onSelectNav={(nav) => {
          if (nav === "arsenal") setArsenalInitialTab(undefined);
          setActiveNav(nav);
          if (!isDesktopViewport) {
            if (nav === "chat") {
              setMobileSubView(null);
              setMobileTab("home");
            } else if (nav === "arsenal" || nav === "more" || pinnedHubs.includes(nav as PinnableHubId)) {
              setMobileSubView(null);
              setMobileTab(nav as MobileTabId);
            } else {
              setMobileSubView(nav);
            }
          }
        }}
        pinnedHubs={pinnedHubs}
        chatMode={chatMode}
        sessions={sessions}
        activeSessionId={activeSessionId}
        activePipelineSessionId={activePipelineSessionId}
        onSelectPipelineSession={(pid, sid, pName, sTitle) => {
          setActivePipelineId(pid);
          setActivePipelineSessionId(sid);
          if (pName) setActivePipelineName(pName);
          if (sTitle) setActivePipelineSessionTitle(sTitle);
          setActiveNav("pipeline-chat");
        }}
        workspaces={workspaces}
        searchQuery={searchQuery}
        loading={sessionsLoading}
        pendingAlertsCount={pendingAlertsCount}
        onSearchChange={setSearchQuery}
        onNewSession={() => void handleNewSession()}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onSelectSession={(session) => void handleSelectSession(session)}
        onRenameSession={handleRenameSession}
        onToggleBookmark={handleToggleBookmark}
        onArchiveSession={handleArchiveSession}
        onDeleteSession={handleDeleteSession}
        onBulkDeleteSessions={handleBulkDeleteSessions}
        onMoveSessionToWorkspace={handleMoveSessionToWorkspace}
        onOpenSettings={() => {
          setSettingsInitialSection("harness");
          setSettingsOpen(true);
        }}
        onClearSearch={() => setSearchQuery("")}
        onNewSessionInWorkspace={(wsId) => {
          handleChangeWorkspace(wsId);
          void handleNewSession(wsId);
        }}
        onAddProject={() => void handleAddProject()}
        onOpenProjectSettings={(ws) => {
          handleChangeWorkspace(ws.workspace_id);
          setSettingsInitialSection("projects");
          setSettingsOpen(true);
        }}
        onOpenInExplorer={(ws) => {
          void fetch("/api/v1/workspace/open-explorer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ workspace_id: ws.workspace_id, path: ws.repo_path }),
          }).catch(() => {});
        }}
        aiTeam={aiTeam}
        availableStarterCount={availableStarterCount}
        autonomyMode={autonomyMode}
        onOpenOnboarding={() => setOnboardingOpen(true)}
        onOpenRoster={() => setRosterOpen(true)}
        onOpenServiceModels={() => setServiceModelsOpen(true)}
        onAddStarter4={() => void handleAddStarter4()}
        onMentionAgent={handleMentionAgent}
        onToggleAutonomy={() => void handleToggleAutonomy()}
      />

      {/* Drag Resize Handle: Sidebar <-> Center */}
      {desktopSidebarOpen && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để chỉnh độ rộng Sidebar"
          title="Kéo để chỉnh độ rộng Sidebar (nhấp đúp để đặt lại)"
          data-testid="resize-handle-sidebar"
          onPointerDown={startResizeSidebar}
          onDoubleClick={() => {
            setSidebarWidth(252);
            try {
              window.localStorage.setItem("ronsho.ws.sidebarWidth", "252");
            } catch {
              // ignore
            }
          }}
          className="hidden lg:flex items-center justify-center w-2 -ml-1 h-full cursor-col-resize shrink-0 bg-transparent hover:bg-[#FF790F]/35 active:bg-[#FF790F]/70 transition-colors z-30 touch-none select-none group"
        >
          <span className="w-[2px] h-10 rounded-full bg-transparent group-hover:bg-[#FF790F]/80 transition-colors pointer-events-none" />
        </div>
      )}

      {/* COLUMN 2: Center Unobstructed Main Area */}
      <div className="flex-1 min-w-0 h-full flex flex-col bg-[#080A09]">
        {/* Top Slim Bar (Desktop Sovereign Header + Slim Native Mobile Header) */}
        <TopBar
          harnessMode={harnessMode}
          resolvedBaseUrl={resolvedBaseUrl}
          workspaces={workspaces}
          activeWorkspaceId={activeWorkspaceId}
          activeBranch={activeBranch}
          sidebarOpen={isDesktopViewport ? desktopSidebarOpen : mobileSidebarOpen}
          inspectorOpen={
            isDesktopViewport ? desktopInspectorOpen : mobileInspectorOpen
          }
          diffTotals={diffTotals}
          changesTabActive={inspectorTab === "changes"}
          activeSessionId={activeSession?.session_id}
          activeSessionTitle={activeSession?.title}
          activeSessionPinned={Boolean(activeSession?.saved)}
          hasActiveSession={Boolean(activeSession)}
          contextBreadcrumb={activeNav === "pipeline-chat" ? { primary: activePipelineName || "Pipeline", secondary: activePipelineSessionTitle || undefined } : null}
          latestAssistantMessage={
            [...messages].reverse().find((m) => m.role === "assistant") ?? null
          }
          isDarkTheme={
            preferences.themeMode === "dark" ||
            (preferences.themeMode === "system" &&
              (typeof window === "undefined" ||
                window.matchMedia("(prefers-color-scheme: dark)").matches))
          }
          onToggleTheme={() => {
            const currentlyDark =
              preferences.themeMode === "dark" ||
              (preferences.themeMode === "system" &&
                (typeof window === "undefined" ||
                  window.matchMedia("(prefers-color-scheme: dark)").matches));
            const nextPrefs: WorkspacePreferences = {
              ...preferences,
              themeMode: currentlyDark ? "light" : "dark",
              theme: currentlyDark ? "swiss-print" : "obsidian",
            };
            setPreferences(nextPrefs);
            applyAppearanceToDocument(nextPrefs);
          }}
          mobileTitle={mobileHeaderTitle}
          mobileCanGoBack={mobileCanGoBack}
          onMobileBack={handleMobileBack}
          onMobileOpenSettings={() => {
            setSettingsInitialSection("harness");
            setSettingsOpen(true);
          }}
          onToggleSidebar={() => {
            if (!isDesktopViewport) {
              setMobileSidebarOpen((prev) => !prev);
            } else {
              setDesktopSidebarOpen((prev) => {
                const next = !prev;
                try {
                  window.localStorage.setItem("ronsho.ws.desktopSidebarOpen", next ? "1" : "0");
                } catch {
                  // ignore
                }
                return next;
              });
            }
          }}
          onToggleInspector={() => {
            if (!isDesktopViewport) {
              setMobileInspectorOpen((prev) => !prev);
            } else {
              setDesktopInspectorOpen((prev) => !prev);
            }
          }}
          onOpenChanges={handleOpenChanges}
          onChangeWorkspace={handleChangeWorkspace}
          onChangeBranch={(branch) => void handleChangeBranch(branch)}
          onRenameActiveSession={(nextTitle) => {
            if (!activeSession) return;
            const trimmed = nextTitle.trim();
            if (trimmed && trimmed !== activeSession.title) {
              void handleRenameSession(activeSession.session_id, trimmed);
            }
          }}
          onTogglePinActiveSession={() => {
            if (activeSession) void handleToggleBookmark(activeSession);
          }}
          onOpenRemoteControl={() => {
            setSettingsInitialSection("remote");
            setSettingsOpen(true);
          }}
          onCopyActiveChatId={() => {
            if (!activeSession) return;
            void navigator.clipboard?.writeText(activeSession.session_id);
          }}
          onCopyActiveWorkspace={() => {
            const wsInfo = activeWorkspace
              ? `${activeWorkspace.name} (${activeWorkspace.repo_path}) [${activeBranch}]`
              : `${activeWorkspaceId} [${activeBranch}]`;
            void navigator.clipboard?.writeText(wsInfo);
          }}
          onCopyActiveTranscript={() => {
            if (!activeSession) return;
            const headerLines = [
              `# ${activeSession.title}`,
              `- **Chat ID:** \`${activeSession.session_id}\``,
              `- **Workspace:** ${activeWorkspace ? `${activeWorkspace.name} (\`${activeWorkspace.repo_path}\`)` : activeWorkspaceId}`,
              `- **Branch:** \`${activeBranch}\``,
              ...(activeSession.auto_summary
                ? [`- **Tóm tắt tự động:** ${activeSession.auto_summary}`]
                : []),
              "",
            ];
            const body = messages
              .map((m) => `## ${m.role === "user" ? "Ron" : "AI"}\n\n${m.content}`)
              .join("\n\n---\n\n");
            void navigator.clipboard?.writeText(`${headerLines.join("\n")}\n${body}`.trim());
          }}
          onDownloadActiveMarkdown={() => {
            if (!activeSession) return;
            const headerLines = [
              `# ${activeSession.title}`,
              `- **Chat ID:** \`${activeSession.session_id}\``,
              `- **Workspace:** ${activeWorkspace ? `${activeWorkspace.name} (\`${activeWorkspace.repo_path}\`)` : activeWorkspaceId}`,
              `- **Branch:** \`${activeBranch}\``,
              ...(activeSession.auto_summary
                ? [`- **Tóm tắt tự động:** ${activeSession.auto_summary}`]
                : []),
              "",
            ];
            const body = messages
              .map((m) => `## ${m.role === "user" ? "Ron" : "AI"}\n\n${m.content}`)
              .join("\n\n---\n\n");
            const markdown = `${headerLines.join("\n")}\n${body}`.trim() + "\n";
            const slug = (activeSession.title || "session")
              .toLowerCase()
              .replace(/[^a-z0-9]+/gi, "-")
              .replace(/^-+|-+$/g, "")
              .slice(0, 40) || "session";
            const filename = `${slug}-${activeSession.session_id.slice(0, 8)}.md`;
            const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
          onNewSession={() => void handleNewSession()}
          onOpenLiveVoice={() => setLiveVoiceOpen(true)}
        />
        <Unified3DomainBridgeBar
          activeNav={activeNav}
          onSelectNav={(nav) => setActiveNav(nav)}
          onOpenSettings={() => {
            setSettingsInitialSection("harness");
            setSettingsOpen(true);
          }}
        />

        {/* Inline Error Banner */}
        {errorBanner && (
          <div
            role="alert"
            className="mx-4 mt-2.5 rounded-lg border border-[#7F1D1D] bg-[#220E0E] px-3.5 py-2 flex items-center justify-between gap-3 text-xs text-[#FCA5A5]"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{errorBanner}</span>
            </span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss error"
              className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-[#3A1616] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Center View */}
        <main className="flex-1 min-h-0 flex flex-col">
          {!isDesktopViewport ? (
            mobileSubView ? (
              <Suspense fallback={<div className="p-6 text-xs text-[#767676]">Đang tải…</div>}>
                {renderSectionView(mobileSubView)}
              </Suspense>
            ) : mobileTab !== "home" ? (
              <Suspense fallback={<div className="p-6 text-xs text-[#767676]">Đang tải…</div>}>
                {renderSectionView(mobileTab as PrimaryNavView)}
              </Suspense>
            ) : (
              renderChatSurface()
            )
          ) : activeNav === "chat" ? (
            renderChatSurface()
          ) : (
            <Suspense fallback={<div className="p-6 text-xs text-[#767676]">Đang tải…</div>}>
              {renderSectionView(activeNav)}
            </Suspense>
          )}
        </main>

        {/* GPT-Style 3-Tab (+ Pinned) Mobile Bottom Bar (< lg only) */}
        <MobileBottomNav
          activeTab={mobileTab}
          pinnedHubs={pinnedHubs}
          pendingAlertsCount={pendingAlertsCount}
          onSelectTab={(tab) => {
            if (tab === "arsenal") setArsenalInitialTab(undefined);
            setMobileSubView(null);
            setMobileTab(tab);
          }}
        />
      </div>

      {/* Drag Resize Handle: Center <-> Right Inspector */}
      {desktopInspectorOpen && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để chỉnh độ rộng Inspector"
          title="Kéo để chỉnh độ rộng Inspector (nhấp đúp để đặt lại)"
          data-testid="resize-handle-inspector"
          onPointerDown={startResizeInspector}
          onDoubleClick={() => {
            setInspectorWidth(340);
            try {
              window.localStorage.setItem("ronsho.ws.inspectorWidth", "340");
            } catch {
              // ignore
            }
          }}
          className="hidden lg:flex items-center justify-center w-2 -mr-1 h-full cursor-col-resize shrink-0 bg-transparent hover:bg-[#FF790F]/35 active:bg-[#FF790F]/70 transition-colors z-30 touch-none select-none group"
        >
          <span className="w-[2px] h-10 rounded-full bg-transparent group-hover:bg-[#FF790F]/80 transition-colors pointer-events-none" />
        </div>
      )}

      {/* COLUMN 3: Collapsible Tabbed Right Inspector Panel (Inspector, Changes, Artifact, Sources, Terminal, Work & Memory, Browser) */}
      <RightInspector
        desktopOpen={desktopInspectorOpen}
        widthPx={inspectorWidth}
        mobileOpen={mobileInspectorOpen}
        onCloseMobile={() => setMobileInspectorOpen(false)}
        activeTab={inspectorTab}
        onSelectTab={setInspectorTab}
        activeSession={activeSession}
        activeWorkspace={activeWorkspace}
        activeEpoch={activeEpoch}
        activeClientRunId={activeClientRunId}
        activeServerRunId={activeServerRunId}
        quotaStatus={quotaStatus}
        harnessMode={harnessMode}
        resolvedBaseUrl={resolvedBaseUrl}
        liveModifiedFiles={
          harnessMode === "live" ? liveModifiedFiles ?? [] : undefined
        }
        activityLog={activityLog}
        backgroundTasks={backgroundTasks}
        uploads={uploads}
        skillsUsed={skillsUsed}
        plugins={plugins}
        sessionSources={sessionSources}
        highlightedSourceTitle={highlightedSourceTitle}
        onTogglePlugin={handleTogglePlugin}
        onInsertFileMention={handleInsertFileMention}
        onRemoveUpload={handleRemoveUpload}
        onTriggerUploadPicker={() => fileInputRef.current?.click()}
        onAskAiToEditArtifact={handleAskAiToEditArtifact}
        onPickDesignElement={handlePickDesignElement}
      />

      {/* COLUMN 4: Discord-style Desktop Active Now Panel (hidden by default; opens only when explicitly enabled or when tasks are actively running) */}
      <Suspense fallback={null}>
        <DiscordActiveNowPanel
          visible={
            isDesktopViewport &&
            !desktopInspectorOpen &&
            (activeNowOpen ||
              backgroundTasks.some((t) => t.status === "RUNNING"))
          }
          backgroundTasks={backgroundTasks}
          pendingAlertsCount={pendingAlertsCount}
          onOpenAutomations={() => setActiveNav("automations")}
          onClose={() => setActiveNowOpen(false)}
        />
      </Suspense>

      {/* Native Mobile Bottom Sheet: Run on, Branch, Room, Thinking, Focus & Context */}
      <MobileBottomSheet
        open={mobileContextSheetOpen}
        title="Run on & Context"
        subtitle="Workspace target, git branch, reasoning & token budget"
        onClose={() => setMobileContextSheetOpen(false)}
      >
        <div className="space-y-5">
          {/* 1. Workspace Target (Run on) */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#82877D] px-0.5">
              Run on workspace
            </div>
            <div className="rounded-2xl border border-[#252824] bg-[#161917] divide-y divide-[#222522] overflow-hidden">
              {workspaces.map((ws) => {
                const selected = ws.workspace_id === activeWorkspaceId;
                return (
                  <button
                    key={ws.workspace_id}
                    type="button"
                    onClick={() => handleChangeWorkspace(ws.workspace_id)}
                    className={`w-full px-3.5 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                      selected ? "bg-[#1D211E]" : "active:bg-[#1A1C1A]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FolderGit2
                        className={`w-4 h-4 shrink-0 ${
                          selected ? "text-[#FF790F]" : "text-[#82877D]"
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#F3EEDF] truncate">
                          {ws.name}
                        </div>
                        <div className="text-[11px] font-mono text-[#82877D] truncate">
                          {ws.repo_path}
                        </div>
                      </div>
                    </div>
                    {selected && (
                      <Check className="w-4 h-4 text-[#FF790F] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Git Branch */}
          {activeWorkspace && activeWorkspace.branches.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#82877D] px-0.5 inline-flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Git branch</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeWorkspace.branches.map((branch) => {
                  const selected = branch === activeBranch;
                  return (
                    <button
                      key={branch}
                      type="button"
                      onClick={() => void handleChangeBranch(branch)}
                      className={`h-8 px-3 rounded-xl border text-xs font-mono transition-colors ${
                        selected
                          ? "bg-[#24160B] border-[#FF790F]/60 text-[#FF790F]"
                          : "bg-[#161917] border-[#252824] text-[#A8ACA3]"
                      }`}
                    >
                      {branch}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Conversation Mode: 1-on-1 vs Bot Room */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#82877D] px-0.5">
              Conversation room
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#161917] border border-[#252824]">
              <button
                type="button"
                onClick={() => setChatMode("session")}
                className={`h-9 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                  chatMode === "session"
                    ? "bg-[#222622] text-[#F3EEDF]"
                    : "text-[#82877D]"
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>1-on-1 Session</span>
              </button>
              <button
                type="button"
                onClick={() => setChatMode("room")}
                className={`h-9 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                  chatMode === "room"
                    ? "bg-[#24160B] text-[#FF790F]"
                    : "text-[#82877D]"
                }`}
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Bot Room</span>
              </button>
            </div>
          </div>

          {/* 4. Thinking Budget & Focus Mode */}
          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#82877D] px-0.5 inline-flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Thinking budget</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#161917] border border-[#252824]">
                {(
                  [
                    { id: "off", label: "Off" },
                    { id: "low", label: "Low" },
                    { id: "medium", label: "Med" },
                    { id: "high", label: "High" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThinkingBudget(opt.id)}
                    className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                      thinkingBudget === opt.id
                        ? "bg-[#222622] text-[#F3EEDF]"
                        : "text-[#82877D]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#82877D] px-0.5 inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Focus source</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#161917] border border-[#252824]">
                {(
                  [
                    { id: "internal", label: "Internal" },
                    { id: "web", label: "Web" },
                    { id: "hybrid", label: "Hybrid" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFocusMode(opt.id)}
                    className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                      focusMode === opt.id
                        ? "bg-[#164E3F]/50 text-[#87C9AB]"
                        : "text-[#82877D]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 5. Session Cost, Context Window & /compact */}
          <div className="rounded-2xl border border-[#252824] bg-[#161917] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="text-[#87C9AB] font-semibold">
                  {sessionTelemetry.costDisplay}
                </span>
                <span className="text-[#30332E]">·</span>
                <span className="text-[#F3EEDF] tabular-nums">
                  {sessionTelemetry.contextPct}% context
                </span>
              </div>
              <div className="mt-0.5 text-[11px] font-mono text-[#82877D] tabular-nums">
                ~{sessionTelemetry.estimatedTokens.toLocaleString()} /{" "}
                {sessionTelemetry.contextLimit.toLocaleString()} tokens
              </div>
            </div>

            <button
              type="button"
              onClick={handleCompactContext}
              className={`h-8 px-3 rounded-xl border text-xs font-mono inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                compactedRecently
                  ? "bg-[#164E3F]/50 border-[#87C9AB]/50 text-[#87C9AB]"
                  : "bg-[#101211] border-[#30332E] text-[#DFDCD0]"
              }`}
            >
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{compactedRecently ? "Compacted" : "/compact"}</span>
            </button>
          </div>
        </div>
      </MobileBottomSheet>

      {/* 2-Column Split-Pane Settings Center Modal (lazy-loaded on open) */}
      <Suspense fallback={null}>
        {settingsOpen && (
          <SettingsModal
            open={settingsOpen}
            initialSection={settingsInitialSection}
            onClose={() => setSettingsOpen(false)}
            harnessMode={harnessMode}
            rawBaseUrl={rawBaseUrl}
            quotaStatus={quotaStatus}
            activeEpoch={activeEpoch}
            workspaces={workspaces}
            sessions={sessions}
            plugins={plugins}
            preferences={preferences}
            onTogglePlugin={handleTogglePlugin}
            onUpdateWorkspaceBranch={handleUpdateWorkspaceBranch}
            onAddWorkspace={handleAddWorkspace}
            onCloneWorkspace={handleCloneWorkspace}
            onDeleteWorkspace={handleDeleteWorkspace}
            onPreviewAppearance={applyAppearanceToDocument}
            onApplySettings={handleApplySettings}
            onDispatchApprovedPrompt={(upgradePrompt) => {
              setSettingsOpen(false);
              setActiveNav("chat");
              setMode("build");
              void handleSubmit(upgradePrompt, "build");
            }}
          />
        )}

        {/* Global Ctrl+K Command Palette Modal */}
        {commandPaletteOpen && (
          <CommandPaletteModal
            open={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
            items={commandPaletteItems}
            onSelectItem={handleSelectCommandPaletteItem}
            onSelectSystemFile={(relPath) => {
              setActiveNav("chat");
              setPrompt((prev) => `${prev ? prev.trimEnd() + " " : ""}@${relPath} `);
            }}
          />
        )}

        {/* Wave 3A: 3-Step Onboarding Wizard (USER.md / SOUL.md / Add 4) */}
        {onboardingOpen && (
          <OnboardingWizardModal
            open={onboardingOpen}
            onClose={() => setOnboardingOpen(false)}
            onCompleted={(st) => {
              setAutonomyMode(st.autonomy_mode === "auto" ? "auto" : "manual");
              refreshRoster();
            }}
            onRosterChanged={refreshRoster}
          />
        )}

        {/* Wave 3A: Grokbot Chief of Staff & AI Employee Roster Modal */}
        {rosterOpen && (
          <AgentRosterModal
            open={rosterOpen}
            agents={aiTeam}
            availableStarterCount={availableStarterCount}
            models={models}
            onClose={() => setRosterOpen(false)}
            onRefresh={refreshRoster}
            onMentionAgent={handleMentionAgent}
          />
        )}

        {/* Wave 3C: Role-Based Service Models & Memory Aggressiveness Modal */}
        {serviceModelsOpen && (
          <ServiceModelsModal
            open={serviceModelsOpen}
            models={models}
            onClose={() => setServiceModelsOpen(false)}
          />
        )}

        {/* Live Voice Studio Modal (Google AI Studio-style LLM Model Selector + 2-way Voice Loop) */}
        {liveVoiceOpen && (
          <LiveVoiceModal
            open={liveVoiceOpen}
            onClose={() => setLiveVoiceOpen(false)}
            models={models}
            modelId={modelId}
            onModelChange={(next) => void handleModelChange(next)}
            messages={messages}
            isRunning={isRunning}
            onSendPrompt={(text) => {
              setActiveNav("chat");
              void handleSubmit(text);
            }}
            onStopRun={handleStop}
          />
        )}

        <CreateProjectModal
          open={createProjectModalOpen}
          onClose={() => setCreateProjectModalOpen(false)}
          onCreated={(created) => {
            setWorkspaces((prev) => {
              const exists = prev.some((w) => w.workspace_id === created.workspace_id);
              return exists
                ? prev.map((w) => (w.workspace_id === created.workspace_id ? created : w))
                : [...prev, created];
            });
            setActiveWorkspaceId(created.workspace_id);
            setActiveBranch(created.default_branch || "main");
            logActivity("POST", "/workspaces", `created project "${created.name}"`);
          }}
        />
      </Suspense>

      {pendingDeleteSessions && pendingDeleteSessions.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="confirm-delete-modal"
          onClick={() => !deletingSessions && setPendingDeleteSessions(null)}
          onKeyDown={(e) => e.key === "Escape" && !deletingSessions && setPendingDeleteSessions(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 dark:bg-black/75 p-4 backdrop-blur-[2px]"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl border border-[#D8D6CE] dark:border-[#2E302C] bg-[#FAF9F6] dark:bg-[#141615] text-[#1F2320] dark:text-[#F3EEDF] p-5 shadow-2xl space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold">
                {pendingDeleteSessions.length === 1 ? "Xóa cuộc trò chuyện?" : `Xóa ${pendingDeleteSessions.length} cuộc trò chuyện đã chọn?`}
              </h3>
              <p className="text-xs text-[#5C6159] dark:text-[#9EA49B]">
                {pendingDeleteSessions.length === 1 ? `Phiên "${pendingDeleteSessions[0].title}" sẽ bị xóa vĩnh viễn.` : "Các phiên đã chọn sẽ bị xóa vĩnh viễn và không thể hoàn tác."}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button type="button" data-testid="confirm-delete-cancel-btn" disabled={deletingSessions} onClick={() => setPendingDeleteSessions(null)} className="h-8 px-3.5 rounded-lg border border-[#DCD9CE] dark:border-[#2E312E] text-xs font-medium text-[#5C6159] dark:text-[#A8ACA3] hover:bg-[#ECEAE2] dark:hover:bg-[#1E211E]">
                Hủy
              </button>
              <button type="button" data-testid="confirm-delete-submit-btn" disabled={deletingSessions} onClick={() => void confirmDeletePendingSessions()} className="h-8 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold disabled:opacity-60">
                {deletingSessions ? "Đang xóa..." : pendingDeleteSessions.length === 1 ? "Xóa" : `Xóa (${pendingDeleteSessions.length})`}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
