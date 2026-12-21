import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  FolderInput,
  GripVertical,
  MoreVertical,
  Pencil,
  Pin,
  PinOff,
  RotateCcw,
  X,
} from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import type { RSCustomIconName } from '../icons/rsIconTypes';
import type { ModuleId } from '../../types/controlCenter';

const MODULE_RS_ICON: Record<ModuleId, RSCustomIconName> = {
  M01_EXECUTIVE: 'system/control-center',
  M02_DECISIONS: 'governance/evidence-receipt',
  M03_WORK: 'governance/evidence-receipt',
  M04_AI_FLEET: 'agent/squad',
  M05_SAFETY_LOCKS: 'orchestration/fcfs-lock',
  M06_RUNTIME_OPS: 'system/db-wal',
  M07_VERIFICATION: 'governance/gp07-shield',
  M08_ARCHITECTURE: 'knowledge/living-graph',
  M09_ASSETS: 'knowledge/asset-registry',
  M10_KNOWLEDGE: 'knowledge/notebook',
  M11_REPORTS: 'knowledge/report-studio',
  M12_A2A_INSPECTOR: 'orchestration/a2a-envelope',
  M13_A2A_FLEET_COMMAND: 'orchestration/a2a-envelope',
  M14_AGENT_LIVE_TRACE: 'system/sse-stream',
  M15_PROJECT_HUB: 'system/workspace',
  M16_SELF_HEALTH: 'governance/heartbeat',
  M17_AI_STEWARD: 'agent/atlas',
  M18_AI_NOTES: 'knowledge/citation-source',
  M19_CHAT_TRUTH: 'knowledge/chat-truth',
  M20_AUTOMATION_CONTROL: 'orchestration/rolling-wave',
  M21_SYSTEM_ARSENAL: 'system/arsenal',
  M22_WORKFLOWS: 'orchestration/pipeline',
  M23_LIBRARY: 'knowledge/asset-registry',
  CMD_WORK: 'orchestration/pipeline',
  CMD_SESSIONS: 'agent/presence-live',
  CMD_HEALTH: 'governance/heartbeat',
  CMD_TRACES: 'system/sse-stream',
  CMD_AI_GUIDE: 'knowledge/living-graph',
  WS_ROUTING_43: 'orchestration/smart-route',
  WS_BLOCKNOTE: 'knowledge/notebook',
  SUB_CIRCUIT_PROBE: 'agent/pulse',
  SUB_CODE_TOPOLOGY: 'orchestration/dag-graph',
  SUB_MCP_BRIDGE: 'system/mcp-bridge',
  SUB_BIN_GUARDIAN: 'agent/bin-guardian',
  SUB_AI_NOTE_SOUL: 'knowledge/memory-vault',
  SUB_AI_MORE_TOOLS: 'system/skill-gateway',
  SUB_LIVING_ARCH_V2: 'governance/box-contract',
  SUB_GOVERNANCE_RULES: 'governance/box-contract',
};
import {
  SIDEBAR_LONG_PRESS_MS,
  type SidebarFolderId,
  type SidebarGroupId,
} from './sidebarCustomConfig';

export interface SidebarRowItem {
  id: ModuleId;
  defaultLabel: string;
  label: string;
  isRenamed: boolean;
  isPinned: boolean;
  shortTag?: string;
  severity?: 'nominal' | 'warning' | 'critical';
  subReportOrigin?: string;
}

interface SidebarItemRowProps {
  groupId: SidebarGroupId;
  item: SidebarRowItem;
  index: number;
  total: number;
  active: boolean;
  collapsed: boolean;
  menuOpen: boolean;
  isDragging: boolean;
  dropIndicator: 'before' | 'after' | null;
  inPinnedSection?: boolean;
  availableFolders?: Array<{ id: SidebarFolderId; title: string }>;
  onNavigate: (id: ModuleId) => void;
  onToggleMenu: (menuKey: string | null) => void;
  onTogglePin: (id: ModuleId) => void;
  onRename: (id: ModuleId, nextLabel: string) => void;
  onMove: (groupId: SidebarGroupId, id: ModuleId, direction: 'up' | 'down') => void;
  onMoveToFolder?: (
    id: ModuleId,
    fromGroupId: SidebarGroupId,
    targetFolderId: SidebarFolderId
  ) => void;
  onStartLongPressDrag: (groupId: SidebarGroupId, id: ModuleId, clientY: number) => void;
  onStartImmediateDrag: (groupId: SidebarGroupId, id: ModuleId, clientY: number) => void;
  onSuppressClickCheck: () => boolean;
}

