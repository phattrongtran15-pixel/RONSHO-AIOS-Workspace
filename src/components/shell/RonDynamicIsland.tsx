import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bot,
  Cpu,
  Layers,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useSettings } from '../../state/SettingsContext';
import { useAiosAdapter } from '../../state/AiosAdapterContext';
import { useSteward } from '../../state/StewardContext';

/**
 * RonDynamicIsland — OpenBot-inspired top-center telemetry & quick-pulse capsule (`03_dynamic_island.png`).
 * Sits cleanly in the center notch above CommandBar without overlapping search or content rows.
 */
interface RonDynamicIslandProps {
  inline?: boolean;
}

export const RonDynamicIsland: React.FC<RonDynamicIslandProps> = ({ inline = false }) => {
  const { settings, openSettings } = useSettings();
  const { snapshot, navigate, isRefreshing, deepFocusMode, presentationMode } = useControlCenter();
  const { connectionBadge, isWriteBlocked, testConnection } = useAiosAdapter();
  const { activeAgentId, platformConfig, isSending } = useSteward();

  const [expanded, setExpanded] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [expanded]);

  if (!settings.dynamicIslandEnabled || deepFocusMode || presentationMode) {
    return null;
  }

  const activeAgent = (platformConfig?.agents || []).find((a) => a.id === activeAgentId);
  const isLive = connectionBadge === 'LIVE_AIOS_DB';
  const isBusy = isSending || isRefreshing;
  const needsRonCount = snapshot.counts?.needsRon ?? 0;
  const activeSessions = snapshot.counts?.sessions ?? 0;

  const statusColor = isWriteBlocked
    ? 'var(--status-danger)'
    : isLive
      ? 'var(--status-ok)'
      : 'var(--status-warn)';

  const statusLabel = isWriteBlocked
    ? 'READ_ONLY'
    : isLive
      ? ':8001 LIVE'
      : 'LOCAL';

  return (
    <div
      ref={rootRef}
      data-testid="ron-dynamic-island"
      className={
        inline
          ? 'no-print relative z-40 hidden lg:flex flex-col items-center shrink-0'
          : 'no-print fixed top-1.5 left-1/2 -translate-x-1/2 z-40 hidden md:flex flex-col items-center pointer-events-none'
      }
    >
      {/* Collapsed Compact Capsule (Matches 03_dynamic_island.png proportions) */}
      <button
        type="button"
        data-testid="dynamic-island-pill"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-label="Mở Đảo Động trạng thái hệ thống"
        className="pointer-events-auto h-8 px-3 rounded-full border border-[var(--border-strong)] openbot-glass-panel shadow-sm inline-flex items-center gap-2 cursor-pointer openbot-sliding-tab hover:border-[var(--accent-primary)]"
      >
        <span className="relative w-5 h-5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] inline-flex items-center justify-center shrink-0">
          <Bot className="w-3 h-3 text-[var(--text-primary)]" />
          <span
            className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-[var(--bg-canvas)]"
            style={{ backgroundColor: statusColor }}
          />
        </span>

        <span className="font-mono-tech text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
          {statusLabel}
        </span>

        <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
          · {activeSessions} AI
        </span>

        {/* Signal Bars Indicator */}
        <span className="inline-flex items-end gap-0.5 h-3 shrink-0" aria-hidden="true">
          <span
            className={`w-0.5 rounded-full transition-all ${isBusy ? 'h-3' : 'h-1.5'}`}
            style={{ backgroundColor: 'var(--accent-primary)' }}
          />
          <span
            className={`w-0.5 rounded-full transition-all ${isBusy ? 'h-2' : 'h-3'}`}
            style={{ backgroundColor: statusColor }}
          />
          <span
            className={`w-0.5 rounded-full transition-all ${isBusy ? 'h-3' : 'h-2'}`}
            style={{ backgroundColor: 'var(--accent-primary)' }}
          />
        </span>
      </button>

      {/* Expanded Morph Panel (Only mounted when expanded -> 0 idle DOM overhead) */}
      {expanded && (
        <section
          role="dialog"
          aria-label="Chi tiết Đảo Động RON-SHO"
          className={`pointer-events-auto mt-2 w-88 rounded-2xl border border-[var(--border-strong)] openbot-glass-panel shadow-2xl overflow-hidden openbot-sliding-tab ${
            inline ? 'absolute top-full left-1/2 -translate-x-1/2 z-50' : ''
          }`}
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-frame,var(--bg-surface))]/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Activity className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <span className="text-[12.5px] font-bold text-[var(--text-primary)] truncate">
                Nhịp Sống Hệ Thống · GP-07
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Thu gọn Đảo Động"
              className="w-6 h-6 rounded-md border border-[var(--border-hairline)] hover:border-[var(--border-strong)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3 grid grid-cols-3 gap-2 border-b border-[var(--border-hairline)]">
            <div className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <div className="text-[10px] text-[var(--text-muted)]">Cầu :8001</div>
              <div
                className="font-mono-tech text-[12px] font-bold mt-0.5 truncate"
                style={{ color: statusColor }}
              >
                {statusLabel}
              </div>
            </div>
            <div className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <div className="text-[10px] text-[var(--text-muted)]">Chờ Ron</div>
              <div className="font-mono-tech text-[12px] font-bold text-[var(--text-primary)] mt-0.5">
                {needsRonCount} việc
              </div>
            </div>
            <div className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <div className="text-[10px] text-[var(--text-muted)]">Phiên AI</div>
              <div className="font-mono-tech text-[12px] font-bold text-[var(--text-primary)] mt-0.5">
                {activeSessions} đang mở
              </div>
            </div>
          </div>

          <div className="px-3 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] text-[var(--text-muted)]">Agent đang ghim</div>
              <div className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                {activeAgent?.name || 'Trợ lý Hệ thống'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void testConnection()}
              className="h-7 px-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              Đo lại :8001
            </button>
          </div>

          <div className="p-2.5 grid grid-cols-2 gap-1.5">
            {[
              { id: 'M16_SELF_HEALTH' as const, label: 'SYS-05 Sức khỏe', icon: ShieldCheck },
              { id: 'M14_AGENT_LIVE_TRACE' as const, label: 'SYS-06 A2A/Swarm', icon: Cpu },
              { id: 'M17_AI_STEWARD' as const, label: 'M17 Hội thoại AI', icon: Bot },
              { id: 'M08_ARCHITECTURE' as const, label: 'SYS-07 Kiến trúc', icon: Layers },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(item.id);
                    setExpanded(false);
                  }}
                  className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[11.5px] font-medium text-[var(--text-primary)] flex items-center justify-between gap-1.5 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Icon className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <ArrowUpRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                </button>
              );
            })}
          </div>

          <div className="px-3 py-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-muted)] truncate">
              Áo: {settings.palette}
            </span>
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                openSettings('appearance');
              }}
              className="inline-flex items-center gap-1 text-[var(--accent-kicker)] hover:underline cursor-pointer shrink-0"
            >
              <Sliders className="w-3 h-3" />
              <span>Đổi Giỏ Áo</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
