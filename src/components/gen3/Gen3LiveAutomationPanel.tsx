import React, { useEffect, useMemo, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';

interface LiveFlowRow {
  flow_id: string;
  name_vi?: string;
  domain?: string;
  owner_block?: string;
  trigger_type?: string;
  execution_mode?: string;
  light?: string;
  age_minutes?: number | null;
}

interface LiveAutomationPayload {
  overall_light?: string;
  total_flows_count?: number | null;
  auto_flows_count?: number | null;
  manual_flows_count?: number | null;
  automation_pct?: number | null;
  flows?: LiveFlowRow[];
}

type LoadState = 'OK' | 'DEGRADED' | 'NO_DATA' | 'QUERY_ERROR';

function lightCls(light?: string): string {
  if (light === 'GREEN') return 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/40';
  if (light === 'YELLOW') return 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/40';
  if (light === 'RED') return 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/40';
  return 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)]';
}

export const Gen3LiveAutomationPanel: React.FC = () => {
  const [loadState, setLoadState] = useState<LoadState>('NO_DATA');
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [data, setData] = useState<LiveAutomationPayload | null>(null);
  const [modeFilter, setModeFilter] = useState('ALL');
  const [domainFilter, setDomainFilter] = useState('ALL');

  const load = async () => {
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

  const domains = useMemo(() => {
    const s = new Set<string>();
    for (const f of data?.flows || []) if (f.domain) s.add(f.domain);
    return ['ALL', ...Array.from(s)];
  }, [data]);

  const rows = useMemo(
    () =>
      (data?.flows || []).filter((f) => {
        if (modeFilter !== 'ALL' && f.execution_mode !== modeFilter) return false;
        if (domainFilter !== 'ALL' && f.domain !== domainFilter) return false;
        return true;
      }),
    [data, modeFilter, domainFilter]
  );

  return (
    <section
      data-testid="gen3-live-automation-panel"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--accent-primary)]" />
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Sổ Cái Automation Sống ({data?.total_flows_count ?? '—'} luồng)
            </h3>
            <span className={`px-2 py-0.5 rounded border text-[10.5px] font-mono-tech ${lightCls(data?.overall_light)}`}>
              {data?.overall_light || loadState} · {data?.automation_pct ?? '—'}% tự động
            </span>
          </div>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
            {data?.auto_flows_count ?? '—'} luồng tự động / {data?.manual_flows_count ?? '—'} thủ công từ :8001.
          </p>
        </div>
        <div className="flex items-center gap-2">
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
        <div className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] p-3 text-[12px] text-[var(--status-danger)]">
          Lỗi đọc /a2a/automations/live-status: {errMsg}. Kiểm tra Bridge :8001 rồi thử lại.
        </div>
      )}

      {data && (
        <div className="overflow-x-auto max-h-[340px] overflow-y-auto rounded-lg border border-[var(--border-hairline)]">
          <table className="w-full text-left text-[11.5px] border-collapse">
            <thead>
              <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                <th className="px-2.5 py-1.5">Luồng</th>
                <th className="px-2.5 py-1.5">Tên quy trình</th>
                <th className="px-2.5 py-1.5">Khối / Trigger</th>
                <th className="px-2.5 py-1.5">Chế độ</th>
                <th className="px-2.5 py-1.5">Đèn</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.flow_id} className="border-b border-[var(--border-hairline)] last:border-b-0 hover:bg-[var(--bg-hover)]">
                  <td className="px-2.5 py-1.5 font-mono-tech font-semibold text-[var(--text-primary)] whitespace-nowrap">{f.flow_id}</td>
                  <td className="px-2.5 py-1.5 text-[var(--text-primary)]">{f.name_vi || '—'}</td>
                  <td className="px-2.5 py-1.5 font-mono-tech text-[10.5px] text-[var(--text-muted)]">
                    {f.owner_block || '—'} · {f.trigger_type || '—'}
                  </td>
                  <td className="px-2.5 py-1.5 font-mono-tech text-[10.5px]">{f.execution_mode || '—'}</td>
                  <td className="px-2.5 py-1.5">
                    <span className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-tech ${lightCls(f.light)}`}>
                      {f.light || 'UNKNOWN'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
