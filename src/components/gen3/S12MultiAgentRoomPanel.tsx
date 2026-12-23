import React, { useEffect, useState } from 'react';
import { Play, Plus, Radio, ShieldAlert, Users } from 'lucide-react';
import { fetchBridge8001 } from '../../services/bridge8001Client';
import { computeLocalNextRoute, type ChannelState } from '../workflows/multiAgentChannelModel';

interface RoomMessage {
  id: string;
  turn: number;
  cycle: number;
  sender: string;
  state: ChannelState | 'SOVEREIGN_INTERRUPT';
  content: string;
  nextActor: string;
  dbSynced: boolean;
}

const ROOM_STORAGE_KEY = 'ronsho_s12_room_turns_v1';

export const S12MultiAgentRoomPanel: React.FC = () => {
  const [roster, setRoster] = useState<string[]>(['RON', 'AGY-1', 'CODEX-1']);
  const [turn, setTurn] = useState(0);
  const [cycle, setCycle] = useState(1);
  const [nextActor, setNextActor] = useState('AGY-1');
  const [interruptApplied, setInterruptApplied] = useState(false);
  const [directiveText, setDirectiveText] = useState('');
  const [newAgentName, setNewAgentName] = useState('');
  const [schemaSource, setSchemaSource] = useState<'LIVE_8001' | 'LOCAL'>('LOCAL');
  const [messages, setMessages] = useState<RoomMessage[]>(() => {
    try {
      const raw = localStorage.getItem(ROOM_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as RoomMessage[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;
    void fetchBridge8001('/api/v2/control-channel/schema').then((res) => {
      if (active && res.ok) setSchemaSource('LIVE_8001');
    });
    return () => {
      active = false;
    };
  }, []);

  const persistRoom = async (nextList: RoomMessage[]) => {
    localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify(nextList));
    const sync = await fetchBridge8001('/api/v2/chatbot/sync/push', {
      method: 'POST',
      body: JSON.stringify({
        session_id: 'S12-MULTI-AGENT-ROOM',
        roster,
        turns: nextList,
      }),
    });
    return sync.ok;
  };

  const handleNextAiTurn = async () => {
    const actor = nextActor === 'RON' ? roster[1] || 'AGY-1' : nextActor;
    const apiRes = await fetchBridge8001<{
      next_turn?: number;
      next_cycle?: number;
      next_actor?: string;
      route_reason?: string;
    }>('/api/v2/control-channel/next-route', {
      method: 'POST',
      body: JSON.stringify({
        roster,
        last_sender: actor,
        last_state: 'DONE',
        current_turn: turn,
        current_cycle: cycle,
      }),
    });

    const localRoute = computeLocalNextRoute({
      roster,
      sender: actor,
      state: 'DONE',
      currentTurn: turn,
      currentCycle: cycle,
      e2eAutonomousMandate: false,
    });

    const nextTurnNum = apiRes.data?.next_turn ?? localRoute.nextTurn;
    const nextCycleNum = apiRes.data?.next_cycle ?? localRoute.nextCycle;
    const computedNext = apiRes.data?.next_actor ?? localRoute.nextActor;

    const entry: RoomMessage = {
      id: `rm-${Date.now()}`,
      turn: nextTurnNum,
      cycle: nextCycleNum,
      sender: actor,
      state: 'DONE',
      content: `[${actor}] Hoàn tất lượt #${nextTurnNum} vòng ${nextCycleNum}. Chuyển tiếp -> ${computedNext}.`,
      nextActor: computedNext,
      dbSynced: true,
    };
    const updated = [...messages, entry];
    const synced = await persistRoom(updated);
    updated[updated.length - 1].dbSynced = synced;
    setMessages([...updated]);
    setTurn(nextTurnNum);
    setCycle(nextCycleNum);
    setNextActor(computedNext);
    setInterruptApplied(false);
  };

  const handleRonInterrupt = async () => {
    const text = directiveText.trim() || 'Cắt vòng chỉ đạo từ #0 Anh Ron';
    const nextCycleNum = cycle + 1;
    const resetNextActor = roster[1] || 'AGY-1';

    await fetchBridge8001('/api/v2/control-channel/next-route', {
      method: 'POST',
      body: JSON.stringify({
        roster,
        last_sender: 'RON',
        last_state: 'DIRECTIVE',
        current_turn: 0,
        current_cycle: nextCycleNum,
      }),
    });

    const entry: RoomMessage = {
      id: `ron-${Date.now()}`,
      turn: 0,
      cycle: nextCycleNum,
      sender: '#0 Anh Ron',
      state: 'SOVEREIGN_INTERRUPT',
      content: text,
      nextActor: resetNextActor,
      dbSynced: true,
    };
    const updated = [...messages, entry];
    const synced = await persistRoom(updated);
    updated[updated.length - 1].dbSynced = synced;
    setMessages([...updated]);
    setTurn(0);
    setCycle(nextCycleNum);
    setNextActor(resetNextActor);
    setInterruptApplied(true);
    setDirectiveText('');
  };

  const handleAddAgent = () => {
    const clean = newAgentName.trim().toUpperCase();
    if (!clean || roster.includes(clean)) return;
    setRoster((prev) => [...prev, clean]);
    setNewAgentName('');
  };

  return (
    <section
      data-testid="s12-multi-agent-room"
      className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[var(--accent-primary)]" />
          <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
            Phòng họp Vòng tròn Đa AI (#0 Anh Ron)
          </h2>
          <span className="font-mono-tech text-[10.5px] px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
            <Radio className="w-3 h-3 inline mr-1 text-[var(--status-ok)]" />
            {schemaSource}
          </span>
        </div>
        <div data-testid="s12-turn-order" className="font-mono-tech text-[11.5px] text-[var(--text-secondary)]">
          Vòng {cycle} · Lượt kế: #{roster.indexOf(nextActor) >= 0 ? roster.indexOf(nextActor) : 1} {nextActor}
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-1.5">
        {roster.map((seat, idx) => (
          <span
            key={seat}
            className={`px-2.5 py-1 rounded-[var(--ui-radius-xs)] border font-mono-tech text-[11px] ${
              seat === 'RON'
                ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] font-bold'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
            }`}
          >
            #{idx} {seat}
          </span>
        ))}
        <input
          value={newAgentName}
          onChange={(e) => setNewAgentName(e.target.value)}
          placeholder="Thêm AI (vd KILO-1)"
          className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] w-36"
        />
        <button
          type="button"
          onClick={handleAddAgent}
          className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>Thêm AI</span>
        </button>
      </div>

      {interruptApplied && (
        <div
          data-testid="s12-ron-interrupt-badge"
          className="px-3 py-1.5 rounded-[var(--ui-radius-xs)] border border-[var(--status-warn)] bg-[var(--bg-elevated)] font-mono-tech text-[11.5px] text-[var(--status-warn)] flex items-center gap-2"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>#0 Anh Ron đã cắt vòng tức thì — Reset thứ tự: #0 -&gt; #1 -&gt; #2 (Cycle {cycle})</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <input
          data-testid="s12-ron-interrupt-input"
          value={directiveText}
          onChange={(e) => setDirectiveText(e.target.value)}
          placeholder="#0 Anh Ron nhắn cắt vòng chỉ đạo..."
          className="flex-1 min-w-[200px] h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px]"
        />
        <button
          type="button"
          data-testid="s12-ron-interrupt-btn"
          onClick={() => void handleRonInterrupt()}
          className="h-8 px-3 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold text-[12px] cursor-pointer"
        >
          #0 Cắt vòng chỉ đạo
        </button>
        <button
          type="button"
          data-testid="s12-next-turn-btn"
          onClick={() => void handleNextAiTurn()}
          className="h-8 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[12px] inline-flex items-center gap-1 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Chạy lượt AI kế tiếp</span>
        </button>
      </div>

      <div data-testid="s12-messages-log" className="max-h-72 overflow-y-auto space-y-1.5">
        {messages.map((m) => (
          <div
            key={m.id}
            className="p-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px]"
          >
            <div className="flex items-center justify-between font-mono-tech text-[10.5px] text-[var(--text-muted)]">
              <span>
                Cycle {m.cycle} · Turn #{m.turn} · {m.sender} [{m.state}]
              </span>
              <span>Kế tiếp: {m.nextActor} · {m.dbSynced ? 'DB SAVED' : 'LOCAL'}</span>
            </div>
            <div className="mt-0.5 text-[var(--text-primary)]">{m.content}</div>
          </div>
        ))}
      </div>
    </section>
  );
};
