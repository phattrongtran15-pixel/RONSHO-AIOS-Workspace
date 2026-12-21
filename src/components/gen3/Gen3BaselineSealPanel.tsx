import React, { useEffect, useState } from 'react';
import { Lock, RefreshCw } from 'lucide-react';

interface BaselineGen3Payload {
  seal_state?: string;
  drifted_sources?: string[];
  baseline_file_sha256?: string;
  baseline?: {
    schema?: string;
    contract_id?: string;
    version?: string;
    core_blocks_10?: unknown[];
    sys08_9zones?: unknown[];
    topology_tree_7_plus_1?: { main_folders?: unknown[] };
  };
}

type LoadState = 'OK' | 'DEGRADED' | 'NO_DATA' | 'QUERY_ERROR';

export const Gen3BaselineSealPanel: React.FC = () => {
  const [loadState, setLoadState] = useState<LoadState>('NO_DATA');
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [data, setData] = useState<BaselineGen3Payload | null>(null);

  const load = async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const res = await fetch('/a2a/baseline/gen3?verify=true', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as BaselineGen3Payload;
      setData(json);
      if (!json.baseline) setLoadState('NO_DATA');
      else if (json.seal_state !== 'SEALED_MATCH' || (json.drifted_sources || []).length > 0) setLoadState('DEGRADED');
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

  const drifted = data?.drifted_sources || [];

  return (
    <section
      data-testid="gen3-baseline-seal-panel"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Lock className="w-4 h-4 text-[var(--accent-primary)]" />
          <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
            Contract Baseline Gen 3 ({data?.baseline?.contract_id || 'GEN3'})
          </h3>
          <span
            className={`px-2 py-0.5 rounded border text-[10.5px] font-mono-tech ${
              loadState === 'OK'
                ? 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/40'
                : loadState === 'DEGRADED'
                  ? 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/40'
                  : 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/40'
            }`}
          >
            {data?.seal_state || loadState}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Xác minh Niêm phong</span>
        </button>
      </div>

      {loadState === 'QUERY_ERROR' && (
        <div className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] p-2.5 text-[12px] text-[var(--status-danger)]">
          Lỗi đọc /a2a/baseline/gen3: {errMsg}. Kiểm tra Bridge :8001 rồi thử lại.
        </div>
      )}

      {data && (
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-mono-tech text-[var(--text-secondary)]">
          <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            SHA: {(data.baseline_file_sha256 || '').slice(0, 16) || '—'}
          </span>
          <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            10 Core Blocks: {Array.isArray(data.baseline?.core_blocks_10) ? data.baseline?.core_blocks_10.length : '—'}
          </span>
          <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            9 Điểm SYS-08: {Array.isArray(data.baseline?.sys08_9zones) ? data.baseline?.sys08_9zones.length : '—'}
          </span>
          <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            Lệch chuẩn: {drifted.length}
          </span>
        </div>
      )}
    </section>
  );
};
