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
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  Download,
  Eye,
  FileCode2,
  GitFork,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Route,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Workflow,
  X,
} from 'lucide-react';
import {
  buildArchifyStudioSpec,
  compileArchifyStandaloneHtml,
  computeUpstreamDownstream,
  probeShortestRoute,
  type ArchifyDiagramType,
  type ArchifyIrNode,
  type ArchifyScenarioState,
  type ArchifyStudioSpec,
  type ArchifyZoneFrame,
} from './archifyStudioEngine';
import type { AutomationControlSnapshot, LiveArchifyAuditReport } from './archifyLiveEngine';
import type { LivingArchCatalogInput, LivingArchRepoModel } from './livingArchRepoModel';

interface ArchifyStudioCanvasProps {
  catalog: LivingArchCatalogInput;
  repoModel: LivingArchRepoModel;
  audit: LiveArchifyAuditReport;
  automation: AutomationControlSnapshot | null;
  onJumpFolder: (folderName: string) => void;
}

type LensMode = 'ALL' | 'ISSUES' | 'SECURITY_VAULT';

interface ZoneNodeData extends Record<string, unknown> {
  frame: ArchifyZoneFrame;
}

interface ComponentNodeData extends Record<string, unknown> {
  irNode: ArchifyIrNode;
  highlightState: 'NONE' | 'STORY' | 'ROUTE' | 'FOCUS' | 'UPSTREAM' | 'DOWNSTREAM' | 'DIMMED';
}

const ZONE_ACCENT_STYLES: Record<
  ArchifyZoneFrame['accent'],
  { border: string; bg: string; badge: string }
> = {
  sky: {
    border: 'border-sky-500/45',
    bg: 'bg-sky-500/[0.04]',
    badge: 'text-sky-300 bg-sky-500/12 border-sky-500/35',
  },
  rose: {
    border: 'border-rose-500/45',
    bg: 'bg-rose-500/[0.04]',
    badge: 'text-rose-300 bg-rose-500/12 border-rose-500/35',
  },
  emerald: {
    border: 'border-emerald-500/45',
    bg: 'bg-emerald-500/[0.04]',
    badge: 'text-emerald-300 bg-emerald-500/12 border-emerald-500/35',
  },
  amber: {
    border: 'border-amber-500/45',
    bg: 'bg-amber-500/[0.04]',
    badge: 'text-amber-300 bg-amber-500/12 border-amber-500/35',
  },
  violet: {
    border: 'border-violet-500/45',
    bg: 'bg-violet-500/[0.04]',
    badge: 'text-violet-300 bg-violet-500/12 border-violet-500/35',
  },
  cyan: {
    border: 'border-cyan-500/45',
    bg: 'bg-cyan-500/[0.04]',
    badge: 'text-cyan-300 bg-cyan-500/12 border-cyan-500/35',
  },
};

