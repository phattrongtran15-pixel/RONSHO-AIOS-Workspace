import React from 'react';
import { GEN3_SIX_PROJECTS } from '../../config/gen3SixProjectRegistry';
import { useI18n } from '../../i18n/I18nContext';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useSettings } from '../../state/SettingsContext';
import { RSIcon } from '../icons/RSIcon';
import { getModuleRSIcon } from '../icons/moduleIconMap';
import type { ModuleId } from '../../types/controlCenter';

const SYSTEM_HIGHLIGHT_IDS = new Set<ModuleId>([
  'M01_EXECUTIVE',
  'M16_SELF_HEALTH',
  'M08_ARCHITECTURE',
  'M21_SYSTEM_ARSENAL',
  'M09_ASSETS',
  'M11_REPORTS',
]);

export const MobileBottomNav: React.FC = () => {
  const { locale, bi, t } = useI18n();
  const {
    activeModule,
    mobileNavOpen,
    setMobileNavOpen,
    navigate,
    setImportModalOpen,
  } = useControlCenter();
  const { openSettings } = useSettings();

  const tabs: Array<{
    id: string;
    label: string;
    icon: string;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'chat',
      label: bi('Chat AI', 'AI Chat'),
      icon: 'agent/atlas',
      active: activeModule === 'M17_AI_STEWARD' || activeModule === 'M18_AI_NOTES',
      onClick: () => {
        setMobileNavOpen(false);
        navigate('M17_AI_STEWARD');
      },
    },
    {
      id: 's12',
      label: 'S12',
      icon: 'knowledge/notebook',
      active: activeModule === 'WS_BLOCKNOTE',
      onClick: () => {
        setMobileNavOpen(false);
        navigate('WS_BLOCKNOTE');
      },
    },
    {
      id: 'projects',
      label: bi('Dự án', 'Projects'),
      icon: 'system/workspace',
      active: activeModule === 'M15_PROJECT_HUB' || activeModule === 'M03_WORK' || activeModule === 'CMD_WORK',
      onClick: () => {
        setMobileNavOpen(false);
        navigate('M15_PROJECT_HUB');
      },
    },
    {
      id: 'system',
      label: bi('Hệ thống', 'System'),
      icon: 'system/control-center',
      active: SYSTEM_HIGHLIGHT_IDS.has(activeModule),
      onClick: () => {
        setMobileNavOpen(false);
        navigate('M01_EXECUTIVE');
      },
    },
    {
      id: 'more',
      label: bi('Thêm', 'More'),
      icon: 'ui/grid',
      active: mobileNavOpen,
      onClick: () => setMobileNavOpen(!mobileNavOpen),
    },
  ];

  return (
    <>
      {mobileNavOpen && (
        <div className="no-print md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={bi('Tất cả phân khu RON-SHO OS', 'All RON-SHO OS Sheets')}
            className="relative z-10 bg-[var(--bg-surface)] border-t border-[var(--border-strong)] rounded-t-2xl max-h-[82dvh] flex flex-col pb-[calc(64px+env(safe-area-inset-bottom))]"
          >
            <div className="px-4 h-12 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 shrink-0">
              <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                {bi('Hệ sinh thái RON-SHO OS · 6×20', 'RON-SHO OS Ecosystem · 6×20')}
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label={t('common.close')}
                className="w-9 h-9 inline-flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
              >
                <RSIcon name="ui/close" size={16} state="idle" />
              </button>
            </div>

            <div className="overflow-y-auto p-3 space-y-3">
              {GEN3_SIX_PROJECTS.map((project) => (
                <div key={project.folderId} className="space-y-1.5">
                  <div className="px-1 font-mono-tech text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {project.code} · {locale === 'en' ? project.titleEn : project.titleVi}
                  </div>
                  <div className="space-y-1">
                    {project.sheets.map((sheet) => {
                      const active = activeModule === sheet.moduleId;
                      return (
                        <button
                          key={sheet.sheetId}
                          type="button"
                          onClick={() => {
                            setMobileNavOpen(false);
                            navigate(sheet.moduleId);
                          }}
                          className={`w-full min-h-[44px] px-3 py-2 rounded-lg border flex items-center justify-between gap-2.5 text-left cursor-pointer ${
                            active
                              ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <RSIcon
                              name={getModuleRSIcon(sheet.moduleId)}
                              size={16}
                              state={active ? 'active' : 'idle'}
                              accentDot={active}
                            />
                            <span className="text-[13px] truncate">
                              {locale === 'en' ? sheet.labelEn : sheet.labelVi}
                            </span>
                          </span>
                          <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)] shrink-0">
                            {sheet.sheetId}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="pt-2 border-t border-[var(--border-hairline)] grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    setImportModalOpen(true);
                  }}
                  className="min-h-[44px] px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RSIcon name="ui/database" size={15} state="idle" />
                  <span>Snapshot</span>
                </button>
                <button
                  type="button"
                  data-testid="mobile-drawer-icons-btn"
                  onClick={() => {
                    setMobileNavOpen(false);
                    openSettings('icons');
                  }}
                  className="min-h-[44px] px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RSIcon name="system/appearance" size={15} state="idle" />
                  <span>{bi('Icon', 'Icons')}</span>
                </button>
                <button
                  type="button"
                  data-testid="mobile-drawer-settings-btn"
                  onClick={() => {
                    setMobileNavOpen(false);
                    openSettings('general');
                  }}
                  className="min-h-[44px] px-2 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RSIcon name="ui/settings" size={15} state="active" />
                  <span>{bi('Cài đặt', 'Settings')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label={bi('Điều hướng di động', 'Mobile navigation')}
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5 h-[60px]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              aria-current={tab.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] min-w-0 px-1 transition-colors cursor-pointer ${
                tab.active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {tab.active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-3 right-3 h-[2px] bg-[var(--accent-primary)]"
                />
              )}
              <RSIcon
                name={tab.icon}
                size={18}
                state={tab.active ? 'active' : 'idle'}
                accentDot={tab.active}
              />
              <span className="text-[11px] font-medium truncate max-w-full">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </>
  );
};
