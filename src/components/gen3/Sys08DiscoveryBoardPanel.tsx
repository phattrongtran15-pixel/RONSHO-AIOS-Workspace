import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, ShieldCheck, Layers, Wrench, Trash2 } from 'lucide-react';

interface AttestedItem {
  home_id: string;
  card_id?: string;
  display_name?: string;
  model_family?: string;
  triage_class?: string;
  quota_card_hint?: string;
  config_location?: string;
  overall_status?: string;
  allow_card?: boolean;
  counts?: { pass?: number; warn?: number; deferred?: number; fail?: number };
  hard_enforced_zones?: number;
  total_zones?: number;
  found_dirs?: string[];
  recommended_wiring_target?: string;
}

interface HygieneItem {
  home_id: string;
  triage_class?: string;
  found_dirs?: string[];
  recommended_action?: string;
}

interface DiscoveryCounts {
  total_discovered?: number;
  core_wired?: number;
  wave1_priority?: number;
  wave2_backlog?: number;
  active_unwired_total?: number;
  route_c_hygiene?: number;
  opa_allow_count?: number;
}

interface DiscoveryBoardPayload {
  status?: string;
  schema?: string;
  zero_core_mutation?: boolean;
  counts?: DiscoveryCounts;
  lanes?: {
    core_wired?: AttestedItem[];
    wave1_priority?: AttestedItem[];
    wave2_backlog?: AttestedItem[];
    route_c_hygiene?: HygieneItem[];
  };
}

type LaneKey = 'wave1_priority' | 'core_wired' | 'wave2_backlog' | 'route_c_hygiene';

function statusBadgeClass(status?: string): string {
  const s = (status || '').toUpperCase();
  if (s === 'PASS' || s === 'GREEN' || s === 'OK') {
    return 'border-[var(--status-ok)]/40 bg-[var(--status-ok-bg)] text-[var(--status-ok)]';
  }
  if (s === 'FAIL' || s === 'RED' || s === 'BLOCKED') {
    return 'border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] text-[var(--status-danger)]';
  }
  return 'border-[var(--status-warn)]/40 bg-[var(--status-warn-bg)] text-[var(--status-warn)]';
}

function DiscoveryKpiStrip({
  counts,
  lane,
  onSelect,
}: {
  counts: DiscoveryCounts;
  lane: LaneKey;
  onSelect: (k: LaneKey) => void;
}) {
  const tabs: Array<{ key: LaneKey; label: string; count: number; icon: React.ReactNode }> = [
    { key: 'wave1_priority', label: 'Wave 1 Ưu tiên', count: counts.wave1_priority ?? 0, icon: <Wrench className="w-3.5 h-3.5" /> },
    { key: 'core_wired', label: 'Lõi đã nối', count: counts.core_wired ?? 0, icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { key: 'wave2_backlog', label: 'Wave 2 Chờ nối', count: counts.wave2_backlog ?? 0, icon: <Layers className="w-3.5 h-3.5" /> },
    { key: 'route_c_hygiene', label: 'Route C Dọn 7d', count: counts.route_c_hygiene ?? 0, icon: <Trash2 className="w-3.5 h-3.5" /> },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
      <div className="rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
        <div className="text-[10.5px] text-[var(--text-muted)]">Tổng quét thực tế</div>
        <div className="font-mono-tech text-[18px] font-bold text-[var(--text-primary)] tabular-nums">
          {counts.total_discovered ?? '—'}
        </div>
      </div>
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          onClick={() => onSelect(t.key)}
          className={`text-left rounded-[var(--radius-sm)] border px-3 py-2 cursor-pointer transition-colors ${
            lane === t.key
              ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]/60'
          }`}
        >
          <div className="flex items-center justify-between text-[10.5px] text-[var(--text-muted)]">
            <span>{t.label}</span>
            {t.icon}
          </div>
          <div className="font-mono-tech text-[18px] font-bold text-[var(--text-primary)] tabular-nums">
            {t.count}
          </div>
        </button>
      ))}
    </div>
  );
}

