import React, { useMemo, useState } from 'react';
import {
  Bot,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderPlus,
  Plus,
  Search,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { AgentAvatar } from './AgentAvatar';
import { STUDIO_AGENT_CHANNELS, type StudioAgentChannel } from './chatRichBlocks';
import type { WsSessionItem } from './aiWorkspaceTypes';
import type {
  UiChannelMember,
  UiChannelRecord,
  UiSidebarFolderSection,
} from './openbotChannelClient';
import { useResizablePane } from '../shell/useResizablePane';
import { PaneResizeHandle } from '../shell/PaneResizeHandle';

interface ChatAgentsSidebarProps {
  activeAgentId: string;
  onSelectAgent: (agent: StudioAgentChannel) => void;
  channels?: UiChannelRecord[];
  activeChannelId?: string | null;
  onSelectChannel?: (channel: UiChannelRecord) => void;
  onCreateChannel?: (input: {
    name: string;
    members: UiChannelMember[];
    leadAgentId?: string;
  }) => Promise<void> | void;
  customFolders?: UiSidebarFolderSection[];
  onCreateFolder?: (name: string) => Promise<void> | void;
  sessions: WsSessionItem[];
  activeSessionId: string | null;
  onSelectSession: (sid: string) => void;
  onNewChat: () => void;
  customBots?: Array<{ id: string; name: string; role: string; primaryModelId?: string | null }>;
  onCreateBot?: (input: { name: string; role: string; primaryModelId: string; providerId: string }) => Promise<void> | void;
  unreadByAgent: Record<string, number>;
  resizable?: boolean;
  onCollapse?: () => void;
}

export const ChatAgentsSidebar: React.FC<ChatAgentsSidebarProps> = ({
  activeAgentId,
  onSelectAgent,
  channels = [],
  activeChannelId = null,
  onSelectChannel,
  onCreateChannel,
  customFolders = [],
  onCreateFolder,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  customBots = [],
  onCreateBot,
  unreadByAgent,
  resizable = false,
  onCollapse,
}) => {
  const [query, setQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'unread'>('all');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [newChannelOpen, setNewChannelOpen] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(['atlas', 'thu-ve-bin']);
  const [leadId, setLeadId] = useState('atlas');
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [newBotOpen, setNewBotOpen] = useState(false);
  const [botName, setBotName] = useState('');
  const [botRole, setBotRole] = useState('');
  const [botModel, setBotModel] = useState('gemini-3.5-flash-lite|gemini');
  const [creatingBot, setCreatingBot] = useState(false);

  const pane = useResizablePane({
    storageKey: 'ronsho_sidebar_width_chat',
    defaultWidth: 240,
    minWidth: 180,
    maxWidth: 420,
    edge: 'right',
    collapseThreshold: 118,
    onCollapse,
  });

  const totalUnread = useMemo(
    () =>
      STUDIO_AGENT_CHANNELS.reduce(
        (acc, ch) => acc + (unreadByAgent[ch.id] ?? ch.unread),
        0
      ),
    [unreadByAgent]
  );

  const filteredAgents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STUDIO_AGENT_CHANNELS.filter((ch) => {
      const unread = unreadByAgent[ch.id] ?? ch.unread;
      if (filterTab === 'unread' && unread <= 0) return false;
      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.role.toLowerCase().includes(q) ||
        ch.preview.toLowerCase().includes(q)
      );
    });
  }, [query, filterTab, unreadByAgent]);

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        (s.title || '').toLowerCase().includes(q) ||
        s.session_id.toLowerCase().includes(q)
    );
  }, [sessions, query]);

  const groups: Array<'Launch' | 'Research'> = ['Launch', 'Research'];

  const toggleGroup = (g: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [g]: !prev[g] }));
  };

  return (
    <aside
      data-testid="chat-agents-sidebar"
      data-dragging={resizable && pane.isDragging ? 'true' : 'false'}
      aria-label="Danh sách Tác nhân và Kênh Chat"
      style={
        resizable
          ? ({ '--chat-sidebar-w': `${pane.width}px` } as React.CSSProperties)
          : undefined
      }
      className={`relative shrink-0 h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-hairline)] flex flex-col select-none ${
        resizable ? 'resizable-pane-shell w-[var(--chat-sidebar-w)]' : 'w-[260px]'
      }`}
    >
      {/* Top Search + New Chat */}
      <div className="p-2.5 flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tác nhân, phiên chat..."
            aria-label="Tìm tác nhân hoặc phiên chat"
            className="w-full h-8 pl-8 pr-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
          />
        </div>
        <button
          type="button"
          data-testid="sidebar-new-chat-btn"
          onClick={onNewChat}
          title="Tạo cuộc trò chuyện mới"
          aria-label="Tạo cuộc trò chuyện mới"
          className="w-8 h-8 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-primary)] inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* All | Unread Tabs */}
      <div className="px-3 pb-2 border-b border-[var(--border-hairline)] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="sidebar-filter-all"
            onClick={() => setFilterTab('all')}
            className={`pb-1 text-[12px] font-medium border-b-2 transition-colors cursor-pointer ${
              filterTab === 'all'
                ? 'border-[var(--text-primary)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Tất cả
          </button>
          <button
            type="button"
            data-testid="sidebar-filter-unread"
            onClick={() => setFilterTab('unread')}
            className={`pb-1 text-[12px] font-medium border-b-2 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              filterTab === 'unread'
                ? 'border-[var(--text-primary)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>Chưa đọc</span>
            {totalUnread > 0 && (
              <span className="px-1.5 py-0.2 rounded-[var(--radius-pill)] bg-[var(--bg-elevated)] text-[10.5px] font-mono-tech text-[var(--text-secondary)]">
                {totalUnread}
              </span>
            )}
          </button>
        </div>
        <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--text-muted)]" strokeWidth={1.75} />
      </div>

      {/* Grouped Projects & Agents */}
      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {/* Custom OpenBot Agents (+ Tạo Bot thật qua /api/openbot/bots) */}
        <div className="space-y-1.5">
          <div className="px-2 py-1 flex items-center justify-between text-[11.5px] font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>Bot Tùy Biến ({customBots.length})</span>
            </span>
            {onCreateBot && (
              <button
                type="button"
                data-testid="sidebar-new-bot-btn"
                onClick={() => setNewBotOpen((v) => !v)}
                className="px-1.5 py-0.5 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[10.5px] text-[var(--text-primary)] cursor-pointer"
              >
                + Tạo Bot
              </button>
            )}
          </div>

          {newBotOpen && onCreateBot && (
            <form
              data-testid="sidebar-new-bot-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const name = botName.trim();
                if (!name || creatingBot) return;
                const [primaryModelId, providerId] = botModel.split('|');
                setCreatingBot(true);
                try {
                  await onCreateBot({
                    name,
                    role: botRole.trim() || 'Chuyên gia AI Tùy Biến',
                    primaryModelId: primaryModelId || 'gemini-3.5-flash-lite',
                    providerId: providerId || 'gemini',
                  });
                  setBotName('');
                  setBotRole('');
                  setNewBotOpen(false);
                } finally {
                  setCreatingBot(false);
                }
              }}
              className="p-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-1.5"
            >
              <input
                type="text"
                data-testid="new-bot-name-input"
                value={botName}
                onChange={(e) => setBotName(e.target.value)}
                placeholder="Tên Bot (vd: Bot Kiểm Toán)"
                aria-label="Tên Bot mới"
                className="w-full h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-primary)]"
              />
              <input
                type="text"
                data-testid="new-bot-role-input"
                value={botRole}
                onChange={(e) => setBotRole(e.target.value)}
                placeholder="Vai trò / Nghiệp vụ..."
                aria-label="Vai trò Bot mới"
                className="w-full h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-primary)]"
              />
              <div className="flex items-center gap-1.5">
                <select
                  value={botModel}
                  onChange={(e) => setBotModel(e.target.value)}
                  aria-label="Chọn Model cho Bot"
                  className="flex-1 min-w-0 h-7 px-1.5 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-primary)]"
                >
                  <option value="gemini-3.5-flash-lite|gemini">Gemini 3.5 Flash Lite</option>
                  <option value="openai/gpt-oss-120b|groq">Groq GPT-OSS 120B</option>
                  <option value="@cf/meta/llama-3.1-8b-instruct|cloudflare">Cloudflare Llama 3.1</option>
                  <option value="openrouter/free|openrouter">OpenRouter Free</option>
                </select>
                <button
                  type="submit"
                  data-testid="new-bot-submit-btn"
                  disabled={creatingBot}
                  className="h-7 px-2.5 rounded-[var(--radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {creatingBot ? 'Đang lưu...' : 'Tạo Bot'}
                </button>
              </div>
            </form>
          )}

          {customBots.map((bot) => {
            const active = activeAgentId === bot.id;
            return (
              <button
                key={bot.id}
                type="button"
                data-testid={`custom-bot-${bot.id}`}
                onClick={() =>
                  onSelectAgent({
                    id: bot.id,
                    name: bot.name,
                    role: bot.role,
                    group: 'Launch',
                    tone: 'atlas',
                    timeLabel: 'LIVE',
                    unread: 0,
                    preview: bot.primaryModelId || 'OpenBot Vault',
                    defaultModel: bot.primaryModelId || 'gemini-3.5-flash-lite',
                    systemHint: `Bạn là Bot ${bot.name} (${bot.role}) trong RONSHO-AIOS.`,
                  })
                }
                className={`w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                    : 'hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-transparent'
                }`}
              >
                <span className="min-w-0 truncate text-[12px] font-semibold">{bot.name}</span>
                <span className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate max-w-[90px]">
                  {bot.role}
                </span>
              </button>
            );
          })}
        </div>

        {/* Group Channels (OpenBot OPS-AGT-02 / projection_channels) */}
        <div className="space-y-1.5">
          <div className="px-2 py-1 flex items-center justify-between text-[11.5px] font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>Nhóm Chat ({channels.length})</span>
            </span>
            {onCreateChannel && (
              <button
                type="button"
                data-testid="sidebar-new-channel-btn"
                onClick={() => setNewChannelOpen((v) => !v)}
                className="px-1.5 py-0.5 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[10.5px] text-[var(--text-primary)] cursor-pointer"
              >
                + Nhóm
              </button>
            )}
          </div>

          {newChannelOpen && onCreateChannel && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = channelName.trim();
                if (!name) return;
                const members = STUDIO_AGENT_CHANNELS.filter((c) =>
                  selectedMemberIds.includes(c.id)
                ).map((c) => ({ agentId: c.id, name: c.name, role: c.role }));
                if (members.length === 0) return;
                void onCreateChannel({
                  name,
                  members,
                  leadAgentId: selectedMemberIds.includes(leadId) ? leadId : members[0].agentId,
                });
                setChannelName('');
                setNewChannelOpen(false);
              }}
              className="p-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-2"
            >
              <input
                type="text"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder="Tên Nhóm (vd: Nhóm Săn Bug)"
                aria-label="Tên Nhóm Chat mới"
                className="w-full h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-primary)]"
              />
              <div className="flex flex-wrap gap-1">
                {STUDIO_AGENT_CHANNELS.map((c) => {
                  const picked = selectedMemberIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        setSelectedMemberIds((prev) =>
                          picked && prev.length > 1
                            ? prev.filter((id) => id !== c.id)
                            : picked
                              ? prev
                              : [...prev, c.id]
                        )
                      }
                      className={`px-1.5 py-0.5 rounded-[var(--radius-xs)] text-[10.5px] border cursor-pointer ${
                        picked
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] border-[var(--border-hairline)]'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-1.5">
                <select
                  value={leadId}
                  onChange={(e) => setLeadId(e.target.value)}
                  aria-label="Chọn Lead Agent"
                  className="flex-1 h-7 px-1.5 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-primary)]"
                >
                  {STUDIO_AGENT_CHANNELS.filter((c) => selectedMemberIds.includes(c.id)).map((c) => (
                    <option key={c.id} value={c.id}>
                      Lead: {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="h-7 px-2.5 rounded-[var(--radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold cursor-pointer"
                >
                  Tạo
                </button>
              </div>
            </form>
          )}

          {channels.map((ch) => {
            const active = activeChannelId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                data-testid={`group-channel-${ch.id}`}
                onClick={() => onSelectChannel?.(ch)}
                className={`w-full px-2.5 py-1.5 rounded-[var(--radius-sm)] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                    : 'hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-transparent'
                }`}
              >
                <span className="min-w-0 truncate text-[12px] font-semibold">{ch.name}</span>
                <span className="font-mono-tech text-[10px] text-[var(--text-muted)] shrink-0">
                  {ch.members.length} AI
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Sidebar Folders (`openbot-sidebar-layout-v1.json`) */}
        <div className="space-y-1">
          <div className="px-2 py-0.5 flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <FolderPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Thư mục riêng ({customFolders.length})</span>
            </span>
            {onCreateFolder && (
              <button
                type="button"
                data-testid="sidebar-new-folder-btn"
                onClick={() => setNewFolderOpen((v) => !v)}
                className="px-1.5 py-0.5 rounded-[var(--radius-xs)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[10.5px] text-[var(--text-primary)] cursor-pointer"
              >
                + Thư mục
              </button>
            )}
          </div>
          {newFolderOpen && onCreateFolder && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = folderName.trim();
                if (!clean) return;
                void onCreateFolder(clean);
                setFolderName('');
                setNewFolderOpen(false);
              }}
              className="flex items-center gap-1 px-1"
            >
              <input
                type="text"
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                maxLength={40}
                placeholder="Tên thư mục (<=40)..."
                className="flex-1 min-w-0 h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-primary)]"
              />
              <button
                type="submit"
                className="h-7 px-2 rounded-[var(--radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold cursor-pointer"
              >
                Lưu
              </button>
            </form>
          )}
          {customFolders.map((sec) => (
            <div
              key={sec.id}
              className="px-2.5 py-1 rounded-[var(--radius-xs)] bg-[var(--bg-surface)]/50 border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-secondary)] flex items-center justify-between gap-1.5"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Folder className="w-3 h-3 text-[var(--accent-primary)] shrink-0" />
                <span className="truncate">{sec.name}</span>
              </span>
              <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                {sec.chatIds.length}
              </span>
            </div>
          ))}
        </div>

        {groups.map((group) => {
          const items = filteredAgents.filter((a) => a.group === group);
          if (items.length === 0) return null;
          const isCollapsed = Boolean(collapsedGroups[group]);

          return (
            <div key={group} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleGroup(group)}
                className="w-full px-2 py-1 flex items-center justify-between text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Folder className="w-3.5 h-3.5 text-[var(--status-info)]" strokeWidth={1.75} />
                  <span>{group === 'Launch' ? 'Chiến dịch & Đội hình' : 'Nghiên cứu'}</span>
                </span>
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {!isCollapsed && (
                <div className="space-y-0.5">
                  {items.map((agent) => {
                    const active = activeAgentId === agent.id;
                    const unread = unreadByAgent[agent.id] ?? agent.unread;
                    return (
                      <button
                        key={agent.id}
                        type="button"
                        data-testid={`agent-channel-${agent.id}`}
                        onClick={() => onSelectAgent(agent)}
                        className={`w-full px-2 py-2 rounded-[var(--radius-sm)] flex items-start gap-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <div className="relative shrink-0 mt-0.5">
                          <AgentAvatar tone={agent.tone} size="md" />
                          {unread > 0 && (
                            <span className="absolute -bottom-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-mono-tech text-[9.5px] font-bold inline-flex items-center justify-center">
                              {unread}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-[12.5px] font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0">
                                {agent.name}
                              </span>
                              <span className="px-1.5 py-0.2 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[10px] text-[var(--text-muted)] truncate min-w-0">
                                {agent.role}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono-tech text-[var(--text-muted)] shrink-0">
                              {agent.timeLabel}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-[var(--text-muted)] truncate mt-0.5">
                            {agent.preview}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Live Backend Sessions (:8001) */}
        {filteredSessions.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1">
            <div className="px-2 text-[11px] font-medium text-[var(--text-muted)]">
              Phiên :8001 gần đây ({filteredSessions.length})
            </div>
            {filteredSessions.slice(0, 8).map((sess) => {
              const active = activeSessionId === sess.session_id;
              return (
                <button
                  key={sess.session_id}
                  type="button"
                  title={sess.title || sess.session_id}
                  onClick={() => onSelectSession(sess.session_id)}
                  className={`w-full px-2.5 py-1.5 rounded-[var(--radius-xs)] text-left text-[12px] truncate transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {sess.title || sess.session_id.slice(0, 14)}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {resizable && (
        <PaneResizeHandle
          edge="right"
          isDragging={pane.isDragging}
          collapseArmed={pane.collapseArmed}
          testId="chat-sidebar-resize-handle"
          label="Kéo để kéo dãn hoặc co thanh danh sách tác nhân (nhấn đúp để đặt lại)"
          handleProps={pane.handleProps}
        />
      )}
    </aside>
  );
};
