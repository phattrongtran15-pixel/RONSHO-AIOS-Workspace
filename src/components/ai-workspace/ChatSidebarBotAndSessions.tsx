import React, { useState } from 'react';
import { Bot, Folder, FolderPlus } from 'lucide-react';
import type { StudioAgentChannel } from './chatRichBlocks';
import type { WsSessionItem } from './aiWorkspaceTypes';
import type { UiSidebarFolderSection } from './openbotChannelClient';

interface CustomBotItem {
  id: string;
  name: string;
  role: string;
  primaryModelId?: string | null;
}

interface ChatSidebarCustomBotsProps {
  customBots: CustomBotItem[];
  activeAgentId: string;
  onSelectAgent: (agent: StudioAgentChannel) => void;
  onCreateBot?: (input: {
    name: string;
    role: string;
    primaryModelId: string;
    providerId: string;
  }) => Promise<void> | void;
}

export const ChatSidebarCustomBots: React.FC<ChatSidebarCustomBotsProps> = ({
  customBots,
  activeAgentId,
  onSelectAgent,
  onCreateBot,
}) => {
  const [newBotOpen, setNewBotOpen] = useState(false);
  const [botName, setBotName] = useState('');
  const [botRole, setBotRole] = useState('');
  const [botModel, setBotModel] = useState('gemini-3.5-flash-lite|gemini');
  const [creatingBot, setCreatingBot] = useState(false);

  return (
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
  );
};

interface ChatSidebarCustomFoldersProps {
  customFolders: UiSidebarFolderSection[];
  onCreateFolder?: (name: string) => Promise<void> | void;
}

export const ChatSidebarCustomFolders: React.FC<ChatSidebarCustomFoldersProps> = ({
  customFolders,
  onCreateFolder,
}) => {
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState('');

  return (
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
          className="px-2.5 py-1 rounded-[var(--radius-xs)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-secondary)] flex items-center justify-between gap-1.5"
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
  );
};

interface ChatSidebarRecentSessionsProps {
  sessions: WsSessionItem[];
  activeSessionId: string | null;
  onSelectSession: (sid: string) => void;
}

export const ChatSidebarRecentSessions: React.FC<ChatSidebarRecentSessionsProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
}) => {
  if (sessions.length === 0) return null;
  return (
    <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1">
      <div className="px-2 text-[11px] font-medium text-[var(--text-muted)]">
        Phiên :8001 gần đây ({sessions.length})
      </div>
      {sessions.slice(0, 8).map((sess) => {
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
  );
};
