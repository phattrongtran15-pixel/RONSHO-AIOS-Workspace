import {
  enforceDisc200,
  normalizeDiscOrder,
  resolveDisc16,
  type DiscAxis,
} from "./disc16Engine";
import {
  deriveHexagonFromDisc,
  type AccessorySlotId,
  type HexagonScores,
  type SpeciesFamilyId,
  type WardrobeCollectionId,
} from "../data/agentCatalogX100";

export type FontStyleId = "sans" | "serif" | "mono" | "rounded";
export type BgPatternId = "none" | "glow" | "dots" | "aurora";
export type DiscKey = "D" | "I" | "S" | "C";
export type ArchStyleId = "linear" | "discord" | "airy" | "glass" | "cozy";

export const ARCH_STYLE_PRESETS: Array<{ id: ArchStyleId; name: string; desc: string }> = [
  { id: "linear", name: "Linear Pro", desc: "Dark mode siêu gọn, viền mảnh tinh tế" },
  { id: "discord", name: "Discord Hub", desc: "4 cột cộng đồng, Profile Dock & Active Now" },
  { id: "airy", name: "Airy Minimal", desc: "Nền sáng thoáng kiểu ChatGPT & Apple" },
  { id: "glass", name: "Glass Studio", desc: "Kính mờ chiều sâu, ánh sáng dịu" },
  { id: "cozy", name: "Companion Cozy", desc: "Ấm áp, bo góc mềm kiểu Tolan" },
];

export const AGENT_PORTRAIT_URLS: Record<"chibi" | "modern" | "fox_spirit" | "cyber_holo", string> = {
  chibi: "/agents/chibi.webp",
  modern: "/agents/modern.webp",
  fox_spirit: "/agents/fox_spirit.webp",
  cyber_holo: "/agents/cyber_holo.webp",
};

export interface AgentThemePreset {
  id: string;
  name: string;
  tagline: string;
  mode: "dark" | "light";
  canvas: string;
  surface: string;
  elevated: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
}

export interface CustomThemeConfig {
  enabled: boolean;
  canvas: string;
  surface: string;
  accent: string;
  font: FontStyleId;
  pattern: BgPatternId;
  customFontName?: string;
  googleFontName?: string;
  wallpaperDataUrl?: string;
  wallpaperOpacity?: number;
}

export interface DiscProfile {
  D: number;
  I: number;
  S: number;
  C: number;
}

export interface WardrobeConfig {
  collection: WardrobeCollectionId;
  top: string;
  outer: string;
  bottom: string;
  shoes: string;
  fabric: string;
  primaryColor: string;
  secondaryColor: string;
}

export type AccessoriesConfig = Record<AccessorySlotId, string[]>;

export interface AgentVisualConfig {
  name: string;
  addressing: string;
  form: "chibi" | "modern" | "fox_spirit" | "cyber_holo";
  speciesFamily?: SpeciesFamilyId;
  speciesId?: string;
  skinMaterial?: string;
  hairStyle: "short" | "long" | "bun" | "wavy" | "spiky";
  hairStyleX100?: string;
  hairFinish?: "solid" | "ombre" | "highlight" | "neon";
  hairColor: string;
  hairSecondaryColor?: string;
  eyeStyle?: string;
  eyeColor: string;
  eyeColorRight?: string;
  heterochromia?: boolean;
  browStyle?: string;
  noseStyle?: string;
  emotionId?: string;
  accessory: "none" | "glasses" | "headphones" | "star_pin";
  accessories?: AccessoriesConfig;
  expression: "auto" | "happy" | "warm" | "focused" | "wink" | "excited";
  outfit: "vest" | "hoodie" | "sweater" | "techwear" | "aodai" | "shirt";
  wardrobe?: WardrobeConfig;
  sceneMode: "live" | "fixed" | "explore";
  fixedScene: "glass_office" | "sunset_cafe" | "neon_space" | "minimal_library" | "sakura_garden";
  city: string;
  explorePlace: string;
  particles: "none" | "petals" | "snow" | "fireflies" | "stars" | "rain";
  renderStyle: "3d" | "2.5d";
  customGlbName?: string;
  customPortraitUrl?: string;
  customPortraitPrompt?: string;
}

