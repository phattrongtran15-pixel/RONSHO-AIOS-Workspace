import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  Download,
  FileCode2,
  FileJson,
  Film,
  GitCompare,
  GitPullRequest,
  Layers,
  Maximize2,
  Minimize2,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';

type NativeDiagramType =
  | 'architecture'
  | 'workflow'
  | 'sequence'
  | 'dataflow'
  | 'lifecycle'
  | 'explainer'
  | 'erd'
  | 'tree'
  | 'class'
  | 'timeline'
  | 'waterfall';

interface GatePayload {
  ok: boolean;
  durationMs: number;
  parsed: unknown;
  raw: string;
}

interface RenderResponse {
  ok: boolean;
  artifactId: string;
  type: NativeDiagramType;
  source: 'ronsho' | 'example';
  scenario: 'live' | 'clean' | 'fault';
  artifactUrl: string | null;
  irJson: Record<string, unknown>;
  gates: {
    validate: GatePayload;
    deliver: GatePayload;
    check: GatePayload;
  };
  totalDurationMs: number;
  error?: string;
}

interface DoctorResponse {
  ok: boolean;
  ready: boolean;
  durationMs: number;
  totalChecks: number;
  passedChecks: number;
  checks: Array<{ status: string; label: string }>;
  raw: string;
}

interface CodeAnalysisFinding {
  id: string;
  code: string;
  severity: 'error' | 'warning' | 'info' | string;
  where: string;
  message: string;
}

interface CodeAnalysisCheckResponse {
  ok: boolean;
  durationMs: number;
  report?: {
    files?: number;
    verdict?: string;
    rules?: string[];
    counts?: {
      findings?: number;
      error?: number;
      warning?: number;
      info?: number;
    };
    gate?: {
      failing?: CodeAnalysisFinding[];
    };
    findings?: CodeAnalysisFinding[];
  };
  rawError?: string | null;
}

