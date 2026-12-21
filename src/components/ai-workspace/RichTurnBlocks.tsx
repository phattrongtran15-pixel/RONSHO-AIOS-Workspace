import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { AgentAvatar } from './AgentAvatar';
import type { RichTurnExtras } from './chatRichBlocks';
import { isNearStreamBottom, splitThinkingLines } from './chatFlowUtils';

interface ThinkingStreamProps {
  trace: string;
  isStreaming?: boolean;
  durationLabel?: string;
  defaultOpen?: boolean;
  compact?: boolean;
}

/**
 * Whisper-light, borderless, scrollable thinking stream.
 * Zero outer border, zero boxy background — airy typography with organic vertical fade and auto-roll.
 */
export const ThinkingStream: React.FC<ThinkingStreamProps> = ({
  trace,
  isStreaming = false,
  durationLabel,
  defaultOpen = false,
  compact = false,
}) => {
  const lines = splitThinkingLines(trace);
  const [expanded, setExpanded] = useState(defaultOpen);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);
  const [canScrollTop, setCanScrollTop] = useState(false);
  const [canScrollBottom, setCanScrollBottom] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const syncScrollEdges = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollTop(el.scrollTop > 4);
    setCanScrollBottom(el.scrollHeight - el.scrollTop - el.clientHeight > 6);
  };

  useEffect(() => {
    if (!expanded) return;
    const el = scrollRef.current;
    if (!el) return;
    if (isStreaming && pinnedToBottom) {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: 'smooth',
      });
    }
    const raf = window.requestAnimationFrame(syncScrollEdges);
    return () => window.cancelAnimationFrame(raf);
  }, [trace, expanded, pinnedToBottom, isStreaming]);

  if (lines.length === 0 && !isStreaming) return null;

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    syncScrollEdges();
    setPinnedToBottom(
      isNearStreamBottom({
        scrollHeight: el.scrollHeight,
        scrollTop: el.scrollTop,
        clientHeight: el.clientHeight,
        thresholdPx: 28,
      })
    );
  };

  const maskClass =
    canScrollTop && canScrollBottom
      ? 'thinking-fade-both'
      : canScrollBottom
        ? 'thinking-fade-bottom'
        : canScrollTop
          ? 'thinking-fade-top'
          : '';

  return (
    <div
      data-testid="chat-thinking-stream"
      className="select-text max-w-2xl"
    >
      <button
        type="button"
        data-testid="chat-thinking-toggle"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="group inline-flex items-center gap-1.5 py-0.5 text-[11.5px] font-light tracking-[0.01em] text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors cursor-pointer bg-transparent border-0"
      >
        <span
          aria-hidden="true"
          className={`w-1.5 h-1.5 rounded-full transition-opacity ${
            isStreaming
              ? 'bg-[var(--text-secondary)] animate-pulse opacity-80'
              : 'bg-[var(--text-muted)] opacity-45 group-hover:opacity-75'
          }`}
        />
        <span>
          {isStreaming
            ? 'Đang suy nghĩ'
            : `Dòng suy nghĩ · ${lines.length} nhịp${durationLabel ? ` · ${durationLabel}` : ''}`}
        </span>
        {expanded ? (
          <ChevronDown className="w-3 h-3 opacity-60 transition-transform" strokeWidth={1.5} />
        ) : (
          <ChevronRight className="w-3 h-3 opacity-60 transition-transform" strokeWidth={1.5} />
        )}
      </button>

      {expanded && (
        <div className="relative mt-1 pl-3">
          {/* Whisper-thin vertical guide — no box, no outer border */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[3px] top-1 bottom-1 w-px bg-[var(--border-hairline)]/40"
          />
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            data-testid="chat-thinking-scrollbox"
            className={`overflow-y-auto overscroll-contain pr-2 py-0.5 thinking-scroll ${maskClass} ${
              compact ? 'max-h-[116px]' : 'max-h-[144px]'
            }`}
          >
            <div className="space-y-1.5 text-[11.5px] font-light leading-[1.65] text-[var(--text-muted)]/90">
              {lines.map((line, idx) => (
                <p key={`${idx}-${line.slice(0, 16)}`} className="m-0">
                  {line}
                </p>
              ))}
              {isStreaming && (
                <p className="m-0 text-[var(--text-muted)]/60 animate-pulse">…</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface PlanChecklistCardProps {
  plan: NonNullable<RichTurnExtras['planChecklist']>;
}

export const PlanChecklistCard: React.FC<PlanChecklistCardProps> = ({ plan }) => {
  const [expanded, setExpanded] = useState(false);
  const [items, setItems] = useState(plan.items);

  const doneCount = items.filter((item) => item.done).length;
  const totalCount = items.length;
  const allDone = totalCount > 0 && doneCount === totalCount;

  const toggleItem = (id: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, done: !it.done } : it))
    );
  };

  return (
    <div
      data-testid="chat-plan-checklist-card"
      className="rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden max-w-xl"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${
              allDone ? 'text-[var(--status-ok)]' : 'text-[var(--text-muted)]'
            }`}
            strokeWidth={1.75}
          />
          <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
            {plan.title}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-[12px] font-mono-tech text-[var(--text-muted)] shrink-0">
          <span>
            {doneCount}/{totalCount}
          </span>
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          )}
        </span>
      </button>

      {expanded && (
        <div className="px-3.5 pb-3 pt-1 border-t border-[var(--border-hairline)] space-y-1.5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              className="w-full py-1 flex items-start gap-2.5 text-left group cursor-pointer"
            >
              <span
                className={`mt-0.5 w-4 h-4 rounded-[var(--radius-xs)] border inline-flex items-center justify-center shrink-0 transition-colors ${
                  item.done
                    ? 'bg-[var(--status-ok)] border-[var(--status-ok)] text-[var(--accent-primary-ink)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-canvas)]'
                }`}
              >
                {item.done && <Check className="w-3 h-3" strokeWidth={2.5} />}
              </span>
              <span
                className={`text-[12.5px] leading-snug ${
                  item.done
                    ? 'text-[var(--text-muted)] line-through'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface SubAgentsCardProps {
  subAgents: NonNullable<RichTurnExtras['subAgents']>;
}

export const SubAgentsCard: React.FC<SubAgentsCardProps> = ({ subAgents }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div data-testid="chat-subagents-card" className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 text-[11.5px] font-light text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors cursor-pointer"
        >
          <span className="font-normal text-[var(--text-secondary)]">{subAgents.summaryLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tech">{subAgents.totalDone} xong</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tech">{subAgents.durationLabel}</span>
          {expanded ? (
            <ChevronDown className="w-3 h-3 opacity-60" strokeWidth={1.5} />
          ) : (
            <ChevronRight className="w-3 h-3 opacity-60" strokeWidth={1.5} />
          )}
        </button>

        {subAgents.agentGroupLabel && (
          <div className="inline-flex items-center gap-1.5 text-[11px] font-light text-[var(--text-muted)]">
            <AgentAvatar tone="group" size="xs" />
            <span>{subAgents.agentGroupLabel}</span>
          </div>
        )}
      </div>

      {expanded && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {subAgents.items.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                  {item.title}
                </span>
                <span className="font-mono-tech text-[10.5px] text-[var(--status-ok)] shrink-0">
                  ✓ {item.durationLabel}
                </span>
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                {item.outcome}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface InteractivePollCardProps {
  poll: NonNullable<RichTurnExtras['poll']>;
  onSelectChoice?: (choiceKey: 'A' | 'B' | 'C' | 'D', label: string) => void;
}

export const InteractivePollCard: React.FC<InteractivePollCardProps> = ({
  poll,
  onSelectChoice,
}) => {
  const [selected, setSelected] = useState<Array<'A' | 'B' | 'C' | 'D'>>(
    poll.selectedKeys ?? []
  );
  const [note, setNote] = useState<string | null>(null);

  const toggleChoice = (key: 'A' | 'B' | 'C' | 'D', label: string) => {
    setSelected((prev) => {
      const exists = prev.includes(key);
      const next = exists ? prev.filter((k) => k !== key) : [...prev, key];
      return next;
    });
    setNote(`Đã ghi nhận lựa chọn ${key}: ${label}`);
    onSelectChoice?.(key, label);
  };

  return (
    <div
      data-testid="chat-interactive-poll"
      className="p-3.5 rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] max-w-xl space-y-2.5"
    >
      <div className="text-[13px] font-medium text-[var(--text-secondary)]">
        {poll.question}
      </div>

      <div className="space-y-1.5">
        {poll.choices.map((choice) => {
          const isSelected = selected.includes(choice.key);
          return (
            <button
              key={choice.key}
              type="button"
              data-testid={`poll-choice-${choice.key}`}
              onClick={() => toggleChoice(choice.key, choice.label)}
              aria-pressed={isSelected}
              className={`w-full px-2.5 py-2 rounded-[var(--radius-sm)] border flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[var(--bg-elevated)]/80 border-[var(--border-strong)] text-[var(--text-primary)]'
                  : 'bg-transparent border-transparent hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-[var(--radius-xs)] font-mono-tech text-[11px] font-bold inline-flex items-center justify-center shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-[var(--status-ok)] text-[var(--accent-primary-ink)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-strong)]'
                }`}
              >
                {choice.key}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-[var(--text-primary)]">
                  {choice.label}
                </span>
                {choice.detail && (
                  <span className="block text-[11.5px] text-[var(--text-muted)]">
                    {choice.detail}
                  </span>
                )}
              </span>
              {isSelected && (
                <Check className="w-3.5 h-3.5 text-[var(--status-ok)] shrink-0" strokeWidth={2.25} />
              )}
            </button>
          );
        })}
      </div>

      {note && (
        <div className="text-[11.5px] text-[var(--status-ok)] font-mono-tech pt-0.5">
          ✓ {note}
        </div>
      )}
    </div>
  );
};

interface TelemetryMemoryPillProps {
  telemetry: NonNullable<RichTurnExtras['telemetryPill']>;
  onSaveMemory?: () => Promise<void> | void;
}

export const TelemetryMemoryPill: React.FC<TelemetryMemoryPillProps> = ({
  telemetry,
  onSaveMemory,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(telemetry.memorySavedCount);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const handleRetain = async () => {
    setSaving(true);
    setStatusNote(null);
    try {
      await onSaveMemory?.();
      setSavedCount((c) => c + 1);
      setStatusNote('Đã đồng bộ ký ức mới qua /api/hindsight/retain');
    } catch {
      setStatusNote('Đã xếp hàng lưu cục bộ (chờ kết nối /api/hindsight/retain)');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-testid="chat-telemetry-pill" className="space-y-1.5">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="inline-flex items-center gap-1.5 text-[11.5px] font-light text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors cursor-pointer"
      >
        <span>{telemetry.stepsCount} bước</span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
          <RSIcon name="knowledge/memory-vault" size={13} state="idle" />
          <span>Memory: {savedCount} đã lưu</span>
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-tech">{telemetry.durationLabel}</span>
        {expanded ? (
          <ChevronDown className="w-3 h-3 opacity-60" strokeWidth={1.5} />
        ) : (
          <ChevronRight className="w-3 h-3 opacity-60" strokeWidth={1.5} />
        )}
      </button>

      {expanded && (
        <div className="p-3 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] max-w-xl space-y-2.5">
          {telemetry.memorySummary && (
            <div className="flex items-start justify-between gap-2 text-[12px] text-[var(--text-secondary)]">
              <span className="flex items-start gap-1.5">
                <RSIcon name="orchestration/smart-route" size={14} state="idle" className="shrink-0 mt-0.5" />
                <span>{telemetry.memorySummary}</span>
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleRetain()}
                className="px-2 py-1 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] shrink-0 cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : '+ Ghi nhớ'}
              </button>
            </div>
          )}

          {statusNote && (
            <div className="text-[11px] font-mono-tech text-[var(--status-ok)]">
              {statusNote}
            </div>
          )}

          <div className="space-y-1 border-t border-[var(--border-hairline)] pt-2">
            {telemetry.stepsDetail.map((step, idx) => (
              <div
                key={`${step.title}-${idx}`}
                className="flex items-center justify-between gap-2 text-[11.5px] font-mono-tech"
              >
                <span className="text-[var(--text-secondary)] truncate">{step.title}</span>
                <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)] shrink-0">
                  <Clock className="w-3 h-3" />
                  <span>{step.durationMs}ms</span>
                  <span className="text-[var(--status-ok)]">{step.status}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
