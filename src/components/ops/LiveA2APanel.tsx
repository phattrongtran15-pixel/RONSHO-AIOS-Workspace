import React, { useEffect, useState } from 'react';
import { Activity, FileCheck2, Lock, RefreshCw, ShieldAlert } from 'lucide-react';

export type LiveA2AMode = 'WIRE_DLQ' | 'LOCKS' | 'RULES' | 'ARTIFACTS';

interface WireRow {
  event_id: string;
  work_id: string;
  method: string;
  sender_actor_id: string;
  target_actor_id: string;
  status: string;
  hop_count?: number;
}

interface DlqRow {
  dlq_id: string;
  work_id: string;
  target_actor_id: string;
  status: string;
  retry_count: number;
  max_retries: number;
  error_message: string;
}

interface VerdictRow {
  verdict_id: string;
  work_id: string;
  policy_pack_id: string;
  domain: string;
  decision: string;
  passed: number;
  violation_count: number;
}

interface ArtifactRow {
  artifact_id: string;
  work_id: string;
  producer_actor_id: string;
  artifact_type: string;
  rule_status: string;
  sha256_digest: string;
}

const MODE_META: Record<LiveA2AMode, { title: string; badge: string; subtitle: string }> = {
  WIRE_DLQ: {
    title: 'Universal A2A Wire & B10 DLQ Live',
    badge: 'B02 + B10',
    subtitle: 'Luồng trao đổi Agent-to-Agent & hàng đợi lỗi B10 DLQ từ :8001.',
  },
  LOCKS: {
    title: 'B06 Hard Write Locks & Dynamic AI Groups',
    badge: 'B01 + B06',
    subtitle: 'Trạng thái khóa ghi đồng thời và danh sách nhóm AI chủ động.',
  },
  RULES: {
    title: '0-AI Policy Pack Verdicts',
    badge: 'B03 + B05',
    subtitle: 'Kiểm duyệt 0-AI theo các Policy Pack JSON đọc từ AIOS.db.',
  },
  ARTIFACTS: {
    title: 'A2A Artifacts & SHA-256',
    badge: 'B07 + GP-07',
    subtitle: 'Báo cáo tổng hợp và Artifact có dấu vân tay SHA-256.',
  },
};

