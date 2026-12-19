import type { SovereignMode, ThinkingBudget } from "../../contracts/harness";

export type SettingsSectionId =
  | "harness"
  | "remote"
  | "appearance"
  | "shortcuts"
  | "self-upgrade"
  | "changelog"
  | "providers"
  | "local-server"
  | "agent-behavior"
  | "five-layers"
  | "memory"
  | "projects"
  | "plugins"
  | "browser";

export type SettingsGroupId = "GENERAL" | "AI & HARNESS" | "WORKSPACES";

export interface SettingsNavItem {
  id: SettingsSectionId;
  group: SettingsGroupId;
  label: string;
  subtitle: string;
  keywords: string[];
  isMock?: boolean;
  movedToMore?: boolean;
}

export const SETTINGS_GROUPS: SettingsGroupId[] = [
  "GENERAL",
  "AI & HARNESS",
  "WORKSPACES",
];

export const SETTINGS_NAV_ITEMS: SettingsNavItem[] = [
  {
    id: "harness",
    group: "GENERAL",
    label: "Harness & Connection",
    subtitle: "Headless transport mode, endpoint URL, AIOS.db ledger, and build info",
    keywords: ["mock", "live", "vite_harness_base_url", "aios.db", "endpoint", "version"],
  },
  {
    id: "remote",
    group: "GENERAL",
    label: "Remote & Mobile",
    subtitle: "Tailscale Remote Control, device identity, and mobile QR pairing",
    keywords: ["tailscale", "mobile", "qr", "url", "device", "remote"],
  },
  {
    id: "appearance",
    group: "GENERAL",
    label: "Appearance",
    subtitle: "Theme palette and workspace layout density",
    keywords: ["dark", "obsidian", "light", "swiss", "print", "compact", "density", "theme"],
  },
  {
    id: "shortcuts",
    group: "GENERAL",
    label: "Shortcuts & Notifications",
    subtitle: "Keyboard bindings and run/quota notification alerts",
    keywords: ["keyboard", "hotkey", "alerts", "chime", "notifications", "cmd+k"],
  },
  {
    id: "self-upgrade",
    group: "GENERAL",
    label: "Tự cường hóa kiến trúc",
    subtitle: "Tự cường hóa kiến trúc vận hành — tự quét app, đề xuất nâng cấp và duyệt thi công",
    keywords: ["tu cuong hoa", "self-upgrade", "radar", "scan", "mock", "nâng cấp", "kiến trúc"],
  },
  {
    id: "changelog",
    group: "GENERAL",
    label: "Upgrade Changelog",
    subtitle: "Step-by-step upgrade log & feature release history",
    keywords: ["changelog", "upgrade", "version", "release", "history", "nâng cấp", "nhật ký"],
  },
  {
    id: "providers",
    group: "AI & HARNESS",
    label: "AI Providers",
    subtitle: "4-pool quota health, reset timers, masked daemon env status, and custom gateways",
    keywords: ["gemini", "openrouter", "groq", "cerebras", "custom gateway", "quota", "pool"],
  },
  {
    id: "local-server",
    group: "AI & HARNESS",
    label: "Local Model Server",
    subtitle: "Ollama / LM Studio endpoint verification and offline fallback model",
    keywords: ["ollama", "lm studio", "local", "offline", "deepseek", "fallback", "test connection"],
  },
  {
    id: "agent-behavior",
    group: "AI & HARNESS",
    label: "Agent Behavior",
    subtitle: "Default mode, thinking budget, /compact auto-compaction, and Approval Gate guardrails",
    keywords: ["mode", "thinking", "budget", "compact", "compaction", "approval", "guardrails"],
    movedToMore: true,
  },
  {
    id: "five-layers",
    group: "AI & HARNESS",
    label: "5-Layer AI Engineering",
    subtitle: "5 tầng định hướng tư duy: Prompt · Context · Harness · Loop · Graph",
    keywords: ["5 layer", "5 tầng", "prompt", "context", "harness", "loop", "graph", "summarize", "memory"],
    movedToMore: true,
  },
  {
    id: "memory",
    group: "AI & HARNESS",
    label: "Memory & Instructions",
    subtitle: "3-Layer Memory (Soul · User Auto-Learn · Context & Linked Local/Drive Sources)",
    keywords: ["captain ron", "preferences", "memory", "wave 1b", "cross-session"],
    movedToMore: true,
  },
  {
    id: "projects",
    group: "WORKSPACES",
    label: "Projects",
    subtitle: "Registered workspaces, repository paths, and default execution branches",
    keywords: ["ronsho-aios", "control hub", "personal ops", "repo", "branch"],
  },
  {
    id: "plugins",
    group: "WORKSPACES",
    label: "Plugins & MCP",
    subtitle: "Lazy-loaded Model Context Protocol servers and transport switches",
    keywords: ["mcp", "plugins", "tools", "stdio", "sse"],
  },
  {
    id: "browser",
    group: "WORKSPACES",
    label: "Browser",
    subtitle: "Headless Playwright inspection and Design Mode preview settings",
    keywords: ["playwright", "headless", "design mode", "viewport", "preview"],
  },
];

