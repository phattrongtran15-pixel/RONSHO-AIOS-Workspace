import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pause, Play, RefreshCw, Search } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { useI18n } from '../../i18n/I18nContext';

interface LiveFlowRow {
  flow_id: string;
  name_vi?: string;
  domain?: string;
  owner_block?: string;
  trigger_type?: string;
  execution_mode?: string;
  light?: string;
  age_minutes?: number | null;
  total_recorded_runs?: number | null;
  status_reason?: string;
  evidence_table?: string;
}

interface LiveAutomationPayload {
  overall_light?: string;
  total_flows_count?: number | null;
  auto_flows_count?: number | null;
  manual_flows_count?: number | null;
  automation_pct?: number | null;
  lights_summary?: { GREEN?: number; YELLOW?: number; RED?: number };
  flows?: LiveFlowRow[];
}

type LoadState = 'OK' | 'DEGRADED' | 'NO_DATA' | 'QUERY_ERROR';

function lightCls(light?: string): string {
  if (light === 'GREEN') return 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/40';
  if (light === 'YELLOW') return 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/40';
  if (light === 'RED') return 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/40';
  return 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)]';
}

function fmtAge(min?: number | null): string {
  if (min == null || !Number.isFinite(min)) return '—';
  if (min < 1) return '<1p trước';
  if (min < 60) return `${Math.round(min)}p trước`;
  if (min < 1440) return `${Math.round(min / 60)}g trước`;
  return `${Math.round(min / 1440)}ng trước`;
}

