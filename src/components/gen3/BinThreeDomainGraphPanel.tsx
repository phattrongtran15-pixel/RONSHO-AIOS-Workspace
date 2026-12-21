import React, { useCallback, useEffect, useState } from 'react';
import { GitBranch, RefreshCw } from 'lucide-react';

interface StoryNode {
  node_id: string;
  domain?: string;
  node_type: string;
  title: string;
  status: string;
  sha256_16?: string;
}

interface DominoInfo {
  root_node_id: string;
  ok: boolean;
  impacted_count: number;
  mitigations_count: number;
}

interface StoryGraphResp {
  nodes?: StoryNode[];
  nodes_returned_count?: number;
  edges_returned_count?: number;
  domains_3?: string[];
  domino_3domains?: Record<string, DominoInfo>;
}

const DOMAIN_FILTERS = ['ALL', 'SYSTEM_AIOS', 'WORK_OPS', 'PERSONAL_BRAIN'] as const;
type DomainFilter = (typeof DOMAIN_FILTERS)[number];

const DOMAIN_LABELS: Record<DomainFilter, string> = {
  ALL: 'Tất cả 3 Miền',
  SYSTEM_AIOS: '1. SYSTEM_AIOS',
  WORK_OPS: '2. WORK_OPS (PMC)',
  PERSONAL_BRAIN: '3. PERSONAL_BRAIN',
};

export const BinThreeDomainGraphPanel: React.FC<{ refreshSignal?: number }> = ({
  refreshSignal = 0,
}) => {
  const [domain, setDomain] = useState<DomainFilter>('ALL');
  const [data, setData] = useState<StoryGraphResp | null>(null);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const loadGraph = useCallback(
    async (forceRebuild = false) => {
      setLoading(true);
      setErrMsg(null);
      try {
        const qs = new URLSearchParams({ limit: '60' });
        if (domain !== 'ALL') qs.set('domain', domain);
        if (forceRebuild) qs.set('refresh', 'true');
        const res = await fetch(`/api/v2/bin/story-graph?${qs.toString()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`StoryGraph HTTP ${res.status}`);
        setData((await res.json()) as StoryGraphResp);
      } catch (e) {
        setErrMsg(e instanceof Error ? e.message : 'Lỗi tải Đồ thị 3 Miền');
      } finally {
        setLoading(false);
      }
    },
    [domain]
  );

  useEffect(() => {
    void loadGraph(false);
  }, [loadGraph, refreshSignal]);

  const nodes = data?.nodes || [];
  const domino = data?.domino_3domains || {};

  return (
    <section
      data-testid="bin-three-domain-graph-panel"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <GitBranch className="w-4 h-4 text-[var(--accent-primary)]" />
          <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
            Living Story Graph K2 · Đồ Thị Nhân Quả 3 Miền &amp; Domino
          </h3>
          <span className="px-2 py-0.5 rounded border border-[var(--status-ok)]/40 bg-[var(--status-ok-bg)] text-[var(--status-ok)] font-mono-tech text-[10.5px]">
            {data?.nodes_returned_count ?? nodes.length} nút · {data?.edges_returned_count ?? 0} cạnh
          </span>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadGraph(true)}
          className="h-8 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Đồng bộ Đồ thị K2</span>
        </button>
      </div>

      {errMsg && (
        <div className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] px-3 py-2 text-[12px] text-[var(--status-danger)]">
          {errMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {(['SYSTEM_AIOS', 'WORK_OPS', 'PERSONAL_BRAIN'] as const).map((dKey) => {
          const info = domino[dKey];
          return (
            <div key={dKey} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 text-[11.5px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech font-bold text-[var(--accent-kicker)]">{dKey}</span>
                <span className="font-mono-tech text-[10px] text-[var(--status-ok)]">
                  {info?.ok ? 'DOMINO READY' : 'IDLE'}
                </span>
              </div>
              <div className="mt-0.5 font-mono-tech text-[11px] text-[var(--text-primary)] truncate">
                Gốc: {info?.root_node_id || '—'}
              </div>
              <div className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
                Lan truyền 3-hop: {info?.impacted_count ?? 0} nút · Giảm chấn: {info?.mitigations_count ?? 0}
              </div>
            </div>
          );
        })}
      </div>

      <div
        role="tablist"
        aria-label="Bộ lọc miền Living Story Graph"
        className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-[11.5px]"
      >
        {DOMAIN_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={domain === f}
            onClick={() => setDomain(f)}
            className={`h-7 px-2.5 rounded-[var(--radius-sm)] border cursor-pointer shrink-0 ${
              domain === f
                ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {DOMAIN_LABELS[f]}
          </button>
        ))}
      </div>

      <div className="max-h-[220px] overflow-auto rounded-lg border border-[var(--border-hairline)]">
        <table className="w-full text-left border-collapse text-[11.5px]">
          <thead className="sticky top-0 bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="py-2 px-2.5">Miền</th>
              <th className="py-2 px-2.5">Mã Nút</th>
              <th className="py-2 px-2.5">Loại</th>
              <th className="py-2 px-2.5">Tiêu đề &amp; Bằng chứng</th>
              <th className="py-2 px-2.5">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {nodes.slice(0, 24).map((n) => (
              <tr key={n.node_id} className="hover:bg-[var(--bg-hover)]/50">
                <td className="py-1.5 px-2.5 font-mono-tech text-[10.5px] text-[var(--accent-kicker)] whitespace-nowrap">
                  {n.domain || 'SYSTEM_AIOS'}
                </td>
                <td className="py-1.5 px-2.5 font-mono-tech font-semibold text-[var(--text-primary)] whitespace-nowrap">
                  {n.node_id}
                </td>
                <td className="py-1.5 px-2.5 font-mono-tech text-[10.5px] text-[var(--text-secondary)] whitespace-nowrap">
                  {n.node_type}
                </td>
                <td className="py-1.5 px-2.5 text-[var(--text-primary)] truncate max-w-[340px]">{n.title}</td>
                <td className="py-1.5 px-2.5 font-mono-tech text-[10.5px] text-[var(--status-ok)] whitespace-nowrap">
                  {n.status}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
