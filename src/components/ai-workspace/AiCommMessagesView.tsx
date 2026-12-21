import React from 'react';
import { AlertTriangle, ArrowRightLeft, Pin, RotateCcw, Send, Square, Terminal, X } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { StewardMarkdown } from '../steward/StewardMarkdown';
import type { WsChatMessage, WsModeSuggestion } from './aiWorkspaceTypes';

interface AiCommMessagesViewProps {
  workspaceId: string;
  branch: string;
  messages: WsChatMessage[];
  modeSuggestion: WsModeSuggestion | null;
  onAcceptModeSuggestion: (suggestedMode: string) => void;
  onDismissModeSuggestion: () => void;
  errorText: string | null;
  lastPrompt: string;
  killSwitchLocked: boolean;
  isRunning: boolean;
  draft: string;
  onDraftChange: (val: string) => void;
  onSend: (overridePrompt?: string) => void;
  onStop: () => void;
  bottomRef: React.RefObject<HTMLDivElement | null>;
  hideComposer?: boolean;
}

export const AiCommMessagesView: React.FC<AiCommMessagesViewProps> = ({
  workspaceId,
  branch,
  messages,
  modeSuggestion,
  onAcceptModeSuggestion,
  onDismissModeSuggestion,
  errorText,
  lastPrompt,
  killSwitchLocked,
  isRunning,
  draft,
  onDraftChange,
  onSend,
  onStop,
  bottomRef,
  hideComposer = false,
}) => {
  return (
    <>
      {modeSuggestion && (
        <div
          role="region"
          aria-label="Gợi ý chuyển Agent Mode"
          data-testid="ai-comm-mode-suggestion-banner"
          className="p-2.5 rounded-[var(--radius-card)] border border-[var(--accent-primary)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2 text-[12px]"
        >
          <div className="flex items-center gap-2 text-[var(--text-primary)]">
            <RSIcon name="orchestration/smart-route" size={16} state="active" />
            <span>
              <strong>Gợi ý đổi Mode ({Math.round(modeSuggestion.confidence * 100)}%):</strong> {modeSuggestion.reason_vi}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="ai-comm-accept-mode-switch-btn"
              disabled={isRunning}
              onClick={() => onAcceptModeSuggestion(modeSuggestion.suggested_mode)}
              className="h-7 px-2.5 bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-mono-tech text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <ArrowRightLeft className="w-3 h-3" />
              <span>Đổi sang {modeSuggestion.suggested_label_vi} & Chạy lại</span>
            </button>
            <button
              type="button"
              data-testid="ai-comm-dismiss-mode-switch-btn"
              onClick={onDismissModeSuggestion}
              className="h-7 px-2 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)] font-mono-tech text-[10px] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" /> Giữ {modeSuggestion.current_label_vi}
            </button>
          </div>
        </div>
      )}

      {errorText && (
        <div
          role="alert"
          data-testid="ai-comm-error-banner"
          className="p-3 border border-[var(--status-danger)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 text-[12px] text-[var(--status-danger)]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" /> {errorText}
          </span>
          {lastPrompt && !killSwitchLocked && (
            <button
              type="button"
              data-testid="ai-comm-retry-btn"
              onClick={() => onSend(lastPrompt)}
              className="h-7 px-2.5 border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] font-mono-tech text-[10.5px] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Giao lại
            </button>
          )}
        </div>
      )}

      <div
        data-testid="ai-comm-messages"
        className="flex-1 bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 space-y-3 overflow-y-auto max-h-[56dvh]"
      >
        {messages.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="font-mono-tech text-[11px] uppercase text-[var(--accent-kicker)]">
              RON AIOS · ĐA HÃNG SSE STREAMING ({workspaceId} @ {branch})
            </div>
            <p className="text-[13px] text-[var(--text-secondary)] max-w-xl mx-auto">
              Space Chat M17 đã đấu dây thật 4 NCC / 8 Key, Radar 6h phân hạng S/A/B/C đa nguồn, Auto-Routing theo Demand (6-Slot Vendor-Neutral), Ghim Phiên KV Cache & Vũ trang Tools · Skills · MCP :8001.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <article
              key={m.message_id}
              className={`p-3 border ${
                m.role === 'user'
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] ml-auto max-w-[88%]'
                  : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold uppercase text-[var(--accent-kicker)]">
                    {m.role === 'user' ? 'ANH RON' : `${m.provider || 'RON AIOS'}${m.model_id ? ` · ${m.model_id}` : ''}`}
                  </span>
                  {m.tier && (
                    <span className="px-1.5 py-0.2 border border-[var(--border-strong)] text-[var(--accent-primary)] font-bold">
                      Tier {m.tier}
                    </span>
                  )}
                  {m.active_mode && (
                    <span className="px-1.5 py-0.2 border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                      Mode: {m.mode_label_vi || m.active_mode}{m.slot_rank ? ` · Slot #${m.slot_rank}` : ''}
                    </span>
                  )}
                  {m.pin_state && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 border border-[var(--border-hairline)] text-[var(--status-ok)]">
                      <Pin className="w-2.5 h-2.5" />
                      {m.pin_state === 'PINNED_REUSED' ? 'Ghim KV' : m.continuity_hydrated ? 'Continuity Buffer' : 'Ghim Lượt 1'}
                    </span>
                  )}
                </div>
                {m.latency_ms ? <span>{m.latency_ms}ms</span> : null}
              </div>

              {m.tool_cards && m.tool_cards.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {m.tool_cards.map((tc, idx) => (
                    <span
                      key={`${tc.title}-${idx}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono-tech text-[10px] text-[var(--text-secondary)]"
                    >
                      <Terminal className="w-3 h-3 text-[var(--accent-primary)]" /> {tc.title} ({tc.duration_ms ?? 0}ms)
                    </span>
                  ))}
                </div>
              )}

              <div className="text-[13.5px] text-[var(--text-primary)] leading-relaxed">
                {m.content ? (
                  <StewardMarkdown content={m.content} />
                ) : (
                  <span className="text-[var(--text-muted)] font-mono-tech text-[11.5px]">Đang suy luận & điều phối vũ trang...</span>
                )}
              </div>
            </article>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {!hideComposer && (
        <div className="p-2.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
          <textarea
            rows={2}
            data-testid="ai-comm-input"
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
            placeholder="Nhập yêu cầu (Auto Mode tự chọn Mode & Model 6-Slot, hoặc gõ /plan /build /debug /test)..."
            className="flex-1 resize-none bg-[var(--bg-canvas)] border border-[var(--border-hairline)] focus:border-[var(--accent-primary)] focus:outline-none p-2.5 text-[13.5px] text-[var(--text-primary)]"
          />
          <div className="flex items-center gap-1.5 shrink-0">
            {isRunning ? (
              <button
                type="button"
                data-testid="ai-comm-cancel-btn"
                onClick={onStop}
                className="h-10 px-3.5 border border-[var(--status-danger)] text-[var(--status-danger)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" /> Hủy lệnh
              </button>
            ) : (
              <button
                type="button"
                data-testid="ai-comm-send-btn"
                disabled={!draft.trim() || killSwitchLocked}
                onClick={() => onSend()}
                className="h-10 px-4 bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-mono-tech text-[11.5px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" /> Gửi
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};
