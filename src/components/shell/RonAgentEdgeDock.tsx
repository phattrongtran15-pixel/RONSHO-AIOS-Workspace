import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  MessageSquarePlus,
  Plus,
  Send,
  Sliders,
  UserPlus,
  X,
} from 'lucide-react';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useSettings } from '../../state/SettingsContext';
import { useSteward } from '../../state/StewardContext';
import { useAiosAdapter } from '../../state/AiosAdapterContext';
import { createOperationId } from '../../utils/openbotProvisioning';

/**
 * RonAgentEdgeDock — OpenBot-inspired floating right-edge Bot/Agent launcher (`OPS-AGT-02`).
 * Collapsed state renders a minimal obsidian/glass capsule (`02_agent_dock.png`);
 * expanded state unmounts/mounts cleanly so idle DOM cost stays zero (`OPS-RUNTIME-06`).
 */
export const RonAgentEdgeDock: React.FC = () => {
  const { settings, openSettings } = useSettings();
  const { navigate, activeModule, deepFocusMode, presentationMode } = useControlCenter();
  const { connectionBadge } = useAiosAdapter();
  const {
    platformConfig,
    activeAgentId,
    setActiveAgentId,
    createConversation,
    duplicateOpenBotAgent,
    openWithPrompt,
    isSending,
  } = useSteward();

  const [open, setOpen] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const agents = useMemo(
    () => (platformConfig?.agents || []).filter((a) => a.enabled),
    [platformConfig?.agents]
  );

  const activeAgent = useMemo(
    () => agents.find((a) => a.id === activeAgentId) || agents[0] || null,
    [agents, activeAgentId]
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  if (!settings.agentEdgeDockEnabled || deepFocusMode || presentationMode) {
    return null;
  }

  const isLive = connectionBadge === 'LIVE_AIOS_DB';

  const handleOpenChildChat = () => {
    const label = activeAgent?.name ? `Chat Con · ${activeAgent.name}` : 'Chat Con mới';
    createConversation(label);
    setOpen(false);
    if (activeModule !== 'M17_AI_STEWARD') {
      navigate('M17_AI_STEWARD');
    }
  };

  const handleOpenNewAgent = () => {
    setOpen(false);
    openSettings('ai-agents');
  };

  const handleDuplicateAgent = async () => {
    if (!activeAgent) return;
    const res = await duplicateOpenBotAgent(
      activeAgent.id,
      createOperationId('dock-dup')
    );
    if (res.ok && res.agent) {
      setActiveAgentId(res.agent.id);
    }
  };

  const handleQuickDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickPrompt.trim();
    if (!trimmed) return;
    setQuickPrompt('');
    setOpen(false);
    await openWithPrompt(trimmed, 'sidebar');
  };

  return (
    <div
      ref={containerRef}
      data-testid="ron-agent-edge-dock"
      className="no-print fixed right-3 top-1/2 -translate-y-1/2 z-40 hidden md:flex items-center gap-2.5 pointer-events-none"
    >
      {open && (
        <section
          role="dialog"
          aria-label="Bảng chọn Agent & Tác vụ nhanh OpenBot"
          className="pointer-events-auto w-76 rounded-2xl border border-[var(--border-strong)] openbot-glass-panel shadow-2xl overflow-hidden openbot-sliding-tab"
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar,var(--bg-surface))]/80 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isLive ? 'var(--status-ok)' : 'var(--status-warn)',
                  }}
                />
                <span className="text-[12.5px] font-bold text-[var(--text-primary)] truncate">
                  {activeAgent?.name || 'Trợ lý Hệ thống'}
                </span>
              </div>
              <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
                OPS-AGT-02 · {agents.length} Agent hoạt động
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng Edge Dock"
              className="w-7 h-7 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* OPS-AGT-02 Split Actions: Child Chat vs New Agent vs Duplicate Agent */}
          <div className="p-3 border-b border-[var(--border-hairline)] grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={handleOpenChildChat}
              className="h-9 px-2 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-opacity hover:opacity-90"
            >
              <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Chat Con</span>
            </button>
            <button
              type="button"
              onClick={handleOpenNewAgent}
              className="h-9 px-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Tạo Bot</span>
            </button>
            <button
              type="button"
              disabled={!activeAgent}
              onClick={() => void handleDuplicateAgent()}
              className="h-9 px-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 text-[var(--text-primary)] text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Nhân bản</span>
            </button>
          </div>

          {/* Quick Agent Switcher */}
          <div className="p-2.5 max-h-52 overflow-y-auto space-y-1 border-b border-[var(--border-hairline)]">
            <div className="px-1 pb-1 font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Chuyển nhanh Agent ({agents.length})
            </div>
            {agents.length === 0 ? (
              <div className="px-2 py-3 text-[11.5px] text-[var(--text-muted)]">
                Chưa có Agent nào bật trong Cấu hình AI.
              </div>
            ) : (
              agents.map((agent) => {
                const selected = agent.id === activeAgent?.id;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => {
                      setActiveAgentId(agent.id);
                    }}
                    className={`w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[var(--bg-elevated)] border border-[var(--border-strong)]'
                        : 'hover:bg-[var(--bg-hover)] border border-transparent'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                        {agent.name}
                      </div>
                      <div className="text-[10.5px] text-[var(--text-muted)] truncate">
                        {agent.role} · {agent.runtimeType}
                      </div>
                    </div>
                    {selected && (
                      <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Quick Command Dispatch to M17 */}
          <form onSubmit={handleQuickDispatch} className="p-2.5 flex items-center gap-1.5">
            <input
              ref={inputRef}
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="Giao nhanh cho Agent..."
              aria-label="Lệnh nhanh tới Agent"
              className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            <button
              type="submit"
              disabled={!quickPrompt.trim() || isSending}
              aria-label="Gửi lệnh nhanh"
              className="w-8 h-8 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openSettings('appearance');
              }}
              aria-label="Tùy chỉnh Giỏ Áo & Dock"
              title="Giỏ Áo & Dock"
              className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      )}

      {/* Collapsed Right-Edge Obsidian Capsule (Matching 02_agent_dock.png) */}
      <div className="pointer-events-auto w-11 rounded-2xl border border-[var(--border-strong)] openbot-glass-panel shadow-xl p-1.5 flex flex-col items-center gap-1.5">
        <button
          type="button"
          data-testid="agent-edge-dock-toggle"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label="Mở Agent Edge Dock"
          title={`${activeAgent?.name || 'Agents'} · Chọn Agent hoặc tạo Chat Con`}
          className={`relative w-8 h-8 rounded-xl inline-flex items-center justify-center cursor-pointer openbot-sliding-tab ${
            open
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span
            className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-canvas)]"
            style={{
              backgroundColor: isLive ? 'var(--status-ok)' : 'var(--status-warn)',
            }}
          />
        </button>

        <div className="w-5 h-px bg-[var(--border-hairline)]" />

        <button
          type="button"
          data-testid="agent-edge-dock-add"
          onClick={() => {
            setOpen(true);
            window.setTimeout(() => inputRef.current?.focus(), 60);
          }}
          aria-label="Giao việc hoặc tạo Agent mới"
          title="Tạo Chat Con / Bot Mới (OPS-AGT-02)"
          className="w-8 h-8 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
