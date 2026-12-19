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
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  FolderOpen,
  GitBranch,
  Maximize2,
  Minimize2,
  Package,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type {
  C4ContainerLink,
  LivingArchCatalogInput,
  LivingArchRepoModel,
  RepoConvergenceHub,
} from './livingArchRepoModel';
import type { LiveArchifyAuditReport } from './archifyLiveEngine';
import {
  buildAiContextPack,
  type AiContextPackFormat,
} from './repoGraphContextEngine';

interface LivingArchRepoGraphPanelProps {
  catalog: LivingArchCatalogInput;
  model: LivingArchRepoModel;
  audit: LiveArchifyAuditReport;
  focusedFolder?: string | null;
  onJumpFolder: (folderName: string) => void;
}

const LINK_COLOR: Record<C4ContainerLink['kind'], { stroke: string; label: string }> = {
  DEPENDENCY: { stroke: '#38bdf8', label: 'Phụ thuộc mã' },
  DATA_FLOW: { stroke: '#34d399', label: 'Luồng dữ liệu' },
  GOVERNANCE: { stroke: '#a78bfa', label: 'Quản trị & Kiểm định' },
  MIGRATION_DEBT: { stroke: '#f59e0b', label: 'Nợ di dời vị trí' },
};

const HUB_ACCENT: Record<RepoConvergenceHub['hubType'], { color: string; text: string }> = {
  CORE_HUB: { color: '#34D399', text: 'text-emerald-400' },
  ORCHESTRATOR: { color: '#38BDF8', text: 'text-sky-400' },
  GOVERNANCE_ANCHOR: { color: '#A78BFA', text: 'text-violet-400' },
  DEBT_HOTSPOT: { color: '#F59E0B', text: 'text-amber-400' },
  LEAF_ZONE: { color: '#94A3B8', text: 'text-[var(--text-secondary)]' },
};

interface HubNodeData extends Record<string, unknown> {
  hub: RepoConvergenceHub;
  isSelected: boolean;
  dimmed: boolean;
}

type HubFlowNode = Node<HubNodeData>;

const HubNodeCard: React.FC<NodeProps<HubFlowNode>> = ({ data }) => {
  const { hub, isSelected, dimmed } = data;
  const accent = HUB_ACCENT[hub.hubType];

  return (
    <div
      style={{
        opacity: dimmed ? 0.2 : 1,
        borderColor: isSelected ? '#FF790F' : `${accent.color}75`,
        boxShadow: isSelected
          ? '0 0 0 2px rgba(255,121,15,0.35), 0 8px 24px rgba(0,0,0,0.5)'
          : '0 4px 14px rgba(0,0,0,0.4)',
      }}
      className="w-full h-full rounded-xl border bg-[#0E1311] hover:bg-[#141B18] px-3 py-2 flex flex-col justify-between relative overflow-hidden transition-all"
    >
      <span
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: accent.color }}
      />
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-sky-400 !border-none" />
      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-emerald-400 !border-none" />

      <div className="pl-1 flex items-center justify-between gap-2">
        <span className="font-mono-tech text-[11.5px] font-bold text-[#F3EEDF] truncate">
          {hub.folderName}/
        </span>
        <span
          className="font-mono-tech text-[11px] font-bold px-1.5 py-0.5 rounded bg-white/8 shrink-0"
          style={{ color: accent.color }}
        >
          {hub.convergenceScore}
        </span>
      </div>

      <div className="pl-1 text-[10px] text-slate-400 truncate">{hub.hubTypeLabel}</div>

      <div className="pl-1 pt-1 border-t border-white/5 flex items-center justify-between font-mono-tech text-[9.5px] text-slate-300">
        <span>In {hub.fanIn} · Out {hub.fanOut}</span>
        <span>{hub.fileCount} tệp</span>
      </div>
    </div>
  );
};

const HUB_NODE_TYPES = { hubNode: HubNodeCard };

interface HubCanvasProps {
  hubs: RepoConvergenceHub[];
  links: C4ContainerLink[];
  selectedFolder: string;
  onSelectFolder: (name: string) => void;
  isFullscreen: boolean;
}

