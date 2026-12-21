import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  FolderPlus,
  GripVertical,
  Moon,
  Pencil,
  Pin,
  RotateCcw,
  Search,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { RSIcon } from '../icons/RSIcon';
import { RSIconGalleryModal } from '../icons/RSIconGalleryModal';
import { PaneResizeHandle } from './PaneResizeHandle';
import { useResizablePane } from './useResizablePane';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useSettings } from '../../state/SettingsContext';
import { useAiosAdapter } from '../../state/AiosAdapterContext';
import type { ModuleId } from '../../types/controlCenter';
import {
  SIDEBAR_LONG_PRESS_MS,
  applyFolderOrder,
  cloneDefaultSidebarConfig,
  createCustomFolder,
  deleteCustomFolder,
  hasSidebarCustomizations,
  loadSidebarCustomConfig,
  moveItemInGroup,
  moveItemToFolder,
  moveMainFolder,
  normalizeMainFolderOrder,
  pinItemAtPosition,
  renameSidebarFolder,
  renameSidebarItem,
  reorderItemInGroup,
  reorderMainFolder,
  saveSidebarCustomConfig,
  togglePinItem,
  type DefaultSidebarFolderId,
  type SidebarCustomConfig,
  type SidebarFolderId,
  type SidebarGroupId,
} from './sidebarCustomConfig';
import { SidebarItemRow, type SidebarRowItem } from './SidebarItemRow';

interface NavFolderItem {
  id: ModuleId;
  label: string;
  shortTag?: string;
  severity?: 'nominal' | 'warning' | 'critical';
  subReportOrigin?: string;
}

type DragState =
  | {
      kind: 'item';
      sourceGroupId: SidebarGroupId;
      draggingId: ModuleId;
      overGroupId: SidebarGroupId | null;
      overId: ModuleId | null;
      position: 'before' | 'after';
    }
  | {
      kind: 'folder';
      draggingFolderId: SidebarFolderId;
      overFolderId: SidebarFolderId | null;
      position: 'before' | 'after';
    };

interface DefaultNavFolder {
  id: DefaultSidebarFolderId;
  title: string;
  items: NavFolderItem[];
}

