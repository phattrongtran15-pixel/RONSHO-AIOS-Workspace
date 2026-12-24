import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ModuleId } from '../types/controlCenter';
import type { AnomalyAudioVolume } from '../components/editorial/anomalyAudioAlert';
import {
  normalizePageTransition,
  normalizeTransitionSpeed,
  type PageTransitionId,
  type TransitionSpeedId,
} from './pageTransitions';
import {
  clampGlowIntensity,
  normalizeHoverSpringLift,
  normalizePointerGlowPreset,
  resolveHoverCssVars,
  type HoverSpringLiftId,
  type PointerGlowPresetId,
} from './hoverEffects';
import {
  applyCustomSkinVars,
  normalizeCustomSkinColors,
  type OpenBotSkinColors,
  type OpenBotSkinSlotKey,
} from '../config/wardrobeSkins';
import {
  FONT_SIZE_PX,
  PALETTE_PRESETS,
  type ColorPaletteId,
  type FontSizeScaleId,
  type PalettePresetMeta,
} from '../config/palettePresets';

export { PALETTE_PRESETS, FONT_SIZE_PX, type ColorPaletteId, type FontSizeScaleId, type PalettePresetMeta };

export type ThemePreference = 'dark' | 'light' | 'system';
export type SurfaceStyleId = 'soft' | 'sharp';
export type FontFamilyId = 'plus-jakarta-sans' | 'jetbrains-mono' | 'system-ui';
export type LayoutDensityId = 'compact' | 'comfortable' | 'spacious';
export type TimezoneFormatId = 'LOCAL_ICT' | 'UTC';
export type DefaultVizModeId = 'LIFECYCLE' | 'PRIORITY' | 'OWNER' | 'TREND_AGING';
export type SlaWarnDaysId = 1 | 2 | 3 | 5;
export type SlaCriticalDaysId = 5 | 7 | 14 | 30;
export type SettingsSectionId =
  | 'profile'
  | 'general'
  | 'operations'
  | 'appearance'
  | 'icons'
  | 'shortcuts'
  | 'data'
  | 'integrations'
  | 'ai-providers'
  | 'ai-models'
  | 'ai-routing'
  | 'ai-agents'
  | 'ai-runtime'
  | 'ai-tools'
  | 'ai-memory'
  | 'ai-security'
  | 'ai-automation'
  | 'ai-usage'
  | 'ai-diagnostics';

export type UsableSettingsTabId =
  | 'general'
  | 'appearance'
  | 'icons'
  | 'ai-providers'
  | 'integrations'
  | 'data'
  | 'shortcuts';

export function normalizeSettingsTab(section: SettingsSectionId): UsableSettingsTabId {
  if (section === 'icons') return 'icons';
  if (section === 'appearance' || section === 'operations') return 'appearance';
  if (section === 'ai-providers' || section === 'ai-models' || section === 'ai-routing' || section === 'ai-agents' || section === 'ai-usage') {
    return 'ai-providers';
  }
  if (
    section === 'integrations' ||
    section === 'ai-runtime' ||
    section === 'ai-tools' ||
    section === 'ai-memory' ||
    section === 'ai-security' ||
    section === 'ai-automation' ||
    section === 'ai-diagnostics'
  ) {
    return 'integrations';
  }
  if (section === 'data') return 'data';
  if (section === 'shortcuts') return 'shortcuts';
  return 'general';
}

export interface IconPreferences {
  defaultState: 'idle' | 'active';
  accentDot: boolean;
  previewSize: 14 | 16 | 24;
}

export interface LocalServiceEndpoint {
  id: string;
  name: string;
  portLabel: string;
  url: string;
  healthPath: string;
}

export interface UserProfileSettings {
  displayName: string;
  handle: string;
  roleCeiling: string;
  workspace: string;
}