export type AppearanceTheme = "obsidian" | "swiss-print";
export type ThemeMode = "system" | "light" | "dark";
export type ContrastLevel = "default" | "strong";
export type FontFamilyChoice = "system" | "inter" | "google-sans";
export type FontSizePx = 13 | 14 | 15 | 16;
export type ConversationStepsMode = "default" | "verbose";
export type InterfaceLayoutMode = "knowledge" | "engineering";
export type SendKeyMode = "enter" | "ctrl+enter";
export type QueuedMessageMode = "queue" | "immediate";

export interface ThemePaletteColors {
  background: string;
  foreground: string;
  accent: string;
}

export interface ThemePresetDefinition {
  id: string;
  label: string;
  colors: ThemePaletteColors;
}

export const DARK_THEME_PRESETS: ThemePresetDefinition[] = [
  { id: "obsidian", label: "RON-SHO Obsidian", colors: { background: "#080A09", foreground: "#F3EEDF", accent: "#FF790F" } },
  { id: "legacy-dark", label: "Legacy Dark", colors: { background: "#101010", foreground: "#CCCCCC", accent: "#007ACC" } },
  { id: "catppuccin", label: "Catppuccin", colors: { background: "#1E1E2E", foreground: "#CDD6F4", accent: "#89B4FA" } },
  { id: "dracula", label: "Dracula", colors: { background: "#282A36", foreground: "#F8F8F2", accent: "#BD93F9" } },
  { id: "everforest", label: "Everforest", colors: { background: "#2D353B", foreground: "#D3C6AA", accent: "#A7C080" } },
  { id: "gruvbox-material", label: "Gruvbox Material", colors: { background: "#282828", foreground: "#D4BE98", accent: "#E78A4E" } },
  { id: "monokai", label: "Monokai", colors: { background: "#272822", foreground: "#F8F8F2", accent: "#F92672" } },
  { id: "nord", label: "Nord", colors: { background: "#2E3440", foreground: "#ECEFF4", accent: "#88C0D0" } },
  { id: "one-dark-pro", label: "One Dark Pro", colors: { background: "#282C34", foreground: "#ABB2BF", accent: "#61AFEF" } },
  { id: "tokyo-night", label: "Tokyo Night", colors: { background: "#1A1B26", foreground: "#C0CAF5", accent: "#7AA2F7" } },
  { id: "solarized-dark", label: "Solarized Dark", colors: { background: "#002B36", foreground: "#93A1A1", accent: "#268BD2" } },
  { id: "vesper", label: "Vesper", colors: { background: "#101010", foreground: "#FFFFFF", accent: "#FFC799" } },
];