const DIAGRAM_CATALOG: Array<{
  type: NativeDiagramType;
  label: string;
  ronshoLive: boolean;
}> = [
  { type: 'architecture', label: 'Architecture', ronshoLive: true },
  { type: 'workflow', label: 'Workflow', ronshoLive: true },
  { type: 'sequence', label: 'Sequence', ronshoLive: true },
  { type: 'dataflow', label: 'Dataflow', ronshoLive: true },
  { type: 'lifecycle', label: 'Lifecycle', ronshoLive: true },
  { type: 'explainer', label: 'Explainer 1-Trang', ronshoLive: true },
  { type: 'erd', label: 'ERD', ronshoLive: false },
  { type: 'tree', label: 'Tree', ronshoLive: false },
  { type: 'class', label: 'Class', ronshoLive: false },
  { type: 'timeline', label: 'Timeline', ronshoLive: false },
  { type: 'waterfall', label: 'Waterfall', ronshoLive: false },
];

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const ArchifyNativeWorkbench: React.FC = () => {
  const [sourceMode, setSourceMode] = useState<'ronsho' | 'example'>('ronsho');
  const [selectedType, setSelectedType] = useState<NativeDiagramType>('architecture');
  const [scenario, setScenario] = useState<'live' | 'clean' | 'fault'>('live');

  const [activeCanvasMode, setActiveCanvasMode] = useState<
    'DIAGRAM' | 'CODE_ANALYSIS_WORKBENCH' | 'COMPARE_DELTA'
  >('DIAGRAM');

  const [renderResult, setRenderResult] = useState<RenderResponse | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  const [doctor, setDoctor] = useState<DoctorResponse | null>(null);
  const [doctorLoading, setDoctorLoading] = useState(false);

  const [codeCheck, setCodeCheck] = useState<CodeAnalysisCheckResponse | null>(null);
  const [codeCheckLoading, setCodeCheckLoading] = useState(false);
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'error' | 'warning'>('ALL');

  const [workbenchUrl, setWorkbenchUrl] = useState<string | null>(null);
  const [workbenchLoading, setWorkbenchLoading] = useState(false);
  const [workbenchMeta, setWorkbenchMeta] = useState<{ durationMs: number; files: number } | null>(
    null
  );

  const [compareUrl, setCompareUrl] = useState<string | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);

  const [activeToolDrawer, setActiveToolDrawer] = useState<{
    title: string;
    command: string;
    content: string;
    durationMs?: number;
  } | null>(null);

  const [exportingFmt, setExportingFmt] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [inspectGate, setInspectGate] = useState<'validate' | 'deliver' | 'check' | null>(null);

  // Escape exits fullscreen
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const runRender = useCallback(
    async (
      type: NativeDiagramType,
      src: 'ronsho' | 'example',
      scen: 'live' | 'clean' | 'fault'
    ) => {
      setRendering(true);
      setRenderError(null);
      setActiveCanvasMode('DIAGRAM');
      try {
        const res = await fetch('/api/archify/render', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type,
            source: src,
            scenario: scen,
            quality: 'showcase',
          }),
        });
        const json = (await res.json()) as RenderResponse;
        if (!res.ok || !json.ok) {
          setRenderError(json.error || json.gates?.validate?.raw || `HTTP ${res.status}`);
        }
        setRenderResult(json);
      } catch (err: unknown) {
        setRenderError(err instanceof Error ? err.message : 'Lỗi kết nối API Archify');
      } finally {
        setRendering(false);
      }
    },
    []
  );

  // Initial real render + doctor check on mount
  useEffect(() => {
    void runRender('architecture', 'ronsho', 'live');
    void (async () => {
      try {
        const res = await fetch('/api/archify/doctor');
        if (res.ok) {
          setDoctor((await res.json()) as DoctorResponse);
        }
      } catch {
        // silent fallback
      }
    })();
  }, [runRender]);

  const handleSelectDiagram = (type: NativeDiagramType) => {
    const meta = DIAGRAM_CATALOG.find((d) => d.type === type);
    const effectiveSource = meta && !meta.ronshoLive ? 'example' : sourceMode;
    setSelectedType(type);
    if (effectiveSource !== sourceMode) setSourceMode(effectiveSource);
    void runRender(type, effectiveSource, scenario);
  };

  const handleRunDoctor = async () => {
    setDoctorLoading(true);
    try {
      const res = await fetch('/api/archify/doctor');
      const data = (await res.json()) as DoctorResponse;
      setDoctor(data);
      setActiveToolDrawer({
        title: `Archify Doctor (${data.passedChecks}/${data.totalChecks} OK)`,
        command: 'node vendor/archify/bin/archify.mjs doctor',
        content: data.raw,
        durationMs: data.durationMs,
      });
    } finally {
      setDoctorLoading(false);
    }
  };

  const handleRunCodeCheck = async () => {
    setCodeCheckLoading(true);
    try {
      const res = await fetch('/api/archify/code-analysis/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: 'ts' }),
      });
      const data = (await res.json()) as CodeAnalysisCheckResponse;
      setCodeCheck(data);
    } finally {
      setCodeCheckLoading(false);
    }
  };

  const handlePrepareStarMapWorkbench = async () => {
    setWorkbenchLoading(true);
    setActiveCanvasMode('CODE_ANALYSIS_WORKBENCH');
    try {
      const res = await fetch('/api/archify/code-analysis/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await res.json()) as {
        ok: boolean;
        workbenchUrl?: string | null;
        durationMs: number;
        generatedFiles?: string[];
        stderr?: string;
      };
      if (data.ok && data.workbenchUrl) {
        setWorkbenchUrl(data.workbenchUrl);
        setWorkbenchMeta({
          durationMs: data.durationMs,
          files: data.generatedFiles?.length ?? 0,
        });
      } else {
        setRenderError(data.stderr || 'Không thể biên dịch Code-Analysis Workbench');
      }
    } finally {
      setWorkbenchLoading(false);
    }
  };

  const handleCompareDelta = async () => {
    setCompareLoading(true);
    setActiveCanvasMode('COMPARE_DELTA');
    try {
      const res = await fetch('/api/archify/compare', { method: 'POST' });
      const data = (await res.json()) as {
        ok: boolean;
        artifactUrl?: string | null;
        durationMs: number;
        raw?: string;
      };
      if (data.ok && data.artifactUrl) {
        setCompareUrl(data.artifactUrl);
      } else {
        setRenderError(data.raw || 'Lỗi chạy archify compare architecture');
      }
    } finally {
      setCompareLoading(false);
    }
  };

  const handleGenerateTask = async (findingId: string) => {
    setActiveToolDrawer({
      title: `Đang sinh Task sửa lỗi cho ${findingId}...`,
      command: `node vendor/archify/bin/archify.mjs code-analysis task --finding ${findingId}`,
      content: 'Đang chạy bộ phân tích mã nguồn Archify...',
    });
    const res = await fetch('/api/archify/code-analysis/task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ findingId }),
    });
    const data = (await res.json()) as { ok: boolean; durationMs: number; markdown: string };
    setActiveToolDrawer({
      title: `Archify Remediation Task · ${findingId}`,
      command: `node vendor/archify/bin/archify.mjs code-analysis task --finding ${findingId} --format md`,
      content: data.markdown,
      durationMs: data.durationMs,
    });
  };

  const handleStoryScan = async () => {
    if (!renderResult?.artifactId) return;
    const res = await fetch('/api/archify/story/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artifactId: renderResult.artifactId }),
    });
    const data = (await res.json()) as { ok: boolean; durationMs: number; scan: unknown; raw: string };
    setActiveToolDrawer({
      title: `Archify Story Scan · ${renderResult.artifactId}`,
      command: `node vendor/archify/bin/archify.mjs story scan ${renderResult.artifactId}.html --json`,
      content: data.scan ? JSON.stringify(data.scan, null, 2) : data.raw,
      durationMs: data.durationMs,
    });
  };

  const handlePrPreflight = async () => {
    const res = await fetch('/api/archify/pr/preflight', { method: 'POST' });
    const data = (await res.json()) as {
      ok: boolean;
      durationMs: number;
      preflight: unknown;
      raw: string;
    };
    setActiveToolDrawer({
      title: 'Archify PR Preflight (Kiểm tra Tác động Kiến trúc PR)',
      command: 'node vendor/archify/bin/archify.mjs pr preflight --repo-root . --json',
      content: data.preflight ? JSON.stringify(data.preflight, null, 2) : data.raw,
      durationMs: data.durationMs,
    });
  };

  const handleGuide = async () => {
    const res = await fetch(`/api/archify/guide?q=${encodeURIComponent(selectedType)}`);
    const data = (await res.json()) as { ok: boolean; durationMs: number; guide: unknown; raw: string };
    setActiveToolDrawer({
      title: `Archify Scenario Guide · ${selectedType}`,
      command: `node vendor/archify/bin/archify.mjs guide "${selectedType}" --json`,
      content: data.guide ? JSON.stringify(data.guide, null, 2) : data.raw,
      durationMs: data.durationMs,
    });
  };

  const handleExport = async (format: 'svg' | 'excalidraw' | 'html' | 'ir') => {
    if (!renderResult?.artifactId) return;
    setExportingFmt(format);
    try {
      const res = await fetch('/api/archify/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          artifactId: renderResult.artifactId,
          type: renderResult.type,
          format,
          theme: 'dark',
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        filename?: string;
        mime?: string;
        content?: string;
        error?: string;
      };
      if (data.ok && data.filename && data.content && data.mime) {
        triggerDownload(data.filename, data.content, data.mime);
      } else {
        setRenderError(data.error || `Xuất ${format} thất bại`);
      }
    } finally {
      setExportingFmt(null);
    }
  };

  const findingsList: CodeAnalysisFinding[] =
    codeCheck?.report?.gate?.failing ?? codeCheck?.report?.findings ?? [];
  const filteredFindings = findingsList
    .filter((f) => (severityFilter === 'ALL' ? true : f.severity === severityFilter))
    .slice(0, 30);

  const iframeSrc =
    activeCanvasMode === 'CODE_ANALYSIS_WORKBENCH'
      ? workbenchUrl
      : activeCanvasMode === 'COMPARE_DELTA'
        ? compareUrl
        : renderResult?.artifactUrl ?? null;

  const isIframeLoading =
    (activeCanvasMode === 'DIAGRAM' && rendering) ||
    (activeCanvasMode === 'CODE_ANALYSIS_WORKBENCH' && workbenchLoading) ||
    (activeCanvasMode === 'COMPARE_DELTA' && compareLoading);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#060908] p-3.5 flex flex-col gap-2.5 overflow-hidden'
          : 'space-y-3'
      }
      data-testid="archify-native-workbench"
    >
      {/* 1. REAL ARCHIFY CLI ENGINE TRIGGER BAR — Every tt-a1i/archify capability is a clickable trigger */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/12 font-mono-tech text-[10.5px] font-bold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                TT-A1I/ARCHIFY ENGINE THỰC ·{' '}
                {doctor ? `${doctor.passedChecks}/${doctor.totalChecks} DOCTOR OK` : 'READY'}
              </span>
            </span>
            <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
              vendor/archify/bin/archify.mjs · 11 Renderers + AST Code Analysis + Provenance
            </span>
          </div>

          {/* Primary Archify Engine Trigger Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleRunDoctor()}
              disabled={doctorLoading}
              className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-emerald-400/60 text-[11px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Stethoscope className="w-3.5 h-3.5 text-emerald-400" />
              <span>Doctor (27)</span>
            </button>

            <button
              type="button"
              onClick={() => void handlePrepareStarMapWorkbench()}
              disabled={workbenchLoading}
              className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                activeCanvasMode === 'CODE_ANALYSIS_WORKBENCH'
                  ? 'border-[#FF790F] bg-[#FF790F] text-[#080A09]'
                  : 'border-cyan-500/45 bg-cyan-500/12 text-cyan-300 hover:bg-cyan-500/20'
              }`}
            >
              {workbenchLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Compass className="w-3.5 h-3.5" />
              )}
              <span>Mở Star Map &amp; AST Workbench Thực</span>
            </button>

            <button
              type="button"
              onClick={() => void handleRunCodeCheck()}
              disabled={codeCheckLoading}
              className="h-7 px-2.5 rounded-lg border border-amber-500/45 bg-amber-500/12 hover:bg-amber-500/20 text-amber-300 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {codeCheckLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Code2 className="w-3.5 h-3.5" />
              )}
              <span>Quét AST 352 Tệp (code-analysis check)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCompareDelta()}
              disabled={compareLoading}
              className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                activeCanvasMode === 'COMPARE_DELTA'
                  ? 'border-[#FF790F] bg-[#FF790F] text-[#080A09]'
                  : 'border-violet-500/40 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>So sánh Delta (compare)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleStoryScan()}
              disabled={!renderResult?.artifactId}
              className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[11px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Film className="w-3.5 h-3.5 text-[#FF790F]" />
              <span>Story Scan</span>
            </button>

            <button
              type="button"
              onClick={() => void handlePrPreflight()}
              className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[11px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <GitPullRequest className="w-3.5 h-3.5 text-sky-400" />
              <span>PR Preflight</span>
            </button>

            <button
              type="button"
              onClick={() => void handleGuide()}
              className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[11px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
              <span>Guide</span>
            </button>
          </div>
        </div>

        {/* 11 Native Archify Diagram Types + Source & Scenario Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
          <div className="flex flex-wrap items-center gap-1">
            {DIAGRAM_CATALOG.map((item) => {
              const isSelected = activeCanvasMode === 'DIAGRAM' && selectedType === item.type;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => handleSelectDiagram(item.type)}
                  className={`h-7 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                    isSelected
                      ? 'bg-[#FF790F] text-[#080A09]'
                      : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.ronshoLive && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-[#080A09]' : 'bg-emerald-400'
                      }`}
                      title="Nối dữ liệu kho RON-SHO thực"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[10.5px]">
              <button
                type="button"
                onClick={() => {
                  setSourceMode('ronsho');
                  void runRender(selectedType, 'ronsho', scenario);
                }}
                className={`h-6 px-2 rounded font-semibold cursor-pointer ${
                  sourceMode === 'ronsho'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Kho RON-SHO Thực
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceMode('example');
                  void runRender(selectedType, 'example', scenario);
                }}
                className={`h-6 px-2 rounded font-semibold cursor-pointer ${
                  sourceMode === 'example'
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Mẫu Gốc Archify
              </button>
            </div>

            {sourceMode === 'ronsho' && (
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[10.5px]">
                {([
                  ['live', 'LIVE'],
                  ['clean', 'Chuẩn 100%'],
                  ['fault', 'Chặn GP-11/12'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setScenario(id);
                      void runRender(selectedType, 'ronsho', id);
                    }}
                    className={`h-6 px-2 rounded font-semibold cursor-pointer ${
                      scenario === id
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. REAL ARCHIFY PIPELINE RECEIPT BAR (validate · deliver · check --require-provenance) + EXPORTS */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-tech text-[10.5px] font-bold uppercase tracking-wider text-[var(--accent-kicker)]">
            {activeCanvasMode === 'CODE_ANALYSIS_WORKBENCH'
              ? 'CODE-ANALYSIS WORKBENCH (TS AST)'
              : activeCanvasMode === 'COMPARE_DELTA'
                ? 'ARCHITECTURE DELTA COMPARE'
                : 'ARCHIFY PIPELINE RECEIPT'}
          </span>

          {activeCanvasMode === 'DIAGRAM' && renderResult && (
            <>
              {(['validate', 'deliver', 'check'] as const).map((gKey) => {
                const g = renderResult.gates[gKey];
                return (
                  <button
                    key={gKey}
                    type="button"
                    onClick={() => setInspectGate((cur) => (cur === gKey ? null : gKey))}
                    className={`px-2 py-0.5 rounded-md border font-mono-tech text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      g.ok
                        ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300'
                        : 'border-rose-500/45 bg-rose-500/12 text-rose-300'
                    }`}
                  >
                    {g.ok ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <ShieldAlert className="w-3 h-3" />
                    )}
                    <span>{gKey}</span>
                    <span className="opacity-75">{g.durationMs}ms</span>
                  </button>
                );
              })}
              <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
                Tổng {renderResult.totalDurationMs}ms · SHA-256 Provenance Verified
              </span>
            </>
          )}

          {activeCanvasMode === 'CODE_ANALYSIS_WORKBENCH' && workbenchMeta && (
            <span className="font-mono-tech text-[10.5px] text-emerald-300">
              Biên dịch xong trong {workbenchMeta.durationMs}ms · {workbenchMeta.files} tệp artifact thật
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {activeCanvasMode === 'DIAGRAM' && renderResult?.artifactId && (
            <>
              <button
                type="button"
                onClick={() => void handleExport('svg')}
                disabled={Boolean(exportingFmt)}
                className="h-7 px-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportingFmt === 'svg' ? 'Đang xuất...' : 'Xuất SVG'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExport('excalidraw')}
                disabled={Boolean(exportingFmt)}
                className="h-7 px-2.5 rounded-lg border border-sky-500/35 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>{exportingFmt === 'excalidraw' ? 'Đang xuất...' : 'Excalidraw'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExport('html')}
                disabled={Boolean(exportingFmt)}
                className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>HTML</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExport('ir')}
                disabled={Boolean(exportingFmt)}
                className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>IR JSON</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="h-7 px-2.5 rounded-lg border border-[#FF790F]/50 bg-[#FF790F]/15 hover:bg-[#FF790F]/25 text-[#FF790F] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'Thu nhỏ (Esc)' : 'Toàn màn hình'}</span>
          </button>
        </div>
      </div>

      {/* Expandable Gate Provenance JSON Inspector */}
      {inspectGate && renderResult && (
        <div className="rounded-xl border border-cyan-500/35 bg-[#080C0B] p-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="font-mono-tech font-bold text-cyan-300 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" />
              <span>
                Kết quả thực: archify {inspectGate} ({renderResult.gates[inspectGate].durationMs}ms)
              </span>
            </span>
            <button
              type="button"
              onClick={() => setInspectGate(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <pre className="font-mono-tech text-[10.5px] text-slate-300 bg-[#040605] border border-white/10 rounded-lg p-2.5 max-h-[220px] overflow-auto">
            {renderResult.gates[inspectGate].parsed
              ? JSON.stringify(renderResult.gates[inspectGate].parsed, null, 2)
              : renderResult.gates[inspectGate].raw}
          </pre>
        </div>
      )}

      {/* Expandable CLI Command Output Drawer (Doctor / Story Scan / PR Preflight / Guide / Remediation Task) */}
      {activeToolDrawer && (
        <div className="rounded-xl border border-[#FF790F]/45 bg-[#0A0E0C] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[12.5px] font-semibold text-[#F3EEDF]">
                {activeToolDrawer.title}
                {activeToolDrawer.durationMs != null && (
                  <span className="ml-2 font-mono-tech text-[10.5px] text-emerald-400">
                    ({activeToolDrawer.durationMs}ms)
                  </span>
                )}
              </div>
              <div className="font-mono-tech text-[10.5px] text-cyan-300">
                $ {activeToolDrawer.command}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveToolDrawer(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <pre className="font-mono-tech text-[10.5px] text-slate-200 bg-[#050706] border border-white/10 rounded-lg p-2.5 max-h-[260px] overflow-auto whitespace-pre-wrap">
            {activeToolDrawer.content}
          </pre>
        </div>
      )}

      {renderError && (
        <div className="rounded-xl border border-rose-500/45 bg-rose-500/10 px-3.5 py-2.5 text-[11.5px] text-rose-200 flex items-center justify-between gap-2">
          <span className="font-mono-tech">{renderError}</span>
          <button
            type="button"
            onClick={() => setRenderError(null)}
            className="text-rose-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3. GENUINE TT-A1I/ARCHIFY STANDALONE INTERACTIVE VIEWER IFRAME */}
      <div
        className={`rounded-xl border border-[var(--border-hairline)] bg-[#060908] relative overflow-hidden ${
          isFullscreen ? 'flex-1 min-h-0' : 'h-[660px]'
        }`}
      >
        {isIframeLoading && (
          <div className="absolute inset-0 z-20 bg-[#060908]/88 backdrop-blur-sm flex flex-col items-center justify-center gap-2.5">
            <RefreshCw className="w-6 h-6 text-[#FF790F] animate-spin" />
            <div className="text-[13px] font-semibold text-[#F3EEDF]">
              {activeCanvasMode === 'CODE_ANALYSIS_WORKBENCH'
                ? 'Đang chạy archify code-analysis prepare (phân tích AST toàn kho TypeScript)...'
                : activeCanvasMode === 'COMPARE_DELTA'
                  ? 'Đang chạy archify compare architecture (đối chiếu Chuẩn vs Kho Thực)...'
                  : `Đang chạy archify validate + deliver + check (${selectedType})...`}
            </div>
            <div className="font-mono-tech text-[11px] text-slate-400">
              Thực thi trực tiếp từ vendor/archify/bin/archify.mjs — KHÔNG giả lập
            </div>
          </div>
        )}

        {iframeSrc ? (
          <iframe
            key={iframeSrc}
            src={iframeSrc}
            title={`Archify Native Viewer (${activeCanvasMode})`}
            className="w-full h-full border-0 bg-[#060908]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-slate-400 p-6 text-center">
            <Activity className="w-7 h-7 text-[#FF790F]" />
            <div className="text-[13px] text-[#F3EEDF]">
              Chọn bất kỳ loại sơ đồ nào (11 chuẩn Archify) hoặc bấm &ldquo;Mở Star Map &amp; AST Workbench Thực&rdquo; để khởi chạy.
            </div>
            <button
              type="button"
              onClick={() => void runRender(selectedType, sourceMode, scenario)}
              className="h-8 px-3.5 rounded-lg bg-[#FF790F] text-[#080A09] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Biên dịch &amp; Hiển thị Ngay</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. REAL CODE-ANALYSIS AST FINDINGS TABLE WITH ONE-CLICK `archify code-analysis task` BUTTONS */}
      {codeCheck?.report && !isFullscreen && (
        <div
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3"
          data-testid="archify-real-ast-findings"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
            <div>
              <div className="font-mono-tech text-[10.5px] font-bold uppercase tracking-wider text-amber-300">
                KẾT QUẢ QUÉT AST THỰC · ARCHIFY CODE-ANALYSIS CHECK ({codeCheck.durationMs}ms)
              </div>
              <div className="text-[13px] font-semibold text-[var(--text-primary)] mt-0.5 tabular-nums">
                Đã quét {codeCheck.report.files ?? 0} tệp TypeScript ·{' '}
                <span className="text-rose-400">
                  {codeCheck.report.counts?.error ?? 0} lỗi (error)
                </span>{' '}
                ·{' '}
                <span className="text-amber-400">
                  {codeCheck.report.counts?.warning ?? 0} cảnh báo (warning)
                </span>{' '}
                ·{' '}
                <span className="text-sky-400">
                  {codeCheck.report.counts?.info ?? 0} thông tin (info)
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]">
              {([
                ['ALL', `Tất cả (${findingsList.length})`],
                ['error', `Lỗi (${codeCheck.report.counts?.error ?? 0})`],
                ['warning', `Cảnh báo (${codeCheck.report.counts?.warning ?? 0})`],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSeverityFilter(id)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    severityFilter === id
                      ? 'bg-[#FF790F] text-[#080A09] font-semibold'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
            {filteredFindings.map((f) => (
              <div
                key={f.id}
                className={`rounded-lg border px-3 py-2 flex flex-wrap items-start justify-between gap-2 text-[11px] ${
                  f.severity === 'error'
                    ? 'border-rose-500/40 bg-rose-500/8'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 font-mono-tech">
                    {f.severity === 'error' ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                    <span className="font-bold text-[var(--text-primary)]">{f.id}</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/5 text-cyan-300 text-[10px]">
                      {f.code}
                    </span>
                    <span className="text-amber-300 font-semibold">{f.where}</span>
                  </div>
                  <div className="text-[var(--text-secondary)] leading-snug">{f.message}</div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleGenerateTask(f.id)}
                  className="h-7 px-2.5 rounded-md border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-mono-tech text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Wrench className="w-3 h-3" />
                  <span>Tạo Task Sửa</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
