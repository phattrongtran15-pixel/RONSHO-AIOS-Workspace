import React from 'react';
import { Columns2, Database, Settings, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useSettings } from '../../state/SettingsContext';
import { useUnifiedSplit } from '../../state/UnifiedSplitContext';
import { renderAppleModuleIcon, SfEllipsisCircle } from '../icons/AppleSymbols';
import type { ModuleId } from '../../types/controlCenter';

const MORE_MODULES: Array<{ id: ModuleId; group: string; label: string }> = [
  { id: 'CMD_WORK', group: 'System Control', label: 'Bảng Điều phối Công việc' },
  { id: 'M09_ASSETS', group: 'System Control', label: 'Quản trị Tài sản Hệ thống' },
  { id: 'M16_SELF_HEALTH', group: 'System Control', label: 'Giám sát Sức khỏe Hệ thống' },
  { id: 'M14_AGENT_LIVE_TRACE', group: 'System Control', label: 'Nhật ký Truy vết Trực tiếp' },
  { id: 'M08_ARCHITECTURE', group: 'System Control', label: 'Kiến trúc Sống & Hợp đồng' },
  { id: 'M20_AUTOMATION_CONTROL', group: 'System Control', label: 'Tự động hóa & Tiến trình nền' },
  { id: 'M17_AI_STEWARD', group: 'Workspace AI', label: 'Trợ lý AI & Hội thoại' },
  { id: 'WS_BLOCKNOTE', group: 'Workspace AI', label: 'Trình soạn thảo Tài liệu' },
  { id: 'WS_TOPOLOGY_3D', group: 'Workspace AI', label: 'Sơ đồ Mạng lưới 3D' },
  { id: 'M21_SYSTEM_ARSENAL', group: 'Workspace AI', label: 'Kho Công cụ & Kỹ năng AI' },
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
      id: 'exec',
      label: 'Tổng quan',
      icon: renderAppleModuleIcon('M01_EXECUTIVE', 18),
      active: activeModule === 'M01_EXECUTIVE',
      onClick: () => {
        setMobileNavOpen(false);
        navigate('M01_EXECUTIVE');
      },
    },
    {
      id: 'work',
      label: 'Công việc',
      icon: renderAppleModuleIcon('M03_WORK', 18),
      active: activeModule === 'M03_WORK' || activeModule === 'CMD_WORK',
      onClick: () => {
        setMobileNavOpen(false);
        navigate('M03_WORK');
      },
    },
    {
      id: 'routing',
      label: 'Mô hình AI',
      icon: renderAppleModuleIcon('WS_ROUTING_43', 18),
      active: activeModule === 'WS_ROUTING_43',
      onClick: () => {
        setMobileNavOpen(false);
        navigate('WS_ROUTING_43');
      },
    },
    {
      id: 'split',
      label: 'Workspace',
      icon: <Columns2 className="w-[18px] h-[18px]" />,
      active: splitOpen,
      onClick: () => {
        setMobileNavOpen(false);
        toggleSplit();
      },
    },
    {
      id: 'more',
      label: 'Thêm',
      icon: <SfEllipsisCircle size={18} />,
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

              <div className="pt-2 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    setImportModalOpen(true);
                  }}
                  className="min-h-[44px] px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-2"
                >
                  <Database className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Snapshot</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    openSettings('general');
                  }}
                  className="min-h-[44px] px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Settings className="w-3.5 h-3.5" />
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
        <div className="grid grid-cols-5 h-[56px]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              aria-current={tab.active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-0 px-1 ${
                tab.active ? 'text-[var(--accent-primary)] font-semibold' : 'text-[var(--text-muted)]'
              }`}
            >
              {tab.icon}
              <span className="text-[10.5px] truncate max-w-full">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </>
  );
};
