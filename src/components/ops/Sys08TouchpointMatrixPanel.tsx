import React, { useEffect, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';

interface MatrixCell {
  signal: 'GREEN' | 'YELLOW' | 'RED' | 'GRAY_NA' | string;
  note?: string;
}

interface MatrixRow {
  ai_home: string;
  axes: Record<string, MatrixCell>;
}

interface StationRow {
  station: string;
  axis: string;
  signal: string;
  words_loaded: number;
  chars_loaded: number;
  bytes_loaded: number;
  tokens_est: number;
  quota_used_pct: number;
  content_manifest: string[];
}

interface Sys08Payload {
  snapshot_id?: string;
  measured_at_utc?: string;
  zero_token_cost?: boolean;
  axes?: string[];
  stations?: StationRow[];
  matrix?: MatrixRow[];
  signal_counts?: Record<string, number>;
}

const AXIS_LABELS: Record<string, string> = {
  AX1_IDENTITY_ISOLATION: 'Trục 1 · Định danh & Cách ly',
  AX2_WAKEUP_MEMORY: 'Trục 2 · Wakeup & Trí nhớ',
  AX3_LANE_RULES_TOOLS: 'Trục 3 · Làn E1/E3 & Luật',
  AX4_CLOSE_SYNC_GP07: 'Trục 4 · Kết ca & GP-07',
};

function signalPillClass(sig: string): string {
  if (sig === 'GREEN') return 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/40';
  if (sig === 'YELLOW') return 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/40';
  if (sig === 'RED') return 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/40';
  return 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)]';
}

export const Sys08TouchpointMatrixPanel: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const [data, setData] = useState<Sys08Payload | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/a2a/telemetry/sys08', { cache: 'no-store' });
      if (!res.ok) {
        setOffline(true);
        return;
      }
      setOffline(false);
      setData((await res.json()) as Sys08Payload);
    } catch {
      setOffline(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const axes = data?.axes || Object.keys(AXIS_LABELS);
  const matrix = data?.matrix || [];
  const stations = data?.stations || [];
  const counts = data?.signal_counts || {};

  return (
    <section
      data-testid="sys08-touchpoint-panel"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--accent-primary)]" />
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              SYS-08 Touchpoint Telemetry · Ma Trận 4×8 &amp; 5 Trạm
            </h3>
            <span className="text-[10.5px] font-mono-tech px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
              0-TOKEN PROBE
            </span>
          </div>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
            Tải ngữ cảnh S1..S5 &amp; Đèn tín hiệu 4 Trục × 8 Nhà AI từ :8001.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Đo lại SYS-08</span>
        </button>
      </div>

      {offline && (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--status-warn-bg)] text-[var(--status-warn)] px-3 py-2 text-[12px]">
          Bridge :8001 chưa phản hồi /a2a/telemetry/sys08.
        </div>
      )}

      {!offline && data && (
        <>
          <div className="flex flex-wrap gap-2 text-[11px] font-mono-tech">
            <span className="px-2 py-0.5 rounded border border-[var(--status-ok)]/40 bg-[var(--status-ok-bg)] text-[var(--status-ok)]">
              GREEN: {counts.GREEN ?? 0}
            </span>
            <span className="px-2 py-0.5 rounded border border-[var(--status-warn)]/40 bg-[var(--status-warn-bg)] text-[var(--status-warn)]">
              YELLOW: {counts.YELLOW ?? 0}
            </span>
            <span className="px-2 py-0.5 rounded border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] text-[var(--status-danger)]">
              RED: {counts.RED ?? 0}
            </span>
            <span className="px-2 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
              N/A: {counts.GRAY_NA ?? 0}
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
            <table className="w-full text-left text-[12px] border-collapse">
              <thead>
                <tr className="bg-[var(--bg-elevated)] text-[var(--text-secondary)] font-semibold">
                  <th className="px-3 py-2 border-b border-[var(--border-hairline)]">Nhà AI (8 Homes)</th>
                  {axes.map((ax) => (
                    <th key={ax} className="px-3 py-2 border-b border-[var(--border-hairline)]">
                      {AXIS_LABELS[ax] || ax}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => (
                  <tr
                    key={row.ai_home}
                    className="border-b border-[var(--border-hairline)] last:border-b-0 hover:bg-[var(--bg-hover)]"
                  >
                    <td className="px-3 py-2 font-mono-tech font-bold text-[var(--text-primary)] whitespace-nowrap">
                      {row.ai_home}
                    </td>
                    {axes.map((ax) => {
                      const cell = row.axes?.[ax] || { signal: 'GRAY_NA', note: '' };
                      return (
                        <td key={ax} className="px-3 py-2 align-top">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-mono-tech border ${signalPillClass(cell.signal)}`}
                          >
                            {cell.signal}
                          </span>
                          {cell.note && (
                            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{cell.note}</div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {stations.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
              <table className="w-full text-left text-[12px] border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-elevated)] text-[var(--text-secondary)] font-semibold">
                    <th className="px-3 py-2 border-b border-[var(--border-hairline)]">Trạm (S1..S5)</th>
                    <th className="px-3 py-2 border-b border-[var(--border-hairline)]">Đèn</th>
                    <th className="px-3 py-2 border-b border-[var(--border-hairline)]">Tải ngữ cảnh</th>
                    <th className="px-3 py-2 border-b border-[var(--border-hairline)]">Quota %</th>
                    <th className="px-3 py-2 border-b border-[var(--border-hairline)]">Nội dung</th>
                  </tr>
                </thead>
                <tbody>
                  {stations.map((st) => (
                    <tr
                      key={st.station}
                      className="border-b border-[var(--border-hairline)] last:border-b-0 hover:bg-[var(--bg-hover)]"
                    >
                      <td className="px-3 py-2 font-mono-tech font-semibold text-[var(--text-primary)] whitespace-nowrap">
                        {st.station}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-mono-tech border ${signalPillClass(st.signal)}`}
                        >
                          {st.signal}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                        {st.words_loaded}w · {st.chars_loaded}c · ~{st.tokens_est} tok
                      </td>
                      <td className="px-3 py-2 font-mono-tech text-[11px]">{st.quota_used_pct}%</td>
                      <td className="px-3 py-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
                        {(st.content_manifest || []).join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
};
