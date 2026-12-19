import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Copy,
  FileCode2,
  FileDiff,
  FolderSearch,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Terminal,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type {
  ExecutionTracePayload,
  RunStepItem,
  RunTimelineData,
  TraceGroupRecord,
  TraceItemRecord,
} from "../contracts/harness";

interface RunTimelinePanelProps {
  timeline?: RunTimelineData | null;
  executionTrace?: ExecutionTracePayload | null;
  reasoningTrace?: string | null;
  modelLabel?: string | null;
  isRunning: boolean;
  conversationStepsMode?: "default" | "verbose";
  onReviewChanges?: () => void;
}

function formatElapsed(ms: number): string {
  if (ms < 1000) return `${Math.max(1, Math.round(ms))}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${Math.round(sec)}s`;
  const mins = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

function deriveTraceGroups(
  timeline?: RunTimelineData | null,
  executionTrace?: ExecutionTracePayload | null
): TraceGroupRecord[] {
  if (executionTrace?.trace_groups && executionTrace.trace_groups.length > 0) {
    return executionTrace.trace_groups;
  }
  if (!timeline) return [];

  const groups: TraceGroupRecord[] = [];
  timeline.stages.forEach((st, idx) => {
    groups.push({
      id: `live-phase-${idx}`,
      type: "phase",
      title: st.label || st.stage,
      summary: `${st.detail || st.stage} · ${st.status} (${st.duration_ms}ms)`,
      items: [],
    });
  });

  const cmdItems: TraceItemRecord[] = [];
  const exploreItems: TraceItemRecord[] = [];
  const editItems: TraceItemRecord[] = [];

  timeline.toolCards.forEach((card, idx) => {
    const low = `${card.title} ${card.command}`.toLowerCase();
    const exitCode =
      card.exit_code !== undefined
        ? card.exit_code
        : card.status === "done" || card.status === "ok"
        ? 0
        : card.status === "blocked"
        ? 2
        : 1;
    const rec: TraceItemRecord = {
      id: `live-item-${idx}`,
      label: card.title,
      exit_code: exitCode,
      cwd: card.cwd || "",
      command: card.command,
      output: card.output,
      duration_ms: card.duration_ms,
    };
    if (/edit_file|write_file|rollback_edit|\bedit\b|\bwrite\b/.test(low)) {
      editItems.push(rec);
    } else if (
      card.group_type === "files" ||
      /read_file|search_files|grep_search|list_dir|scan_workspace/.test(low)
    ) {
      exploreItems.push(rec);
    } else {
      cmdItems.push(rec);
    }
  });

  if (cmdItems.length > 0) {
    groups.push({
      id: "live-commands",
      type: "commands",
      title: `Ran ${cmdItems.length} ${cmdItems.length === 1 ? "command" : "commands"}`,
      items: cmdItems,
    });
  }
  if (exploreItems.length > 0) {
    groups.push({
      id: "live-explored",
      type: "files",
      title: `Explored ${exploreItems.length} ${exploreItems.length === 1 ? "file" : "files"}`,
      items: exploreItems,
    });
  }
  if (editItems.length > 0) {
    groups.push({
      id: "live-edited",
      type: "files",
      title: `Edited ${editItems.length} ${editItems.length === 1 ? "file" : "files"}`,
      items: editItems,
    });
  }
  return groups;
}

const ProgressRing: React.FC<{ done: number; total: number; spinning?: boolean }> = ({
  done,
  total,
  spinning,
}) => {
  if (spinning) {
    return <Loader2 className="w-3.5 h-3.5 text-[#FF790F] animate-spin shrink-0" />;
  }
  const pct = total > 0 ? Math.min(1, Math.max(0, done / total)) : 0;
  const r = 5.5;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct);
  const complete = total > 0 && done >= total;
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      className="shrink-0 -rotate-90"
      aria-hidden="true"
    >
      <circle
        cx="7"
        cy="7"
        r={r}
        fill="none"
        stroke="#2E322C"
        strokeWidth="1.6"
      />
      <circle
        cx="7"
        cy="7"
        r={r}
        fill="none"
        stroke={complete ? "#87C9AB" : "#FF790F"}
        strokeWidth="1.6"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </svg>
  );
};