export interface AgentBuilderState {
  archStyle: ArchStyleId;
  themeId: string;
  customTheme: CustomThemeConfig;
  disc: DiscProfile;
  discOrder?: DiscAxis[];
  hexagon?: HexagonScores;
  hexagonCustom?: boolean;
  industry?: string;
  roleBrief?: string;
  verbosity: "concise" | "balanced" | "detailed";
  emojiLevel: "none" | "light" | "expressive";
  customPersonaNote: string;
  visual: AgentVisualConfig;
}

export const AGENT_STORAGE_KEY = "ronsho_build_your_agent_v1";

export const BUILTIN_THEMES: AgentThemePreset[] = [
  { id: "obsidian-ember", name: "Obsidian Ember", tagline: "Đen sâu · Cam đồng", mode: "dark", canvas: "#0B0D0C", surface: "#131614", elevated: "#1C201D", border: "#292D2A", text: "#F3EEDF", muted: "#8E938B", accent: "#FF790F" },
  { id: "paper-minimal", name: "Paper Minimal", tagline: "Trắng tinh gọn · ChatGPT", mode: "light", canvas: "#F8F9FA", surface: "#FFFFFF", elevated: "#EFF1F4", border: "#DFE3E8", text: "#141619", muted: "#656D76", accent: "#111827" },
  { id: "warm-espresso", name: "Warm Espresso", tagline: "Cà phê trầm · Vàng cát", mode: "dark", canvas: "#15110E", surface: "#1F1915", elevated: "#2B221C", border: "#3B2F27", text: "#F6EDE2", muted: "#A89686", accent: "#E09F3E" },
  { id: "matcha-zen", name: "Matcha Zen", tagline: "Trà xanh dịu · Giấy Nhật", mode: "light", canvas: "#F1F5EE", surface: "#FAFDF8", elevated: "#E3ECDE", border: "#C8D8C0", text: "#1D2B1F", muted: "#5A6F5E", accent: "#3A7D44" },
  { id: "sakura-cloud", name: "Sakura Cloud", tagline: "Hồng phấn · Tím sương", mode: "light", canvas: "#FDF4F7", surface: "#FFFFFF", elevated: "#F8E5EC", border: "#EBCBD7", text: "#2B1821", muted: "#7C5A68", accent: "#E05A8D" },
  { id: "midnight-cyber", name: "Midnight Cyber", tagline: "Xanh lam sâu · Neon Cyan", mode: "dark", canvas: "#070B14", surface: "#0E1526", elevated: "#16213A", border: "#223254", text: "#E6F1FF", muted: "#8899B8", accent: "#00D4FF" },
  { id: "nordic-frost", name: "Nordic Frost", tagline: "Băng Bắc Âu · Sáng mát", mode: "light", canvas: "#EEF4F8", surface: "#FFFFFF", elevated: "#E0ECF4", border: "#C5D7E4", text: "#132230", muted: "#587085", accent: "#2563EB" },
  { id: "solar-sand", name: "Solar Sand", tagline: "Cát ấm · Nắng Địa Trung Hải", mode: "light", canvas: "#FBF6EC", surface: "#FFFDF8", elevated: "#F3E8D2", border: "#E3D2B4", text: "#2A2116", muted: "#786752", accent: "#D97706" },
  { id: "forest-moss", name: "Forest Moss", tagline: "Rừng thông · Rêu ngọc", mode: "dark", canvas: "#09130F", surface: "#102019", elevated: "#172E24", border: "#234235", text: "#E8F5EE", muted: "#85A897", accent: "#34D399" },
  { id: "lavender-dusk", name: "Lavender Dusk", tagline: "Tím hoàng hôn · Êm dịu", mode: "dark", canvas: "#120F1C", surface: "#1B1629", elevated: "#261F3A", border: "#372E52", text: "#F1ECFF", muted: "#9E93B8", accent: "#A78BFA" },
  { id: "crimson-noir", name: "Crimson Noir", tagline: "Đen nhung · Đỏ rượu", mode: "dark", canvas: "#120A0C", surface: "#1C1013", elevated: "#29171B", border: "#3F2329", text: "#FCEEEF", muted: "#A8858B", accent: "#F43F5E" },
  { id: "ocean-abyss", name: "Ocean Abyss", tagline: "Đại dương sâu · Ngọc lam", mode: "dark", canvas: "#061217", surface: "#0B1E26", elevated: "#122D38", border: "#1E4252", text: "#E4F6FA", muted: "#7EA6B5", accent: "#14B8A6" },
];

