import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Search, X } from 'lucide-react';
import { RSIcon } from './RSIcon';
import {
  AI_ICON_MINTING_RECIPE,
  PHOSPHOR_UTILITY_MAP,
  RS_CUSTOM_ICON_CATALOG,
  type RSIconNamespace,
  type RSIconState,
} from './rsIconTypes';

interface RSIconGalleryModalProps {
  open: boolean;
  onClose: () => void;
}

type GalleryFilter = 'all' | 'signature' | RSIconNamespace | 'phosphor';
type SurfaceBg = 'obsidian-deep' | 'obsidian-surface';

const NAMESPACE_TABS: Array<{ id: GalleryFilter; label: string }> = [
  { id: 'all', label: 'Tất cả (50)' },
  { id: 'signature', label: '12 Cốt lõi' },
  { id: 'agent', label: 'agent/' },
  { id: 'orchestration', label: 'orchestration/' },
  { id: 'governance', label: 'governance/' },
  { id: 'knowledge', label: 'knowledge/' },
  { id: 'system', label: 'system/' },
  { id: 'phosphor', label: 'Phosphor (60)' },
];

export const RSIconGalleryModal: React.FC<RSIconGalleryModalProps> = ({ open, onClose }) => {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [query, setQuery] = useState('');
  const [previewSize, setPreviewSize] = useState<14 | 16 | 24>(24);
  const [previewState, setPreviewState] = useState<RSIconState>('active');
  const [compareBoth, setCompareBoth] = useState(true);
  const [surfaceBg, setSurfaceBg] = useState<SurfaceBg>('obsidian-deep');
  const [showAccentDot, setShowAccentDot] = useState(true);
  const [copiedName, setCopiedName] = useState<string | null>(null);
  const [showRecipe, setShowRecipe] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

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
      return (
        uiName.toLowerCase().includes(q) || phosphorName.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  if (!open) return null;

  const copySnippet = (iconName: string) => {
    const snippet = `<RSIcon name="${iconName}" size={${previewSize}} state="${previewState}" />`;
    void navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopiedName(iconName);
    window.setTimeout(() => setCopiedName((prev) => (prev === iconName ? null : prev)), 1400);
  };

  const tileSurfaceClass =
    surfaceBg === 'obsidian-deep'
      ? 'bg-[var(--bg-rail)] border-[var(--border-hairline)]'
      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]';

  return (
    <div
      data-testid="rs-icon-gallery-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Hệ thống Biểu tượng RON-SHO · SF Symbols"
      className="fixed inset-0 z-[80] bg-[var(--bg-canvas)]/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1160px] max-h-[88dvh] rounded-[var(--radius-card)] bg-[var(--bg-canvas)] border border-[var(--border-strong)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <RSIcon name="system/ronsho-mark" size={20} state="active" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)] truncate">
                  RON-SHO Icon System
                </h2>
                <span className="font-mono-tech text-[10.5px] px-2 py-0.5 rounded-[var(--radius-pill)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] shrink-0">
                  50 Custom SVG + 1,500+ Phosphor
                </span>
              </div>
              <p className="text-[11.5px] text-[var(--text-muted)] truncate">
                Chuẩn Apple SF Symbols · Lưới 24×24 · Padding 2px · Idle 1.6px → Active Solid/Duotone
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="icon-gallery-close"
            onClick={onClose}
            aria-label="Đóng thư viện icon"
            className="w-8 h-8 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Optical Inspection Controls Bar */}
        <div className="px-5 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)]/70 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          {/* Search */}
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên icon..."
              className="w-full h-8 pl-8 pr-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          {/* Optical Toggles: Size 14/16/24 · Idle/Active/Compare · Surface #12/#1E · Accent Dot */}
          <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
            <div className="inline-flex rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-0.5">
              {([14, 16, 24] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setPreviewSize(sz)}
                  className={`h-6 px-2 rounded-[var(--radius-xs)] font-mono-tech cursor-pointer transition-colors ${
                    previewSize === sz
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {sz}px
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setCompareBoth(false);
                  setPreviewState('idle');
                }}
                className={`h-6 px-2 rounded-[var(--radius-xs)] cursor-pointer transition-colors ${
                  !compareBoth && previewState === 'idle'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Idle 1.6px
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompareBoth(false);
                  setPreviewState('active');
                }}
                className={`h-6 px-2 rounded-[var(--radius-xs)] cursor-pointer transition-colors ${
                  !compareBoth && previewState === 'active'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Active Fill
              </button>
              <button
                type="button"
                onClick={() => setCompareBoth(true)}
                className={`h-6 px-2 rounded-[var(--radius-xs)] cursor-pointer transition-colors ${
                  compareBoth
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                So sánh 2 trạng thái
              </button>
            </div>

            <div className="inline-flex rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-0.5">
              <button
                type="button"
                onClick={() => setSurfaceBg('obsidian-deep')}
                className={`h-6 px-2 rounded-[var(--radius-xs)] font-mono-tech cursor-pointer transition-colors ${
                  surfaceBg === 'obsidian-deep'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Nền #12
              </button>
              <button
                type="button"
                onClick={() => setSurfaceBg('obsidian-surface')}
                className={`h-6 px-2 rounded-[var(--radius-xs)] font-mono-tech cursor-pointer transition-colors ${
                  surfaceBg === 'obsidian-surface'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Nền #1E
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAccentDot((v) => !v)}
              className={`h-7 px-2.5 rounded-[var(--radius-sm)] border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                showAccentDot
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                  : 'bg-transparent border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
              <span>Dot 2.5px</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRecipe((v) => !v)}
              className="h-7 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              {showRecipe ? 'Ẩn công thức' : 'Công thức 10 dòng'}
            </button>
          </div>
        </div>

        {/* Namespace Filter Tabs */}
        <div className="px-5 border-b border-[var(--border-hairline)] flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          {NAMESPACE_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative h-10 px-3 text-[12px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute left-2 right-2 bottom-0 h-[2px] rounded-full bg-[var(--accent-primary)]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {showRecipe && (
            <div className="p-4 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-2">
              <div className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                Tầng 3 · Công thức AI Icon-Minting (10 quy tắc chuẩn hóa vĩnh viễn)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                {AI_ICON_MINTING_RECIPE.map((rule) => (
                  <div key={rule}>{rule}</div>
                ))}
              </div>
            </div>
          )}

          {filter !== 'phosphor' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {filteredCustom.map((spec) => {
                const isCopied = copiedName === spec.name;
                return (
                  <button
                    key={spec.name}
                    type="button"
                    onClick={() => copySnippet(spec.name)}
                    title={`Nhấn để sao chép <RSIcon name="${spec.name}" />`}
                    className={`group rounded-[var(--radius-card)] border p-3.5 text-left transition-colors hover:border-[var(--border-strong)] cursor-pointer flex flex-col justify-between gap-3 ${tileSurfaceClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                        {spec.namespace}
                      </span>
                      <span className="text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity">
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-[var(--status-ok)]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </span>
                    </div>

                    {/* Optical Icon Stage */}
                    <div className="py-2 flex items-center justify-center gap-4">
                      {compareBoth ? (
                        <>
                          <div className="flex flex-col items-center gap-1">
                            <RSIcon
                              name={spec.name}
                              size={previewSize}
                              state="idle"
                            />
                            <span className="font-mono-tech text-[9.5px] text-[var(--text-muted)]">
                              idle
                            </span>
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <RSIcon
                              name={spec.name}
                              size={previewSize}
                              state="active"
                              accentDot={showAccentDot && Boolean(spec.defaultAccentDot)}
                            />
                            <span className="font-mono-tech text-[9.5px] text-[var(--text-secondary)]">
                              active
                            </span>
                          </div>
                        </>
                      ) : (
                        <RSIcon
                          name={spec.name}
                          size={previewSize}
                          state={previewState}
                          accentDot={
                            showAccentDot &&
                            previewState === 'active' &&
                            Boolean(spec.defaultAccentDot)
                          }
                        />
                      )}
                    </div>

                    {/* Multi-size micro verification strip (14 · 16 · 24) */}
                    <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1">
                      <div className="text-[12px] font-medium text-[var(--text-primary)] truncate">
                        {spec.labelVi}
                      </div>
                      <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
                        {isCopied ? 'Đã sao chép JSX ✓' : spec.name}
                      </div>
                      <div className="flex items-center gap-2 pt-1 opacity-75">
                        <RSIcon name={spec.name} size={14} state="idle" />
                        <RSIcon name={spec.name} size={16} state="active" />
                        <span className="font-mono-tech text-[9.5px] text-[var(--text-muted)] ml-auto">
                          {spec.keyline}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
              {filteredPhosphor.map(([uiKey, phosphorName]) => {
                const isCopied = copiedName === uiKey;
                return (
                  <button
                    key={uiKey}
                    type="button"
                    onClick={() => copySnippet(uiKey)}
                    className={`group rounded-[var(--radius-card)] border p-3 text-left transition-colors hover:border-[var(--border-strong)] cursor-pointer space-y-2.5 ${tileSurfaceClass}`}
                  >
                    <div className="flex items-center justify-center gap-3.5 py-2">
                      <RSIcon name={uiKey} size={previewSize} state="idle" />
                      <RSIcon name={uiKey} size={previewSize} state="active" />
                    </div>
                    <div className="border-t border-[var(--border-hairline)] pt-2">
                      <div className="font-mono-tech text-[11px] text-[var(--text-primary)] truncate">
                        {isCopied ? 'Đã chép ✓' : uiKey}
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
      </div>
    </div>
  );
};
