import React from 'react';
import { Columns2, Database, FolderOpen, GitBranch, LayoutGrid, MessageSquare, MoreHorizontal, Settings, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useSettings } from '../../state/SettingsContext';
import { useUnifiedSplit } from '../../state/UnifiedSplitContext';
import { renderAppleModuleIcon } from '../icons/AppleSymbols';
import type { ModuleId } from '../../types/controlCenter';

const SYSTEM_HIGHLIGHT_IDS = new Set<ModuleId>([
  'M01_EXECUTIVE',
  'M03_WORK',
  'CMD_WORK',
  'M09_ASSETS',
  'M16_SELF_HEALTH',
  'M14_AGENT_LIVE_TRACE',
  'M08_ARCHITECTURE',
  'M20_AUTOMATION_CONTROL',
]);

const MORE_MODULES: Array<{ id: ModuleId; group: string; label: string }> = [
  { id: 'CMD_WORK', group: 'System Control', label: 'Bảng Điều phối Công việc' },
  { id: 'M09_ASSETS', group: 'System Control', label: 'Quản trị Tài sản Hệ thống' },
  { id: 'M16_SELF_HEALTH', group: 'System Control', label: 'Giám sát Sức khỏe Hệ thống' },
  { id: 'M14_AGENT_LIVE_TRACE', group: 'System Control', label: 'Nhật ký Truy vết Trực tiếp' },
  { id: 'M08_ARCHITECTURE', group: 'System Control', label: 'Kiến trúc Sống & Hợp đồng' },
  { id: 'M20_AUTOMATION_CONTROL', group: 'System Control', label: 'Tự động hóa & Tiến trình nền' },
  { id: 'M17_AI_STEWARD', group: 'Workspace AI', label: 'Trợ lý AI & Hội thoại' },
  { id: 'WS_BLOCKNOTE', group: 'Workspace AI', label: 'Trình soạn thảo Tài liệu' },
  { id: 'M21_SYSTEM_ARSENAL', group: 'Workspace AI', label: 'Kho Công cụ & Kỹ năng AI' },
  { id: 'M22_WORKFLOWS', group: 'Workspace AI', label: 'Quy trình trực quan' },
  { id: 'M23_LIBRARY', group: 'Workspace AI', label: 'Thư viện hệ thống' },
  { id: 'SUB_LIVING_ARCH_V2', group: 'More', label: 'Hồ sơ Kiến trúc 4 Tầng & MCP' },
  { id: 'M15_PROJECT_HUB', group: 'More', label: 'Quản lý Dự án' },
  { id: 'M10_KNOWLEDGE', group: 'More', label: 'Quy trình Vận hành (SOP)' },
  { id: 'M11_REPORTS', group: 'More', label: 'Trung tâm Xuất Báo cáo' },
  { id: 'M19_CHAT_TRUTH', group: 'More', label: 'Phân tích Tri thức Hội thoại' },
  { id: 'M18_AI_NOTES', group: 'More', label: 'Ghi chú AI & Bảng vẽ' },
  { id: 'M07_VERIFICATION', group: 'More', label: 'Kiểm định Chất lượng Độc lập' },
  { id: 'M05_SAFETY_LOCKS', group: 'More', label: 'Phiên AI & Khóa Tệp Độc quyền' },
  { id: 'M06_RUNTIME_OPS', group: 'More', label: 'Hạ tầng Mạng, Uptime & Hiệu suất' },
  { id: 'M12_A2A_INSPECTOR', group: 'More', label: 'Liên kết Tác nhân & Sự cố' },
  { id: 'SUB_CIRCUIT_PROBE', group: 'More', label: 'Kiểm thử Chủ động (Probes)' },
  { id: 'SUB_CODE_TOPOLOGY', group: 'More', label: 'Bản đồ Phụ thuộc Mã nguồn' },
  { id: 'SUB_MCP_BRIDGE', group: 'More', label: 'Cổng Kết nối MCP & Tích hợp' },
  { id: 'SUB_BIN_GUARDIAN', group: 'More', label: 'Cách ly & Dọn dẹp Hệ thống' },
  { id: 'SUB_AI_NOTE_SOUL', group: 'More', label: 'Bộ nhớ & Nhân cách AI' },
  { id: 'SUB_AI_MORE_TOOLS', group: 'More', label: 'Tiện ích AI Mở rộng' },
];

