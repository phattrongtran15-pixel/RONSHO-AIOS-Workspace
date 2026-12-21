import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  FilePlus,
  Folder,
  FolderOpen,
  GitBranch,
  Grid2x2,
  Inbox,
  LayoutGrid,
  List,
  PanelLeft,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  countLibraryCategories,
  filterLibraryFiles,
  LIBRARY_SEED_FILES,
  type LibraryCategory,
  type LibraryFileBadge,
  type LibraryFileItem,
  type LibraryScopeFilter,
} from '../components/library/libraryModel';
import { AgentAvatar } from '../components/ai-workspace/AgentAvatar';
import type { AgentAvatarTone } from '../components/ai-workspace/chatRichBlocks';
import { StewardMarkdown } from '../components/steward/StewardMarkdown';
import { useResizablePane } from '../components/shell/useResizablePane';
import { PaneResizeHandle } from '../components/shell/PaneResizeHandle';

const CATEGORY_TABS: Array<{ id: LibraryCategory; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'images', label: 'Hình ảnh' },
  { id: 'documents', label: 'Tài liệu' },
  { id: 'code', label: 'Mã nguồn' },
  { id: 'spreadsheets', label: 'Bảng tính' },
  { id: 'media', label: 'Âm thanh & Video' },
  { id: 'other', label: 'Khác' },
];

const AGENT_FILTER_LIST: Array<{ id: string; name: string; tone: AgentAvatarTone }> = [
  { id: 'atlas', name: 'Atlas', tone: 'atlas' },
  { id: 'scout', name: 'Scout', tone: 'scout' },
  { id: 'forge', name: 'Forge', tone: 'forge' },
  { id: 'pulse', name: 'Pulse', tone: 'pulse' },
  { id: 'thu-ve-bin', name: 'Thủ vệ Bin', tone: 'bin' },
];

const BADGE_STYLE: Record<LibraryFileBadge, { bg: string; ink: string }> = {
  MD: { bg: 'var(--file-md-bg)', ink: 'var(--file-md-ink)' },
  PDF: { bg: 'var(--file-pdf-bg)', ink: 'var(--file-pdf-ink)' },
  XLSX: { bg: 'var(--file-xlsx-bg)', ink: 'var(--file-xlsx-ink)' },
  CSV: { bg: 'var(--file-csv-bg)', ink: 'var(--file-csv-ink)' },
  TS: { bg: 'var(--file-ts-bg)', ink: 'var(--file-ts-ink)' },
  M4A: { bg: 'var(--file-m4a-bg)', ink: 'var(--file-m4a-ink)' },
  IMG: { bg: 'var(--file-md-bg)', ink: 'var(--file-md-ink)' },
  JSON: { bg: 'var(--file-json-bg)', ink: 'var(--file-json-ink)' },
};

const ImagePreviewTile: React.FC<{
  tone: NonNullable<LibraryFileItem['visualTone']>;
  compact?: boolean;
}> = ({ tone, compact = false }) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `tile-${tone}-${uid}`;
  return (
    <div
      className={`w-full overflow-hidden rounded-[var(--radius-card)] relative ${
        compact ? 'aspect-[4/3]' : 'aspect-[16/10] sm:aspect-[4/4.3]'
      }`}
    >
      <svg
        viewBox="0 0 320 340"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={`var(--tile-${tone}-from)`} />
            <stop offset="100%" stopColor={`var(--tile-${tone}-to)`} />
          </linearGradient>
        </defs>
        <rect width="320" height="340" fill={`url(#${gradId})`} />
        <circle cx="222" cy="108" r="42" fill="var(--tile-shape-light)" />
        <polygon points="0,340 105,190 220,340" fill="var(--tile-shape-deep)" />
        <polygon points="120,340 232,212 320,340" fill="var(--tile-shape-mid)" />
      </svg>
    </div>
  );
};