const ConvergenceFlowCanvas: React.FC<HubCanvasProps> = ({
  hubs,
  links,
  selectedFolder,
  onSelectFolder,
  isFullscreen,
}) => {
  const { fitView } = useReactFlow();

  const connectedSet = useMemo(() => {
    const s = new Set<string>();
    if (!selectedFolder) return s;
    s.add(selectedFolder);
    for (const l of links) {
      if (l.source === selectedFolder) s.add(l.target);
      if (l.target === selectedFolder) s.add(l.source);
    }
    return s;
  }, [selectedFolder, links]);

  // 3-tier left-to-right architectural convergence layout:
  // Col 1 (x=24): Orchestrators / Entry / Debt Hotspots
  // Col 2 (x=380): High-Convergence Core Hubs (Fan-In >= 3 or top 4 score)
  // Col 3 (x=740): Governance Anchors & Storage/Leaf Zones
  const rfNodes = useMemo<HubFlowNode[]>(() => {
    const col1: RepoConvergenceHub[] = [];
    const col2: RepoConvergenceHub[] = [];
    const col3: RepoConvergenceHub[] = [];

    hubs.forEach((h, idx) => {
      if (idx < 4 || h.hubType === 'CORE_HUB') {
        col2.push(h);
      } else if (h.hubType === 'ORCHESTRATOR' || h.hubType === 'DEBT_HOTSPOT') {
        col1.push(h);
      } else {
        col3.push(h);
      }
    });

    const out: HubFlowNode[] = [];
    const placeCol = (list: RepoConvergenceHub[], x: number) => {
      list.forEach((hub, idx) => {
        const isSel = hub.folderName === selectedFolder;
        const dimmed = Boolean(selectedFolder) && !isSel && !connectedSet.has(hub.folderName);
        out.push({
          id: hub.folderName,
          type: 'hubNode',
          position: { x, y: 24 + idx * 102 },
          style: { width: 245, height: 84 },
          data: { hub, isSelected: isSel, dimmed },
          selected: isSel,
        });
      });
    };

    placeCol(col1, 24);
    placeCol(col2, 480);
    placeCol(col3, 920);
    return out;
  }, [hubs, selectedFolder, connectedSet]);

  const rfEdges = useMemo<Edge[]>(() => {
    const hubNames = new Set(hubs.map((h) => h.folderName));
    return links
      .filter((l) => hubNames.has(l.source) && hubNames.has(l.target))
      .map((l) => {
        const st = LINK_COLOR[l.kind];
        const isRel =
          !selectedFolder || l.source === selectedFolder || l.target === selectedFolder;
        const shortLabel =
          l.kind === 'MIGRATION_DEBT'
            ? `${l.weight} tệp di dời`
            : l.relation.length > 26
              ? `${l.relation.slice(0, 25)}…`
              : l.relation;
        return {
          id: l.id,
          source: l.source,
          target: l.target,
          type: 'smoothstep',
          animated: (l.kind === 'DATA_FLOW' || l.kind === 'MIGRATION_DEBT') && isRel,
          label: isRel && selectedFolder ? shortLabel : undefined,
          markerEnd: { type: MarkerType.ArrowClosed, color: st.stroke, width: 15, height: 15 },
          style: {
            stroke: st.stroke,
            strokeWidth: isRel && selectedFolder ? 2.4 : 1.5,
            strokeDasharray: l.kind === 'MIGRATION_DEBT' ? '6 4' : undefined,
            opacity: isRel ? 0.9 : 0.14,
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
            stroke: `${st.stroke}66`,
            strokeWidth: 1,
          },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 6,
        };
      });
  }, [hubs, links, selectedFolder]);

  const [nodes, setNodes, onNodesChange] = useNodesState<HubFlowNode>(rfNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(rfEdges);

  useEffect(() => setNodes(rfNodes), [rfNodes, setNodes]);
  useEffect(() => setEdges(rfEdges), [rfEdges, setEdges]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void fitView({ padding: 0.12, duration: 220 });
    }, 50);
    return () => window.clearTimeout(t);
  }, [hubs.length, isFullscreen, fitView]);

  return (
    <div className="w-full h-full bg-[#080A09]" data-testid="repo-graph-convergence-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={HUB_NODE_TYPES}
        onNodeClick={(_e, n) => onSelectFolder(n.id)}
        minZoom={0.25}
        maxZoom={1.8}
        fitView
        fitViewOptions={{ padding: 0.12 }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="#1E2925" />
        <Controls
          showInteractive={false}
          className="!bg-[#111715] !border !border-[#26322E] !rounded-lg overflow-hidden [&>button]:!bg-[#111715] [&>button]:!border-[#26322E] [&>button]:!text-[#F3EEDF] [&>button:hover]:!bg-[#1C2723]"
        />
      </ReactFlow>
    </div>
  );
};