export const FONT_STACKS: Record<FontStyleId, { label: string; css: string }> = {
  sans: { label: "Modern Sans", css: '"DM Sans", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif' },
  serif: { label: "Editorial Serif", css: 'Georgia, "Times New Roman", serif' },
  mono: { label: "Tech Mono", css: '"JetBrains Mono", ui-monospace, monospace' },
  rounded: { label: "Soft Rounded", css: '"Plus Jakarta Sans", "Nunito", ui-rounded, system-ui, sans-serif' },
};

export const DISC_PRESETS: Array<{ id: string; label: string; desc: string; disc: DiscProfile }> = [
  { id: "pro", label: "Chuyên nghiệp", desc: "Sắc bén, logic, chuẩn điều hành", disc: { D: 78, I: 40, S: 42, C: 86 } },
  { id: "warm", label: "Ấm áp", desc: "Ân cần, lắng nghe, đồng hành", disc: { D: 30, I: 76, S: 88, C: 44 } },
  { id: "cute", label: "Cute & Vui vẻ", desc: "Năng lượng tích cực, thân thiện", disc: { D: 26, I: 92, S: 78, C: 38 } },
  { id: "direct", label: "Thẳng thắn", desc: "Đi thẳng trọng tâm, phản biện mạnh", disc: { D: 94, I: 36, S: 28, C: 74 } },
  { id: "mentor", label: "Cố vấn", desc: "Phân tích sâu, điềm tĩnh, chiến lược", disc: { D: 56, I: 44, S: 72, C: 88 } },
];

export const LIVE_CITIES = [
  "TP. Hồ Chí Minh",
  "Hà Nội",
  "Đà Lạt",
  "Tokyo",
  "Paris",
  "New York",
];

export const EXPLORE_PLACES = [
  "Sa Pa sương mù",
  "Kyoto mùa thu",
  "Reykjavik cực quang",
  "Santorini hoàng hôn",
  "Biển Phú Quốc",
  "Dãy Alps tuyết trắng",
];

export function enforceDiscRules(
  draft: DiscProfile,
  changedKey?: DiscKey,
  order?: DiscAxis[]
): DiscProfile {
  return enforceDisc200(draft, changedKey, order);
}

export function getDiscArchetype(
  disc: DiscProfile,
  order?: DiscAxis[]
): {
  code: string;
  title: string;
  topAxes: DiscKey[];
  summary: string;
  autoExpression: "happy" | "warm" | "focused" | "wink" | "excited";
} {
  const res = resolveDisc16(disc, order);
  return {
    code: res.profile.code,
    title: res.profile.title,
    topAxes: res.topAxes,
    summary: res.profile.summary,
    autoExpression: res.profile.autoExpression,
  };
}