export const M23LibraryStudio: React.FC = () => {
  const [files, setFiles] = useState<LibraryFileItem[]>(() => [...LIBRARY_SEED_FILES]);
  const [scope, setScope] = useState<LibraryScopeFilter>({ type: 'all' });
  const [category, setCategory] = useState<LibraryCategory>('all');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'large' | 'compact' | 'list'>('large');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewFile, setPreviewFile] = useState<LibraryFileItem | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const libPane = useResizablePane({
    storageKey: 'ronsho_sidebar_width_library',
    defaultWidth: 232,
    minWidth: 180,
    maxWidth: 380,
    edge: 'right',
    collapseThreshold: 118,
    onCollapse: () => setSidebarOpen(false),
  });

  // Hydrate real Librarian notes & Exports from intact backend endpoints when online
  useEffect(() => {
    let mounted = true;
    const hydrate = async () => {
      try {
        const [bundleResp, exportsResp] = await Promise.all([
          fetch('/api/v1/workspace/librarian/bundle', { cache: 'no-store' }).catch(() => null),
          fetch('/api/v1/workspace/exports/', { cache: 'no-store' }).catch(() => null),
        ]);
        if (!mounted) return;
        const added: LibraryFileItem[] = [];
        if (bundleResp?.ok) {
          const data = (await bundleResp.json()) as {
            notes?: Array<{ id?: string; title?: string; content?: string; updated_at?: string }>;
          };
          (data.notes ?? []).slice(0, 6).forEach((n, idx) => {
            added.push({
              id: `live-note-${n.id || idx}`,
              name: `${(n.title || `note-${idx + 1}`).replace(/\s+/g, '-').toLowerCase()}.md`,
              badge: 'MD',
              category: 'documents',
              description: (n.content || 'Ghi chú đồng bộ từ /api/v1/workspace/librarian/bundle').slice(0, 76),
              agentId: 'thu-ve-bin',
              agentName: 'Thủ vệ Bin',
              workflowGroup: 'Weekly posts',
              folderName: 'Librarian',
              sizeLabel: `${Math.max(2, Math.round((n.content?.length ?? 200) / 100))} KB`,
              updatedAt: n.updated_at || new Date().toISOString(),
              recent: true,
              sourceEndpoint: `/api/v1/workspace/librarian/notes/${n.id || idx}`,
              previewContent: n.content || '',
            });
          });
        }
        if (exportsResp?.ok) {
          const expData = (await exportsResp.json()) as {
            files?: Array<{ name?: string; size?: number; updated_at?: string }>;
          };
          (expData.files ?? []).slice(0, 6).forEach((f, idx) => {
            const name = f.name || `export-${idx + 1}.json`;
            const ext = name.split('.').pop()?.toUpperCase();
            const badge: LibraryFileBadge =
              ext === 'MD' || ext === 'PDF' || ext === 'XLSX' || ext === 'CSV' || ext === 'TS' || ext === 'M4A'
                ? ext
                : 'JSON';
            added.push({
              id: `live-exp-${idx}-${name}`,
              name,
              badge,
              category: badge === 'CSV' || badge === 'XLSX' ? 'spreadsheets' : badge === 'TS' ? 'code' : 'documents',
              description: 'Tệp xuất trực tiếp từ /api/v1/workspace/exports/',
              agentId: 'atlas',
              agentName: 'Atlas',
              workflowGroup: null,
              folderName: 'Exports',
              sizeLabel: f.size ? `${Math.max(1, Math.round(f.size / 1024))} KB` : '12 KB',
              updatedAt: f.updated_at || new Date().toISOString(),
              recent: true,
              sourceEndpoint: `/api/v1/workspace/exports/${name}`,
              previewContent: `Tệp xuất trực tiếp: /api/v1/workspace/exports/${name}`,
            });
          });
        }
        if (added.length > 0 && mounted) {
          setFiles((prev) => {
            const existing = new Set(prev.map((p) => p.id));
            return [...added.filter((a) => !existing.has(a.id)), ...prev];
          });
        }
      } catch {
        /* keep seed files cleanly when offline */
      }
    };
    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const visibleFiles = useMemo(
    () => filterLibraryFiles(files, scope, category, query),
    [files, scope, category, query]
  );

  const categoryCounts = useMemo(
    () => countLibraryCategories(files, scope, query),
    [files, scope, query]
  );

  const totalActiveCount = useMemo(() => files.filter((f) => !f.deleted).length, [files]);
  const deletedCount = useMemo(() => files.filter((f) => f.deleted).length, [files]);
  const workflowCount = (group: string) =>
    files.filter((f) => !f.deleted && f.workflowGroup === group).length;

  const scopeTitle = useMemo(() => {
    switch (scope.type) {
      case 'all':
        return 'Tất cả tệp';
      case 'recent':
        return 'Gần đây';
      case 'unfiled':
        return 'Chưa phân thư mục';
      case 'agent':
        return AGENT_FILTER_LIST.find((a) => a.id === scope.agentId)?.name ?? scope.agentId;
      case 'workflow':
        return scope.workflowGroup;
      case 'deleted':
        return 'Tệp đã xóa';
    }
  }, [scope]);

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleTrashOrRestore = (ids: string[], restore: boolean) => {
    const idSet = new Set(ids);
    setFiles((prev) =>
      prev.map((f) => (idSet.has(f.id) ? { ...f, deleted: !restore } : f))
    );
    setSelectedIds([]);
    if (previewFile && idSet.has(previewFile.id)) {
      setPreviewFile(null);
    }
  };

  const handleAddQuickNote = () => {
    const nowId = `note-${Date.now().toString(36)}`;
    const newItem: LibraryFileItem = {
      id: nowId,
      name: `brief-note-${files.length + 1}.md`,
      badge: 'MD',
      category: 'documents',
      description: 'Ghi chú nhanh mới tạo từ Thư viện hợp nhất',
      agentId: 'atlas',
      agentName: 'Atlas',
      workflowGroup: 'Weekly posts',
      folderName: 'Launch',
      sizeLabel: '4 KB',
      updatedAt: new Date().toISOString(),
      recent: true,
      sourceEndpoint: `/api/v1/workspace/librarian/notes/${nowId}`,
      previewContent: `# Ghi chú mới\n\nĐược tạo lúc ${new Date().toLocaleTimeString('vi-VN')} trong RON-SHO Library.`,
    };
    setFiles((prev) => [newItem, ...prev]);
    setScope({ type: 'all' });
    setCategory('all');
    setPreviewFile(newItem);
  };

  const renderFilterTree = (resizable = false) => (
    <aside
      data-testid="library-filter-sidebar"
      data-dragging={resizable && libPane.isDragging ? 'true' : 'false'}
      aria-label="Cây bộ lọc thư viện"
      style={
        resizable
          ? ({ '--lib-sidebar-w': `${libPane.width}px` } as React.CSSProperties)
          : undefined
      }
      className={`resizable-pane-shell relative shrink-0 h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-hairline)] flex flex-col select-none ${
        resizable ? 'w-[var(--lib-sidebar-w)]' : 'w-[252px]'
      }`}
    >
      <div className="p-2.5 border-b border-[var(--border-hairline)]">
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm trong thư viện..."
            aria-label="Tìm tệp trong thư viện"
            className="w-full h-8 pl-8 pr-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-4">
        {/* Primary Scopes */}
        <div className="space-y-0.5">
          {[
            {
              key: 'all',
              label: 'Tất cả tệp',
              icon: <FolderOpen className="w-4 h-4" strokeWidth={1.75} />,
              count: totalActiveCount,
              active: scope.type === 'all',
              onClick: () => setScope({ type: 'all' }),
            },
            {
              key: 'recent',
              label: 'Gần đây',
              icon: <Clock className="w-4 h-4" strokeWidth={1.75} />,
              active: scope.type === 'recent',
              onClick: () => setScope({ type: 'recent' }),
            },
            {
              key: 'unfiled',
              label: 'Chưa vào thư mục',
              icon: <Inbox className="w-4 h-4" strokeWidth={1.75} />,
              active: scope.type === 'unfiled',
              onClick: () => setScope({ type: 'unfiled' }),
            },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              data-testid={`library-scope-${item.key}`}
              onClick={() => {
                item.onClick();
                setMobileSidebarOpen(false);
              }}
              className={`w-full px-2.5 py-2 rounded-[var(--radius-sm)] flex items-center justify-between gap-2 text-[12.5px] transition-colors cursor-pointer ${
                item.active
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <span className="text-[var(--text-muted)]">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Filter by Agents */}
        <div className="space-y-1">
          <div className="px-2.5 text-[11px] font-medium text-[var(--text-muted)]">
            Theo Tác nhân (Agents)
          </div>
          <div className="space-y-0.5">
            {AGENT_FILTER_LIST.map((ag) => {
              const active = scope.type === 'agent' && scope.agentId === ag.id;
              return (
                <button
                  key={ag.id}
                  type="button"
                  data-testid={`library-agent-${ag.id}`}
                  onClick={() => {
                    setScope({ type: 'agent', agentId: ag.id });
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] flex items-center gap-2.5 text-[12.5px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <AgentAvatar tone={ag.tone} size="xs" />
                  <span className="truncate">{ag.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter by Workflows */}
        <div className="space-y-1">
          <div className="px-2.5 text-[11px] font-medium text-[var(--text-muted)]">
            Theo Quy trình (Workflows)
          </div>
          <div className="space-y-0.5">
            <div className="px-2.5 py-1.5 flex items-center justify-between text-[12.5px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-2">
                <Folder className="w-3.5 h-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
                <span>Truyền thông</span>
              </span>
              <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                {workflowCount('Story covers') + workflowCount('Weekly posts')}
              </span>
            </div>
            {(['Story covers', 'Weekly posts'] as const).map((wfName) => {
              const active = scope.type === 'workflow' && scope.workflowGroup === wfName;
              return (
                <button
                  key={wfName}
                  type="button"
                  onClick={() => {
                    setScope({ type: 'workflow', workflowGroup: wfName });
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full pl-7 pr-2.5 py-1.5 rounded-[var(--radius-sm)] flex items-center justify-between text-[12px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <GitBranch className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                    <span className="truncate">
                      {wfName === 'Story covers' ? 'Ảnh bìa Story' : 'Bài đăng tuần'}
                    </span>
                  </span>
                  <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                    {workflowCount(wfName)}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setScope({ type: 'workflow', workflowGroup: 'Product shots' });
                setMobileSidebarOpen(false);
              }}
              className={`w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] flex items-center justify-between text-[12.5px] transition-colors cursor-pointer ${
                scope.type === 'workflow' && scope.workflowGroup === 'Product shots'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="inline-flex items-center gap-2 truncate">
                <GitBranch className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span>Ảnh sản phẩm</span>
              </span>
              <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                {workflowCount('Product shots')}
              </span>
            </button>
          </div>
        </div>

        {/* Deleted */}
        <div className="pt-2 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            data-testid="library-scope-deleted"
            onClick={() => {
              setScope({ type: 'deleted' });
              setMobileSidebarOpen(false);
            }}
            className={`w-full px-2.5 py-2 rounded-[var(--radius-sm)] flex items-center justify-between text-[12.5px] transition-colors cursor-pointer ${
              scope.type === 'deleted'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Trash2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <span>Đã xóa</span>
            </span>
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              {deletedCount}
            </span>
          </button>
        </div>
      </div>

      {resizable && (
        <PaneResizeHandle
          edge="right"
          label="Kéo để thay đổi chiều rộng thanh bộ lọc thư viện (nhấn đúp để đặt lại)"
          testId="library-sidebar-resize-handle"
          isDragging={libPane.isDragging}
          collapseArmed={libPane.collapseArmed}
          handleProps={libPane.handleProps}
        />
      )}
    </aside>
  );

  return (
    <div
      data-testid="library-studio-root"
      className="h-[calc(100dvh-60px-env(safe-area-inset-bottom))] md:h-screen w-full flex bg-[var(--bg-canvas)] overflow-hidden relative"
    >
      {/* Desktop Left Filter Tree */}
      {sidebarOpen && (
        <div className="hidden md:flex h-full shrink-0">{renderFilterTree(true)}</div>
      )}

      {/* Mobile Slide-Over Filter Tree */}
      {mobileSidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[var(--bg-canvas)]/70 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 h-full">{renderFilterTree(false)}</div>
        </div>
      )}

      {/* Main Right Explorer Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Single 44px Header matching reference_ui/04 */}
        <header className="h-11 shrink-0 px-3 sm:px-4 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              data-testid="library-toggle-sidebar-btn"
              onClick={() => {
                if (window.innerWidth < 768) {
                  setMobileSidebarOpen((v) => !v);
                } else {
                  setSidebarOpen((v) => !v);
                }
              }}
              aria-label="Đóng mở bộ lọc thư viện"
              className="w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <PanelLeft className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <h1 className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
              {scopeTitle}
            </h1>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="library-add-note-btn"
              onClick={handleAddQuickNote}
              title="Tạo ghi chú Markdown mới"
              aria-label="Tạo ghi chú mới"
              className="w-8 h-8 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <FilePlus className="w-4 h-4" strokeWidth={1.75} />
            </button>

            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <button
                type="button"
                data-testid="library-view-large"
                onClick={() => setViewMode('large')}
                aria-label="Lưới lớn"
                className={`w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center cursor-pointer ${
                  viewMode === 'large'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                data-testid="library-view-compact"
                onClick={() => setViewMode('compact')}
                aria-label="Lưới gọn"
                className={`w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center cursor-pointer ${
                  viewMode === 'compact'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Grid2x2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                data-testid="library-view-list"
                onClick={() => setViewMode('list')}
                aria-label="Danh sách"
                className={`w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <List className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>

            <button
              type="button"
              data-testid="library-select-mode-btn"
              onClick={() => {
                setSelectMode((v) => !v);
                setSelectedIds([]);
              }}
              className={`h-8 px-2.5 sm:px-3 rounded-[var(--radius-sm)] text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectMode
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              {selectMode ? 'Xong' : (
                <>
                  <span className="sm:hidden">Chọn</span>
                  <span className="hidden sm:inline">Chọn nhiều</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Top Category Filter Strip matching reference_ui/04 */}
        <div className="px-3 sm:px-5 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Phân loại tệp">
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`library-cat-${tab.id}`}
                  onClick={() => setCategory(tab.id)}
                  className={`h-7 px-3 rounded-[var(--radius-pill)] text-[12px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] border border-transparent'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono-tech text-[11px] opacity-75">
                    {categoryCounts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {selectMode && selectedIds.length > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[12px] font-mono-tech text-[var(--text-secondary)]">
                Đã chọn {selectedIds.length}
              </span>
              {scope.type === 'deleted' ? (
                <button
                  type="button"
                  onClick={() => handleTrashOrRestore(selectedIds, true)}
                  className="h-7 px-2.5 rounded-[var(--radius-xs)] bg-[var(--status-ok-bg)] text-[var(--status-ok)] text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Khôi phục</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleTrashOrRestore(selectedIds, false)}
                  className="h-7 px-2.5 rounded-[var(--radius-xs)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Chuyển thùng rác</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Main Content Grid / List + Optional File Preview Drawer */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-3 sm:p-5">
            {visibleFiles.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Không có tệp nào khớp bộ lọc hiện tại
                </p>
                <p className="text-[12.5px] text-[var(--text-muted)]">
                  Thử đổi phân loại ở thanh trên hoặc tạo một ghi chú Markdown mới.
                </p>
              </div>
            ) : viewMode === 'list' ? (
              <div className="rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[11px] font-mono-tech text-[var(--text-muted)]">
                      {selectMode && <th className="w-9 px-3 py-2.5" />}
                      <th className="px-3 py-2.5 font-medium">Tệp</th>
                      <th className="px-3 py-2.5 font-medium hidden sm:table-cell">Tác nhân</th>
                      <th className="px-3 py-2.5 font-medium hidden md:table-cell">Mô tả</th>
                      <th className="px-3 py-2.5 font-medium text-right">Kích thước</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleFiles.map((file) => {
                      const badgeStyle = BADGE_STYLE[file.badge];
                      const isSel = selectedIds.includes(file.id);
                      return (
                        <tr
                          key={file.id}
                          onClick={() =>
                            selectMode ? toggleSelectId(file.id) : setPreviewFile(file)
                          }
                          className={`border-b border-[var(--border-hairline)] last:border-b-0 hover:bg-[var(--bg-hover)] cursor-pointer ${
                            isSel ? 'bg-[var(--bg-elevated)]' : ''
                          }`}
                        >
                          {selectMode && (
                            <td className="px-3 py-2.5">
                              <span
                                className={`w-4 h-4 rounded-[var(--radius-xs)] border inline-flex items-center justify-center ${
                                  isSel
                                    ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                                    : 'border-[var(--border-strong)]'
                                }`}
                              >
                                {isSel && <Check className="w-3 h-3" strokeWidth={2.5} />}
                              </span>
                            </td>
                          )}
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="px-1.5 py-0.5 rounded-[var(--radius-xs)] font-mono-tech text-[10px] font-bold shrink-0"
                                style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.ink }}
                              >
                                {file.badge}
                              </span>
                              <span className="font-semibold text-[var(--text-primary)] truncate">
                                {file.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-[var(--text-secondary)] hidden sm:table-cell">
                            {file.agentName}
                          </td>
                          <td className="px-3 py-2.5 text-[var(--text-muted)] hidden md:table-cell truncate max-w-xs">
                            {file.description}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono-tech text-[11.5px] text-[var(--text-muted)]">
                            {file.sizeLabel}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Rich Masonry / Card Grid matching reference_ui/04 */
              <div
                className={
                  viewMode === 'large'
                    ? 'columns-1 sm:columns-2 xl:columns-3 gap-3.5 space-y-3.5'
                    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3'
                }
              >
                {visibleFiles.map((file) => {
                  const badgeStyle = BADGE_STYLE[file.badge];
                  const isSel = selectedIds.includes(file.id);
                  const isImage = file.category === 'images' && file.visualTone;

                  return (
                    <div
                      key={file.id}
                      data-testid={`library-card-${file.id}`}
                      onClick={() =>
                        selectMode ? toggleSelectId(file.id) : setPreviewFile(file)
                      }
                      className={`break-inside-avoid rounded-[var(--radius-card)] border transition-colors cursor-pointer relative overflow-hidden group ${
                        isSel
                          ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                      } ${isImage ? 'bg-[var(--bg-surface)]' : 'bg-[var(--bg-surface)] p-4'}`}
                    >
                      {selectMode && (
                        <span
                          aria-hidden="true"
                          className={`absolute top-2.5 right-2.5 z-10 w-5 h-5 rounded-[var(--radius-xs)] border inline-flex items-center justify-center ${
                            isSel
                              ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                              : 'bg-[var(--bg-surface)]/80 border-[var(--border-strong)]'
                          }`}
                        >
                          {isSel && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                        </span>
                      )}

                      {isImage ? (
                        <div>
                          <ImagePreviewTile
                            tone={file.visualTone!}
                            compact={viewMode === 'compact'}
                          />
                          <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                            <span className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                              {file.name}
                            </span>
                            <span className="text-[11px] font-mono-tech text-[var(--text-muted)] shrink-0">
                              {file.sizeLabel}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-9 h-9 rounded-[var(--radius-sm)] font-mono-tech text-[11px] font-bold inline-flex items-center justify-center shrink-0"
                              style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.ink }}
                            >
                              {file.badge}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
                                {file.name}
                              </div>
                              <div className="text-[11px] text-[var(--text-muted)] font-mono-tech">
                                {file.agentName} · {file.sizeLabel}
                              </div>
                            </div>
                          </div>
                          <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                            {file.description}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* File Detail Preview Drawer (Slide-over on mobile/tablet, inline on lg+) */}
          {previewFile && (
            <>
              <div
                className="lg:hidden fixed inset-0 z-[55] bg-[var(--bg-canvas)]/70 backdrop-blur-xs"
                onClick={() => setPreviewFile(null)}
                aria-hidden="true"
              />
              <aside
                data-testid="library-preview-drawer"
                className="fixed inset-y-0 right-0 z-[60] w-[min(340px,90vw)] lg:static lg:z-auto lg:w-[320px] shrink-0 h-full bg-[var(--bg-sidebar)] border-l border-[var(--border-hairline)] flex flex-col shadow-2xl lg:shadow-none"
              >
              <div className="h-11 px-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                  {previewFile.name}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  aria-label="Đóng khung xem trước"
                  className="w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
                {previewFile.category === 'images' && previewFile.visualTone && (
                  <ImagePreviewTile tone={previewFile.visualTone} compact />
                )}

                <div className="p-3 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-1.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">Tác nhân</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {previewFile.agentName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">Định dạng</span>
                    <span className="font-mono-tech text-[var(--text-primary)]">
                      {previewFile.badge} · {previewFile.sizeLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--text-muted)]">Nguồn API</span>
                    <span className="font-mono-tech text-[10.5px] text-[var(--accent-kicker)] truncate">
                      {previewFile.sourceEndpoint}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                  <div className="text-[11px] font-mono-tech text-[var(--text-muted)] mb-2">
                    NỘI DUNG XEM TRƯỚC
                  </div>
                  <StewardMarkdown content={previewFile.previewContent} compact />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(previewFile.sourceEndpoint);
                      setCopiedId(previewFile.id);
                      window.setTimeout(() => setCopiedId(null), 1500);
                    }}
                    className="flex-1 h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[12px] text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === previewFile.id ? (
                      <Check className="w-3.5 h-3.5 text-[var(--status-ok)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === previewFile.id ? 'Đã chép' : 'Chép đường dẫn'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleTrashOrRestore([previewFile.id], Boolean(previewFile.deleted))
                    }
                    className="h-8 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-strong)] text-[12px] text-[var(--text-secondary)] hover:text-[var(--status-danger)] hover:border-[var(--status-danger)] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {previewFile.deleted ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Khôi phục</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              </aside>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