export interface ControlCenterSettings {
  profile: UserProfileSettings;
  defaultLandingModule: ModuleId;
  autoRefreshSeconds: 0 | 15 | 30 | 60;
  timezoneFormat: TimezoneFormatId;
  themePreference: ThemePreference;
  palette: ColorPaletteId;
  surfaceStyle: SurfaceStyleId;
  fontFamily: FontFamilyId;
  fontSizeScale: FontSizeScaleId;
  layoutDensity: LayoutDensityId;
  hoverEffects: boolean;
  pointerGlowPreset: PointerGlowPresetId;
  pointerGlowIntensity: number;
  hoverSpringLift: HoverSpringLiftId;
  clickPressBounce: boolean;
  pageTransition: PageTransitionId;
  transitionSpeed: TransitionSpeedId;
  reducedMotion: boolean;
  highContrastFocus: boolean;
  anomalyAudioAlerts: boolean;
  anomalyAudioVolume: AnomalyAudioVolume;
  defaultVizMode: DefaultVizModeId;
  defaultHideCancelled: boolean;
  showChartDataLabels: boolean;
  confirmLiveDecisions: boolean;
  confirmMockDecisions: boolean;
  slaWarnDays: SlaWarnDaysId;
  slaCriticalDays: SlaCriticalDaysId;
  minimalIconMode: boolean;
  iconPreferences: IconPreferences;
  windowGlass: boolean;
  agentEdgeDockEnabled: boolean;
  dynamicIslandEnabled: boolean;
  customSkinColors: Partial<OpenBotSkinColors> | null;
  endpoints: LocalServiceEndpoint[];
}

export const DEFAULT_ENDPOINTS: LocalServiceEndpoint[] = [
  { id: 'workspace-ui', name: 'RON-SHO Workspace UI', portLabel: ':3001', url: 'http://127.0.0.1:3001', healthPath: '/api/health' },
  { id: 'bridge', name: 'RON-SHO MCP Bridge', portLabel: ':8001', url: 'http://127.0.0.1:8001', healthPath: '/health' },
  { id: 'workspace', name: 'Workspace Vault API', portLabel: ':8001', url: 'http://127.0.0.1:8001', healthPath: '/api/v1/workspace/capabilities' },
];

const DEAD_LEGACY_PORTS = new Set(['5174', '5188', '8798', '8809', '8791']);

export const DEFAULT_SETTINGS: ControlCenterSettings = {
  profile: {
    displayName: 'Ron',
    handle: '@ron-sovereign',
    roleCeiling: 'HUMAN_SOVEREIGN · ACCEPTED',
    workspace: 'RON-SHO AIOS',
  },
  defaultLandingModule: 'M01_EXECUTIVE',
  autoRefreshSeconds: 0,
  timezoneFormat: 'LOCAL_ICT',
  themePreference: 'dark',
  palette: 'obsidian-signal',
  surfaceStyle: 'soft',
  fontFamily: 'plus-jakarta-sans',
  fontSizeScale: 'default',
  layoutDensity: 'comfortable',
  hoverEffects: true,
  pointerGlowPreset: 'spotlight',
  pointerGlowIntensity: 65,
  hoverSpringLift: 'snappy',
  clickPressBounce: true,
  pageTransition: 'apple-spring',
  transitionSpeed: 'normal',
  reducedMotion: false,
  highContrastFocus: false,
  anomalyAudioAlerts: true,
  anomalyAudioVolume: 'low',
  defaultVizMode: 'LIFECYCLE',
  defaultHideCancelled: true,
  showChartDataLabels: true,
  confirmLiveDecisions: true,
  confirmMockDecisions: false,
  slaWarnDays: 3,
  slaCriticalDays: 7,
  minimalIconMode: true,
  iconPreferences: { defaultState: 'idle', accentDot: true, previewSize: 24 },
  windowGlass: true,
  agentEdgeDockEnabled: false,
  dynamicIslandEnabled: false,
  customSkinColors: null,
  endpoints: DEFAULT_ENDPOINTS,
};

const SETTINGS_STORAGE_KEY = 'ronsho_cc_settings_v2';

function sanitizeEndpoints(raw?: LocalServiceEndpoint[]): LocalServiceEndpoint[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_ENDPOINTS;
  const cleaned = raw
    .filter((ep) => {
      const portMatch = ep.url?.match(/:(\d+)/)?.[1] || ep.portLabel?.replace(':', '');
      return !(portMatch && DEAD_LEGACY_PORTS.has(portMatch));
    })
    .map((ep) =>
      ep.healthPath === '/api/v1/workspace/health'
        ? { ...ep, healthPath: '/api/v1/workspace/capabilities' }
        : ep
    );
  return cleaned.length > 0 ? cleaned : DEFAULT_ENDPOINTS;
}

