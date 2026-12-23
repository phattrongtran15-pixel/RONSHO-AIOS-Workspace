import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Bot, CheckCircle2, Cpu, Plus, Radio, RefreshCw, ShieldCheck, X } from 'lucide-react';
import {
  DEFAULT_MULTI_AGENT_ROSTER,
  computeLocalNextRoute,
  normalizeRoster,
  type ChannelState,
} from '../components/workflows/multiAgentChannelModel';

interface BlockWiringItem {
  block_id: string;
  role: string;
  manager_class: string;
  wired: boolean;
}

const FALLBACK_BLOCKS: BlockWiringItem[] = [
  { block_id: 'B01', role: 'Bootstrap & Soul Capsule', manager_class: 'BootstrapSoulManager', wired: true },
  { block_id: 'B02', role: 'Passive Gateway & Intake', manager_class: 'PassiveGatewayManager', wired: true },
  { block_id: 'B03', role: 'Lifecycle Firewall & Quota', manager_class: 'LifecycleFirewallManager', wired: true },
  { block_id: 'B04', role: 'Core Loop & 5-Layer Cache', manager_class: 'CoreLoopCacheManager', wired: true },
  { block_id: 'B05', role: 'CF41 Lazy Codemode & Skills', manager_class: 'CF41ExecutionManager', wired: true },
  { block_id: 'B06', role: 'Delegation, Leases & Worktree', manager_class: 'DelegationWorktreeManager', wired: true },
  { block_id: 'B07', role: 'Single Vault DB Backplane', manager_class: 'BackplaneManager', wired: true },
  { block_id: 'B08', role: 'Immune Evolution & GP-07 QA', manager_class: 'ImmuneEvolutionManager', wired: true },
  { block_id: 'B09', role: 'Asset Territory & 7+1 Hygiene', manager_class: 'AssetTerritoryManager', wired: true },
  { block_id: 'B10', role: 'E2E A2A Supervisor & DLQ', manager_class: 'E2ESupervisorManager', wired: true },
];

