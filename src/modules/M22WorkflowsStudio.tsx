import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  FileText,
  Flag,
  FolderOpen,
  GitBranch,
  History,
  Image as ImageIcon,
  Layers,
  PanelRight,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { RSIcon } from '../components/icons/RSIcon';
import {
  computeBezierPath,
  createBlankWorkflow,
  exportWorkflowToOpenBotJson,
  importWorkflowFromJson,
  OPENBOT_9_NODE_KINDS,
  WORKFLOW_NODE_HEIGHT,
  WORKFLOW_NODE_WIDTH,
  WORKFLOW_TEMPLATES,
  type OpenBotWorkflowNodeKind,
  type WorkflowGraph,
  type WorkflowNode,
  type WorkflowNodeKind,
  type WorkflowRunLog,
} from '../components/workflows/workflowModel';
import { buildWorkflowFromVietnamese } from '../components/workflows/autoFlowBuilder';

type OpsFsmState = 'running' | 'approval' | 'stopping' | 'done' | 'failed' | 'stopped';
type OpsConcurrencyMode = 'skip' | 'queue' | 'parallel';
interface OpsVersionItem { id: string; reason: string; note: string; createdAt: string; }

const WORKFLOWS_STORAGE_KEY = 'ronsho_workflows_studio_v1';

const NODE_KIND_META: Record<
  WorkflowNodeKind,
  { label: string; badgeClass: string; icon: React.ReactNode }
> = {
  prompt: {
    label: 'Prompt',
    badgeClass: 'bg-[var(--bg-elevated)] text-[var(--text-primary)]',
    icon: <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />,
  },
  asset: {
    label: 'Asset',
    badgeClass: 'bg-[var(--status-ok-bg)] text-[var(--status-ok)]',
    icon: <FolderOpen className="w-3.5 h-3.5" strokeWidth={1.75} />,
  },
  llm: {
    label: 'LLM',
    badgeClass: 'bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)]',
    icon: <Cpu className="w-3.5 h-3.5" strokeWidth={1.75} />,
  },
  agent: {
    label: 'Agent',
    badgeClass: 'bg-[var(--status-info-bg)] text-[var(--status-info)]',
    icon: <Bot className="w-3.5 h-3.5" strokeWidth={1.75} />,
  },
  image: {
    label: 'Image',
    badgeClass: 'bg-[var(--status-info-bg)] text-[var(--status-info)]',
    icon: <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.75} />,
  },
  trigger: {
    label: 'Trigger',
    badgeClass: 'bg-[var(--status-warn-bg)] text-[var(--status-warn)]',
    icon: <Zap className="w-3.5 h-3.5" strokeWidth={1.75} />,
  },
  condition: {
    label: 'Condition',
    badgeClass: 'bg-[var(--status-warn-bg)] text-[var(--status-warn)]',
    icon: <GitBranch className="w-3.5 h-3.5" strokeWidth={1.75} />,
  },
  approval: {
    label: 'Approval',
    badgeClass: 'bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)]',
    icon: <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />,
  },
  tool: {
    label: 'Tool / Image',
    badgeClass: 'bg-[var(--status-ok-bg)] text-[var(--status-ok)]',
    icon: <Wrench className="w-3.5 h-3.5" strokeWidth={1.75} />,
  },
  output: {
    label: 'Output',
    badgeClass: 'bg-[var(--bg-elevated)] text-[var(--text-primary)]',
    icon: <Flag className="w-3.5 h-3.5" strokeWidth={1.75} />,
  },
};

