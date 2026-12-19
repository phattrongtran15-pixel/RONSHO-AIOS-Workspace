import React, { useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Database,
  Moon,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useSettings } from '../../state/SettingsContext';
import { useAiosAdapter } from '../../state/AiosAdapterContext';
import { useUnifiedSplit } from '../../state/UnifiedSplitContext';
import { renderAppleModuleIcon } from '../icons/AppleSymbols';
import type { ModuleId } from '../../types/controlCenter';

interface NavGroupItem {
  id: ModuleId;
  label: string;
  shortTag?: string;
  severity?: 'nominal' | 'warning' | 'critical';
}

interface NavGroup {
  id: string;
  title: string;
  items: NavGroupItem[];
}

export const SidebarNav: React.FC = () => {
  const { settings, resolvedTheme, openSettings, toggleDarkLight } = useSettings();
  const { diagnosticReport } = useAiosAdapter();
  const { open: splitOpen, toggleOpen: toggleSplit } = useUnifiedSplit();
  const {
    snapshot,
    activeModule,
    sidebarCollapsed,
    navigate,
    setSidebarCollapsed,
    setCommandPaletteOpen,
    setImportModalOpen,
  } = useControlCenter();

  const p0Decisions = useMemo(
    () => snapshot.decisions.filter((d) => d.priority === 'P0').length,
    [snapshot.decisions]
  );
  const degradedServices = useMemo(
    () =>
      snapshot.services.filter(
        (s) => s.semanticStatus === 'DEGRADED' || s.semanticStatus === 'ERROR_404'
      ).length,
    [snapshot.services]
  );

  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        id: 'system-control',
        title: 'Điều hành 3 Miền',
        items: [
          { id: 'M01_EXECUTIVE', label: 'Tổng quan Điều hành' },
          {
            id: 'M03_WORK',
            label: 'Công việc & Phê duyệt',
            shortTag: p0Decisions > 0 ? `${p0Decisions} P0` : `${snapshot.works.length}`,
            severity: p0Decisions > 0 ? 'warning' : 'nominal',
          },
          { id: 'CMD_WORK', label: 'Điều độ Đa chiều' },
          { id: 'M09_ASSETS', label: 'Quản trị Tài sản' },
          {
            id: 'M16_SELF_HEALTH',
            label: 'Giám sát 5-Trụ',
            shortTag:
              degradedServices + diagnosticReport.sick_count > 0
                ? `${degradedServices + diagnosticReport.sick_count} lỗi`
                : 'Ổn định',
            severity:
              degradedServices + diagnosticReport.sick_count > 0 ? 'critical' : 'nominal',
          },
          { id: 'M14_AGENT_LIVE_TRACE', label: 'Nhật ký Thực thi' },
          { id: 'M08_ARCHITECTURE', label: 'Kiến trúc Hệ thống' },
          { id: 'M20_AUTOMATION_CONTROL', label: 'Automation & Worker' },
          { id: 'M21_SYSTEM_ARSENAL', label: 'System Arsenal' },
        ],
      },
      {
        id: 'workspace-ai',
        title: 'Workspace AI',
        items: [
          { id: 'M17_AI_STEWARD', label: 'AI Chat & Steward' },
          {
            id: 'WS_ROUTING_43',
            label: 'Routing Studio 43',
            shortTag: '43',
            severity: 'nominal',
          },
          { id: 'WS_BLOCKNOTE', label: 'BlockNote Studio' },
          { id: 'WS_TOPOLOGY_3D', label: '3D Topology' },
        ],
      },
      {
        id: 'projects-more',
        title: 'Dự án & Tri thức',
        items: [
          { id: 'M15_PROJECT_HUB', label: 'Dự án Sống' },
          { id: 'M10_KNOWLEDGE', label: 'Quy trình & SOP' },
          { id: 'M11_REPORTS', label: 'Xuất bản Báo cáo' },
          { id: 'M19_CHAT_TRUTH', label: 'Chat-to-Truth' },
        ],
      },
    ],
    [p0Decisions, snapshot.works.length, degradedServices, diagnosticReport.sick_count]
  );

  const collapsed = sidebarCollapsed;

  return (
    <aside
      data-testid="ronsho-unified-sidebar"
      aria-label="Điều hướng hợp nhất RON-SHO OS"
      className={`no-print hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] transition-[width] duration-150 ${
        collapsed ? 'w-[60px]' : 'w-[248px]'
      }`}
    >
      {/* Brand + Collapse Header (flush h-12 with Top CommandBar) */}
      <div className="h-12 shrink-0 px-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('M01_EXECUTIVE')}
          aria-label="RON-SHO Unified OS Trang chủ"
          className="flex items-center gap-2.5 min-w-0 cursor-pointer"
        >
          <BrandLogo compact size={24} />
          {!collapsed && (
            <span className="font-display text-[14px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap truncate">
              RON-SHO OS
            </span>
          )}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Thu gọn thanh điều hướng"
            title="Thu gọn Sidebar (Ctrl+B)"
            className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Search / Expand Control */}
      <div className="px-2.5 pt-2.5 pb-1.5 shrink-0 space-y-1.5">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Mở rộng thanh điều hướng"
              title="Mở rộng Sidebar (Ctrl+B)"
              className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Tìm nhanh (Ctrl+K)"
              title="Command Palette (Ctrl+K)"
              className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            data-testid="sidebar-global-search"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Mở Command Palette (Ctrl+K)"
            className="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] flex items-center justify-between gap-2 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              <span className="truncate">Tìm nhanh hệ thống...</span>
            </span>
            <kbd className="font-mono-tech text-[10px] text-[var(--text-muted)] shrink-0">
              Ctrl+K
            </kbd>
          </button>
        )}
      </div>

      {/* Unified Scrollable Navigation Groups */}
      <nav
        aria-label="Phân khu hệ sinh thái RON-SHO"
        className="flex-1 min-h-0 overflow-y-auto px-2.5 py-2 space-y-4"
      >
        {navGroups.map((group) => (
          <div key={group.id} className="space-y-0.5">
            {!collapsed && (
              <div className="px-2 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const active = activeModule === item.id;
              const tagColor =
                item.severity === 'critical'
                  ? 'text-red-500 dark:text-red-400 font-semibold'
                  : item.severity === 'warning'
                    ? 'text-amber-600 dark:text-amber-400 font-semibold'
                    : 'text-[var(--text-muted)]';

              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`sidebar-nav-${item.id}`}
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  title={item.label}
                  className={`w-full flex items-center ${
                    collapsed ? 'justify-center h-9 px-0' : 'justify-between gap-2 px-2 py-1.5'
                  } rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold border border-[var(--border-strong)]'
                      : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-md inline-flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {renderAppleModuleIcon(item.id, 14)}
                    </span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.shortTag && (
                    <span className={`font-mono-tech text-[10.5px] tabular-nums shrink-0 ${tagColor}`}>
                      {item.shortTag}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Compact Footer Dock */}
      <div className="shrink-0 p-2.5 border-t border-[var(--border-hairline)] space-y-1.5">
        {!collapsed ? (
          <>
            <button
              type="button"
              onClick={toggleSplit}
              aria-pressed={splitOpen}
              className={`w-full h-8 px-2.5 rounded-lg border text-[12px] font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                splitOpen
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--text-primary)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Columns2 className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                <span className="truncate">Chế độ Chia đôi</span>
              </span>
              <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                {splitOpen ? 'BẬT' : 'TẮT'}
              </span>
            </button>

            <div className="flex items-center justify-between gap-1 pt-0.5">
              <button
                type="button"
                onClick={toggleDarkLight}
                aria-label={resolvedTheme === 'dark' ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
                title={resolvedTheme === 'dark' ? 'Nền sáng' : 'Nền tối'}
                className="flex-1 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] inline-flex items-center justify-center gap-1.5 text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                )}
                <span>{resolvedTheme === 'dark' ? 'Sáng' : 'Tối'}</span>
              </button>

              <button
                type="button"
                onClick={() => setImportModalOpen(true)}
                aria-label="Nguồn Snapshot"
                title="Quản lý Snapshot"
                className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => openSettings('general')}
                aria-label="Cài đặt hệ thống (Ctrl+,)"
                title={`Cài đặt · ${settings.profile.displayName}`}
                className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={toggleDarkLight}
              aria-label="Đổi giao diện Sáng / Tối"
              className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-[var(--accent-primary)]" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--accent-primary)]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => openSettings('general')}
              aria-label="Cài đặt hệ thống"
              className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
