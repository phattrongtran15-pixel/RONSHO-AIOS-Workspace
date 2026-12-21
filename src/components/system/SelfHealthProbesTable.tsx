import React from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import type {
  AISession,
  FileLockRecord,
  InspectorSelection,
  RuntimeIncident,
  RuntimeService,
} from '../../types/controlCenter';
import type { A2AAgentCard, A2ADlqItem } from '../../types/a2a';
import type {
  ButtonHealthProbeResult,
  SelfHealthDiagnosticReport,
} from '../../adapters/aiosAdapter';

export const SelfHealthProbesTable: React.FC<{
  report: SelfHealthDiagnosticReport;
  probes: ButtonHealthProbeResult[];
}> = ({ report, probes }) => {
  const realCount = report.real_sample_count ?? 0;
  const mockCount = report.mock_simulated_count ?? 0;

  return (
    <div className="space-y-4" data-testid="m16-probes-separation-panel">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-[var(--radius-sm)] bg-[var(--bg-canvas)]/70 border border-[var(--border-hairline)] px-3.5 py-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">1. Kết nối (Connectivity)</div>
          <div
            className="font-mono-tech text-[12.5px] font-semibold text-[var(--text-primary)] mt-1"
            data-testid="m16-axis-connectivity"
          >
            {report.connectivity_state ?? (report.bridge_reachable ? 'ONLINE' : 'OFFLINE')}
          </div>
        </div>
        <div className="rounded-[var(--radius-sm)] bg-[var(--bg-canvas)]/70 border border-[var(--border-hairline)] px-3.5 py-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">2. Quyền hạn (Permission)</div>
          <div
            className="font-mono-tech text-[12.5px] font-semibold text-[var(--text-primary)] mt-1"
            data-testid="m16-axis-permission"
          >
            {report.permission_state ?? 'READ_ONLY_GUARDED'}
          </div>
        </div>
        <div className="rounded-[var(--radius-sm)] bg-[var(--bg-canvas)]/70 border border-[var(--border-hairline)] px-3.5 py-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">3. Kết quả thật (Outcome)</div>
          <div
            className="font-mono-tech text-[12.5px] font-semibold text-[var(--text-primary)] mt-1"
            data-testid="m16-axis-outcome"
          >
            {report.overall_state === 'NO_DATA'
              ? 'Chưa có mẫu thật'
              : `${report.outcome_state ?? report.overall_state} (${report.healthy_count}/${realCount})`}
          </div>
        </div>
        <div className="rounded-[var(--radius-sm)] bg-[var(--bg-canvas)]/70 border border-[var(--border-hairline)] px-3.5 py-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Mẫu mô phỏng (Tách riêng)</div>
          <div
            className="font-mono-tech text-[12.5px] font-semibold text-[var(--text-secondary)] mt-1"
            data-testid="m16-mock-count"
          >
            {mockCount} mô phỏng · 0 cộng gộp
          </div>
        </div>
      </div>

      <div className="max-h-[380px] overflow-auto rounded-[var(--radius-sm)] border border-[var(--border-hairline)]">
        <table className="w-full text-left border-collapse text-[12.5px]">
          <thead className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)] font-medium">
            <tr>
              <th className="py-2.5 px-3.5 font-medium">Hành động</th>
              <th className="py-2.5 px-3 font-medium">Kết nối</th>
              <th className="py-2.5 px-3 font-medium">Quyền</th>
              <th className="py-2.5 px-3 font-medium">Kết quả</th>
              <th className="py-2.5 px-3 font-medium text-right">Độ trễ</th>
              <th className="py-2.5 px-3.5 font-medium">Chi tiết</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {probes.map((p) => {
              const isMock = p.health === 'MOCK_SIMULATED' || p.truth_state === 'MOCK';
              const connLabel = isMock ? 'SIMULATED' : report.bridge_reachable ? 'ONLINE' : 'OFFLINE';
              const permLabel = !p.writable_now
                ? 'READ_ONLY'
                : p.authority_level === 'SOVEREIGN_APPROVAL_REQUIRED'
                  ? 'RON_T4_ONLY'
                  : p.authority_level;
              const toneClass =
                p.health === 'HEALTHY'
                  ? 'text-[var(--status-ok)]'
                  : isMock
                    ? 'text-[var(--text-muted)]'
                    : p.health === 'DEGRADED'
                      ? 'text-[var(--status-warn)]'
                      : 'text-[var(--status-danger)]';
              return (
                <tr key={p.action_id} className="hover:bg-[var(--bg-hover)]/60 transition-colors">
                  <td className="py-2.5 px-3.5 text-[var(--text-primary)]">
                    <div className="font-medium leading-snug">{p.button_label}</div>
                    <div className="font-mono-tech text-[10.5px] text-[var(--text-muted)] mt-0.5">
                      {p.method} {p.endpoint}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono-tech text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                    {connLabel}
                  </td>
                  <td className="py-2.5 px-3 font-mono-tech text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                    {permLabel}
                  </td>
                  <td className="py-2.5 px-3 font-mono-tech text-[11px] font-medium whitespace-nowrap">
                    <span className={toneClass}>{p.health}</span>
                  </td>
                  <td className="py-2.5 px-3 font-mono-tech text-[11px] tabular-nums text-[var(--text-muted)] text-right whitespace-nowrap">
                    {!isMock && p.latency_ms != null ? `${p.latency_ms}ms` : '—'}
                  </td>
                  <td className="py-2.5 px-3.5 text-[12px] text-[var(--text-secondary)] max-w-[300px] truncate">
                    {p.detail_vi}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const SelfHealthHotspotsList: React.FC<{
  openIncidents: RuntimeIncident[];
  degradedServices: RuntimeService[];
  dlqItems: A2ADlqItem[];
  brokenProbes: ButtonHealthProbeResult[];
  degradedSessions: AISession[];
  conflictLocks: FileLockRecord[];
  onSelect: (sel: InspectorSelection) => void;
  onRetryDlq: (id: string) => void;
}> = ({
  openIncidents,
  degradedServices,
  dlqItems,
  brokenProbes,
  degradedSessions,
  conflictLocks,
  onSelect,
  onRetryDlq,
}) => (
  <div className="divide-y divide-[var(--border-hairline)]" data-testid="sys05-hotspots-list">
    {openIncidents.map((inc) => {
      const isP0 = inc.severity === 'P0';
      return (
        <div
          key={inc.id}
          onClick={() => onSelect({ type: 'INCIDENT', id: inc.id })}
          className="group px-4 sm:px-5 py-3 hover:bg-[var(--bg-hover)]/55 transition-colors flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span
              className={`mt-0.5 inline-flex items-center justify-center min-w-[32px] h-5 px-1.5 rounded-full font-mono-tech text-[10.5px] font-semibold shrink-0 ${
                isP0
                  ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                  : 'bg-[var(--status-warn-bg)] text-[var(--status-warn)]'
              }`}
            >
              {inc.severity}
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-[var(--text-primary)] leading-snug truncate">
                {inc.title}
              </div>
              <div className="text-[12px] text-[var(--text-muted)] leading-snug mt-0.5 truncate">
                {inc.rootCause}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect({ type: 'INCIDENT', id: inc.id });
            }}
            className="h-7 px-2.5 rounded-[var(--radius-xs)] text-[11.5px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:bg-[var(--bg-elevated)] inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
          >
            <span>Xem</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      );
    })}

    {degradedServices.map((svc) => (
      <div
        key={svc.id}
        onClick={() => onSelect({ type: 'SERVICE', id: svc.id })}
        className="group px-4 sm:px-5 py-3 hover:bg-[var(--bg-hover)]/55 transition-colors flex items-center justify-between gap-4 cursor-pointer"
      >
        <div className="flex items-start gap-3 min-w-0">
          <span className="mt-0.5 inline-flex items-center justify-center px-2 h-5 rounded-full font-mono-tech text-[10.5px] font-medium bg-[var(--status-warn-bg)] text-[var(--status-warn)] shrink-0">
            :{svc.port}
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[var(--text-primary)] leading-snug truncate">
              {svc.name}
              <span className="ml-2 font-mono-tech text-[11px] text-[var(--text-muted)] font-normal">
                {svc.semanticStatus}
              </span>
            </div>
            <div className="text-[12px] text-[var(--text-muted)] leading-snug mt-0.5 truncate">
              {svc.notes || svc.localProbe}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect({ type: 'SERVICE', id: svc.id });
          }}
          className="h-7 px-2.5 rounded-[var(--radius-xs)] text-[11.5px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:bg-[var(--bg-elevated)] inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
        >
          <span>Xem</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    ))}

    {dlqItems.map((item) => (
      <div
        key={item.dlq_id}
        className="group px-4 sm:px-5 py-3 hover:bg-[var(--bg-hover)]/55 transition-colors flex items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3 min-w-0">
          <span className="mt-0.5 inline-flex items-center justify-center px-2 h-5 rounded-full font-mono-tech text-[10.5px] font-semibold bg-[var(--status-danger-bg)] text-[var(--status-danger)] shrink-0">
            DLQ
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[var(--text-primary)] leading-snug truncate">
              Hàng đợi A2A · {item.dlq_id}
            </div>
            <div className="text-[12px] text-[var(--text-muted)] leading-snug mt-0.5 truncate">
              {item.reason}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onRetryDlq(item.dlq_id)}
          className="h-7 px-2.5 rounded-[var(--radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-[11.5px] font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Giao lại</span>
        </button>
      </div>
    ))}

    {brokenProbes.map((p) => (
      <div
        key={p.action_id}
        className="px-4 sm:px-5 py-3 hover:bg-[var(--bg-hover)]/55 transition-colors flex items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3 min-w-0">
          <span className="mt-0.5 inline-flex items-center justify-center px-2 h-5 rounded-full font-mono-tech text-[10.5px] font-medium bg-[var(--status-warn-bg)] text-[var(--status-warn)] shrink-0">
            5-Trụ
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[var(--text-primary)] leading-snug truncate">
              {p.button_label}
              <span className="ml-2 font-mono-tech text-[11px] text-[var(--status-danger)] font-normal">
                {p.health}
              </span>
            </div>
            <div className="text-[12px] text-[var(--text-muted)] leading-snug mt-0.5 truncate">
              {p.detail_vi}
            </div>
          </div>
        </div>
        <span className="font-mono-tech text-[11.5px] tabular-nums text-[var(--text-muted)] shrink-0">
          {p.latency_ms != null ? `${p.latency_ms}ms` : '—'}
        </span>
      </div>
    ))}

    {degradedSessions.map((s) => (
      <div
        key={s.id}
        onClick={() => onSelect({ type: 'SESSION', id: s.id })}
        className="group px-4 sm:px-5 py-3 hover:bg-[var(--bg-hover)]/55 transition-colors flex items-center justify-between gap-4 cursor-pointer"
      >
        <div className="flex items-start gap-3 min-w-0">
          <span className="mt-0.5 inline-flex items-center justify-center px-2 h-5 rounded-full font-mono-tech text-[10.5px] font-medium bg-[var(--status-warn-bg)] text-[var(--status-warn)] shrink-0">
            AI
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[var(--text-primary)] leading-snug truncate">
              {s.aiHome} · {s.actorId}
            </div>
            <div className="text-[12px] text-[var(--text-muted)] leading-snug mt-0.5">
              Trạng thái phiên: {s.status}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect({ type: 'SESSION', id: s.id });
          }}
          className="h-7 px-2.5 rounded-[var(--radius-xs)] text-[11.5px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:bg-[var(--bg-elevated)] inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
        >
          <span>Xem</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    ))}

    {conflictLocks.map((l) => (
      <div
        key={l.id}
        onClick={() => onSelect({ type: 'LOCK', id: l.id })}
        className="group px-4 sm:px-5 py-3 hover:bg-[var(--bg-hover)]/55 transition-colors flex items-center justify-between gap-4 cursor-pointer"
      >
        <div className="flex items-start gap-3 min-w-0">
          <span className="mt-0.5 inline-flex items-center justify-center px-2 h-5 rounded-full font-mono-tech text-[10.5px] font-semibold bg-[var(--status-danger-bg)] text-[var(--status-danger)] shrink-0">
            Khóa
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[var(--text-primary)] leading-snug truncate">
              {l.actorId} → {l.scopePath}
            </div>
            <div className="text-[12px] text-[var(--text-muted)] leading-snug mt-0.5">
              Xung đột khóa tệp FCFS
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect({ type: 'LOCK', id: l.id });
          }}
          className="h-7 px-2.5 rounded-[var(--radius-xs)] text-[11.5px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:bg-[var(--bg-elevated)] inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
        >
          <span>Xem</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    ))}
  </div>
);

