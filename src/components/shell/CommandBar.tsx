import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Columns2,
  PanelRight,
  Search,
  Settings,
} from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { BrandLogo } from '../BrandLogo';
import { getModuleMeta, useControlCenter } from '../../state/ControlCenterContext';
import { getWorkspaceDomainMeta } from '../../data/moduleTaxonomy';
import { useSettings } from '../../state/SettingsContext';
import { useI18n } from '../../i18n/I18nContext';
import { useUnifiedSplit } from '../../state/UnifiedSplitContext';
import { RuntimeModeBadge } from './RuntimeModeBadge';
import { SheetRunbookDrawer } from './SheetRunbookDrawer';

export const CommandBar: React.FC = () => {
  const { locale, toggleLocale, t, bi } = useI18n();
  const { openSettings } = useSettings();
  const { open: splitOpen, toggleOpen: toggleSplit } = useUnifiedSplit();
  const [runbookOpen, setRunbookOpen] = useState(false);
  const {
    activeModule,
    selection,
    inspectorOpen,
    canGoBack,
    canGoForward,
    goBack,
    goForward,
    setInspectorOpen,
    setCommandPaletteOpen,
    navigate,
  } = useControlCenter();

  const currentMeta = getModuleMeta(activeModule);
  const domainMeta = getWorkspaceDomainMeta(currentMeta.workspaceDomain);

  return (
    <header
      data-testid="top-header"
      className="no-print sticky top-0 z-30 shrink-0 h-12 bg-[var(--bg-frame,var(--bg-canvas))]/95 openbot-glass-panel backdrop-blur-md border-b border-[var(--border-hairline)] flex items-center min-w-0"
    >
      {/* Mobile Header (< md) */}
      <div className="flex md:hidden items-center justify-between gap-2 px-3 w-full min-w-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => navigate('M01_EXECUTIVE')}
            aria-label={bi('RON-SHO Trang chủ', 'RON-SHO Home')}
            className="shrink-0 cursor-pointer"
          >
            <BrandLogo compact size={24} />
          </button>
          <span className="font-display text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
            {t(`mod.${activeModule}.short`)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="mobile-runbook-btn"
            onClick={() => setRunbookOpen(true)}
            aria-label={bi('Mở Runbook trang này', 'Open Sheet Runbook')}
            className="h-[38px] min-h-[38px] px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] inline-flex items-center justify-center gap-1 text-[10.5px] font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            <RSIcon name="knowledge/citation-source" size={14} state="idle" />
          </button>
          <button
            type="button"
            data-testid="mobile-lang-toggle"
            onClick={toggleLocale}
            aria-label={t('nav.switchLang')}
            className="h-[38px] min-h-[38px] min-w-[38px] px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono-tech text-[10.5px] font-bold text-[var(--text-primary)] cursor-pointer inline-flex items-center justify-center"
          >
            {locale.toUpperCase()}
          </button>
          <RuntimeModeBadge inline />
          <button
            type="button"
            data-testid="mobile-search-btn"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label={bi('Tìm nhanh (Ctrl+K)', 'Quick Search (Ctrl+K)')}
            className="w-[38px] h-[38px] min-h-[38px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] inline-flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="mobile-settings-btn"
            onClick={() => openSettings('general')}
            aria-label={t('nav.settings')}
            title={bi('Cài đặt (Ctrl+,)', 'Settings (Ctrl+,)')}
            className="w-[38px] h-[38px] min-h-[38px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] inline-flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Desktop Unified Top Bar (md+) — Clean Non-Overlapping 3-Zone Flex Layout */}
      <div className="hidden md:flex flex-1 items-center justify-between gap-3 px-4 lg:px-5 min-w-0">
        {/* Zone 1: Back/Forward + Breadcrumb */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] shrink-0 overflow-hidden">
            <button
              type="button"
              onClick={goBack}
              disabled={!canGoBack}
              aria-label={t('nav.back')}
              className="w-7 h-7 inline-flex items-center justify-center text-[var(--text-primary)] disabled:opacity-30 hover:bg-[var(--bg-hover)] cursor-pointer disabled:cursor-default"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={goForward}
              disabled={!canGoForward}
              aria-label={t('nav.forward')}
              className="w-7 h-7 inline-flex items-center justify-center border-l border-[var(--border-hairline)] text-[var(--text-primary)] disabled:opacity-30 hover:bg-[var(--bg-hover)] cursor-pointer disabled:cursor-default"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12.5px] min-w-0 flex-1 overflow-hidden">
            <button
              type="button"
              onClick={() => navigate(domainMeta.defaultModuleId)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap hidden xl:inline shrink-0 cursor-pointer"
            >
              {bi(domainMeta.labelVi, domainMeta.labelEn)}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] hidden xl:inline shrink-0" />
            <span className="font-semibold text-[var(--text-primary)] truncate min-w-[72px]">
              {t(`mod.${activeModule}.short`)}
            </span>
            {selection && (
              <span className="hidden 2xl:inline-flex items-center gap-1.5 min-w-0">
                <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                <span className="font-mono-tech text-[11.5px] text-[var(--accent-kicker)] truncate">
                  {selection.id}
                </span>
              </span>
            )}
          </nav>
        </div>

        {/* Zone 3: Right Utility Cluster */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="topbar-runbook-btn"
            onClick={() => setRunbookOpen(true)}
            aria-label={bi('Hướng dẫn & Giá trị Trang', 'Sheet Runbook & Value Audit')}
            className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[11.5px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shrink-0"
          >
            <RSIcon name="knowledge/citation-source" size={14} state="idle" />
            <span>Runbook</span>
          </button>

          <button
            type="button"
            data-testid="topbar-command-palette-btn"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label={bi('Tìm nhanh (Ctrl+K)', 'Quick Search (Ctrl+K)')}
            className="hidden xl:flex items-center justify-between gap-2 w-40 h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
          >
            <span className="flex items-center gap-1.5 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{bi('Tìm nhanh...', 'Quick search...')}</span>
            </span>
            <kbd className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-hairline)] shrink-0">
              Ctrl+K
            </kbd>
          </button>

          <button
            type="button"
            data-testid="topbar-lang-toggle"
            onClick={toggleLocale}
            aria-label={t('nav.switchLang')}
            title={t('nav.switchLang')}
            className="h-8 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] font-mono-tech text-[10.5px] font-bold text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors shrink-0"
          >
            <RSIcon name="Translate" size={14} state="idle" />
            <span className={locale === 'vi' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}>VI</span>
            <span className="text-[var(--text-muted)]">/</span>
            <span className={locale === 'en' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}>EN</span>
          </button>

          <RuntimeModeBadge inline />

          <button
            type="button"
            data-testid="topbar-split-view-toggle"
            onClick={toggleSplit}
            aria-pressed={splitOpen}
            className={`h-8 px-2.5 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              splitOpen
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5 shrink-0" />
            <span>{splitOpen ? bi('Đóng chia đôi', 'Close Split') : bi('Chia đôi', 'Split')}</span>
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen(!inspectorOpen)}
            aria-pressed={inspectorOpen}
            aria-label={t('nav.inspector')}
            title={bi('Chi tiết (])', 'Inspector (])')}
            className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center cursor-pointer transition-colors ${
              inspectorOpen
                ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => openSettings('general')}
            aria-label={t('nav.settings')}
            title={bi('Cài đặt (Ctrl+,)', 'Settings (Ctrl+,)')}
            className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
      <SheetRunbookDrawer open={runbookOpen} onClose={() => setRunbookOpen(false)} />
    </header>
  );
};