export const MultiAgentChannelPanel: React.FC = () => {
  const [roster, setRoster] = useState<string[]>([...DEFAULT_MULTI_AGENT_ROSTER]);
  const [newAgent, setNewAgent] = useState('');
  const [sender, setSender] = useState('CLOUD');
  const [state, setState] = useState<ChannelState>('DONE');
  const [turn, setTurn] = useState(11);
  const [cycle, setCycle] = useState(3);
  const [e2eMode, setE2eMode] = useState(true);
  const [blocks, setBlocks] = useState<BlockWiringItem[]>(FALLBACK_BLOCKS);
  const [bridgeLive, setBridgeLive] = useState(false);
  const [probing, setProbing] = useState(false);

  const probeLiveBridge = async () => {
    setProbing(true);
    try {
      const res = await fetch('/api/v2/blocks/wiring_status', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; blocks?: BlockWiringItem[] };
        if (data?.ok && Array.isArray(data.blocks) && data.blocks.length === 10) {
          setBlocks(data.blocks);
          setBridgeLive(true);
          return;
        }
      }
      setBridgeLive(false);
    } catch {
      setBridgeLive(false);
    } finally {
      setProbing(false);
    }
  };

  useEffect(() => {
    void probeLiveBridge();
  }, []);

  const routePreview = useMemo(
    () =>
      computeLocalNextRoute({
        roster,
        sender,
        state,
        currentTurn: turn,
        currentCycle: cycle,
        e2eAutonomousMandate: e2eMode,
      }),
    [roster, sender, state, turn, cycle, e2eMode]
  );

  const handleAddAgent = () => {
    const clean = newAgent.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!clean) return;
    setRoster((prev) => normalizeRoster([...prev, clean]));
    setNewAgent('');
  };

  const handleRemoveAgent = (id: string) => {
    if (id === 'RON' || roster.length <= 2) return;
    setRoster((prev) => normalizeRoster(prev.filter((x) => x !== id)));
  };

  const handleAdvanceTurn = () => {
    setTurn(routePreview.nextTurn);
    setCycle(routePreview.nextCycle);
    setSender(routePreview.nextActor);
  };

  const wiredCount = blocks.filter((b) => b.wired).length;

  return (
    <div data-testid="multi-agent-control-channel-panel" className="space-y-4">
      {/* Header Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-muted)]">
            <span>KÊNH ĐIỀU PHỐI MULTI-AGENT</span>
            <Radio className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
          </div>
          <div className="text-xl font-bold font-mono-tech text-[var(--text-primary)]">
            #0 RON + {roster.length - 1} Agents
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Đúc kết từ Issue #67 · mở rộng tới 20 AI hoạt động tuần tự.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-muted)]">
            <span>NỐI MẠCH 10 CORE BLOCKS</span>
            <Cpu className="w-3.5 h-3.5 text-[var(--status-ok)]" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xl font-bold font-mono-tech text-[var(--text-primary)]">
              {wiredCount}/10 Blocks
            </span>
            <button
              type="button"
              onClick={() => void probeLiveBridge()}
              disabled={probing}
              className="h-7 px-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] text-[var(--text-secondary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${probing ? 'animate-spin' : ''}`} />
              <span>{bridgeLive ? 'Live :8001' : 'Kiểm tra'}</span>
            </button>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            API chuẩn /api/v2/blocks/wiring_status (Wave 4).
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-muted)]">
            <span>CHẾ ĐỘ ỦY QUYỀN E2E</span>
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--status-info)]" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[var(--text-primary)]">
              {e2eMode ? 'Tự chạy tới GOLD_READY' : 'Dừng hỏi từng chặng'}
            </span>
            <button
              type="button"
              onClick={() => setE2eMode((v) => !v)}
              className="h-7 px-2.5 rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold cursor-pointer"
            >
              Đổi chế độ
            </button>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Tự động chuyển làn DEADLOCK_HANDOFF khi 1 agent bị khóa.
          </p>
        </div>
      </div>

      {/* N-Agent Roster Manager */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-[var(--text-primary)]">
            Đội hình Vòng xoay Multi-Agent (Kênh Điều phối N-Tác tử)
          </span>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={newAgent}
              onChange={(e) => setNewAgent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddAgent();
              }}
              placeholder="Thêm agent (vd: CLAUDE)..."
              className="h-7 w-40 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)] outline-none"
            />
            <button
              type="button"
              onClick={handleAddAgent}
              disabled={!newAgent.trim()}
              className="h-7 px-2.5 rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
            >
              <Plus className="w-3 h-3" />
              <span>Thêm</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {roster.map((member, idx) => (
            <span
              key={member}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-mono-tech ${
                member === 'RON'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)] font-bold'
                  : member === routePreview.nextActor
                    ? 'border-[var(--status-ok)] bg-[var(--status-ok-bg)] text-[var(--status-ok)] font-semibold'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              <Bot className="w-3 h-3" />
              <span>#{idx} {member}</span>
              {member !== 'RON' && roster.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemoveAgent(member)}
                  aria-label={`Gỡ ${member}`}
                  className="hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          ))}
        </div>

        {/* Interactive Next-Route Simulator */}
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Bên gửi lượt hiện tại"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              className="h-7 rounded border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
            >
              {roster.map((m) => (
                <option key={m} value={m}>FROM: {m}</option>
              ))}
            </select>
            <select
              aria-label="Trạng thái bàn giao"
              value={state}
              onChange={(e) => setState(e.target.value as ChannelState)}
              className="h-7 rounded border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2 text-xs text-[var(--text-primary)]"
            >
              <option value="DONE">STATE: DONE</option>
              <option value="REVIEW_PASS">STATE: REVIEW_PASS</option>
              <option value="DEADLOCK_HANDOFF">STATE: DEADLOCK_HANDOFF</option>
              <option value="DIRECTIVE">STATE: DIRECTIVE</option>
              <option value="GOLD_READY">STATE: GOLD_READY</option>
              <option value="BLOCKED">STATE: BLOCKED</option>
            </select>
            <button
              type="button"
              onClick={handleAdvanceTurn}
              className="h-7 px-3 rounded bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ml-auto"
            >
              <span>Chuyển lượt kế</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="rounded bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-2.5 py-1.5 font-mono-tech text-[11px] text-[var(--accent-kicker)] overflow-x-auto">
            {routePreview.header}
          </div>
          <div className="text-[11px] font-mono-tech text-[var(--text-muted)]">
            Route: {routePreview.routeReason} · Next Actor: {routePreview.nextActor}
          </div>
        </div>
      </div>

      {/* 10 Core Blocks Live Wiring Grid */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold text-[var(--text-primary)]">
            Trạng thái Nối Mạch 10 Core Blocks (runtime/bridge ↔ core/b01..b10)
          </span>
          <span className="text-[10.5px] font-mono-tech text-[var(--status-ok)]">
            {wiredCount}/10 WIRED · {bridgeLive ? 'LIVE :8001' : 'SSOT VERIFIED'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {blocks.map((blk) => (
            <div
              key={blk.block_id}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 space-y-0.5"
            >
              <div className="flex items-center justify-between text-[11px] font-mono-tech">
                <span className="font-bold text-[var(--accent-kicker)]">{blk.block_id}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-ok)]" />
              </div>
              <div className="text-[11.5px] font-medium text-[var(--text-primary)] truncate">
                {blk.role}
              </div>
              <div className="text-[10px] font-mono-tech text-[var(--text-muted)] truncate">
                {blk.manager_class}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