export const SelfHealthA2aIncidentsPane: React.FC<{
  agents: A2AAgentCard[];
  incidents: RuntimeIncident[];
  onInspectIncident: (id: string) => void;
}> = ({ agents, incidents, onInspectIncident }) => (
  <div className="max-h-[420px] overflow-auto space-y-4">
    <div className="text-[12px] font-medium text-[var(--text-secondary)]">
      Danh bạ A2A Agent Cards ({agents.length})
    </div>
    <table className="w-full text-left border-collapse text-[12.5px]">
      <tbody className="divide-y divide-[var(--border-hairline)]">
        {agents.map((ag) => (
          <tr key={ag.actor_id} className="hover:bg-[var(--bg-hover)]/55 transition-colors">
            <td className="py-2 pr-3 font-mono-tech text-[11.5px] font-medium text-[var(--text-primary)]">
              {ag.actor_id}
            </td>
            <td className="py-2 pr-3 font-medium text-[var(--text-primary)]">{ag.display_name}</td>
            <td className="py-2 pr-3 text-[var(--text-secondary)]">{ag.roles.join(', ')}</td>
            <td className="py-2 font-mono-tech text-[11px] text-[var(--status-ok)] text-right">
              {ag.enabled !== false ? 'ENABLED' : 'PAUSED'}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    {incidents.length > 0 && (
      <div className="pt-3 border-t border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
        {incidents.map((inc) => (
          <button
            key={inc.id}
            type="button"
            onClick={() => onInspectIncident(inc.id)}
            className="w-full py-2 px-2 hover:bg-[var(--bg-hover)]/55 cursor-pointer flex items-center justify-between gap-3 text-left text-[12.5px] transition-colors"
          >
            <span className="font-medium text-[var(--text-primary)] truncate">
              {inc.id} · {inc.title}
            </span>
            <span className="font-mono-tech text-[11px] text-[var(--status-danger)] shrink-0">
              {inc.severity} · {inc.status}
            </span>
          </button>
        ))}
      </div>
    )}
  </div>
);
