import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';

interface MatrixCell {
  category: string;
  item_id: string;
  label: string;
  target_file?: string;
  expected_sha256?: string;
  live_sha256?: string;
  light: 'GREEN' | 'YELLOW' | 'RED' | string;
  reason?: string;
}

interface RedIncident {
  item_id?: string;
  breaking_ai?: string;
  work_id?: string;
  commit_sha?: string;
  reason?: string;
}

interface CircuitMatrixPayload {
  overall_light?: string;
  baseline_seal_state?: string;
  total_cells?: number;
  counts?: Record<string, number>;
  red_incidents?: RedIncident[];
  cells?: MatrixCell[];
}

type LoadState = 'OK' | 'DEGRADED' | 'NO_DATA' | 'QUERY_ERROR';

function lightCls(light?: string): string {
  if (light === 'GREEN') return 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/40';
  if (light === 'YELLOW') return 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/40';
  if (light === 'RED') return 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/40';
  return 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)]';
}

export const CircuitPanelMatrix: React.FC = () => {
  const [loadState, setLoadState] = useState<LoadState>('NO_DATA');
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [data, setData] = useState<CircuitMatrixPayload | null>(null);
  const [catFilter, setCatFilter] = useState('ALL');
  const [lightFilter, setLightFilter] = useState('ALL');
  const [q, setQ] = useState('');

  const load = async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const res = await fetch('/a2a/circuit-panel/matrix', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as CircuitMatrixPayload;
      const cells = json.cells || [];
      setData(json);
      if (cells.length === 0) setLoadState('NO_DATA');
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

  const categories = useMemo(() => {
    const s = new Set<string>();
    for (const c of data?.cells || []) if (c.category) s.add(c.category);
    return ['ALL', ...Array.from(s)];
  }, [data]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data?.cells || []).filter((c) => {
      if (catFilter !== 'ALL' && c.category !== catFilter) return false;
      if (lightFilter !== 'ALL' && c.light !== lightFilter) return false;
      if (term && !`${c.item_id} ${c.label} ${c.target_file || ''}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [data, catFilter, lightFilter, q]);

  const counts = data?.counts || {};
  const reds = data?.red_incidents || [];

  return (
    <section
      data-testid="circuit-panel-matrix"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <RSIcon name="governance/heartbeat" size={15} state="idle" />
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Health Checks 1-1 ({data?.total_cells ?? '—'} items)
            </h3>
            <span className={`px-2 py-0.5 rounded border text-[10.5px] font-mono-tech ${lightCls(data?.overall_light)}`}>
              {data?.overall_light || loadState} · {data?.baseline_seal_state || 'UNKNOWN'}
            </span>
          </div>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
            Đối chiếu SHA-256 &amp; truy vết thủ phạm (breaking_ai, work_id, commit_sha).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Kiểm tra Cầu Dao</span>
        </button>
      </div>

      {loadState === 'QUERY_ERROR' && (
        <div className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] p-3 text-[12px] text-[var(--status-danger)] space-y-1">
          <div><strong>Nguyên nhân:</strong> Không đọc được /a2a/circuit-panel/matrix ({errMsg}).</div>
          <div><strong>Khôi phục:</strong> Kiểm tra Bridge :8001 và bấm Thử lại.</div>
          <button type="button" onClick={() => void load()} className="mt-1 h-7 px-2.5 rounded border border-[var(--status-danger)]/40 bg-[var(--bg-surface)] text-[11px] font-semibold cursor-pointer">
            Thử lại
          </button>
        </div>
      )}

      {data && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tech">
            <span className={`px-2 py-0.5 rounded border ${lightCls('GREEN')}`}>GREEN: {counts.GREEN ?? '—'}</span>
            <span className={`px-2 py-0.5 rounded border ${lightCls('YELLOW')}`}>YELLOW: {counts.YELLOW ?? '—'}</span>
            <span className={`px-2 py-0.5 rounded border ${lightCls('RED')}`}>RED: {counts.RED ?? '—'}</span>

            <select
              aria-label="Lọc nhóm Cầu Dao"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="ml-auto h-7 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] text-[var(--text-primary)]"
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c === 'ALL' ? 'Mọi nhóm' : c}</option>
              ))}
            </select>

            <select
              aria-label="Lọc đèn Cầu Dao"
              value={lightFilter}
              onChange={(e) => setLightFilter(e.target.value)}
              className="h-7 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] text-[var(--text-primary)]"
            >
              <option value="ALL">Mọi đèn</option>
              <option value="GREEN">GREEN</option>
              <option value="YELLOW">YELLOW</option>
              <option value="RED">RED</option>
            </select>

            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm ô, tệp..."
              className="h-7 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] text-[var(--text-primary)] w-36"
            />
          </div>

          {reds.length > 0 && (
            <div className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] p-2.5 text-[11.5px] space-y-1">
              <div className="font-semibold text-[var(--status-danger)]">Truy vết ô RED ({reds.length}):</div>
              {reds.slice(0, 5).map((r, i) => (
                <div key={i} className="font-mono-tech text-[11px]">
                  {r.item_id || '—'} · AI: {r.breaking_ai || '—'} · WRK: {r.work_id || '—'} · Commit: {(r.commit_sha || '').slice(0, 8) || '—'}
                </div>
              ))}
            </div>
          )}

          <div className="overflow-x-auto max-h-[340px] overflow-y-auto rounded-lg border border-[var(--border-hairline)]">
            <table className="w-full text-left text-[11.5px] border-collapse">
              <thead>
                <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                  <th className="px-2.5 py-1.5">Ô / Nhóm</th>
                  <th className="px-2.5 py-1.5">Tên tính năng</th>
                  <th className="px-2.5 py-1.5">Đèn</th>
                  <th className="px-2.5 py-1.5">Tệp đích &amp; SHA-256</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.item_id} className="border-b border-[var(--border-hairline)] last:border-b-0 hover:bg-[var(--bg-hover)]">
                    <td className="px-2.5 py-1.5 font-mono-tech whitespace-nowrap">
                      <div className="font-semibold text-[var(--text-primary)]">{c.item_id}</div>
                      <div className="text-[10px] text-[var(--text-muted)]">{c.category}</div>
                    </td>
                    <td className="px-2.5 py-1.5 text-[var(--text-primary)]">{c.label}</td>
                    <td className="px-2.5 py-1.5">
                      <span className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-tech ${lightCls(c.light)}`}>
                        {c.light}
                      </span>
                    </td>
                    <td className="px-2.5 py-1.5 font-mono-tech text-[10.5px] text-[var(--text-muted)]">
                      <div>{c.target_file || '—'}</div>
                      <div>live:{(c.live_sha256 || '').slice(0, 10) || '—'}</div>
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
