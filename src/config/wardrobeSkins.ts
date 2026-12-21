/**
 * OpenBot 12-Slot Semantic Wardrobe & Skin System (`OPS-SKIN-04`)
 * Pure TypeScript config (no TSX/JSX) so design tokens remain outside view files.
 */

export type OpenBotSkinSlotKey =
  | 'canvas'
  | 'frame'
  | 'sidebar'
  | 'surface'
  | 'text'
  | 'textMuted'
  | 'border'
  | 'accent'
  | 'accentForeground'
  | 'success'
  | 'warning'
  | 'danger';

export type OpenBotSkinColors = Record<OpenBotSkinSlotKey, string>;

export interface OpenBotSlotMeta {
  key: OpenBotSkinSlotKey;
  labelVi: string;
  cssVar: string;
  hintVi: string;
}

export const OPENBOT_SKIN_SLOTS: OpenBotSlotMeta[] = [
  { key: 'canvas', labelVi: 'Nền Chính', cssVar: '--bg-canvas', hintVi: 'Vùng nội dung chính' },
  { key: 'frame', labelVi: 'Vỏ Khung', cssVar: '--bg-frame', hintVi: 'Thanh trên & khung ngoài' },
  { key: 'sidebar', labelVi: 'Thanh Trái', cssVar: '--bg-sidebar', hintVi: 'Cây điều hướng & dock' },
  { key: 'surface', labelVi: 'Bề Mặt Thẻ', cssVar: '--bg-surface', hintVi: 'Card, bảng, panel nâng' },
  { key: 'text', labelVi: 'Chữ Chính', cssVar: '--text-primary', hintVi: 'Tiêu đề & số liệu' },
  { key: 'textMuted', labelVi: 'Chữ Phụ', cssVar: '--text-muted', hintVi: 'Nhãn phụ & metadata' },
  { key: 'border', labelVi: 'Viền Mảnh', cssVar: '--border-hairline', hintVi: 'Đường phân tầng 1px' },
  { key: 'accent', labelVi: 'Màu Nhấn', cssVar: '--accent-primary', hintVi: 'CTA chính & điểm neo' },
  { key: 'accentForeground', labelVi: 'Chữ Nút Nhấn', cssVar: '--accent-primary-ink', hintVi: 'Độ tương phản trên CTA' },
  { key: 'success', labelVi: 'Trạng Thái Đạt', cssVar: '--status-ok', hintVi: 'Live, PASS, VERIFIED' },
  { key: 'warning', labelVi: 'Cảnh Báo', cssVar: '--status-warn', hintVi: 'Degraded, chờ duyệt' },
  { key: 'danger', labelVi: 'Báo Động P0', cssVar: '--status-danger', hintVi: 'Blocked, P0, lỗi' },
];

export const OPENBOT_PRESET_DEFAULTS: Record<
  'openbot-obsidian' | 'openbot-glass' | 'openbot-midnight',
  { dark: OpenBotSkinColors; light: OpenBotSkinColors }
> = {
  'openbot-obsidian': {
    dark: {
      canvas: '#161616',
      frame: '#101010',
      sidebar: '#121212',
      surface: '#1e1e1e',
      text: '#f5f5f5',
      textMuted: '#737373',
      border: '#262626',
      accent: '#ff790f',
      accentForeground: '#ffffff',
      success: '#34d399',
      warning: '#fbbf24',
      danger: '#f87171',
    },
    light: {
      canvas: '#fafaf9',
      frame: '#f1f1ef',
      sidebar: '#f5f5f4',
      surface: '#ffffff',
      text: '#171717',
      textMuted: '#737373',
      border: '#e5e5e4',
      accent: '#e66400',
      accentForeground: '#ffffff',
      success: '#16a34a',
      warning: '#d97706',
      danger: '#dc2626',
    },
  },
  'openbot-glass': {
    dark: {
      canvas: '#12161f',
      frame: '#0b0e14',
      sidebar: '#0e121a',
      surface: '#191f2c',
      text: '#f4f7fb',
      textMuted: '#8492a6',
      border: '#252d3d',
      accent: '#38bdf8',
      accentForeground: '#06131f',
      success: '#34d399',
      warning: '#fbbf24',
      danger: '#f87171',
    },
    light: {
      canvas: '#f4f7fb',
      frame: '#e8eef7',
      sidebar: '#edf2f9',
      surface: '#ffffff',
      text: '#0f172a',
      textMuted: '#64748b',
      border: '#dce4ef',
      accent: '#0284c7',
      accentForeground: '#ffffff',
      success: '#059669',
      warning: '#d97706',
      danger: '#dc2626',
    },
  },
  'openbot-midnight': {
    dark: {
      canvas: '#101118',
      frame: '#09090d',
      sidebar: '#0c0d13',
      surface: '#171923',
      text: '#f1f3f9',
      textMuted: '#7c829d',
      border: '#242736',
      accent: '#a78bfa',
      accentForeground: '#0f0a1e',
      success: '#34d399',
      warning: '#fbbf24',
      danger: '#fb7185',
    },
    light: {
      canvas: '#f7f7fc',
      frame: '#ececf6',
      sidebar: '#f1f1fa',
      surface: '#ffffff',
      text: '#16162a',
      textMuted: '#6b6f8a',
      border: '#e0e1ee',
      accent: '#7c3aed',
      accentForeground: '#ffffff',
      success: '#059669',
      warning: '#d97706',
      danger: '#e11d48',
    },
  },
};

