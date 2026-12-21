import React, { useState } from 'react';
import { Activity, BookOpen, ChevronDown, ChevronUp, Pin, PinOff, Plug, Radar, Wrench, Zap } from 'lucide-react';
import type {
  AgentModeId,
  WsKeySignalSummary,
  WsModeQueueItem,
  WsPingModelResult,
  WsSessionPinInfo,
  WsWeaponsState,
} from './aiWorkspaceTypes';

interface AiCommStewardBarProps {
  online: boolean;
  agentMode: AgentModeId;
  effectiveMode: string;
  keySignal: WsKeySignalSummary | null;
  tierBreakdown: Record<string, number>;
  modeQueues: Record<string, WsModeQueueItem[]>;
  radarSchedule?: { interval_hours?: number; last_radar_utc?: string; next_radar_utc?: string };
  sessionPin: WsSessionPinInfo | null;
  weapons: WsWeaponsState;
  pingResult: WsPingModelResult | null;
  busyAction: '' | 'keys' | 'radar' | 'ping' | 'pin';
  onCheckKeys: () => void;
  onScanRadar: () => void;
  onPingModel: () => void;
  onTogglePin: () => void;
  onToggleWeapon: (key: keyof WsWeaponsState) => void;
}

export const AiCommStewardBar: React.FC<AiCommStewardBarProps> = ({
  online,
  agentMode,
  effectiveMode,
  keySignal,
  tierBreakdown,
  modeQueues,
  radarSchedule,
  sessionPin,
  weapons,
  pingResult,
  busyAction,
  onCheckKeys,
  onScanRadar,
  onPingModel,
  onTogglePin,
  onToggleWeapon,
}) => {
  const [drawer, setDrawer] = useState<'' | 'keys' | 'queue'>('');
  const slots = keySignal?.slots ?? [];
  const inspectMode = agentMode === 'auto' ? (effectiveMode || 'ask') : String(agentMode);
  const activeQueue = modeQueues[inspectMode] ?? modeQueues.ask ?? [];
  const pinLocked = sessionPin?.pin_locked ?? true;
  const pinnedModel = sessionPin?.pinned_model_id || '';
  const totalTiers = (tierBreakdown.S ?? 0) + (tierBreakdown.A ?? 0) + (tierBreakdown.B ?? 0) + (tierBreakdown.C ?? 0);

  return (
    <div
      data-testid="ai-comm-steward-bar"
      className="p-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        {/* Left cluster: 4-Vendor/8-Key Live Signal + 6h S/A/B/C Radar + 6-Slot Fitness Queue */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="steward-key-check-btn"
            disabled={!online || busyAction === 'keys'}
            onClick={onCheckKeys}
            className="h-7 px-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)] font-mono-tech text-[10.5px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <Activity className="w-3.5 h-3.5 text-[var(--status-ok)]" />
            <span>{busyAction === 'keys' ? 'Đang đo 8 Key...' : `4 NCC · ${keySignal?.ready_keys ?? 0}/${keySignal?.total_keys ?? 8} Key (${keySignal?.avg_stability_pct ?? 100}%)`}</span>
          </button>

          <button
            type="button"
            data-testid="steward-keys-drawer-btn"
            onClick={() => setDrawer((d) => (d === 'keys' ? '' : 'keys'))}
            className="h-7 px-1.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] font-mono-tech text-[10px] text-[var(--text-secondary)] inline-flex items-center gap-0.5 cursor-pointer"
            title="Xem chi tiết tín hiệu 8 Key (5 Gemini + 3 Vendor)"
          >
            <span>8-Key</span>
            {drawer === 'keys' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          <button
            type="button"
            data-testid="steward-radar-6h-btn"
            disabled={!online || busyAction === 'radar'}
            onClick={onScanRadar}
            className="h-7 px-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] hover:border-[var(--accent-primary)] font-mono-tech text-[10.5px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <Radar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>
              {busyAction === 'radar'
                ? 'Radar 6h đang quét...'
                : `Radar 6h · S:${tierBreakdown.S ?? 0} A:${tierBreakdown.A ?? 0} B:${tierBreakdown.B ?? 0} C:${tierBreakdown.C ?? 0}${totalTiers ? ` (${totalTiers})` : ''}`}
            </span>
          </button>

          <button
            type="button"
            data-testid="steward-queue-drawer-btn"
            onClick={() => setDrawer((d) => (d === 'queue' ? '' : 'queue'))}
            className="h-7 px-2 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] font-mono-tech text-[10px] text-[var(--text-secondary)] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Queue 6-Slot [{inspectMode.toUpperCase()}]</span>
            {drawer === 'queue' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* Right cluster: Session Pinning + Ping Model + Armed Weapons (Tools / Skills / MCP :8001) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="steward-pin-btn"
            disabled={!online || busyAction === 'pin'}
            onClick={onTogglePin}
            className={`h-7 px-2 border font-mono-tech text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
              pinLocked
                ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-muted)]'
            }`}
            title="Ghim Model ổn định xuyên lượt để giữ bộ nhớ KV Cache; tắt Ghim sẽ kích hoạt Continuity Buffer đa hãng"
          >
            {pinLocked ? <Pin className="w-3 h-3 text-[var(--accent-primary)]" /> : <PinOff className="w-3 h-3" />}
            <span>{pinLocked ? (pinnedModel ? `Ghim: ${pinnedModel.split('/').pop()}` : 'Ghim Phiên: BẬT') : 'Ghim Phiên: TẮT (Buffer)'}</span>
          </button>

          <button
            type="button"
            data-testid="steward-ping-model-btn"
            disabled={!online || busyAction === 'ping'}
            onClick={onPingModel}
            className="h-7 px-2 bg-[var(--bg-canvas)] border border-[var(--border-strong)] hover:border-[var(--status-ok)] font-mono-tech text-[10.5px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <Zap className="w-3 h-3 text-[var(--status-ok)]" />
            <span>
              {busyAction === 'ping'
                ? 'Đang Ping...'
                : pingResult
                  ? pingResult.ok
                    ? `PONG ${pingResult.latency_ms}ms · ${pingResult.model_id.split('/').pop()}`
                    : `PING LỖI · ${pingResult.error || 'FAIL'}`
                  : 'Ping Model'}
            </span>
          </button>

          <div className="inline-flex items-center gap-1 pl-1 border-l border-[var(--border-hairline)]" role="group" aria-label="Vũ trang AI Steward">
            <button
              type="button"
              data-testid="steward-weapon-tools"
              onClick={() => onToggleWeapon('tools')}
              className={`h-7 px-1.5 border font-mono-tech text-[10px] inline-flex items-center gap-1 cursor-pointer ${
                weapons.tools ? 'border-[var(--status-ok)] text-[var(--status-ok)] bg-[var(--bg-canvas)]' : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              <Wrench className="w-3 h-3" /> Tools
            </button>
            <button
              type="button"
              data-testid="steward-weapon-skills"
              onClick={() => onToggleWeapon('skills')}
              className={`h-7 px-1.5 border font-mono-tech text-[10px] inline-flex items-center gap-1 cursor-pointer ${
                weapons.skills ? 'border-[var(--status-ok)] text-[var(--status-ok)] bg-[var(--bg-canvas)]' : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              <BookOpen className="w-3 h-3" /> Skills
            </button>
            <button
              type="button"
              data-testid="steward-weapon-mcp"
              onClick={() => onToggleWeapon('mcp')}
              className={`h-7 px-1.5 border font-mono-tech text-[10px] inline-flex items-center gap-1 cursor-pointer ${
                weapons.mcp ? 'border-[var(--status-ok)] text-[var(--status-ok)] bg-[var(--bg-canvas)]' : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              <Plug className="w-3 h-3" /> MCP :8001
            </button>
          </div>
        </div>
      </div>

      {drawer === 'keys' && (
        <div data-testid="steward-keys-panel" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5 pt-1 border-t border-[var(--border-hairline)]">
          {slots.map((s) => {
            const st = s.signal_state || (s.present ? 'READY' : 'MISSING');
            const ok = st === 'STABLE' || st === 'UNPROBED' || st === 'READY';
            return (
              <div key={s.slot_id} className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] font-mono-tech text-[10px] space-y-0.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-[var(--text-primary)] truncate">{s.label}</span>
                  <span className={ok ? 'text-[var(--status-ok)] font-bold' : 'text-[var(--status-warn)] font-bold'}>{st}</span>
                </div>
                <div className="text-[var(--text-muted)] flex items-center justify-between">
                  <span>{s.provider}</span>
                  <span>{s.masked}</span>
                </div>
                <div className="text-[var(--text-secondary)] flex items-center justify-between">
                  <span>Ổn định: {s.stability_pct ?? 100}%</span>
                  <span>{s.latency_ms ? `${s.latency_ms}ms · HTTP ${s.http_status || 200}` : 'Chưa bấm đo'}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {drawer === 'queue' && (
        <div data-testid="steward-queue-panel" className="pt-1 border-t border-[var(--border-hairline)] space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px] text-[var(--text-muted)]">
            <span>THỨ TỰ ƯU TIÊN 6 VỊ TRÍ CHO MODE [{inspectMode.toUpperCase()}] — CHẤM THEO ĐỘ PHÙ HỢP (KHÔNG PHỤ THUỘC VỊ THẾ NCC)</span>
            {radarSchedule?.next_radar_utc && <span>Chu kỳ 6h kế tiếp: {radarSchedule.next_radar_utc.slice(0, 16).replace('T', ' ')} UTC</span>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
            {activeQueue.map((q) => (
              <div key={`${q.mode_id}-${q.slot_rank}`} className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] font-mono-tech text-[10px] space-y-0.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-[var(--accent-primary)]">#{q.slot_rank} · [{q.tier}] {q.display_name || q.model_id}</span>
                  <span className="text-[var(--status-ok)] font-bold">{q.fit_score}đ</span>
                </div>
                <div className="text-[var(--text-muted)] truncate">{q.provider} · {q.model_id}</div>
                {q.reason_vi && <div className="text-[var(--text-secondary)] truncate">{q.reason_vi}</div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
