import React, { useEffect, useMemo } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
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
  Bot,
  Box,
  Database,
  FileCode2,
  FolderTree,
  Layers,
  User,
} from 'lucide-react';
import type {
  C4DiagramEdgeData,
  C4DiagramNodeData,
  C4DiagramSpec,
  C4EdgeKind,
  C4LevelId,
} from './c4DiagramBuilder';

type FlowNode = Node<C4DiagramNodeData>;
type FlowEdge = Edge<C4DiagramEdgeData>;

interface DrillHandlerContext {
  onDrillDown: (level: C4LevelId, path: string | null) => void;
  selectedNodeId: string | null;
  connectedNodeIds: Set<string>;
}

const DrillContext = React.createContext<DrillHandlerContext>({
  onDrillDown: () => {},
  selectedNodeId: null,
  connectedNodeIds: new Set(),
});

const EDGE_STYLE_BY_KIND: Record<
  C4EdgeKind,
  { stroke: string; labelBg: string; labelColor: string; dashed?: boolean }
> = {
  DATA_FLOW: {
    stroke: '#34D399',
    labelBg: '#091812',
    labelColor: '#6EE7B7',
  },
  DEPENDENCY: {
    stroke: '#38BDF8',
    labelBg: '#09141C',
    labelColor: '#7DD3FC',
  },
  GOVERNANCE: {
    stroke: '#A78BFA',
    labelBg: '#141024',
    labelColor: '#DDD6FE',
  },
  MIGRATION_DEBT: {
    stroke: '#F87171',
    labelBg: '#230E10',
    labelColor: '#FCA5A5',
    dashed: true,
  },
  INTERNAL_FLOW: {
    stroke: '#00E5FF',
    labelBg: '#08181D',
    labelColor: '#67E8F9',
  },
  DYNAMIC_STEP: {
    stroke: '#FF790F',
    labelBg: '#1D1108',
    labelColor: '#FDBA74',
  },
};

function getDimmedStyle(nodeId: string, ctx: DrillHandlerContext): React.CSSProperties {
  if (!ctx.selectedNodeId) return {};
  if (nodeId === ctx.selectedNodeId || ctx.connectedNodeIds.has(nodeId)) {
    return { opacity: 1 };
  }
  return { opacity: 0.24 };
}

const C4CompoundNode: React.FC<NodeProps<FlowNode>> = ({ id, data, selected }) => {
  const ctx = React.useContext(DrillContext);
  const isSelected = selected || ctx.selectedNodeId === id;

  return (
    <div
      style={{
        borderColor: isSelected ? '#FF790F' : `${data.accentColor}55`,
        background: 'linear-gradient(180deg, rgba(16,21,19,0.92) 0%, rgba(9,12,11,0.88) 100%)',
      }}
      className="w-full h-full rounded-xl border-[1.5px] shadow-[0_8px_28px_rgba(0,0,0,0.45)] transition-colors relative"
    >
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-slate-400 !border-none opacity-60" />
      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-slate-400 !border-none opacity-60" />
      <Handle type="target" position={Position.Top} id="top" className="!w-2 !h-2 !bg-slate-400 !border-none opacity-40" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="!w-2 !h-2 !bg-slate-400 !border-none opacity-40" />

      <div
        className="px-3.5 py-2 rounded-t-[10px] border-b flex items-center justify-between gap-2"
        style={{
          borderColor: `${data.accentColor}30`,
          backgroundColor: `${data.accentColor}14`,
        }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: data.accentColor }}
            />
            <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.07em] truncate" style={{ color: data.accentColor }}>
              {data.techTag}
            </span>
          </div>
          <div className="text-[13px] font-semibold text-[#F3EEDF] truncate mt-0.5">
            {data.label}
          </div>
          <div className="text-[10.5px] text-slate-400 truncate">{data.subtitle}</div>
        </div>

        {data.canDrillDown && data.drillTargetLevel && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              ctx.onDrillDown(data.drillTargetLevel!, data.drillTargetPath ?? null);
            }}
            title="Mở sâu vào sơ đồ C4 của khối này"
            className="nodrag nopan h-7 px-2.5 rounded-lg bg-[#FF790F] hover:bg-[#ff8d33] text-[#080A09] font-mono-tech text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer shadow-sm"
          >
            <span>Mở View</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

