import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ModuleId } from '../../types/controlCenter';
import type { SidebarRowItem } from './SidebarItemRow';
import {
  SIDEBAR_CUSTOM_STORAGE_KEY,
  SIDEBAR_LONG_PRESS_MS,
  cloneDefaultSidebarConfig,
  createCustomFolder,
  loadSidebarCustomConfig,
  moveItemInGroup,
  moveItemToFolder,
  moveMainFolder,
  pinItemAtPosition,
  renameSidebarFolder,
  renameSidebarItem,
  reorderItemInGroup,
  reorderMainFolder,
  saveSidebarCustomConfig,
  togglePinItem,
  type SidebarCustomConfig,
  type SidebarFolderId,
  type SidebarGroupId,
} from './sidebarCustomConfig';

export type SidebarDragState =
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

export interface SidebarOrderedFolder {
  id: SidebarFolderId;
  defaultTitle: string;
  title: string;
  commitmentVi?: string;
  isRenamed: boolean;
  isCustom: boolean;
  items: SidebarRowItem[];
}

export function useSidebarDragAndConfig(params: {
  collapsed: boolean;
  navRef: React.RefObject<HTMLElement | null>;
  pinnedItems: SidebarRowItem[];
  orderedFolders: SidebarOrderedFolder[];
  customConfig: SidebarCustomConfig;
  setCustomConfig: React.Dispatch<React.SetStateAction<SidebarCustomConfig>>;
  setOpenFolders: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
}) {
  const { collapsed, navRef, pinnedItems, orderedFolders, customConfig, setCustomConfig, setOpenFolders } = params;
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [dragState, setDragState] = useState<SidebarDragState | null>(null);
  const [editingFolderId, setEditingFolderId] = useState<SidebarFolderId | null>(null);
  const [folderDraftTitle, setFolderDraftTitle] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderTitle, setNewFolderTitle] = useState('');
  const [holdingFolderId, setHoldingFolderId] = useState<SidebarFolderId | null>(null);

  const suppressClickRef = useRef(false);
  const suppressFolderClickRef = useRef(false);
  const dragStateRef = useRef<SidebarDragState | null>(null);
  dragStateRef.current = dragState;
  const folderHoldTimerRef = useRef<number | null>(null);
  const folderHoldStartRef = useRef<{ x: number; y: number } | null>(null);
  const folderRenameInputRef = useRef<HTMLInputElement | null>(null);
  const newFolderInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveSidebarCustomConfig(customConfig);
  }, [customConfig]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === SIDEBAR_CUSTOM_STORAGE_KEY) {
        setCustomConfig(loadSidebarCustomConfig());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [setCustomConfig]);

  useEffect(() => {
    if (editingFolderId) {
      folderRenameInputRef.current?.focus();
      folderRenameInputRef.current?.select();
    }
  }, [editingFolderId]);

  useEffect(() => {
    if (creatingFolder) newFolderInputRef.current?.focus();
  }, [creatingFolder]);

  useEffect(() => {
    return () => {
      if (folderHoldTimerRef.current !== null) window.clearTimeout(folderHoldTimerRef.current);
    };
  }, []);

  const itemEffectiveFolderMap = new Map<ModuleId, SidebarFolderId>();
  for (const folder of orderedFolders) {
    for (const item of folder.items) itemEffectiveFolderMap.set(item.id, folder.id);
  }

  const getGroupIds = useCallback(
    (groupId: SidebarGroupId): ModuleId[] => {
      if (groupId === 'pinned') return pinnedItems.map((i) => i.id);
      const f = orderedFolders.find((x) => x.id === groupId);
      return f ? f.items.map((i) => i.id) : [];
    },
    [pinnedItems, orderedFolders]
  );

  const handleTogglePin = useCallback((id: ModuleId) => setCustomConfig((p) => togglePinItem(p, id)), [setCustomConfig]);
  const handleRename = useCallback(
    (id: ModuleId, label: string) => setCustomConfig((p) => renameSidebarItem(p, id, label)),
    [setCustomConfig]
  );
  const handleMove = useCallback(
    (groupId: SidebarGroupId, id: ModuleId, dir: 'up' | 'down') => {
      const ids = getGroupIds(groupId);
      setCustomConfig((p) => moveItemInGroup(p, groupId, ids, id, dir));
    },
    [getGroupIds, setCustomConfig]
  );
  const handleMoveToFolder = useCallback(
    (id: ModuleId, fromGroupId: SidebarGroupId, targetFolderId: SidebarFolderId) => {
      const sourceFolder =
        fromGroupId === 'pinned' ? itemEffectiveFolderMap.get(id) ?? 'p5-system-control' : fromGroupId;
      if (sourceFolder === targetFolderId) return;
      setOpenFolders((prev) => ({ ...prev, [targetFolderId]: true }));
      setCustomConfig((p) =>
        moveItemToFolder(p, id, sourceFolder, targetFolderId, getGroupIds(sourceFolder), getGroupIds(targetFolderId), null, 'after')
      );
    },
    [getGroupIds, itemEffectiveFolderMap, setCustomConfig, setOpenFolders]
  );
  const handleMoveFolder = useCallback(
    (folderId: SidebarFolderId, dir: 'up' | 'down') => setCustomConfig((p) => moveMainFolder(p, folderId, dir)),
    [setCustomConfig]
  );
  const handleResetCustom = useCallback(() => {
    setCustomConfig(cloneDefaultSidebarConfig());
    setOpenMenuKey(null);
    setEditingFolderId(null);
    setCreatingFolder(false);
  }, [setCustomConfig]);

  const beginStartItemDrag = useCallback((groupId: SidebarGroupId, id: ModuleId) => {
    setOpenMenuKey(null);
    suppressClickRef.current = true;
    setDragState({ kind: 'item', sourceGroupId: groupId, draggingId: id, overGroupId: groupId, overId: id, position: 'before' });
  }, []);

  const beginFolderDrag = useCallback((folderId: SidebarFolderId) => {
    setOpenMenuKey(null);
    setEditingFolderId(null);
    suppressFolderClickRef.current = true;
    setDragState({ kind: 'folder', draggingFolderId: folderId, overFolderId: folderId, position: 'before' });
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
    [folderDraftTitle, setCustomConfig]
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
  }, [newFolderTitle, setCustomConfig, setOpenFolders]);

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
        const rows = Array.from(el.querySelectorAll<HTMLElement>('[data-sidebar-group-id][data-sidebar-drag-id]'));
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
          const dropZones = Array.from(el.querySelectorAll<HTMLElement>('[data-sidebar-folder-drop]'));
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
          setDragState((prev) => (prev && prev.kind === 'item' ? { ...prev, overGroupId: nextGroup, overId: nextOver, position: nextPos } : prev));
        }
      } else {
        const folderNodes = Array.from(el.querySelectorAll<HTMLElement>('[data-sidebar-folder-id]'));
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
        if (nextFolder) {
          setDragState((prev) => (prev && prev.kind === 'folder' ? { ...prev, overFolderId: nextFolder, position: nextPos } : prev));
        }
      }
    };

    const onUp = () => {
      const latest = dragStateRef.current;
      if (latest?.kind === 'item' && latest.overGroupId) {
        if (latest.overGroupId === 'pinned') {
          setCustomConfig((p) => pinItemAtPosition(p, latest.draggingId, latest.overId, latest.position));
        } else {
          const targetFolderId = latest.overGroupId;
          const resolvedSourceFolder =
            latest.sourceGroupId === 'pinned' ? itemEffectiveFolderMap.get(latest.draggingId) ?? targetFolderId : latest.sourceGroupId;
          if (resolvedSourceFolder === targetFolderId) {
            if (latest.overId && latest.overId !== latest.draggingId) {
              const ids = getGroupIds(targetFolderId);
              setCustomConfig((p) => reorderItemInGroup(p, targetFolderId, ids, latest.draggingId, latest.overId as ModuleId, latest.position));
            }
          } else {
            const fromIds = getGroupIds(resolvedSourceFolder);
            const toIds = getGroupIds(targetFolderId);
            setOpenFolders((prev) => ({ ...prev, [targetFolderId]: true }));
            setCustomConfig((p) => moveItemToFolder(p, latest.draggingId, resolvedSourceFolder, targetFolderId, fromIds, toIds, latest.overId, latest.position));
          }
        }
      } else if (latest?.kind === 'folder' && latest.overFolderId && latest.overFolderId !== latest.draggingFolderId) {
        setCustomConfig((p) => reorderMainFolder(p, latest.draggingFolderId, latest.overFolderId as SidebarFolderId, latest.position));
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
  }, [dragState?.kind, getGroupIds, itemEffectiveFolderMap, navRef, setCustomConfig, setOpenFolders]);

  return {
    openMenuKey, setOpenMenuKey, dragState, editingFolderId, setEditingFolderId,
    folderDraftTitle, setFolderDraftTitle, creatingFolder, setCreatingFolder,
    newFolderTitle, setNewFolderTitle, holdingFolderId, suppressFolderClickRef,
    folderRenameInputRef, newFolderInputRef, handleTogglePin, handleRename,
    handleMove, handleMoveToFolder, handleMoveFolder, handleResetCustom,
    handleStartLongPressDrag: beginStartItemDrag, handleStartImmediateDrag: beginStartItemDrag,
    beginFolderDrag, handleSuppressClickCheck, clearFolderHold,
    handleFolderPointerDown, handleFolderPointerMove, commitFolderRename, commitCreateFolder,
  };
}