const ArchifyZoneFrameNode: React.FC<NodeProps> = ({ data }) => {
  const { frame } = data as ZoneNodeData;
  const style = ZONE_ACCENT_STYLES[frame.accent] ?? ZONE_ACCENT_STYLES.sky;
  return (
    <div
      className={`rounded-2xl border border-dashed ${style.border} ${style.bg} pointer-events-none select-none`}
      style={{ width: frame.size.width, height: frame.size.height }}
    >
      <div className="px-3 pt-2 flex items-center gap-1.5">
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-md border font-mono-tech text-[9.5px] font-bold tracking-wider uppercase ${style.badge}`}
        >
          {frame.label}
        </span>
      </div>
    </div>
  );
};

const ArchifyComponentNode: React.FC<NodeProps> = ({ data }) => {
  const { irNode, highlightState } = data as ComponentNodeData;

  const healthMeta =
    irNode.health === 'FAIL'
      ? { dot: 'bg-rose-400', border: 'border-rose-500/60', text: 'text-rose-300', badge: 'bg-rose-500/15 text-rose-300' }
      : irNode.health === 'BLOCKED'
        ? { dot: 'bg-rose-500', border: 'border-rose-500/70', text: 'text-rose-200', badge: 'bg-rose-500/20 text-rose-200' }
        : irNode.health === 'WARN'
          ? { dot: 'bg-amber-400', border: 'border-amber-500/55', text: 'text-amber-300', badge: 'bg-amber-500/15 text-amber-300' }
          : irNode.health === 'IDLE'
            ? { dot: 'bg-slate-400', border: 'border-slate-600/60', text: 'text-slate-300', badge: 'bg-slate-500/15 text-slate-300' }
            : { dot: 'bg-emerald-400', border: 'border-emerald-500/45', text: 'text-emerald-300', badge: 'bg-emerald-500/15 text-emerald-300' };

  const ringClass =
    highlightState === 'STORY'
      ? 'ring-2 ring-[#FF790F] shadow-[0_0_24px_rgba(255,121,15,0.35)] border-[#FF790F]'
      : highlightState === 'ROUTE'
        ? 'ring-2 ring-[#00E5FF] shadow-[0_0_22px_rgba(0,229,255,0.35)] border-[#00E5FF]'
        : highlightState === 'FOCUS'
          ? 'ring-2 ring-[#FF790F] border-[#FF790F]'
          : highlightState === 'UPSTREAM'
            ? 'ring-1 ring-sky-400 border-sky-400/80'
            : highlightState === 'DOWNSTREAM'
              ? 'ring-1 ring-emerald-400 border-emerald-400/80'
              : highlightState === 'DIMMED'
                ? 'opacity-30'
                : healthMeta.border;

  const ZoneIcon =
    irNode.zone === 'DATA' || irNode.zone === 'VAULT' || irNode.zone === 'DB' || irNode.zone === 'STORE'
      ? Database
      : irNode.zone === 'GATEWAY' || irNode.zone === 'GATE' || irNode.zone === 'HOOK' || irNode.zone === 'S_ERR'
        ? ShieldCheck
        : irNode.zone === 'ASSURANCE' || irNode.zone === 'VERIFY' || irNode.zone === 'AUDIT'
          ? CheckCircle2
          : Cpu;

  return (
    <div
      className={`rounded-xl border bg-[#0C1210]/95 backdrop-blur px-3 py-2 text-left transition-all duration-200 cursor-pointer ${ringClass}`}
      style={{ width: irNode.size.width, minHeight: irNode.size.height }}
    >
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-[#00E5FF] !border-0" />
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${healthMeta.dot}`} />
          <span className="font-mono-tech text-[9.5px] font-semibold text-slate-400 truncate uppercase">
            {irNode.techTag}
          </span>
        </div>
        {irNode.metrics && (
          <span className={`font-mono-tech text-[9.5px] font-bold px-1.5 py-0.5 rounded shrink-0 ${healthMeta.badge}`}>
            {irNode.metrics}
          </span>
        )}
      </div>

      <div className="mt-1 flex items-center gap-1.5">
        <ZoneIcon className="w-3.5 h-3.5 shrink-0 text-[#FF790F]" />
        <div className="text-[12px] font-semibold text-[#F3EEDF] leading-tight truncate">
          {irNode.label}
        </div>
      </div>

      <div className="mt-0.5 text-[10.5px] text-slate-400 leading-snug truncate">
        {irNode.subtitle}
      </div>
      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-[#FF790F] !border-0" />
    </div>
  );
};

const NODE_TYPES = {
  zoneFrame: ArchifyZoneFrameNode,
  archifyNode: ArchifyComponentNode,
};

const AutoFitHelper: React.FC<{ triggerKey: string }> = ({ triggerKey }) => {
  const { fitView } = useReactFlow();
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void fitView({ padding: 0.14, duration: 240 });
    });
    return () => cancelAnimationFrame(id);
  }, [fitView, triggerKey]);
  return null;
};

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const DIAGRAM_TABS: Array<{ id: ArchifyDiagramType; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'ARCHITECTURE', label: 'Architecture', icon: Layers },
  { id: 'WORKFLOW', label: 'Workflow 3 Làn', icon: Workflow },
  { id: 'SEQUENCE', label: 'Sequence API', icon: Activity },
  { id: 'DATAFLOW', label: 'Dataflow 4 Tầng', icon: Database },
  { id: 'LIFECYCLE', label: 'Lifecycle State', icon: GitFork },
];

const SCENARIO_OPTIONS: Array<{ id: ArchifyScenarioState; label: string }> = [
  { id: 'LIVE_TRUTH', label: 'Kho Thực (LIVE)' },
  { id: 'HAPPY_PATH', label: 'Chuẩn Đạt 100%' },
  { id: 'FAULT_GATE_BLOCK', label: 'Chặn Hook Fail-Closed' },
  { id: 'DRIFT_AUDIT', label: 'Soi Lệch Drift' },
];

export const ArchifyStudioCanvas: React.FC<ArchifyStudioCanvasProps> = ({
  catalog,
  repoModel,
  audit,
  automation,
  onJumpFolder,
}) => {
  const [diagramType, setDiagramType] = useState<ArchifyDiagramType>('ARCHITECTURE');
  const [scenario, setScenario] = useState<ArchifyScenarioState>('LIVE_TRUTH');
  const [activeStoryStep, setActiveStoryStep] = useState<number | null>(1);
  const [isPlayingStory, setIsPlayingStory] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [routeMode, setRouteMode] = useState(false);
  const [routeStartId, setRouteStartId] = useState<string>('');
  const [routeEndId, setRouteEndId] = useState<string>('');
  const [lens, setLens] = useState<LensMode>('ALL');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showExplainer, setShowExplainer] = useState(true);
  const [expandedGate, setExpandedGate] = useState<string | null>(null);

  const spec: ArchifyStudioSpec = useMemo(
    () =>
      buildArchifyStudioSpec({
        diagramType,
        scenario,
        catalog,
        repoModel,
        audit,
        automation,
      }),
    [diagramType, scenario, catalog, repoModel, audit, automation]
  );

  // Sync defaults when diagramType changes
  useEffect(() => {
    setActiveStoryStep(1);
    setIsPlayingStory(false);
    setSelectedNodeId(null);
    setRouteStartId(spec.nodes[0]?.id ?? '');
    setRouteEndId(spec.nodes[spec.nodes.length - 1]?.id ?? '');
  }, [diagramType, spec.nodes]);

  // Story Mode auto-advance timer
  useEffect(() => {
    if (!isPlayingStory) return;
    const timer = window.setInterval(() => {
      setActiveStoryStep((prev) => {
        const current = prev ?? 0;
        const next = current >= spec.stories.length ? 1 : current + 1;
        return next;
      });
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isPlayingStory, spec.stories.length]);

  // Escape key exits fullscreen
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const activeStory = useMemo(
    () => spec.stories.find((s) => s.step === activeStoryStep) ?? null,
    [spec.stories, activeStoryStep]
  );

  const routeResult = useMemo(
    () => (routeMode ? probeShortestRoute(spec.edges, routeStartId, routeEndId) : null),
    [routeMode, spec.edges, routeStartId, routeEndId]
  );

  const focusReach = useMemo(
    () => (selectedNodeId ? computeUpstreamDownstream(spec.edges, selectedNodeId) : null),
    [selectedNodeId, spec.edges]
  );

  const selectedNode = useMemo(
    () => spec.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [spec.nodes, selectedNodeId]
  );

  const rfNodes = useMemo<Node[]>(() => {
    const zoneNodes: Node[] = spec.zones.map((z) => ({
      id: z.id,
      type: 'zoneFrame',
      position: z.position,
      data: { frame: z } as ZoneNodeData,
      selectable: false,
      draggable: false,
      focusable: false,
      zIndex: 0,
    }));

    const storyNodeSet = new Set(activeStory?.activeNodeIds ?? []);
    const routeNodeSet = new Set(routeResult?.found ? routeResult.nodeIds : []);
    const upSet = new Set(focusReach?.upstreamNodeIds ?? []);
    const downSet = new Set(focusReach?.downstreamNodeIds ?? []);

    const componentNodes: Node[] = spec.nodes.map((n) => {
      let highlightState: ComponentNodeData['highlightState'] = 'NONE';

      if (routeMode && routeResult?.found) {
        highlightState = routeNodeSet.has(n.id) ? 'ROUTE' : 'DIMMED';
      } else if (selectedNodeId) {
        if (n.id === selectedNodeId) highlightState = 'FOCUS';
        else if (upSet.has(n.id)) highlightState = 'UPSTREAM';
        else if (downSet.has(n.id)) highlightState = 'DOWNSTREAM';
        else highlightState = 'DIMMED';
      } else if (activeStory) {
        highlightState = storyNodeSet.has(n.id) ? 'STORY' : 'DIMMED';
      }

      if (lens === 'ISSUES' && n.health === 'OK') {
        highlightState = 'DIMMED';
      } else if (
        lens === 'SECURITY_VAULT' &&
        !['GATEWAY', 'GATE', 'HOOK', 'DATA', 'VAULT', 'DB', 'ASSURANCE', 'VERIFY', 'AUDIT', 'S_ERR', 'S4', 'S5'].includes(n.zone)
      ) {
        highlightState = 'DIMMED';
      }

      return {
        id: n.id,
        type: 'archifyNode',
        position: n.position,
        data: { irNode: n, highlightState } as ComponentNodeData,
        zIndex: 10,
      };
    });

    return [...zoneNodes, ...componentNodes];
  }, [spec.zones, spec.nodes, activeStory, routeMode, routeResult, selectedNodeId, focusReach, lens]);

  const rfEdges = useMemo<Edge[]>(() => {
    const storyEdgeSet = new Set(activeStory?.activeEdgeIds ?? []);
    const routeEdgeSet = new Set(routeResult?.found ? routeResult.edgeIds : []);
    const upEdgeSet = new Set(focusReach?.upstreamEdgeIds ?? []);
    const downEdgeSet = new Set(focusReach?.downstreamEdgeIds ?? []);

    return spec.edges.map((e) => {
      const baseColor =
        e.kind === 'FAULT'
          ? '#fb7185'
          : e.kind === 'DRIFT'
            ? '#fbbf24'
            : e.kind === 'GATE'
              ? '#c084fc'
              : e.kind === 'DATA'
                ? '#00E5FF'
                : '#34d399';

      let stroke = baseColor;
      let strokeWidth = 2;
      let opacity = 0.85;
      let animated = motionEnabled && Boolean(e.animated);

      if (routeMode && routeResult?.found) {
        const onRoute = routeEdgeSet.has(e.id);
        stroke = onRoute ? '#00E5FF' : '#334155';
        strokeWidth = onRoute ? 3.2 : 1.3;
        opacity = onRoute ? 1 : 0.22;
        animated = motionEnabled && onRoute;
      } else if (selectedNodeId) {
        if (upEdgeSet.has(e.id)) {
          stroke = '#38bdf8';
          strokeWidth = 2.8;
          opacity = 1;
        } else if (downEdgeSet.has(e.id)) {
          stroke = '#34d399';
          strokeWidth = 2.8;
          opacity = 1;
        } else {
          opacity = 0.2;
          animated = false;
        }
      } else if (activeStory) {
        const onStory = storyEdgeSet.has(e.id);
        stroke = onStory ? '#FF790F' : baseColor;
        strokeWidth = onStory ? 3 : 1.4;
        opacity = onStory ? 1 : 0.25;
        animated = motionEnabled && onStory;
      }

      return {
        id: e.id,
        source: e.source,
        target: e.target,
        type: 'smoothstep',
        label: e.label,
        animated,
        markerEnd: { type: MarkerType.ArrowClosed, color: stroke, width: 16, height: 16 },
        style: { stroke, strokeWidth, opacity },
        labelStyle: {
          fill: opacity > 0.5 ? '#F3EEDF' : '#64748b',
          fontSize: 10.5,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontWeight: 600,
        },
        labelBgStyle: {
          fill: '#080A09',
          fillOpacity: opacity > 0.5 ? 0.92 : 0.45,
          stroke: opacity > 0.5 ? stroke : '#1e293b',
          strokeWidth: 0.75,
        },
        labelBgPadding: [5, 3] as [number, number],
        labelBgBorderRadius: 5,
      };
    });
  }, [spec.edges, activeStory, routeMode, routeResult, selectedNodeId, focusReach, motionEnabled]);

  const handleSelectStory = (stepNum: number) => {
    setRouteMode(false);
    setSelectedNodeId(null);
    setActiveStoryStep((prev) => (prev === stepNum ? null : stepNum));
  };

  const handleTogglePlay = () => {
    setRouteMode(false);
    setSelectedNodeId(null);
    if (!isPlayingStory && activeStoryStep === null) {
      setActiveStoryStep(1);
    }
    setIsPlayingStory((p) => !p);
  };

  const handleExportHtml = () => {
    const html = compileArchifyStandaloneHtml(spec);
    downloadFile(
      `ronsho-archify-${diagramType.toLowerCase()}-${scenario.toLowerCase()}.html`,
      html,
      'text/html;charset=utf-8'
    );
  };

  const handleExportIrJson = () => {
    downloadFile(
      `ronsho-archify-${diagramType.toLowerCase()}-ir.json`,
      JSON.stringify(spec, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const canvasBlock = (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#060908] p-4 flex flex-col gap-3'
          : 'space-y-3'
      }
      data-testid="archify-studio-canvas-root"
    >
      {/* Top Studio Mode Switcher + Scenario + Export Controls */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
            {DIAGRAM_TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setDiagramType(id)}
                className={`h-7 px-2.5 rounded-md inline-flex items-center gap-1.5 font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  diagramType === id
                    ? 'bg-[#FF790F] text-[#080A09]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
            {SCENARIO_OPTIONS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenario(sc.id)}
                className={`h-7 px-2 rounded-md font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  scenario === sc.id
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowExplainer((s) => !s)}
            className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
              showExplainer
                ? 'border-amber-500/45 bg-amber-500/10 text-amber-300'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Kết luận nhanh</span>
          </button>
          <button
            type="button"
            onClick={handleExportHtml}
            className="h-7 px-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất HTML Độc lập</span>
          </button>
          <button
            type="button"
            onClick={handleExportIrJson}
            className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>IR JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
            title={isFullscreen ? 'Thu nhỏ (Esc)' : 'Mở toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'Thoát Full (Esc)' : 'Toàn màn hình'}</span>
          </button>
        </div>
      </div>

      {/* Archify 4-Gate Verification Pipeline Strip (validate · deliver · check · browser-check) */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-tech text-[10.5px] font-bold uppercase tracking-wider text-[var(--accent-kicker)]">
              ARCHIFY 4-GATE RECEIPT
            </span>
            <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
              IR-{spec.layoutReport.irFingerprint} · {spec.layoutReport.nodeCount} nút · {spec.layoutReport.edgeCount} cạnh · 0 va chạm
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {spec.gates.map((g) => {
              const tone =
                g.status === 'PASS'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : g.status === 'FAIL'
                    ? 'border-rose-500/45 bg-rose-500/12 text-rose-300'
                    : 'border-amber-500/45 bg-amber-500/12 text-amber-300';
              return (
                <button
                  key={g.gate}
                  type="button"
                  onClick={() => setExpandedGate((cur) => (cur === g.gate ? null : g.gate))}
                  className={`px-2 py-0.5 rounded-md border font-mono-tech text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${tone}`}
                >
                  {g.status === 'PASS' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : g.status === 'FAIL' ? (
                    <ShieldAlert className="w-3 h-3" />
                  ) : (
                    <AlertTriangle className="w-3 h-3" />
                  )}
                  <span>{g.gate}</span>
                  <span className="opacity-75">{g.status}</span>
                </button>
              );
            })}
          </div>
        </div>

        {expandedGate && (
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[11.5px] flex flex-wrap items-center justify-between gap-2">
            {(() => {
              const g = spec.gates.find((x) => x.gate === expandedGate);
              if (!g) return null;
              return (
                <>
                  <div className="space-y-0.5">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {g.labelVi} <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">({g.durationMs}ms)</span>
                    </div>
                    <div className="text-[var(--text-secondary)]">{g.detailVi}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10.5px]">
                    {g.metrics.map((m) => (
                      <span
                        key={m.k}
                        className="px-2 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                      >
                        {m.k}: <strong>{m.v}</strong>
                      </span>
                    ))}
                    <button
                      type="button"
                      onClick={() => setExpandedGate(null)}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* Archify One-Page Explainer: Conclusion First (Screenshot 2 visual contract) */}
      {showExplainer && !isFullscreen && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[#0B0F0D] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
            <div className="text-[13px] font-semibold text-[#F3EEDF]">
              {spec.explainer.questionVi}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {spec.explainer.appliesTo.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-md border border-white/10 bg-white/[0.04] font-mono-tech text-[10px] text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
            <div className="lg:col-span-5 border-l-2 border-[#FF790F] pl-3 text-[12.5px] leading-relaxed text-[#F3EEDF]">
              {spec.explainer.conclusionVi}
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {spec.explainer.reasons.map((reason, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 text-[11.5px] text-slate-300 leading-snug"
                >
                  <span className="w-4 h-4 rounded-full border border-white/15 bg-white/5 font-mono-tech text-[10px] font-bold text-[#FF790F] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{reason}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Guided Story Mode + Interactive Blueprint Canvas Split (Screenshots 2, 4, 6) */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-3 ${isFullscreen ? 'flex-1 min-h-0' : ''}`}>
        {/* Left Sidebar: Step-Through Story Panel OR Selected Node Inspector */}
        <div className="lg:col-span-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 flex flex-col gap-2.5 overflow-y-auto max-h-[540px]">
          {/* Story Play / Step Switcher Bar (Screenshot 6) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                isPlayingStory
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/45'
                  : 'bg-[#FF790F] text-[#080A09]'
              }`}
            >
              {isPlayingStory ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlayingStory ? 'Tạm dừng Story' : 'Chạy Story'}</span>
            </button>

            <div className="flex items-center gap-1">
              {spec.stories.map((st) => (
                <button
                  key={st.step}
                  type="button"
                  onClick={() => handleSelectStory(st.step)}
                  className={`w-7 h-7 rounded-md font-mono-tech text-[11px] font-bold cursor-pointer transition-colors ${
                    activeStoryStep === st.step && !selectedNodeId && !routeMode
                      ? 'bg-[#FF790F] text-[#080A09]'
                      : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  0{st.step}
                </button>
              ))}
            </div>
          </div>

          {/* Route Prober Controls when PATH is active */}
          {routeMode && (
            <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/8 p-2.5 space-y-2 text-[11.5px]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-cyan-300 inline-flex items-center gap-1.5">
                  <Route className="w-3.5 h-3.5" />
                  <span>Soi đường đi ngắn nhất (BFS Route Prober)</span>
                </span>
                <button
                  type="button"
                  onClick={() => setRouteMode(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400">Điểm bắt đầu</span>
                  <select
                    value={routeStartId}
                    onChange={(e) => setRouteStartId(e.target.value)}
                    className="w-full h-7 rounded-md border border-[var(--border-hairline)] bg-[#080A09] px-2 text-[11px] text-[#F3EEDF]"
                  >
                    {spec.nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-slate-400">Điểm đích</span>
                  <select
                    value={routeEndId}
                    onChange={(e) => setRouteEndId(e.target.value)}
                    className="w-full h-7 rounded-md border border-[var(--border-hairline)] bg-[#080A09] px-2 text-[11px] text-[#F3EEDF]"
                  >
                    {spec.nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="font-mono-tech text-[10.5px] text-cyan-200">
                {routeResult?.found
                  ? `Tìm thấy tuyến ${routeResult.hops} chặng: ${routeResult.nodeIds.join(' → ')}`
                  : 'Không có đường nối giữa 2 nút đã chọn.'}
              </div>
            </div>
          )}

          {/* Selected Node Upstream/Downstream Reach Inspector */}
          {selectedNode && (
            <div className="rounded-lg border border-[#FF790F]/50 bg-[#121714] p-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono-tech text-[10px] text-[#FF790F] font-bold">
                    ĐANG SOI NÚT · {selectedNode.techTag}
                  </div>
                  <div className="text-[12.5px] font-semibold text-[#F3EEDF]">
                    {selectedNode.label}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono-tech text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300">
                  Đầu vào (Upstream): {focusReach?.upstreamNodeIds.length ?? 0}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                  Ảnh hưởng (Downstream): {focusReach?.downstreamNodeIds.length ?? 0}
                </span>
              </div>
              <div className="space-y-1 text-[11px] text-slate-300">
                {selectedNode.evidenceLines.map((line, i) => (
                  <div key={i} className="font-mono-tech text-[10.5px] leading-snug">
                    • {line}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onJumpFolder(selectedNode.folderRef)}
                className="w-full h-7 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[#FF790F] text-[11px] font-semibold text-[#F3EEDF] inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Mở thư mục thực {selectedNode.folderRef}/ trong C4</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Step-Through Walkthrough List (Screenshot 2) */}
          <div className="space-y-2">
            {spec.stories.map((st) => {
              const isActive = activeStoryStep === st.step && !selectedNodeId && !routeMode;
              const statusColor =
                st.status === 'OK'
                  ? 'text-emerald-400'
                  : st.status === 'FAIL' || st.status === 'BLOCKED'
                    ? 'text-rose-400'
                    : 'text-amber-400';

              return (
                <button
                  key={st.step}
                  type="button"
                  onClick={() => handleSelectStory(st.step)}
                  className={`w-full text-left rounded-lg border p-2.5 transition-colors cursor-pointer space-y-1.5 ${
                    isActive
                      ? 'border-[#FF790F] bg-[#141A17]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 hover:bg-[var(--bg-hover)]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full font-mono-tech text-[10.5px] font-bold flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-[#FF790F] text-[#080A09]'
                            : 'bg-white/5 text-slate-300 border border-white/10'
                        }`}
                      >
                        {st.step}
                      </span>
                      <span className="text-[12px] font-semibold text-[var(--text-primary)] leading-snug">
                        {st.title}
                      </span>
                    </div>
                    <span className={`font-mono-tech text-[10px] font-bold shrink-0 ${statusColor}`}>
                      {st.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed pl-7">
                    {st.narrationVi}
                  </p>
                  {isActive && (
                    <div className="pl-7 space-y-1 pt-1">
                      <div className="rounded bg-[#060908] border border-white/10 px-2 py-1 font-mono-tech text-[10px] text-cyan-300 flex items-center gap-1.5 overflow-x-auto">
                        <Terminal className="w-3 h-3 shrink-0 text-[#FF790F]" />
                        <code className="whitespace-nowrap">{st.triggerCommand}</code>
                      </div>
                      <div className="rounded bg-[#060908] border border-white/10 px-2 py-1 font-mono-tech text-[10px] text-emerald-300 break-words">
                        {st.evidenceLog}
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Main Interactive Blueprint Canvas (Screenshots 1, 3, 4, 6) */}
        <div
          className={`lg:col-span-8 rounded-xl border border-[var(--border-hairline)] bg-[#060908] relative overflow-hidden ${
            isFullscreen ? 'min-h-0 flex-1' : 'h-[540px]'
          }`}
        >
          {/* Canvas Header Overlay */}
          <div className="absolute top-2.5 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto rounded-lg border border-white/10 bg-[#080A09]/90 backdrop-blur px-2.5 py-1">
              <div className="text-[11.5px] font-semibold text-[#F3EEDF]">{spec.title}</div>
              <div className="font-mono-tech text-[10px] text-slate-400">
                Bấm vào bất kỳ nút nào để soi Upstream (xanh dương) &amp; Downstream (xanh lục)
              </div>
            </div>

            {selectedNodeId && (
              <button
                type="button"
                onClick={() => setSelectedNodeId(null)}
                className="pointer-events-auto px-2.5 py-1 rounded-lg border border-[#FF790F]/50 bg-[#080A09]/95 text-[11px] font-semibold text-[#FF790F] cursor-pointer"
              >
                Bỏ chọn nút (hiện toàn đồ thị)
              </button>
            )}
          </div>

          <ReactFlowProvider key={`${diagramType}:${scenario}`}>
            <ReactFlow
              nodes={rfNodes}
              edges={rfEdges}
              nodeTypes={NODE_TYPES}
              onNodeClick={(_, node) => {
                if (node.type === 'zoneFrame') return;
                setRouteMode(false);
                setIsPlayingStory(false);
                setSelectedNodeId((cur) => (cur === node.id ? null : node.id));
              }}
              fitView
              minZoom={0.35}
              maxZoom={1.7}
              proOptions={{ hideAttribution: true }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={20}
                size={1.2}
                color="#1f2d27"
              />
              <Controls
                showInteractive={false}
                className="!bg-[#0B100E] !border !border-white/15 !rounded-lg [&>button]:!bg-[#0B100E] [&>button]:!text-slate-200 [&>button]:!border-white/10"
              />
              <AutoFitHelper triggerKey={`${diagramType}:${scenario}:${isFullscreen}`} />
            </ReactFlow>
          </ReactFlowProvider>

          {/* Bottom Floating Archify Toolbar: PATH | LENS | MOTION (Screenshots 3 & 6) */}
          <div className="absolute bottom-3 right-3 z-20 flex flex-wrap items-center gap-1.5 rounded-xl border border-white/15 bg-[#0A0F0D]/95 backdrop-blur px-2 py-1.5 shadow-xl">
            <button
              type="button"
              onClick={() => {
                setSelectedNodeId(null);
                setIsPlayingStory(false);
                setRouteMode((r) => !r);
              }}
              className={`h-7 px-2.5 rounded-lg font-mono-tech text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                routeMode
                  ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/50'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <Route className="w-3.5 h-3.5" />
              <span>PATH</span>
            </button>

            <div className="h-4 w-px bg-white/15" />

            <div className="inline-flex items-center gap-0.5 font-mono-tech text-[10.5px]">
              {([
                ['ALL', 'LENS: TẤT CẢ'],
                ['ISSUES', 'LỖI / DRIFT'],
                ['SECURITY_VAULT', 'HOOK & VAULT'],
              ] as Array<[LensMode, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLens(id)}
                  className={`h-7 px-2 rounded-lg font-bold cursor-pointer ${
                    lens === id
                      ? 'bg-[#FF790F] text-[#080A09]'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-white/15" />

            <button
              type="button"
              onClick={() => setMotionEnabled((m) => !m)}
              className={`h-7 px-2 rounded-lg font-mono-tech text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                motionEnabled ? 'text-emerald-300 bg-emerald-500/15' : 'text-slate-400'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{motionEnabled ? 'MOTION ON' : 'STATIC'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return canvasBlock;
};
