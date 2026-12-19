import React, { useEffect, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  AlertTriangle,
  ArrowUpRight,
  Box,
  Cpu,
  Database,
  FileCode2,
  FolderOpen,
  GitBranch,
  Info,
  Maximize2,
  Minimize2,
  Package,
  Search,
  Server,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  buildLiveRepoFileGraph,
  type AstSubLayerFilter,
  type ExtendedCatalogInput,
  type LiveFileGraphMode,
  type LiveGraphEntityKind,
  type LiveRepoGraphNodeData,
} from './liveRepoFileGraphModel';
import type { AutomationControlSnapshot } from './archifyLiveEngine';

type GraphFlowNode = Node<LiveRepoGraphNodeData>;

interface SelectionCtx {
  selectedId: string | null;
  connectedIds: Set<string>;
}

const GraphSelectionContext = React.createContext<SelectionCtx>({
  selectedId: null,
  connectedIds: new Set(),
});

const KIND_ICON: Record<LiveGraphEntityKind, React.FC<{ className?: string; style?: React.CSSProperties }>> = {
  BLOCK: Box,
  FLOW: GitBranch,
  SKILL: Sparkles,
  TOOL: Wrench,
  FOLDER: FolderOpen,
  PRODUCT: Package,
  CARD: FileCode2,
  HASH_DUP: AlertTriangle,
  MIGRATION_FILE: AlertTriangle,
  ROUTE: GitBranch,
  API_ENDPOINT: Server,
  DB_CLUSTER: Database,
};

const LiveRepoNodeCard: React.FC<NodeProps<GraphFlowNode>> = ({ id, data, selected }) => {
  const ctx = React.useContext(GraphSelectionContext);
  const isSelected = selected || ctx.selectedId === id;
  const dimmed = ctx.selectedId !== null && !isSelected && !ctx.connectedIds.has(id);
  const Icon = KIND_ICON[data.entityKind] ?? FileCode2;

  return (
    <div
      style={{
        opacity: dimmed ? 0.2 : 1,
        borderColor: isSelected ? '#FF790F' : `${data.accentColor}70`,
        boxShadow: isSelected
          ? '0 0 0 2px rgba(255,121,15,0.35), 0 8px 24px rgba(0,0,0,0.5)'
          : '0 4px 14px rgba(0,0,0,0.4)',
      }}
      className="w-full h-full rounded-xl border bg-[#0E1311] hover:bg-[#141B18] px-3 py-2 flex flex-col justify-between transition-all relative overflow-hidden"
    >
      <span
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: data.accentColor }}
      />
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-sky-400 !border-none" />
      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-emerald-400 !border-none" />

      <div className="flex items-center justify-between gap-1.5 pl-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: data.accentColor }} />
          <span className="font-mono-tech text-[11.5px] font-bold text-[#F3EEDF] truncate">
            {data.label}
          </span>
        </div>
        {data.metricsLabel && (
          <span className="font-mono-tech text-[9.5px] px-1.5 py-0.5 rounded bg-white/8 text-slate-300 shrink-0">
            {data.metricsLabel}
          </span>
        )}
      </div>

      <div className="pl-1 font-mono-tech text-[10px] text-slate-400 truncate">
        {data.subtitle}
      </div>

      <div className="pl-1 flex items-center justify-between gap-2 pt-1 border-t border-white/5">
        <span
          className="font-mono-tech text-[9.5px] font-semibold uppercase tracking-[0.04em] truncate"
          style={{ color: data.accentColor }}
        >
          {data.techTag}
        </span>
      </div>
    </div>
  );
};

const NODE_TYPES = { liveNode: LiveRepoNodeCard };

const EDGE_COLOR = {
  EXEC_CHAIN: '#34D399',
  FILE_BIND: '#00E5FF',
  SHA_DUPLICATE: '#F87171',
  MIGRATION_DEBT: '#F59E0B',
  API_ROUTE: '#38BDF8',
  DB_TABLE: '#A78BFA',
} as const;

interface InnerGraphProps {
  spec: ReturnType<typeof buildLiveRepoFileGraph>;
  selectedId: string | null;
  onSelectId: (id: string | null) => void;
  isFullscreen: boolean;
  fitTrigger: string;
}