function normalizeSettingsPayload(
  parsed: Partial<ControlCenterSettings> & { fontFamily?: string }
): ControlCenterSettings {
  const normalizedFont: FontFamilyId =
    parsed.fontFamily === 'jetbrains-mono' || parsed.fontFamily === 'system-ui'
      ? parsed.fontFamily
      : 'plus-jakarta-sans';
  const normalizedVolume: AnomalyAudioVolume =
    parsed.anomalyAudioVolume === 'medium' || parsed.anomalyAudioVolume === 'high'
      ? parsed.anomalyAudioVolume
      : 'low';
  const normalizedSurface: SurfaceStyleId = parsed.surfaceStyle === 'sharp' ? 'sharp' : 'soft';
  const normalizedVizMode: DefaultVizModeId =
    parsed.defaultVizMode === 'PRIORITY' || parsed.defaultVizMode === 'OWNER' || parsed.defaultVizMode === 'TREND_AGING'
      ? parsed.defaultVizMode
      : 'LIFECYCLE';
  const normalizedSlaWarn: SlaWarnDaysId =
    parsed.slaWarnDays === 1 || parsed.slaWarnDays === 2 || parsed.slaWarnDays === 3 || parsed.slaWarnDays === 5
      ? parsed.slaWarnDays
      : DEFAULT_SETTINGS.slaWarnDays;
  const normalizedSlaCritical: SlaCriticalDaysId =
    parsed.slaCriticalDays === 5 || parsed.slaCriticalDays === 7 || parsed.slaCriticalDays === 14 || parsed.slaCriticalDays === 30
      ? parsed.slaCriticalDays
      : DEFAULT_SETTINGS.slaCriticalDays;

  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    fontFamily: normalizedFont,
    surfaceStyle: normalizedSurface,
    pointerGlowPreset: normalizePointerGlowPreset(parsed.pointerGlowPreset),
    pointerGlowIntensity: clampGlowIntensity(parsed.pointerGlowIntensity),
    hoverSpringLift: normalizeHoverSpringLift(parsed.hoverSpringLift),
    clickPressBounce: typeof parsed.clickPressBounce === 'boolean' ? parsed.clickPressBounce : DEFAULT_SETTINGS.clickPressBounce,
    pageTransition: normalizePageTransition(parsed.pageTransition),
    transitionSpeed: normalizeTransitionSpeed(parsed.transitionSpeed),
    anomalyAudioAlerts: typeof parsed.anomalyAudioAlerts === 'boolean' ? parsed.anomalyAudioAlerts : DEFAULT_SETTINGS.anomalyAudioAlerts,
    anomalyAudioVolume: normalizedVolume,
    defaultVizMode: normalizedVizMode,
    defaultHideCancelled: typeof parsed.defaultHideCancelled === 'boolean' ? parsed.defaultHideCancelled : DEFAULT_SETTINGS.defaultHideCancelled,
    showChartDataLabels: typeof parsed.showChartDataLabels === 'boolean' ? parsed.showChartDataLabels : DEFAULT_SETTINGS.showChartDataLabels,
    confirmLiveDecisions: typeof parsed.confirmLiveDecisions === 'boolean' ? parsed.confirmLiveDecisions : DEFAULT_SETTINGS.confirmLiveDecisions,
    confirmMockDecisions: typeof parsed.confirmMockDecisions === 'boolean' ? parsed.confirmMockDecisions : DEFAULT_SETTINGS.confirmMockDecisions,
    slaWarnDays: normalizedSlaWarn,
    slaCriticalDays: normalizedSlaCritical,
    minimalIconMode: typeof parsed.minimalIconMode === 'boolean' ? parsed.minimalIconMode : DEFAULT_SETTINGS.minimalIconMode,
    iconPreferences: {
      defaultState: parsed.iconPreferences?.defaultState === 'active' ? 'active' : 'idle',
      accentDot: typeof parsed.iconPreferences?.accentDot === 'boolean' ? parsed.iconPreferences.accentDot : true,
      previewSize:
        parsed.iconPreferences?.previewSize === 14 ||
        parsed.iconPreferences?.previewSize === 16 ||
        parsed.iconPreferences?.previewSize === 24
          ? parsed.iconPreferences.previewSize
          : 24,
    },
    windowGlass: typeof parsed.windowGlass === 'boolean' ? parsed.windowGlass : DEFAULT_SETTINGS.windowGlass,
    agentEdgeDockEnabled: typeof parsed.agentEdgeDockEnabled === 'boolean' ? parsed.agentEdgeDockEnabled : DEFAULT_SETTINGS.agentEdgeDockEnabled,
    dynamicIslandEnabled: typeof parsed.dynamicIslandEnabled === 'boolean' ? parsed.dynamicIslandEnabled : DEFAULT_SETTINGS.dynamicIslandEnabled,
    customSkinColors: normalizeCustomSkinColors(parsed.customSkinColors),
    profile: { ...DEFAULT_SETTINGS.profile, ...(parsed.profile || {}) },
    endpoints: sanitizeEndpoints(parsed.endpoints),
  };
}

