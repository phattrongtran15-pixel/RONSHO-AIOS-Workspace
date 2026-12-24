import React from 'react';
import { PanelLeft, PanelRight, Plus } from 'lucide-react';
import { AgentAvatar } from './AgentAvatar';
import { STUDIO_AGENT_CHANNELS, type StudioAgentChannel } from './chatRichBlocks';
import type { UiAgentWait, UiChannelRecord } from './openbotChannelClient';

interface AiCommTopBarProps {
  openAgentTabs: string[];
  activeAgentId: string;
  onSelectAgent: (ch: StudioAgentChannel) => void;
  onToggleSidebar: () => void;
  onNewChat: () => void;
  killSwitchLocked: boolean;
  online: boolean;
  routingDrawerOpen: boolean;
  onToggleRoutingDrawer: () => void;
  activeChannel: UiChannelRecord | null;
  activeRecipientPreview: { mode: string; recipientIds: string[]; idleIds: string[] } | null;
  agentWaits: UiAgentWait[];
  onWakeWait: (waitId: string) => void;
  onRegisterWait: () => void;
  onCommitTransfer: () => void;
}

export const AiCommTopBar: React.FC<AiCommTopBarProps> = ({
  openAgentTabs,
  activeAgentId,
  onSelectAgent,
  onToggleSidebar,
  onNewChat,
  killSwitchLocked,
  online,
  routingDrawerOpen,
  onToggleRoutingDrawer,
  activeChannel,
  activeRecipientPreview,
  agentWaits,
  onWakeWait,
  onRegisterWait,
  onCommitTransfer,
}) => (
  <>
    <header
      data-testid="chat-topbar"
      className="h-11 shrink-0 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] px-2 sm:px-2.5 flex items-center justify-between gap-1.5 sm:gap-2"
    >
      <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto no-scrollbar">
        <button
          type="button"
          data-testid="chat-toggle-sidebar-btn"
          onClick={onToggleSidebar}
          title="Đóng mở danh sách tác nhân"
          aria-label="Đóng mở danh sách tác nhân"
          className="w-8 h-8 sm:w-7 sm:h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
        >
          <PanelLeft className="w-4 h-4" strokeWidth={1.75} />
        </button>

        {openAgentTabs.map((tabId) => {
          const ch = STUDIO_AGENT_CHANNELS.find((c) => c.id === tabId) ?? STUDIO_AGENT_CHANNELS[1];
          const isCurrent = tabId === activeAgentId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => onSelectAgent(ch)}
              className={`h-8 px-2 sm:px-2.5 rounded-[var(--radius-sm)] inline-flex items-center gap-1.5 sm:gap-2 shrink-0 transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-transparent'
              }`}
            >
              <AgentAvatar tone={ch.tone} size="xs" />
              <span className="text-[12.5px] font-semibold whitespace-nowrap">{ch.name}</span>
              <span className="hidden md:inline text-[11.5px] text-[var(--text-muted)] whitespace-nowrap">
                · {ch.role}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onNewChat}
          title="Tạo phiên chat mới"
          aria-label="Tạo phiên chat mới"
          className="hidden sm:inline-flex w-7 h-7 rounded-[var(--radius-xs)] items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {(() => {
          const activeBot = STUDIO_AGENT_CHANNELS.find((c) => c.id === activeAgentId) ?? STUDIO_AGENT_CHANNELS[1];
          const label = activeChannel ? activeChannel.name : activeBot?.name || activeAgentId;
          return (
            <span
              data-testid="classic-active-bot-pill"
              className="hidden sm:inline-flex items-center gap-1.5 h-6 px-2 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--accent-primary)]/10 text-[10.5px] font-medium text-[var(--text-primary)] whitespace-nowrap"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
              <span>Đang chat: {label}</span>
            </span>
          );
        })()}
        <span
          data-testid="chat-session-status-dot"
          title={
            killSwitchLocked
              ? 'Kill-Switch 423 đang kích hoạt'
              : online
                ? 'Đang kết nối trực tiếp :8001'
                : 'Chế độ xem trước ngoại tuyến'
          }
          className="w-7 h-7 inline-flex items-center justify-center"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              killSwitchLocked
                ? 'bg-[var(--status-danger)]'
                : online
                  ? 'bg-[var(--status-ok)]'
                  : 'bg-[var(--text-muted)]/60'
            }`}
          />
        </span>

        <button
          type="button"
          data-testid="chat-routing-drawer-toggle"
          onClick={onToggleRoutingDrawer}
          title="Cấu hình phiên (Workspace, Git, 8-Key, MCP :8001)"
          aria-label="Mở cấu hình phiên"
          className={`w-8 h-8 sm:w-7 sm:h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center transition-colors cursor-pointer ${
            routingDrawerOpen
              ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <PanelRight className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>
    </header>

    {activeChannel && (
      <div className="px-3.5 py-2 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="font-semibold text-[var(--text-primary)]">{activeChannel.name}</span>
          <span className="font-mono-tech text-[10.5px] text-[var(--accent-kicker)]">
            Lead: {activeChannel.members.find((m) => m.agentId === activeChannel.leadAgentId)?.name || activeChannel.leadAgentId}
          </span>
          {activeRecipientPreview && (
            <span className="font-mono-tech text-[10.5px] text-[var(--text-secondary)]">
              Đích nhận: {activeRecipientPreview.recipientIds.join(', ')} ({activeRecipientPreview.mode})
              {activeRecipientPreview.idleIds.length > 0 ? ` · Idle: ${activeRecipientPreview.idleIds.join(', ')}` : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {agentWaits.filter((w) => !w.wokenAtUtc).slice(0, 1).map((w) => (
            <button
              key={w.waitId}
              type="button"
              onClick={() => onWakeWait(w.waitId)}
              className="h-7 px-2 rounded-[var(--radius-xs)] border border-[var(--accent-primary)] text-[11px] font-medium text-[var(--accent-primary)] cursor-pointer"
            >
              Đánh thức {w.fromAgentId}
            </button>
          ))}
          {activeChannel.members.length >= 2 && (
            <button
              type="button"
              onClick={onRegisterWait}
              className="h-7 px-2 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] text-[var(--text-secondary)] cursor-pointer"
            >
              Ngủ chờ 0-tok ({agentWaits.filter((w) => !w.wokenAtUtc).length})
            </button>
          )}
          <button
            type="button"
            onClick={onCommitTransfer}
            className="h-7 px-2 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[11px] text-[var(--text-primary)] cursor-pointer"
          >
            Gửi Shared/Transfers
          </button>
        </div>
      </div>
    )}
  </>
);