export const SidebarNav: React.FC = () => {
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
    'system-control': true,
    'workspace-ai': true,
    more: true,
  });
  const [customConfig, setCustomConfig] = useState<SidebarCustomConfig>(() => loadSidebarCustomConfig());
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [iconGalleryOpen, setIconGalleryOpen] = useState(false);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [editingFolderId, setEditingFolderId] = useState<SidebarFolderId | null>(null);
  const [folderDraftTitle, setFolderDraftTitle] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderTitle, setNewFolderTitle] = useState('');
  const [holdingFolderId, setHoldingFolderId] = useState<SidebarFolderId | null>(null);

  const suppressClickRef = useRef(false);
  const suppressFolderClickRef = useRef(false);
  const navRef = useRef<HTMLElement | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  dragStateRef.current = dragState;
  const folderHoldTimerRef = useRef<number | null>(null);
  const folderHoldStartRef = useRef<{ x: number; y: number } | null>(null);
  const folderRenameInputRef = useRef<HTMLInputElement | null>(null);
  const newFolderInputRef = useRef<HTMLInputElement | null>(null);

  const pane = useResizablePane({
    storageKey: 'ronsho_sidebar_width_left',
    defaultWidth: 268,
    minWidth: 210,
    maxWidth: 420,
    edge: 'right',
    collapseThreshold: 145,
    onCollapse: () => setSidebarCollapsed(true),
  });

  useEffect(() => {
    saveSidebarCustomConfig(customConfig);
  }, [customConfig]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'ronsho.sidebar.custom.v1') {
        setCustomConfig(loadSidebarCustomConfig());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (editingFolderId) {
      folderRenameInputRef.current?.focus();
      folderRenameInputRef.current?.select();
    }
  }, [editingFolderId]);

  useEffect(() => {
    if (creatingFolder) {
      newFolderInputRef.current?.focus();
    }
  }, [creatingFolder]);

  useEffect(() => {
    return () => {
      if (folderHoldTimerRef.current !== null) window.clearTimeout(folderHoldTimerRef.current);
    };
  }, []);

  const toggleFolder = (id: SidebarFolderId) => {
    setOpenFolders((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const p0Decisions = useMemo(
    () => snapshot.works.filter((w) => w.priority === 'P0' && w.state !== 'ACCEPTED').length,
    [snapshot.works]
  );

  const degradedServices = useMemo(
    () =>
      snapshot.services.filter(
        (s) => s.semanticStatus === 'DEGRADED' || s.semanticStatus === 'ERROR_404'
      ).length,
    [snapshot.services]
  );

  const rawNavFolders: DefaultNavFolder[] = useMemo(
    () => [
      {
        id: 'system-control',
        title: 'System Control',
        items: [
          { id: 'M01_EXECUTIVE', label: 'Tổng quan Hệ thống' },
          {
            id: 'M03_WORK',
            label: 'Quản lý Công việc & Phê duyệt',
            shortTag: p0Decisions > 0 ? `${p0Decisions} P0` : `${snapshot.works.length}`,
            severity: p0Decisions > 0 ? 'warning' : 'nominal',
          },
          { id: 'CMD_WORK', label: 'Bảng Điều phối Công việc' },
          { id: 'M09_ASSETS', label: 'Quản trị Tài sản Hệ thống' },
          {
            id: 'M16_SELF_HEALTH',
            label: 'Giám sát Sức khỏe Hệ thống',
            shortTag:
              degradedServices + diagnosticReport.sick_count > 0
                ? `${degradedServices + diagnosticReport.sick_count} lỗi`
                : 'Ổn định',
            severity:
              degradedServices + diagnosticReport.sick_count > 0 ? 'critical' : 'nominal',
          },
          { id: 'M14_AGENT_LIVE_TRACE', label: 'Nhật ký Truy vết Trực tiếp' },
          { id: 'M08_ARCHITECTURE', label: 'Kiến trúc Sống & Hợp đồng' },
          { id: 'M20_AUTOMATION_CONTROL', label: 'Tự động hóa & Tiến trình nền' },
        ],
      },
      {
        id: 'workspace-ai',
        title: 'Workspace AI',
        items: [
          { id: 'M17_AI_STEWARD', label: 'Trợ lý AI & Hội thoại' },
          {
            id: 'WS_ROUTING_43',
            label: 'Điều phối Mô hình AI (43)',
            shortTag: '43',
            severity: 'nominal',
          },
          { id: 'WS_BLOCKNOTE', label: 'Trình soạn thảo Tài liệu' },
          { id: 'M21_SYSTEM_ARSENAL', label: 'Kho Công cụ & Kỹ năng AI' },
          { id: 'M22_WORKFLOWS', label: 'Quy trình trực quan (Workflows)' },
          { id: 'M23_LIBRARY', label: 'Thư viện hệ thống' },
        ],
      },
      {
        id: 'more',
        title: 'More',
        items: [
          { id: 'SUB_LIVING_ARCH_V2', label: 'Hồ sơ Kiến trúc 4 Tầng & MCP', subReportOrigin: 'Kiến trúc Sống & Hợp đồng' },
          { id: 'M15_PROJECT_HUB', label: 'Quản lý Dự án' },
          { id: 'M10_KNOWLEDGE', label: 'Quy trình Vận hành (SOP)' },
          { id: 'M11_REPORTS', label: 'Trung tâm Xuất Báo cáo' },
          { id: 'M19_CHAT_TRUTH', label: 'Phân tích Tri thức Hội thoại' },
          { id: 'M18_AI_NOTES', label: 'Ghi chú AI & Bảng vẽ', subReportOrigin: 'Trợ lý AI & Hội thoại' },
          { id: 'M07_VERIFICATION', label: 'Kiểm định Chất lượng Độc lập', subReportOrigin: 'Quản lý Công việc & Phê duyệt' },
          { id: 'M05_SAFETY_LOCKS', label: 'Phiên AI & Khóa Tệp Độc quyền', subReportOrigin: 'Giám sát Sức khỏe Hệ thống' },
          { id: 'M06_RUNTIME_OPS', label: 'Hạ tầng Mạng, Uptime & Hiệu suất', subReportOrigin: 'Giám sát Sức khỏe Hệ thống' },
          { id: 'M12_A2A_INSPECTOR', label: 'Liên kết Tác nhân & Sự cố', subReportOrigin: 'Giám sát Sức khỏe Hệ thống' },
          { id: 'SUB_CIRCUIT_PROBE', label: 'Kiểm thử Chủ động (Probes)', subReportOrigin: 'Giám sát Sức khỏe Hệ thống' },
          { id: 'SUB_CODE_TOPOLOGY', label: 'Bản đồ Phụ thuộc Mã nguồn', subReportOrigin: 'Kiến trúc Hệ thống' },
          { id: 'SUB_MCP_BRIDGE', label: 'Cổng Kết nối MCP & Tích hợp', subReportOrigin: 'Kiến trúc Hệ thống' },
          { id: 'SUB_BIN_GUARDIAN', label: 'Cách ly & Dọn dẹp Hệ thống', subReportOrigin: 'Kiến trúc Hệ thống' },
          { id: 'SUB_AI_NOTE_SOUL', label: 'Bộ nhớ & Nhân cách AI', subReportOrigin: 'Trợ lý AI & Hội thoại' },
          { id: 'SUB_AI_MORE_TOOLS', label: 'Tiện ích AI Mở rộng', subReportOrigin: 'Trợ lý AI & Hội thoại' },
        ],
      },
    ],
    [p0Decisions, snapshot.works.length, degradedServices, diagnosticReport.sick_count]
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
        subReportOrigin: item.subReportOrigin,
      };
    },
    [customConfig.customLabels, pinnedSet]
  );

  const orderedFolders = useMemo(() => {
    const folderBuckets = new Map<SidebarFolderId, NavFolderItem[]>();
    const folderDefs = new Map<
      SidebarFolderId,
      { defaultTitle: string; title: string; isRenamed: boolean; isCustom: boolean }
    >();

    for (const def of rawNavFolders) {
      folderBuckets.set(def.id, []);
      const customLabel = customConfig.customFolderLabels[def.id];
      const hasOverride = typeof customLabel === 'string' && customLabel.trim().length > 0;
      folderDefs.set(def.id, {
        defaultTitle: def.title,
        title: hasOverride ? customLabel : def.title,
        isRenamed: hasOverride,
        isCustom: false,
      });
    }

    for (const customFolder of customConfig.customFolders) {
      folderBuckets.set(customFolder.id, []);
      folderDefs.set(customFolder.id, {
        defaultTitle: customFolder.title,
        title: customFolder.title,
        isRenamed: false,
        isCustom: true,
      });
    }

    for (const def of rawNavFolders) {
      for (const item of def.items) {
        const assigned = customConfig.itemFolderOverrides[item.id];
        const targetFolderId = assigned && folderBuckets.has(assigned) ? assigned : def.id;
        folderBuckets.get(targetFolderId)?.push(item);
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
          defaultTitle: meta.defaultTitle,
          title: meta.title,
          isRenamed: meta.isRenamed,
          isCustom: meta.isCustom,
          items: applyFolderOrder(bucket, customConfig.folderOrders[id]).map(toRowItem),
        };
      })
      .filter((f): f is NonNullable<typeof f> => Boolean(f));
  }, [
    rawNavFolders,
    customConfig.customFolderLabels,
    customConfig.customFolders,
    customConfig.itemFolderOverrides,
    customConfig.folderOrders,
    customConfig.mainFolderOrder,
    toRowItem,
  ]);

  const itemEffectiveFolderMap = useMemo(() => {
    const map = new Map<ModuleId, SidebarFolderId>();
    for (const folder of orderedFolders) {
      for (const item of folder.items) map.set(item.id, folder.id);
    }
    return map;
  }, [orderedFolders]);

  const availableFolderOptions = useMemo(
    () => orderedFolders.map((f) => ({ id: f.id, title: f.title })),
    [orderedFolders]
  );

  const pinnedItems = useMemo(() => {
    const map = new Map<ModuleId, SidebarRowItem>();
    for (const f of orderedFolders) for (const item of f.items) map.set(item.id, item);
    return customConfig.pinnedIds.map((id) => map.get(id)).filter((x): x is SidebarRowItem => Boolean(x));
  }, [customConfig.pinnedIds, orderedFolders]);

  const getGroupIds = useCallback(
    (groupId: SidebarGroupId): ModuleId[] => {
      if (groupId === 'pinned') return pinnedItems.map((i) => i.id);
      const f = orderedFolders.find((x) => x.id === groupId);
      return f ? f.items.map((i) => i.id) : [];
    },
    [pinnedItems, orderedFolders]
  );

  const handleTogglePin = useCallback((id: ModuleId) => setCustomConfig((p) => togglePinItem(p, id)), []);
  const handleRename = useCallback(
    (id: ModuleId, label: string) => setCustomConfig((p) => renameSidebarItem(p, id, label)),
    []
  );
  const handleMove = useCallback(
    (groupId: SidebarGroupId, id: ModuleId, dir: 'up' | 'down') => {
      const ids = getGroupIds(groupId);
      setCustomConfig((p) => moveItemInGroup(p, groupId, ids, id, dir));
    },
    [getGroupIds]
  );
  const handleMoveToFolder = useCallback(
    (id: ModuleId, fromGroupId: SidebarGroupId, targetFolderId: SidebarFolderId) => {
      const sourceFolder =
        fromGroupId === 'pinned' ? itemEffectiveFolderMap.get(id) ?? 'system-control' : fromGroupId;
      if (sourceFolder === targetFolderId) return;
      setOpenFolders((prev) => ({ ...prev, [targetFolderId]: true }));
      setCustomConfig((p) =>
        moveItemToFolder(
          p,
          id,
          sourceFolder,
          targetFolderId,
          getGroupIds(sourceFolder),
          getGroupIds(targetFolderId),
          null,
          'after'
        )
      );
    },
    [getGroupIds, itemEffectiveFolderMap]
  );

  const handleMoveFolder = useCallback((folderId: SidebarFolderId, dir: 'up' | 'down') => {
    setCustomConfig((p) => moveMainFolder(p, folderId, dir));
  }, []);

  const handleResetCustom = useCallback(() => {
    setCustomConfig(cloneDefaultSidebarConfig());
    setOpenMenuKey(null);
    setEditingFolderId(null);
    setCreatingFolder(false);
  }, []);

  const beginStartItemDrag = useCallback((groupId: SidebarGroupId, id: ModuleId) => {
    setOpenMenuKey(null);
    suppressClickRef.current = true;
    setDragState({
      kind: 'item',
      sourceGroupId: groupId,
      draggingId: id,
      overGroupId: groupId,
      overId: id,
      position: 'before',
    });
  }, []);

  const handleStartLongPressDrag = useCallback(
    (groupId: SidebarGroupId, id: ModuleId, _clientY: number) => {
      beginStartItemDrag(groupId, id);
    },
    [beginStartItemDrag]
  );

  const handleStartImmediateDrag = useCallback(
    (groupId: SidebarGroupId, id: ModuleId, _clientY: number) => {
      beginStartItemDrag(groupId, id);
    },
    [beginStartItemDrag]
  );

  const beginFolderDrag = useCallback((folderId: SidebarFolderId) => {
    setOpenMenuKey(null);
    setEditingFolderId(null);
    suppressFolderClickRef.current = true;
    setDragState({
      kind: 'folder',
      draggingFolderId: folderId,
      overFolderId: folderId,
      position: 'before',
    });
  }, []);

  const handleSuppressClickCheck = useCallback(() => {
    if (!suppressClickRef.current) return false;
    suppressClickRef.current = false;
    return true;
  }, []);

  const clearFolderHold = useCallback(() => {
    if (folderHoldTimerRef.current !== null) {
      window.clearTimeout(folderHoldTimerRef.current);
      folderHoldTimerRef.current = null;
    }
    folderHoldStartRef.current = null;
    setHoldingFolderId(null);
  }, []);

  const handleFolderPointerDown = useCallback(
    (folderId: SidebarFolderId, event: React.PointerEvent<HTMLButtonElement>) => {
      if (collapsed || editingFolderId === folderId || event.button !== 0) return;
      folderHoldStartRef.current = { x: event.clientX, y: event.clientY };
      setHoldingFolderId(folderId);
      folderHoldTimerRef.current = window.setTimeout(() => {
        folderHoldTimerRef.current = null;
        setHoldingFolderId(null);
        beginFolderDrag(folderId);
      }, SIDEBAR_LONG_PRESS_MS);
    },
    [collapsed, editingFolderId, beginFolderDrag]
  );

  const handleFolderPointerMove = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (!folderHoldStartRef.current) return;
      const dx = Math.abs(event.clientX - folderHoldStartRef.current.x);
      const dy = Math.abs(event.clientY - folderHoldStartRef.current.y);
      if (dx > 8 || dy > 8) clearFolderHold();
    },
    [clearFolderHold]
  );

  const commitFolderRename = useCallback(
    (folderId: SidebarFolderId) => {
      setCustomConfig((p) => renameSidebarFolder(p, folderId, folderDraftTitle));
      setEditingFolderId(null);
    },
    [folderDraftTitle]
  );

  const commitCreateFolder = useCallback(() => {
    const trimmed = newFolderTitle.trim();
    if (!trimmed) {
      setCreatingFolder(false);
      setNewFolderTitle('');
      return;
    }
    const slug = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}` as `custom-${string}`;
    setCustomConfig((p) => createCustomFolder(p, trimmed, slug));
    setOpenFolders((prev) => ({ ...prev, [slug]: true }));
    setCreatingFolder(false);
    setNewFolderTitle('');
  }, [newFolderTitle]);

  useEffect(() => {
    if (!dragState) return;
    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';

    const dragKind = dragState.kind;

    const onMove = (e: PointerEvent) => {
      const el = navRef.current;
      if (!el) return;

      if (dragKind === 'item') {
        const rows = Array.from(
          el.querySelectorAll<HTMLElement>('[data-sidebar-group-id][data-sidebar-drag-id]')
        );
        let nextGroup: SidebarGroupId | null = null;
        let nextOver: ModuleId | null = null;
        let nextPos: 'before' | 'after' = 'before';

        for (const r of rows) {
          const rect = r.getBoundingClientRect();
          if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
            nextGroup = r.getAttribute('data-sidebar-group-id') as SidebarGroupId | null;
            nextOver = r.getAttribute('data-sidebar-drag-id') as ModuleId | null;
            nextPos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
            break;
          }
        }

        if (!nextGroup) {
          const dropZones = Array.from(
            el.querySelectorAll<HTMLElement>('[data-sidebar-folder-drop]')
          );
          for (const dz of dropZones) {
            const rect = dz.getBoundingClientRect();
            if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
              nextGroup = dz.getAttribute('data-sidebar-folder-drop') as SidebarGroupId | null;
              nextOver = null;
              nextPos = 'after';
              break;
            }
          }
        }

        if (nextGroup) {
          setDragState((prev) =>
            prev && prev.kind === 'item'
              ? { ...prev, overGroupId: nextGroup, overId: nextOver, position: nextPos }
              : prev
          );
        }
      } else {
        const folderNodes = Array.from(
          el.querySelectorAll<HTMLElement>('[data-sidebar-folder-id]')
        );
        let nextFolder: SidebarFolderId | null = null;
        let nextPos: 'before' | 'after' = 'before';

        for (const fNode of folderNodes) {
          const rect = fNode.getBoundingClientRect();
          if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
            nextFolder = fNode.getAttribute('data-sidebar-folder-id') as SidebarFolderId | null;
            nextPos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
            break;
          }
        }

        if (!nextFolder && folderNodes.length > 0) {
          if (e.clientY < folderNodes[0].getBoundingClientRect().top) {
            nextFolder = folderNodes[0].getAttribute('data-sidebar-folder-id') as SidebarFolderId | null;
            nextPos = 'before';
          } else if (e.clientY > folderNodes[folderNodes.length - 1].getBoundingClientRect().bottom) {
            nextFolder = folderNodes[folderNodes.length - 1].getAttribute(
              'data-sidebar-folder-id'
            ) as SidebarFolderId | null;
            nextPos = 'after';
          }
        }

        if (nextFolder) {
          setDragState((prev) =>
            prev && prev.kind === 'folder'
              ? { ...prev, overFolderId: nextFolder, position: nextPos }
              : prev
          );
        }
      }
    };

    const onUp = () => {
      const latest = dragStateRef.current;
      if (latest?.kind === 'item' && latest.overGroupId) {
        if (latest.overGroupId === 'pinned') {
          setCustomConfig((p) =>
            pinItemAtPosition(p, latest.draggingId, latest.overId, latest.position)
          );
        } else {
          const targetFolderId = latest.overGroupId;
          const resolvedSourceFolder =
            latest.sourceGroupId === 'pinned'
              ? itemEffectiveFolderMap.get(latest.draggingId) ?? targetFolderId
              : latest.sourceGroupId;

          if (resolvedSourceFolder === targetFolderId) {
            if (latest.overId && latest.overId !== latest.draggingId) {
              const ids = getGroupIds(targetFolderId);
              setCustomConfig((p) =>
                reorderItemInGroup(
                  p,
                  targetFolderId,
                  ids,
                  latest.draggingId,
                  latest.overId as ModuleId,
                  latest.position
                )
              );
            }
          } else {
            const fromIds = getGroupIds(resolvedSourceFolder);
            const toIds = getGroupIds(targetFolderId);
            setOpenFolders((prev) => ({ ...prev, [targetFolderId]: true }));
            setCustomConfig((p) =>
              moveItemToFolder(
                p,
                latest.draggingId,
                resolvedSourceFolder,
                targetFolderId,
                fromIds,
                toIds,
                latest.overId,
                latest.position
              )
            );
          }
        }
      } else if (
        latest?.kind === 'folder' &&
        latest.overFolderId &&
        latest.overFolderId !== latest.draggingFolderId
      ) {
        setCustomConfig((p) =>
          reorderMainFolder(p, latest.draggingFolderId, latest.overFolderId as SidebarFolderId, latest.position)
        );
      }

      setDragState(null);
      window.setTimeout(() => {
        suppressClickRef.current = false;
        suppressFolderClickRef.current = false;
      }, 120);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragState?.kind, getGroupIds, itemEffectiveFolderMap]);

  const totalReportCount = useMemo(
    () => orderedFolders.reduce((sum, f) => sum + f.items.length, 0),
    [orderedFolders]
  );

  const customized = hasSidebarCustomizations(customConfig);
  const pinnedHasActive = pinnedItems.some((item) => item.id === activeModule);

  return (
    <aside
      data-testid="ronsho-unified-sidebar"
      aria-label="Điều hướng thư mục báo cáo RON-SHO OS"
      data-dragging={pane.isDragging ? 'true' : 'false'}
      style={{ width: collapsed ? '60px' : `${pane.width}px` }}
      className="no-print resizable-pane-shell hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--bg-rail)] border-r border-[var(--border-hairline)]"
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

      {/* Quick Search / Folder Management Controls */}
      <div className="px-2.5 pt-2.5 pb-1.5 shrink-0 space-y-1.5">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Mở rộng thanh điều hướng"
              title="Mở rộng Sidebar (Ctrl+B)"
              className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Tìm nhanh (Ctrl+K)"
              title="Command Palette (Ctrl+K)"
              className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="px-1 pt-0.5 flex items-center justify-between gap-1 text-[10.5px] font-mono-tech text-[var(--text-muted)]">
              <span className="truncate">{orderedFolders.length} THƯ MỤC · {totalReportCount} BÁO CÁO</span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  data-testid="sidebar-add-folder"
                  onClick={() => {
                    setCreatingFolder((v) => !v);
                    setNewFolderTitle('');
                  }}
                  aria-label="Tạo thư mục mới"
                  title="Tạo thư mục mới trên Sidebar"
                  className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                </button>
                {customized && (
                  <button
                    type="button"
                    data-testid="sidebar-reset-custom"
                    onClick={handleResetCustom}
                    aria-label="Khôi phục bố cục thanh bên mặc định"
                    title="Khôi phục bố cục mặc định"
                    className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </span>
            </div>

            {creatingFolder && (
              <div className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--accent-primary)]">
                <input
                  ref={newFolderInputRef}
                  data-testid="sidebar-new-folder-input"
                  type="text"
                  value={newFolderTitle}
                  maxLength={48}
                  placeholder="Tên thư mục mới..."
                  onChange={(e) => setNewFolderTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitCreateFolder();
                    if (e.key === 'Escape') {
                      setCreatingFolder(false);
                      setNewFolderTitle('');
                    }
                  }}
                  className="flex-1 min-w-0 bg-transparent text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none px-1"
                  aria-label="Nhập tên thư mục mới"
                />
                <button
                  type="button"
                  data-testid="sidebar-new-folder-save"
                  onClick={commitCreateFolder}
                  title="Tạo thư mục"
                  className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreatingFolder(false);
                    setNewFolderTitle('');
                  }}
                  title="Hủy"
                  className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Live Drag Hint Banner */}
      {dragState && !collapsed && (
        <div className="mx-2.5 mb-1 px-2 py-1 rounded-md border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 text-[10.5px] font-medium text-[var(--text-primary)] truncate">
          {dragState.kind === 'folder'
            ? 'Đang kéo thư mục — thả để đổi vị trí'
            : 'Đang kéo sheet — thả vào vị trí, thư mục hoặc Đã ghim'}
        </div>
      )}

      {/* Pinned + Customizable Folder Tree Navigation */}
      <nav
        ref={navRef}
        aria-label="Cây thư mục báo cáo RON-SHO"
        className="flex-1 min-h-0 overflow-y-auto px-2 py-1.5 space-y-2"
      >
        {(!collapsed || pinnedItems.length > 0) && (
          <div
            data-testid="sidebar-folder-pinned"
            data-sidebar-folder-drop="pinned"
            className={`space-y-0.5 rounded-lg transition-colors ${
              dragState?.kind === 'item' && dragState.overGroupId === 'pinned'
                ? 'bg-[var(--accent-primary)]/10 ring-1 ring-[var(--accent-primary)]/45'
                : ''
            }`}
          >
            {!collapsed && (
              <button
                type="button"
                data-testid="sidebar-folder-toggle-pinned"
                onClick={() => setCustomConfig((prev) => ({ ...prev, pinnedOpen: !prev.pinnedOpen }))}
                aria-expanded={customConfig.pinnedOpen}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                  pinnedHasActive
                    ? 'text-[var(--text-primary)] bg-[var(--bg-canvas)]/70'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/60'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  {customConfig.pinnedOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  )}
                  <Pin className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                  <span className="truncate">Đã ghim</span>
                </span>
                <span className="font-mono-tech text-[10.5px] tabular-nums text-[var(--text-muted)] shrink-0">
                  {pinnedItems.length}
                </span>
              </button>
            )}
            {(collapsed || customConfig.pinnedOpen) && (
              <div
                className={
                  collapsed
                    ? 'space-y-0.5 pb-1 border-b border-[var(--border-hairline)]'
                    : 'space-y-0.5 pt-0.5'
                }
              >
                {pinnedItems.length === 0 ? (
                  !collapsed && (
                    <div className="px-2 py-1 text-[11px] text-[var(--text-muted)] italic">
                      Chưa ghim mục nào. Bấm Pin hoặc kéo thả vào đây.
                    </div>
                  )
                ) : (
                  pinnedItems.map((item, idx) => (
                    <SidebarItemRow
                      key={`pinned:${item.id}`}
                      groupId="pinned"
                      item={item}
                      index={idx}
                      total={pinnedItems.length}
                      active={activeModule === item.id}
                      collapsed={collapsed}
                      menuOpen={openMenuKey === `pinned:${item.id}`}
                      isDragging={
                        dragState?.kind === 'item' &&
                        dragState.sourceGroupId === 'pinned' &&
                        dragState.draggingId === item.id
                      }
                      dropIndicator={
                        dragState?.kind === 'item' &&
                        dragState.overGroupId === 'pinned' &&
                        dragState.overId === item.id &&
                        dragState.draggingId !== item.id
                          ? dragState.position
                          : null
                      }
                      inPinnedSection
                      onNavigate={navigate}
                      onToggleMenu={setOpenMenuKey}
                      onTogglePin={handleTogglePin}
                      onRename={handleRename}
                      onMove={handleMove}
                      onStartLongPressDrag={handleStartLongPressDrag}
                      onStartImmediateDrag={handleStartImmediateDrag}
                      onSuppressClickCheck={handleSuppressClickCheck}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {orderedFolders.map((folder, folderIdx) => {
          const isOpen = openFolders[folder.id] ?? true;
          const folderHasActive = folder.items.some((item) => item.id === activeModule);
          const isFirstFolder = folderIdx === 0;
          const isLastFolder = folderIdx === orderedFolders.length - 1;
          const isFolderBeingDragged =
            dragState?.kind === 'folder' && dragState.draggingFolderId === folder.id;
          const folderDropPos =
            dragState?.kind === 'folder' &&
            dragState.overFolderId === folder.id &&
            dragState.draggingFolderId !== folder.id
              ? dragState.position
              : null;
          const isReceivingItemDrop =
            dragState?.kind === 'item' &&
            dragState.overGroupId === folder.id &&
            dragState.overId === null;

          return (
            <div
              key={folder.id}
              data-testid={`sidebar-folder-${folder.id}`}
              data-sidebar-folder-id={folder.id}
              className={`space-y-0.5 rounded-lg transition-colors ${
                folderDropPos === 'before'
                  ? 'border-t-2 border-t-[var(--accent-primary)]'
                  : folderDropPos === 'after'
                    ? 'border-b-2 border-b-[var(--accent-primary)]'
                    : ''
              } ${
                isFolderBeingDragged
                  ? 'opacity-60 ring-1 ring-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                  : ''
              }`}
            >
              {!collapsed && (
                <div
                  data-sidebar-folder-drop={folder.id}
                  className={`group/folder relative flex items-center gap-0.5 rounded-lg transition-colors ${
                    isReceivingItemDrop
                      ? 'bg-[var(--accent-primary)]/12 ring-1 ring-[var(--accent-primary)]/50'
                      : ''
                  }`}
                >
                  {editingFolderId === folder.id ? (
                    <div className="flex-1 flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--accent-primary)]">
                      <input
                        ref={folderRenameInputRef}
                        data-testid={`sidebar-folder-rename-input-${folder.id}`}
                        type="text"
                        value={folderDraftTitle}
                        maxLength={48}
                        onChange={(e) => setFolderDraftTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitFolderRename(folder.id);
                          if (e.key === 'Escape') setEditingFolderId(null);
                        }}
                        className="flex-1 min-w-0 bg-transparent text-[12px] font-semibold text-[var(--text-primary)] outline-none px-1"
                        aria-label={`Đổi tên thư mục ${folder.title}`}
                      />
                      <button
                        type="button"
                        onClick={() => commitFolderRename(folder.id)}
                        title="Lưu tên thư mục"
                        className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingFolderId(null)}
                        title="Hủy"
                        className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        data-testid={`sidebar-folder-drag-${folder.id}`}
                        aria-label={`Kéo để sắp xếp thư mục ${folder.title}`}
                        title="Kéo để sắp xếp vị trí thư mục"
                        onPointerDown={(e) => {
                          if (e.button !== 0) return;
                          e.stopPropagation();
                          clearFolderHold();
                          beginFolderDrag(folder.id);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-3.5 h-6 rounded inline-flex items-center justify-center shrink-0 opacity-0 group-hover/folder:opacity-75 hover:!opacity-100 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing transition-opacity"
                      >
                        <GripVertical className="w-3 h-3" />
                      </button>

                      <button
                        type="button"
                        data-testid={`sidebar-folder-toggle-${folder.id}`}
                        onPointerDown={(e) => handleFolderPointerDown(folder.id, e)}
                        onPointerMove={handleFolderPointerMove}
                        onPointerUp={clearFolderHold}
                        onPointerLeave={clearFolderHold}
                        onPointerCancel={clearFolderHold}
                        onDoubleClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          clearFolderHold();
                          setFolderDraftTitle(folder.title);
                          setEditingFolderId(folder.id);
                        }}
                        onClick={() => {
                          if (suppressFolderClickRef.current) {
                            suppressFolderClickRef.current = false;
                            return;
                          }
                          toggleFolder(folder.id);
                        }}
                        aria-expanded={isOpen}
                        title={`${folder.title} · Giữ chuột 0.3s / kéo ⋮⋮ để đổi vị trí · Double-click đổi tên`}
                        className={`flex-1 min-w-0 flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg text-[11.5px] font-medium select-none transition-colors cursor-pointer ${
                          folderHasActive
                            ? 'text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span className="truncate">{folder.title}</span>
                          {!isOpen && (
                            <ChevronRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                          )}
                        </span>
                        <span className="font-mono-tech text-[10px] tabular-nums text-[var(--text-muted)] shrink-0">
                          {folder.items.length}
                        </span>
                      </button>

                      <div className="flex items-center shrink-0 opacity-0 group-hover/folder:opacity-100 focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          data-testid={`sidebar-folder-rename-${folder.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setFolderDraftTitle(folder.title);
                            setEditingFolderId(folder.id);
                          }}
                          aria-label={`Đổi tên thư mục ${folder.title}`}
                          title="Đổi tên thư mục"
                          className="w-4 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          <Pencil className="w-2.5 h-2.5" />
                        </button>
                        {!folder.isCustom && folder.isRenamed && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCustomConfig((p) => renameSidebarFolder(p, folder.id, ''));
                            }}
                            aria-label={`Khôi phục tên gốc ${folder.defaultTitle}`}
                            title={`Khôi phục "${folder.defaultTitle}"`}
                            className="w-4 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid={`sidebar-folder-up-${folder.id}`}
                          disabled={isFirstFolder}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveFolder(folder.id, 'up');
                          }}
                          aria-label={`Di chuyển thư mục ${folder.title} lên`}
                          title={`Di chuyển ${folder.title} lên`}
                          className="w-4 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-testid={`sidebar-folder-down-${folder.id}`}
                          disabled={isLastFolder}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveFolder(folder.id, 'down');
                          }}
                          aria-label={`Di chuyển thư mục ${folder.title} xuống`}
                          title={`Di chuyển ${folder.title} xuống`}
                          className="w-4 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        {folder.isCustom && (
                          <button
                            type="button"
                            data-testid={`sidebar-folder-delete-${folder.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setCustomConfig((p) => deleteCustomFolder(p, folder.id));
                            }}
                            aria-label={`Xóa thư mục ${folder.title}`}
                            title="Xóa thư mục tùy chỉnh (trả sheet về thư mục gốc)"
                            className="w-4 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--semantic-critical)] hover:bg-[var(--bg-hover)] cursor-pointer"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                    </>
                  )}

                  {holdingFolderId === folder.id && (
                    <div className="pointer-events-none absolute left-1 right-1 bottom-0 h-[2px] rounded-full overflow-hidden bg-[var(--border-hairline)]">
                      <div className="h-full bg-[var(--accent-primary)] w-full animate-pulse" />
                    </div>
                  )}
                </div>
              )}

              {(collapsed || isOpen) && (
                <div
                  data-sidebar-folder-drop={folder.id}
                  className="space-y-0.5 pt-0.5"
                >
                  {folder.items.length === 0
                    ? !collapsed && (
                        <div
                          className={`px-2 py-2 rounded-md border border-dashed text-[11px] text-center transition-colors ${
                            dragState?.kind === 'item' && dragState.overGroupId === folder.id
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--text-primary)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-muted)] italic'
                          }`}
                        >
                          Kéo thả sheet vào đây
                        </div>
                      )
                    : folder.items.map((item, idx) => (
                        <SidebarItemRow
                          key={`${folder.id}:${item.id}`}
                          groupId={folder.id}
                          item={item}
                          index={idx}
                          total={folder.items.length}
                          active={activeModule === item.id}
                          collapsed={collapsed}
                          menuOpen={openMenuKey === `${folder.id}:${item.id}`}
                          isDragging={
                            dragState?.kind === 'item' &&
                            dragState.sourceGroupId === folder.id &&
                            dragState.draggingId === item.id
                          }
                          dropIndicator={
                            dragState?.kind === 'item' &&
                            dragState.overGroupId === folder.id &&
                            dragState.overId === item.id &&
                            dragState.draggingId !== item.id
                              ? dragState.position
                              : null
                          }
                          availableFolders={availableFolderOptions}
                          onNavigate={navigate}
                          onToggleMenu={setOpenMenuKey}
                          onTogglePin={handleTogglePin}
                          onRename={handleRename}
                          onMove={handleMove}
                          onMoveToFolder={handleMoveToFolder}
                          onStartLongPressDrag={handleStartLongPressDrag}
                          onStartImmediateDrag={handleStartImmediateDrag}
                          onSuppressClickCheck={handleSuppressClickCheck}
                        />
                      ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Compact Footer Dock */}
      <div className="shrink-0 p-2.5 border-t border-[var(--border-hairline)] space-y-1.5">
        {!collapsed ? (
          <div className="flex items-center justify-between gap-1">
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
              data-testid="rail-open-icon-gallery"
              onClick={() => setIconGalleryOpen(true)}
              aria-label="Mở Bộ Icon & Logo RON-SHO"
              title="Bộ Icon & Logo RON-SHO (50 SVG + 1,500+ Phosphor)"
              className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              <RSIcon name="system/appearance" size={16} state={iconGalleryOpen ? 'active' : 'idle'} />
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
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              data-testid="rail-open-icon-gallery-collapsed"
              onClick={() => setIconGalleryOpen(true)}
              aria-label="Mở Bộ Icon & Logo RON-SHO"
              title="Bộ Icon & Logo RON-SHO (50 SVG + 1,500+ Phosphor)"
              className="w-9 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RSIcon name="system/appearance" size={17} state={iconGalleryOpen ? 'active' : 'idle'} />
            </button>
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
          </div>
        )}
      </div>

      {!collapsed && (
        <PaneResizeHandle
          edge="right"
          isDragging={pane.isDragging}
          collapseArmed={pane.collapseArmed}
          testId="main-sidebar-resize-handle"
          label="Kéo để co giãn Sidebar trái (kéo sát trái để thu gọn, nhấn đúp đặt lại)"
          handleProps={pane.handleProps}
        />
      )}
      <RSIconGalleryModal open={iconGalleryOpen} onClose={() => setIconGalleryOpen(false)} />
    </aside>
  );
};
