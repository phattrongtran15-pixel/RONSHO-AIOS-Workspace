import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Download,
  FileCode2,
  Folder,
  FolderOpen,
  GitBranch,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildC4DiagramSpec,
  exportLikeC4Dsl,
  findFolderNodeByPath,
  type C4LevelId,
} from './c4DiagramBuilder';
import { LikeC4Canvas } from './LikeC4Canvas';
import type {
  C4ContainerLink,
  LivingArchRepoModel,
  RepoFolderNode,
} from './livingArchRepoModel';
import { SimulationModeBanner } from '../common/SimulationModeBanner';

interface Props {
  model: LivingArchRepoModel;
  initialFocusFolder?: string | null;
  onJumpRepoGraph?: (folderName: string) => void;
  onOpenInRepoGraph?: (folderName: string) => void;
}

const C4_LEVEL_TABS: Array<{ id: C4LevelId; short: string; full: string }> = [
  { id: 'L1_CONTEXT', short: 'L1 · Landscape', full: 'Bối cảnh Hệ thống' },
  { id: 'L2_CONTAINERS', short: 'L2 · Containers', full: 'Phân khu & Thư mục gốc' },
  { id: 'L3_COMPONENTS', short: 'L3 · Components', full: 'Thành phần & Thư mục con' },
  { id: 'L4_CODE', short: 'L4 · Code Graph', full: 'Tệp & Mã nguồn' },
  { id: 'L5_DYNAMIC', short: 'L5 · Dynamic Flows', full: 'Luồng chạy Thực thi' },
];

const EDGE_FILTER_OPTIONS: Array<{ id: 'ALL' | C4ContainerLink['kind']; label: string }> = [
  { id: 'ALL', label: 'Tất cả cạnh' },
  { id: 'DATA_FLOW', label: 'Luồng dữ liệu' },
  { id: 'DEPENDENCY', label: 'Phụ thuộc mã' },
  { id: 'GOVERNANCE', label: 'Quản trị' },
  { id: 'MIGRATION_DEBT', label: 'Nợ di dời' },
];