function loadSettings(): ControlCenterSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return normalizeSettingsPayload(JSON.parse(raw) as Partial<ControlCenterSettings> & { fontFamily?: string });
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface SettingsContextValue {
  settings: ControlCenterSettings;
  resolvedTheme: 'dark' | 'light';
  settingsOpen: boolean;
  settingsSection: SettingsSectionId;
  shortcutsOverlayOpen: boolean;
  openSettings: (section?: SettingsSectionId) => void;
  closeSettings: () => void;
  openShortcutsOverlay: () => void;
  closeShortcutsOverlay: () => void;
  setSettingsSection: (section: SettingsSectionId) => void;
  updateSettings: (patch: Partial<ControlCenterSettings>) => void;
  updateProfile: (patch: Partial<UserProfileSettings>) => void;
  updateEndpointUrl: (id: string, url: string) => void;
  updateCustomSkinColor: (slot: OpenBotSkinSlotKey, hex: string) => void;
  resetCustomSkinColors: () => void;
  toggleDarkLight: () => void;
  resetAllSettings: () => void;
  exportConfigJson: () => void;
  importConfigJson: (rawJson: string) => { ok: boolean; error?: string };
  clearLocalCache: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<ControlCenterSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<SettingsSectionId>('general');
  const [shortcutsOverlayOpen, setShortcutsOverlayOpen] = useState(false);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'dark' | 'light' =
    settings.themePreference === 'system' ? (systemPrefersDark ? 'dark' : 'light') : settings.themePreference;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.setAttribute('data-skin', resolvedTheme === 'light' ? 'paper-daylight' : 'studio-soft-dark');
    root.setAttribute('data-palette', settings.palette);
    root.setAttribute('data-surface-style', settings.surfaceStyle);
    root.setAttribute('data-font', settings.fontFamily);
    root.setAttribute('data-density', settings.layoutDensity);
    root.setAttribute('data-hover-effects', settings.hoverEffects && !settings.reducedMotion ? 'on' : 'off');
    root.setAttribute('data-pointer-glow', settings.reducedMotion || !settings.hoverEffects ? 'off' : settings.pointerGlowPreset);
    root.setAttribute('data-hover-spring', settings.reducedMotion || !settings.hoverEffects ? 'none' : settings.hoverSpringLift);
    root.setAttribute('data-click-bounce', settings.clickPressBounce && settings.hoverEffects && !settings.reducedMotion ? 'on' : 'off');
    root.setAttribute('data-page-transition', settings.reducedMotion ? 'none' : settings.pageTransition);
    root.setAttribute('data-transition-speed', settings.transitionSpeed);
    root.setAttribute('data-reduced-motion', settings.reducedMotion ? 'on' : 'off');
    root.setAttribute('data-high-contrast-focus', settings.highContrastFocus ? 'on' : 'off');
    root.setAttribute('data-minimal-icons', settings.minimalIconMode ? 'on' : 'off');
    root.setAttribute('data-window-glass', settings.windowGlass ? 'on' : 'off');
    root.style.setProperty('--ui-font-size', FONT_SIZE_PX[settings.fontSizeScale]);
    applyCustomSkinVars(root, settings.customSkinColors, resolvedTheme);

    const hoverVars = resolveHoverCssVars({
      hoverEffects: settings.hoverEffects,
      reducedMotion: settings.reducedMotion,
      resolvedTheme,
      pointerGlowPreset: settings.pointerGlowPreset,
      pointerGlowIntensity: settings.pointerGlowIntensity,
      hoverSpringLift: settings.hoverSpringLift,
      clickPressBounce: settings.clickPressBounce,
    });
    (Object.entries(hoverVars) as Array<[string, string]>).forEach(([key, val]) => {
      root.style.setProperty(key, val);
    });
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* ignore */
    }
  }, [resolvedTheme, settings]);

  useEffect(() => {
    if (!settings.hoverEffects || settings.reducedMotion || settings.pointerGlowPreset === 'off') return;
    const handlePointerMove = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || typeof target.closest !== 'function') return;
      const surface = target.closest('.editorial-card, .bento-tile, .interactive-surface, .border-glow-surface') as HTMLElement | null;
      if (!surface) return;
      const rect = surface.getBoundingClientRect();
      surface.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      surface.style.setProperty('--my', `${e.clientY - rect.top}px`);
    };
    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => document.removeEventListener('pointermove', handlePointerMove);
  }, [settings.hoverEffects, settings.reducedMotion, settings.pointerGlowPreset]);

  const openSettings = useCallback((section?: SettingsSectionId) => {
    if (section) setSettingsSection(section);
    setSettingsOpen(true);
  }, []);
  const closeSettings = useCallback(() => {
    setShortcutsOverlayOpen(false);
    setSettingsOpen(false);
  }, []);
  const openShortcutsOverlay = useCallback(() => setShortcutsOverlayOpen(true), []);
  const closeShortcutsOverlay = useCallback(() => setShortcutsOverlayOpen(false), []);
  const updateSettings = useCallback((patch: Partial<ControlCenterSettings>) => setSettings((prev) => ({ ...prev, ...patch })), []);
  const updateProfile = useCallback((patch: Partial<UserProfileSettings>) => {
    setSettings((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);
  const updateEndpointUrl = useCallback((id: string, url: string) => {
    setSettings((prev) => ({ ...prev, endpoints: prev.endpoints.map((ep) => (ep.id === id ? { ...ep, url } : ep)) }));
  }, []);
  const updateCustomSkinColor = useCallback((slot: OpenBotSkinSlotKey, hex: string) => {
    setSettings((prev) => ({
      ...prev,
      customSkinColors: normalizeCustomSkinColors({ ...(prev.customSkinColors || {}), [slot]: hex }),
    }));
  }, []);
  const resetCustomSkinColors = useCallback(() => setSettings((prev) => ({ ...prev, customSkinColors: null })), []);
  const toggleDarkLight = useCallback(() => {
    setSettings((prev) => ({ ...prev, themePreference: resolvedTheme === 'dark' ? 'light' : 'dark' }));
  }, [resolvedTheme]);
  const resetAllSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    try {
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);
  const clearLocalCache = useCallback(() => {
    try {
      const keep = new Set([SETTINGS_STORAGE_KEY, 'ronsho_cc_locale']);
      Object.keys(window.localStorage).forEach((k) => {
        if ((k.startsWith('ronsho_') || k.startsWith('ron_sho_')) && !keep.has(k)) {
          window.localStorage.removeItem(k);
        }
      });
    } catch {
      /* ignore */
    }
  }, []);
  const exportConfigJson = useCallback(() => {
    const payload = JSON.stringify({ schema: 'ronsho.control_center.config/v2', exportedAt: new Date().toISOString(), settings }, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ronsho-control-center-config.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [settings]);
  const importConfigJson = useCallback((rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson) as { settings?: Partial<ControlCenterSettings> } & Partial<ControlCenterSettings>;
      const candidate = parsed && typeof parsed === 'object' && parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : parsed;
      if (!candidate || typeof candidate !== 'object') return { ok: false, error: 'Invalid JSON settings' };
      setSettings(normalizeSettingsPayload(candidate));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Parse error' };
    }
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings, resolvedTheme, settingsOpen, settingsSection, shortcutsOverlayOpen,
      openSettings, closeSettings, openShortcutsOverlay, closeShortcutsOverlay,
      setSettingsSection, updateSettings, updateProfile, updateEndpointUrl,
      updateCustomSkinColor, resetCustomSkinColors, toggleDarkLight, resetAllSettings,
      exportConfigJson, importConfigJson, clearLocalCache,
    }),
    [
      settings, resolvedTheme, settingsOpen, settingsSection, shortcutsOverlayOpen,
      openSettings, closeSettings, openShortcutsOverlay, closeShortcutsOverlay,
      updateSettings, updateProfile, updateEndpointUrl, updateCustomSkinColor,
      resetCustomSkinColors, toggleDarkLight, resetAllSettings,
      exportConfigJson, importConfigJson, clearLocalCache,
    ]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