export const DEFAULT_AGENT_BUILDER_STATE: AgentBuilderState = {
  archStyle: "linear",
  themeId: "obsidian-ember",
  customTheme: {
    enabled: false,
    canvas: "#0B0D0C",
    surface: "#141816",
    accent: "#FF790F",
    font: "sans",
    pattern: "glow",
    wallpaperOpacity: 0.62,
  },
  disc: { D: 64, I: 36, S: 34, C: 66 },
  discOrder: ["C", "D", "I", "S"],
  hexagon: deriveHexagonFromDisc({ D: 64, I: 36, S: 34, C: 66 }),
  hexagonCustom: false,
  industry: "Supply Chain & Operations",
  roleBrief: "",
  verbosity: "balanced",
  emojiLevel: "light",
  customPersonaNote: "",
  visual: {
    name: "Nova",
    addressing: "Em – Anh Ron",
    form: "fox_spirit",
    speciesFamily: "zoo",
    speciesId: "zoo_fox",
    skinMaterial: "fur_snow",
    hairStyle: "wavy",
    hairStyleX100: "wavy_vol",
    hairFinish: "solid",
    hairColor: "#2B213A",
    hairSecondaryColor: "#FF790F",
    eyeStyle: "round_bright",
    eyeColor: "#FF790F",
    eyeColorRight: "#38BDF8",
    heterochromia: false,
    browStyle: "natural",
    noseStyle: "cute_snout",
    emotionId: "warm_smile",
    accessory: "headphones",
    accessories: {
      head: ["acc_headphones"],
      face: [],
      neck_shoulder: ["acc_pet_drone"],
      hand_prop: [],
      back_aura: ["acc_data_rings"],
    },
    expression: "warm",
    outfit: "hoodie",
    wardrobe: {
      collection: "techwear",
      top: "top_cyber_mesh",
      outer: "outer_tech_shell",
      bottom: "bot_cargo_tech",
      shoes: "shoe_cyber_boots",
      fabric: "carbon",
      primaryColor: "#1E293B",
      secondaryColor: "#FF790F",
    },
    sceneMode: "live",
    fixedScene: "sunset_cafe",
    city: "TP. Hồ Chí Minh",
    explorePlace: "Kyoto mùa thu",
    particles: "fireflies",
    renderStyle: "3d",
  },
};

export function loadAgentBuilderState(): AgentBuilderState {
  try {
    const raw = localStorage.getItem(AGENT_STORAGE_KEY);
    if (!raw) return DEFAULT_AGENT_BUILDER_STATE;
    const parsed = JSON.parse(raw) as Partial<AgentBuilderState>;
    const order = normalizeDiscOrder(parsed.discOrder);
    return {
      ...DEFAULT_AGENT_BUILDER_STATE,
      ...parsed,
      discOrder: order,
      customTheme: { ...DEFAULT_AGENT_BUILDER_STATE.customTheme, ...(parsed.customTheme ?? {}) },
      disc: enforceDiscRules({ ...DEFAULT_AGENT_BUILDER_STATE.disc, ...(parsed.disc ?? {}) }, undefined, order),
      visual: { ...DEFAULT_AGENT_BUILDER_STATE.visual, ...(parsed.visual ?? {}) },
    };
  } catch {
    return DEFAULT_AGENT_BUILDER_STATE;
  }
}

