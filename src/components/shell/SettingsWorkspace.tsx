import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Cpu,
  Database,
  Keyboard,
  Maximize2,
  Palette,
  Search,
  Server,
  Sliders,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import {
  normalizeSettingsTab,
  useSettings,
  type UsableSettingsTabId,
} from '../../state/SettingsContext';
import { ShortcutTwoColumnGrid } from './AccessibilityShortcutsOverlay';
import { SettingsGeneralTab } from './settings/SettingsGeneralTab';
import { SettingsAppearanceTab } from './settings/SettingsAppearanceTab';
import { SettingsIconsTab } from './settings/SettingsIconsTab';
import { SettingsAiModelsTab } from './settings/SettingsAiModelsTab';
import { SettingsConnectionsTab } from './settings/SettingsConnectionsTab';
import { SettingsDataTab } from './settings/SettingsDataTab';
import { RSIcon } from '../icons/RSIcon';

export const SettingsWorkspace: React.FC = () => {
  const { locale, bi, t } = useI18n();
  const {
    settings,
    settingsOpen,
    settingsSection,
    closeSettings,
    openShortcutsOverlay,
    setSettingsSection,
  } = useSettings();

  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeTab: UsableSettingsTabId = normalizeSettingsTab(settingsSection);

  const navItems: Array<{
    id: UsableSettingsTabId;
    label: string;
    icon: React.ReactNode;
    keywords: string;
  }> = useMemo(
    () => [
      { id: 'general', label: bi('Chung & Ngôn ngữ', 'General & Language'), icon: <Sliders className="w-4 h-4 shrink-0" />, keywords: 'general profile language vi en timezone audio ngôn ngữ chung' },
      { id: 'appearance', label: bi('Giao diện & Bảng màu', 'Appearance & Palette'), icon: <Palette className="w-4 h-4 shrink-0" />, keywords: 'appearance theme dark light palette font density motion giao diện' },
      { id: 'icons', label: bi('Hệ thống Icon', 'Icon System'), icon: <RSIcon name="system/appearance" size={16} state={activeTab === 'icons' ? 'active' : 'idle'} />, keywords: 'icons sf symbols phosphor svg logo biểu tượng' },
      { id: 'ai-providers', label: bi('AI & Mô hình (:8001)', 'AI & Models (:8001)'), icon: <Cpu className="w-4 h-4 shrink-0" />, keywords: 'ai providers models keys gemini groq openrouter cloudflare probe' },
      { id: 'integrations', label: bi('Kết nối & Bridge', 'Connections & Bridge'), icon: <Server className="w-4 h-4 shrink-0" />, keywords: 'integrations endpoints 8001 3001 ping tailscale bridge kill switch' },
      { id: 'data', label: bi('Dữ liệu & Sao lưu', 'Data & Backup'), icon: <Database className="w-4 h-4 shrink-0" />, keywords: 'data backup export import json cache reset s12 clean' },
      { id: 'shortcuts', label: bi('Phím tắt & Trợ năng', 'Shortcuts & A11y'), icon: <Keyboard className="w-4 h-4 shrink-0" />, keywords: 'shortcuts hotkeys keyboard accessibility phím tắt' },
    ],
    [bi]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return navItems;
    return navItems.filter((item) => item.label.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q));
  }, [navItems, query]);

  useEffect(() => {
    if (!settingsOpen) return;
    const onK = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeSettings();
      }
    };
    window.addEventListener('keydown', onK, true);
    return () => window.removeEventListener('keydown', onK, true);
  }, [settingsOpen, closeSettings]);

  if (!settingsOpen) return null;

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2400);
  };

  const initials = settings.profile.displayName.trim().slice(0, 2).toUpperCase() || 'RO';

  return (
    <div
      data-testid="settings-workspace-modal"
      role="dialog"
      aria-modal="true"
      aria-label={t('settings.title')}
      className="no-print fixed inset-0 z-50 flex items-stretch justify-center bg-black/75"
    >
      <div className="fixed inset-0" onClick={closeSettings} aria-hidden="true" />

      <div className="relative z-10 w-full md:max-w-[960px] md:my-6 md:mx-4 bg-[var(--bg-canvas)] border border-[var(--border-strong)] flex flex-col md:flex-row overflow-hidden">
        {/* Left Navigation Column */}
        <aside className="hidden md:flex w-[240px] shrink-0 flex-col bg-[var(--bg-surface)] border-r border-[var(--border-hairline)]">
          <div className="px-3.5 pt-3.5 pb-2.5 border-b border-[var(--border-hairline)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[16px] font-bold text-[var(--text-primary)]">{t('settings.title')}</h2>
              <span className="font-mono-tech text-[10px] px-1.5 py-0.5 border border-[var(--border-hairline)] text-[var(--text-muted)]">Ctrl+,</span>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('settings.searchPlaceholder')}
                className="w-full h-8 pl-8 pr-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>
          </div>

          <div className="mx-3 mt-3 p-2 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center gap-2">
            <div className="w-7 h-7 shrink-0 flex items-center justify-center font-mono-tech text-[11px] font-bold bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-[12.5px] font-bold text-[var(--text-primary)] truncate">{settings.profile.displayName}</div>
              <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">{settings.profile.handle}</div>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
            {filteredItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`settings-nav-${item.id}`}
                  onClick={() => setSettingsSection(item.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-[12.5px] text-left border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold border-[var(--border-strong)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                  style={active ? { borderLeft: '2px solid var(--accent-primary)' } : undefined}
                >
                  <span className={active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-[var(--border-hairline)] font-mono-tech text-[10.5px] text-[var(--text-muted)] flex items-center justify-between">
            <span>RON-SHO OS</span>
            <span>{locale.toUpperCase()}</span>
          </div>
        </aside>

        {/* Right Content Column */}
        <div className="flex-1 flex flex-col min-w-0 bg-[var(--bg-canvas)]">
          <div className="h-[50px] px-4 sm:px-6 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-3 shrink-0">
            <h3 className="font-display text-[15px] font-bold text-[var(--text-primary)] truncate">
              {navItems.find((i) => i.id === activeTab)?.label ?? t('settings.title')}
            </h3>

            <div className="flex items-center gap-2 shrink-0">
              {feedback && (
                <span data-testid="settings-toast" className="font-mono-tech text-[11px] text-[var(--data-emerald)] inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {feedback}
                </span>
              )}
              <button
                type="button"
                data-testid="settings-close-btn"
                onClick={closeSettings}
                aria-label={t('common.close')}
                className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Section Strip */}
          <div className="md:hidden border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap shrink-0">
            {filteredItems.map((item) => (
              <button
                key={`mob-${item.id}`}
                type="button"
                data-testid={`mobile-settings-nav-${item.id}`}
                onClick={() => setSettingsSection(item.id)}
                className={`min-h-[40px] px-3 font-mono-tech text-[11px] border shrink-0 flex items-center gap-1.5 cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[var(--filter-active-bg)] text-[var(--filter-active-ink)] border-[var(--filter-active-bg)] font-bold'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 sm:p-6">
            <div className="max-w-3xl space-y-4">
              {activeTab === 'general' && <SettingsGeneralTab onFlash={flash} />}
              {activeTab === 'appearance' && <SettingsAppearanceTab onFlash={flash} />}
              {activeTab === 'icons' && <SettingsIconsTab onFlash={flash} />}
              {activeTab === 'ai-providers' && <SettingsAiModelsTab onFlash={flash} />}
              {activeTab === 'integrations' && <SettingsConnectionsTab onFlash={flash} />}
              {activeTab === 'data' && <SettingsDataTab onFlash={flash} />}
              {activeTab === 'shortcuts' && (
                <div data-testid="settings-tab-shortcuts" className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
                    <span className="text-[13px] text-[var(--text-secondary)]">{bi('Điều hướng nhanh bằng bàn phím', 'Keyboard navigation index')}</span>
                    <button
                      type="button"
                      onClick={openShortcutsOverlay}
                      className="h-8 px-3 font-mono-tech text-[11px] font-bold uppercase bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>{t('settings.shortcuts.openOverlay')}</span>
                    </button>
                  </div>
                  <ShortcutTwoColumnGrid compact />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