export const MobileBottomNav: React.FC = () => {
  const { t } = useI18n();
  const {
    activeModule,
    mobileNavOpen,
    setMobileNavOpen,
    navigate,
    setImportModalOpen,
  } = useControlCenter();
  const { openSettings } = useSettings();
  const { open: splitOpen, toggleOpen: toggleSplit } = useUnifiedSplit();

  const tabs: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'chat',
      label: 'Chat',
      icon: <MessageSquare className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      active: activeModule === 'M17_AI_STEWARD' || activeModule === 'M18_AI_NOTES',
      onClick: () => {
        setMobileNavOpen(false);
        navigate('M17_AI_STEWARD');
      },
    },
    {
      id: 'workflows',
      label: 'Workflows',
      icon: <GitBranch className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      active: activeModule === 'M22_WORKFLOWS',
      onClick: () => {
        setMobileNavOpen(false);
        navigate('M22_WORKFLOWS');
      },
    },
    {
      id: 'library',
      label: 'Thư viện',
      icon: <FolderOpen className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      active: activeModule === 'M23_LIBRARY',
      onClick: () => {
        setMobileNavOpen(false);
        navigate('M23_LIBRARY');
      },
    },
    {
      id: 'system',
      label: 'Hệ thống',
      icon: <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      active: SYSTEM_HIGHLIGHT_IDS.has(activeModule),
      onClick: () => {
        setMobileNavOpen(false);
        navigate('M01_EXECUTIVE');
      },
    },
    {
      id: 'more',
      label: 'Thêm',
      icon: <MoreHorizontal className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      active:
        mobileNavOpen ||
        (!SYSTEM_HIGHLIGHT_IDS.has(activeModule) &&
          activeModule !== 'M17_AI_STEWARD' &&
          activeModule !== 'M18_AI_NOTES' &&
          activeModule !== 'M22_WORKFLOWS' &&
          activeModule !== 'M23_LIBRARY'),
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
            aria-label="Tất cả phân khu RON-SHO OS"
            className="relative z-10 bg-[var(--bg-surface)] border-t border-[var(--border-strong)] rounded-t-2xl max-h-[80vh] flex flex-col pb-[calc(60px+env(safe-area-inset-bottom))]"
          >
            <div className="px-4 h-12 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                Hệ sinh thái RON-SHO OS
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label={t('common.close')}
                className="w-9 h-9 inline-flex items-center justify-center text-[var(--text-secondary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-3 space-y-2">
              {MORE_MODULES.map((item) => {
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      navigate(item.id);
                    }}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-lg border flex items-center justify-between gap-3 text-left ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[var(--accent-primary)] shrink-0">
                        {renderAppleModuleIcon(item.id, 15)}
                      </span>
                      <span className="text-[13px] truncate">{item.label}</span>
                    </span>
                    <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)] shrink-0">
                      {item.group}
                    </span>
                  </button>
                );
              })}

              <div className="pt-2 border-t border-[var(--border-hairline)] grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    toggleSplit();
                  }}
                  className={`min-h-[44px] px-2.5 rounded-lg border text-[12px] font-medium inline-flex items-center justify-center gap-1.5 ${
                    splitOpen
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Chia đôi</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    setImportModalOpen(true);
                  }}
                  className="min-h-[44px] px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5"
                >
                  <Database className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>Snapshot</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    openSettings('general');
                  }}
                  className="min-h-[44px] px-2.5 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Settings className="w-3.5 h-3.5 shrink-0" />
                  <span>Cài đặt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Điều hướng di động"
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
              className={`relative flex flex-col items-center justify-center gap-1 min-w-0 px-1 transition-colors cursor-pointer ${
                tab.active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {tab.active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-3 right-3 h-[2px] bg-[var(--accent-primary)]"
                />
              )}
              <span className={tab.active ? 'text-[var(--accent-primary)]' : ''}>{tab.icon}</span>
              <span className="text-[11px] font-medium truncate max-w-full">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </>
  );
};
