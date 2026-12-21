import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CornerDownRight,
  Eraser,
  Forward,
  Square,
  X,
} from 'lucide-react';
import { StewardMarkdown } from '../steward/StewardMarkdown';
import { ThinkingStream } from './RichTurnBlocks';
import { isNearStreamBottom } from './chatFlowUtils';
import { useResizablePane } from '../shell/useResizablePane';
import { PaneResizeHandle } from '../shell/PaneResizeHandle';

export interface BtwSideMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thinking?: string;
  streaming?: boolean;
  timeLabel?: string;
}

interface BtwSideChatPanelProps {
  open: boolean;
  agentName: string;
  mainTopicHint?: string;
  messages: BtwSideMessage[];
  isStreaming: boolean;
  onClose: () => void;
  onClear: () => void;
  onSend: (question: string) => void;
  onStop: () => void;
  onInsertToMain: (snippet: string) => void;
}

export const BtwSideChatPanel: React.FC<BtwSideChatPanelProps> = ({
  open,
  agentName,
  mainTopicHint,
  messages,
  isStreaming,
  onClose,
  onClear,
  onSend,
  onStop,
  onInsertToMain,
}) => {
  const [input, setInput] = useState('');
  const [autoFollow, setAutoFollow] = useState(true);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const pane = useResizablePane({
    storageKey: 'ronsho_sidebar_width_btw',
    defaultWidth: 360,
    minWidth: 280,
    maxWidth: 560,
    edge: 'left',
  });

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [input]);

  // Auto-roll inside the /btw sub-chat when streaming unless user scrolled up
  useEffect(() => {
    if (!open || !autoFollow) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: isStreaming ? 'smooth' : 'auto',
    });
  }, [open, autoFollow, messages, isStreaming]);

  if (!open) return null;

  const submit = () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    setInput('');
    setAutoFollow(true);
    onSend(text);
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setAutoFollow(
      isNearStreamBottom({
        scrollHeight: el.scrollHeight,
        scrollTop: el.scrollTop,
        clientHeight: el.clientHeight,
        thresholdPx: 56,
      })
    );
  };

  return (
    <>
      {/* Mobile / Tablet backdrop cleanly above MobileBottomNav */}
      <div
        className="lg:hidden fixed inset-0 z-[55] bg-[var(--bg-canvas)]/70 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        data-testid="btw-side-chat-panel"
        data-dragging={pane.isDragging ? 'true' : 'false'}
        aria-label="Khung hỏi nhanh /btw"
        style={{ '--btw-pane-w': `${pane.width}px` } as React.CSSProperties}
        className="resizable-pane-shell fixed inset-x-2 bottom-2 top-14 sm:inset-x-auto sm:right-3 sm:top-14 sm:bottom-3 sm:w-[390px] z-[60] lg:relative lg:inset-auto lg:z-auto lg:w-[var(--btw-pane-w)] lg:h-full shrink-0 rounded-[var(--radius-card)] lg:rounded-none bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] lg:border-0 lg:border-l lg:border-[var(--border-hairline)] flex flex-col shadow-2xl lg:shadow-none"
      >
        <PaneResizeHandle
          edge="left"
          isDragging={pane.isDragging}
          testId="btw-resize-handle"
          label="Kéo để co giãn khung hỏi nhanh /btw (nhấn đúp để đặt lại)"
          handleProps={pane.handleProps}
        />
        {/* Header */}
        <div className="h-11 px-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <CornerDownRight
              className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0"
              strokeWidth={1.75}
            />
            <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
              Hỏi nhanh
            </span>
            <span className="font-mono-tech text-[10.5px] px-1.5 py-0.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] text-[var(--text-muted)] shrink-0">
              /btw
            </span>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                title="Xóa phiên hỏi nhanh"
                aria-label="Xóa phiên hỏi nhanh"
                className="w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
            <button
              type="button"
              data-testid="btw-close-btn"
              onClick={onClose}
              title="Đóng khung /btw (Esc)"
              aria-label="Đóng khung hỏi nhanh /btw"
              className="w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Context Whisper Bar */}
        <div className="px-3.5 py-2 border-b border-[var(--border-hairline)]/60 text-[11px] font-light text-[var(--text-muted)] flex items-center justify-between gap-2 shrink-0">
          <span className="truncate">
            Bối cảnh: <strong className="font-medium text-[var(--text-secondary)]">{agentName}</strong>
            {mainTopicHint ? ` · ${mainTopicHint.slice(0, 36)}${mainTopicHint.length > 36 ? '…' : ''}` : ''}
          </span>
          <span className="shrink-0 opacity-75">Không lưu luồng chính</span>
        </div>

        {/* Scrollable Sub-Chat Stream */}
        <div className="flex-1 min-h-0 relative flex flex-col">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            data-testid="btw-messages-scroll"
            className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3.5 thinking-scroll"
          >
            {messages.length === 0 ? (
              <div className="py-8 px-2 text-center space-y-2">
                <p className="text-[12.5px] font-medium text-[var(--text-secondary)]">
                  Hỏi nhanh bên lề mà không làm gián đoạn cuộc trò chuyện chính
                </p>
                <p className="text-[11.5px] font-light text-[var(--text-muted)] leading-relaxed">
                  Gõ <span className="font-mono-tech text-[var(--text-secondary)]">/btw câu hỏi</span> ở ô chat chính hoặc nhập trực tiếp bên dưới.
                </p>
              </div>
            ) : (
              messages.map((msg) =>
                msg.role === 'user' ? (
                  <div key={msg.id} className="flex justify-end">
                    <div
                      data-testid="btw-user-bubble"
                      className="max-w-[88%] px-3 py-2 rounded-[var(--radius-card)] bg-[var(--bg-elevated)] text-[var(--text-primary)] text-[12.5px] leading-relaxed"
                    >
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} data-testid="btw-assistant-turn" className="space-y-2">
                    {msg.thinking && (
                      <ThinkingStream
                        trace={msg.thinking}
                        isStreaming={Boolean(msg.streaming && !msg.content)}
                        defaultOpen={Boolean(msg.streaming)}
                        compact
                      />
                    )}
                    {msg.content && (
                      <div className="space-y-1.5">
                        <div className="text-[12.5px] leading-relaxed text-[var(--text-primary)]">
                          <StewardMarkdown content={msg.content} compact />
                        </div>
                        {!msg.streaming && (
                          <div className="flex items-center justify-end">
                            <button
                              type="button"
                              onClick={() => onInsertToMain(msg.content)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-[var(--radius-xs)] text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                            >
                              <Forward className="w-3 h-3" strokeWidth={1.75} />
                              <span>Chèn vào chat chính</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              )
            )}
          </div>

          {!autoFollow && messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setAutoFollow(true);
                scrollRef.current?.scrollTo({
                  top: scrollRef.current.scrollHeight,
                  behavior: 'smooth',
                });
              }}
              aria-label="Cuộn xuống cuối khung hỏi nhanh"
              className="absolute bottom-2.5 right-3 h-7 px-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[11px] text-[var(--text-primary)] shadow-md inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowDown className="w-3 h-3" />
              <span>Mới nhất</span>
            </button>
          )}
        </div>

        {/* Calm Sub-Chat Input */}
        <div className="p-2.5 border-t border-[var(--border-hairline)]/70 bg-[var(--bg-sidebar)] shrink-0">
          <div className="flex items-end gap-1.5 px-2.5 py-1.5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] focus-within:border-[var(--border-strong)] transition-colors">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              data-testid="btw-side-input"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder="Hỏi nhanh bên lề..."
              aria-label="Nhập câu hỏi nhanh /btw"
              className="flex-1 min-w-0 max-h-[96px] py-1 bg-transparent text-[14px] sm:text-[12.5px] leading-[1.45] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus-visible:outline-none resize-none overflow-y-auto"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Dừng trả lời /btw"
                className="w-7 h-7 rounded-full bg-[var(--status-danger)] text-[var(--accent-primary-ink)] inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="btw-send-btn"
                onClick={submit}
                disabled={!input.trim()}
                aria-label="Gửi câu hỏi nhanh"
                className="w-7 h-7 rounded-full bg-[var(--text-primary)] text-[var(--bg-canvas)] disabled:opacity-30 inline-flex items-center justify-center shrink-0 transition-opacity cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" strokeWidth={2.25} />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