export const Gen3LiveAutomationPanel: React.FC = () => {
  const { bi } = useI18n();
  const [loadState, setLoadState] = useState<LoadState>('NO_DATA');
  const [loading, setLoading] = useState(false);
  const [autoLive, setAutoLive] = useState(true);
  const [lastSync, setLastSync] = useState('');
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [data, setData] = useState<LiveAutomationPayload | null>(null);
  const [modeFilter, setModeFilter] = useState('ALL');
  const [domainFilter, setDomainFilter] = useState('ALL');
  const [lightFilter, setLightFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const res = await fetch('/a2a/automations/live-status', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as LiveAutomationPayload;
      setData(json);
      const flows = json.flows || [];
      if (flows.length === 0) setLoadState('NO_DATA');
      else if (json.overall_light && json.overall_light !== 'GREEN') setLoadState('DEGRADED');
      else setLoadState('OK');
      setLastSync(new Date().toLocaleTimeString('vi-VN', { hour12: false }));
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Lỗi kết nối :8001');
      setLoadState('QUERY_ERROR');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!autoLive) return;
    const id = window.setInterval(() => void load(), 15000);
    return () => window.clearInterval(id);
  }, [autoLive, load]);

  const domains = useMemo(() => {
    const s = new Set<string>();
    for (const f of data?.flows || []) if (f.domain) s.add(f.domain);
    return ['ALL', ...Array.from(s)];
  }, [data]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.flows || []).filter((f) => {
      if (modeFilter !== 'ALL' && f.execution_mode !== modeFilter) return false;
      if (domainFilter !== 'ALL' && f.domain !== domainFilter) return false;
      if (lightFilter !== 'ALL' && f.light !== lightFilter) return false;
      if (!q) return true;
      return (
        f.flow_id.toLowerCase().includes(q) ||
        (f.name_vi || '').toLowerCase().includes(q) ||
        (f.owner_block || '').toLowerCase().includes(q) ||
        (f.trigger_type || '').toLowerCase().includes(q)
      );
    });
  }, [data, modeFilter, domainFilter, lightFilter, query]);

  const lights = data?.lights_summary ?? { GREEN: 0, YELLOW: 0, RED: 0 };

  return (
    <section
      data-testid="gen3-live-automation-panel"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-[var(--status-ok)]/40 bg-[var(--status-ok-bg)] text-[var(--status-ok)] font-mono-tech text-[10px] font-bold">
              <span className={`w-1.5 h-1.5 rounded-full bg-[var(--status-ok)] ${autoLive ? 'animate-pulse' : ''}`} />
              {autoLive ? 'ONTIME 15s' : 'PAUSED'}
            </span>
            <RSIcon name="governance/heartbeat" size={15} state="idle" />
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              {bi('Sổ Cái Tự Động Hóa Sống', 'Live Operational Flows')} ({data?.total_flows_count ?? '—'})
            </h3>
            <span className={`px-2 py-0.5 rounded border text-[10.5px] font-mono-tech ${lightCls(data?.overall_light)}`}>
              {data?.overall_light || loadState} · {data?.automation_pct ?? '—'}% tự động
            </span>
            {lastSync && (
              <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">· {lastSync}</span>
            )}
          </div>
          <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5 font-mono-tech">
            {data?.auto_flows_count ?? '—'} AUTO · {data?.manual_flows_count ?? '—'} MANUAL · Xanh {lights.GREEN ?? 0} · Vàng {lights.YELLOW ?? 0} · Đỏ {lights.RED ?? 0}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm luồng, khối B01..B10..."
              className="h-8 pl-8 pr-2.5 w-[180px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
          <select
            aria-label="Lọc đèn trạng thái"
            value={lightFilter}
            onChange={(e) => setLightFilter(e.target.value)}
            className="h-8 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] text-[var(--text-primary)]"
          >
            <option value="ALL">Mọi đèn</option>
            <option value="GREEN">Xanh ({lights.GREEN ?? 0})</option>
            <option value="YELLOW">Vàng ({lights.YELLOW ?? 0})</option>
            <option value="RED">Đỏ ({lights.RED ?? 0})</option>
          </select>
          <select
            aria-label="Lọc chế độ chạy"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="h-8 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] text-[var(--text-primary)]"
          >
            <option value="ALL">Mọi chế độ</option>
            <option value="AUTO">AUTO</option>
            <option value="MANUAL">MANUAL</option>
          </select>
          <select
            aria-label="Lọc miền Automation"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="h-8 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] text-[var(--text-primary)]"
          >
            {domains.map((d) => (
              <option key={d} value={d}>{d === 'ALL' ? 'Mọi miền' : d}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setAutoLive((v) => !v)}
            className="h-8 px-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] inline-flex items-center gap-1 cursor-pointer"
          >
            {autoLive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Quét</span>
          </button>
        </div>
      </div>

      {loadState === 'QUERY_ERROR' && (
        <div className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] p-3 text-[12px] text-[var(--status-danger)]">
          Lỗi đọc /a2a/automations/live-status: {errMsg}. Kiểm tra Bridge :8001 rồi thử lại.
        </div>
      )}

      {data && (
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto rounded-lg border border-[var(--border-hairline)]">
          <table className="w-full text-left text-[11.5px] border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                <th className="px-2.5 py-2">Flow ID</th>
                <th className="px-2.5 py-2">Workflow Name</th>
                <th className="px-2.5 py-2">Owner / Trigger</th>
                <th className="px-2.5 py-2">Mode</th>
                <th className="px-2.5 py-2 text-right">Runs / Age</th>
                <th className="px-2.5 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-[var(--text-muted)]">
                    Không có luồng Automation khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                rows.map((f) => (
                  <tr
                    key={f.flow_id}
                    className="border-b border-[var(--border-hairline)] last:border-b-0 hover:bg-[var(--bg-hover)]"
                  >
                    <td className="px-2.5 py-2 font-mono-tech font-semibold text-[var(--text-primary)] whitespace-nowrap">
                      {f.flow_id}
                    </td>
                    <td className="px-2.5 py-2 text-[var(--text-primary)]">
                      <div>{f.name_vi || '—'}</div>
                      {f.evidence_table && (
                        <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                          Sổ cái: {f.evidence_table}
                        </div>
                      )}
                    </td>
                    <td className="px-2.5 py-2 font-mono-tech text-[10.5px] text-[var(--text-muted)] whitespace-nowrap">
                      {f.owner_block || '—'} · {f.trigger_type || '—'}
                    </td>
                    <td className="px-2.5 py-2 font-mono-tech text-[10.5px] whitespace-nowrap">
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          f.execution_mode === 'AUTO'
                            ? 'border-[var(--status-ok)]/35 bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {f.execution_mode || '—'}
                      </span>
                    </td>
                    <td className="px-2.5 py-2 font-mono-tech text-[10.5px] text-right whitespace-nowrap tabular-nums">
                      <div className="text-[var(--text-primary)] font-semibold">
                        {f.total_recorded_runs != null ? `${f.total_recorded_runs.toLocaleString()} lượt` : '—'}
                      </div>
                      <div className="text-[var(--text-muted)]">{fmtAge(f.age_minutes)}</div>
                    </td>
                    <td className="px-2.5 py-2 whitespace-nowrap">
                      <span
                        title={f.status_reason || ''}
                        className={`px-2 py-0.5 rounded border font-mono-tech text-[10px] font-bold ${lightCls(f.light)}`}
                      >
                        {f.light || 'UNKNOWN'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
