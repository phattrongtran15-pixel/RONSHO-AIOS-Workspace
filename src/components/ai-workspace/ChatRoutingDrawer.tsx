import React, { useEffect, useState } from 'react';
import {
  Activity,
  ChevronDown,
  FileText,
  GitBranch,
  Grid,
  KeyRound,
  Pin,
  Radar,
  RefreshCw,
  Server,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import type {
  WsAgentModeSpec,
  WsKeySignalSummary,
  WsModeQueueItem,
  WsPingModelResult,
  WsProjectItem,
  WsSessionPinInfo,
  WsWeaponsState,
} from './aiWorkspaceTypes';
import { useResizablePane } from '../shell/useResizablePane';
import { PaneResizeHandle } from '../shell/PaneResizeHandle';

interface ChatRoutingDrawerProps {
  open: boolean;
  onClose: () => void;
  online: boolean;
  noAiAvailable: boolean;
  killSwitchLocked: boolean;
  workspaces: WsProjectItem[];
  workspaceId: string;
  branch: string;
  onWorkspaceChange: (wsId: string, defaultBranch: string) => void;
  onBranchChange: (br: string) => void;
  agentMode: string;
  effectiveMode: string;
  onAgentModeChange: (m: string) => void;
  agentModes: WsAgentModeSpec[];
  industryPackId: string;
  onIndustryChange: (id: string) => void;
  industryPacks: Array<{ pack_id: string; name_vi: string }>;
  pipelines: Array<{ pipeline_id: string; name: string }>;
  selectedPipelineId: string;
  onSelectPipeline: (id: string) => void;
  keySignal: WsKeySignalSummary | null;
  tierBreakdown?: Record<string, number>;
  modeQueues?: Record<string, WsModeQueueItem[]>;
  radarSchedule?: { interval_hours?: number; last_radar_utc?: string; next_radar_utc?: string };
  sessionPin: WsSessionPinInfo | null;
  weapons: WsWeaponsState;
  pingResult: WsPingModelResult | null;
  busyAction: string;
  onCheckKeys: () => void;
  onScanRadar: () => void;
  onPingModel: () => void;
  onTogglePin: () => void;
  onToggleWeapon: (k: keyof WsWeaponsState) => void;
  onOpenNoteSoul: () => void;
  onOpenMoreTools: () => void;
}

export const ChatRoutingDrawer: React.FC<ChatRoutingDrawerProps> = ({
  open,
  onClose,
  online,
  noAiAvailable,
  killSwitchLocked,
  workspaces,
  workspaceId,
  branch,
  onWorkspaceChange,
  onBranchChange,
  agentMode,
  effectiveMode,
  onAgentModeChange,
  agentModes,
  industryPackId,
  onIndustryChange,
  industryPacks,
  pipelines,
  selectedPipelineId,
  onSelectPipeline,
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
  onOpenNoteSoul,
  onOpenMoreTools,
}) => {
  const [subDrawer, setSubDrawer] = useState<'none' | 'keys' | 'queue'>('none');
  const pane = useResizablePane({
    storageKey: 'ronsho_sidebar_width_routing',
    defaultWidth: 310,
    minWidth: 260,
    maxWidth: 460,
    edge: 'left',
    collapseThreshold: 170,
    onCollapse: onClose,
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const currentWs = workspaces.find((w) => w.workspace_id === workspaceId);
  const branches = currentWs?.branches?.length ? currentWs.branches : [branch || 'master'];
  const isBusy = Boolean(busyAction);
  const inspectKey = String(effectiveMode || agentMode || 'auto').toLowerCase();
  const activeQueue = modeQueues?.[inspectKey] || modeQueues?.auto || [];
  const keySlots = keySignal?.slots ?? [];

  return (
    <>
      <div
        className="lg:hidden fixed inset-0 z-[55] bg-[var(--bg-canvas)]/70 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        data-testid="chat-routing-drawer"
        data-dragging={pane.isDragging ? 'true' : 'false'}
        aria-label="Cấu hình định tuyến và kết nối AI"
        style={{ '--routing-pane-w': `${pane.width}px` } as React.CSSProperties}
        className="resizable-pane-shell fixed inset-y-0 right-0 z-[60] w-[min(320px,88vw)] lg:relative lg:inset-auto lg:z-auto lg:w-[var(--routing-pane-w)] shrink-0 h-full bg-[var(--bg-sidebar)] border-l border-[var(--border-hairline)] flex flex-col shadow-2xl lg:shadow-none"
      >
        <PaneResizeHandle
          edge="left"
          isDragging={pane.isDragging}
          collapseArmed={pane.collapseArmed}
          testId="routing-resize-handle"
          label="Kéo để co giãn ngăn định tuyến AI (kéo sát phải để đóng, nhấn đúp đặt lại)"
          handleProps={pane.handleProps}
        />
      <div className="h-11 px-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between">
        <span className="text-[13px] font-semibold text-[var(--text-primary)]">
          Cài đặt &amp; Định tuyến AI
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng ngăn định tuyến"
          className="w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* Service Bridge Status (:8791 & :8001) */}
        <div className="p-3 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-2">
          <div className="flex items-center justify-between text-[12px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <Server className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Workspace :8791</span>
            </span>
            <span
              className={`font-mono-tech text-[11px] font-semibold ${
                killSwitchLocked
                  ? 'text-[var(--status-danger)]'
                  : online && !noAiAvailable
                    ? 'text-[var(--status-ok)]'
                    : 'text-[var(--status-warn)]'
              }`}
            >
              {killSwitchLocked
                ? 'KILL-SWITCH 423'
                : online && !noAiAvailable
                  ? 'ONLINE'
                  : 'PREVIEW OFFLINE'}
            </span>
          </div>
          <p className="text-[11.5px] text-[var(--text-muted)] leading-snug">
            {online
              ? 'Đang kết nối trực tiếp tới Workspace API :8791 và MCP :8001.'
              : 'Dịch vụ local :8791 đang tạm vắng trong bản xem trước. Toàn bộ đường dẫn API thật được giữ nguyên.'}
          </p>
        </div>

        {/* Workspace & Git Branch */}
        <div className="space-y-2.5">
          <div className="text-[11.5px] font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5" />
            <span>Workspace &amp; Nhánh Git</span>
          </div>
          <label className="block space-y-1">
            <span className="text-[11.5px] text-[var(--text-secondary)]">Dự án (Workspace)</span>
            <select
              value={workspaceId}
              onChange={(e) => {
                const ws = workspaces.find((w) => w.workspace_id === e.target.value);
                onWorkspaceChange(e.target.value, ws?.default_branch || 'master');
              }}
              className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)]"
            >
              {workspaces.length === 0 ? (
                <option value={workspaceId}>{workspaceId}</option>
              ) : (
                workspaces.map((w) => (
                  <option key={w.workspace_id} value={w.workspace_id}>
                    {w.name}
                  </option>
                ))
              )}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[11.5px] text-[var(--text-secondary)]">Nhánh Git</span>
            <select
              value={branch}
              onChange={(e) => onBranchChange(e.target.value)}
              className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] font-mono-tech"
            >
              {branches.map((br) => (
                <option key={br} value={br}>
                  {br}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Demand Mode & Industry Pack */}
        <div className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
          <div className="text-[11.5px] font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Chế độ nhu cầu &amp; Chuyên ngành</span>
          </div>
          <label className="block space-y-1">
            <span className="text-[11.5px] text-[var(--text-secondary)]">
              Demand Mode (hiệu lực: <span className="font-mono-tech">{effectiveMode}</span>)
            </span>
            <select
              value={agentMode}
              onChange={(e) => onAgentModeChange(e.target.value)}
              className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)]"
            >
              {agentModes.length === 0 ? (
                <option value="auto">Auto (Tự định tuyến)</option>
              ) : (
                agentModes.map((m) => (
                  <option key={m.mode_id} value={m.mode_id}>
                    {m.label_vi}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[11.5px] text-[var(--text-secondary)]">Gói Chuyên ngành</span>
            <select
              value={industryPackId}
              onChange={(e) => onIndustryChange(e.target.value)}
              className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)]"
            >
              <option value="auto">Tự động nhận diện</option>
              {industryPacks.map((p) => (
                <option key={p.pack_id} value={p.pack_id}>
                  {p.name_vi}
                </option>
              ))}
            </select>
          </label>

          {pipelines.length > 0 && (
            <label className="block space-y-1">
              <span className="text-[11.5px] text-[var(--text-secondary)]">Pipeline Chuyên gia</span>
              <select
                value={selectedPipelineId}
                onChange={(e) => onSelectPipeline(e.target.value)}
                className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)]"
              >
                {pipelines.map((p) => (
                  <option key={p.pipeline_id} value={p.pipeline_id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {/* 8-Key Radar & Live Health Probes */}
        <div className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
              <Radar className="w-3.5 h-3.5" />
              <span>Radar 8-Key &amp; Quét 6h</span>
            </span>
            <span className="font-mono-tech text-[11px] text-[var(--status-ok)]">
              {keySignal ? `${keySignal.ready_keys}/${keySignal.total_keys} sẵn sàng` : '8 khe cấu hình'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              disabled={!online || isBusy}
              onClick={onCheckKeys}
              className="h-8 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] text-[var(--text-primary)] inline-flex items-center justify-center gap-1 disabled:opacity-45 cursor-pointer"
            >
              <KeyRound className="w-3 h-3" />
              <span>Key</span>
            </button>
            <button
              type="button"
              disabled={!online || isBusy}
              onClick={onScanRadar}
              className="h-8 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] text-[var(--text-primary)] inline-flex items-center justify-center gap-1 disabled:opacity-45 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${busyAction === 'radar' ? 'animate-spin' : ''}`} />
              <span>Radar 6h</span>
            </button>
            <button
              type="button"
              disabled={!online || isBusy}
              onClick={onPingModel}
              className="h-8 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] text-[var(--text-primary)] inline-flex items-center justify-center gap-1 disabled:opacity-45 cursor-pointer"
            >
              <Activity className="w-3 h-3" />
              <span>Ping</span>
            </button>
          </div>

          {radarSchedule?.interval_hours && (
            <div className="text-[11px] text-[var(--text-muted)] font-mono-tech">
              Chu kỳ Radar: mỗi {radarSchedule.interval_hours}h · S:{tierBreakdown?.S ?? 0} A:{tierBreakdown?.A ?? 0} B:{tierBreakdown?.B ?? 0} C:{tierBreakdown?.C ?? 0}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSubDrawer((d) => (d === 'keys' ? 'none' : 'keys'))}
              className="flex-1 h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[10.5px] font-mono-tech text-[var(--text-secondary)] inline-flex items-center justify-between cursor-pointer"
            >
              <span>8-Key ({keySlots.length})</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${subDrawer === 'keys' ? 'rotate-180' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setSubDrawer((d) => (d === 'queue' ? 'none' : 'queue'))}
              className="flex-1 h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[10.5px] font-mono-tech text-[var(--text-secondary)] inline-flex items-center justify-between cursor-pointer"
            >
              <span>Queue 6-Slot ({activeQueue.length})</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${subDrawer === 'queue' ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {subDrawer === 'keys' && keySlots.length > 0 && (
            <div className="space-y-1 max-h-40 overflow-y-auto pt-1">
              {keySlots.map((s) => (
                <div key={s.slot_id} className="px-2 py-1 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-mono-tech text-[10px] flex items-center justify-between">
                  <span className="truncate text-[var(--text-primary)]">{s.label} · {s.masked}</span>
                  <span className="text-[var(--status-ok)] shrink-0">{s.signal_state || (s.present ? 'READY' : 'MISSING')}</span>
                </div>
              ))}
            </div>
          )}

          {subDrawer === 'queue' && activeQueue.length > 0 && (
            <div className="space-y-1 max-h-40 overflow-y-auto pt-1">
              {activeQueue.map((q) => (
                <div key={`${q.mode_id}-${q.slot_rank}`} className="px-2 py-1 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-mono-tech text-[10px] flex items-center justify-between">
                  <span className="truncate text-[var(--text-primary)]">#{q.slot_rank} [{q.tier}] {q.display_name || q.model_id}</span>
                  <span className="text-[var(--status-ok)] shrink-0">{q.fit_score}đ</span>
                </div>
              ))}
            </div>
          )}

          {pingResult && (
            <div className="p-2 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[11px] font-mono-tech text-[var(--text-secondary)]">
              {pingResult.ok
                ? `OK · ${pingResult.provider} / ${pingResult.model_id} (${pingResult.latency_ms}ms)`
                : `Lỗi Ping: ${pingResult.error || 'Không phản hồi'}`}
            </div>
          )}
        </div>

        {/* Weapons & MCP :8001 + Session Pin */}
        <div className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
          <div className="text-[11.5px] font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5" />
            <span>Trang bị &amp; MCP :8001</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['tools', 'skills', 'mcp'] as Array<keyof WsWeaponsState>).map((k) => {
              const active = weapons[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => onToggleWeapon(k)}
                  className={`h-7 px-2.5 rounded-[var(--radius-pill)] text-[11.5px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-kicker)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-hairline)]'
                  }`}
                >
                  {k === 'mcp' ? 'MCP :8001' : k === 'tools' ? 'Tools' : 'Skills'} ·{' '}
                  {active ? 'Bật' : 'Tắt'}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!online || busyAction === 'pin'}
            onClick={onTogglePin}
            className="w-full h-8 px-3 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[12px] text-[var(--text-primary)] inline-flex items-center justify-between cursor-pointer disabled:opacity-45"
          >
            <span className="inline-flex items-center gap-1.5">
              <Pin className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{sessionPin?.pin_locked ? 'Đang ghim model phiên' : 'Ghim model theo phiên'}</span>
            </span>
            <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
              {sessionPin?.pin_locked ? 'PINNED' : 'AUTO'}
            </span>
          </button>
        </div>

        {/* Preserved AI Workspace Extensions (Note & Soul / More Tools) */}
        <div className="space-y-1.5 pt-3 border-t border-[var(--border-hairline)]">
          <div className="text-[11.5px] font-semibold text-[var(--text-muted)]">
            Không gian mở rộng
          </div>
          <button
            type="button"
            onClick={onOpenNoteSoul}
            className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[12px] text-[var(--text-primary)] flex items-center gap-2 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Note &amp; Soul 5-Tầng</span>
          </button>
          <button
            type="button"
            onClick={onOpenMoreTools}
            className="w-full h-8 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[12px] text-[var(--text-primary)] flex items-center gap-2 cursor-pointer"
          >
            <Grid className="w-3.5 h-3.5 text-[var(--status-info)]" />
            <span>Kho công cụ mở rộng (More)</span>
          </button>
        </div>
      </div>
      </aside>
    </>
  );
};
