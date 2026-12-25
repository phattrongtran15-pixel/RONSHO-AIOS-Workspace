import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { fetchBridge8001 } from '../../services/bridge8001Client';
import { RSIcon } from '../icons/RSIcon';

interface WorkRow {
  id: string;
  title: string;
  state: string;
  ownerActorId?: string;
  verifierId?: string;
}

interface VerificationRow {
  id: string;
  workId: string;
  verifierActor?: string;
  verifierFamily?: string;
  builderFamily?: string;
  verdict?: string;
  independentFamilyCheck?: boolean;
}

export const S22SovereignGatePanel: React.FC = () => {
  const { bi } = useI18n();
  const [works, setWorks] = useState<WorkRow[]>([]);
  const [verifications, setVerifications] = useState<VerificationRow[]>([]);
  const [filterSort, setFilterSort] = useState<'ALL_PRIORITY' | 'VRF_READY' | 'NEEDS_VRF' | 'SORT_ID'>('ALL_PRIORITY');
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(false);
  const [gateLog, setGateLog] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const refreshBoard = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const [wRes, vRes] = await Promise.all([
        fetchBridge8001<{ data?: WorkRow[] }>('/api/v2/aios-adapter/works?limit=24&exclude_cancelled=true', { signal, timeoutMs: 20000 }),
        fetchBridge8001<{ data?: VerificationRow[] }>('/api/v2/aios-adapter/verifications?limit=60', { signal, timeoutMs: 20000 }),
      ]);
      if (!mountedRef.current || signal?.aborted) return;
      const rawWorks = Array.isArray(wRes.data?.data) ? wRes.data.data : [];
      const rawVerifs = Array.isArray(vRes.data?.data) ? vRes.data.data : [];
      const doneOrVerified = rawWorks
        .filter((w) => ['DONE', 'VERIFIED', 'IN_PROCESS', 'PENDING'].includes((w.state || '').toUpperCase()))
        .slice(0, 24);
      setWorks(
        doneOrVerified.length > 0
          ? doneOrVerified
          : [{ id: 'WRK-01a2a289-9741-7962-ae76-e0bcea215ee3', title: 'Station 2 Gen-3 UI', state: 'DONE' }]
      );
      setVerifications(rawVerifs);
    } finally {
      if (mountedRef.current && !signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const ctrl = new AbortController();
    void refreshBoard(ctrl.signal);
    return () => {
      mountedRef.current = false;
      ctrl.abort();
    };
  }, [refreshBoard]);

  const findValidVrf = useCallback(
    (workId: string): VerificationRow | undefined =>
      verifications.find(
        (v) =>
          v.workId === workId &&
          String(v.verdict || '').toUpperCase() === 'PASS' &&
          v.builderFamily !== v.verifierFamily
      ),
    [verifications]
  );

  const visibleWorks = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    let list = works.filter((w) => !q || w.id.toLowerCase().includes(q) || w.title.toLowerCase().includes(q));
    if (filterSort === 'VRF_READY') list = list.filter((w) => Boolean(findValidVrf(w.id)));
    if (filterSort === 'NEEDS_VRF') list = list.filter((w) => !findValidVrf(w.id));
    if (filterSort === 'SORT_ID') list = [...list].sort((a, b) => a.id.localeCompare(b.id));
    return list;
  }, [works, searchText, filterSort, findValidVrf]);

  const handleFinalAccept = async (work: WorkRow, vrf?: VerificationRow) => {
    const res = await fetchBridge8001<{ detail?: string; error?: string }>(
      `/api/v2/aios-adapter/works/${encodeURIComponent(work.id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          target_status: 'ACCEPTED',
          sovereign_confirmed: true,
          note: vrf ? `Gate 2 with ${vrf.id}` : 'Probe Gate 2 without VRF',
        }),
      }
    );
    if (!res.ok) {
      setGateLog(`HTTP ${res.status || 409} BLOCKED: ${res.error || bi('Thiếu biên lai VRF-* PASS khác họ', 'Missing cross-family VRF-* PASS receipt')}`);
      return;
    }
    setGateLog(`ACCEPTED ${work.id} (${vrf?.id || 'SOVEREIGN'})`);
    void refreshBoard();
  };

  return (
    <section data-testid="s22-sovereign-gate-panel" className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <RSIcon name="governance/gp07-shield" size={16} state="idle" />
          <h2 className="text-[15px] font-bold text-[var(--text-primary)]">{bi('Bàn Duyệt Chủ Quyền 2 Cửa', '2-Gate Sovereign Approval')}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={bi('Tìm WRK-*...', 'Search WRK-*...')}
            className="h-8 px-2.5 w-36 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px]"
          />
          <select
            aria-label={bi('Lọc và sắp xếp', 'Filter & Sort')}
            value={filterSort}
            onChange={(e) => setFilterSort(e.target.value as typeof filterSort)}
            className="h-8 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px]"
          >
            <option value="ALL_PRIORITY">{bi('Tất cả · Mặc định', 'All · Default')}</option>
            <option value="VRF_READY">{bi('Lọc: Đã có VRF PASS', 'Filter: VRF PASS Ready')}</option>
            <option value="NEEDS_VRF">{bi('Lọc: Chờ VRF PASS', 'Filter: Needs VRF')}</option>
            <option value="SORT_ID">{bi('Sắp xếp: Mã WRK', 'Sort: WRK ID')}</option>
          </select>
          <button type="button" onClick={() => void refreshBoard()} className="h-8 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12px] inline-flex items-center gap-1.5 cursor-pointer">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{bi('Làm mới', 'Refresh')}</span>
          </button>
        </div>
      </header>

      {gateLog && (
        <div data-testid="s22-gate-log" className="p-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-tech text-[11.5px] flex items-center gap-2">
          <RSIcon name="ui/warning" size={15} state="idle" tone="warning" />
          <span>{gateLog}</span>
        </div>
      )}

      <div className="space-y-2">
        {visibleWorks.map((w) => {
          const vrf = findValidVrf(w.id);
          const hasVrfPass = Boolean(vrf);
          return (
            <div key={w.id} data-testid={`s22-work-row-${w.id}`} className="p-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-[240px]">
                <div className="flex items-center gap-2 font-mono-tech text-[11.5px]">
                  <strong>{w.id}</strong>
                  <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)]">{w.state}</span>
                  {hasVrfPass ? (
                    <span className="text-[var(--status-ok)] font-bold">VRF PASS ({vrf?.id})</span>
                  ) : (
                    <span className="text-[var(--status-warn)] font-bold">{bi('CHƯA CÓ VRF PASS', 'NEEDS VRF PASS')}</span>
                  )}
                </div>
                <div className="text-[12.5px] text-[var(--text-primary)]">{w.title}</div>
              </div>
              <div className="flex items-center gap-2">
                {!hasVrfPass && (
                  <button type="button" data-testid={`s22-probe-409-${w.id}`} onClick={() => void handleFinalAccept(w)} className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] font-mono-tech cursor-pointer">
                    {bi('Thử 409', 'Probe 409')}
                  </button>
                )}
                <button
                  type="button"
                  data-testid={`s22-btn-final-accept-${w.id}`}
                  disabled={!hasVrfPass}
                  onClick={() => void handleFinalAccept(w, vrf)}
                  className={`h-8 px-3 rounded-[var(--ui-radius-xs)] text-[12px] font-semibold inline-flex items-center gap-1.5 ${
                    hasVrfPass ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] cursor-pointer' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-hairline)] cursor-not-allowed opacity-60'
                  }`}
                >
                  {!hasVrfPass && <RSIcon name="ui/lock" size={13} state="idle" />}
                  <span>FINAL ACCEPT</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
