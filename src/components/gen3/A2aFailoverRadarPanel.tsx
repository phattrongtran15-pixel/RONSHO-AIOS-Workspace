import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';

interface IncidentRow {
  msg_id: string;
  work_id?: string;
  to_actor_id?: string;
  intent_code?: string;
  state?: string;
  root_cause?: string;
  updated_at_utc?: string;
}

interface IncidentsSummaryPayload {
  total_messages?: number | null;
  circuit_tripped_count?: number | null;
  circuit_tripped_pct?: number | null;
  escalated_count?: number | null;
  replied_done_count?: number | null;
  state_counts?: Record<string, number>;
  failover_policy?: {
    enabled_by_default?: boolean;
    chain?: string[];
    kilo_default_model?: string;
  };
  recent_incidents?: IncidentRow[];
}

type LoadState = 'OK' | 'DEGRADED' | 'NO_DATA' | 'QUERY_ERROR';

function stateCls(st?: string): string {
  if (st === 'REPLIED_DONE') return 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/40';
  if (st === 'CIRCUIT_TRIPPED') return 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/40';
  if (st === 'ESCALATED') return 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/40';
  return 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)]';
}

export const A2aFailoverRadarPanel: React.FC = () => {
  const [loadState, setLoadState] = useState<LoadState>('NO_DATA');
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [data, setData] = useState<IncidentsSummaryPayload | null>(null);
  const [stateFilter, setStateFilter] = useState('ALL');
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const res = await fetch('/a2a/incidents/summary', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as IncidentsSummaryPayload;
      setData(json);
      if ((json.total_messages ?? 0) === 0) setLoadState('NO_DATA');
      else if ((json.circuit_tripped_count ?? 0) > 0) setLoadState('DEGRADED');
      else setLoadState('OK');
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Lỗi kết nối :8001');
      setLoadState('QUERY_ERROR');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleRetry = async (msgId: string) => {
    setRetryingId(msgId);
    setToast(null);
    try {
      const res = await fetch('/a2a/incidents/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ msg_id: msgId }),
      });
      const txt = await res.text();
      setToast(res.ok ? `Đã kích hoạt Retry Failover cho ${msgId}.` : `Retry thất bại (${res.status}): ${txt.slice(0, 120)}`);
      if (res.ok) await load();
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Lỗi Retry');
    } finally {
      setRetryingId(null);
    }
  };

  const rows = useMemo(() => {
    const list = data?.recent_incidents || [];
    if (stateFilter === 'ALL') return list;
    return list.filter((r) => r.state === stateFilter);
  }, [data, stateFilter]);

  const chain = data?.failover_policy?.chain || [];

  return (
    <section
      data-testid="a2a-failover-radar-panel"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <RSIcon name="governance/gp07-shield" size={15} state="idle" />
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              A2A &amp; Multi-Agent Failover Radar
            </h3>
            <span className={`px-2 py-0.5 rounded border text-[10.5px] font-mono-tech ${stateCls(loadState === 'OK' ? 'REPLIED_DONE' : loadState === 'DEGRADED' ? 'CIRCUIT_TRIPPED' : '')}`}>
              {loadState}
            </span>
          </div>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
            Chuỗi chuyển làn tự động: {chain.length > 0 ? chain.join(' → ') : '—'}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Lọc trạng thái sự cố A2A"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] text-[var(--text-primary)]"
          >
            <option value="ALL">Mọi trạng thái</option>
            <option value="CIRCUIT_TRIPPED">CIRCUIT_TRIPPED</option>
            <option value="ESCALATED">ESCALATED</option>
            <option value="REPLIED_DONE">REPLIED_DONE</option>
          </select>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {loadState === 'QUERY_ERROR' && (
        <div className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] p-3 text-[12px] text-[var(--status-danger)] space-y-1">
          <div><strong>Nguyên nhân:</strong> Không đọc được /a2a/incidents/summary ({errMsg}).</div>
          <div><strong>Khôi phục:</strong> Kiểm tra Bridge :8001 rồi bấm Thử lại.</div>
          <button type="button" onClick={() => void load()} className="mt-1 h-7 px-2.5 rounded border border-[var(--status-danger)]/40 bg-[var(--bg-surface)] text-[11px] font-semibold cursor-pointer">
            Thử lại
          </button>
        </div>
      )}

      {toast && (
        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-[11.5px] text-[var(--text-primary)] flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="px-1 font-bold cursor-pointer">×</button>
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[12px]">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
              <div className="text-[11px] text-[var(--text-muted)]">Tổng thông điệp</div>
              <div className="text-[18px] font-bold font-mono-tech tabular-nums text-[var(--text-primary)]">{data.total_messages ?? '—'}</div>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
              <div className="text-[11px] text-[var(--text-muted)]">CIRCUIT_TRIPPED</div>
              <div className="text-[18px] font-bold font-mono-tech tabular-nums text-[var(--status-danger)]">
                {data.circuit_tripped_count ?? '—'} ({data.circuit_tripped_pct ?? '—'}%)
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
              <div className="text-[11px] text-[var(--text-muted)]">ESCALATED</div>
              <div className="text-[18px] font-bold font-mono-tech tabular-nums text-[var(--status-warn)]">{data.escalated_count ?? '—'}</div>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
              <div className="text-[11px] text-[var(--text-muted)]">REPLIED_DONE</div>
              <div className="text-[18px] font-bold font-mono-tech tabular-nums text-[var(--status-ok)]">{data.replied_done_count ?? '—'}</div>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[300px] overflow-y-auto rounded-lg border border-[var(--border-hairline)]">
            <table className="w-full text-left text-[11.5px] border-collapse">
              <thead>
                <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                  <th className="px-2.5 py-1.5">Thông điệp</th>
                  <th className="px-2.5 py-1.5">Actor / Intent</th>
                  <th className="px-2.5 py-1.5">Trạng thái</th>
                  <th className="px-2.5 py-1.5">Nguyên nhân</th>
                  <th className="px-2.5 py-1.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.msg_id} className="border-b border-[var(--border-hairline)] last:border-b-0 hover:bg-[var(--bg-hover)]">
                    <td className="px-2.5 py-1.5 font-mono-tech">
                      <div className="font-semibold text-[var(--text-primary)]">{r.msg_id}</div>
                      <div className="text-[10px] text-[var(--text-muted)]">{r.work_id || '—'}</div>
                    </td>
                    <td className="px-2.5 py-1.5 font-mono-tech">
                      {r.to_actor_id || '—'} · {r.intent_code || '—'}
                    </td>
                    <td className="px-2.5 py-1.5">
                      <span className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-tech ${stateCls(r.state)}`}>
                        {r.state || 'UNKNOWN'}
                      </span>
                    </td>
                    <td className="px-2.5 py-1.5 font-mono-tech text-[10.5px] text-[var(--text-muted)]">
                      {r.root_cause || '—'}
                    </td>
                    <td className="px-2.5 py-1.5 text-right">
                      <button
                        type="button"
                        disabled={retryingId === r.msg_id}
                        onClick={() => void handleRetry(r.msg_id)}
                        className="h-7 px-2 rounded border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                      >
                        <RefreshCw className={`w-3 h-3 ${retryingId === r.msg_id ? 'animate-spin' : ''}`} />
                        <span>Retry</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
};