export const LIGHT_THEME_PRESETS: ThemePresetDefinition[] = [
  { id: "swiss-print", label: "Swiss Print", colors: { background: "#F4F2EC", foreground: "#111312", accent: "#FF790F" } },
  { id: "default-light", label: "Default Light", colors: { background: "#FFFFFF", foreground: "#181818", accent: "#2563EB" } },
  { id: "catppuccin-latte", label: "Catppuccin Latte", colors: { background: "#EFF1F5", foreground: "#4C4F69", accent: "#1E66F5" } },
  { id: "everforest-light", label: "Everforest Light", colors: { background: "#FDF6E3", foreground: "#5C6A72", accent: "#8DA101" } },
  { id: "gruvbox-light", label: "Gruvbox Light", colors: { background: "#FBF1C7", foreground: "#3C3836", accent: "#D65D0E" } },
  { id: "one-light", label: "One Light", colors: { background: "#FAFAFA", foreground: "#383A42", accent: "#4078F2" } },
  { id: "solarized-light", label: "Solarized Light", colors: { background: "#FDF6E3", foreground: "#657B83", accent: "#268BD2" } },
];

export const FONT_FAMILY_OPTIONS: Array<{
  id: FontFamilyChoice;
  label: string;
  cssValue: string;
}> = [
  { id: "system", label: "System UI", cssValue: '"DM Sans", ui-sans-serif, system-ui, -apple-system, sans-serif' },
  { id: "inter", label: "Inter", cssValue: '"Inter", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif' },
  { id: "google-sans", label: "Google Sans", cssValue: '"Google Sans", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif' },
];

export interface CustomGatewayProvider {
  id: string;
  name: string;
  endpointUrl: string;
  envVarName: string;
  resetWindow: string;
  remainingPct: number;
}

export interface MemoryPreferenceItem {
  id: string;
  text: string;
  scope: "Global" | "Code" | "Ops";
  addedAt: string;
}

export interface FiveLayerEngineeringConfig {
  enabled: boolean;
  prompt: {
    role: string;
    tone: string;
    outputFormat: string;
    constraints: string;
  };
  context: {
    historyWindow: number;
    autoSummarize: boolean;
    selfManifestEnabled: boolean;
    pinnedContextRules: string;
  };
  harness: {
    enforceGp07: boolean;
    policyRules: string;
  };
  loop: {
    enabled: boolean;
    maxIterations: number;
    stopCriteria: string;
  };
  graph: {
    enabled: boolean;
    pipelineStages: string;
    checkpointEachStage: boolean;
  };
}

export const DEFAULT_FIVE_LAYERS: FiveLayerEngineeringConfig = {
  enabled: true,
  prompt: {
    role: "RON-SHO AI Collaborator & Systems Architect",
    tone: "Tự nhiên, thẳng thắn, xưng em - gọi anh, đi thẳng vào giải pháp",
    outputFormat: "Cấu trúc rõ ràng, ưu tiên bảng/bullet gọn khi so sánh, không lan man",
    constraints: "Không bịa số liệu/ID, báo trung thực khi chưa kiểm chứng",
  },
  context: {
    historyWindow: 20,
    autoSummarize: true,
    selfManifestEnabled: true,
    pinnedContextRules: "Chỉ nạp file/ngữ cảnh liên quan thay vì đổ toàn bộ log thô",
  },
  harness: {
    enforceGp07: true,
    policyRules: "Tuân thủ AGENTS.md, sandbox an toàn, GP-07 (Builder != Verifier)",
  },
  loop: {
    enabled: true,
    maxIterations: 5,
    stopCriteria: "Dừng ngay khi pass test/build và xác minh thực tế đạt chuẩn",
  },
  graph: {
    enabled: true,
    pipelineStages: "Plan -> Build -> Verify -> Report",
    checkpointEachStage: true,
  },
};

