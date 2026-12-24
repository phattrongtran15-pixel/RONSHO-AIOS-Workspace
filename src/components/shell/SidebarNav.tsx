import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Database, FolderPlus, Moon, RotateCcw, Search, Sun, X } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { RSIcon } from '../icons/RSIcon';
import { RSIconGalleryModal } from '../icons/RSIconGalleryModal';
import { PaneResizeHandle } from './PaneResizeHandle';
import { useResizablePane } from './useResizablePane';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useSettings } from '../../state/SettingsContext';
import { useAiosAdapter } from '../../state/AiosAdapterContext';
import { useI18n } from '../../i18n/I18nContext';
import type { ModuleId } from '../../types/controlCenter';
import {
  applyFolderOrder,
  deleteCustomFolder,
  hasSidebarCustomizations,
  loadSidebarCustomConfig,
  normalizeMainFolderOrder,
  renameSidebarFolder,
  type DefaultSidebarFolderId,
  type SidebarCustomConfig,
  type SidebarFolderId,
} from './sidebarCustomConfig';
import { GEN3_SIX_PROJECTS } from '../../config/gen3SixProjectRegistry';
import type { SidebarRowItem } from './SidebarItemRow';
import { SidebarFolderTree } from './SidebarFolderTree';
import { useSidebarDragAndConfig, type SidebarOrderedFolder } from './useSidebarDragAndConfig';

interface NavFolderItem {
  id: ModuleId;
  label: string;
  shortTag?: string;
  severity?: 'nominal' | 'warning' | 'critical';
}

interface DefaultNavFolder {
  id: DefaultSidebarFolderId;
  title: string;
  commitmentVi?: string;
  items: NavFolderItem[];
}