function AttestedLaneTable({ items }: { items: AttestedItem[] }) {
  if (items.length === 0) {
    return (
      <div className="px-3 py-6 text-center text-[12px] text-[var(--text-muted)]">
        Không có Nhà AI nào khớp bộ lọc hiện tại.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-[12px]">
        <thead>
          <tr className="border-b border-[var(--border-hairline)] text-[10.5px] uppercase tracking-wide text-[var(--text-muted)]">
            <th className="py-2 px-3 font-semibold">Nhà AI / Họ Model</th>
            <th className="py-2 px-3 font-semibold">9 Điểm SYS-08</th>
            <th className="py-2 px-3 font-semibold">Trạng Thái OPA</th>
            <th className="py-2 px-3 font-semibold">Thẻ Quota &amp; Đích Nối</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-hairline)]">
          {items.map((item) => {
            const c = item.counts || {};
            return (
              <tr key={item.home_id} className="hover:bg-[var(--bg-elevated)]/50">
                <td className="py-2 px-3 align-top">
                  <div className="font-semibold text-[var(--text-primary)]">{item.display_name || item.home_id}</div>
                  <div className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
                    {item.home_id} · {item.model_family || 'UNKNOWN'}
                  </div>
                </td>
                <td className="py-2 px-3 align-top font-mono-tech text-[11px] tabular-nums">
                  <div className="font-semibold text-[var(--text-primary)]">
                    {item.hard_enforced_zones ?? 0}/{item.total_zones ?? 9} Hard
                  </div>
                  <div className="text-[10.5px] text-[var(--text-muted)]">
                    P:{c.pass ?? 0} · W:{c.warn ?? 0} · D:{c.deferred ?? 0} · F:{c.fail ?? 0}
                  </div>
                </td>
                <td className="py-2 px-3 align-top">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full border font-mono-tech text-[10px] font-bold ${statusBadgeClass(item.overall_status)}`}>
                      {item.overall_status || 'WARN'}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[10px] text-[var(--text-secondary)]">
                      {item.allow_card ? 'OPA ALLOW' : 'OPA HOLD'}
                    </span>
                  </div>
                </td>
                <td className="py-2 px-3 align-top">
                  <div className="font-mono-tech text-[11px] text-[var(--accent-kicker)] break-all">
                    {item.quota_card_hint || 'UNASSIGNED'}
                  </div>
                  <div className="font-mono-tech text-[10.5px] text-[var(--text-muted)] break-all">
                    {item.recommended_wiring_target || item.config_location || '—'}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function HygieneLaneTable({ items }: { items: HygieneItem[] }) {
  if (items.length === 0) {
    return (
      <div className="px-3 py-6 text-center text-[12px] text-[var(--text-muted)]">
        Không có mục Route C nào khớp bộ lọc.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-[12px]">
        <thead>
          <tr className="border-b border-[var(--border-hairline)] text-[10.5px] uppercase tracking-wide text-[var(--text-muted)]">
            <th className="py-2 px-3 font-semibold">Định Danh</th>
            <th className="py-2 px-3 font-semibold">Phân Loại</th>
            <th className="py-2 px-3 font-semibold">Thư Mục Phát Hiện</th>
            <th className="py-2 px-3 font-semibold">Khuyến Nghị SOP-07</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-hairline)]">
          {items.map((item) => (
            <tr key={item.home_id} className="hover:bg-[var(--bg-elevated)]/50">
              <td className="py-2 px-3 font-mono-tech text-[11px] font-semibold text-[var(--text-primary)]">{item.home_id}</td>
              <td className="py-2 px-3 font-mono-tech text-[10.5px] text-[var(--text-secondary)]">{item.triage_class || 'DORMANT_OR_CACHE'}</td>
              <td className="py-2 px-3 font-mono-tech text-[10.5px] text-[var(--text-muted)] break-all">{(item.found_dirs || []).join(', ') || '—'}</td>
              <td className="py-2 px-3 font-mono-tech text-[10.5px] text-[var(--status-warn)]">{item.recommended_action || 'SOP07_INSPECT_OR_QUARANTINE_7D'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Sys08DiscoveryBoardPanel: React.FC = () => {
  const [data, setData] = useState<DiscoveryBoardPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [lane, setLane] = useState<LaneKey>('wave1_priority');
  const [query, setQuery] = useState('');

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const res = await fetch('/a2a/sys08/discovery-board', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData((await res.json()) as DiscoveryBoardPayload);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Lỗi kết nối :8001');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const counts = data?.counts || {};
  const lanes = data?.lanes || {};
  const q = query.trim().toLowerCase();

  const filteredAttested = useMemo(() => {
    if (lane === 'route_c_hygiene') return [];
    const list = lanes[lane] || [];
    if (!q) return list;
    return list.filter((x) =>
      `${x.home_id} ${x.display_name || ''} ${x.model_family || ''} ${x.quota_card_hint || ''}`.toLowerCase().includes(q),
    );
  }, [lane, lanes, q]);

  const filteredHygiene = useMemo(() => {
    if (lane !== 'route_c_hygiene') return [];
    const list = lanes.route_c_hygiene || [];
    if (!q) return list;
    return list.filter((x) => `${x.home_id} ${(x.found_dirs || []).join(' ')}`.toLowerCase().includes(q));
  }, [lane, lanes, q]);

  return (
    <div className="space-y-3" data-testid="sys08-discovery-board-panel">
      <DiscoveryKpiStrip counts={counts} lane={lane} onSelect={setLane} />
      {errMsg && (
        <div className="rounded-[var(--radius-sm)] border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] px-3 py-2 text-[12px] text-[var(--status-danger)]">
          Không tải được /a2a/sys08/discovery-board ({errMsg}).
        </div>
      )}
      <div className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--text-primary)]">
            <span>Bảng Phân Làn 9 Điểm SYS-08</span>
            <span className="font-mono-tech text-[10.5px] text-[var(--status-ok)]">OPA Allow: {counts.opa_allow_count ?? 0}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Lọc Nhà AI / Quota..."
                className="h-7 pl-7 pr-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] text-[var(--text-primary)] w-44"
              />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadBoard()}
              className="h-7 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span>Quét lại</span>
            </button>
          </div>
        </div>
        {lane === 'route_c_hygiene' ? <HygieneLaneTable items={filteredHygiene} /> : <AttestedLaneTable items={filteredAttested} />}
      </div>
    </div>
  );
};