const C4ElementNode: React.FC<NodeProps<FlowNode>> = ({ id, data, selected }) => {
  const ctx = React.useContext(DrillContext);
  const isSelected = selected || ctx.selectedNodeId === id;
  const dimStyle = getDimmedStyle(id, ctx);

  const Icon =
    data.kind === 'file_group'
      ? FileCode2
      : data.kind === 'external'
        ? Database
        : data.kind === 'component'
          ? Box
          : data.kind === 'flow_step_node'
            ? Layers
            : FolderTree;

  const borderCol = isSelected
    ? '#FF790F'
    : data.isActiveStep
      ? '#FF790F'
      : data.statusTone === 'critical'
        ? '#F8717188'
        : `${data.accentColor}66`;

  return (
    <div
      style={{
        ...dimStyle,
        borderColor: borderCol,
        boxShadow:
          isSelected || data.isActiveStep
            ? '0 0 0 2px rgba(255,121,15,0.35), 0 10px 24px rgba(0,0,0,0.5)'
            : '0 4px 14px rgba(0,0,0,0.38)',
      }}
      className="w-full h-full rounded-xl border bg-[#0E1311] hover:bg-[#131916] px-3 py-2.5 flex flex-col justify-between transition-all relative overflow-hidden"
    >
      {/* Left accent stripe */}
      <span
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: data.accentColor }}
      />

      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-sky-400 !border-none" />
      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-emerald-400 !border-none" />
      <Handle type="target" position={Position.Top} id="top" className="!w-1.5 !h-1.5 !bg-slate-500 !border-none opacity-60" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="!w-1.5 !h-1.5 !bg-slate-500 !border-none opacity-60" />

      <div className="flex items-start justify-between gap-1.5 pl-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: data.accentColor }} />
          <span className="font-mono-tech text-[12px] font-bold text-[#F3EEDF] truncate">
            {data.label}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {data.metrics && (data.metrics.misplaced ?? 0) > 0 && (
            <span
              title={`${data.metrics.misplaced} tệp sai vị trí`}
              className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono-tech text-[9.5px] font-bold"
            >
              <AlertTriangle className="w-2.5 h-2.5" />
              {data.metrics.misplaced}
            </span>
          )}
          {data.canDrillDown && data.drillTargetLevel && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                ctx.onDrillDown(data.drillTargetLevel!, data.drillTargetPath ?? null);
              }}
              title={`Mở sâu vào ${data.label}`}
              className="nodrag nopan w-5 h-5 rounded bg-white/10 hover:bg-[#FF790F] text-slate-200 hover:text-[#080A09] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowUpRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      <p className="pl-1 text-[10.5px] leading-snug text-slate-300/90 line-clamp-2">
        {data.subtitle}
      </p>

      <div className="pl-1 flex items-center justify-between gap-2 pt-1 border-t border-white/5">
        <span
          className="font-mono-tech text-[9.5px] font-semibold uppercase tracking-[0.04em] truncate"
          style={{ color: data.accentColor }}
        >
          {data.techTag}
        </span>
        {data.stepBadges && data.stepBadges.length > 0 && (
          <span className="font-mono-tech text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#FF790F]/20 text-[#FF790F]">
            #{data.stepBadges.join(',#')}
          </span>
        )}
      </div>
    </div>
  );
};

