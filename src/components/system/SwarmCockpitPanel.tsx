import React, { useEffect, useMemo, useState } from 'react';
import { Activity, GitFork, MessageSquare, Pause, Play, RefreshCw, ShieldCheck, SkipBack, SkipForward, Users } from 'lucide-react';
import { SwarmGraphCanvas } from './SwarmGraphCanvas';
import type { SwarmLeanOverview } from './swarmTypes';

type SubTab = 'OVERVIEW' | 'BOARD' | 'MEMBERS' | 'GRAPH';

export const SwarmCockpitPanel: React.FC = () => {
  const [data, setData] = useState<SwarmLeanOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSwarmId, setSelectedSwarmId] = useState<string>('');
  const [subTab, setSubTab] = useState<SubTab>('OVERVIEW');
  const [graphMode, setGraphMode] = useState<'HIVE' | 'MENTIONS'>('HIVE');
  const [actorFilter, setActorFilter] = useState<string>('ALL');
  const [cursorIdx, setCursorIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/swarm-lean/overview');
      const json = (await res.json()) as SwarmLeanOverview;
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      setData(json);
      if (json.runs.length && !selectedSwarmId) {
        const preferred =
          json.runs.find((r) => (json.messagesBySwarm[r.swarm_id] || []).length > 0) || json.runs[0];
        setSelectedSwarmId(preferred.swarm_id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được dữ liệu Swarm/A2A Lean');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const activeRun = useMemo(
    () => data?.runs.find((r) => r.swarm_id === selectedSwarmId) || data?.runs[0] || null,
    [data, selectedSwarmId]
  );
  const members = useMemo(
    () => (activeRun ? data?.membersBySwarm[activeRun.swarm_id] || [] : []),
    [data, activeRun]
  );
  const messages = useMemo(
    () => (activeRun ? data?.messagesBySwarm[activeRun.swarm_id] || [] : []),
    [data, activeRun]
  );

  useEffect(() => {
    setCursorIdx(Math.max(0, messages.length - 1));
    setPlaying(false);
    setActorFilter('ALL');
  }, [activeRun?.swarm_id, messages.length]);

  useEffect(() => {
    if (!playing || messages.length === 0) return;
    const t = window.setInterval(() => {
      setCursorIdx((prev) => {
        if (prev >= messages.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1100);
    return () => window.clearInterval(t);
  }, [playing, messages.length]);

  const activeSeq = messages[cursorIdx]?.seq ?? 0;
  const visibleMsgs = useMemo(
    () =>
      messages.filter(
        (m) => m.seq <= activeSeq && (actorFilter === 'ALL' || m.from_actor === actorFilter)
      ),
    [messages, activeSeq, actorFilter]
  );
  const avgCachePct = useMemo(() => {
    const vals = messages
      .map((m) => (typeof m.cache_hit_ratio === 'number' ? m.cache_hit_ratio : null))
      .filter((v): v is number => v !== null);
    if (!vals.length) return null;
    const raw = vals.reduce((a, b) => a + b, 0) / vals.length;
    return raw <= 1 ? raw * 100 : raw;
  }, [messages]);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            <Activity className="w-3.5 h-3.5 text-amber-400" />
            Swarm & Điều phối (Live AIOS.db)
          </span>
          <select value={activeRun?.swarm_id || ''} onChange={(e) => setSelectedSwarmId(e.target.value)} className="h-7 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] text-[11px]">
            {(data?.runs || []).map((r) => (
              <option key={r.swarm_id} value={r.swarm_id}>
                {r.title} ({r.status})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono-tech text-[10px]">
            <ShieldCheck className="w-3 h-3" />
            A2A Lean 14: {data?.leanStats?.taskCount ?? 0} task
          </span>
          <button type="button" onClick={() => void load()} className="h-7 px-2 rounded border border-[var(--border-hairline)] inline-flex items-center gap-1 cursor-pointer hover:bg-white/5">
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            Tải lại
          </button>
        </div>
      </div>

      {error && (
        <div className="p-2.5 rounded border border-rose-500/40 bg-rose-500/10 text-rose-300">
          Lỗi đọc dữ liệu Swarm/A2A Lean: {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border border-[var(--border-hairline)] p-0.5 bg-[var(--bg-surface)]">
          {(
            [
              ['OVERVIEW', 'Overview', Activity],
              ['BOARD', `Board (${messages.length})`, MessageSquare],
              ['MEMBERS', `Members (${members.length})`, Users],
              ['GRAPH', 'Graph', GitFork],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`h-6 px-2.5 rounded inline-flex items-center gap-1 cursor-pointer text-[11px] ${
                subTab === id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>

        <span className="text-[10px] text-[var(--text-muted)]">
          Lưu ý: Màn hình điều khiển A2A (Hình 4) được tách thành task riêng.
        </span>
      </div>

      {subTab === 'OVERVIEW' && activeRun && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="text-[10px] text-[var(--text-muted)]">Topology</div>
            <div className="mt-1 font-semibold text-[var(--text-primary)]">{activeRun.topology_mode}</div>
            <div className="text-[10px] text-[var(--text-muted)] mt-0.5">Điều phối: {activeRun.coordinator_id}</div>
          </div>
          <div className="p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="text-[10px] text-[var(--text-muted)]">Số lượt Board</div>
            <div className="mt-1 font-semibold text-[var(--text-primary)] font-mono-tech">{messages.length} / head {activeRun.head_seq}</div>
            <div className="text-[10px] text-[var(--text-muted)] mt-0.5">Trạng thái: {activeRun.status}</div>
          </div>
          <div className="p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="text-[10px] text-[var(--text-muted)]">Prompt Cache trung bình</div>
            <div className="mt-1 font-semibold text-emerald-400 font-mono-tech">
              {avgCachePct !== null ? `${avgCachePct.toFixed(2)}%` : 'Chưa có'}
            </div>
            <div className="text-[10px] text-[var(--text-muted)] mt-0.5 truncate">
              prefix: {activeRun.shared_prefix_hash ? activeRun.shared_prefix_hash.slice(0, 12) : 'n/a'}
            </div>
          </div>
          <div className="p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="text-[10px] text-[var(--text-muted)]">A2A Lean Core 14</div>
            <div className="mt-1 font-semibold text-sky-400 font-mono-tech">
              {data?.leanStats?.dbExists ? `${data.leanStats.taskCount} bản ghi` : 'Chưa có DB'}
            </div>
            <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
              Bảng: {data?.leanStats?.primaryTable || 'chưa tạo'}
            </div>
          </div>
        </div>
      )}

      {(subTab === 'GRAPH' || subTab === 'OVERVIEW') && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded border border-[var(--border-hairline)] p-0.5">
              {(['HIVE', 'MENTIONS'] as const).map((gm) => (
                <button
                  key={gm}
                  type="button"
                  onClick={() => setGraphMode(gm)}
                  className={`h-6 px-2 rounded text-[11px] cursor-pointer ${
                    graphMode === gm ? 'bg-amber-500/20 text-amber-300 font-semibold' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {gm === 'HIVE' ? 'Hive' : 'Mentions'}
                </button>
              ))}
            </div>
            {actorFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setActorFilter('ALL')}
                className="text-[10px] text-amber-300 underline cursor-pointer"
              >
                Bỏ lọc: {actorFilter}
              </button>
            )}
          </div>
          <SwarmGraphCanvas members={members} messages={messages} activeSeq={activeSeq} graphMode={graphMode} onSelectActor={(id) => { setActorFilter(id); setSubTab('BOARD'); }} />
        </div>
      )}

      {messages.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <button type="button" onClick={() => setCursorIdx((i) => Math.max(0, i - 1))} className="p-1 cursor-pointer hover:text-amber-300">
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => { if (cursorIdx >= messages.length - 1) setCursorIdx(0); setPlaying((p) => !p); }} className="p-1 cursor-pointer hover:text-amber-300">
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button type="button" onClick={() => setCursorIdx((i) => Math.min(messages.length - 1, i + 1))} className="p-1 cursor-pointer hover:text-amber-300">
            <SkipForward className="w-3.5 h-3.5" />
          </button>
          <input type="range" min={0} max={Math.max(0, messages.length - 1)} value={cursorIdx} onChange={(e) => setCursorIdx(Number(e.target.value))} className="flex-1 accent-amber-400" />
          <span className="font-mono-tech text-[10px] text-[var(--text-muted)] whitespace-nowrap">
            Lượt {cursorIdx + 1}/{messages.length} (seq #{activeSeq})
          </span>
        </div>
      )}

      {subTab === 'MEMBERS' && (
        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead className="bg-white/5 text-[var(--text-muted)]">
              <tr>
                <th className="py-1.5 px-2.5">Thành viên</th>
                <th className="py-1.5 px-2.5">Vai trò</th>
                <th className="py-1.5 px-2.5">Model</th>
                <th className="py-1.5 px-2.5">Giai đoạn</th>
                <th className="py-1.5 px-2.5">Wake</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.member_id} className="border-t border-[var(--border-hairline)]">
                  <td className="py-1.5 px-2.5 font-semibold">{m.member_id}</td>
                  <td className="py-1.5 px-2.5">{m.assigned_role}</td>
                  <td className="py-1.5 px-2.5 font-mono-tech text-[10px]">{m.active_model || 'n/a'}</td>
                  <td className="py-1.5 px-2.5">{m.current_phase || `stage ${m.stage_order}`}</td>
                  <td className="py-1.5 px-2.5">{m.wake_mode || 'auto'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'BOARD' && (
        <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
          {visibleMsgs.map((msg) => {
            const pct =
              typeof msg.cache_hit_ratio === 'number'
                ? msg.cache_hit_ratio <= 1
                  ? msg.cache_hit_ratio * 100
                  : msg.cache_hit_ratio
                : null;
            return (
              <div
                key={msg.id}
                className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    #{msg.seq} · {msg.from_actor} ({msg.kind || 'msg'})
                  </span>
                  <span className="font-mono-tech">
                    {pct !== null ? `cache ${pct.toFixed(1)}%` : ''}
                    {msg.evidence_sha256 ? ` · sha ${msg.evidence_sha256.slice(0, 8)}` : ''}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] whitespace-pre-wrap break-words line-clamp-4">
                  {msg.content_payload}
                </p>
              </div>
            );
          })}
          {visibleMsgs.length === 0 && (
            <div className="p-6 text-center text-[var(--text-muted)] border border-[var(--border-hairline)] rounded-lg">
              Chưa có tin nhắn Board ở mốc lượt này.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