export const FALLBACK_BASE_SKIN: { dark: OpenBotSkinColors; light: OpenBotSkinColors } =
  OPENBOT_PRESET_DEFAULTS['openbot-obsidian'];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function normalizeHexSlot(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (HEX_COLOR_RE.test(trimmed)) return trimmed.toLowerCase();
  return null;
}

export function normalizeCustomSkinColors(raw: unknown): Partial<OpenBotSkinColors> | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  const cleaned: Partial<OpenBotSkinColors> = {};
  let hasAny = false;
  for (const slot of OPENBOT_SKIN_SLOTS) {
    const valid = normalizeHexSlot(input[slot.key]);
    if (valid) {
      cleaned[slot.key] = valid;
      hasAny = true;
    }
  }
  return hasAny ? cleaned : null;
}

const DERIVED_VAR_KEYS = [
  '--bg-canvas',
  '--bg-frame',
  '--bg-sidebar',
  '--bg-rail',
  '--bg-surface',
  '--bg-elevated',
  '--bg-hover',
  '--text-primary',
  '--text-secondary',
  '--text-muted',
  '--border-hairline',
  '--border-strong',
  '--accent-primary',
  '--accent-primary-ink',
  '--accent-orange',
  '--accent-kicker',
  '--accent-glow',
  '--accent-soft',
  '--status-ok',
  '--status-ok-bg',
  '--status-warn',
  '--status-warn-bg',
  '--status-danger',
  '--status-danger-bg',
] as const;

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = normalizeHexSlot(hex);
  if (!clean) return null;
  const r = Number.parseInt(clean.slice(1, 3), 16);
  const g = Number.parseInt(clean.slice(3, 5), 16);
  const b = Number.parseInt(clean.slice(5, 7), 16);
  return [r, g, b];
}

function shiftHex(hex: string, delta: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const clamp = (n: number) => Math.max(0, Math.min(255, n));
  return `#${rgb.map((v) => clamp(v + delta).toString(16).padStart(2, '0')).join('')}`;
}

export function resolvePaletteSeed(
  paletteId: string,
  resolvedTheme: 'dark' | 'light',
): OpenBotSkinColors {
  if (
    paletteId === 'openbot-obsidian' ||
    paletteId === 'openbot-glass' ||
    paletteId === 'openbot-midnight'
  ) {
    return OPENBOT_PRESET_DEFAULTS[paletteId][resolvedTheme];
  }
  return FALLBACK_BASE_SKIN[resolvedTheme];
}

export function applyCustomSkinVars(
  root: HTMLElement,
  customColors: Partial<OpenBotSkinColors> | null,
  resolvedTheme: 'dark' | 'light',
): void {
  for (const key of DERIVED_VAR_KEYS) {
    root.style.removeProperty(key);
  }
  if (!customColors) return;

  for (const slot of OPENBOT_SKIN_SLOTS) {
    const val = customColors[slot.key];
    if (val) {
      root.style.setProperty(slot.cssVar, val);
    }
  }

  if (customColors.sidebar) {
    root.style.setProperty('--bg-rail', customColors.sidebar);
  }

  if (customColors.surface) {
    const delta = resolvedTheme === 'dark' ? 6 : -6;
    const hoverDelta = resolvedTheme === 'dark' ? 12 : -11;
    root.style.setProperty('--bg-elevated', shiftHex(customColors.surface, delta));
    root.style.setProperty('--bg-hover', shiftHex(customColors.surface, hoverDelta));
  }

  if (customColors.text) {
    const rgb = hexToRgb(customColors.text);
    if (rgb) {
      root.style.setProperty('--text-secondary', `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.72)`);
    }
  }

  if (customColors.border) {
    const rgb = hexToRgb(customColors.border);
    if (rgb) {
      root.style.setProperty('--border-hairline', customColors.border);
      root.style.setProperty('--border-strong', `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.9)`);
    }
  }

  if (customColors.accent) {
    const rgb = hexToRgb(customColors.accent);
    root.style.setProperty('--accent-orange', customColors.accent);
    root.style.setProperty('--accent-kicker', customColors.accent);
    if (rgb) {
      root.style.setProperty('--accent-glow', `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.14)`);
      root.style.setProperty('--accent-soft', `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.10)`);
    }
  }

  const semanticPairs: Array<[OpenBotSkinSlotKey, string]> = [
    ['success', '--status-ok-bg'],
    ['warning', '--status-warn-bg'],
    ['danger', '--status-danger-bg'],
  ];
  for (const [slotKey, bgVar] of semanticPairs) {
    const val = customColors[slotKey];
    if (!val) continue;
    const rgb = hexToRgb(val);
    if (rgb) {
      root.style.setProperty(bgVar, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.12)`);
    }
  }
}