const C4ActorNode: React.FC<NodeProps<FlowNode>> = ({ id, data, selected }) => {
  const ctx = React.useContext(DrillContext);
  const isSelected = selected || ctx.selectedNodeId === id;
  const dimStyle = getDimmedStyle(id, ctx);
  const isBot = data.techTag.includes('AGENT');

  return (
    <div
      style={{
        ...dimStyle,
        borderColor: isSelected ? '#FF790F' : `${data.accentColor}88`,
        background: `linear-gradient(135deg, ${data.accentColor}1E 0%, #0D1210 100%)`,
      }}
      className="w-full h-full rounded-2xl border-[1.5px] px-3.5 py-3 flex flex-col justify-between shadow-lg relative"
    >
      <Handle type="source" position={Position.Right} className="!w-2.5 !h-2.5 !bg-[#FF790F] !border-none" />
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-slate-400 !border-none" />

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${data.accentColor}26`, color: data.accentColor }}
          >
            {isBot ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
          </span>
          <div className="min-w-0">
            <div className="font-mono-tech text-[9.5px] font-bold uppercase tracking-[0.06em]" style={{ color: data.accentColor }}>
              {data.techTag}
            </div>
            <div className="text-[12.5px] font-bold text-[#F3EEDF] truncate">{data.label}</div>
          </div>
        </div>
        {data.canDrillDown && data.drillTargetLevel && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              ctx.onDrillDown(data.drillTargetLevel!, data.drillTargetPath ?? null);
            }}
            className="nodrag nopan w-6 h-6 rounded-lg bg-white/10 hover:bg-[#FF790F] text-slate-200 hover:text-[#080A09] inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <p className="text-[10.5px] text-slate-300 leading-snug line-clamp-2">{data.subtitle}</p>
    </div>
  );
};

const NODE_TYPES = {
  c4Compound: C4CompoundNode,
  c4Element: C4ElementNode,
  c4Actor: C4ActorNode,
};

interface InnerCanvasProps {
  spec: C4DiagramSpec;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onDrillDown: (level: C4LevelId, path: string | null) => void;
  activeStep?: number | null;
  showAllEdgeLabels?: boolean;
  showMiniMap?: boolean;
  layoutVersion?: string;
}

const LikeC4InnerCanvas: React.FC<InnerCanvasProps> = ({
  spec,
  selectedNodeId,
  onSelectNode,
  onDrillDown,
  activeStep,
  showAllEdgeLabels = false,
  showMiniMap = false,
  layoutVersion = '',
}) => {
  const { fitView } = useReactFlow();

  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!selectedNodeId) return set;
    set.add(selectedNodeId);
    for (const e of spec.edges) {
      if (e.source === selectedNodeId) set.add(e.target);
      if (e.target === selectedNodeId) set.add(e.source);
    }
    // Also keep children/parent visible when selecting a compound box or its child
    const selectedNode = spec.nodes.find((n) => n.id === selectedNodeId);
    if (selectedNode?.parentId) set.add(selectedNode.parentId);
    for (const n of spec.nodes) {
      if (n.parentId === selectedNodeId) set.add(n.id);
    }
    return set;
  }, [selectedNodeId, spec.edges, spec.nodes]);

  const flowNodes = useMemo<FlowNode[]>(
    () =>
      spec.nodes.map((n) => ({
        id: n.id,
        type: n.type,
        position: n.position,
        parentId: n.parentId,
        extent: n.extent,
        style: n.style,
        data: n.data,
        selected: n.id === selectedNodeId,
        zIndex: n.type === 'c4Compound' ? 0 : 10,
      })),
    [spec.nodes, selectedNodeId]
  );

  const flowEdges = useMemo<FlowEdge[]>(
    () =>
      spec.edges.map((e) => {
        const st = EDGE_STYLE_BY_KIND[e.data.kind];
        const isDynamicFail = e.data.spanStatus === 'FAIL';
        const isDynamicWarn = e.data.spanStatus === 'WARN';
        const strokeColor = isDynamicFail
          ? '#F87171'
          : isDynamicWarn
            ? '#FBBF24'
            : st.stroke;

        const isEdgeRelated =
          !selectedNodeId || e.source === selectedNodeId || e.target === selectedNodeId;
        const isStepFocus =
          activeStep == null || e.data.stepNumber == null || e.data.stepNumber === activeStep;

        const isDenseL2Overview = spec.level === 'L2_CONTAINERS' && !selectedNodeId && !showAllEdgeLabels;
        const displayLabel =
          isDenseL2Overview && e.data.kind !== 'MIGRATION_DEBT' ? undefined : e.label;

        const opacity = !isEdgeRelated ? 0.12 : !isStepFocus ? 0.35 : isDenseL2Overview ? 0.72 : 0.94;

        return {
          id: e.id,
          source: e.source,
          target: e.target,
          type: 'smoothstep',
          animated: Boolean(e.animated) && isEdgeRelated && isStepFocus,
          label: displayLabel,
          zIndex: isEdgeRelated && selectedNodeId ? 30 : 20,
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
            width: 16,
            height: 16,
          },
          style: {
            stroke: strokeColor,
            strokeWidth: isEdgeRelated && (selectedNodeId || activeStep === e.data.stepNumber) ? 2.4 : 1.7,
            strokeDasharray: st.dashed ? '6 4' : undefined,
            opacity,
          },
          labelStyle: {
            fill: isDynamicFail ? '#FCA5A5' : st.labelColor,
            fontSize: 10,
            fontWeight: 600,
            fontFamily: 'var(--font-mono)',
            opacity,
          },
          labelBgStyle: {
            fill: isDynamicFail ? '#230E10' : st.labelBg,
            fillOpacity: 0.92,
            stroke: `${strokeColor}55`,
            strokeWidth: 1,
          },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 6,
          data: e.data,
        };
      }),
    [spec.edges, spec.level, selectedNodeId, activeStep, showAllEdgeLabels]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdge>(flowEdges);

  useEffect(() => {
    setNodes(flowNodes);
  }, [flowNodes, setNodes]);

  useEffect(() => {
    setEdges(flowEdges);
  }, [flowEdges, setEdges]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.1, duration: 240 });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [spec.viewId, spec.nodes.length, layoutVersion, fitView]);

  const ctxValue = useMemo<DrillHandlerContext>(
    () => ({ onDrillDown, selectedNodeId, connectedNodeIds }),
    [onDrillDown, selectedNodeId, connectedNodeIds]
  );

  return (
    <DrillContext.Provider value={ctxValue}>
      <div className="w-full h-full bg-[#080A09] relative" data-testid="likec4-interactive-canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={NODE_TYPES}
          onNodeClick={(_evt, node) => onSelectNode(node.id)}
          onNodeDoubleClick={(_evt, node) => {
            if (node.data.canDrillDown && node.data.drillTargetLevel) {
              onDrillDown(node.data.drillTargetLevel, node.data.drillTargetPath ?? null);
            }
          }}
          onPaneClick={() => onSelectNode(null)}
          minZoom={0.22}
          maxZoom={2.0}
          fitView
          fitViewOptions={{ padding: 0.1 }}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="#1E2925" />
          <Controls
            showInteractive={false}
            className="!bg-[#111715] !border !border-[#26322E] !rounded-lg overflow-hidden [&>button]:!bg-[#111715] [&>button]:!border-[#26322E] [&>button]:!text-[#F3EEDF] [&>button:hover]:!bg-[#1C2723]"
          />
          {showMiniMap && (
            <MiniMap
              pannable
              zoomable
              nodeColor={(n) => (n.data as C4DiagramNodeData)?.accentColor ?? '#34D399'}
              maskColor="rgba(8, 10, 9, 0.72)"
              style={{ width: 148, height: 100 }}
              className="!bg-[#0E1311] !border !border-[#26322E] !rounded-lg"
            />
          )}
        </ReactFlow>
      </div>
    </DrillContext.Provider>
  );
};

export interface LikeC4CanvasProps {
  spec: C4DiagramSpec;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onDrillDown: (level: C4LevelId, path: string | null) => void;
  activeStep?: number | null;
  showAllEdgeLabels?: boolean;
  showMiniMap?: boolean;
  layoutVersion?: string;
}

export const LikeC4Canvas: React.FC<LikeC4CanvasProps> = (props) => (
  <ReactFlowProvider>
    <LikeC4InnerCanvas {...props} />
  </ReactFlowProvider>
);