export function saveAgentBuilderState(state: AgentBuilderState): void {
  try {
    localStorage.setItem(AGENT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export interface StudioPortraitGalleryItem {
  filename: string;
  url: string;
  bytes: number;
  created_at: string;
  label: string;
  model: string;
}

export async function fetchRemoteAgentProfile(): Promise<{
  profile: AgentBuilderState | null;
  gallery: StudioPortraitGalleryItem[];
  updatedAt: string | null;
}> {
  try {
    const res = await fetch("/api/v1/workspace/agent/studio-profile");
    if (!res.ok) return { profile: null, gallery: [], updatedAt: null };
    const data = await res.json();
    const raw = data?.profile as Partial<AgentBuilderState> | null;
    if (!raw || typeof raw !== "object") {
      return {
        profile: null,
        gallery: Array.isArray(data?.gallery) ? data.gallery : [],
        updatedAt: data?.updated_at ?? null,
      };
    }
    const order = normalizeDiscOrder(raw.discOrder);
    const merged: AgentBuilderState = {
      ...DEFAULT_AGENT_BUILDER_STATE,
      ...raw,
      discOrder: order,
      customTheme: { ...DEFAULT_AGENT_BUILDER_STATE.customTheme, ...(raw.customTheme ?? {}) },
      disc: enforceDiscRules({ ...DEFAULT_AGENT_BUILDER_STATE.disc, ...(raw.disc ?? {}) }, undefined, order),
      visual: { ...DEFAULT_AGENT_BUILDER_STATE.visual, ...(raw.visual ?? {}) },
    };
    return {
      profile: merged,
      gallery: Array.isArray(data?.gallery) ? data.gallery : [],
      updatedAt: data?.updated_at ?? null,
    };
  } catch {
    return { profile: null, gallery: [], updatedAt: null };
  }
}

export async function syncRemoteAgentProfile(state: AgentBuilderState): Promise<boolean> {
  try {
    const res = await fetch("/api/v1/workspace/agent/studio-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: state }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function isHexLight(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 155;
}

export function applyAgentThemeToDom(state: AgentBuilderState): void {
  const root = document.documentElement;
  const arch = state.archStyle ?? "linear";
  const preset = BUILTIN_THEMES.find((t) => t.id === state.themeId) ?? BUILTIN_THEMES[0];
  const useCustom = state.customTheme.enabled;
  const canvas = useCustom ? state.customTheme.canvas : preset.canvas;
  const surface = useCustom ? state.customTheme.surface : preset.surface;
  const accent = useCustom ? state.customTheme.accent : preset.accent;
  const archForcesLight = arch === "airy" || arch === "cozy";
  const lightMode = archForcesLight || (useCustom ? isHexLight(canvas) : preset.mode === "light");

  root.classList.toggle("dark", !lightMode);
  root.setAttribute("data-theme", lightMode ? "light" : preset.id);
  root.setAttribute("data-custom-palette", "true");
  root.setAttribute("data-custom-accent", "true");
  root.setAttribute("data-bg-pattern", state.customTheme.pattern);
  root.setAttribute("data-arch-style", arch);

  root.style.setProperty("--rs-canvas", arch === "airy" ? "#FFFFFF" : arch === "cozy" ? "#FAF6EE" : canvas);
  root.style.setProperty("--rs-surface", arch === "airy" ? "#F6F7F9" : arch === "cozy" ? "#F3ECE0" : surface);
  root.style.setProperty("--rs-elevated", lightMode ? "#E9ECEF" : preset.elevated);
  root.style.setProperty("--rs-border", lightMode ? "#D8DEE6" : preset.border);
  root.style.setProperty("--rs-text", lightMode ? "#15181C" : preset.text);
  root.style.setProperty("--rs-muted", lightMode ? "#5D6673" : preset.muted);
  root.style.setProperty("--rs-accent", accent);

  const gFont = state.customTheme.googleFontName?.trim();
  if (gFont) {
    const id = "ronsho-dynamic-gfont";
    let link = document.getElementById(id) as HTMLLinkElement | null;
    const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(gFont).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;
    if (!link) {
      link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    if (link.href !== href) link.href = href;
  }

  const baseFont = FONT_STACKS[state.customTheme.font]?.css ?? FONT_STACKS.sans.css;
  const resolvedFont = state.customTheme.customFontName
    ? `"${state.customTheme.customFontName}", ${baseFont}`
    : gFont
    ? `"${gFont}", ${baseFont}`
    : baseFont;
  root.style.setProperty("--rs-font-sans", resolvedFont);

  if (state.customTheme.wallpaperDataUrl) {
    root.setAttribute("data-has-wallpaper", "true");
    root.style.setProperty("--rs-wallpaper-url", `url("${state.customTheme.wallpaperDataUrl}")`);
    root.style.setProperty("--rs-wallpaper-dim", String(state.customTheme.wallpaperOpacity ?? 0.62));
  } else {
    root.removeAttribute("data-has-wallpaper");
    root.style.removeProperty("--rs-wallpaper-url");
  }
}