export const LivingArchC4Explorer: React.FC<Props> = ({
  model,
  initialFocusFolder,
  onJumpRepoGraph,
  onOpenInRepoGraph,
}) => {
  const jumpRepoGraph = onJumpRepoGraph ?? onOpenInRepoGraph;
  const [c4Level, setC4Level] = useState<C4LevelId>(
    initialFocusFolder ? 'L3_COMPONENTS' : 'L2_CONTAINERS'
  );
  const [focusPath, setFocusPath] = useState<string | null>(initialFocusFolder ?? null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [sidebarMode, setSidebarMode] = useState<'VIEWS' | 'TREE'>('VIEWS');
  const [leftPaneOpen, setLeftPaneOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showAllRootFolders, setShowAllRootFolders] = useState(false);
  const [showAllEdgeLabels, setShowAllEdgeLabels] = useState(false);
  const [showMiniMap, setShowMiniMap] = useState(false);
  const [edgeFilter, setEdgeFilter] = useState<'ALL' | C4ContainerLink['kind']>('ALL');

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  // Dynamic L5 Flow player state
  const [activeFlowId, setActiveFlowId] = useState<string>(
    model.archifyFlows[0]?.id ?? 'FLOW-LOG-01'
  );
  const [activeStep, setActiveStep] = useState<number | null>(1);
  const [isPlayingFlow, setIsPlayingFlow] = useState(false);

  // Tree search & expand state
  const [treeQuery, setTreeQuery] = useState('');
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(() => {
    const init = new Set<string>();
    if (model.rootFolders[0]) init.add(model.rootFolders[0].path);
    if (initialFocusFolder) init.add(initialFocusFolder);
    return init;
  });

  // L4 leaf file filter
  const [fileQuery, setFileQuery] = useState('');
  const [dslModalOpen, setDslModalOpen] = useState(false);
  const [dslCopied, setDslCopied] = useState(false);

  useEffect(() => {
    if (initialFocusFolder) {
      setFocusPath(initialFocusFolder);
      setC4Level('L3_COMPONENTS');
      setSelectedNodeId(null);
      setExpandedPaths((prev) => new Set(prev).add(initialFocusFolder));
    }
  }, [initialFocusFolder]);

  const activeFlow = useMemo(
    () => model.archifyFlows.find((f) => f.id === activeFlowId) ?? model.archifyFlows[0],
    [model.archifyFlows, activeFlowId]
  );

  // Auto-advance player for L5 Dynamic Views
  useEffect(() => {
    if (!isPlayingFlow || c4Level !== 'L5_DYNAMIC' || !activeFlow) return;
    const total = activeFlow.spans.length;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => {
        if (prev == null || prev >= total) return 1;
        return prev + 1;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isPlayingFlow, c4Level, activeFlow]);

  const diagramSpec = useMemo(
    () =>
      buildC4DiagramSpec(model, {
        level: c4Level,
        focusPath,
        showAllRootFolders,
        edgeFilter,
        flowId: activeFlowId,
        activeStep: c4Level === 'L5_DYNAMIC' ? activeStep : null,
      }),
    [model, c4Level, focusPath, showAllRootFolders, edgeFilter, activeFlowId, activeStep]
  );

  const handleDrillDown = (targetLevel: C4LevelId, targetPath: string | null) => {
    setC4Level(targetLevel);
    setFocusPath(targetPath);
    setSelectedNodeId(null);
    if (targetPath) {
      const segs = targetPath.split('/').filter(Boolean);
      setExpandedPaths((prev) => {
        const next = new Set(prev);
        let acc = '';
        for (const s of segs) {
          acc = acc ? `${acc}/${s}` : s;
          next.add(acc);
        }
        return next;
      });
    }
  };

  const handleGoUpOneLevel = () => {
    setSelectedNodeId(null);
    if (c4Level === 'L5_DYNAMIC') {
      setC4Level('L2_CONTAINERS');
      return;
    }
    if (c4Level === 'L4_CODE') {
      setC4Level('L3_COMPONENTS');
      return;
    }
    if (c4Level === 'L3_COMPONENTS' && focusPath) {
      const parts = focusPath.split('/').filter(Boolean);
      if (parts.length > 1) {
        setFocusPath(parts.slice(0, -1).join('/'));
      } else {
        setFocusPath(null);
        setC4Level('L2_CONTAINERS');
      }
      return;
    }
    if (c4Level === 'L2_CONTAINERS') {
      setC4Level('L1_CONTEXT');
    }
  };

  const selectedDiagramNode = useMemo(
    () => diagramSpec.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [diagramSpec.nodes, selectedNodeId]
  );

  const selectedFolderRecord = useMemo(() => {
    const p = selectedDiagramNode?.data.folderPath ?? focusPath;
    return findFolderNodeByPath(model.rootFolders, p);
  }, [model.rootFolders, selectedDiagramNode, focusPath]);

  const selectedRelationships = useMemo(() => {
    if (!selectedNodeId) return { incoming: [], outgoing: [] };
    const incoming = diagramSpec.edges.filter((e) => e.target === selectedNodeId);
    const outgoing = diagramSpec.edges.filter((e) => e.source === selectedNodeId);
    return { incoming, outgoing };
  }, [diagramSpec.edges, selectedNodeId]);

  const filteredL4Files = useMemo(() => {
    const base = diagramSpec.allFilesInScope ?? [];
    const cat = selectedDiagramNode?.data.fileCategoryKey;
    const q = fileQuery.trim().toLowerCase();
    return base.filter((f) => {
      if (cat) {
        const t = f.assetType.toUpperCase();
        const ext = f.fileName.split('.').pop()?.toLowerCase() ?? '';
        const matchCat =
          (cat === 'SYSTEM' && t === 'SYSTEM') ||
          (cat === 'CODE' &&
            (t === 'CODE' || ['py', 'ts', 'tsx', 'js', 'jsx', 'sh', 'bat', 'ps1'].includes(ext))) ||
          (cat === 'CONFIG' &&
            (t === 'CONFIG' || ['yaml', 'yml', 'toml', 'env', 'ini', 'cfg'].includes(ext))) ||
          (cat === 'DOC' && (t === 'DOC' || ['md', 'txt', 'pdf', 'docx'].includes(ext))) ||
          (cat === 'DATA' && !['SYSTEM', 'CODE', 'CONFIG', 'DOC'].includes(t));
        if (!matchCat) return false;
      }
      if (!q) return true;
      return (
        f.fileName.toLowerCase().includes(q) ||
        f.relPath.toLowerCase().includes(q) ||
        f.assetId.toLowerCase().includes(q)
      );
    });
  }, [diagramSpec.allFilesInScope, selectedDiagramNode, fileQuery]);

  const likeC4DslText = useMemo(() => exportLikeC4Dsl(model), [model]);

  const copyDsl = async () => {
    try {
      await navigator.clipboard.writeText(likeC4DslText);
      setDslCopied(true);
      setTimeout(() => setDslCopied(false), 1800);
    } catch {
      // clipboard blocked
    }
  };

  const downloadDsl = () => {
    const blob = new Blob([likeC4DslText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ronsho_living_architecture.c4';
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleExpand = (path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const matchesTreeQuery = (node: RepoFolderNode, q: string): boolean => {
    if (!q) return true;
    const low = q.toLowerCase();
    if (node.name.toLowerCase().includes(low) || node.path.toLowerCase().includes(low)) return true;
    if (node.files.some((f) => f.fileName.toLowerCase().includes(low))) return true;
    return node.subfolders.some((s) => matchesTreeQuery(s, low));
  };

  const renderTreeNode = (node: RepoFolderNode, depth = 0): React.ReactNode => {
    if (treeQuery && !matchesTreeQuery(node, treeQuery)) return null;
    const hasSubs = node.subfolders.length > 0;
    const isExpanded = expandedPaths.has(node.path) || Boolean(treeQuery);
    const isFocused = focusPath === node.path && (c4Level === 'L3_COMPONENTS' || c4Level === 'L4_CODE');

    return (
      <div key={node.id}>
        <div
          className={`group flex items-center gap-1 rounded-md px-1.5 py-1 text-[11.5px] transition-colors ${
            isFocused
              ? 'bg-[var(--accent-primary)]/18 text-[var(--text-primary)] font-semibold'
              : 'hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]'
          }`}
          style={{ paddingLeft: `${depth * 12 + 6}px` }}
        >
          {hasSubs ? (
            <button
              type="button"
              onClick={() => toggleExpand(node.path)}
              className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
              aria-label={`Mở rộng ${node.name}`}
            >
              {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          )}

          <button
            type="button"
            onClick={() =>
              handleDrillDown(hasSubs ? 'L3_COMPONENTS' : 'L4_CODE', node.path)
            }
            className="flex-1 min-w-0 flex items-center justify-between gap-1.5 text-left cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              {isExpanded && hasSubs ? (
                <FolderOpen className="w-3.5 h-3.5 text-[var(--accent-kicker)] shrink-0" />
              ) : (
                <Folder className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
              )}
              <span className="font-mono-tech truncate">{node.name}</span>
            </span>
            <span className="font-mono-tech text-[10px] text-[var(--text-muted)] shrink-0 tabular-nums">
              {node.totalFileCount}
            </span>
          </button>
        </div>

        {hasSubs && isExpanded && (
          <div>{node.subfolders.map((sub) => renderTreeNode(sub, depth + 1))}</div>
        )}
      </div>
    );
  };

  const activeSpanDetail = useMemo(() => {
    if (!activeFlow || activeStep == null) return null;
    return activeFlow.spans.find((s) => s.step === activeStep) ?? activeFlow.spans[0] ?? null;
  }, [activeFlow, activeStep]);

  return (
    <div
      data-testid="living-arch-c4-explorer"
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#080A09] p-3 flex flex-col gap-2.5 overflow-hidden'
          : 'space-y-3'
      }
    >
      {/* TOP BAR: 5 C4 View Levels + Controls + Export .c4 + Fullscreen */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 space-y-2.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* 5 C4 Level Switcher */}
          <div
            role="tablist"
            aria-label="5 cấp độ View C4 (LikeC4)"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
          >
            {C4_LEVEL_TABS.map((tab) => {
              const active = c4Level === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedNodeId(null);
                    setIsPlayingFlow(false);
                    if ((tab.id === 'L3_COMPONENTS' || tab.id === 'L4_CODE') && !focusPath) {
                      const def =
                        model.rootFolders.find((f) => f.name === '00_control_plane')?.path ??
                        model.rootFolders[0]?.path ??
                        null;
                      setFocusPath(def);
                    }
                    setC4Level(tab.id);
                  }}
                  className={`h-7 px-2.5 rounded-md text-[11.5px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.short}
                </button>
              );
            })}
          </div>

          {/* Right Toolbar: Edge filter, Show All 33, Export LikeC4 */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(c4Level === 'L2_CONTAINERS' || c4Level === 'L3_COMPONENTS') && (
              <select
                value={edgeFilter}
                onChange={(e) => setEdgeFilter(e.target.value as 'ALL' | C4ContainerLink['kind'])}
                aria-label="Lọc loại quan hệ C4"
                className="h-7 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] text-[var(--text-primary)]"
              >
                {EDGE_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}

            {c4Level === 'L2_CONTAINERS' && (
              <>
                <button
                  type="button"
                  onClick={() => setShowAllEdgeLabels((v) => !v)}
                  className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                    showAllEdgeLabels
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {showAllEdgeLabels ? 'Ẩn bớt nhãn cạnh' : 'Hiện đủ nhãn cạnh'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllRootFolders((v) => !v)}
                  className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                    showAllRootFolders
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {showAllRootFolders
                    ? `Đang hiện đủ ${model.rootFolders.length} gốc`
                    : `Hiện đủ ${model.rootFolders.length} gốc`}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowMiniMap((v) => !v)}
              className={`h-7 px-2 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                showMiniMap
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              MiniMap
            </button>

            <button
              type="button"
              onClick={() => setLeftPaneOpen((v) => !v)}
              className="h-7 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer hidden lg:inline-flex items-center"
            >
              {leftPaneOpen ? 'Thu gọn cây' : 'Mở cây Views'}
            </button>

            <button
              type="button"
              onClick={() => setDslModalOpen(true)}
              className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[11px] font-mono-tech font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
              <span>LikeC4 (.c4)</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              data-testid="c4-fullscreen-toggle"
              className="h-7 px-2.5 rounded-lg border border-[var(--accent-primary)]/60 bg-[var(--accent-primary)]/15 hover:bg-[var(--accent-primary)]/25 text-[11px] font-semibold text-[var(--accent-kicker)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Thu nhỏ (Esc)</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Toàn màn hình</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Breadcrumb Trail + Back Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
          <div className="flex flex-wrap items-center gap-1 text-[11.5px]">
            {c4Level !== 'L1_CONTEXT' && (
              <button
                type="button"
                onClick={handleGoUpOneLevel}
                className="h-6 px-2 mr-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[11px] text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Lên 1 tầng</span>
              </button>
            )}

            {diagramSpec.breadcrumbs.map((crumb, idx) => {
              const isLast = idx === diagramSpec.breadcrumbs.length - 1;
              return (
                <React.Fragment key={`${crumb.level}:${crumb.path ?? 'root'}:${idx}`}>
                  {idx > 0 && <ChevronRight className="w-3 h-3 text-[var(--text-muted)]" />}
                  <button
                    type="button"
                    onClick={() => handleDrillDown(crumb.level, crumb.path)}
                    className={`font-mono-tech px-1.5 py-0.5 rounded transition-colors cursor-pointer ${
                      isLast
                        ? 'bg-[var(--accent-primary)]/18 text-[var(--accent-kicker)] font-bold'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {crumb.label}
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-mono-tech text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-emerald-400" /> Dữ liệu
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-sky-400" /> Phụ thuộc
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-violet-400" /> Quản trị
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 border-t border-dashed border-red-400" /> Nợ di dời
            </span>
          </div>
        </div>
      </div>

      {/* L5 Dynamic Flow Controls Banner (when on Level 5) */}
      {c4Level === 'L5_DYNAMIC' && activeFlow && (
        <div className="space-y-2">
          <SimulationModeBanner
            scopeLabel="C4 Cấp 5 · Dynamic Runtime Views (LikeC4 Sequence)"
            description="Phát lại tuần tự các chặng gọi dịch vụ & log thực thi trên sơ đồ kiến trúc C4 để kiểm tra luồng dữ liệu và điểm lỗi."
          />
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {model.archifyFlows.map((flow) => {
                const isSel = flow.id === activeFlow.id;
                return (
                  <button
                    key={flow.id}
                    type="button"
                    onClick={() => {
                      setActiveFlowId(flow.id);
                      setActiveStep(1);
                      setIsPlayingFlow(false);
                    }}
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-mono-tech font-semibold cursor-pointer transition-colors ${
                      isSel
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {flow.id} · {flow.overallStatus === 'FAIL' ? 'LỖI 503' : flow.overallStatus === 'WARN' ? 'CẢNH BÁO' : 'ĐẠT'}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPlayingFlow((p) => !p)}
                className="h-7 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isPlayingFlow ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlayingFlow ? 'Tạm dừng' : 'Chạy từng bước'}</span>
              </button>
              {activeFlow.spans.map((sp) => (
                <button
                  key={sp.step}
                  type="button"
                  onClick={() => {
                    setIsPlayingFlow(false);
                    setActiveStep(sp.step);
                  }}
                  className={`w-7 h-7 rounded-lg border font-mono-tech text-[11px] font-bold cursor-pointer ${
                    activeStep === sp.step
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/20 text-[var(--accent-kicker)]'
                      : sp.status === 'FAIL'
                        ? 'border-red-500/40 text-red-400 bg-red-500/10'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {sp.step}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MAIN FULL-STAGE LIKEC4 STUDIO WORKSPACE */}
      <div
        className={`flex flex-col lg:flex-row gap-3 ${
          isFullscreen ? 'flex-1 min-h-0' : ''
        }`}
      >
        {/* LEFT PANE: Compact Views Browser & Live Repo Tree */}
        {leftPaneOpen && (
          <div
            className={`w-full lg:w-[238px] shrink-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-col overflow-hidden ${
              isFullscreen ? 'h-full' : 'h-[340px] lg:h-[calc(100dvh-280px)] lg:min-h-[600px]'
            }`}
          >
          <div className="p-2 border-b border-[var(--border-hairline)] flex items-center gap-1 bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => setSidebarMode('VIEWS')}
              className={`flex-1 h-7 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                sidebarMode === 'VIEWS'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Các View C4</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarMode('TREE')}
              className={`flex-1 h-7 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                sidebarMode === 'TREE'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Folder className="w-3.5 h-3.5" />
              <span>Cây Kho ({model.stats.topLevelFolderCount})</span>
            </button>
          </div>

          {sidebarMode === 'VIEWS' ? (
            <div className="flex-1 overflow-y-auto p-2.5 space-y-3 text-[11.5px]">
              {/* Overview Views */}
              <div className="space-y-1">
                <div className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.07em] text-[var(--text-muted)] px-1">
                  Toàn cảnh &amp; Phân khu
                </div>
                <button
                  type="button"
                  onClick={() => handleDrillDown('L1_CONTEXT', null)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer ${
                    c4Level === 'L1_CONTEXT'
                      ? 'bg-[var(--accent-primary)]/18 text-[var(--accent-kicker)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span>L1 · System Landscape</span>
                  <span className="font-mono-tech text-[10px] opacity-70">Context</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDrillDown('L2_CONTAINERS', null)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer ${
                    c4Level === 'L2_CONTAINERS'
                      ? 'bg-[var(--accent-primary)]/18 text-[var(--accent-kicker)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span>L2 · Containers &amp; Zones</span>
                  <span className="font-mono-tech text-[10px] opacity-70">{model.stats.topLevelFolderCount} gốc</span>
                </button>
              </div>

              {/* Scoped L3 Views (Direct jump into any major folder) */}
              <div className="space-y-1">
                <div className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.07em] text-[var(--text-muted)] px-1">
                  L3 · Scoped Views (Bấm mở sơ đồ con)
                </div>
                {model.rootFolders.slice(0, 14).map((folder) => {
                  const active = c4Level === 'L3_COMPONENTS' && focusPath === folder.path;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => handleDrillDown('L3_COMPONENTS', folder.path)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-primary)]/18 text-[var(--accent-kicker)] font-semibold'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <span className="font-mono-tech truncate">{folder.name}/</span>
                      <span className="font-mono-tech text-[10px] text-[var(--text-muted)] shrink-0 tabular-nums">
                        {folder.totalSubfolderCount}c · {folder.totalFileCount}t
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic L5 Views */}
              <div className="space-y-1">
                <div className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.07em] text-[var(--text-muted)] px-1">
                  L5 · Dynamic Runtime Flows
                </div>
                {model.archifyFlows.map((flow) => {
                  const active = c4Level === 'L5_DYNAMIC' && activeFlowId === flow.id;
                  return (
                    <button
                      key={flow.id}
                      type="button"
                      onClick={() => {
                        setActiveFlowId(flow.id);
                        setActiveStep(1);
                        setC4Level('L5_DYNAMIC');
                        setSelectedNodeId(null);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-primary)]/18 text-[var(--accent-kicker)] font-semibold'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <span className="truncate">{flow.id} · {flow.name.split('→')[0]}</span>
                      <span
                        className={`font-mono-tech text-[9.5px] font-bold shrink-0 ${
                          flow.overallStatus === 'FAIL'
                            ? 'text-red-400'
                            : flow.overallStatus === 'WARN'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {flow.spans.length} bước
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="p-2 border-b border-[var(--border-hairline)]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={treeQuery}
                    onChange={(e) => setTreeQuery(e.target.value)}
                    placeholder="Tìm thư mục hoặc tệp..."
                    className="w-full h-7 pl-7 pr-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
                {model.rootFolders.map((root) => renderTreeNode(root, 0))}
              </div>
            </div>
          )}
          </div>
        )}

        {/* CENTER PANE: Full-Stage Interactive React Flow LikeC4 Diagram Canvas */}
        <div
          className={`flex-1 min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[#080A09] flex flex-col overflow-hidden ${
            isFullscreen ? 'h-full' : 'h-[540px] lg:h-[calc(100dvh-280px)] lg:min-h-[600px]'
          }`}
        >
          <div className="px-3.5 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                {diagramSpec.viewTitle}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">
                {diagramSpec.viewSubtitle}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden xl:inline text-[10.5px] text-[var(--text-muted)]">
                Bấm khối để soi · Bấm đúp / ↗ mở View con
              </span>
              <span className="font-mono-tech text-[10px] text-[var(--text-muted)] tabular-nums">
                {diagramSpec.nodes.length} khối · {diagramSpec.edges.length} cạnh
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <LikeC4Canvas
              spec={diagramSpec}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              onDrillDown={handleDrillDown}
              activeStep={c4Level === 'L5_DYNAMIC' ? activeStep : null}
              showAllEdgeLabels={showAllEdgeLabels}
              showMiniMap={showMiniMap}
              layoutVersion={`${isFullscreen ? 'fs' : 'norm'}-${leftPaneOpen ? 'l' : 'nl'}-${selectedNodeId ? 'r' : 'nr'}`}
            />
          </div>

          {/* Active L5 Step Log Strip inside Canvas Footer */}
          {c4Level === 'L5_DYNAMIC' && activeSpanDetail && (
            <div className="px-3 py-2 border-t border-[var(--border-hairline)] bg-[#0C100E] flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`font-mono-tech text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                    activeSpanDetail.status === 'FAIL'
                      ? 'bg-red-500/20 text-red-400'
                      : activeSpanDetail.status === 'WARN'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  BƯỚC #{activeSpanDetail.step} · {activeSpanDetail.status}
                </span>
                <span className="font-semibold text-[#F3EEDF] truncate">
                  {activeSpanDetail.service} → {activeSpanDetail.eventName}
                </span>
                <span className="font-mono-tech text-[10.5px] text-slate-400 hidden xl:inline truncate">
                  {activeSpanDetail.contractRule}
                </span>
              </div>
              <span className="font-mono-tech text-[10.5px] text-[var(--accent-kicker)] shrink-0">
                {activeSpanDetail.latencyMs}ms
              </span>
            </div>
          )}
        </div>

        {/* RIGHT PANE: Contextual Element, Relationships & L4/L5 Inspector (opens automatically when inspecting!) */}
        {(selectedDiagramNode || c4Level === 'L4_CODE' || c4Level === 'L5_DYNAMIC') && (
          <div
            className={`w-full lg:w-[296px] shrink-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-col overflow-hidden ${
              isFullscreen ? 'h-full' : 'h-[420px] lg:h-[calc(100dvh-280px)] lg:min-h-[600px]'
            }`}
          >
          <div className="px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-2">
            <span className="font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.07em] text-[var(--accent-kicker)]">
              {c4Level === 'L4_CODE' ? 'Chi tiết Tệp (L4)' : 'Soi Khối & Quan hệ'}
            </span>
            {selectedNodeId && (
              <button
                type="button"
                onClick={() => setSelectedNodeId(null)}
                className="text-[10.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Bỏ chọn
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 text-[11.5px]">
            {c4Level === 'L4_CODE' ? (
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fileQuery}
                    onChange={(e) => setFileQuery(e.target.value)}
                    placeholder="Lọc tên tệp, mã AST..."
                    className="w-full h-7 pl-7 pr-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] text-[var(--text-primary)]"
                  />
                </div>
                <div className="text-[10.5px] text-[var(--text-muted)] flex items-center justify-between">
                  <span>
                    {selectedDiagramNode?.data.fileCategoryKey
                      ? `Nhóm: ${selectedDiagramNode.data.fileCategoryKey}`
                      : 'Tất cả nhóm tệp'}
                  </span>
                  <span className="font-mono-tech">{filteredL4Files.length} tệp</span>
                </div>
                <div className="space-y-1.5">
                  {filteredL4Files.slice(0, 60).map((f) => (
                    <div
                      key={f.assetId}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono-tech text-[11px] font-semibold text-[var(--text-primary)] truncate inline-flex items-center gap-1">
                          <FileCode2 className="w-3 h-3 text-sky-400 shrink-0" />
                          {f.fileName}
                        </span>
                        <span
                          className={`font-mono-tech text-[9.5px] shrink-0 ${
                            f.placementStatus === 'MISPLACED_RECOMMEND_MOVE'
                              ? 'text-amber-400 font-bold'
                              : f.placementStatus === 'CORRECTLY_PLACED'
                                ? 'text-emerald-400'
                                : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {f.placementStatus === 'MISPLACED_RECOMMEND_MOVE'
                            ? 'Di dời'
                            : f.placementStatus === 'CORRECTLY_PLACED'
                              ? 'Chuẩn'
                              : 'Chưa chốt'}
                        </span>
                      </div>
                      <div className="font-mono-tech text-[9.5px] text-[var(--text-muted)] truncate">
                        {f.relPath}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : selectedDiagramNode ? (
              <div className="space-y-3">
                <div className="pb-2.5 border-b border-[var(--border-hairline)]">
                  <div
                    className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.06em]"
                    style={{ color: selectedDiagramNode.data.accentColor }}
                  >
                    {selectedDiagramNode.data.techTag}
                  </div>
                  <div className="text-[14px] font-bold font-mono-tech text-[var(--text-primary)] mt-0.5 break-all">
                    {selectedDiagramNode.data.label}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                    {selectedDiagramNode.data.subtitle}
                  </p>
                </div>

                {/* Primary Drill-in CTA */}
                <div className="flex flex-col gap-1.5">
                  {selectedDiagramNode.data.canDrillDown &&
                    selectedDiagramNode.data.drillTargetLevel && (
                      <button
                        type="button"
                        onClick={() =>
                          handleDrillDown(
                            selectedDiagramNode.data.drillTargetLevel!,
                            selectedDiagramNode.data.drillTargetPath ?? null
                          )
                        }
                        className="w-full h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Mở sâu View con (Drill-in)</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                  {selectedFolderRecord && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDrillDown('L4_CODE', selectedFolderRecord.path)}
                        className="h-7 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <FileCode2 className="w-3 h-3 text-sky-400" />
                        <span>L4 ({selectedFolderRecord.totalFileCount} tệp)</span>
                      </button>
                      {jumpRepoGraph && (
                        <button
                          type="button"
                          onClick={() =>
                            jumpRepoGraph(selectedFolderRecord.path.split('/')[0])
                          }
                          className="h-7 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <GitBranch className="w-3 h-3 text-[var(--accent-kicker)]" />
                          <span>Repo Graph</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Live Metrics */}
                {selectedFolderRecord && (
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5">
                      <div className="font-mono-tech text-[13px] font-bold text-[var(--text-primary)]">
                        {selectedFolderRecord.totalSubfolderCount}
                      </div>
                      <div className="text-[9.5px] text-[var(--text-muted)]">Thư mục con</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5">
                      <div className="font-mono-tech text-[13px] font-bold text-sky-400">
                        {selectedFolderRecord.totalFileCount}
                      </div>
                      <div className="text-[9.5px] text-[var(--text-muted)]">Tệp</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5">
                      <div
                        className={`font-mono-tech text-[13px] font-bold ${
                          selectedFolderRecord.misplacedCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {selectedFolderRecord.misplacedCount}
                      </div>
                      <div className="text-[9.5px] text-[var(--text-muted)]">Lệch vị trí</div>
                    </div>
                  </div>
                )}

                {/* Incoming & Outgoing Relationships */}
                <div className="space-y-2">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--text-muted)]">
                    Quan hệ trên sơ đồ ({selectedRelationships.incoming.length} vào ·{' '}
                    {selectedRelationships.outgoing.length} ra)
                  </div>
                  {selectedRelationships.incoming.length === 0 &&
                  selectedRelationships.outgoing.length === 0 ? (
                    <div className="text-[11px] text-[var(--text-muted)] italic">
                      Chưa có cạnh liên kết trực tiếp ở cấp độ này.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {selectedRelationships.outgoing.map((e) => (
                        <div
                          key={e.id}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-1 font-mono-tech text-[10.5px] text-emerald-400 font-semibold">
                            <ArrowRight className="w-3 h-3 shrink-0" />
                            <span className="truncate">{e.target.replace(/^(dir|down|up|scope|sub):/, '')}</span>
                          </div>
                          <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5">
                            {e.data.relation}
                          </div>
                        </div>
                      ))}
                      {selectedRelationships.incoming.map((e) => (
                        <div
                          key={e.id}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-1 font-mono-tech text-[10.5px] text-sky-400 font-semibold">
                            <ArrowLeft className="w-3 h-3 shrink-0" />
                            <span className="truncate">{e.source.replace(/^(dir|down|up|scope|sub):/, '')}</span>
                          </div>
                          <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5">
                            {e.data.relation}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Direct Subfolders List */}
                {selectedFolderRecord && selectedFolderRecord.subfolders.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--text-muted)]">
                      Nhánh con trực tiếp ({selectedFolderRecord.subfolders.length})
                    </div>
                    <div className="space-y-1">
                      {selectedFolderRecord.subfolders.slice(0, 8).map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() =>
                            handleDrillDown(
                              sub.subfolders.length > 0 ? 'L3_COMPONENTS' : 'L4_CODE',
                              sub.path
                            )
                          }
                          className="w-full text-left rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] px-2.5 py-1.5 flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="font-mono-tech text-[11px] text-[var(--text-primary)] truncate">
                            {sub.name}/
                          </span>
                          <span className="font-mono-tech text-[10px] text-[var(--text-muted)] shrink-0">
                            {sub.totalFileCount} tệp ↗
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : c4Level === 'L5_DYNAMIC' && activeFlow ? (
              <div className="space-y-2.5">
                <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--accent-kicker)]">
                  Chi tiết {activeFlow.spans.length} bước Log ({activeFlow.id})
                </div>
                {activeFlow.spans.map((sp) => (
                  <button
                    key={sp.step}
                    type="button"
                    onClick={() => {
                      setIsPlayingFlow(false);
                      setActiveStep(sp.step);
                    }}
                    className={`w-full text-left rounded-lg border p-2.5 space-y-1 cursor-pointer transition-colors ${
                      activeStep === sp.step
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-mono-tech text-[10.5px] font-bold text-[var(--text-primary)]">
                        #{sp.step} · {sp.eventName}
                      </span>
                      <span
                        className={`font-mono-tech text-[9.5px] font-bold ${
                          sp.status === 'FAIL'
                            ? 'text-red-400'
                            : sp.status === 'WARN'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        {sp.status} · {sp.latencyMs}ms
                      </span>
                    </div>
                    <div className="text-[10.5px] text-[var(--text-secondary)]">{sp.service}</div>
                    <div className="font-mono-tech text-[9.5px] text-[var(--text-muted)] bg-[#080A09] rounded px-2 py-1 overflow-x-auto">
                      {sp.sampleLog}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-3 text-[11.5px] text-[var(--text-secondary)]">
                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
                    <span>Hướng dẫn tương tác LikeC4</span>
                  </div>
                  <ul className="space-y-1 text-[11px] list-disc pl-4">
                    <li>
                      <strong>Bấm 1 lần</strong> vào bất kỳ khối nào để làm nổi bật đúng các tuyến
                      quan hệ gọi vào / gọi ra của khối đó.
                    </li>
                    <li>
                      <strong>Bấm đúp</strong> hoặc bấm nút <strong>↗</strong> góc phải khối để
                      mở sâu thẳng vào View sơ đồ C4 cấp con (L1 → L2 → L3 → L4).
                    </li>
                    <li>
                      <strong>Kéo / Cuộn chuột</strong> để di chuyển, thu phóng sơ đồ tự do; dùng
                      thanh <strong>L5 · Dynamic Flows</strong> để phát luồng chạy từng bước.
                    </li>
                  </ul>
                </div>

                {model.stats.misplacedCount > 0 && (
                  <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-300 text-[11.5px]">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Cảnh báo ranh giới trên sơ đồ</span>
                    </div>
                    <p className="text-[11px] text-amber-100/85">
                      Phát hiện <strong>{model.stats.misplacedCount} tệp đặt lệch phân khu</strong>{' '}
                      được vẽ bằng mũi tên nét đứt màu đỏ. Chọn bộ lọc{' '}
                      <strong>Nợ di dời</strong> để cô lập toàn bộ tuyến cần dọn dẹp.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
          </div>
        )}
      </div>

      {/* LikeC4 (.c4) DSL Export Modal */}
      {dslModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
              <div>
                <div className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--accent-kicker)]">
                  LIKEC4 ARCHITECTURE-AS-CODE SPECIFICATION
                </div>
                <div className="text-[14px] font-semibold text-[var(--text-primary)]">
                  ronsho_living_architecture.c4
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void copyDsl()}
                  className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {dslCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{dslCopied ? 'Đã chép' : 'Sao chép .c4'}</span>
                </button>
                <button
                  type="button"
                  onClick={downloadDsl}
                  className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải tệp .c4</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDslModalOpen(false)}
                  aria-label="Đóng"
                  className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-auto p-4 bg-[#080A09] font-mono-tech text-[11px] leading-relaxed text-emerald-200/90">
              {likeC4DslText}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
