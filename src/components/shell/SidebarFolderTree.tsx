import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Pencil,
  Pin,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { ModuleId } from '../../types/controlCenter';
import { SidebarItemRow, type SidebarRowItem } from './SidebarItemRow';
import type { SidebarCustomConfig, SidebarFolderId, SidebarGroupId } from './sidebarCustomConfig';
import type { SidebarDragState, SidebarOrderedFolder } from './useSidebarDragAndConfig';

interface SidebarFolderTreeProps {
  navRef: React.RefObject<HTMLElement | null>;
  collapsed: boolean;
  activeModule: ModuleId;
  customConfig: SidebarCustomConfig;
  setCustomConfig: React.Dispatch<React.SetStateAction<SidebarCustomConfig>>;
  openFolders: Record<string, boolean>;
  toggleFolder: (id: SidebarFolderId) => void;
  pinnedItems: SidebarRowItem[];
  orderedFolders: SidebarOrderedFolder[];
  availableFolderOptions: Array<{ id: SidebarFolderId; title: string }>;
  dragState: SidebarDragState | null;
  openMenuKey: string | null;
  setOpenMenuKey: (k: string | null) => void;
  editingFolderId: SidebarFolderId | null;
  setEditingFolderId: (id: SidebarFolderId | null) => void;
  folderDraftTitle: string;
  setFolderDraftTitle: (v: string) => void;
  holdingFolderId: SidebarFolderId | null;
  folderRenameInputRef: React.RefObject<HTMLInputElement | null>;
  suppressFolderClickRef: React.MutableRefObject<boolean>;
  onNavigate: (id: ModuleId) => void;
  onTogglePin: (id: ModuleId) => void;
  onRename: (id: ModuleId, label: string) => void;
  onMove: (groupId: SidebarGroupId, id: ModuleId, dir: 'up' | 'down') => void;
  onMoveToFolder: (id: ModuleId, fromGroupId: SidebarGroupId, targetFolderId: SidebarFolderId) => void;
  onMoveFolder: (folderId: SidebarFolderId, dir: 'up' | 'down') => void;
  onStartLongPressDrag: (groupId: SidebarGroupId, id: ModuleId, clientY: number) => void;
  onStartImmediateDrag: (groupId: SidebarGroupId, id: ModuleId, clientY: number) => void;
  onSuppressClickCheck: () => boolean;
  beginFolderDrag: (id: SidebarFolderId) => void;
  clearFolderHold: () => void;
  handleFolderPointerDown: (id: SidebarFolderId, e: React.PointerEvent<HTMLButtonElement>) => void;
  handleFolderPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => void;
  commitFolderRename: (id: SidebarFolderId) => void;
  deleteCustomFolder: (cfg: SidebarCustomConfig, id: SidebarFolderId) => SidebarCustomConfig;
  renameSidebarFolder: (cfg: SidebarCustomConfig, id: SidebarFolderId, title: string) => SidebarCustomConfig;
}