export const LivingArchRepoGraphPanel: React.FC<LivingArchRepoGraphPanelProps> = ({
  catalog,
  model,
  audit,
  focusedFolder,
  onJumpFolder,
}) => {
  const [selectedHubName, setSelectedHubName] = useState<string>(
    focusedFolder || model.convergenceHubs[0]?.folderName || ''
  );
  const [packFormat, setPackFormat] = useState<AiContextPackFormat>('CLAUDE_GOOSE_BASELINE');
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const graphHubs = useMemo(() => model.convergenceHubs.slice(0, 14), [model.convergenceHubs]);

  const selectedHub = useMemo(
    () =>
      model.convergenceHubs.find((h) => h.folderName === selectedHubName) ??
      model.convergenceHubs[0] ??
      null,
    [model.convergenceHubs, selectedHubName]
  );

  const contextPack = useMemo(
    () =>
      buildAiContextPack({
        format: packFormat,
        catalog,
        model,
        audit,
      }),
    [packFormat, catalog, model, audit]
  );

  const products = useMemo(
    () =>
      ((catalog.products ?? []) as Array<{
        slug?: string;
        path?: string;
        top_entries?: number;
        has_readme?: boolean;
        has_asset_card?: boolean;
        has_box_contract?: boolean;
      }>),
    [catalog.products]
  );

  const handleCopyAiContext = async () => {
    try {
      await navigator.clipboard.writeText(contextPack.content);
    } catch {
      /* ignore headless clipboard restriction */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadAiContext = () => {
    const blob = new Blob([contextPack.content], { type: contextPack.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = contextPack.filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4" data-testid="living-arch-repo-graph-panel">
      {/* SECTION 1: Interactive React Flow Convergence Hub Map (supports Fullscreen!) */}
      <div
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 bg-[#080A09] p-3 flex flex-col gap-2.5 overflow-hidden'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-3'
        }
      >
        <div
          className={`${
            isFullscreen ? 'flex-1 min-h-0 flex flex-col' : 'lg:col-span-8 flex flex-col'
          } rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden`}
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
                Repo Graph · Bản đồ Hội tụ Quan hệ Thực (Interactive Convergence Graph)
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Kéo/Zoom tự do · Bấm vào bất kỳ phân khu nào để tô sáng hướng phụ thuộc đổ vào (Fan-In) &amp; gọi ra (Fan-Out).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="hidden xl:flex items-center gap-2.5 text-[10.5px] font-mono-tech text-[var(--text-muted)]">
                {(Object.entries(LINK_COLOR) as Array<[C4ContainerLink['kind'], { stroke: string; label: string }]>).map(
                  ([k, v]) => (
                    <span key={k} className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 inline-block" style={{ backgroundColor: v.stroke }} />
                      <span>{v.label}</span>
                    </span>
                  )
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                className="h-7 px-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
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

          <div className={isFullscreen ? 'flex-1 min-h-0' : 'h-[430px]'}>
            <ReactFlowProvider>
              <ConvergenceFlowCanvas
                hubs={graphHubs}
                links={model.containerLinks}
                selectedFolder={selectedHub?.folderName ?? ''}
                onSelectFolder={setSelectedHubName}
                isFullscreen={isFullscreen}
              />
            </ReactFlowProvider>
          </div>
        </div>

        {/* Right (4 cols): Selected Hub Inspector */}
        {!isFullscreen && (
          <div className="lg:col-span-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 flex flex-col justify-between gap-3">
            {selectedHub && (
              <>
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
                    <div className="min-w-0">
                      <div className={`font-mono-tech text-[10.5px] font-bold ${HUB_ACCENT[selectedHub.hubType].text}`}>
                        {selectedHub.hubTypeLabel}
                      </div>
                      <h4 className="font-mono-tech text-[14.5px] font-bold text-[var(--text-primary)] truncate mt-0.5">
                        {selectedHub.folderName}/
                      </h4>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-tech text-[18px] font-bold text-[var(--accent-kicker)] tabular-nums leading-none">
                        {selectedHub.convergenceScore}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">Điểm hội tụ</div>
                    </div>
                  </div>

                  <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                    {selectedHub.roleVi}
                  </p>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
                      <div className="font-mono-tech text-[15px] font-bold text-[var(--text-primary)] tabular-nums">
                        {selectedHub.fanIn}
                      </div>
                      <div className="text-[10.5px] text-[var(--text-muted)]">Đổ vào (Fan-In)</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
                      <div className="font-mono-tech text-[15px] font-bold text-[var(--text-primary)] tabular-nums">
                        {selectedHub.fanOut}
                      </div>
                      <div className="text-[10.5px] text-[var(--text-muted)]">Gọi ra (Fan-Out)</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
                      <div className="font-mono-tech text-[15px] font-bold text-[var(--text-primary)] tabular-nums">
                        {selectedHub.fileCount}
                      </div>
                      <div className="text-[10.5px] text-[var(--text-muted)]">Tệp</div>
                    </div>
                  </div>

                  <div className="space-y-2 text-[11.5px]">
                    <div>
                      <div className="text-[10.5px] font-semibold text-[var(--text-muted)] mb-1">
                        Các phân khu phụ thuộc vào đây ({selectedHub.connectedSources.length}):
                      </div>
                      <div className="font-mono-tech text-[11px] text-[var(--text-primary)]">
                        {selectedHub.connectedSources.length > 0
                          ? selectedHub.connectedSources.join(' · ')
                          : 'Chưa có nhánh phụ thuộc đổ vào trực tiếp'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] font-semibold text-[var(--text-muted)] mb-1">
                        Phân khu này gọi tới ({selectedHub.connectedTargets.length}):
                      </div>
                      <div className="font-mono-tech text-[11px] text-[var(--text-primary)]">
                        {selectedHub.connectedTargets.length > 0
                          ? selectedHub.connectedTargets.join(' · ')
                          : 'Là điểm cuối lưu trữ / nút lá'}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onJumpFolder(selectedHub.folderName)}
                  className="w-full min-h-9 py-1.5 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Mở {selectedHub.folderName}/ trong C4</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* SECTION 2: Multi-AI & Architecture Software Context Pack Exporter (RON-SHO Baseline Connected) */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
          <div>
            <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--text-primary)]">
              <Sparkles className="w-4 h-4 text-[var(--accent-kicker)]" />
              <span>Xuất Ngữ cảnh Repo Graph &amp; Context Baseline cho AI và Phần mềm Kiến trúc</span>
            </div>
            <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
              Nối thẳng dữ liệu thực từ <code>unified_asset_catalog.json</code>, <code>automation_control_latest.json</code> và 13 chuẩn nền tảng <code>CB-01..CB-11</code> để xuất bản 1 chiều ra công cụ AI / MCP Bridge / Tài liệu.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 font-mono-tech text-[10.5px] font-semibold text-emerald-400">
            <Database className="w-3 h-3" />
            <span>~{contextPack.approxTokens.toLocaleString()} tokens · FNV {contextPack.fingerprint}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px]">
            {([
              ['CLAUDE_GOOSE_BASELINE', 'CLAUDE.md / .goosehints (8 Nhà AI)'],
              ['REPOMIX_XML', 'Repomix / RepoMap XML'],
              ['MCP_RESOURCE_JSON', 'MCP Bridge JSON (:8001)'],
              ['MERMAID_GRAPH', 'Mermaid (GitHub / Notion)'],
            ] as Array<[AiContextPackFormat, string]>).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPackFormat(id)}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                  packFormat === id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopyAiContext()}
              className="h-7 px-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[11.5px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Đã sao chép' : 'Sao chép gói ngữ cảnh'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadAiContext}
              className="h-7 px-2.5 rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải {contextPack.filename}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
          <span>{contextPack.descriptionVi}</span>
          <div className="flex flex-wrap items-center gap-1">
            {contextPack.targetTools.map((tool) => (
              <span
                key={tool}
                className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>

        <pre className="max-h-[260px] overflow-auto rounded-lg border border-[var(--border-hairline)] bg-[#080A09] p-3 font-mono-tech text-[10.5px] text-slate-300 leading-relaxed whitespace-pre-wrap">
          {contextPack.content}
        </pre>
      </div>

      {/* SECTION 3: Contract Baseline Compliance (CB-01..CB-11) + 9 Products Readiness Baseline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)]">
              <GitBranch className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
              <span>Đối soát 13 Đường chuẩn Hợp đồng (GEN2 Contract Baselines · CB-01 → POL-MCP)</span>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] overflow-auto max-h-[340px]">
            <table className="w-full text-left border-collapse text-[11.5px]">
              <thead className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] text-[10.5px] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 px-2.5 font-semibold whitespace-nowrap">Mã chuẩn</th>
                  <th className="py-2 px-2 font-semibold">Phạm vi &amp; Bằng chứng thực</th>
                  <th className="py-2 px-2.5 font-semibold text-right whitespace-nowrap">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {audit.baselineCompliance.map((row) => (
                  <tr key={row.code} className="hover:bg-[var(--bg-hover)]/40">
                    <td className="py-2 px-2.5 align-top whitespace-nowrap">
                      <div className="font-mono-tech font-bold text-[var(--accent-kicker)]">{row.code}</div>
                      <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">{row.scope}</div>
                    </td>
                    <td className="py-2 px-2 align-top">
                      <div className="text-[var(--text-primary)] font-medium leading-snug">{row.rule}</div>
                      <div className="font-mono-tech text-[10.5px] text-[var(--text-secondary)] mt-0.5">
                        {row.evidenceVi}
                      </div>
                    </td>
                    <td className="py-2 px-2.5 align-top text-right whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-mono-tech text-[10.5px] font-bold ${
                          row.status === 'PASS'
                            ? 'text-emerald-400'
                            : row.status === 'FAIL'
                              ? 'text-rose-400'
                              : 'text-amber-400'
                        }`}
                      >
                        {row.status === 'PASS' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : row.status === 'FAIL' ? (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        )}
                        <span>{row.status}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right (5 cols): 9 Products Readiness Baseline (directly from unified_asset_catalog.json) */}
        <div className="lg:col-span-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)]">
              <Package className="w-3.5 h-3.5 text-emerald-400" />
              <span>Đường chuẩn 9 Sản phẩm trong Kho ({products.length} Products · CB-08)</span>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] overflow-auto max-h-[340px]">
            <table className="w-full text-left border-collapse text-[11.5px]">
              <thead className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] text-[10.5px] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 px-2.5 font-semibold">Sản phẩm</th>
                  <th className="py-2 px-2 font-semibold text-center">Card</th>
                  <th className="py-2 px-2 font-semibold text-center">Contract</th>
                  <th className="py-2 px-2 font-semibold text-center">README</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {products.map((p, idx) => (
                  <tr key={p.slug ?? idx} className="hover:bg-[var(--bg-hover)]/40">
                    <td className="py-2 px-2.5">
                      <div className="font-mono-tech font-semibold text-[var(--text-primary)]">
                        {p.slug}
                      </div>
                      <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                        {p.path} · {p.top_entries ?? 0} mục
                      </div>
                    </td>
                    <td className="py-2 px-2 text-center font-mono-tech text-[10.5px] font-bold">
                      <span className={p.has_asset_card ? 'text-emerald-400' : 'text-rose-400'}>
                        {p.has_asset_card ? 'OK' : 'THIẾU'}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center font-mono-tech text-[10.5px] font-bold">
                      <span className={p.has_box_contract ? 'text-emerald-400' : 'text-rose-400'}>
                        {p.has_box_contract ? 'OK' : 'THIẾU'}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center font-mono-tech text-[10.5px] font-bold">
                      <span className={p.has_readme ? 'text-emerald-400' : 'text-amber-400'}>
                        {p.has_readme ? 'OK' : 'THIẾU'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