const LiveFileGraphInner: React.FC<InnerGraphProps> = ({
  spec,
  selectedId,
  onSelectId,
  isFullscreen,
  fitTrigger,
}) => {
  const { fitView } = useReactFlow();

  const connectedIds = useMemo(() => {
    const set = new Set<string>();
    if (!selectedId) return set;
    set.add(selectedId);
    const queue = [selectedId];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const e of spec.edges) {
        if (e.source === cur && !set.has(e.target)) {
          set.add(e.target);
          queue.push(e.target);
        }
        if (e.target === cur && !set.has(e.source)) {
          set.add(e.source);
          queue.push(e.source);
        }
      }
    }
    return set;
  }, [selectedId, spec.edges]);

  const rfNodes = useMemo<GraphFlowNode[]>(
    () =>
      spec.nodes.map((n) => ({
        id: n.id,
        type: 'liveNode',
        position: n.position,
        style: n.style,
        data: n.data,
      })),
    [spec.nodes]
  );

  const rfEdges = useMemo<Edge[]>(
    () =>
      spec.edges.map((e) => {
        const col = EDGE_COLOR[e.kind];
        const inChain = !selectedId || (connectedIds.has(e.source) && connectedIds.has(e.target));
        const showLabel = Boolean(selectedId && inChain) || e.kind === 'MIGRATION_DEBT';
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          type: 'smoothstep',
          animated: Boolean(e.animated) && inChain,
          label: showLabel ? e.label : undefined,
          markerEnd: { type: MarkerType.ArrowClosed, color: col, width: 15, height: 15 },
          style: {
            stroke: col,
            strokeWidth: selectedId && inChain ? 2.4 : 1.6,
            strokeDasharray:
              e.kind === 'MIGRATION_DEBT' || e.kind === 'SHA_DUPLICATE' ? '6 4' : undefined,
            opacity: inChain ? 0.9 : 0.12,
          },
          labelStyle: {
            fill: '#F3EEDF',
            fontSize: 10,
            fontWeight: 600,
            fontFamily: 'var(--font-mono)',
          },
          labelBgStyle: {
            fill: '#0E1311',
            fillOpacity: 0.92,
            stroke: `${col}66`,
            strokeWidth: 1,
          },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 6,
        };
      }),
    [spec.edges, selectedId, connectedIds]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<GraphFlowNode>(rfNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(rfEdges);

  useEffect(() => setNodes(rfNodes), [rfNodes, setNodes]);
  useEffect(() => setEdges(rfEdges), [rfEdges, setEdges]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void fitView({ padding: 0.1, duration: 240 });
    }, 50);
    return () => window.clearTimeout(t);
  }, [spec.mode, spec.nodes.length, isFullscreen, fitTrigger, fitView]);

  const ctx = useMemo(() => ({ selectedId, connectedIds }), [selectedId, connectedIds]);

  return (
    <GraphSelectionContext.Provider value={ctx}>
      <div className="w-full h-full bg-[#080A09]" data-testid="live-repo-file-graph-canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={NODE_TYPES}
          onNodeClick={(_e, n) => onSelectId(n.id)}
          onPaneClick={() => onSelectId(null)}
          minZoom={0.2}
          maxZoom={1.9}
          fitView
          fitViewOptions={{ padding: 0.1 }}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="#1E2925" />
          <Controls
            showInteractive={false}
            className="!bg-[#111715] !border !border-[#26322E] !rounded-lg overflow-hidden [&>button]:!bg-[#111715] [&>button]:!border-[#26322E] [&>button]:!text-[#F3EEDF] [&>button:hover]:!bg-[#1C2723]"
          />
        </ReactFlow>
      </div>
    </GraphSelectionContext.Provider>
  );
};

interface Props {
  catalog: ExtendedCatalogInput;
  automation: AutomationControlSnapshot | null;
  onJumpC4Folder: (folderName: string) => void;
}

const CONCLUSION_TONE = {
  ok: 'border-emerald-500/35 bg-emerald-500/8 text-emerald-300',
  warn: 'border-amber-500/35 bg-amber-500/8 text-amber-300',
  danger: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  info: 'border-sky-500/35 bg-sky-500/8 text-sky-300',
} as const;