export const RunTimelinePanel: React.FC<RunTimelinePanelProps> = ({
  timeline,
  executionTrace,
  reasoningTrace,
  modelLabel,
  isRunning,
  conversationStepsMode = "default",
  onReviewChanges,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  // Cụm 1: Both toggles default to COLLAPSED for a clean chat stream
  const [traceOpen, setTraceOpen] = useState(conversationStepsMode === "verbose");
  const [stepsOpen, setStepsOpen] = useState(false);

  // Cụm 2: Nested accordion state (Level 1 groups/phases -> Level 2 items -> Level 3 command box)
  const [openGroupIds, setOpenGroupIds] = useState<Record<string, boolean>>({});
  const [openItemIds, setOpenItemIds] = useState<Record<string, boolean>>({});
  const [filesOpen, setFilesOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (conversationStepsMode === "verbose") {
      setTraceOpen(true);
    } else if (!isRunning) {
      setTraceOpen(false);
    }
  }, [conversationStepsMode, isRunning]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  const effectiveTrace = executionTrace ?? timeline?.executionTrace ?? null;

  const steps: RunStepItem[] = useMemo(() => {
    if (isRunning && timeline?.steps && timeline.steps.length > 0) {
      return timeline.steps;
    }
    if (effectiveTrace?.steps && effectiveTrace.steps.length > 0) {
      return effectiveTrace.steps;
    }
    return timeline?.steps ?? [];
  }, [effectiveTrace, isRunning, timeline?.steps]);

  const traceGroups = useMemo(
    () => deriveTraceGroups(timeline, isRunning ? null : effectiveTrace),
    [effectiveTrace, isRunning, timeline]
  );

  const elapsedMs = isRunning
    ? Math.max(0, nowMs - (timeline?.startedAtMs ?? nowMs))
    : effectiveTrace?.duration_ms ??
      timeline?.elapsedMs ??
      Math.max(0, nowMs - (timeline?.startedAtMs ?? nowMs));

  const doneSteps = steps.filter((s) => s.status === "done").length;
  const totalSteps = steps.length;
  const hasInProgressStep = isRunning || steps.some((s) => s.status === "in_progress");
  const hasReasoning = Boolean(reasoningTrace && reasoningTrace.trim().length > 0);
  const hasBlockedHook = Boolean(timeline?.stages.some((s) => s.status === "blocked"));
  const changedFiles = timeline?.changedFiles ?? [];
  const totalAdds = changedFiles.reduce((acc, f) => acc + f.additions, 0);
  const totalDels = changedFiles.reduce((acc, f) => acc + f.deletions, 0);

  const summaryLabel = isRunning
    ? `Working for ${formatElapsed(elapsedMs)}…`
    : `Worked for ${formatElapsed(elapsedMs)}`;

  const toggleGroup = (id: string) =>
    setOpenGroupIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const toggleItem = (id: string) =>
    setOpenItemIds((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="mb-2.5 space-y-2" data-testid="run-timeline-panel">
      {/* CỤM 1: DUAL HEADER BAR (Left: Worked for <duration> > | Right: ○ k/n steps) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTraceOpen((v) => !v)}
            aria-expanded={traceOpen}
            data-testid="trace-toggle-btn"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#9A9E96] hover:text-[#F3EEDF] transition-colors py-0.5"
          >
            {isRunning && (
              <Loader2 className="w-3.5 h-3.5 text-[#FF790F] animate-spin shrink-0" />
            )}
            <span>{summaryLabel}</span>
            {traceOpen ? (
              <ChevronDown className="w-3.5 h-3.5 text-[#767676] shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-[#767676] shrink-0" />
            )}
          </button>

          {isRunning && modelLabel && (
            <span
              data-testid="live-host-model-badge"
              title={`Model đang chạy: ${modelLabel}`}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-[#2C322B] bg-[#131714] text-[11px] font-mono text-[#87C9AB] max-w-[260px] truncate"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#87C9AB] animate-pulse shrink-0" />
              <span className="truncate">{modelLabel}</span>
            </span>
          )}

          {hasBlockedHook && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#FCA5A5]">
              <ShieldAlert className="w-3 h-3 shrink-0" />
              Guardrail alert
            </span>
          )}
        </div>

        {totalSteps > 0 && (
          <button
            type="button"
            onClick={() => setStepsOpen((v) => !v)}
            aria-expanded={stepsOpen}
            data-testid="steps-toggle-btn"
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-medium transition-colors ${
              stepsOpen
                ? "bg-[#ECEAE2] dark:bg-[#1E211E] text-[#1F2320] dark:text-[#F3EEDF]"
                : "bg-[#F3F1EA] dark:bg-[#151715] text-[#6E746B] dark:text-[#9A9E96] hover:text-[#1F2320] dark:hover:text-[#F3EEDF] hover:bg-[#ECEAE2] dark:hover:bg-[#1C1F1C]"
            }`}
          >
            <ProgressRing
              done={doneSteps}
              total={totalSteps}
              spinning={hasInProgressStep && doneSteps < totalSteps}
            />
            <span>
              {doneSteps}/{totalSteps} steps
            </span>
          </button>
        )}
      </div>

      {/* CỤM 1 (Expanded Right Toggle): Rounded Checklist Card for Steps */}
      {stepsOpen && totalSteps > 0 && (
        <div
          data-testid="steps-checklist-card"
          className="rounded-xl border border-[#E5E3DB] dark:border-[#262926] bg-white/80 dark:bg-[#131513] px-3.5 py-2.5 space-y-1.5"
        >
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#7C8178]">
            <span>Execution Steps</span>
            <span>
              {doneSteps}/{totalSteps} completed
            </span>
          </div>
          <ul className="space-y-1.5">
            {steps.map((step, idx) => (
              <li
                key={step.id || `${step.title}-${idx}`}
                className="flex items-center gap-2 text-[12.5px]"
              >
                {step.status === "done" ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                ) : step.status === "in_progress" ? (
                  <Loader2 className="w-3.5 h-3.5 text-[#FF790F] animate-spin shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-[#585C55] shrink-0" />
                )}
                <span
                  className={
                    step.status === "done"
                      ? "text-[#D5D1C4]"
                      : step.status === "in_progress"
                      ? "text-[#F3EEDF] font-medium"
                      : "text-[#7A7E77]"
                  }
                >
                  {step.title}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Live streaming thought peek (2-line preview while running & collapsed) */}
      {isRunning && hasReasoning && !traceOpen && (
        <div
          onClick={() => setTraceOpen(true)}
          className="pl-3 border-l-2 border-[#2A2D28] text-[12px] leading-relaxed text-[#8E928A] line-clamp-2 cursor-pointer hover:text-[#CCCCCC] transition-colors"
        >
          {reasoningTrace!.trim()}
        </div>
      )}

      {/* CỤM 2: 4-LEVEL NESTED ACCORDION (Tầng 1 -> Tầng 2 -> Tầng 3) */}
      {traceOpen && (
        <div
          data-testid="trace-accordion-body"
          className="pl-3 border-l-2 border-[#2A2D28] space-y-2 py-0.5"
        >
          {hasReasoning && (
            <div className="text-[12.5px] leading-relaxed text-[#9A9E96] whitespace-pre-wrap break-words max-h-64 overflow-y-auto pr-1">
              {reasoningTrace!.trim()}
            </div>
          )}

          {traceGroups.map((group) => {
            const isGroupOpen = Boolean(openGroupIds[group.id]);

            // Tầng 1a: Phase / Task headline row
            if (group.type === "phase") {
              return (
                <div key={group.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    aria-expanded={isGroupOpen}
                    className="w-full flex items-center gap-1.5 text-left text-[12.5px] font-medium text-[#D5D1C4] hover:text-[#F3EEDF] transition-colors py-0.5"
                  >
                    {isGroupOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#7C8178] shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#7C8178] shrink-0" />
                    )}
                    <span className="truncate">{group.title}</span>
                  </button>
                  {isGroupOpen && group.summary && (
                    <div className="ml-5 rounded-lg border border-[#262924] bg-[#121412] px-2.5 py-1.5 text-[11.5px] font-mono text-[#9A9E96] whitespace-pre-wrap break-words">
                      {group.summary}
                    </div>
                  )}
                </div>
              );
            }

            // Tầng 1b: Pill/Bar Group (`Ran commands >`, `Explored files >`, `Edited files >`)
            const GroupIcon =
              group.type === "commands"
                ? Terminal
                : /edited/i.test(group.title)
                ? FileCode2
                : FolderSearch;

            return (
              <div key={group.id} className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isGroupOpen}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#2A2E28] bg-[#161916] hover:bg-[#1D211D] text-[12px] text-[#B8BCB3] hover:text-[#F3EEDF] transition-colors"
                >
                  <GroupIcon className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                  <span>{group.title}</span>
                  {isGroupOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[#7C8178] shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[#7C8178] shrink-0" />
                  )}
                </button>

                {/* Tầng 2: Individual command/file items */}
                {isGroupOpen && group.items.length > 0 && (
                  <div className="pl-3 space-y-1 border-l border-[#252823] ml-2">
                    {group.items.map((item) => {
                      const isItemOpen = Boolean(openItemIds[item.id]);
                      const failed = item.exit_code !== 0;
                      return (
                        <div key={item.id} className="space-y-1">
                          <button
                            type="button"
                            onClick={() => toggleItem(item.id)}
                            aria-expanded={isItemOpen}
                            className="w-full flex items-center justify-between gap-2 py-0.5 text-left text-[12px] text-[#A8ACA3] hover:text-[#F3EEDF] transition-colors"
                          >
                            <span className="inline-flex items-center gap-1.5 min-w-0">
                              <span className="truncate">{item.label}</span>
                              {failed && (
                                <span className="shrink-0 px-1.5 py-0.2 rounded bg-[#3B1818] border border-[#6E2A2A] text-[10px] font-mono text-[#FCA5A5]">
                                  Exited with code {item.exit_code}
                                </span>
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#6E736B] shrink-0">
                              <span>{item.duration_ms}ms</span>
                              {isItemOpen ? (
                                <ChevronDown className="w-3 h-3" />
                              ) : (
                                <ChevronRight className="w-3 h-3" />
                              )}
                            </span>
                          </button>

                          {/* Tầng 3: Monospace code box (command, cwd, duration_ms, exit_code, scrollable output) */}
                          {isItemOpen && (
                            <div className="rounded-lg border border-[#262924] bg-[#0B0D0C] px-2.5 py-2 space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <code className="text-[11px] font-mono text-[#D5D1C4] break-all">
                                  $ {item.command || item.label}
                                </code>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(
                                      `${item.command}\n\n${item.output}`
                                    );
                                    setCopiedId(item.id);
                                    window.setTimeout(() => setCopiedId(null), 1500);
                                  }}
                                  className="p-1 rounded hover:bg-[#1E211E] text-[#767676] hover:text-[#E8E8E8] shrink-0"
                                  title="Copy command & output"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] font-mono text-[#767B72]">
                                {item.cwd && (
                                  <span className="truncate max-w-[320px]" title={item.cwd}>
                                    cwd: {item.cwd}
                                  </span>
                                )}
                                <span>{item.duration_ms}ms</span>
                                <span
                                  className={
                                    failed ? "text-[#FCA5A5]" : "text-[#87C9AB]"
                                  }
                                >
                                  exit {item.exit_code}
                                </span>
                                {copiedId === item.id && (
                                  <span className="text-[#87C9AB]">Copied</span>
                                )}
                              </div>
                              <pre className="text-[10.5px] font-mono text-[#9A9E96] whitespace-pre-wrap break-words max-h-48 overflow-y-auto border-t border-[#1E211D] pt-1.5">
                                {item.output || "(no output)"}
                              </pre>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Inline Changed Files Summary (when files actually changed) */}
      {!isRunning && changedFiles.length > 0 && (
        <div className="rounded-lg border border-[#262626] bg-[#141414] text-xs overflow-hidden">
          <div className="px-2.5 py-1.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setFilesOpen((v) => !v)}
              className="inline-flex items-center gap-2 font-mono text-[11px] text-[#CCCCCC] hover:text-[#E8E8E8]"
            >
              <FileDiff className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
              <span>{changedFiles.length} files changed</span>
              <span className="text-[#87C9AB]">+{totalAdds}</span>
              <span className="text-[#FCA5A5]">-{totalDels}</span>
              {filesOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-[#767676]" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-[#767676]" />
              )}
            </button>
            {onReviewChanges && (
              <button
                type="button"
                onClick={onReviewChanges}
                className="px-2 py-0.5 rounded-md border border-[#2E2E2E] bg-[#1C1C1C] hover:border-[#444444] text-[11px] font-medium text-[#E8E8E8] transition-colors"
              >
                Review
              </button>
            )}
          </div>
          {filesOpen && (
            <div className="px-2.5 py-1.5 border-t border-[#242424] space-y-1 font-mono text-[11px]">
              {changedFiles.map((file) => (
                <div
                  key={file.path}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="text-[#9A9A9A] truncate">{file.path}</span>
                  <span className="shrink-0">
                    <span className="text-[#87C9AB] mr-1.5">
                      +{file.additions}
                    </span>
                    <span className="text-[#FCA5A5]">-{file.deletions}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface MessageFeedbackBarProps {
  feedback?: "up" | "down";
  onFeedback: (val: "up" | "down") => void;
  onRetry?: () => void;
}

export const MessageFeedbackBar: React.FC<MessageFeedbackBarProps> = ({
  feedback,
  onFeedback,
  onRetry,
}) => (
  <div className="inline-flex items-center gap-1 ml-1">
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        title="Retry / Regenerate"
        aria-label="Retry response"
        className="p-1 rounded hover:bg-[#1E1E1E] text-[#767676] hover:text-[#E8E8E8] transition-colors"
      >
        <RotateCcw className="w-3 h-3" />
      </button>
    )}
    <button
      type="button"
      onClick={() => onFeedback("up")}
      title="Helpful"
      aria-label="Thumbs up"
      className={`p-1 rounded hover:bg-[#1E1E1E] transition-colors ${
        feedback === "up"
          ? "text-[#87C9AB]"
          : "text-[#767676] hover:text-[#E8E8E8]"
      }`}
    >
      <ThumbsUp className="w-3 h-3" />
    </button>
    <button
      type="button"
      onClick={() => onFeedback("down")}
      title="Needs improvement"
      aria-label="Thumbs down"
      className={`p-1 rounded hover:bg-[#1E1E1E] transition-colors ${
        feedback === "down"
          ? "text-[#FCA5A5]"
          : "text-[#767676] hover:text-[#E8E8E8]"
      }`}
    >
      <ThumbsDown className="w-3 h-3" />
    </button>
  </div>
);
