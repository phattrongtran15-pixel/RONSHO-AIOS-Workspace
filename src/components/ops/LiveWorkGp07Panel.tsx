import React, { useMemo, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useAiosAdapter } from '../../state/AiosAdapterContext';
import type { CanonicalWorkState } from '../../types/controlCenter';

export const LiveWorkGp07Panel: React.FC = () => {
  const { snapshot, refreshSnapshot, isRefreshing } = useControlCenter();
  const { adapter, isWriteBlocked } = useAiosAdapter();

  const [tab, setTab] = useState<'GP07_APPROVE' | 'LIVE_WORKS'>('GP07_APPROVE');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CanonicalWorkState>('ALL');
  const [q, setQ] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const allWorks = snapshot.works ?? [];

  const workCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const w of allWorks) {
      counts[w.state] = (counts[w.state] || 0) + 1;
    }
    return counts;
  }, [allWorks]);

  const gp07Queue = useMemo(() => {
    const term = q.trim().toLowerCase();
    return allWorks
      .filter((w) => w.state === 'DONE' || w.state === 'VERIFIED' || w.needsRon)
      .filter((w) => {
        if (!term) return true;
        return `${w.id} ${w.title} ${w.ownerActorId} ${w.verifierId ?? ''}`.toLowerCase().includes(term);
      });
  }, [allWorks, q]);

  const liveWorks = useMemo(() => {
    const term = q.trim().toLowerCase();
    return allWorks.filter((w) => {
      if (statusFilter !== 'ALL' && w.state !== statusFilter) return false;
      if (term && !`${w.id} ${w.title} ${w.ownerActorId}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [allWorks, statusFilter, q]);

  const toggleAll = () => {
    if (selectedIds.size === gp07Queue.length && gp07Queue.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(gp07Queue.map((g) => g.id)));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runBatchAction = async (workIds: string[], action: 'ASSIGN_VERIFIER' | 'RON_ACCEPT') => {
    if (!workIds.length || busy) return;
    if (isWriteBlocked) {
      setToast('Đang khóa ghi (Bridge :8001 ngoại tuyến).');
      return;
    }
    setBusy(true);
    let ok = 0;
    let fail = 0;

    for (let i = 0; i < workIds.length; i++) {
      const wid = workIds[i];
      const item = allWorks.find((w) => w.id === wid);
      setToast(`Đang chạy ${action} (${i + 1}/${workIds.length})...`);
      try {
        if (action === 'RON_ACCEPT') {
          const res = await adapter.actUpdateWorkStatus({
            work_id: wid,
            status: 'ACCEPTED',
            sovereign_confirmed: true,
            note: 'Ron Duyệt (ACCEPT) qua Native GP-07 Panel',
          });
          if (res.ok) ok++;
          else fail++;
        } else {
          const builder = (item?.ownerActorId || 'ANTIGRAVITY_EXEC').toUpperCase();
          const preferred = builder.includes('CODEX') ? 'KILO_EXEC' : 'CODEX_EXEC';
          const res = await fetch('/api/v2/convergence/dispatch_verifier', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              work_id: wid,
              builder_actor_id: builder,
              verifier_actor_id: preferred,
            }),
          });
          if (res.ok) ok++;
          else fail++;
        }
      } catch {
        fail++;
      }
    }

    setToast(`Hoàn tất ${action}: ${ok} thành công${fail ? `, ${fail} lỗi` : ''}.`);
    setSelectedIds(new Set());
    setBusy(false);
    await refreshSnapshot();
  };

  return (
    <section
      data-testid="live-work-gp07-panel"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Công Việc Thật &amp; Duyệt GP-07 Native
            </h3>
            <span className="text-[10.5px] font-mono-tech px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--accent-kicker)] border border-[var(--border-hairline)]">
              A2 NATIVE · :8001
            </span>
          </div>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
            Sổ cái: <strong>{allWorks.length}</strong> Work · Chờ GP-07: <strong>{gp07Queue.length}</strong> phiếu.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshSnapshot()}
          disabled={isRefreshing}
          className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-lg px-3 py-2 text-[12px] bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="font-bold cursor-pointer px-1">
            ×
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5 text-[12px]">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('GP07_APPROVE')}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg font-semibold cursor-pointer border transition-colors ${
              tab === 'GP07_APPROVE'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
                : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
            }`}
          >
            <RSIcon name="ui/check-circle" size={14} state="idle" />
            <span>Duyệt GP-07 &amp; ACCEPT Native ({gp07Queue.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('LIVE_WORKS')}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg font-semibold cursor-pointer border transition-colors ${
              tab === 'LIVE_WORKS'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
                : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
            }`}
          >
            <RSIcon name="knowledge/asset-registry" size={14} state="idle" />
            <span>Danh bạ Work thật ({liveWorks.length})</span>
          </button>
        </div>
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm WRK-..., tiêu đề, AI..."
          className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px] text-[var(--text-primary)] min-w-[220px] outline-none"
        />
      </div>

      {tab === 'GP07_APPROVE' && (
        <div className="space-y-2.5 text-[12px]">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)]">
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={gp07Queue.length > 0 && selectedIds.size === gp07Queue.length}
                onChange={toggleAll}
              />
              <span>
                Chọn tất cả ({selectedIds.size} / {gp07Queue.length} phiếu)
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy || selectedIds.size === 0}
                onClick={() => void runBatchAction(Array.from(selectedIds), 'ASSIGN_VERIFIER')}
                className="h-8 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold cursor-pointer disabled:opacity-40"
              >
                Giao Verifier hàng loạt
              </button>
              <button
                type="button"
                disabled={busy || selectedIds.size === 0}
                onClick={() => void runBatchAction(Array.from(selectedIds), 'RON_ACCEPT')}
                className="h-8 px-3 rounded-lg bg-[var(--status-ok)] text-[var(--accent-primary-ink)] font-semibold cursor-pointer disabled:opacity-40"
              >
                Ron Duyệt (ACCEPT) hàng loạt
              </button>
            </div>
          </div>

          <div className="max-h-[420px] overflow-y-auto space-y-2">
            {gp07Queue.map((g) => {
              const preferredVerifier = g.ownerActorId?.includes('CODEX') ? 'KILO_EXEC' : 'CODEX_EXEC';
              return (
                <div
                  key={g.id}
                  className="p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-col md:flex-row md:items-center md:justify-between gap-2"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(g.id)}
                      onChange={() => toggleOne(g.id)}
                      className="mt-1"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--text-primary)] truncate" title={g.title}>
                        {g.title || g.mission || g.id}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-mono-tech text-[var(--text-secondary)]">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--status-warn-bg)] text-[var(--status-warn)] font-semibold">
                          {g.rawState || g.state}
                        </span>
                        <span>{g.id}</span>
                        <span>
                          · Builder: <strong>{g.ownerActorId || 'UNKNOWN'}</strong>
                        </span>
                        <span>
                          · Verifier: <strong>{g.verifierId || 'Chưa giao'}</strong> (gợi ý: {preferredVerifier})
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runBatchAction([g.id], 'ASSIGN_VERIFIER')}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[11px] font-medium cursor-pointer"
                    >
                      <RSIcon name="governance/gp07-shield" size={14} state="idle" />
                      <span>Giao Verifier</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runBatchAction([g.id], 'RON_ACCEPT')}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[var(--status-ok)] text-[var(--accent-primary-ink)] hover:opacity-90 text-[11px] font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Ron Duyệt (ACCEPT)</span>
                    </button>
                  </div>
                </div>
              );
            })}
            {gp07Queue.length === 0 && (
              <div className="p-4 text-center text-[var(--text-muted)]">
                Không có phiếu nào đang chờ duyệt GP-07.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'LIVE_WORKS' && (
        <div className="space-y-2.5 text-[12px]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'DONE', 'VERIFIED', 'HOLD_PENDING', 'ACCEPTED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-mono-tech cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)] font-semibold'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                }`}
              >
                {st}
                {st !== 'ALL' && workCounts[st] ? ` (${workCounts[st]})` : ''}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto max-h-[380px] overflow-y-auto rounded-lg border border-[var(--border-hairline)]">
            <table className="w-full text-[12px] text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[var(--text-secondary)]">
                  <th className="px-3 py-2">Work ID</th>
                  <th className="px-3 py-2">Nhiệm vụ</th>
                  <th className="px-3 py-2">Trạng thái</th>
                  <th className="px-3 py-2">AI Chủ Quản</th>
                  <th className="px-3 py-2">Cập nhật</th>
                </tr>
              </thead>
              <tbody>
                {liveWorks.slice(0, 80).map((w) => (
                  <tr
                    key={w.id}
                    className="border-b border-[var(--border-hairline)] last:border-b-0 hover:bg-[var(--bg-hover)]"
                  >
                    <td className="px-3 py-2 font-mono-tech text-[11px] font-semibold text-[var(--accent-kicker)] whitespace-nowrap">
                      {w.id.slice(0, 22)}...
                    </td>
                    <td className="px-3 py-2 max-w-md truncate" title={w.title}>
                      {w.title || w.mission || '(Không tiêu đề)'}
                    </td>
                    <td className="px-3 py-2">
                      <span className="px-1.5 py-0.5 rounded font-mono-tech text-[10.5px] bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-hairline)]">
                        {w.rawState || w.state}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono-tech text-[11px]">{w.ownerActorId}</td>
                    <td className="px-3 py-2 font-mono-tech text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                      {(w.updatedAt || '').slice(0, 19).replace('T', ' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