export interface WorkspacePreferences {
  // General & Layout (Group A)
  interfaceLayout: InterfaceLayoutMode;
  sendKey: SendKeyMode;
  queuedMessageMode: QueuedMessageMode;
  // Remote & Mobile
  tailscaleEnabled: boolean;
  deviceName: string;
  // Appearance (Group B)
  theme: AppearanceTheme;
  themeMode: ThemeMode;
  contrast: ContrastLevel;
  fontFamily: FontFamilyChoice;
  fontSizePx: FontSizePx;
  conversationSteps: ConversationStepsMode;
  darkPreset: string;
  lightPreset: string;
  customDarkColors: ThemePaletteColors;
  customLightColors: ThemePaletteColors;
  compactDensity: boolean;
  // Shortcuts & Notifications
  notifyRunComplete: boolean;
  notifyQuotaFailover: boolean;
  notifyBackgroundTask: boolean;
  // AI Providers (custom gateways added by user)
  customProviders: CustomGatewayProvider[];
  // Local Model Server
  localServerUrl: string;
  localFallbackModel: string;
  // Agent Behavior
  defaultMode: SovereignMode;
  defaultThinkingBudget: ThinkingBudget;
  compactThresholdPct: number;
  approvalGateEnabled: boolean;
  // 5-Layer AI Engineering (Prompt -> Context -> Harness -> Loop -> Graph)
  fiveLayers: FiveLayerEngineeringConfig;
  // Personal Memory
  memories: MemoryPreferenceItem[];
  // Browser
  playwrightHeadlessEnabled: boolean;
  designModePreview: boolean;
  browserDefaultViewport: "desktop" | "mobile";
}

export const DEFAULT_WORKSPACE_PREFERENCES: WorkspacePreferences = {
  interfaceLayout: "engineering",
  sendKey: "enter",
  queuedMessageMode: "queue",
  tailscaleEnabled: true,
  deviceName: "ronaios.tailf358c7.ts.net:8452",
  theme: "swiss-print",
  themeMode: "light",
  contrast: "default",
  fontFamily: "system",
  fontSizePx: 14,
  conversationSteps: "default",
  darkPreset: "obsidian",
  lightPreset: "swiss-print",
  customDarkColors: { background: "#080A09", foreground: "#F3EEDF", accent: "#FF790F" },
  customLightColors: { background: "#F4F2EC", foreground: "#111312", accent: "#FF790F" },
  compactDensity: false,
  notifyRunComplete: true,
  notifyQuotaFailover: true,
  notifyBackgroundTask: false,
  customProviders: [
    {
      id: "gw-custom-1",
      name: "Custom Gateway",
      endpointUrl: "http://127.0.0.1:8791/v1/proxy",
      envVarName: "RONSHO_CUSTOM_GATEWAY_KEY",
      resetWindow: "Unmetered / Proxy",
      remainingPct: 100,
    },
  ],
  localServerUrl: "http://127.0.0.1:11434",
  localFallbackModel: "local/deepseek-r1-8b",
  defaultMode: "ask",
  defaultThinkingBudget: "medium",
  compactThresholdPct: 80,
  approvalGateEnabled: true,
  fiveLayers: DEFAULT_FIVE_LAYERS,
  memories: [
    {
      id: "mem-1",
      text: "Enforce strict headless HarnessClient boundaries — never import LLM SDKs in frontend bundles.",
      scope: "Code",
      addedAt: "Wave 1A",
    },
    {
      id: "mem-2",
      text: "Always keep X-Accel-Buffering: no and 15s : keep-alive comments intact for Tailscale mobile SSE.",
      scope: "Ops",
      addedAt: "Wave 1A",
    },
    {
      id: "mem-3",
      text: "Prefer concise, tabular technical responses and Plan mode before multi-file edits.",
      scope: "Global",
      addedAt: "Wave 1A",
    },
  ],
  playwrightHeadlessEnabled: true,
  designModePreview: false,
  browserDefaultViewport: "desktop",
};
