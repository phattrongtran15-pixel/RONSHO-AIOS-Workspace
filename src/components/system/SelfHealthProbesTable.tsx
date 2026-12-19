import React, { useMemo, useState } from 'react';
import { Activity, AlertTriangle, Eye, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import type { InspectorSelection, RuntimeIncident } from '../../types/controlCenter';
import type { A2AAgentCard, A2ADlqItem } from '../../types/a2a';
import type { ButtonHealthProbeResult, SelfHealthDiagnosticReport } from '../../adapters/aiosAdapter';
import { SimulationModeBanner } from '../common/SimulationModeBanner';
import type { HealthAlertSeverity, HealthRadarTab, SystemHealthAlertItem } from './systemHealthModel';

type ProbeFilterMode = 'ALL' | 'READ' | 'WRITE' | 'ISSUES';

interface LiveEndpointOverride {
  statusText: string;
  latencyMs: number | null;
  detail: string;
  tone: 'ok' | 'warn' | 'err' | 'sim';
}

export const SelfHealthProbesTable: React.FC<{
  report: SelfHealthDiagnosticReport;
  probes: ButtonHealthProbeResult[];
}> = ({ report, probes }) => {
  const [filterMode, setFilterMode] = useState<ProbeFilterMode>('ALL');
  const [probingEach, setProbingEach] = useState(false);
  const [perEndpointOverrides, setPerEndpointOverrides] = useState<Record<string, LiveEndpointOverride>>({});
  const [lastProbeSummary, setLastProbeSummary] = useState<string | null>(null);

  const liveProbes = probes.filter((p) => p.health !== 'MOCK_SIMULATED' && p.truth_state !== 'MOCK');
  const simulatedProbes = probes.filter((p) => p.health === 'MOCK_SIMULATED' || p.truth_state === 'MOCK');
  const isAllSimulated = liveProbes.length === 0 && simulatedProbes.length > 0;

  const filteredProbes = useMemo(() => {
    return probes.filter((p) => {
      if (filterMode === 'READ') return p.method === 'GET';
      if (filterMode === 'WRITE') return p.method !== 'GET';
      if (filterMode === 'ISSUES') return p.health === 'SICK' || p.health === 'DEGRADED';
      return true;
    });
  }, [probes, filterMode]);

  const handleRunIndividualEndpointChecks = async () => {
    setProbingEach(true);
    const nextOverrides: Record<string, LiveEndpointOverride> = {};
    let liveReached = 0;
    let simulatedCount = 0;
    let failedCount = 0;

    for (const p of probes) {
      if (isAllSimulated || !report.bridge_reachable) {
        simulatedCount += 1;
        nextOverrides[p.action_id] = {
          statusText: p.method === 'GET' ? 'MÔ PHỎNG (GET)' : 'CHẶN GHI (PREVIEW)',
          latencyMs: null,
          detail:
            p.method === 'GET'
              ? 'Chưa kết nối Bridge cục bộ — chưa thể gọi HTTP GET thực tế tới endpoint này.'
              : 'Thao tác ghi bị khóa an toàn trên bản Cloud Preview để tránh ghi giả.',
          tone: 'sim',
        };
        continue;
      }

      if (p.method !== 'GET') {
        liveReached += 1;
        nextOverrides[p.action_id] = {
          statusText: p.authority_level === 'SOVEREIGN_APPROVAL_REQUIRED' ? 'SẴN SÀNG · CHỜ T4' : 'SẴN SÀNG (DRY-RUN)',
          latencyMs: report.bridge_latency_ms ?? null,
          detail: 'Không tự gửi yêu cầu ghi khi kiểm tra sức khỏe (chỉ xác nhận tuyến & cổng quyền hạn).',
          tone: 'ok',
        };
        continue;
      }

      const t0 = performance.now();
      try {
        const res = await fetch(p.endpoint, { method: 'GET', cache: 'no-store' });
        const elapsed = Math.round(performance.now() - t0);
        const ct = res.headers.get('content-type') ?? '';
        if (res.ok && ct.includes('application/json')) {
          liveReached += 1;
          nextOverrides[p.action_id] = {
            statusText: `HTTP ${res.status} · ĐẠT`,
            latencyMs: elapsed,
            detail: 'Phản hồi JSON hợp lệ từ API trực tiếp.',
            tone: 'ok',
          };
        } else {
          failedCount += 1;
          nextOverrides[p.action_id] = {
            statusText: `HTTP ${res.status} · LỖI`,
            latencyMs: elapsed,
            detail: ct.includes('application/json')
              ? `Endpoint trả mã lỗi HTTP ${res.status}.`
              : 'Endpoint không trả về dữ liệu JSON hợp lệ (có thể chưa đăng ký route).',
            tone: 'err',
          };
        }
      } catch {
        failedCount += 1;
        nextOverrides[p.action_id] = {
          statusText: 'KHÔNG KẾT NỐI',
          latencyMs: null,
          detail: 'Không thể kết nối tới endpoint API trong phiên hiện tại.',
          tone: 'err',
        };
      }
    }

    setPerEndpointOverrides(nextOverrides);
    setLastProbeSummary(
      simulatedCount > 0
        ? `Đã rà soát ${probes.length} hợp đồng nút bấm: tất cả ở chế độ Mô phỏng (chưa có Bridge cục bộ để đo HTTP thật).`
        : `Đã đo ${probes.length} hợp đồng nút bấm: ${liveReached} đạt / sẵn sàng · ${failedCount} lỗi.`
    );
    setProbingEach(false);
  };

  return (
    <div className="space-y-3" data-testid="m16-probes-separation-panel">
      {isAllSimulated && (
        <SimulationModeBanner
          scopeLabel={`${probes.length} Hợp đồng Nút bấm ↔ API`}
          description="Chưa kết nối máy chủ Bridge cục bộ nên 21 nút thao tác chưa thể đo HTTP thực tế; bảng dưới hiển thị danh mục hợp đồng & quyền hạn chuẩn để đối soát."
        />
      )}

      {/* 4 Axis Summary — Strictly matching exact probes.length (21), zero workflow mixing */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <div className="text-[11px] text-[var(--text-muted)]">1. Kết nối API Gateway</div>
          <div className="font-mono-tech text-[13px] font-bold text-[var(--text-primary)] mt-0.5 tabular-nums" data-testid="m16-axis-connectivity">
            {report.connectivity_state ?? (report.bridge_reachable ? 'ONLINE' : 'OFFLINE')}
          </div>
        </div>
        <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <div className="text-[11px] text-[var(--text-muted)]">2. Chính sách Quyền ghi</div>
          <div className="font-mono-tech text-[13px] font-bold text-[var(--text-primary)] mt-0.5" data-testid="m16-axis-permission">
            {report.permission_state === 'READ_ONLY_LOCKED'
              ? 'Chỉ đọc (Khóa ghi)'
              : report.permission_state === 'ALLOWED'
                ? 'Cho phép ghi'
                : 'Cần phê duyệt T4'}
          </div>
        </div>
        <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <div className="text-[11px] text-[var(--text-muted)]">3. Đo thực tế từng API</div>
          <div className="font-mono-tech text-[13px] font-bold text-[var(--accent-kicker)] mt-0.5 tabular-nums" data-testid="m16-axis-outcome">
            {liveProbes.length === 0
              ? `0/${probes.length} chưa đo thật`
              : `${liveProbes.filter((p) => p.health === 'HEALTHY').length}/${liveProbes.length} đạt`}
          </div>
        </div>
        <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <div className="text-[11px] text-[var(--text-muted)]">4. Hợp đồng ở Chế độ Mô phỏng</div>
          <div className="font-mono-tech text-[13px] font-bold text-[var(--text-secondary)] mt-0.5 tabular-nums" data-testid="m16-mock-count">
            {simulatedProbes.length}/{probes.length} nút bấm
          </div>
        </div>
      </div>

      {/* Filter Bar + Individual Endpoint Probe Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px]">
          {([
            ['ALL', `Tất cả (${probes.length})`],
            ['READ', `Đọc GET (${probes.filter((p) => p.method === 'GET').length})`],
            ['WRITE', `Ghi POST/PATCH (${probes.filter((p) => p.method !== 'GET').length})`],
            ['ISSUES', `Lỗi / Bị khóa (${probes.filter((p) => p.health === 'SICK' || p.health === 'DEGRADED').length})`],
          ] as [ProbeFilterMode, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterMode(id)}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                filterMode === id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void handleRunIndividualEndpointChecks()}
          disabled={probingEach}
          className="h-7 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${probingEach ? 'animate-spin' : ''}`} />
          <span>{probingEach ? 'Đang kiểm tra từng API...' : 'Kiểm tra từng API'}</span>
        </button>
      </div>

      {lastProbeSummary && (
        <div className="text-[11.5px] text-[var(--text-secondary)] px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          {lastProbeSummary}
        </div>
      )}

      <div className="h-[340px] overflow-auto pr-1 rounded-lg border border-[var(--border-hairline)]">
        <table className="w-full text-left border-collapse text-[12px]">
          <thead className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
            <tr>
              <th className="py-2 px-3 font-semibold whitespace-nowrap">Nút thao tác &amp; Tuyến API</th>
              <th className="py-2 px-2.5 font-semibold whitespace-nowrap">Màn hình</th>
              <th className="py-2 px-2.5 font-semibold whitespace-nowrap">Quyền hạn</th>
              <th className="py-2 px-2.5 font-semibold whitespace-nowrap">Trạng thái đo</th>
              <th className="py-2 px-2.5 font-semibold text-right whitespace-nowrap">Độ trễ</th>
              <th className="py-2 px-3 font-semibold whitespace-nowrap">Diễn giải</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {filteredProbes.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[12px] text-[var(--text-muted)]">
                  Không có nút thao tác nào khớp bộ lọc hiện tại.
                </td>
              </tr>
            ) : (
              filteredProbes.map((p) => {
                const isMock = p.health === 'MOCK_SIMULATED' || p.truth_state === 'MOCK';
                const override = perEndpointOverrides[p.action_id];
                const permLabel = !p.writable_now
                  ? 'Khóa ghi'
                  : p.authority_level === 'SOVEREIGN_APPROVAL_REQUIRED'
                    ? 'Cần duyệt T4'
                    : p.authority_level === 'READ_ONLY'
                      ? 'Chỉ đọc'
                      : 'Vận hành';

                const statusLabel = override
                  ? override.statusText
                  : isMock
                    ? 'Mô phỏng'
                    : p.health === 'HEALTHY'
                      ? 'Đạt'
                      : p.health === 'DEGRADED'
                        ? 'Dự phòng'
                        : 'Lỗi / Bị khóa';

                const toneClass = override
                  ? override.tone === 'ok'
                    ? 'text-[var(--status-ok)] font-semibold'
                    : override.tone === 'err'
                      ? 'text-[var(--status-danger)] font-semibold'
                      : override.tone === 'warn'
                        ? 'text-[var(--status-warn)] font-semibold'
                        : 'text-[var(--text-muted)] font-semibold'
                  : p.health === 'HEALTHY'
                    ? 'text-[var(--status-ok)] font-semibold'
                    : isMock
                      ? 'text-[var(--text-muted)] font-semibold'
                      : p.health === 'DEGRADED'
                        ? 'text-[var(--status-warn)] font-semibold'
                        : 'text-[var(--status-danger)] font-semibold';

                const latencyVal = override ? override.latencyMs : !isMock ? p.latency_ms : null;

                return (
                  <tr key={p.action_id} className="hover:bg-[var(--bg-hover)]/60">
                    <td className="py-2 px-3 font-medium text-[var(--text-primary)]">
                      <div className="leading-snug">{p.button_label}</div>
                      <div className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
                        {p.method} {p.endpoint}
                      </div>
                    </td>
                    <td className="py-2 px-2.5 font-mono-tech text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                      {p.screen_location}
                    </td>
                    <td className="py-2 px-2.5 text-[11.5px] text-[var(--text-secondary)] whitespace-nowrap">
                      {permLabel}
                    </td>
                    <td className="py-2 px-2.5 font-mono-tech text-[11px] whitespace-nowrap">
                      <span className={toneClass}>{statusLabel}</span>
                    </td>
                    <td className="py-2 px-2.5 font-mono-tech text-[11px] tabular-nums text-right text-[var(--text-secondary)] whitespace-nowrap">
                      {latencyVal != null ? `${latencyVal}ms` : '—'}
                    </td>
                    <td className="py-2 px-3 text-[11.5px] text-[var(--text-secondary)] min-w-[200px] leading-snug">
                      {override?.detail ?? p.detail_vi}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const SelfHealthHotspotsList: React.FC<{
  alerts: SystemHealthAlertItem[];
  alertCounts: { all: number; p0: number; p1: number; warn: number };
  onSelect: (sel: InspectorSelection) => void;
  onRetryDlq: (id: string) => void;
  onJumpTab: (tab: HealthRadarTab) => void;
}> = ({ alerts, alertCounts, onSelect, onRetryDlq, onJumpTab }) => {
  const [severityFilter, setSeverityFilter] = useState<'ALL' | HealthAlertSeverity>('ALL');

  const visibleAlerts = useMemo(() => {
    if (severityFilter === 'ALL') return alerts;
    return alerts.filter((a) => a.severity === severityFilter);
  }, [alerts, severityFilter]);

  return (
    <div className="space-y-2.5">
      {/* Severity Filter Controls */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-hairline)]"
        role="group"
        aria-label="Lọc mức độ cảnh báo"
      >
        <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px]">
          {([
            ['ALL', `Tất cả (${alertCounts.all})`],
            ['P0', `P0 Khẩn cấp (${alertCounts.p0})`],
            ['P1', `P1 Nghiêm trọng (${alertCounts.p1})`],
            ['WARN', `Cảnh báo (${alertCounts.warn})`],
          ] as ['ALL' | HealthAlertSeverity, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSeverityFilter(key)}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                severityFilter === key
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
          Đang hiện {visibleAlerts.length}/{alertCounts.all} mục
        </span>
      </div>

      {visibleAlerts.length === 0 ? (
        <div className="py-6 text-center text-[12px] text-[var(--text-muted)]">
          Không có cảnh báo nào thuộc nhóm mức độ này.
        </div>
      ) : (
        <div className="space-y-1.5">
          {visibleAlerts.map((item) => {
            const sevColor =
              item.severity === 'P0'
                ? 'text-[var(--status-danger)]'
                : item.severity === 'P1'
                  ? 'text-[var(--accent-kicker)]'
                  : 'text-[var(--status-warn)]';

            return (
              <div
                key={item.id}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[12px]">
                    <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${sevColor}`} />
                    <span className={`font-mono-tech text-[10.5px] font-bold shrink-0 ${sevColor}`}>
                      {item.severity}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)] shrink-0">
                      {item.badge}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="font-semibold text-[var(--text-primary)] truncate">
                      {item.title}
                    </span>
                  </div>
                  <div className="text-[11.5px] text-[var(--text-secondary)] truncate mt-0.5">
                    {item.detail}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.latencyText && (
                    <span className="font-mono-tech text-[11px] text-[var(--text-muted)] tabular-nums mr-1">
                      {item.latencyText}
                    </span>
                  )}
                  {item.dlqId ? (
                    <button
                      type="button"
                      onClick={() => onRetryDlq(item.dlqId!)}
                      className="h-7 px-2.5 rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Giao lại</span>
                    </button>
                  ) : item.entityType && item.entityId ? (
                    <button
                      type="button"
                      onClick={() => onSelect({ type: item.entityType!, id: item.entityId! })}
                      className="h-7 px-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[11px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Xem chi tiết</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onJumpTab(item.targetTab)}
                      className="h-7 px-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[11px] cursor-pointer whitespace-nowrap"
                    >
                      Kiểm tra
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const SelfHealthA2aIncidentsPane: React.FC<{
  agents: A2AAgentCard[];
  incidents: RuntimeIncident[];
  dlqItems?: A2ADlqItem[];
  onInspectIncident: (id: string) => void;
  onRetryDlq?: (id: string) => void;
}> = ({ agents, incidents, dlqItems = [], onInspectIncident, onRetryDlq }) => {
  const onlineAgents = agents.filter((a) => a.enabled !== false && (a.status === 'ONLINE' || a.status === 'BUSY')).length;
  const openIncidents = incidents.filter((i) => i.status !== 'MITIGATED');

  return (
    <div className="h-full overflow-auto pr-1 space-y-4" data-testid="m16-incidents-heartbeat-pane">
      {/* Section 1: Active & Historical Incidents */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[12.5px] font-semibold text-[var(--text-primary)]">
            Nhật ký Sự cố Hệ thống ({openIncidents.length} đang mở · {incidents.length} tổng)
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            Bấm vào từng dòng để mở hồ sơ nguyên nhân gốc
          </span>
        </div>

        {incidents.length === 0 ? (
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-3 text-[12px] text-[var(--text-secondary)] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--status-ok)] shrink-0" />
            <span>Không ghi nhận sự cố nào trong cửa sổ giám sát hiện tại.</span>
          </div>
        ) : (
          <div className="rounded-lg border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            {incidents.map((inc) => (
              <button
                key={inc.id}
                type="button"
                onClick={() => onInspectIncident(inc.id)}
                className="w-full text-left px-3 py-2.5 hover:bg-[var(--bg-hover)]/60 cursor-pointer flex items-start justify-between gap-3 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[12px]">
                    <span
                      className={`font-mono-tech text-[10.5px] font-bold shrink-0 ${
                        inc.severity === 'P0' ? 'text-[var(--status-danger)]' : 'text-[var(--status-warn)]'
                      }`}
                    >
                      {inc.severity}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="font-mono-tech text-[11px] text-[var(--text-muted)] shrink-0">{inc.id}</span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="font-semibold text-[var(--text-primary)] truncate">{inc.title}</span>
                  </div>
                  <div className="text-[11.5px] text-[var(--text-secondary)] truncate mt-0.5">
                    {inc.rootCause}
                  </div>
                </div>
                <span className="font-mono-tech text-[10.5px] text-[var(--text-secondary)] shrink-0 whitespace-nowrap">
                  {inc.status}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Dead Letter Queue (DLQ) inline recovery */}
      {dlqItems.length > 0 && (
        <div className="space-y-2">
          <div className="text-[12.5px] font-semibold text-[var(--text-primary)]">
            Hàng đợi Tác vụ Lỗi — Dead Letter Queue ({dlqItems.length})
          </div>
          <div className="rounded-lg border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            {dlqItems.map((item) => (
              <div key={item.dlq_id} className="px-3 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[12px]">
                    <span className="font-mono-tech text-[10.5px] font-bold text-[var(--status-danger)]">
                      {item.dlq_id}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="font-medium text-[var(--text-primary)]">{item.work_id}</span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {item.actor_id} · Thử lại {item.retry_count} lần
                    </span>
                  </div>
                  <div className="text-[11.5px] text-[var(--text-secondary)] truncate mt-0.5">{item.reason}</div>
                </div>
                {onRetryDlq && (
                  <button
                    type="button"
                    onClick={() => onRetryDlq(item.dlq_id)}
                    className="h-7 px-2.5 rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Giao lại</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section 3: Agent Runtime Heartbeat & Latency (Health telemetry, NOT static config catalog) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--text-primary)]">
            <Activity className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
            <span>Nhịp tim &amp; Độ trễ Tác nhân AI ({onlineAgents}/{agents.length} đang hoạt động)</span>
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            Theo dõi trạng thái sống &amp; độ trễ phản hồi (Danh bạ cấu hình nằm ở Workspace AI)
          </span>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] overflow-x-auto bg-[var(--bg-canvas)]">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] text-[var(--text-muted)]">
              <tr>
                <th className="py-2 px-3 font-semibold">Tác nhân</th>
                <th className="py-2 px-2.5 font-semibold">Trạng thái Nhịp tim</th>
                <th className="py-2 px-2.5 font-semibold text-right">Độ trễ Ping</th>
                <th className="py-2 px-2.5 font-semibold">Giao thức</th>
                <th className="py-2 px-3 font-semibold text-right">Lần báo sống gần nhất</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {agents.map((ag) => {
                const isPaused = ag.enabled === false;
                const statusLabel = isPaused
                  ? 'Tạm dừng'
                  : ag.status === 'ONLINE'
                    ? 'Trực tuyến (ONLINE)'
                    : ag.status === 'BUSY'
                      ? 'Đang xử lý (BUSY)'
                      : 'Chờ lệnh (IDLE)';
                const statusClass = isPaused
                  ? 'text-[var(--text-muted)]'
                  : ag.status === 'ONLINE'
                    ? 'text-[var(--status-ok)]'
                    : ag.status === 'BUSY'
                      ? 'text-[var(--accent-kicker)]'
                      : 'text-[var(--text-secondary)]';
                const latencyClass =
                  ag.latency_ms > 500
                    ? 'text-[var(--status-warn)] font-semibold'
                    : 'text-[var(--text-primary)]';
                return (
                  <tr key={ag.actor_id} className="hover:bg-[var(--bg-hover)]/60">
                    <td className="py-2 px-3">
                      <div className="font-medium text-[var(--text-primary)]">{ag.display_name}</div>
                      <div className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">{ag.actor_id}</div>
                    </td>
                    <td className={`py-2 px-2.5 font-mono-tech text-[11px] font-semibold whitespace-nowrap ${statusClass}`}>
                      {statusLabel}
                    </td>
                    <td className={`py-2 px-2.5 font-mono-tech text-[11.5px] tabular-nums text-right whitespace-nowrap ${latencyClass}`}>
                      {isPaused ? '—' : `${ag.latency_ms}ms`}
                    </td>
                    <td className="py-2 px-2.5 font-mono-tech text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                      {ag.transport}
                    </td>
                    <td className="py-2 px-3 font-mono-tech text-[11px] tabular-nums text-right text-[var(--text-muted)] whitespace-nowrap">
                      {ag.last_ping_at || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