export const SidebarNav: React.FC = () => {
  const { locale, bi } = useI18n();
  const { resolvedTheme, toggleDarkLight } = useSettings();
  const { diagnosticReport } = useAiosAdapter();
  const {
    snapshot,
    activeModule,
    sidebarCollapsed,
    navigate,
    setSidebarCollapsed,
    setCommandPaletteOpen,
    setImportModalOpen,
  } = useControlCenter();
  const collapsed = sidebarCollapsed;

  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({
    'p1-ai-command': true,
    'p2-work-projects': true,
    'p3-a2a-automation': true,
    'p4-truth-governance': true,
    'p5-system-control': true,
    'p6-arsenal-assets': true,
  });
  const [customConfig, setCustomConfig] = useState<SidebarCustomConfig>(() => loadSidebarCustomConfig());
  const [iconGalleryOpen, setIconGalleryOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  const pane = useResizablePane({
    storageKey: 'ronsho_sidebar_width_left',
    defaultWidth: 268,
    minWidth: 210,
    maxWidth: 420,
    edge: 'right',
    collapseThreshold: 145,
    onCollapse: () => setSidebarCollapsed(true),
  });

  const toggleFolder = (id: SidebarFolderId) => {
    setOpenFolders((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const p0Decisions = useMemo(
    () => snapshot.works.filter((w) => w.priority === 'P0' && w.state !== 'ACCEPTED').length,
    [snapshot.works]
  );
  const degradedServices = useMemo(
    () => snapshot.services.filter((s) => s.semanticStatus === 'DEGRADED' || s.semanticStatus === 'ERROR_404').length,
    [snapshot.services]
  );

  const rawNavFolders: DefaultNavFolder[] = useMemo(
    () =>
      GEN3_SIX_PROJECTS.map((proj) => ({
        id: proj.folderId,
        title: locale === 'en' ? proj.titleEn : proj.titleVi,
        commitmentVi: locale === 'en' ? proj.commitmentEn : proj.commitmentVi,
        items: proj.sheets.map((sh) => {
          const item: NavFolderItem = { id: sh.moduleId, label: locale === 'en' ? sh.labelEn : sh.labelVi };
          if (sh.moduleId === 'M03_WORK') {
            item.shortTag = p0Decisions > 0 ? `${p0Decisions} P0` : `${snapshot.works.length}`;
            item.severity = p0Decisions > 0 ? 'warning' : 'nominal';
          } else if (sh.moduleId === 'M16_SELF_HEALTH') {
            const totalSick = degradedServices + diagnosticReport.sick_count;
            item.shortTag = totalSick > 0 ? `${totalSick} ${locale === 'en' ? 'err' : 'lỗi'}` : locale === 'en' ? 'Healthy' : 'Ổn định';
            item.severity = totalSick > 0 ? 'critical' : 'nominal';
          } else if (sh.moduleId === 'WS_ROUTING_43') {
            item.shortTag = '43';
            item.severity = 'nominal';
          } else if (sh.moduleId === 'M19_CHAT_TRUTH') {
            item.shortTag = 'Gen3';
            item.severity = 'nominal';
          }
          return item;
        }),
      })),
    [locale, p0Decisions, snapshot.works.length, degradedServices, diagnosticReport.sick_count]
  );

  const pinnedSet = useMemo(() => new Set(customConfig.pinnedIds), [customConfig.pinnedIds]);
  const toRowItem = useCallback(
    (item: NavFolderItem): SidebarRowItem => {
      const override = customConfig.customLabels[item.id];
      const hasOverride = typeof override === 'string' && override.trim().length > 0;
      return {
        id: item.id,
        defaultLabel: item.label,
        label: hasOverride ? override : item.label,
        isRenamed: hasOverride,
        isPinned: pinnedSet.has(item.id),
        shortTag: item.shortTag,
        severity: item.severity,
      };
    },
    [customConfig.customLabels, pinnedSet]
  );

  const orderedFolders: SidebarOrderedFolder[] = useMemo(() => {
    const folderBuckets = new Map<SidebarFolderId, NavFolderItem[]>();
    const folderDefs = new Map<SidebarFolderId, { defaultTitle: string; title: string; commitmentVi?: string; isRenamed: boolean; isCustom: boolean }>();
    for (const def of rawNavFolders) {
      folderBuckets.set(def.id, []);
      const customLabel = customConfig.customFolderLabels[def.id];
      const hasOverride = typeof customLabel === 'string' && customLabel.trim().length > 0;
      folderDefs.set(def.id, {
        defaultTitle: def.title,
        title: hasOverride ? customLabel : def.title,
        commitmentVi: def.commitmentVi,
        isRenamed: hasOverride,
        isCustom: false,
      });
    }
    for (const cf of customConfig.customFolders) {
      folderBuckets.set(cf.id, []);
      folderDefs.set(cf.id, { defaultTitle: cf.title, title: cf.title, isRenamed: false, isCustom: true });
    }
    for (const def of rawNavFolders) {
      for (const item of def.items) {
        const assigned = customConfig.itemFolderOverrides[item.id];
        folderBuckets.get(assigned && folderBuckets.has(assigned) ? assigned : def.id)?.push(item);
      }
    }
    const order = normalizeMainFolderOrder(customConfig.mainFolderOrder, customConfig.customFolders);
    return order
      .map((id) => {
        const meta = folderDefs.get(id);
        const bucket = folderBuckets.get(id);
        if (!meta || !bucket) return null;
        return {
          id,
          ...meta,
          items: applyFolderOrder(bucket, customConfig.folderOrders[id]).map(toRowItem),
        };
      })
      .filter((f): f is SidebarOrderedFolder => Boolean(f));
  }, [rawNavFolders, customConfig.customFolderLabels, customConfig.customFolders, customConfig.itemFolderOverrides, customConfig.folderOrders, customConfig.mainFolderOrder, toRowItem]);

  const availableFolderOptions = useMemo(() => orderedFolders.map((f) => ({ id: f.id, title: f.title })), [orderedFolders]);
  const pinnedItems = useMemo(() => {
    const map = new Map<ModuleId, SidebarRowItem>();
    for (const f of orderedFolders) for (const item of f.items) map.set(item.id, item);
    return customConfig.pinnedIds.map((id) => map.get(id)).filter((x): x is SidebarRowItem => Boolean(x));
  }, [customConfig.pinnedIds, orderedFolders]);

  const drag = useSidebarDragAndConfig({
    collapsed,
    navRef,
    pinnedItems,
    orderedFolders,
    customConfig,
    setCustomConfig,
    setOpenFolders,
  });

  const totalReportCount = useMemo(() => orderedFolders.reduce((sum, f) => sum + f.items.length, 0), [orderedFolders]);
  const customized = hasSidebarCustomizations(customConfig);

  return (
    <aside
      data-testid="ronsho-unified-sidebar"
      aria-label={bi('Điều hướng RON-SHO OS', 'RON-SHO OS Navigation')}
      data-dragging={pane.isDragging ? 'true' : 'false'}
      style={{ width: collapsed ? '60px' : `${pane.width}px` }}
      className="no-print resizable-pane-shell hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--bg-rail)] border-r border-[var(--border-hairline)]"
    >
      <div className="h-12 shrink-0 px-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
        <button type="button" onClick={() => navigate('M01_EXECUTIVE')} aria-label="RON-SHO OS" className="flex items-center gap-2.5 min-w-0 cursor-pointer">
          <BrandLogo compact size={24} />
          {!collapsed && <span className="font-display text-[14px] font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap truncate">RON-SHO OS</span>}
        </button>
        {!collapsed && (
          <button type="button" onClick={() => setSidebarCollapsed(true)} aria-label={bi('Thu gọn thanh bên', 'Collapse sidebar')} title="Ctrl+B" className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0">
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="px-2.5 pt-2.5 pb-1.5 shrink-0 space-y-1.5">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5">
            <button type="button" onClick={() => setSidebarCollapsed(false)} aria-label={bi('Mở rộng thanh bên', 'Expand sidebar')} title="Ctrl+B" className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setCommandPaletteOpen(true)} aria-label="Command Palette (Ctrl+K)" title="Ctrl+K" className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
              <Search className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="px-1 pt-0.5 flex items-center justify-between gap-1 text-[10.5px] font-mono-tech text-[var(--text-muted)]">
              <span className="truncate">{orderedFolders.length} {bi('DỰ ÁN', 'PROJECTS')} · {totalReportCount} {bi('TRANG', 'SHEETS')}</span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <button type="button" data-testid="sidebar-add-folder" onClick={() => { drag.setCreatingFolder((v) => !v); drag.setNewFolderTitle(''); }} aria-label={bi('Tạo thư mục', 'New folder')} title={bi('Tạo thư mục mới', 'New sidebar folder')} className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer">
                  <FolderPlus className="w-3.5 h-3.5" />
                </button>
                {customized && (
                  <button type="button" data-testid="sidebar-reset-custom" onClick={drag.handleResetCustom} aria-label={bi('Đặt lại bố cục', 'Reset layout')} title={bi('Khôi phục mặc định', 'Reset default layout')} className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer">
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </span>
            </div>
            {drag.creatingFolder && (
              <div className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--accent-primary)]">
                <input ref={drag.newFolderInputRef} data-testid="sidebar-new-folder-input" type="text" value={drag.newFolderTitle} maxLength={48} placeholder={bi('Tên thư mục mới...', 'New folder name...')} onChange={(e) => drag.setNewFolderTitle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') drag.commitCreateFolder(); if (e.key === 'Escape') { drag.setCreatingFolder(false); drag.setNewFolderTitle(''); } }} className="flex-1 min-w-0 bg-transparent text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none px-1" />
                <button type="button" data-testid="sidebar-new-folder-save" onClick={drag.commitCreateFolder} className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"><Check className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => { drag.setCreatingFolder(false); drag.setNewFolderTitle(''); }} className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"><X className="w-3.5 h-3.5" /></button>
              </div>
            )}
          </>
        )}
      </div>

      {drag.dragState && !collapsed && (
        <div className="mx-2.5 mb-1 px-2 py-1 rounded-md border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 text-[10.5px] font-medium text-[var(--text-primary)] truncate">
          {drag.dragState.kind === 'folder' ? bi('Thả để đổi vị trí thư mục', 'Drop to reorder folder') : bi('Thả để đổi vị trí trang', 'Drop to reorder sheet')}
        </div>
      )}

      <SidebarFolderTree
        navRef={navRef}
        collapsed={collapsed}
        activeModule={activeModule}
        customConfig={customConfig}
        setCustomConfig={setCustomConfig}
        openFolders={openFolders}
        toggleFolder={toggleFolder}
        pinnedItems={pinnedItems}
        orderedFolders={orderedFolders}
        availableFolderOptions={availableFolderOptions}
        dragState={drag.dragState}
        openMenuKey={drag.openMenuKey}
        setOpenMenuKey={drag.setOpenMenuKey}
        editingFolderId={drag.editingFolderId}
        setEditingFolderId={drag.setEditingFolderId}
        folderDraftTitle={drag.folderDraftTitle}
        setFolderDraftTitle={drag.setFolderDraftTitle}
        holdingFolderId={drag.holdingFolderId}
        folderRenameInputRef={drag.folderRenameInputRef}
        suppressFolderClickRef={drag.suppressFolderClickRef}
        onNavigate={navigate}
        onTogglePin={drag.handleTogglePin}
        onRename={drag.handleRename}
        onMove={drag.handleMove}
        onMoveToFolder={drag.handleMoveToFolder}
        onMoveFolder={drag.handleMoveFolder}
        onStartLongPressDrag={drag.handleStartLongPressDrag}
        onStartImmediateDrag={drag.handleStartImmediateDrag}
        onSuppressClickCheck={drag.handleSuppressClickCheck}
        beginFolderDrag={drag.beginFolderDrag}
        clearFolderHold={drag.clearFolderHold}
        handleFolderPointerDown={drag.handleFolderPointerDown}
        handleFolderPointerMove={drag.handleFolderPointerMove}
        commitFolderRename={drag.commitFolderRename}
        deleteCustomFolder={deleteCustomFolder}
        renameSidebarFolder={renameSidebarFolder}
      />

      <div className="shrink-0 p-2.5 border-t border-[var(--border-hairline)] space-y-1.5">
        {!collapsed ? (
          <div className="flex items-center justify-between gap-1">
            <button type="button" onClick={toggleDarkLight} aria-label={bi('Đổi sáng/tối', 'Toggle light/dark')} className="flex-1 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] inline-flex items-center justify-center gap-1.5 text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
              {resolvedTheme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> : <Moon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
              <span>{resolvedTheme === 'dark' ? bi('Sáng', 'Light') : bi('Tối', 'Dark')}</span>
            </button>
            <button type="button" data-testid="rail-open-icon-gallery" onClick={() => setIconGalleryOpen(true)} aria-label={bi('Bộ Icon', 'Icon Gallery')} title={bi('Bộ Icon & Logo RON-SHO', 'RON-SHO Icon Gallery')} className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0">
              <RSIcon name="system/appearance" size={16} state={iconGalleryOpen ? 'active' : 'idle'} />
            </button>
            <button type="button" onClick={() => setImportModalOpen(true)} aria-label={bi('Nguồn Snapshot', 'Snapshots')} title={bi('Quản lý Snapshot', 'Manage Snapshots')} className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
              <Database className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <button type="button" data-testid="rail-open-icon-gallery-collapsed" onClick={() => setIconGalleryOpen(true)} aria-label={bi('Bộ Icon', 'Icon Gallery')} className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
              <RSIcon name="system/appearance" size={17} state={iconGalleryOpen ? 'active' : 'idle'} />
            </button>
            <button type="button" onClick={toggleDarkLight} aria-label={bi('Đổi sáng/tối', 'Toggle light/dark')} className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4 text-[var(--accent-primary)]" /> : <Moon className="w-4 h-4 text-[var(--accent-primary)]" />}
            </button>
          </div>
        )}
      </div>

      {!collapsed && (
        <PaneResizeHandle edge="right" isDragging={pane.isDragging} collapseArmed={pane.collapseArmed} testId="main-sidebar-resize-handle" label={bi('Kéo để co giãn Sidebar', 'Drag to resize sidebar')} handleProps={pane.handleProps} />
      )}
      <RSIconGalleryModal open={iconGalleryOpen} onClose={() => setIconGalleryOpen(false)} />
    </aside>
  );
};