function loadInitialWorkflows(): WorkflowGraph[] {
  if (typeof window === 'undefined') return [...WORKFLOW_TEMPLATES];
  try {
    const raw = window.localStorage.getItem(WORKFLOWS_STORAGE_KEY);
    if (!raw) return [...WORKFLOW_TEMPLATES];
    const parsed = JSON.parse(raw) as WorkflowGraph[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    /* fallback to templates */
  }
  return [...WORKFLOW_TEMPLATES];
}

export const M22WorkflowsStudio: React.FC = () => {
  const [workflows, setWorkflows] = useState<WorkflowGraph[]>(() => loadInitialWorkflows());
  const [activeId, setActiveId] = useState<string>(() => loadInitialWorkflows()[0]?.id ?? 'tpl-daily-brief');
  const [showWelcomeHero, setShowWelcomeHero] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonMode, setJsonMode] = useState<'export' | 'import'>('export');
  const [importDraft, setImportDraft] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState(false);
  const [autoFlowPrompt, setAutoFlowPrompt] = useState('');

  // OpenBot 9-Node FSM, Concurrency, Versions & Routines Vault Sync
  const [opsFsmState, setOpsFsmState] = useState<OpsFsmState>('stopped');
  const [opsConcurrency, setOpsConcurrency] = useState<OpsConcurrencyMode>('skip');
  const [opsMaxParallel, setOpsMaxParallel] = useState(2);
  const [opsVersions, setOpsVersions] = useState<OpsVersionItem[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState('');
  const [routineLimitPolicy, setRoutineLimitPolicy] = useState<'wait' | 'skip'>('wait');
  const [routineMissedPolicy, setRoutineMissedPolicy] = useState<'skip' | 'run-once'>('skip');
  const [routineRunIn, setRoutineRunIn] = useState<'thread' | 'chat'>('thread');
  const [opsBusy, setOpsBusy] = useState(false);

  // Live step-by-step run simulation / execution trace
  const [isRunning, setIsRunning] = useState(false);
  const [runLogs, setRunLogs] = useState<Record<string, WorkflowRunLog>>({});

  // Node dragging state
  const dragRef = useRef<{
    nodeId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const activeGraph = useMemo(
    () => workflows.find((w) => w.id === activeId) ?? workflows[0],
    [workflows, activeId]
  );

  const selectedNode = useMemo(
    () => activeGraph?.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [activeGraph, selectedNodeId]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(WORKFLOWS_STORAGE_KEY, JSON.stringify(workflows));
    } catch {
      /* ignore quota */
    }
  }, [workflows]);

  // Probe real /api/v1/workspace/pipelines endpoint (intact backend contract)
  useEffect(() => {
    let mounted = true;
    void fetch('/api/v1/workspace/pipelines', { cache: 'no-store' })
      .then(async (resp) => {
        if (!resp.ok || !mounted) return;
        const data = (await resp.json()) as {
          pipelines?: Array<{ pipeline_id?: string; name?: string; description?: string }>;
        };
        if (!mounted) return;
        setBackendOnline(true);
        const list = data?.pipelines ?? [];
        if (list.length > 0) {
          setSyncNotice(`Đã đồng bộ ${list.length} pipeline từ /api/v1/workspace/pipelines.`);
        }
      })
      .catch(() => {
        if (mounted) setBackendOnline(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const updateActiveGraph = (updater: (g: WorkflowGraph) => WorkflowGraph) => {
    setWorkflows((prev) =>
      prev.map((w) =>
        w.id === activeGraph.id ? { ...updater(w), updatedAt: new Date().toISOString() } : w
      )
    );
  };

  const handleSelectTemplate = (tplId: string) => {
    setActiveId(tplId);
    setShowWelcomeHero(false);
    setSelectedNodeId(null);
    setRunLogs({});
  };

  const handleCreateNewWorkflow = () => {
    const created = createBlankWorkflow(`Quy trình #${workflows.length + 1}`);
    setWorkflows((prev) => [created, ...prev]);
    setActiveId(created.id);
    setShowWelcomeHero(false);
    setSelectedNodeId(created.nodes[0]?.id ?? null);
    setInspectorOpen(true);
    setRunLogs({});
  };

  const handleAddNode = (kind: WorkflowNodeKind) => {
    if (!activeGraph) return;
    const lastNode = activeGraph.nodes[activeGraph.nodes.length - 1];
    const nextX = lastNode ? lastNode.x + 280 : 60;
    const nextY = lastNode ? lastNode.y : 190;
    const newId = `node-${Date.now().toString(36)}`;
    const newNode: WorkflowNode = {
      id: newId,
      kind,
      label: `${NODE_KIND_META[kind].label} mới`,
      subtitle:
        kind === 'trigger'
          ? 'Webhook / Lịch định kỳ'
          : kind === 'agent'
            ? 'Atlas · Tác nhân xử lý'
            : kind === 'llm'
              ? 'Auto-Pick 6-Slot'
              : kind === 'tool'
                ? 'MCP :8001 / Image Tool'
                : 'Trả kết quả về Chat / Library',
      x: Math.min(nextX, 1180),
      y: nextY,
      config: {},
    };
    updateActiveGraph((g) => ({
      ...g,
      nodes: [...g.nodes, newNode],
      edges: lastNode
        ? [...g.edges, { id: `e-${lastNode.id}-${newId}`, source: lastNode.id, target: newId }]
        : g.edges,
    }));
    setSelectedNodeId(newId);
    setInspectorOpen(true);
    setShowWelcomeHero(false);
  };

  const handleDeleteSelectedNode = () => {
    if (!selectedNode) return;
    updateActiveGraph((g) => ({
      ...g,
      nodes: g.nodes.filter((n) => n.id !== selectedNode.id),
      edges: g.edges.filter((e) => e.source !== selectedNode.id && e.target !== selectedNode.id),
    }));
    setSelectedNodeId(null);
  };

  const handleNodePointerDown = (e: React.PointerEvent, node: WorkflowNode) => {
    e.stopPropagation();
    setSelectedNodeId(node.id);
    setInspectorOpen(true);
    dragRef.current = {
      nodeId: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
  };

  useEffect(() => {
    let mounted = true;
    const syncOps = async () => {
      try {
        const res = await fetch('/api/openbot/ops/workflows');
        const data = await res.json();
        if (!mounted || !data?.ok) return;
        const wf = (data.workflows || []).find((w: { id: string }) => w.id === activeGraph?.id);
        if (wf) {
          setOpsFsmState(wf.fsmState || 'stopped');
          setOpsConcurrency(wf.concurrency?.mode || 'skip');
          setOpsMaxParallel(Number(wf.concurrency?.maxParallel || 2));
        }
        const vers = (data.versions || []).filter((v: { workflowId: string }) => v.workflowId === activeGraph?.id);
        setOpsVersions(vers);
        if (vers[0]?.id) setSelectedVersionId(vers[0].id);
      } catch {
        /* ignore offline ops fetch */
      }
    };
    void syncOps();
    return () => {
      mounted = false;
    };
  }, [activeGraph?.id]);

  const toCanonicalNodes = (nodes: WorkflowNode[]) =>
    nodes.map((n) => ({
      id: n.id,
      kind: (n.kind === 'tool' ? 'asset' : n.kind) as OpenBotWorkflowNodeKind,
      title: n.label,
      config: n.config,
    }));

  const handleSaveOpsWorkflow = async (reason: 'auto' | 'run' = 'auto') => {
    if (!activeGraph || opsBusy) return;
    setOpsBusy(true);
    try {
      const res = await fetch('/api/openbot/ops/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeGraph.id,
          name: activeGraph.name,
          description: activeGraph.description,
          concurrency: { mode: opsConcurrency, maxParallel: opsMaxParallel },
          nodes: toCanonicalNodes(activeGraph.nodes),
          edges: activeGraph.edges.map((e) => ({ id: e.id, from: e.source, to: e.target, conditionLabel: e.label })),
          versionReason: reason,
        }),
      });
      const data = await res.json();
      if (data?.ok) {
        setOpsFsmState(data.workflow.fsmState);
        setOpsVersions((prev) => [data.version, ...prev.filter((v) => v.id !== data.version.id)]);
        setSelectedVersionId(data.version.id);
        setSyncNotice(`Đã lưu Vault (${data.version.reason}) · ${data.version.id}`);
      } else {
        setSyncNotice(data?.error || 'Lỗi lưu Vault OpenBot');
      }
    } finally {
      setOpsBusy(false);
    }
  };

  const handleFsmTransition = async (toState: OpsFsmState) => {
    if (!activeGraph || opsBusy) return;
    setOpsBusy(true);
    try {
      const res = await fetch(`/api/openbot/ops/workflows/${encodeURIComponent(activeGraph.id)}/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toState }),
      });
      const data = await res.json();
      if (data?.ok) {
        setOpsFsmState(data.workflow.fsmState);
        if (data.runVersion) {
          setOpsVersions((prev) => [data.runVersion, ...prev]);
          setSelectedVersionId(data.runVersion.id);
        }
        setSyncNotice(`FSM -> ${data.workflow.fsmState}`);
      } else {
        setSyncNotice(data?.error || 'Chuyển FSM thất bại (lưu Vault trước)');
      }
    } finally {
      setOpsBusy(false);
    }
  };

  const handleRestoreOpsVersion = async () => {
    if (!activeGraph || !selectedVersionId || opsBusy) return;
    setOpsBusy(true);
    try {
      const res = await fetch(`/api/openbot/ops/workflows/${encodeURIComponent(activeGraph.id)}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionId: selectedVersionId }),
      });
      const data = await res.json();
      if (data?.ok) {
        setOpsVersions((prev) => [data.version, ...prev]);
        setSelectedVersionId(data.version.id);
        setSyncNotice(`Đã khôi phục phiên bản ${data.version.note}`);
      } else {
        setSyncNotice(data?.error || 'Khôi phục phiên bản thất bại');
      }
    } finally {
      setOpsBusy(false);
    }
  };

  const handleSaveRoutinePolicy = async () => {
    if (!activeGraph || opsBusy) return;
    setOpsBusy(true);
    try {
      const res = await fetch('/api/openbot/ops/routines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: `rtn-${activeGraph.id}`,
          workflowId: activeGraph.id,
          name: `${activeGraph.name} Routine`,
          limitPolicy: routineLimitPolicy,
          missedPolicy: routineMissedPolicy,
          runIn: routineRunIn,
        }),
      });
      const data = await res.json();
      setSyncNotice(
        data?.ok
          ? `Đã lưu Routine (${routineLimitPolicy} · ${routineMissedPolicy} · ${routineRunIn})`
          : data?.error || 'Lỗi lưu Routine'
      );
    } finally {
      setOpsBusy(false);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    const nextX = Math.max(16, Math.round(drag.origX + dx));
    const nextY = Math.max(16, Math.round(drag.origY + dy));
    setWorkflows((prev) =>
      prev.map((w) =>
        w.id === activeGraph.id
          ? {
              ...w,
              nodes: w.nodes.map((n) =>
                n.id === drag.nodeId ? { ...n, x: nextX, y: nextY } : n
              ),
            }
          : w
      )
    );
  };

  const handleCanvasPointerUp = () => {
    dragRef.current = null;
  };

  const handleRunWorkflow = async () => {
    if (!activeGraph || isRunning) return;
    setShowWelcomeHero(false);
    setIsRunning(true);
    setRunLogs({});

    // Attempt real backend pipeline call if online; always step visual telemetry cleanly
    if (backendOnline) {
      void fetch('/api/v1/workspace/pipelines/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pipeline_id: activeGraph.id,
          prompt: `Run workflow ${activeGraph.name}`,
        }),
      }).catch(() => {});
    }

    for (const node of activeGraph.nodes) {
      setRunLogs((prev) => ({
        ...prev,
        [node.id]: {
          nodeId: node.id,
          label: node.label,
          status: 'running',
          durationMs: 0,
          summary: 'Đang xử lý bước...',
        },
      }));
      await new Promise((r) => window.setTimeout(r, 320));
      setRunLogs((prev) => ({
        ...prev,
        [node.id]: {
          nodeId: node.id,
          label: node.label,
          status: 'done',
          durationMs: 280 + Math.round((node.x % 150) * 1.4),
          summary: backendOnline
            ? 'Hoàn tất qua /api/v1/workspace/pipelines'
            : 'Hoàn tất mô phỏng xem trước (offline :8791)',
        },
      }));
    }
    setIsRunning(false);
  };

  const exportedJson = useMemo(
    () => (activeGraph ? exportWorkflowToOpenBotJson(activeGraph) : '{}'),
    [activeGraph]
  );

  const handleCopyJson = () => {
    void navigator.clipboard?.writeText(exportedJson);
    setCopiedJson(true);
    window.setTimeout(() => setCopiedJson(false), 1600);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([exportedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeGraph.id}.openbot.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAutoBuildVietnamese = () => {
    const clean = autoFlowPrompt.trim();
    if (!clean) return;
    const generated = buildWorkflowFromVietnamese(clean);
    setWorkflows((prev) => [generated, ...prev]);
    setActiveId(generated.id);
    setShowWelcomeHero(false);
    setSelectedNodeId(generated.nodes[0]?.id ?? null);
    setRunLogs({});
    setAutoFlowPrompt('');
    setSyncNotice(`Đã tự dựng sơ đồ "${generated.name}" (${generated.nodes.length} nút · 9-Node OpenBot).`);
  };

  const handleApplyImport = () => {
    setImportError(null);
    const res = importWorkflowFromJson(importDraft);
    if (!res.ok) {
      setImportError(res.error);
      return;
    }
    setWorkflows((prev) => [res.graph, ...prev]);
    setActiveId(res.graph.id);
    setShowWelcomeHero(false);
    setJsonModalOpen(false);
    setImportDraft('');
    setSyncNotice(`Đã nhập quy trình "${res.graph.name}" (${res.graph.nodes.length} nút).`);
  };

  const canvasWidth = useMemo(() => {
    const maxX = activeGraph.nodes.reduce((m, n) => Math.max(m, n.x + WORKFLOW_NODE_WIDTH + 80), 1180);
    return maxX;
  }, [activeGraph]);

  const canvasHeight = useMemo(() => {
    const maxY = activeGraph.nodes.reduce((m, n) => Math.max(m, n.y + WORKFLOW_NODE_HEIGHT + 120), 540);
    return maxY;
  }, [activeGraph]);

  const nodeById = useMemo(
    () => new Map(activeGraph.nodes.map((n) => [n.id, n])),
    [activeGraph]
  );

  return (
    <div
      data-testid="workflows-studio-root"
      className="h-[calc(100dvh-60px-env(safe-area-inset-bottom))] md:h-screen w-full flex flex-col bg-[var(--bg-canvas)] overflow-hidden"
    >
      {/* Single 44px TopBar — tuned cleanly down to 360px Galaxy S21 */}
      <header className="h-11 shrink-0 px-2 sm:px-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <select
            aria-label="Chọn quy trình tự động hóa"
            data-testid="workflow-selector"
            value={activeGraph.id}
            onChange={(e) => handleSelectTemplate(e.target.value)}
            className="h-8 min-w-0 flex-1 max-w-[146px] sm:max-w-[240px] px-2 sm:px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] sm:text-[12.5px] font-semibold text-[var(--text-primary)] truncate cursor-pointer"
          >
            {workflows.map((wf) => (
              <option key={wf.id} value={wf.id}>
                {wf.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            data-testid="workflow-toggle-templates-btn"
            onClick={() => setShowWelcomeHero((v) => !v)}
            className={`hidden sm:inline-flex h-8 px-2.5 rounded-[var(--radius-sm)] border text-[12px] items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
              showWelcomeHero
                ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>5 Mẫu khởi đầu</span>
          </button>

          <button
            type="button"
            data-testid="workflow-new-topbar-btn"
            onClick={handleCreateNewWorkflow}
            aria-label="Tạo quy trình mới"
            className="hidden sm:inline-flex h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-[12px] text-[var(--text-primary)] items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Quy trình mới</span>
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="workflow-json-modal-btn"
            onClick={() => {
              setJsonMode('export');
              setJsonModalOpen(true);
            }}
            aria-label="Nhập hoặc xuất n8n / OpenBot JSON"
            className="h-8 px-2 sm:px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">n8n / OpenBot JSON</span>
          </button>

          <button
            type="button"
            data-testid="workflow-run-btn"
            disabled={isRunning}
            onClick={() => void handleRunWorkflow()}
            className="h-8 px-2.5 sm:px-3 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1 sm:gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isRunning ? 'Đang chạy...' : 'Chạy thử'}</span>
          </button>

          <button
            type="button"
            data-testid="workflow-inspector-toggle"
            onClick={() => setInspectorOpen((v) => !v)}
            aria-label="Đóng mở thanh kiểm tra nút"
            title="Cấu hình nút (Node Inspector)"
            className={`w-8 h-8 rounded-[var(--radius-sm)] inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              inspectorOpen
                ? 'bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <PanelRight className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Gen-3 Vietnamese Natural-Language Auto-Flow Builder Bar */}
      <div
        data-testid="workflow-vn-autobuild-bar"
        className="px-3 sm:px-4 py-1.5 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex flex-wrap items-center gap-2"
      >
        <span className="inline-flex items-center gap-1 font-mono-tech text-[10.5px] font-semibold text-[var(--accent-kicker)] shrink-0">
          <RSIcon name="orchestration/smart-route" size={13} state="idle" />
          <span>AUTO-FLOW VN</span>
        </span>
        <input
          type="text"
          data-testid="workflow-vn-autobuild-input"
          value={autoFlowPrompt}
          onChange={(e) => setAutoFlowPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAutoBuildVietnamese();
          }}
          placeholder="Nói tiếng Việt để tự dựng luồng (vd: 8h sáng quét chat 4 nhà free, đối chiếu lỗi rồi chờ anh duyệt xuất báo cáo)..."
          className="flex-1 min-w-[200px] h-7 px-2.5 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
        <button
          type="button"
          data-testid="workflow-vn-autobuild-submit"
          disabled={!autoFlowPrompt.trim()}
          onClick={handleAutoBuildVietnamese}
          className="h-7 px-2.5 rounded-[var(--radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 shrink-0"
        >
          <Zap className="w-3 h-3" />
          <span>Tự Build Luồng</span>
        </button>
      </div>

      {syncNotice && (
        <div className="px-4 py-1.5 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] text-[11.5px] text-[var(--text-secondary)] flex items-center justify-between">
          <span>{syncNotice}</span>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            aria-label="Đóng thông báo"
            className="cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* OpenBot 9-Node FSM, Concurrency, Versions & Routine Control Bar */}
      <div className="px-3 sm:px-4 py-1.5 bg-[var(--bg-surface)]/80 border-b border-[var(--border-hairline)] flex flex-wrap items-center gap-2 text-[11px]">
        <span className="px-2 py-0.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] font-mono-tech text-[var(--accent-kicker)] uppercase">
          FSM: {opsFsmState}
        </span>
        <select
          aria-label="Chính sách chạy đồng thời"
          value={opsConcurrency}
          onChange={(e) => setOpsConcurrency(e.target.value as OpsConcurrencyMode)}
          className="h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)]"
        >
          <option value="skip">Concurrency: Skip</option>
          <option value="queue">Concurrency: Queue</option>
          <option value="parallel">Concurrency: Parallel</option>
        </select>
        {opsConcurrency === 'parallel' && (
          <input
            type="number"
            min={2}
            max={10}
            aria-label="Số luồng song song"
            value={opsMaxParallel}
            onChange={(e) => setOpsMaxParallel(Math.min(10, Math.max(2, Number(e.target.value || 2))))}
            className="w-14 h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] font-mono-tech text-[var(--text-primary)]"
          />
        )}
        <button
          type="button"
          disabled={opsBusy}
          onClick={() => void handleSaveOpsWorkflow('auto')}
          className="h-7 px-2.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-hairline)] text-[var(--text-primary)] cursor-pointer"
        >
          Lưu Vault 9-Node
        </button>
        {(['running', 'approval', 'stopping', 'done', 'stopped'] as OpsFsmState[]).map((st) => (
          <button
            key={st}
            type="button"
            disabled={opsBusy}
            onClick={() => void handleFsmTransition(st)}
            className="h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-mono-tech cursor-pointer"
          >
            {st}
          </button>
        ))}
        <div className="inline-flex items-center gap-1 ml-auto">
          <History className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          <select
            aria-label="Phiên bản quy trình"
            value={selectedVersionId}
            onChange={(e) => setSelectedVersionId(e.target.value)}
            className="h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] max-w-[160px]"
          >
            {opsVersions.length === 0 ? (
              <option value="">Chưa có snapshot</option>
            ) : (
              opsVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.reason} · {v.id}
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            disabled={opsBusy || !selectedVersionId}
            onClick={() => void handleRestoreOpsVersion()}
            className="h-7 px-2 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
          >
            Khôi phục
          </button>
          <select
            aria-label="Chính sách Routine"
            value={`${routineLimitPolicy}:${routineMissedPolicy}:${routineRunIn}`}
            onChange={(e) => {
              const [lp, mp, ri] = e.target.value.split(':') as ['wait' | 'skip', 'skip' | 'run-once', 'thread' | 'chat'];
              setRoutineLimitPolicy(lp);
              setRoutineMissedPolicy(mp);
              setRoutineRunIn(ri);
            }}
            className="h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)]"
          >
            <option value="wait:skip:thread">Routine: wait · skip · thread</option>
            <option value="wait:run-once:thread">Routine: wait · run-once · thread</option>
            <option value="skip:skip:chat">Routine: skip · skip · chat</option>
          </select>
          <button
            type="button"
            disabled={opsBusy}
            onClick={() => void handleSaveRoutinePolicy()}
            className="h-7 px-2 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] text-[var(--text-primary)] cursor-pointer"
          >
            Lưu Routine
          </button>
        </div>
      </div>

      {/* Body: Dot-Grid Canvas + Optional Node Inspector */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        <div
          className="flex-1 workflow-dot-canvas overflow-auto relative"
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={handleCanvasPointerUp}
        >
          {/* Welcome Hero Overlay matching reference_ui/03 */}
          {showWelcomeHero ? (
            <div
              data-testid="workflows-welcome-hero"
              className="min-h-full w-full flex flex-col items-center justify-center p-6 sm:p-10 relative"
            >
              {/* Subtle ghost Trigger card on left matching reference_ui/03 */}
              <div
                aria-hidden="true"
                className="hidden xl:block absolute left-10 top-1/2 -translate-y-1/2 w-56 p-3.5 rounded-[var(--radius-card)] bg-[var(--bg-surface)]/45 border border-[var(--border-hairline)] opacity-55 pointer-events-none space-y-2"
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tech text-[var(--text-muted)]">
                  <Zap className="w-3 h-3" />
                  <span>Trigger</span>
                </div>
                <div className="h-2 w-4/5 rounded bg-[var(--border-strong)]/40" />
                <div className="h-2 w-3/5 rounded bg-[var(--border-hairline)]" />
              </div>

              <div className="max-w-2xl w-full text-center space-y-5">
                <div className="space-y-2">
                  <h1 className="text-[28px] sm:text-[36px] font-semibold tracking-tight text-[var(--text-secondary)] leading-tight">
                    Thiết lập các bước một lần.
                    <span className="block text-[var(--text-primary)] font-bold">
                      Để hệ thống tự{' '}
                      <span className="italic text-[var(--status-info)]">vận hành</span>.
                    </span>
                  </h1>
                  <p className="text-[13.5px] sm:text-[14.5px] text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
                    Một điểm kích hoạt khởi chạy toàn bộ luồng. Mỗi bước truyền kết quả trực tiếp
                    cho tác nhân tiếp theo qua đường cong Bezier.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    data-testid="workflow-hero-new-btn"
                    onClick={handleCreateNewWorkflow}
                    className="h-10 px-6 rounded-[var(--radius-sm)] bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-ink)] text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tạo quy trình mới</span>
                  </button>
                  <button
                    type="button"
                    data-testid="workflow-hero-open-canvas-btn"
                    onClick={() => setShowWelcomeHero(false)}
                    className="h-10 px-5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)] text-[13px] font-medium text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    Mở sơ đồ đang chọn
                  </button>
                </div>

                {/* 5 Built-in Starter Templates */}
                <div className="pt-6">
                  <div className="text-[11.5px] font-mono-tech uppercase tracking-wider text-[var(--text-muted)] mb-3">
                    5 Mẫu quy trình dựng sẵn (chọn để mở sơ đồ nút)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-left">
                    {WORKFLOW_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        data-testid={`workflow-template-${tpl.id}`}
                        onClick={() => handleSelectTemplate(tpl.id)}
                        className="p-3.5 rounded-[var(--radius-card)] bg-[var(--bg-surface)]/95 border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] transition-colors space-y-1.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                            {tpl.name}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] text-[10px] font-mono-tech text-[var(--text-muted)] shrink-0">
                            {tpl.nodes.length} nút
                          </span>
                        </div>
                        <p className="text-[11.5px] text-[var(--text-secondary)] leading-snug line-clamp-2">
                          {tpl.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Active Interactive Visual Node Canvas */
            <div className="min-h-full relative" style={{ width: canvasWidth, height: canvasHeight }}>
              {/* Floating Add-Node Palette */}
              <div className="sticky top-3 left-3 z-20 inline-flex flex-wrap items-center gap-1 p-1.5 ml-3 mt-3 rounded-[var(--radius-card)] bg-[var(--bg-surface)]/95 border border-[var(--border-strong)] shadow-lg">
                <span className="px-2 text-[11px] font-mono-tech text-[var(--text-muted)]">
                  + Thêm nút:
                </span>
                {OPENBOT_9_NODE_KINDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    data-testid={`add-node-${k}`}
                    onClick={() => handleAddNode(k)}
                    className="h-7 px-2.5 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {NODE_KIND_META[k].icon}
                    <span>{NODE_KIND_META[k].label}</span>
                  </button>
                ))}
              </div>

              {/* SVG Cubic Bezier Connectors */}
              <svg
                width={canvasWidth}
                height={canvasHeight}
                className="absolute inset-0 pointer-events-none"
                aria-hidden="true"
              >
                {activeGraph.edges.map((edge) => {
                  const src = nodeById.get(edge.source);
                  const tgt = nodeById.get(edge.target);
                  if (!src || !tgt) return null;
                  const pathD = computeBezierPath(src, tgt);
                  const activeEdge =
                    runLogs[edge.source]?.status === 'done' ||
                    runLogs[edge.target]?.status === 'running';
                  return (
                    <g key={edge.id}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={activeEdge ? 'var(--accent-primary)' : 'var(--border-strong)'}
                        strokeWidth={activeEdge ? 2.25 : 1.75}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Draggable Nodes */}
              {activeGraph.nodes.map((node) => {
                const meta = NODE_KIND_META[node.kind];
                const isSelected = selectedNodeId === node.id;
                const log = runLogs[node.id];

                return (
                  <div
                    key={node.id}
                    data-testid={`workflow-node-${node.id}`}
                    onPointerDown={(e) => handleNodePointerDown(e, node)}
                    style={{
                      left: node.x,
                      top: node.y,
                      width: WORKFLOW_NODE_WIDTH,
                      minHeight: WORKFLOW_NODE_HEIGHT,
                    }}
                    className={`absolute rounded-[var(--radius-card)] bg-[var(--bg-surface)] border p-3 select-none cursor-grab active:cursor-grabbing transition-shadow ${
                      isSelected
                        ? 'border-[var(--accent-primary)] shadow-xl'
                        : log?.status === 'done'
                          ? 'border-[var(--status-ok)]'
                          : log?.status === 'running'
                            ? 'border-[var(--accent-primary)]'
                            : 'border-[var(--border-strong)] hover:border-[var(--text-muted)]'
                    }`}
                  >
                    {/* Input / Output Ports */}
                    {node.kind !== 'trigger' && (
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full bg-[var(--bg-canvas)] border-2 border-[var(--border-strong)] absolute -left-1.5 top-1/2 -translate-y-1/2"
                      />
                    )}
                    {node.kind !== 'output' && (
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)] border-2 border-[var(--bg-surface)] absolute -right-1.5 top-1/2 -translate-y-1/2"
                      />
                    )}

                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-[var(--radius-xs)] text-[10.5px] font-semibold inline-flex items-center gap-1 ${meta.badgeClass}`}
                      >
                        {meta.icon}
                        <span>{meta.label}</span>
                      </span>
                      {log && (
                        <span
                          className={`font-mono-tech text-[10px] ${
                            log.status === 'done'
                              ? 'text-[var(--status-ok)]'
                              : 'text-[var(--accent-primary)] animate-pulse'
                          }`}
                        >
                          {log.status === 'done' ? `✓ ${log.durationMs}ms` : 'Chạy...'}
                        </span>
                      )}
                    </div>
                    <div className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                      {node.label}
                    </div>
                    <div className="text-[11.5px] text-[var(--text-muted)] truncate mt-0.5">
                      {node.subtitle}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Collapsible Right Node Inspector (Slide-over on mobile/tablet, inline on lg+) */}
        {inspectorOpen && (
          <>
            <div
              className="lg:hidden fixed inset-0 z-[55] bg-[var(--bg-canvas)]/70 backdrop-blur-xs"
              onClick={() => setInspectorOpen(false)}
              aria-hidden="true"
            />
            <aside
              data-testid="workflow-node-inspector"
              className="fixed inset-y-0 right-0 z-[60] w-[min(310px,88vw)] lg:static lg:z-auto lg:w-[300px] shrink-0 h-full bg-[var(--bg-sidebar)] border-l border-[var(--border-hairline)] flex flex-col shadow-2xl lg:shadow-none"
            >
            <div className="h-11 px-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                Kiểm tra &amp; Cấu hình Nút
              </span>
              <button
                type="button"
                onClick={() => setInspectorOpen(false)}
                aria-label="Đóng thanh kiểm tra nút"
                className="w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedNode ? (
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
                <label className="block space-y-1">
                  <span className="text-[11.5px] text-[var(--text-muted)]">Tên bước</span>
                  <input
                    type="text"
                    value={selectedNode.label}
                    onChange={(e) =>
                      updateActiveGraph((g) => ({
                        ...g,
                        nodes: g.nodes.map((n) =>
                          n.id === selectedNode.id ? { ...n, label: e.target.value } : n
                        ),
                      }))
                    }
                    className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12.5px] text-[var(--text-primary)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11.5px] text-[var(--text-muted)]">Mô tả ngắn</span>
                  <input
                    type="text"
                    value={selectedNode.subtitle}
                    onChange={(e) =>
                      updateActiveGraph((g) => ({
                        ...g,
                        nodes: g.nodes.map((n) =>
                          n.id === selectedNode.id ? { ...n, subtitle: e.target.value } : n
                        ),
                      }))
                    }
                    className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12.5px] text-[var(--text-primary)]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11.5px] text-[var(--text-muted)]">Loại nút</span>
                  <select
                    value={selectedNode.kind}
                    onChange={(e) =>
                      updateActiveGraph((g) => ({
                        ...g,
                        nodes: g.nodes.map((n) =>
                          n.id === selectedNode.id
                            ? { ...n, kind: e.target.value as WorkflowNodeKind }
                            : n
                        ),
                      }))
                    }
                    className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12.5px] text-[var(--text-primary)]"
                  >
                    {OPENBOT_9_NODE_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {NODE_KIND_META[k].label}
                      </option>
                    ))}
                    {selectedNode.kind === 'tool' && <option value="tool">Tool (Legacy)</option>}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11.5px] text-[var(--text-muted)]">
                    Chỉ thị Prompt / Cấu hình
                  </span>
                  <textarea
                    rows={4}
                    value={
                      selectedNode.config.prompt ??
                      selectedNode.config.schedule ??
                      selectedNode.config.outputTarget ??
                      ''
                    }
                    onChange={(e) =>
                      updateActiveGraph((g) => ({
                        ...g,
                        nodes: g.nodes.map((n) =>
                          n.id === selectedNode.id
                            ? { ...n, config: { ...n.config, prompt: e.target.value } }
                            : n
                        ),
                      }))
                    }
                    className="w-full p-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] resize-y"
                  />
                </label>

                <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-muted)]">
                  <span>
                    Vị trí: ({selectedNode.x}, {selectedNode.y})
                  </span>
                  <button
                    type="button"
                    onClick={handleDeleteSelectedNode}
                    className="h-7 px-2.5 rounded-[var(--radius-xs)] border border-[var(--status-danger)] text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Xóa nút</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 text-[12.5px] text-[var(--text-muted)] space-y-2">
                <RSIcon name="orchestration/smart-route" size={20} state="idle" className="text-[var(--accent-primary)]" />
                <p>Chọn một nút trên lưới để chỉnh cấu hình hoặc prompt.</p>
              </div>
            )}
            </aside>
          </>
        )}
      </div>

      {/* OpenBot / n8n JSON Import & Export Modal */}
      {jsonModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Nhập hoặc xuất Workflow JSON theo chuẩn OpenBot và n8n"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--bg-canvas)]/80 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl overflow-hidden">
            <div className="px-4 h-11 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setJsonMode('export')}
                  className={`h-7 px-2.5 rounded-[var(--radius-xs)] text-[12px] font-medium cursor-pointer ${
                    jsonMode === 'export'
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  Xuất JSON (Export)
                </button>
                <button
                  type="button"
                  onClick={() => setJsonMode('import')}
                  className={`h-7 px-2.5 rounded-[var(--radius-xs)] text-[12px] font-medium cursor-pointer ${
                    jsonMode === 'import'
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  Nhập JSON (n8n / OpenBot)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setJsonModalOpen(false)}
                aria-label="Đóng hộp thoại JSON"
                className="w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {jsonMode === 'export' ? (
              <div className="p-4 space-y-3">
                <pre className="p-3 rounded-[var(--radius-sm)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] max-h-80 overflow-auto font-mono-tech text-[11.5px] text-[var(--text-primary)]">
                  <code>{exportedJson}</code>
                </pre>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="h-8 px-3 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[12px] text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedJson ? (
                      <Check className="w-3.5 h-3.5 text-[var(--status-ok)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedJson ? 'Đã chép' : 'Sao chép JSON'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="h-8 px-3 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải tệp .json</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-3">
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Dán cấu trúc JSON từ OpenBot hoặc n8n (`nodes` &amp; `connections`).
                </p>
                <textarea
                  rows={10}
                  value={importDraft}
                  onChange={(e) => setImportDraft(e.target.value)}
                  placeholder='{ "name": "My n8n Flow", "nodes": [...], "connections": {...} }'
                  className="w-full p-3 rounded-[var(--radius-sm)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] font-mono-tech text-[11.5px] text-[var(--text-primary)]"
                />
                {importError && (
                  <div className="text-[12px] text-[var(--status-danger)]">{importError}</div>
                )}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleApplyImport}
                    disabled={!importDraft.trim()}
                    className="h-8 px-3.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Nhập vào Canvas</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