export const LivingArchLiveFileGraph: React.FC<Props> = ({
  catalog,
  automation,
  onJumpC4Folder,
}) => {
  const [mode, setMode] = useState<LiveFileGraphMode>('FLOW_CHAIN');
  const [blockFilter, setBlockFilter] = useState<string>('ALL');
  const [astLayerFilter, setAstLayerFilter] = useState<AstSubLayerFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const liveSpec = useMemo(
    () =>
      buildLiveRepoFileGraph(catalog, {
        mode,
        blockFilter,
        searchQuery,
        automation,
        astLayerFilter,
      }),
    [catalog, mode, blockFilter, searchQuery, automation, astLayerFilter]
  );

  const selectedNode = useMemo(
    () => liveSpec.nodes.find((n) => n.id === selectedId) ?? null,
    [liveSpec.nodes, selectedId]
  );

  return (
    <div
      data-testid="living-arch-live-file-graph"
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#080A09] p-3 flex flex-col gap-2.5 overflow-hidden'
          : 'space-y-3'
      }
    >
      {/* Clean Navigation Tabs (NO audit conclusions mixed into tab labels) + Live Data Provenance */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 space-y-2.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Góc nhìn Đồ thị Liên kết Kho"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
          >
            {([
              ['FLOW_CHAIN', 'Chuỗi Thực thi (Block → Flow → Tool)'],
              ['TOOL_FILE_MAP', 'Bản đồ Tệp & Sản phẩm (.py · Cards)'],
              ['ANOMALY_LINKS', 'Rà soát Sai lệch & Trùng lặp Tệp'],
              ['AST_API_DB', 'Phụ thuộc Mã nguồn · API · DB (AST)'],
            ] as Array<[LiveFileGraphMode, string]>).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                onClick={() => {
                  setMode(id);
                  setSelectedId(null);
                }}
                className={`h-7 px-2.5 rounded-md text-[11.5px] font-semibold cursor-pointer transition-colors ${
                  mode === id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 font-mono-tech text-[10.5px] font-semibold text-emerald-400">
              <Database className="w-3 h-3" />
              <span>
                {mode === 'AST_API_DB'
                  ? 'DỮ LIỆU THỰC · AST Core + automation_control + AIOS.db'
                  : 'DỮ LIỆU KHO THỰC · unified_asset_catalog.json'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="h-7 px-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[11.5px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
                  <span>Thu nhỏ (Esc)</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
                  <span>Toàn màn hình</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Dedicated Operational Purpose & Audit Conclusions (Explicitly Separated from Tab Titles!) */}
        {!isFullscreen && (
          <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-start gap-2 text-[11.5px] text-[var(--text-secondary)]">
              <Info className="w-3.5 h-3.5 text-[var(--accent-kicker)] shrink-0 mt-0.5" />
              <span>{liveSpec.purposeVi}</span>
            </div>

            {liveSpec.conclusions.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {liveSpec.conclusions.map((c) => (
                  <div
                    key={c.label}
                    className={`rounded-lg border px-3 py-2 ${CONCLUSION_TONE[c.tone]}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold opacity-90">{c.label}</span>
                      <span className="font-mono-tech text-[11.5px] font-bold">{c.value}</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                      {c.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm Block, Flow, Tool .py, Tuyến API, Bảng DB..."
                className="h-7 w-[250px] pl-7 pr-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            {mode === 'FLOW_CHAIN' && liveSpec.availableBlocks.length > 0 && (
              <div className="inline-flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setBlockFilter('ALL');
                    setSelectedId(null);
                  }}
                  className={`h-7 px-2 rounded-md border font-mono-tech text-[10.5px] font-semibold cursor-pointer ${
                    blockFilter === 'ALL'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/18 text-[var(--accent-kicker)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  Tất cả Khối
                </button>
                {liveSpec.availableBlocks.map((bid) => (
                  <button
                    key={bid}
                    type="button"
                    onClick={() => {
                      setBlockFilter(bid);
                      setSelectedId(null);
                    }}
                    className={`h-7 px-2 rounded-md border font-mono-tech text-[10.5px] font-semibold cursor-pointer ${
                      blockFilter === bid
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/18 text-[var(--accent-kicker)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {bid}
                  </button>
                ))}
              </div>
            )}

            {mode === 'AST_API_DB' && (
              <div className="inline-flex flex-wrap items-center gap-1">
                {([
                  ['ALL', 'Toàn tuyến (AST → Route → DB)'],
                  ['AST', 'Chỉ AST Lõi (B01–B10)'],
                  ['API', 'Tuyến API & Automation'],
                  ['DB', 'Bảng SQLite AIOS.db'],
                ] as Array<[AstSubLayerFilter, string]>).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setAstLayerFilter(id);
                      setSelectedId(null);
                    }}
                    className={`h-7 px-2.5 rounded-md border text-[11px] font-semibold cursor-pointer ${
                      astLayerFilter === id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/18 text-[var(--accent-kicker)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono-tech text-[10.5px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-emerald-400" /> AST / Chuỗi thực thi
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-sky-400" /> Tuyến API / Tool .py
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-violet-400" /> Bảng SQLite
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 border-t border-dashed border-amber-400" /> Di dời phân khu
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 border-t border-dashed border-red-400" /> Trùng SHA-256
            </span>
          </div>
        </div>
      </div>

      {/* Interactive React Flow Graph Stage for ALL 4 MODES (No static HTML/SVG pictures!) */}
      <div
        className={`flex flex-col lg:flex-row gap-3 ${
          isFullscreen ? 'flex-1 min-h-0' : ''
        }`}
      >
        <div
          className={`flex-1 min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[#080A09] flex flex-col overflow-hidden ${
            isFullscreen ? 'h-full' : 'h-[calc(100dvh-310px)] min-h-[560px]'
          }`}
        >
          <div className="px-3.5 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                {liveSpec.title}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">
                {liveSpec.subtitle}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden xl:inline text-[10.5px] text-[var(--text-muted)]">
                Kéo/Zoom tự do · Bấm nút để soi toàn bộ dây chuyền liên kết
              </span>
              <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)] tabular-nums">
                {liveSpec.nodes.length} nút · {liveSpec.edges.length} liên kết
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <ReactFlowProvider key={`${mode}:${blockFilter}:${astLayerFilter}`}>
              <LiveFileGraphInner
                spec={liveSpec}
                selectedId={selectedId}
                onSelectId={setSelectedId}
                isFullscreen={isFullscreen}
                fitTrigger={`${mode}:${blockFilter}:${astLayerFilter}`}
              />
            </ReactFlowProvider>
          </div>
        </div>

        {/* Right Contextual Entity Inspector */}
        {selectedNode && (
          <div
            className={`w-full lg:w-[310px] shrink-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-col overflow-hidden ${
              isFullscreen ? 'h-full' : 'h-[420px] lg:h-[calc(100dvh-310px)] lg:min-h-[560px]'
            }`}
          >
            <div className="px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-2">
              <span className="font-mono-tech text-[10.5px] font-bold uppercase tracking-[0.07em] text-[var(--accent-kicker)] inline-flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                <span>Hồ sơ Thực thể Kho Thực</span>
              </span>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-[10.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Đóng
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-[11.5px]">
              <div className="pb-2.5 border-b border-[var(--border-hairline)]">
                <div
                  className="font-mono-tech text-[10px] font-bold uppercase"
                  style={{ color: selectedNode.data.accentColor }}
                >
                  {selectedNode.data.techTag}
                </div>
                <div className="font-mono-tech text-[13.5px] font-bold text-[var(--text-primary)] mt-0.5 break-all">
                  {selectedNode.data.label}
                </div>
                <div className="font-mono-tech text-[10.5px] text-[var(--text-secondary)] mt-1 break-all">
                  {selectedNode.data.subtitle}
                </div>
              </div>

              <div className="space-y-1.5">
                {selectedNode.data.details.map((row) => (
                  <div
                    key={row.k}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                  >
                    <div className="text-[10px] text-[var(--text-muted)]">{row.k}</div>
                    <div className="font-mono-tech text-[11px] text-[var(--text-primary)] break-all mt-0.5">
                      {row.v}
                    </div>
                  </div>
                ))}
              </div>

              {selectedNode.data.topFolder && (
                <button
                  type="button"
                  onClick={() => {
                    setIsFullscreen(false);
                    onJumpC4Folder(selectedNode.data.topFolder!);
                  }}
                  className="w-full min-h-9 py-1.5 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    Mở {selectedNode.data.topFolder}/ trong C4
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
