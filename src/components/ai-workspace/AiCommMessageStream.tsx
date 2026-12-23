import React from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { RichChatMessage } from './chatRichBlocks';
import {
  InteractivePollCard,
  PlanChecklistCard,
  SubAgentsCard,
  TelemetryMemoryPill,
  ThinkingStream,
} from './RichTurnBlocks';
import { StewardMarkdown } from '../steward/StewardMarkdown';

interface AiCommMessageStreamProps {
  messages: RichChatMessage[];
  streamingMsgId: string | null;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  bottomRef: React.RefObject<HTMLDivElement | null>;
  onScroll: () => void;
  onRetainMemory: (snippet: string) => void;
  showScrollTop: boolean;
  showScrollBottom: boolean;
  hasUnseenRollingDelta: boolean;
  isRunning: boolean;
  onScrollToTop: () => void;
  onScrollToBottom: (force: boolean) => void;
}

export const AiCommMessageStream: React.FC<AiCommMessageStreamProps> = ({
  messages,
  streamingMsgId,
  scrollContainerRef,
  bottomRef,
  onScroll,
  onRetainMemory,
  showScrollTop,
  showScrollBottom,
  hasUnseenRollingDelta,
  isRunning,
  onScrollToTop,
  onScrollToBottom,
}) => (
  <div className="flex-1 min-h-0 relative flex flex-col">
    <div
      ref={scrollContainerRef}
      onScroll={onScroll}
      data-testid="chat-stream-scroll"
      className="flex-1 overflow-y-auto px-3 sm:px-6 pt-4 pb-8"
    >
      <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.message_id} className="space-y-2">
                {msg.rich?.timestampLabel && (
                  <div className="text-center text-[11.5px] text-[var(--text-muted)]">
                    {msg.rich.timestampLabel}
                  </div>
                )}
                <div className="flex justify-end">
                  <div
                    data-testid="chat-user-bubble"
                    className="max-w-[85%] sm:max-w-[78%] px-4 py-2.5 rounded-2xl rounded-tr-sm bg-[var(--accent-bubble)] text-[var(--accent-bubble-ink)] text-[13.5px] font-medium leading-relaxed break-words"
                  >
                    {msg.content}
                  </div>
                </div>
              </div>
            );
          }

          const derivedTelemetry = msg.rich?.telemetryPill ?? {
            stepsCount: Math.max(1, (msg.tool_cards?.length ?? 0) + 1),
            memorySavedCount: msg.continuity_hydrated ? 1 : 0,
            durationLabel: msg.latency_ms ? `${(msg.latency_ms / 1000).toFixed(1)}s` : '1.2s',
            memorySummary: msg.provider
              ? `${msg.provider}${msg.model_id ? ` · ${msg.model_id}` : ''}`
              : 'Phản hồi đã hoàn tất và sẵn sàng lưu vào Thủ vệ Bin.',
            stepsDetail:
              msg.tool_cards && msg.tool_cards.length > 0
                ? msg.tool_cards.map((tc) => ({
                    title: tc.title,
                    status: tc.status || 'done',
                    durationMs: tc.duration_ms ?? 180,
                  }))
                : [
                    {
                      title: msg.model_id || 'Workspace Model Route',
                      status: msg.status || 'done',
                      durationMs: msg.latency_ms || 640,
                    },
                  ],
          };

          return (
            <div key={msg.message_id} data-testid="chat-assistant-turn" className="space-y-3">
              {msg.reasoning_trace && (
                <ThinkingStream
                  trace={msg.reasoning_trace}
                  isStreaming={streamingMsgId === msg.message_id || msg.status === 'STREAMING'}
                  durationLabel={msg.rich?.telemetryPill?.durationLabel}
                  defaultOpen={false}
                />
              )}
              {msg.rich?.planChecklist && <PlanChecklistCard plan={msg.rich.planChecklist} />}
              {msg.rich?.subAgents && <SubAgentsCard subAgents={msg.rich.subAgents} />}
              {msg.rich?.poll && <InteractivePollCard poll={msg.rich.poll} />}
              {msg.status !== 'STREAMING' && (
                <TelemetryMemoryPill
                  telemetry={derivedTelemetry}
                  onSaveMemory={() => onRetainMemory(msg.content.slice(0, 320))}
                />
              )}
              {msg.content && (
                <div className="p-4 sm:p-5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                  <StewardMarkdown content={msg.content} />
                </div>
              )}
              {msg.parallel_branches && msg.parallel_branches.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {msg.parallel_branches.map((br, idx) => (
                    <div
                      key={`${br.branch_id ?? idx}`}
                      className="p-3 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-1.5"
                    >
                      <div className="text-[11.5px] font-mono-tech font-semibold text-[var(--accent-kicker)]">
                        {br.provider || br.model_id || `Nhánh #${idx + 1}`}
                      </div>
                      <StewardMarkdown content={br.output || ''} compact />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>

    {(showScrollBottom || showScrollTop) && (
      <div className="absolute bottom-3 right-4 flex items-center gap-1.5 z-20">
        {showScrollTop && (
          <button
            type="button"
            onClick={onScrollToTop}
            title="Cuộn lên đầu hội thoại"
            aria-label="Cuộn lên đầu hội thoại"
            className="w-8 h-8 rounded-full bg-[var(--bg-elevated)]/95 border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] shadow-md inline-flex items-center justify-center cursor-pointer backdrop-blur-xs"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        )}
        {showScrollBottom && (
          <button
            type="button"
            data-testid="rolling-resume-btn"
            onClick={() => onScrollToBottom(true)}
            aria-label="Cuộn xuống tin nhắn mới nhất"
            className="h-8 px-3 rounded-full bg-[var(--bg-elevated)]/95 border border-[var(--border-strong)] text-[var(--text-primary)] shadow-lg inline-flex items-center gap-1.5 text-[11.5px] font-medium hover:bg-[var(--bg-hover)] cursor-pointer backdrop-blur-xs"
          >
            {(hasUnseenRollingDelta || isRunning) && (
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-ok)] animate-pulse" />
            )}
            <ArrowDown className="w-3.5 h-3.5" />
            <span>{hasUnseenRollingDelta || isRunning ? 'Theo dòng mới' : 'Cuối dòng'}</span>
          </button>
        )}
      </div>
    )}
  </div>
);