export const LiveA2APanel: React.FC<{ mode: LiveA2AMode }> = ({ mode }) => {
  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);
  const [wire, setWire] = useState<WireRow[]>([]);
  const [dlq, setDlq] = useState<DlqRow[]>([]);
  const [locks, setLocks] = useState<Record<string, unknown>[]>([]);
  const [groups, setGroups] = useState<Record<string, unknown>[]>([]);
  const [verdicts, setVerdicts] = useState<VerdictRow[]>([]);
  const [artifacts, setArtifacts] = useState<ArtifactRow[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      if (mode === 'WIRE_DLQ') {
        const [wRes, dRes] = await Promise.all([
          fetch('/a2a/live/wire?limit=12', { cache: 'no-store' }),
          fetch('/a2a/live/dlq?limit=10', { cache: 'no-store' }),
        ]);
        if (!wRes.ok && !dRes.ok) {
          setOffline(true);
        } else {
          setOffline(false);
          if (wRes.ok) setWire(((await wRes.json()).events || []) as WireRow[]);
          if (dRes.ok) setDlq(((await dRes.json()).items || []) as DlqRow[]);
        }
      } else if (mode === 'LOCKS') {
        const [lRes, gRes] = await Promise.all([
          fetch('/a2a/live/locks', { cache: 'no-store' }),
          fetch('/a2a/live/groups', { cache: 'no-store' }),
        ]);
        if (!lRes.ok && !gRes.ok) {
          setOffline(true);
        } else {
          setOffline(false);
          if (lRes.ok) setLocks(((await lRes.json()).locks || []) as Record<string, unknown>[]);
          if (gRes.ok) setGroups(((await gRes.json()).groups || []) as Record<string, unknown>[]);
        }
      } else if (mode === 'RULES') {
        const rRes = await fetch('/a2a/live/verdicts?limit=15', { cache: 'no-store' });
        if (!rRes.ok) setOffline(true);
        else {
          setOffline(false);
          setVerdicts(((await rRes.json()).verdicts || []) as VerdictRow[]);
        }
      } else {
        const aRes = await fetch('/a2a/live/artifacts?limit=15', { cache: 'no-store' });
        if (!aRes.ok) setOffline(true);
        else {
          setOffline(false);
          setArtifacts(((await aRes.json()).artifacts || []) as ArtifactRow[]);
        }
      }
    } catch {
      setOffline(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [mode]);

  const meta = MODE_META[mode];
  const Icon =
    mode === 'WIRE_DLQ' ? Activity : mode === 'LOCKS' ? Lock : mode === 'RULES' ? ShieldAlert : FileCheck2;

  return (
    <section className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Icon className="w-4 h-4 text-[var(--accent-primary)]" />
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">{meta.title}</h3>
            <span className="text-[10.5px] font-mono-tech px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
              {meta.badge}
            </span>
          </div>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">{meta.subtitle}</p>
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

      {offline && (
        <div className="rounded-lg px-3 py-2 text-[12px] bg-[var(--status-warn-bg)] text-[var(--status-warn)] border border-[var(--border-hairline)]">
          Bridge :8001 chưa bật route /a2a/live/* hoặc đang ngoại tuyến.
        </div>
      )}

      {!offline && mode === 'WIRE_DLQ' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-[12px]">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5">
            <div className="font-semibold text-[var(--text-primary)]">A2A Wire Events ({wire.length})</div>
            {wire.length === 0 ? (
              <div className="text-[var(--text-muted)]">Chưa có sự kiện A2A Wire trong sổ cái.</div>
            ) : (
              wire.slice(0, 6).map((e) => (
                <div
                  key={e.event_id}
                  className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-1.5 font-mono-tech text-[11px]"
                >
                  <span className="truncate">
                    {e.sender_actor_id} → {e.target_actor_id} ({e.method})
                  </span>
                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
                    {e.status} · hop {e.hop_count ?? 0}
                  </span>
                </div>
              ))
            )}
          </div>
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5">
            <div className="font-semibold text-[var(--text-primary)]">B10 DLQ Queue ({dlq.length})</div>
            {dlq.length === 0 ? (
              <div className="text-[var(--text-muted)]">Hàng đợi DLQ sạch (0 lỗi tồn đọng).</div>
            ) : (
              dlq.slice(0, 6).map((d) => (
                <div
                  key={d.dlq_id}
                  className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-1.5 font-mono-tech text-[11px]"
                >
                  <span className="truncate">
                    {d.target_actor_id}: {d.error_message}
                  </span>
                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-[var(--status-warn-bg)] text-[var(--status-warn)] border border-[var(--border-hairline)]">
                    {d.status} ({d.retry_count}/{d.max_retries})
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {!offline && mode === 'LOCKS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-[12px]">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5">
            <div className="font-semibold text-[var(--text-primary)]">Active B06 File Locks ({locks.length})</div>
            {locks.length === 0 ? (
              <div className="text-[var(--text-muted)]">Không có khóa ghi đang giữ (0 xung đột).</div>
            ) : (
              locks.slice(0, 6).map((lk, idx) => (
                <div key={idx} className="border-t border-[var(--border-hairline)] pt-1.5 font-mono-tech text-[11px] truncate">
                  {String(lk.owner || lk.actor_id || 'ACTOR')} → {String(lk.target_path || lk.resource || 'LOCK')}
                </div>
              ))
            )}
          </div>
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5">
            <div className="font-semibold text-[var(--text-primary)]">Dynamic AI Groups ({groups.length})</div>
            {groups.map((g, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-1.5 font-mono-tech text-[11px]"
              >
                <span className="truncate">
                  {String(g.group_id || 'GROUP')} · Lead: {String(g.lead_actor_id || '-')}
                </span>
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                  max_hop={String(g.max_hop ?? 4)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!offline && mode === 'RULES' && (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5 text-[12px]">
          <div className="font-semibold text-[var(--text-primary)]">0-AI Policy Verdicts ({verdicts.length})</div>
          {verdicts.length === 0 ? (
            <div className="text-[var(--text-muted)]">Chưa có bản ghi kiểm duyệt 0-AI Policy Pack.</div>
          ) : (
            verdicts.slice(0, 8).map((v) => (
              <div
                key={v.verdict_id}
                className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-1.5 font-mono-tech text-[11px]"
              >
                <span className="truncate">
                  {v.policy_pack_id} [{v.domain}] · {v.work_id}
                </span>
                <span
                  className={`shrink-0 px-1.5 py-0.5 rounded border border-[var(--border-hairline)] ${
                    v.passed
                      ? 'bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
                      : 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                  }`}
                >
                  {v.decision} ({v.violation_count} lỗi)
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {!offline && mode === 'ARTIFACTS' && (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5 text-[12px]">
          <div className="font-semibold text-[var(--text-primary)]">A2A Artifacts ({artifacts.length})</div>
          {artifacts.length === 0 ? (
            <div className="text-[var(--text-muted)]">Chưa có Artifact nào trong sổ cái A2A.</div>
          ) : (
            artifacts.slice(0, 8).map((a) => (
              <div
                key={a.artifact_id}
                className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-1.5 font-mono-tech text-[11px]"
              >
                <span className="truncate">
                  {a.artifact_type} · {a.producer_actor_id} · sha256:{(a.sha256_digest || '').slice(0, 12)}
                </span>
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                  {a.rule_status}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
};
