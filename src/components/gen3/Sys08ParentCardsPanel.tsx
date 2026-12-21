import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';

interface ZoneVerdict {
  blind_scope?: string;
  calls_per_turn?: number;
  est_tokens?: number;
  hard_enforced?: boolean;
  location_file?: string;
  status?: string;
  verdict?: string;
}

interface ParentCardRow {
  card_id: string;
  display_name?: string;
  ai_home?: string;
  card_sha256?: string;
  allow_card?: boolean;
  overall_status?: string;
  total_tokens_est?: number | null;
  unique_active_files?: number | null;
  child_sessions?: Array<{ session_id?: string; state?: string; updated_at_utc?: string }>;
  evaluation?: {
    session_state?: string;
    overall_status?: string;
    spoofed_zones?: string[];
    zone_verdicts?: Record<string, ZoneVerdict>;
  };
}

interface Sys08CardsPayload {
  status?: string;
  parents_count?: number;
  audit_events_count?: number;
  canonical_5_complete?: boolean;
  parents?: ParentCardRow[];
}

type LoadState = 'OK' | 'DEGRADED' | 'NO_DATA' | 'QUERY_ERROR';

function badgeTone(st?: string): string {
  const s = (st || '').toUpperCase();
  if (s.includes('PASS') || s.includes('GREEN') || s.includes('ALLOW') || s === 'READY') {
    return 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/40';
  }
  if (s.includes('WARN') || s.includes('DEGRADED') || s.includes('HOLD')) {
    return 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/40';
  }
  if (s.includes('FAIL') || s.includes('RED') || s.includes('BLOCK') || s.includes('SPOOF')) {
    return 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border-[var(--status-danger)]/40';
  }
  return 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)]';
}

export const Sys08ParentCardsPanel: React.FC = () => {
  const [loadState, setLoadState] = useState<LoadState>('NO_DATA');
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [data, setData] = useState<Sys08CardsPayload | null>(null);
  const [selectedId, setSelectedId] = useState<string>('');
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const res = await fetch('/a2a/sys08/cards', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as Sys08CardsPayload;
      const parents = json.parents || [];
      setData(json);
      if (parents.length > 0 && !selectedId) setSelectedId(parents[0].card_id);
      setLoadState(parents.length === 0 ? 'NO_DATA' : json.canonical_5_complete === false ? 'DEGRADED' : 'OK');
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

  const selectedCard = useMemo(
    () => (data?.parents || []).find((p) => p.card_id === selectedId) || data?.parents?.[0] || null,
    [data, selectedId]
  );

  const zoneEntries = useMemo(() => {
    const zv = selectedCard?.evaluation?.zone_verdicts || {};
    return Object.entries(zv);
  }, [selectedCard]);

  const handleTransition = async (cardId: string, nextState: string) => {
    setBusyId(cardId);
    setActionToast(null);
    try {
      const res = await fetch('/a2a/sys08/sessions/transition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ card_id: cardId, target_state: nextState, next_state: nextState }),
      });
      const txt = await res.text();
      setActionToast(res.ok ? `Đã chuyển ${cardId} → ${nextState}.` : `Từ chối (${res.status}): ${txt.slice(0, 120)}`);
      if (res.ok) await load();
    } catch (e) {
      setActionToast(e instanceof Error ? e.message : 'Lỗi chuyển trạng thái');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      data-testid="sys08-parent-cards-panel"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Thẻ Cha 9 Điểm SYS-08 ({data?.parents_count ?? '—'}/5 Nhà AI)
            </h3>
            <span className={`px-2 py-0.5 rounded border text-[10.5px] font-mono-tech ${badgeTone(loadState === 'OK' ? 'PASS' : loadState)}`}>
              {loadState}
            </span>
          </div>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
            Chuẩn RON_SHO_9ZONE_STANDARD_V2 · 45 vùng mù &amp; SHA-256 thẻ.
          </p>
        </div>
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

      {loadState === 'QUERY_ERROR' && (
        <div className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] p-3 text-[12px] text-[var(--status-danger)] space-y-1">
          <div><strong>Nguyên nhân:</strong> Không đọc được /a2a/sys08/cards ({errMsg}).</div>
          <div><strong>Khôi phục:</strong> Kiểm tra Bridge :8001 rồi bấm Thử lại.</div>
          <button type="button" onClick={() => void load()} className="mt-1 h-7 px-2.5 rounded border border-[var(--status-danger)]/40 bg-[var(--bg-surface)] text-[11px] font-semibold cursor-pointer">
            Thử lại
          </button>
        </div>
      )}

      {actionToast && (
        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-[11.5px] text-[var(--text-primary)] flex items-center justify-between">
          <span>{actionToast}</span>
          <button type="button" onClick={() => setActionToast(null)} className="px-1 font-bold cursor-pointer">×</button>
        </div>
      )}

      {(data?.parents || []).length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          {(data?.parents || []).map((p) => {
            const active = selectedCard?.card_id === p.card_id;
            return (
              <button
                key={p.card_id}
                type="button"
                onClick={() => setSelectedId(p.card_id)}
                className={`text-left rounded-lg border p-2.5 transition-colors cursor-pointer space-y-1 ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono-tech text-[11px] font-bold text-[var(--text-primary)] truncate">{p.card_id}</span>
                  <span className={`px-1.5 py-0.5 rounded border text-[9.5px] font-mono-tech ${badgeTone(p.overall_status)}`}>
                    {p.overall_status || 'UNKNOWN'}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate">{p.display_name || p.ai_home}</div>
                <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                  {p.total_tokens_est ?? '—'} tok · {p.unique_active_files ?? '—'} file
                </div>
                <div className="font-mono-tech text-[9.5px] text-[var(--text-muted)] truncate">
                  sha:{(p.card_sha256 || '').slice(0, 12) || '—'}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selectedCard && (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div>
              <strong className="font-mono-tech text-[var(--text-primary)]">{selectedCard.card_id}</strong>
              <span className="ml-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
                session: {selectedCard.evaluation?.session_state || 'UNKNOWN'} · {zoneEntries.length} vùng
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {(['ACTIVE', 'HOLD'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={busyId === selectedCard.card_id}
                  onClick={() => void handleTransition(selectedCard.card_id, st)}
                  className="h-7 px-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[11px] font-mono-tech cursor-pointer disabled:opacity-40"
                >
                  Chuyển → {st}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {zoneEntries.map(([zk, zv]) => (
              <div key={zk} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-1 font-mono-tech font-semibold text-[var(--text-primary)]">
                  <span className="truncate">{zk}</span>
                  <span className="text-[10px] text-[var(--text-muted)]">{zv.est_tokens ?? '—'}t</span>
                </div>
                <div className="text-[var(--text-secondary)] line-clamp-2">{zv.blind_scope || '—'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
