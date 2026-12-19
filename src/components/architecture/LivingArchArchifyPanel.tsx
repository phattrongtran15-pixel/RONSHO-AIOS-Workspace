import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Database,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { AutomationControlSnapshot, LiveArchifyAuditReport } from './archifyLiveEngine';
import type { LivingArchCatalogInput, LivingArchRepoModel } from './livingArchRepoModel';
import { ArchifyStudioCanvas } from './ArchifyStudioCanvas';
import { ArchifyDiagnosisStarMap } from './ArchifyDiagnosisStarMap';
import { ArchifyNativeWorkbench } from './ArchifyNativeWorkbench';

interface LivingArchArchifyPanelProps {
  catalog: LivingArchCatalogInput;
  model: LivingArchRepoModel;
  automation: AutomationControlSnapshot | null;
  audit: LiveArchifyAuditReport;
  onJumpFolder: (folderName: string) => void;
  onResyncAll: () => Promise<void>;
}

type ArchifySubView =
  | 'NATIVE_ENGINE'
  | 'STUDIO'
  | 'STAR_MAP'
  | 'ROUTES'
  | 'RULES'
  | 'GP07_LEDGER'
  | 'HOOKS_RUNTIME';

export const LivingArchArchifyPanel: React.FC<LivingArchArchifyPanelProps> = ({
  catalog,
  model,
  automation,
  audit,
  onJumpFolder,
  onResyncAll,
}) => {
  const [subView, setSubView] = useState<ArchifySubView>('NATIVE_ENGINE');
  const [ruleFilter, setRuleFilter] = useState<'ALL' | 'ISSUES' | 'PASS'>('ALL');
  const [routeFilter, setRouteFilter] = useState<'ALL' | 'FAIL' | 'WARN' | 'PASS'>('ALL');
  const [verdictFilter, setVerdictFilter] = useState<'ALL' | 'PASS' | 'FAIL'>('ALL');
  const [selectedRouteCode, setSelectedRouteCode] = useState<string>(
    audit.routeAudits.find((r) => r.overallStatus === 'FAIL')?.routeCode ??
      audit.routeAudits[0]?.routeCode ??
      ''
  );
  const [runningAudit, setRunningAudit] = useState(false);
  const [lastRunMeta, setLastRunMeta] = useState<{ at: string; durationMs: number } | null>(null);

  const visibleRules = useMemo(
    () =>
      audit.rules.filter((r) => {
        if (ruleFilter === 'PASS') return r.status === 'PASS';
        if (ruleFilter === 'ISSUES') return r.status !== 'PASS';
        return true;
      }),
    [audit.rules, ruleFilter]
  );

  const visibleRoutes = useMemo(
    () =>
      audit.routeAudits.filter((r) =>
        routeFilter === 'ALL' ? true : r.overallStatus === routeFilter
      ),
    [audit.routeAudits, routeFilter]
  );

  const activeRoute = useMemo(
    () =>
      visibleRoutes.find((r) => r.routeCode === selectedRouteCode) ??
      visibleRoutes[0] ??
      audit.routeAudits[0] ??
      null,
    [visibleRoutes, selectedRouteCode, audit.routeAudits]
  );

  const visibleVerifications = useMemo(
    () =>
      audit.recentVerifications.filter((v) =>
        verdictFilter === 'ALL' ? true : v.verdict === verdictFilter
      ),
    [audit.recentVerifications, verdictFilter]
  );

  const handleRunLiveVerification = async () => {
    setRunningAudit(true);
    const t0 = performance.now();
    await onResyncAll();
    const dt = Math.max(1, Math.round(performance.now() - t0));
    setLastRunMeta({
      at: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
      durationMs: dt,
    });
    setRunningAudit(false);
  };

  return (
    <div className="space-y-3" data-testid="living-arch-archify-panel">
      {/* Live Repo Provenance + Action Bar */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Phân khu Kiểm định Archify Thực"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11.5px]"
          >
            {([
              ['NATIVE_ENGINE', 'Archify Engine Thực (11 Chuẩn · AST · Delta)'],
              ['STUDIO', 'Story & Route Studio'],
              ['STAR_MAP', 'Bản đồ Sao 33 Thư mục'],
              ['ROUTES', `14 Tuyến SSOT (${audit.routeAudits.length})`],
              ['RULES', `Quy tắc (${audit.rules.length})`],
              ['GP07_LEDGER', `Biên lai GP-07 (${audit.recentVerifications.length})`],
              ['HOOKS_RUNTIME', `Hook 5 Trạm`],
            ] as Array<[ArchifySubView, string]>).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={subView === id}
                onClick={() => setSubView(id)}
                className={`h-7 px-2.5 rounded-md font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  subView === id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 font-mono-tech text-[10.5px] font-semibold text-emerald-400">
            <Database className="w-3 h-3" />
            <span>DỮ LIỆU KHO THỰC · {audit.dataSources.join(' + ')}</span>
          </span>
          <button
            type="button"
            onClick={() => void handleRunLiveVerification()}
            disabled={runningAudit}
            className="h-7 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {runningAudit ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>{runningAudit ? 'Đang chạy kiểm định...' : 'Chạy Kiểm định Thực'}</span>
          </button>
        </div>
      </div>

      {/* Live Executive Audit Conclusion Strip (Real numbers from 3 JSON files) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
          <div className="text-[10.5px] text-[var(--text-muted)]">Quy tắc Kiến trúc (Archify)</div>
          <div className="mt-0.5 font-mono-tech text-[16px] font-bold text-[var(--text-primary)] tabular-nums">
            <span className="text-emerald-400">{audit.summary.rulesPass} đạt</span> ·{' '}
            <span className="text-amber-400">{audit.summary.rulesWarn} cảnh báo</span> ·{' '}
            <span className="text-rose-400">{audit.summary.rulesFail} lỗi</span>
          </div>
          <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5">
            Đo trên 2.115 tài sản, 10 lõi &amp; 6 cụm 5-Trụ
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
          <div className="text-[10.5px] text-[var(--text-muted)]">14 Tuyến Vận hành SSOT</div>
          <div className="mt-0.5 font-mono-tech text-[16px] font-bold text-[var(--text-primary)] tabular-nums">
            <span className="text-emerald-400">{audit.summary.routesPass} OK</span> ·{' '}
            <span className="text-amber-400">{audit.summary.routesWarn} cảnh báo</span> ·{' '}
            <span className="text-rose-400">{audit.summary.routesFail} lỗi</span>
          </div>
          <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5">
            {audit.summary.tasksError} tác vụ Windows exit≠0 · {audit.summary.daemonsOnline}/{audit.summary.daemonsTotal} Daemon 200
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
          <div className="text-[10.5px] text-[var(--text-muted)]">Kiểm định Chéo GP-07 (AIOS.db)</div>
          <div className="mt-0.5 font-mono-tech text-[16px] font-bold text-[var(--text-primary)] tabular-nums">
            <span className="text-emerald-400">{audit.summary.verificationPass} PASS</span> /{' '}
            <span className="text-rose-400">{audit.summary.verificationFail} FAIL</span>
          </div>
          <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5">
            Tổng {audit.summary.verificationTotal} biên lai SHA-256 (CODEX / GOOSE)
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
          <div className="text-[10.5px] text-[var(--text-muted)]">Giám sát Worker &amp; Proactive Audit</div>
          <div className="mt-0.5 font-mono-tech text-[16px] font-bold text-amber-400 tabular-nums">
            {audit.summary.workersActive}/{audit.summary.workersTotal} Worker OK
          </div>
          <div className="text-[10.5px] text-[var(--text-secondary)] mt-0.5 truncate">
            {lastRunMeta
              ? `Vừa đồng bộ thực lúc ${lastRunMeta.at} (${lastRunMeta.durationMs}ms)`
              : `${audit.degradedWorkers.length} lease quá hạn · ${audit.proactiveFindings.length} cảnh báo Audit`}
          </div>
        </div>
      </div>

      {/* VIEW 0: FULL REAL TT-A1I/ARCHIFY ENGINE (11 Renderers, Code-Analysis AST Workbench, Compare Delta, Exports) */}
      {subView === 'NATIVE_ENGINE' && <ArchifyNativeWorkbench />}

      {/* VIEW 0A: ARCHIFY STUDIO (Interactive Zones + Story Mode + Conclusion First + 4-Gate + HTML Export) */}
      {subView === 'STUDIO' && (
        <ArchifyStudioCanvas
          catalog={catalog}
          repoModel={model}
          audit={audit}
          automation={automation}
          onJumpFolder={onJumpFolder}
        />
      )}

      {/* VIEW 0B: ARCHIFY ARCHITECTURE DIAGNOSIS — DEPENDENCY STAR MAP */}
      {subView === 'STAR_MAP' && (
        <ArchifyDiagnosisStarMap
          repoModel={model}
          audit={audit}
          onJumpFolder={onJumpFolder}
        />
      )}

      {/* VIEW 1: 14 REAL SSOT AUTOMATION ROUTE PIPELINES */}
      {subView === 'ROUTES' && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
            <div>
              <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Kiểm định 14 Tuyến Vận hành Thực (AUTOMATION_ROUTING_REGISTRY + Windows Tasks + Core Blocks)
              </h3>
              <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                Mỗi tuyến được đối chiếu trực tiếp từ <code>automation_control_latest.json</code> qua chuỗi Mô-đun lõi <code>B01–B10</code>, lệnh thực thi thực và mã thoát <code>LastResult</code> của tác vụ định kỳ.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]">
              {([
                ['ALL', `Tất cả (${audit.routeAudits.length})`],
                ['FAIL', `Có lỗi (${audit.summary.routesFail})`],
                ['WARN', `Cảnh báo (${audit.summary.routesWarn})`],
                ['PASS', `Đạt chuẩn (${audit.summary.routesPass})`],
              ] as Array<['ALL' | 'FAIL' | 'WARN' | 'PASS', string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRouteFilter(id)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer whitespace-nowrap ${
                    routeFilter === id
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Left: 14 Real Route Cards */}
            <div className="lg:col-span-5 space-y-2 max-h-[560px] overflow-y-auto pr-1">
              {visibleRoutes.map((route) => {
                const isSel = activeRoute?.routeCode === route.routeCode;
                const statusBadge =
                  route.overallStatus === 'PASS'
                    ? 'text-emerald-400 bg-emerald-500/12 border-emerald-500/30'
                    : route.overallStatus === 'FAIL'
                      ? 'text-rose-400 bg-rose-500/12 border-rose-500/30'
                      : 'text-amber-400 bg-amber-500/12 border-amber-500/30';

                return (
                  <button
                    key={route.routeCode}
                    type="button"
                    onClick={() => setSelectedRouteCode(route.routeCode)}
                    className={`w-full text-left rounded-lg border p-2.5 transition-colors cursor-pointer ${
                      isSel
                        ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 hover:bg-[var(--bg-hover)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono-tech">
                      <span className="font-bold text-[var(--text-primary)] truncate">
                        {route.routeCode}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded border font-bold shrink-0 ${statusBadge}`}>
                        {route.overallStatus}
                      </span>
                    </div>
                    <div className="text-[12px] font-semibold text-[var(--text-primary)] mt-1 leading-snug">
                      {route.nameVi}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                      <span className="px-1.5 py-0.5 rounded bg-white/5 text-sky-300">
                        {route.triggerType}
                      </span>
                      <span>Chuỗi: {route.hops.map((h) => h.blockId).join(' → ')}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Active Route Real Hop-by-Hop Audit Trace */}
            {activeRoute && (
              <div className="lg:col-span-7 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
                  <div>
                    <div className="flex items-center gap-2 font-mono-tech text-[11px]">
                      <span className="font-bold text-[var(--accent-kicker)]">
                        {activeRoute.routeCode}
                      </span>
                      <span className="text-[var(--text-muted)]">·</span>
                      <span className="text-[var(--text-secondary)]">
                        Khối chủ quản: {activeRoute.ownerBlock} · {activeRoute.triggerType}
                      </span>
                    </div>
                    <h4 className="text-[13.5px] font-semibold text-[var(--text-primary)] mt-0.5">
                      {activeRoute.nameVi}
                    </h4>
                    <p className="text-[11.5px] text-[var(--text-secondary)] mt-1">
                      {activeRoute.summary}
                    </p>
                  </div>
                </div>

                {/* Verdict Banner */}
                <div
                  className={`rounded-lg border px-3 py-2 text-[11.5px] flex items-start gap-2 ${
                    activeRoute.overallStatus === 'PASS'
                      ? 'border-emerald-500/35 bg-emerald-500/8 text-emerald-300'
                      : activeRoute.overallStatus === 'FAIL'
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                        : 'border-amber-500/35 bg-amber-500/8 text-amber-300'
                  }`}
                >
                  {activeRoute.overallStatus === 'PASS' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : activeRoute.overallStatus === 'FAIL' ? (
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold">Kết luận kiểm định tuyến: {activeRoute.verdictReason}</div>
                    {activeRoute.runtimeNote && (
                      <div className="text-[11px] opacity-85 mt-0.5">{activeRoute.runtimeNote}</div>
                    )}
                  </div>
                </div>

                {/* Real Dispatch CLI Command */}
                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                    Lệnh thực thi chuẩn trong kho (Dispatch Command)
                  </div>
                  <div className="flex items-center gap-2 font-mono-tech text-[11px] text-cyan-300 overflow-x-auto">
                    <Terminal className="w-3.5 h-3.5 shrink-0 text-[var(--accent-kicker)]" />
                    <code className="whitespace-nowrap">{activeRoute.dispatchCommand}</code>
                  </div>
                </div>

                {/* Hop-by-hop Core Block Chain Verification */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    Chuỗi chặng Mô-đun Lõi ({activeRoute.hops.length} chặng đối chiếu trên danh mục kho):
                  </div>
                  {activeRoute.hops.map((hop) => {
                    const stCol =
                      hop.contractStatus === 'PASS'
                        ? 'text-emerald-400'
                        : hop.contractStatus === 'FAIL'
                          ? 'text-rose-400'
                          : 'text-amber-400';
                    return (
                      <div
                        key={`${activeRoute.routeCode}-${hop.step}-${hop.blockId}`}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[11.5px]">
                            <span className="font-mono-tech text-[10.5px] font-bold text-[var(--accent-kicker)]">
                              Chặng {hop.step}
                            </span>
                            <span className="font-mono-tech font-bold text-[var(--text-primary)]">
                              {hop.blockId}
                            </span>
                            <span className="text-[var(--text-secondary)] truncate">
                              {hop.blockTitle}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                            {hop.checkNote}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono-tech text-[10.5px]">
                          <button
                            type="button"
                            onClick={() => onJumpFolder(hop.folderRef)}
                            className="text-[var(--text-secondary)] hover:text-[var(--accent-kicker)] inline-flex items-center gap-0.5 underline cursor-pointer"
                          >
                            <span>{hop.folderRef}/</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                          <span className={`font-bold ${stCol}`}>{hop.contractStatus}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Linked Real Windows Tasks */}
                {activeRoute.linkedTasks.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Tác vụ Định kỳ gắn với tuyến ({activeRoute.linkedTasks.length} Windows Scheduled Tasks):
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {activeRoute.linkedTasks.map((t) => {
                        const isErr = t.State === 'Ready' && t.LastResult !== 0;
                        return (
                          <div
                            key={t.TaskName}
                            className={`rounded-lg border px-2.5 py-2 text-[11px] ${
                              isErr
                                ? 'border-rose-500/40 bg-rose-500/10'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 font-mono-tech">
                              <span className="font-semibold text-[var(--text-primary)] truncate">
                                {t.TaskName}
                              </span>
                              <span
                                className={`font-bold shrink-0 ${
                                  isErr
                                    ? 'text-rose-400'
                                    : t.State === 'Disabled'
                                      ? 'text-slate-400'
                                      : 'text-emerald-400'
                                }`}
                              >
                                {t.State} · exit={t.LastResult}
                              </span>
                            </div>
                            <div className="font-mono-tech text-[10px] text-[var(--text-muted)] mt-1 flex items-center gap-1">
                              <Clock className="w-3 h-3 shrink-0" />
                              <span>Chạy gần nhất: {t.LastRun || '—'}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: 9 ARCHITECTURE FITNESS RULES */}
      {subView === 'RULES' && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
            <div>
              <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Bộ luật Kiến trúc Archify (ARCH-01 → ARCH-09 · Đo trực tiếp trên kho thực)
              </h3>
              <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
                {audit.summary.rulesPass} đạt chuẩn · {audit.summary.rulesWarn} cảnh báo · {audit.summary.rulesFail} vi phạm cần xử lý
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]">
              {([
                ['ALL', `Tất cả (${audit.rules.length})`],
                ['ISSUES', `Cần xử lý (${audit.summary.rulesWarn + audit.summary.rulesFail})`],
                ['PASS', `Đạt chuẩn (${audit.summary.rulesPass})`],
              ] as Array<['ALL' | 'ISSUES' | 'PASS', string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRuleFilter(id)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer whitespace-nowrap ${
                    ruleFilter === id
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {visibleRules.map((rule) => {
              const tone =
                rule.status === 'PASS'
                  ? {
                      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
                      text: 'text-emerald-400',
                      label: 'ĐẠT',
                    }
                  : rule.status === 'FAIL'
                    ? {
                        icon: <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />,
                        text: 'text-rose-400',
                        label: 'VI PHẠM',
                      }
                    : {
                        icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
                        text: 'text-amber-400',
                        label: 'CẢNH BÁO',
                      };
              return (
                <div
                  key={rule.id}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {tone.icon}
                        <span className="font-mono-tech text-[11px] font-bold text-[var(--text-muted)] shrink-0">
                          {rule.id}
                        </span>
                      </div>
                      <span className={`font-mono-tech text-[10.5px] font-bold shrink-0 ${tone.text}`}>
                        {tone.label}
                      </span>
                    </div>
                    <div className="text-[12px] font-semibold text-[var(--text-primary)] mt-1 leading-snug">
                      {rule.title}
                    </div>
                    <div className="mt-2 text-[11px] font-mono-tech text-[var(--text-secondary)] space-y-0.5">
                      <div>
                        Thực đo: <strong className="text-[var(--text-primary)]">{rule.measured}</strong>
                      </div>
                      <div>Chuẩn: {rule.threshold}</div>
                    </div>
                    {rule.affectedPaths.length > 0 && (
                      <div className="mt-1.5 text-[10.5px] font-mono-tech text-[var(--text-muted)] break-words">
                        Tâm điểm: {rule.affectedPaths.join(', ')}
                      </div>
                    )}
                  </div>
                  <div className="pt-2 border-t border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)]">
                    Hành động: {rule.recommendation}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: REAL GP-07 INDEPENDENT VERIFICATION LEDGER (AIOS.db) */}
      {subView === 'GP07_LEDGER' && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
            <div>
              <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Sổ Biên lai Kiểm định Độc lập GP-07 (Trích xuất thực từ AIOS.db::work_verifications)
              </h3>
              <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                Tổng cộng {audit.summary.verificationTotal} lượt kiểm định chéo ({audit.summary.verificationPass} PASS · {audit.summary.verificationFail} FAIL). Hiển thị {audit.recentVerifications.length} biên lai mới nhất kèm bằng chứng SHA-256.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]">
              {([
                ['ALL', `Tất cả (${audit.recentVerifications.length})`],
                ['PASS', 'Chỉ PASS'],
                ['FAIL', 'Chỉ FAIL'],
              ] as Array<['ALL' | 'PASS' | 'FAIL', string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setVerdictFilter(id)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    verdictFilter === id
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {visibleVerifications.map((v) => {
              const isPass = v.verdict === 'PASS';
              return (
                <div
                  key={v.verification_id}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          isPass
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {v.verdict}
                      </span>
                      <span className="font-bold text-[var(--text-primary)]">{v.verification_id}</span>
                      <span className="text-sky-300">{v.verifier_id}</span>
                      <span className="text-[var(--text-muted)]">Work: {v.work_id}</span>
                    </div>
                    <span className="text-[10.5px] text-[var(--text-muted)]">
                      {v.created_at_utc.replace('T', ' ').slice(0, 19)} UTC
                    </span>
                  </div>
                  <p className="font-mono-tech text-[10.5px] text-[var(--text-secondary)] leading-relaxed break-words">
                    {v.evidence}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 4: REAL 5-STATION IDE HOOKS, BLOCKING HOOKS & PROACTIVE AUDIT FINDINGS */}
      {subView === 'HOOKS_RUNTIME' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Left: 6 IDE Hooks + 5 Blocking Hooks */}
          <div className="lg:col-span-7 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
            <div>
              <h3 className="text-[13px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>6 Trạm Hook Vòng đời (.agents/hooks.json) &amp; 5 Luật Chặn (Blocking Hooks)</span>
              </h3>
            </div>
            <div className="space-y-1.5">
              {audit.hooks.map((h, i) => (
                <div
                  key={`${h.station}-${i}`}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <span className="font-mono-tech font-bold text-[var(--accent-kicker)]">
                      {h.station}
                    </span>
                    <span className="mx-1.5 text-[var(--text-muted)]">·</span>
                    <span className="font-mono-tech text-[var(--text-primary)] break-all">
                      {h.script_path.replace(/^<WORKSPACE_ROOT>[\\/]?/i, '')}
                    </span>
                  </div>
                  <span className="font-mono-tech text-[10.5px] font-bold text-emerald-400 shrink-0">
                    {h.script_exists ? `TỒN TẠI · ${h.timeout}s` : 'THIẾU SCRIPT'}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
              <div className="text-[11.5px] font-semibold text-[var(--text-primary)]">
                5 Rào chắn Chống Tái phạm (AIOS.db Blocking Hooks):
              </div>
              {audit.blockingHooks.map((bh) => (
                <div
                  key={bh.hook_id}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2 font-mono-tech">
                    <span className="font-bold text-amber-300">{bh.pattern_id}</span>
                    <span className="text-emerald-400 font-bold">
                      {bh.status} · {bh.match_target}
                    </span>
                  </div>
                  <div className="text-[var(--text-secondary)] mt-0.5">{bh.right_way_rule}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Real Failing Tasks + Expired Worker Leases + Proactive Audit */}
          <div className="lg:col-span-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
            <h3 className="text-[13px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>Sự cố Vận hành Thực đang ghi nhận</span>
            </h3>

            {audit.proactiveFindings.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-amber-300">
                  Proactive Audit (proactive_audit_latest.json):
                </div>
                {audit.proactiveFindings.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-lg border border-amber-500/35 bg-amber-500/8 p-2.5 text-[11px]"
                  >
                    <div className="font-mono-tech font-bold text-amber-300">
                      [{f.severity}] {f.id} · {f.titleVi}
                    </div>
                    <div className="text-[var(--text-secondary)] mt-0.5">{f.detailVi}</div>
                    <div className="font-mono-tech text-[10px] text-[var(--text-muted)] mt-1">
                      Kỳ vọng: {f.expectedVi} | Thực tế: {f.actualVi}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-rose-300">
                Tác vụ Windows trả mã lỗi ({audit.failingTasks.length}):
              </div>
              {audit.failingTasks.map((t) => (
                <div
                  key={t.TaskName}
                  className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 font-mono-tech text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-200">{t.TaskName}</span>
                    <span className="text-rose-400 font-bold">LastResult={t.LastResult}</span>
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">
                    Chạy gần nhất: {t.LastRun} · Kế tiếp: {t.NextRun}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-amber-300">
                Worker Lease quá hạn ({audit.degradedWorkers.length}):
              </div>
              {audit.degradedWorkers.map((w, idx) => (
                <div
                  key={`${w.work_id}-${idx}`}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tech text-[10.5px]"
                >
                  <div className="flex items-center justify-between text-amber-300">
                    <span className="font-bold">{w.worker_id}</span>
                    <span>{w.error_detail}</span>
                  </div>
                  <div className="text-[var(--text-muted)] truncate mt-0.5">
                    Work: {w.work_id} · Age: {Math.round(w.heartbeat_age_sec / 60)}m
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