export const SidebarItemRow: React.FC<SidebarItemRowProps> = ({
  groupId,
  item,
  index,
  total,
  active,
  collapsed,
  menuOpen,
  isDragging,
  dropIndicator,
  inPinnedSection = false,
  availableFolders,
  onNavigate,
  onToggleMenu,
  onTogglePin,
  onRename,
  onMove,
  onMoveToFolder,
  onStartLongPressDrag,
  onStartImmediateDrag,
  onSuppressClickCheck,
}) => {
  const menuKey = `${groupId}:${item.id}`;
  const [editing, setEditing] = useState(false);
  const [draftLabel, setDraftLabel] = useState(item.label);
  const [holding, setHolding] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setDraftLabel(item.label);
  }, [item.label]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onToggleMenu(null);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onToggleMenu(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen, onToggleMenu]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdStartPosRef.current = null;
    setHolding(false);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (collapsed || editing || menuOpen || event.button !== 0) return;
    holdStartPosRef.current = { x: event.clientX, y: event.clientY };
    setHolding(true);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      setHolding(false);
      onStartLongPressDrag(groupId, item.id, event.clientY);
    }, SIDEBAR_LONG_PRESS_MS);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!holdStartPosRef.current) return;
    const dx = Math.abs(event.clientX - holdStartPosRef.current.x);
    const dy = Math.abs(event.clientY - holdStartPosRef.current.y);
    if (dx > 8 || dy > 8) clearHoldTimer();
  };

  const commitRename = () => {
    onRename(item.id, draftLabel);
    setEditing(false);
  };

  const cancelRename = () => {
    setDraftLabel(item.label);
    setEditing(false);
  };

  const tagColor =
    item.severity === 'critical'
      ? 'text-[var(--semantic-critical)] font-semibold'
      : item.severity === 'warning'
        ? 'text-[var(--semantic-warning)] font-semibold'
        : 'text-[var(--text-muted)]';

  const rowTitle = item.subReportOrigin
    ? `${item.label} (gốc: ${item.defaultLabel} · tách từ ${item.subReportOrigin})`
    : item.isRenamed
      ? `${item.label} (tên gốc: ${item.defaultLabel})`
      : item.label;

  const targetFolders = (availableFolders ?? []).filter((f) => f.id !== groupId);

  return (
    <div
      data-sidebar-drag-id={item.id}
      data-sidebar-group-id={groupId}
      className={`group relative rounded-lg transition-colors ${
        dropIndicator === 'before'
          ? 'border-t-2 border-t-[var(--accent-primary)]'
          : dropIndicator === 'after'
            ? 'border-b-2 border-b-[var(--accent-primary)]'
            : ''
      } ${isDragging ? 'opacity-60 ring-1 ring-[var(--accent-primary)] bg-[var(--accent-primary)]/10' : ''}`}
    >
      {editing && !collapsed ? (
        <div className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--accent-primary)]">
          <input
            ref={inputRef}
            data-testid={`sidebar-rename-input-${item.id}`}
            type="text"
            value={draftLabel}
            maxLength={64}
            onChange={(e) => setDraftLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename();
              if (e.key === 'Escape') cancelRename();
            }}
            className="flex-1 min-w-0 bg-transparent text-[12px] text-[var(--text-primary)] outline-none px-1"
            aria-label="Nhập tên mới cho sheet"
          />
          <button
            type="button"
            onClick={commitRename}
            title="Lưu tên mới"
            className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={cancelRename}
            title="Hủy đổi tên"
            className="w-5 h-5 rounded inline-flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div
          className={`flex items-center rounded-lg transition-colors ${
            active
              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          {!collapsed && (
            <button
              type="button"
              data-testid={`sidebar-item-drag-handle-${groupId}-${item.id}`}
              aria-label={`Kéo để sắp xếp hoặc chuyển thư mục cho ${item.label}`}
              title="Kéo ngay để sắp xếp hoặc chuyển thư mục"
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                clearHoldTimer();
                onStartImmediateDrag(groupId, item.id, e.clientY);
              }}
              onClick={(e) => e.stopPropagation()}
              className="w-3.5 h-6 ml-0.5 rounded inline-flex items-center justify-center shrink-0 opacity-0 group-hover:opacity-75 hover:!opacity-100 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-grab active:cursor-grabbing transition-opacity"
            >
              <GripVertical className="w-3 h-3" />
            </button>
          )}

          <button
            type="button"
            data-testid={`sidebar-nav-${inPinnedSection ? 'pinned-' : ''}${item.id}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={clearHoldTimer}
            onPointerLeave={clearHoldTimer}
            onPointerCancel={clearHoldTimer}
            onDoubleClick={(e) => {
              if (collapsed || menuOpen) return;
              e.preventDefault();
              clearHoldTimer();
              setEditing(true);
            }}
            onClick={() => {
              if (onSuppressClickCheck()) return;
              onNavigate(item.id);
            }}
            aria-current={active ? 'page' : undefined}
            title={
              collapsed
                ? rowTitle
                : `${rowTitle} · Giữ chuột hoặc kéo ⋮⋮ để sắp xếp · Double-click đổi tên`
            }
            className={`flex-1 min-w-0 flex items-center select-none cursor-pointer ${
              collapsed ? 'justify-center h-9 px-0' : 'justify-between gap-1.5 pl-1 pr-0.5 py-1.5'
            } text-[12px]`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-4 h-4 inline-flex items-center justify-center shrink-0 ${
                  active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                }`}
              >
                <RSIcon name={MODULE_RS_ICON[item.id] ?? 'system/control-center'} size={15} state={active ? 'active' : 'idle'} />
              </span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </span>
            {!collapsed && item.shortTag && (
              <span className={`font-mono-tech text-[10px] tabular-nums shrink-0 ${tagColor}`}>
                {item.shortTag}
              </span>
            )}
          </button>

          {!collapsed && (
            <div className="flex items-center shrink-0">
              <button
                type="button"
                data-testid={`sidebar-item-pin-btn-${groupId}-${item.id}`}
                aria-label={item.isPinned ? `Bỏ ghim ${item.label}` : `Ghim ${item.label}`}
                title={item.isPinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePin(item.id);
                }}
                className={`w-5 h-5 rounded inline-flex items-center justify-center shrink-0 cursor-pointer transition-opacity ${
                  item.isPinned
                    ? 'opacity-90 text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]'
                    : 'opacity-0 group-hover:opacity-75 hover:!opacity-100 text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {item.isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
              </button>

              <button
                type="button"
                data-testid={`sidebar-item-menu-btn-${groupId}-${item.id}`}
                aria-label={`Tùy chọn cho ${item.label}`}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleMenu(menuOpen ? null : menuKey);
                }}
                className={`w-5 h-6 mr-0.5 rounded inline-flex items-center justify-center shrink-0 cursor-pointer transition-opacity ${
                  menuOpen
                    ? 'opacity-100 bg-[var(--bg-hover)] text-[var(--text-primary)]'
                    : 'opacity-45 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
                title="Đổi tên · Ghim · Chuyển thư mục"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {holding && !collapsed && (
        <div className="pointer-events-none absolute left-1 right-1 bottom-0 h-[2px] rounded-full overflow-hidden bg-[var(--border-hairline)]">
          <div className="h-full bg-[var(--accent-primary)] w-full origin-left animate-pulse" />
        </div>
      )}

      {menuOpen && !collapsed && (
        <div
          ref={menuRef}
          role="menu"
          data-testid={`sidebar-item-menu-${groupId}-${item.id}`}
          className="absolute right-0 top-full mt-1 z-50 w-52 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-xl p-1 text-[12px]"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleMenu(null);
              setEditing(true);
            }}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            <span>Đổi tên</span>
          </button>

          {item.isRenamed && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onToggleMenu(null);
                onRename(item.id, '');
              }}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi phục tên gốc</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleMenu(null);
              onTogglePin(item.id);
            }}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            {item.isPinned ? (
              <>
                <PinOff className="w-3.5 h-3.5 text-[var(--semantic-warning)]" />
                <span>Bỏ ghim</span>
              </>
            ) : (
              <>
                <Pin className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Ghim lên đầu</span>
              </>
            )}
          </button>

          <div className="my-1 border-t border-[var(--border-hairline)]" />

          <button
            type="button"
            role="menuitem"
            disabled={index === 0}
            onClick={() => {
              onToggleMenu(null);
              onMove(groupId, item.id, 'up');
            }}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            <span>Di chuyển lên</span>
          </button>

          <button
            type="button"
            role="menuitem"
            disabled={index >= total - 1}
            onClick={() => {
              onToggleMenu(null);
              onMove(groupId, item.id, 'down');
            }}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            <span>Di chuyển xuống</span>
          </button>

          {!inPinnedSection && onMoveToFolder && targetFolders.length > 0 && (
            <>
              <div className="my-1 border-t border-[var(--border-hairline)]" />
              <div className="px-2 py-0.5 text-[10px] font-mono-tech uppercase tracking-wide text-[var(--text-muted)]">
                Chuyển sang thư mục
              </div>
              {targetFolders.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleMenu(null);
                    onMoveToFolder(item.id, groupId, f.id);
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer truncate"
                >
                  <FolderInput className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]" />
                  <span className="truncate">{f.title}</span>
                </button>
              ))}
            </>
          )}

          <div className="mt-1 px-2 py-1 border-t border-[var(--border-hairline)] flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
            <GripVertical className="w-3 h-3 shrink-0" />
            <span>Giữ chuột 0.3s hoặc kéo ⋮⋮ để chuyển</span>
          </div>
        </div>
      )}
    </div>
  );
};
