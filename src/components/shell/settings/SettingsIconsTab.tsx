import React, { useMemo, useState } from 'react';
import { RSIcon } from '../../icons/RSIcon';
import {
  AI_ICON_MINTING_RECIPE,
  PHOSPHOR_UTILITY_MAP,
  RS_CUSTOM_ICON_CATALOG,
  type RSIconNamespace,
  type RSIconState,
} from '../../icons/rsIconTypes';
import { useI18n } from '../../../i18n/I18nContext';
import { useSettings } from '../../../state/SettingsContext';

type GalleryFilter = 'all' | 'signature' | RSIconNamespace | 'phosphor';
type SurfaceBg = 'obsidian-deep' | 'obsidian-surface';

interface SettingsIconsTabProps {
  onFlash: (msg: string) => void;
}

export const SettingsIconsTab: React.FC<SettingsIconsTabProps> = ({ onFlash }) => {
  const { bi } = useI18n();
  const { settings, updateSettings } = useSettings();
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [query, setQuery] = useState('');
  const [compareBoth, setCompareBoth] = useState(true);
  const [surfaceBg, setSurfaceBg] = useState<SurfaceBg>('obsidian-deep');
  const [copiedName, setCopiedName] = useState<string | null>(null);
  const [showRecipe, setShowRecipe] = useState(false);

  const previewSize = settings.iconPreferences.previewSize;
  const previewState: RSIconState = settings.iconPreferences.defaultState;
  const showAccentDot = settings.iconPreferences.accentDot;

  const setPreviewSize = (size: 14 | 16 | 24) => {
    updateSettings({ iconPreferences: { ...settings.iconPreferences, previewSize: size } });
  };

  const setIconDefaultState = (state: RSIconState) => {
    setCompareBoth(false);
    updateSettings({ iconPreferences: { ...settings.iconPreferences, defaultState: state } });
  };

  const toggleAccentDot = () => {
    updateSettings({
      iconPreferences: { ...settings.iconPreferences, accentDot: !showAccentDot },
    });
  };

  const namespaceTabs: Array<{ id: GalleryFilter; label: string }> = [
    { id: 'all', label: bi('Tất cả (50)', 'All (50)') },
    { id: 'signature', label: bi('12 Cốt lõi', '12 Signature') },
    { id: 'agent', label: 'agent/' },
    { id: 'orchestration', label: 'orchestration/' },
    { id: 'governance', label: 'governance/' },
    { id: 'knowledge', label: 'knowledge/' },
    { id: 'system', label: 'system/' },
    { id: 'phosphor', label: 'Phosphor (60)' },
  ];

  const filteredCustom = useMemo(() => {
    if (filter === 'phosphor') return [];
    const q = query.trim().toLowerCase();
    return RS_CUSTOM_ICON_CATALOG.filter((item) => {
      if (filter === 'signature' && !item.signature) return false;
      if (filter !== 'all' && filter !== 'signature' && item.namespace !== filter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.labelVi.toLowerCase().includes(q) ||
        item.descriptionVi.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  const filteredPhosphor = useMemo(() => {
    if (filter !== 'phosphor') return [];
    const q = query.trim().toLowerCase();
    return Object.entries(PHOSPHOR_UTILITY_MAP).filter(([uiName, phosphorName]) => {
      if (!q) return true;
      return uiName.toLowerCase().includes(q) || phosphorName.toLowerCase().includes(q);
    });
  }, [filter, query]);

  const copySnippet = (iconName: string) => {
    const snippet = `<RSIcon name="${iconName}" size={${previewSize}} state="${previewState}" />`;
    void navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopiedName(iconName);
    onFlash(`${bi('Đã sao chép', 'Copied')}: ${iconName}`);
    window.setTimeout(() => setCopiedName((prev) => (prev === iconName ? null : prev)), 1400);
  };

  const tileSurfaceClass =
    surfaceBg === 'obsidian-deep'
      ? 'bg-[var(--bg-rail)] border-[var(--border-hairline)]'
      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]';

  return (
    <div data-testid="settings-tab-icons" className="space-y-4">
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-center shrink-0">
            <RSIcon name="system/ronsho-mark" size={20} state="active" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[14px] font-bold text-[var(--text-primary)]">
                {bi('Hệ thống Icon RON-SHO', 'RON-SHO Icon System')}
              </span>
              <span className="font-mono-tech text-[10.5px] px-2 py-0.5 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
                50 Custom + 1,500+ Phosphor
              </span>
            </div>
            <p className="text-[11.5px] text-[var(--text-muted)]">
              {bi(
                'Chuẩn SF Symbols · Lưới 24×24 · Padding 2px · Idle 1.6px → Active Solid/Duotone',
                'SF Symbols Grade · 24×24 Grid · 2px Padding · Idle 1.6px → Active Solid/Duotone'
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => updateSettings({ minimalIconMode: !settings.minimalIconMode })}
          className={`min-h-[36px] px-3 border text-[11.5px] font-mono-tech cursor-pointer ${
            settings.minimalIconMode
              ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
          }`}
        >
          {settings.minimalIconMode
            ? bi('Chuẩn Minimal Icons: BẬT', 'Minimal Icons: ON')
            : bi('Chuẩn Minimal Icons: TẮT', 'Minimal Icons: OFF')}
        </button>
      </div>

      <div className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <RSIcon
              name="ui/search"
              size={14}
              state="idle"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="search"
              data-testid="settings-icons-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={bi('Tìm tên icon hoặc nhóm...', 'Search icon name or group...')}
              className="w-full h-9 pl-8 pr-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          <div className="inline-flex border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
            {([14, 16, 24] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setPreviewSize(sz)}
                className={`min-h-[32px] px-2.5 font-mono-tech text-[11px] cursor-pointer ${
                  previewSize === sz
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {sz}px
              </button>
            ))}
          </div>

          <div className="inline-flex border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setIconDefaultState('idle')}
              className={`min-h-[32px] px-2.5 cursor-pointer ${
                !compareBoth && previewState === 'idle'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Idle
            </button>
            <button
              type="button"
              onClick={() => setIconDefaultState('active')}
              className={`min-h-[32px] px-2.5 cursor-pointer ${
                !compareBoth && previewState === 'active'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setCompareBoth(true)}
              className={`min-h-[32px] px-2.5 cursor-pointer ${
                compareBoth ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold' : 'text-[var(--text-muted)]'
              }`}
            >
              {bi('2 Trạng thái', 'Compare')}
            </button>
          </div>

          <div className="inline-flex border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 font-mono-tech text-[11px]">
            <button
              type="button"
              onClick={() => setSurfaceBg('obsidian-deep')}
              className={`min-h-[32px] px-2 cursor-pointer ${
                surfaceBg === 'obsidian-deep' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {bi('Nền sâu', 'Deep')}
            </button>
            <button
              type="button"
              onClick={() => setSurfaceBg('obsidian-surface')}
              className={`min-h-[32px] px-2 cursor-pointer ${
                surfaceBg === 'obsidian-surface' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {bi('Nền nổi', 'Surface')}
            </button>
          </div>

          <button
            type="button"
            onClick={toggleAccentDot}
            className={`min-h-[36px] px-2.5 border text-[11px] inline-flex items-center gap-1.5 cursor-pointer ${
              showAccentDot
                ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-muted)]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
            <span>Dot 2.5px</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRecipe((v) => !v)}
            className="min-h-[36px] px-2.5 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {showRecipe ? bi('Ẩn chuẩn 10 quy tắc', 'Hide 10-Rule Spec') : bi('Chuẩn 10 quy tắc', '10-Rule Spec')}
          </button>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-t border-[var(--border-hairline)] pt-2">
          {namespaceTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] px-3 text-[11.5px] whitespace-nowrap shrink-0 border cursor-pointer ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {showRecipe && (
        <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
          <div className="text-[12.5px] font-semibold text-[var(--text-primary)]">
            {bi('Quy chuẩn thiết kế Icon RON-SHO (10 quy tắc)', 'RON-SHO AI Icon-Minting Spec (10 Rules)')}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
            {AI_ICON_MINTING_RECIPE.map((rule) => (
              <div key={rule}>{rule}</div>
            ))}
          </div>
        </div>
      )}

      {filter !== 'phosphor' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredCustom.map((spec) => {
            const isCopied = copiedName === spec.name;
            return (
              <button
                key={spec.name}
                type="button"
                data-testid={`icon-card-${spec.name}`}
                onClick={() => copySnippet(spec.name)}
                title={bi(`Nhấn để sao chép <RSIcon name="${spec.name}" />`, `Click to copy <RSIcon name="${spec.name}" />`)}
                className={`group rounded-lg border p-3.5 text-left transition-colors hover:border-[var(--border-strong)] cursor-pointer flex flex-col justify-between gap-3 min-w-0 overflow-hidden ${tileSurfaceClass}`}
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">{spec.namespace}</span>
                  <RSIcon
                    name={isCopied ? 'ui/check' : 'ui/copy'}
                    size={13}
                    state={isCopied ? 'active' : 'idle'}
                    tone={isCopied ? 'live' : 'neutral'}
                  />
                </div>

                <div className="py-2 flex items-center justify-center gap-6">
                  {compareBoth ? (
                    <>
                      <div className="flex flex-col items-center gap-1.5 min-w-[44px]">
                        <RSIcon name={spec.name} size={previewSize} state="idle" />
                        <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">idle</span>
                      </div>
                      <div className="flex flex-col items-center gap-1.5 min-w-[44px]">
                        <RSIcon
                          name={spec.name}
                          size={previewSize}
                          state="active"
                          accentDot={showAccentDot && Boolean(spec.defaultAccentDot)}
                        />
                        <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">active</span>
                      </div>
                    </>
                  ) : (
                    <RSIcon
                      name={spec.name}
                      size={previewSize}
                      state={previewState}
                      accentDot={showAccentDot && previewState === 'active' && Boolean(spec.defaultAccentDot)}
                    />
                  )}
                </div>

                <div className="pt-2.5 border-t border-[var(--border-hairline)] space-y-1 min-w-0">
                  <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">{spec.labelVi}</div>
                  <div className="font-mono-tech text-[10.5px] text-[var(--text-muted)] truncate">
                    {isCopied ? bi('Đã sao chép JSX ✓', 'Copied JSX ✓') : spec.name}
                  </div>
                  <div className="flex items-center gap-2 pt-1 text-[var(--text-muted)] min-w-0">
                    <RSIcon name={spec.name} size={14} state="idle" />
                    <RSIcon name={spec.name} size={16} state="active" />
                    <span className="font-mono-tech text-[10px] ml-auto truncate">{spec.keyline}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredPhosphor.map(([uiKey, phosphorName]) => {
            const isCopied = copiedName === uiKey;
            return (
              <button
                key={uiKey}
                type="button"
                onClick={() => copySnippet(uiKey)}
                className={`group rounded-lg border p-3.5 text-left transition-colors hover:border-[var(--border-strong)] cursor-pointer space-y-2.5 min-w-0 overflow-hidden ${tileSurfaceClass}`}
              >
                <div className="flex items-center justify-center gap-6 py-2">
                  <RSIcon name={uiKey} size={previewSize} state="idle" />
                  <RSIcon name={uiKey} size={previewSize} state="active" />
                </div>
                <div className="border-t border-[var(--border-hairline)] pt-2 min-w-0">
                  <div className="font-mono-tech text-[11.5px] text-[var(--text-primary)] truncate">
                    {isCopied ? bi('Đã chép ✓', 'Copied ✓') : uiKey}
                  </div>
                  <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
                    Phosphor: {phosphorName}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