export const SidebarFolderTree: React.FC<SidebarFolderTreeProps> = ({
  navRef,
  collapsed,
  activeModule,
  customConfig,
  setCustomConfig,
  openFolders,
  toggleFolder,
  pinnedItems,
  orderedFolders,
  availableFolderOptions,
  dragState,
  openMenuKey,
  setOpenMenuKey,
  editingFolderId,
  setEditingFolderId,
  folderDraftTitle,
  setFolderDraftTitle,
  holdingFolderId,
  folderRenameInputRef,
  suppressFolderClickRef,
  onNavigate,
  onTogglePin,
  onRename,
  onMove,
  onMoveToFolder,
  onMoveFolder,
  onStartLongPressDrag,
  onStartImmediateDrag,
  onSuppressClickCheck,
  beginFolderDrag,
  clearFolderHold,
  handleFolderPointerDown,
  handleFolderPointerMove,
  commitFolderRename,
  deleteCustomFolder,
  renameSidebarFolder,
}) => {
  const { bi } = useI18n();
  const pinnedHasActive = pinnedItems.some((item) => item.id === activeModule);

  return (
    <nav
      ref={navRef}
      aria-label={bi('Cây thư mục báo cáo RON-SHO', 'RON-SHO Report Navigation Tree')}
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
                <span className="truncate">{bi('Đã ghim', 'Pinned')}</span>
              </span>
              <span className="font-mono-tech text-[10.5px] tabular-nums text-[var(--text-muted)] shrink-0">
                {pinnedItems.length}
              </span>
            </button>
          )}
          {(collapsed || customConfig.pinnedOpen) && (
            <div className={collapsed ? 'space-y-0.5 pb-1 border-b border-[var(--border-hairline)]' : 'space-y-0.5 pt-0.5'}>
              {pinnedItems.length === 0 ? (
                !collapsed && (
                  <div className="px-2 py-1 text-[11px] text-[var(--text-muted)] italic">
                    {bi('Chưa ghim mục nào.', 'No pinned items.')}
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
                    isDragging={dragState?.kind === 'item' && dragState.sourceGroupId === 'pinned' && dragState.draggingId === item.id}
                    dropIndicator={
                      dragState?.kind === 'item' && dragState.overGroupId === 'pinned' && dragState.overId === item.id && dragState.draggingId !== item.id
                        ? dragState.position
                        : null
                    }
                    inPinnedSection
                    onNavigate={onNavigate}
                    onToggleMenu={setOpenMenuKey}
                    onTogglePin={onTogglePin}
                    onRename={onRename}
                    onMove={onMove}
                    onStartLongPressDrag={onStartLongPressDrag}
                    onStartImmediateDrag={onStartImmediateDrag}
                    onSuppressClickCheck={onSuppressClickCheck}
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
        const isFolderBeingDragged = dragState?.kind === 'folder' && dragState.draggingFolderId === folder.id;
        const folderDropPos =
          dragState?.kind === 'folder' && dragState.overFolderId === folder.id && dragState.draggingFolderId !== folder.id
            ? dragState.position
            : null;
        const isReceivingItemDrop = dragState?.kind === 'item' && dragState.overGroupId === folder.id && dragState.overId === null;

        return (
          <div
            key={folder.id}
            data-testid={`sidebar-folder-${folder.id}`}
            data-sidebar-folder-id={folder.id}
            className={`space-y-0.5 rounded-lg transition-colors ${
              folderDropPos === 'before' ? 'border-t-2 border-t-[var(--accent-primary)]' : folderDropPos === 'after' ? 'border-b-2 border-b-[var(--accent-primary)]' : ''
            } ${isFolderBeingDragged ? 'opacity-60 ring-1 ring-[var(--accent-primary)] bg-[var(--accent-primary)]/10' : ''}`}
          >
            {!collapsed && (
              <div
                data-sidebar-folder-drop={folder.id}
                className={`group/folder relative flex items-center gap-0.5 rounded-lg transition-colors ${
                  isReceivingItemDrop ? 'bg-[var(--accent-primary)]/12 ring-1 ring-[var(--accent-primary)]/50' : ''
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
                      aria-label={bi(`Đổi tên thư mục ${folder.title}`, `Rename folder ${folder.title}`)}
                    />
                    <button type="button" onClick={() => commitFolderRename(folder.id)} title={bi('Lưu', 'Save')} className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => setEditingFolderId(null)} title={bi('Hủy', 'Cancel')} className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      data-testid={`sidebar-folder-drag-${folder.id}`}
                      aria-label={bi(`Kéo để sắp xếp thư mục ${folder.title}`, `Drag to reorder ${folder.title}`)}
                      title={bi('Kéo để đổi vị trí', 'Drag to reorder')}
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
                      title={folder.commitmentVi || folder.title}
                      className={`flex-1 min-w-0 flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg text-[11.5px] font-medium select-none transition-colors cursor-pointer ${
                        folderHasActive ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="truncate">{folder.title}</span>
                        {!isOpen && <ChevronRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />}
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
                        aria-label={bi('Đổi tên', 'Rename')}
                        title={bi('Đổi tên', 'Rename')}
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
                          aria-label={bi('Khôi phục', 'Restore')}
                          className="w-4 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <button type="button" data-testid={`sidebar-folder-up-${folder.id}`} disabled={isFirstFolder} onClick={(e) => { e.stopPropagation(); onMoveFolder(folder.id, 'up'); }} aria-label={bi('Lên', 'Up')} className="w-4 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-25 disabled:pointer-events-none cursor-pointer">
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button type="button" data-testid={`sidebar-folder-down-${folder.id}`} disabled={isLastFolder} onClick={(e) => { e.stopPropagation(); onMoveFolder(folder.id, 'down'); }} aria-label={bi('Xuống', 'Down')} className="w-4 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-25 disabled:pointer-events-none cursor-pointer">
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      {folder.isCustom && (
                        <button type="button" data-testid={`sidebar-folder-delete-${folder.id}`} onClick={(e) => { e.stopPropagation(); setCustomConfig((p) => deleteCustomFolder(p, folder.id)); }} aria-label={bi('Xóa', 'Delete')} className="w-4 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--semantic-critical)] hover:bg-[var(--bg-hover)] cursor-pointer">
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
              <div data-sidebar-folder-drop={folder.id} className="space-y-0.5 pt-0.5">
                {folder.items.length === 0 ? (
                  !collapsed && (
                    <div className={`px-2 py-2 rounded-md border border-dashed text-[11px] text-center transition-colors ${
                      dragState?.kind === 'item' && dragState.overGroupId === folder.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-muted)] italic'
                    }`}>
                      {bi('Kéo thả trang vào đây', 'Drop sheet here')}
                    </div>
                  )
                ) : (
                  folder.items.map((item, idx) => (
                    <SidebarItemRow
                      key={`${folder.id}:${item.id}`}
                      groupId={folder.id}
                      item={item}
                      index={idx}
                      total={folder.items.length}
                      active={activeModule === item.id}
                      collapsed={collapsed}
                      menuOpen={openMenuKey === `${folder.id}:${item.id}`}
                      isDragging={dragState?.kind === 'item' && dragState.sourceGroupId === folder.id && dragState.draggingId === item.id}
                      dropIndicator={
                        dragState?.kind === 'item' && dragState.overGroupId === folder.id && dragState.overId === item.id && dragState.draggingId !== item.id
                          ? dragState.position
                          : null
                      }
                      availableFolders={availableFolderOptions}
                      onNavigate={onNavigate}
                      onToggleMenu={setOpenMenuKey}
                      onTogglePin={onTogglePin}
                      onRename={onRename}
                      onMove={onMove}
                      onMoveToFolder={onMoveToFolder}
                      onStartLongPressDrag={onStartLongPressDrag}
                      onStartImmediateDrag={onStartImmediateDrag}
                      onSuppressClickCheck={onSuppressClickCheck}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
};
