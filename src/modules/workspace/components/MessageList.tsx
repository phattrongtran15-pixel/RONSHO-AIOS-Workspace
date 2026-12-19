import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  Database,
  Globe,
  AlertTriangle,
  ArrowUpRight,
  Play,
  Check,
  X,
  GitCompare,
  GitFork,
  Copy,
  RotateCcw,
  Users,
  MessageSquare,
  ShieldAlert,
  FolderGit2,
} from "lucide-react";
import type {
  ModelDescriptor,
  RunTimelineData,
  SourceChip,
  SovereignMode,
  WorkspaceDescriptor,
  WorkspaceMessage,
  WorkspaceSession,
} from "../contracts/harness";
import { BOT_ROOM_MEMBERS } from "../utils/workspaceShellData";
import { BrandMark } from "./BrandMark";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { RunTimelinePanel } from "./RunTimelinePanel";
import { ConversationTimelineRail } from "./ConversationTimelineRail";
import { MessageUsagePopover } from "./MessageUsagePopover";
import { ParallelBranchesCard } from "./ParallelBranchesCard";
import { MessageExtraMenu } from "./MessageExtraMenu";
import { SessionMenuControl } from "./SessionMenuModal";

export interface FailoverNotice {
  from: string;
  to: string;
}

export type MessageActionKind =
  | "RUN_A1"
  | "RUN_A2"
  | "RUN_ALL"
  | "ACCEPT"
  | "REJECT"
  | "REVIEW";

interface MessageListProps {
  messages: WorkspaceMessage[];
  chatMode: "session" | "room";
  onChatModeChange: (mode: "session" | "room") => void;
  onInsertBotMention: (handle: string) => void;
  activeSession: WorkspaceSession | null;
  activeWorkspace: WorkspaceDescriptor | undefined;
  activeBranch: string;
  activeMode: SovereignMode;
  activeModel: ModelDescriptor | undefined;
  activeEpoch: string;
  failoverByRunId: Record<string, FailoverNotice>;
  timelineByMessageId?: Record<string, RunTimelineData>;
  decisionByMessageId: Record<string, "ACCEPTED" | "REJECTED">;
  gateCommentByMessageId: Record<string, string>;
  bookmarkedMessageIds: Record<string, boolean>;
  isRunning: boolean;
  conversationStepsMode?: "default" | "verbose";
  onSelectStarterPrompt: (prompt: string) => void;
  onToggleMessageBookmark: (messageId: string) => void;
  onSelectSourceChip: (source: SourceChip) => void;
  onOpenChanges?: () => void;
  onRetryMessage?: (message: WorkspaceMessage) => void;
  onRenameSession?: (sessionId: string, title: string) => void;
  onDuplicateSession?: (sessionId: string) => void;
  onForkFromMessage?: (messageId: string) => void;
  onOpenParentSession?: (parentSessionId: string) => void;
  onOpenMobileContextSheet?: () => void;
  onMessageAction: (
    message: WorkspaceMessage,
    action: MessageActionKind,
    comment?: string
  ) => void;
}

const STARTER_PROMPTS = [
  {
    title: "Verify SSE pre-start cancel",
    prompt:
      "Review how client_run_id guarantees cancellation before run_started in @src/contracts/harness.ts",
  },
  {
    title: "Plan failover ladder",
    prompt:
      "Plan a deterministic quota failover test across Gemini Free Pool and OpenRouter Free",
  },
  {
    title: "Inspect Tailscale streaming",
    prompt:
      "Check X-Accel-Buffering and 15s keep-alive SSE comment handling for mobile Tailscale access",
  },
];

function hasStepPlan(content: string): boolean {
  return /Execution Plan|\bStep 1\b|\bA1\s*:/i.test(content);
}

function formatHostModelLabel(
  modelId?: string | null,
  provider?: string | null
): string | null {
  const m = (modelId || "").trim();
  const p = (provider || "").trim();
  if (!m && !p) return null;
  if (m && p && !m.toLowerCase().includes(p.toLowerCase())) {
    return `${m} · ${p}`;
  }
  return m || p;
}

const ReasoningAccordion: React.FC<{
  trace: string;
  isStreaming: boolean;
  latencyMs?: number | null;
}> = ({ trace, isStreaming, latencyMs }) => {
  const [expanded, setExpanded] = useState(false);

  const trimmed = trace.trim();
  const secsLabel =
    latencyMs != null && latencyMs > 0
      ? `Thought for ${(latencyMs / 1000).toFixed(1)}s`
      : "Thought";

  return (
    <div className="mb-2.5">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="inline-flex items-center gap-1.5 text-[13px] text-[#8A8A8A] hover:text-[#D4D4D4] transition-colors py-0.5 focus-visible:outline-2 focus-visible:outline-[#FF790F] rounded"
      >
        <span>{isStreaming ? "Thinking…" : secsLabel}</span>
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-[#767676]" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-[#767676]" />
        )}
      </button>

      {expanded && (
        <div className="mt-1.5 pl-3 border-l-2 border-[#262626]">
          <div className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#9A9A9A]">
            {trimmed || "Thinking…"}
          </div>
        </div>
      )}
    </div>
  );
};

const BrokerPacketViewer: React.FC<{ runId?: string | null }> = ({ runId }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  if (!runId) return null;
  const toggle = async () => {
    if (open) { setOpen(false); return; }
    setOpen(true);
    if (data) return;
    setLoading(true); setErr(null);
    try {
      const r = await fetch(`/api/v1/workspace/brain/packet/${encodeURIComponent(runId)}`);
      if (!r.ok) { setErr("Chưa có gói JSON Broker cho lượt cũ này."); return; }
      setData(await r.json());
    } catch { setErr("Không tải được gói JSON Broker."); } finally { setLoading(false); }
  };
  const copyJson = async () => {
    if (!data?.packet) return;
    try { await navigator.clipboard.writeText(JSON.stringify(data.packet, null, 2)); setCopied(true); window.setTimeout(() => setCopied(false), 1600); } catch {}
  };
  const pkt = data?.packet;
  return (
    <div className="inline-block">
      <button type="button" onClick={() => void toggle()} data-testid="btn-broker-json" title="Xem gói JSON Context Broker (RON_CONTEXT_PACKET_V1)" className="h-6 px-2 rounded-md border border-[var(--rs-border)] bg-[var(--rs-elevated)] hover:border-[#FF790F]/60 text-[10.5px] font-mono text-[var(--rs-text-secondary)] hover:text-[var(--rs-text)] inline-flex items-center gap-1 transition-colors"><FileCode2 className="w-3 h-3 text-[#FF790F]" /><span>JSON Broker</span></button>
      {open && (
        <div data-testid="broker-json-drawer" className="mt-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-3 space-y-2 text-[11px] font-mono text-left max-w-full overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--rs-text)]">RON_CONTEXT_PACKET_V1 {data ? `· ~${data.tokens_est} tok · ${data.mode_id} · ${data.domain_tag}` : ""}</span>
            {pkt && <button type="button" onClick={() => void copyJson()} className="h-6 px-2 rounded border border-[var(--rs-border)] bg-[var(--rs-elevated)] text-[10px] text-[var(--rs-text)] inline-flex items-center gap-1">{copied ? <><Check className="w-3 h-3 text-emerald-500" />Đã copy</> : <><Copy className="w-3 h-3" />Copy JSON</>}</button>}
          </div>
          {loading && <div className="text-[var(--rs-text-muted)]">Đang nạp gói JSON Broker...</div>}
          {err && <div className="text-amber-600 dark:text-amber-400">{err}</div>}
          {pkt && (
            <>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-[var(--rs-text)]">Demand: {pkt.tier2_demand_and_mode?.detected_demand}</span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-[var(--rs-text)]">Tree: {pkt.tier3_broker_grants?.workspace_tree_included ? "ON" : "OFF (Tiết kiệm)"}</span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-[var(--rs-text)]">Tools: {(pkt.tier3_broker_grants?.allowed_tools ?? []).length}</span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-[var(--rs-text)]">Prefetch: {(pkt.tier4_memory_and_evidence?.prefetched_evidence ?? []).length}</span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-[var(--rs-text)]">Pointers: {(pkt.tier4_memory_and_evidence?.pointer_index ?? []).length}</span>
              </div>
              <pre className="max-h-72 overflow-auto rounded-lg bg-[var(--rs-elevated)] border border-[var(--rs-border)] p-2.5 text-[10.5px] text-[var(--rs-text)] whitespace-pre-wrap break-words">{JSON.stringify(pkt, null, 2)}</pre>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  chatMode,
  onChatModeChange,
  onInsertBotMention,
  activeSession,
  activeWorkspace,
  activeBranch,
  activeMode,
  activeModel,
  activeEpoch,
  failoverByRunId,
  timelineByMessageId = {},
  decisionByMessageId,
  gateCommentByMessageId,
  bookmarkedMessageIds,
  isRunning,
  conversationStepsMode = "default",
  onSelectStarterPrompt,
  onToggleMessageBookmark,
  onSelectSourceChip,
  onOpenChanges,
  onRetryMessage,
  onRenameSession,
  onDuplicateSession,
  onForkFromMessage,
  onOpenParentSession,
  onOpenMobileContextSheet,
  onMessageAction,
}) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [feedbackByMsgId, setFeedbackByMsgId] = useState<
    Record<string, "up" | "down" | null>
  >({});
  const [metaOpenByMsgId, setMetaOpenByMsgId] = useState<
    Record<string, boolean>
  >({});
  const [sourcesOpenByMsgId, setSourcesOpenByMsgId] = useState<
    Record<string, boolean>
  >({});
  const [draftGateComment, setDraftGateComment] = useState<
    Record<string, string>
  >({});

  const handleCopyMessage = async (message: WorkspaceMessage) => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(message.content);
      copied = true;
    } catch {
      // Fallback for insecure contexts / denied permission: legacy copy via
      // a temporary textarea. Only claim success if something was copied —
      // previously the UI showed "Copied" even when the write had failed.
      try {
        const ta = document.createElement("textarea");
        ta.value = message.content;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand("copy");
        ta.remove();
      } catch {
        copied = false;
      }
    }
    if (!copied) return;
    setCopiedMsgId(message.message_id);
    window.setTimeout(() => {
      setCopiedMsgId((prev) => (prev === message.message_id ? null : prev));
    }, 1600);
  };

  const toggleMessageMeta = (messageId: string) => {
    setMetaOpenByMsgId((prev) => ({ ...prev, [messageId]: !prev[messageId] }));
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, messages[messages.length - 1]?.content]);

  const modeSubheader =
    chatMode === "room" ? (
      <div
        aria-label="Chat and Bot Room bar"
        className="shrink-0 px-3 sm:px-6 py-1.5 border-b border-[#30332E]/70 bg-[#0B0D0C] flex flex-wrap items-center justify-between gap-2"
      >
        {/* 1-on-1 Session vs Bot Room Toggle */}
        <div
          role="group"
          aria-label="Conversation mode"
          className="inline-flex rounded-lg border border-[#30332E] bg-[#080A09] p-0.5 shrink-0"
        >
          <button
            type="button"
            onClick={() => onChatModeChange("session")}
            aria-pressed={false}
            className="h-6 px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors text-[#82877D] hover:text-[#DFDCD0]"
          >
            <MessageSquare className="w-3 h-3 text-[#87C9AB] shrink-0" />
            <span>1-on-1 Session</span>
          </button>
          <button
            type="button"
            onClick={() => onChatModeChange("room")}
            aria-pressed={true}
            className="h-6 px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors bg-[#24160B] text-[#FF790F]"
          >
            <Users className="w-3 h-3 shrink-0" />
            <span>Bot Room</span>
          </button>
        </div>

        {/* Multi-AI Avatar Header when Bot Room is active */}
        <div
          aria-label="Active Bot Room members"
          className="flex flex-wrap sm:flex-nowrap items-center gap-1 sm:gap-1.5 max-w-full"
        >
          {BOT_ROOM_MEMBERS.map((bot) => (
            <button
              key={bot.handle}
              type="button"
              onClick={() => onInsertBotMention(bot.handle)}
              title={`${bot.name} (${bot.role}) · ${bot.model} — click to @mention`}
              className={`h-6 pl-1 pr-1.5 sm:pr-2 rounded-full border text-[10px] sm:text-[10.5px] font-mono inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 ${bot.accentBg} ${bot.accentText}`}
            >
              <span className="h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-full bg-[#080A09]/80 text-[8.5px] sm:text-[9px] font-bold inline-flex items-center justify-center shrink-0">
                {bot.initials}
              </span>
              <span>{bot.handle}</span>
            </button>
          ))}
        </div>
      </div>
    ) : null;

  if (messages.length === 0) {
    return (
      <div className="flex-1 min-h-0 flex flex-col">
        {modeSubheader}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 flex flex-col items-center">
          {/* ── MOBILE SERENE EMPTY STATE (< sm): Airy, calm, Kilo-inspired ── */}
          <div className="sm:hidden w-full max-w-md my-auto py-5 flex flex-col items-center text-center">
            <BrandMark size={62} />

            <h1 className="mt-4 font-display text-[21px] leading-tight font-semibold tracking-tight text-[#F3EEDF] text-balance">
              {chatMode === "room"
                ? "Council & Audit Bot Room"
                : "What would you like to work on?"}
            </h1>

            {/* Single Clean Clickable "Run on" Context Selector */}
            <button
              type="button"
              onClick={onOpenMobileContextSheet}
              className="mt-4 min-h-[44px] px-4 rounded-full border border-[#282B27] bg-[#121413] hover:bg-[#191C1A] inline-flex items-center gap-2 text-xs text-[#DFDCD0] max-w-full transition-colors"
            >
              <FolderGit2 className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
              <span className="font-medium text-[#F3EEDF] truncate">
                {activeWorkspace?.name ?? "RONSHO-AIOS"}
              </span>
              <span className="text-[#4B5048]">·</span>
              <span className="font-mono text-[11px] text-[#82877D] truncate">
                {activeBranch}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#82877D] shrink-0" />
            </button>

            {/* Concise 1-line Quick Prompts (zero heavy stacked card wall) */}
            <div className="mt-5 w-full flex flex-wrap items-center justify-center gap-2">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => onSelectStarterPrompt(item.prompt)}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#252824] bg-[#101211] hover:bg-[#1A1C1A] text-[12px] text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>{item.title}</span>
                  <ArrowUpRight className="w-3 h-3 text-[#FF790F] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* ── DESKTOP EMPTY STATE (>= sm): Clean, Minimal & Focused ── */}
          <div className="hidden sm:flex w-full max-w-[640px] my-auto py-8 flex-col items-center text-center">
            <div className="shrink-0 opacity-95">
              <BrandMark size={80} />
            </div>

            <h1 className="mt-5 font-display text-[25px] font-semibold tracking-tight text-[#F3EEDF] text-balance">
              {chatMode === "room"
                ? "Council & Audit Bot Room"
                : "Good to see you, Ron. What's next?"}
            </h1>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {modeSubheader}
      {activeSession?.parent_conversation_id && (
        <div
          data-testid="forked-session-banner"
          className="px-3.5 sm:px-5 py-1.5 border-b border-[#2A2D28] bg-[#121512] flex items-center justify-between gap-2 text-[12px]"
        >
          <button
            type="button"
            onClick={() =>
              onOpenParentSession?.(activeSession.parent_conversation_id!)
            }
            className="inline-flex items-center gap-1.5 text-[#9A9E96] hover:text-[#F3EEDF] transition-colors truncate"
            title="Mở lại cuộc trò chuyện gốc"
          >
            <GitFork className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
            <span>Forked from</span>
            <span className="font-medium text-[#E8E8E8] truncate">
              {activeSession.parent_title || "Parent conversation"}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
          </button>
        </div>
      )}
      <div className="flex-1 min-h-0 flex">
        <ConversationTimelineRail
          messages={messages}
          scrollContainerRef={scrollContainerRef}
        />
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-3.5 sm:px-5 py-2.5 sm:py-3"
          aria-live="polite"
          data-testid="chat-stream"
        >
          <div className="max-w-[960px] mx-auto space-y-3 sm:space-y-3.5 min-w-0">
        {messages.map((message) => {
          const isUser = message.role === "user";
          const failover = message.run_id
            ? failoverByRunId[message.run_id]
            : undefined;
          const isMessageStreaming =
            !isUser && message.status === "RUNNING" && isRunning;
          const showActionBar =
            !isUser && message.status === "DONE" && Boolean(message.content);
          const showRunSteps = showActionBar && activeMode !== "ask" && hasStepPlan(message.content);
          const decision = decisionByMessageId[message.message_id];
          const msgTimeline = timelineByMessageId[message.message_id];
          const hasSensitiveTool = Boolean(
            msgTimeline?.toolCards.some((tc) =>
              /edit_file|run_terminal|rollback_edit/i.test(
                `${tc.title} ${tc.command}`
              )
            )
          );
          const showApprovalGate =
            showActionBar &&
            (activeMode !== "ask" || hasSensitiveTool || Boolean(decision));

          if (isUser) {
            return (
              <article
                key={message.message_id}
                data-msg-id={message.message_id}
                className="flex justify-end"
              >
                <div className="max-w-[85%] rounded-xl border border-[#30332E] bg-[#1A1C1A] px-3.5 py-2 text-[13.5px] leading-snug text-[#F3EEDF]">
                  <p className="whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                </div>
              </article>
            );
          }

          return (
            <article
              key={message.message_id}
              data-msg-id={message.message_id}
              className="group/msg space-y-1.5 pb-4 border-b border-[#E8E6DF]/80 dark:border-[#222522] last:border-b-0"
            >
              {/* Failover notice if failover_from occurred */}
              {failover && (
                <div
                  role="status"
                  className="mb-2.5 rounded-xl border border-[#E8D7B4] dark:border-[#3D3118] bg-[#FCF8EE] dark:bg-[#19150E] px-3 py-1.5 flex items-center gap-2 text-[11.5px] text-[#7A5B1F] dark:text-[#D9B566]"
                >
                  <AlertTriangle
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Quota failover active: routed from{" "}
                    <strong className="font-medium text-[#1F2320] dark:text-[#F3EEDF]">
                      {failover.from}
                    </strong>{" "}
                    to{" "}
                    <strong className="font-medium text-[#164E3F] dark:text-[#87C9AB]">
                      {failover.to}
                    </strong>
                    .
                  </span>
                </div>
              )}

              {/* Unified Antigravity Dual Header Bar + 4-Level Nested Accordion */}
              {timelineByMessageId[message.message_id] || message.execution_trace ? (
                <RunTimelinePanel
                  timeline={timelineByMessageId[message.message_id]}
                  executionTrace={message.execution_trace}
                  reasoningTrace={message.reasoning_trace}
                  modelLabel={formatHostModelLabel(
                    message.model_id,
                    message.provider
                  )}
                  isRunning={message.status === "RUNNING"}
                  conversationStepsMode={conversationStepsMode}
                  onReviewChanges={onOpenChanges}
                />
              ) : Boolean(
                  message.reasoning_trace &&
                    message.reasoning_trace.trim().length > 0
                ) ? (
                <ReasoningAccordion
                  trace={message.reasoning_trace!}
                  isStreaming={
                    isMessageStreaming && message.content.length === 0
                  }
                  latencyMs={message.latency_ms}
                />
              ) : null}

              {/* Markdown Assistant Reply */}
              {message.content ? (
                <div className="relative">
                  <MarkdownRenderer content={message.content} />
                  {isMessageStreaming && (
                    <span
                      className="inline-block w-1.5 h-4 ml-1 align-middle bg-[#FF790F] animate-pulse"
                      aria-hidden="true"
                    />
                  )}
                </div>
              ) : isMessageStreaming ? (
                <p className="text-sm text-[#82877D] font-mono">
                  Awaiting harness stream…
                </p>
              ) : message.status === "CANCELLED" ? (
                <p className="text-sm text-[#82877D] italic">
                  Run cancelled before output tokens arrived.
                </p>
              ) : null}

              {/* Clickable Plan Run Pills + Inline Sovereign Approval Gate Card (only when sensitive/non-Ask) */}
              {(showRunSteps || showApprovalGate) && (
                <div className="pt-2 space-y-2.5">
                  {showRunSteps && (
                    <div
                      role="group"
                      aria-label="Execution step actions"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => onMessageAction(message, "RUN_A1")}
                        className="h-7 px-2.5 rounded-md border border-[#FF790F]/45 bg-[#FFF3E8] dark:bg-[#24160B] hover:bg-[#FFE6CE] dark:hover:bg-[#311D0D] text-[11px] font-mono font-semibold text-[#D96200] dark:text-[#FF790F] inline-flex items-center gap-1 whitespace-nowrap transition-colors disabled:opacity-45"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        RUN A1
                      </button>
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => onMessageAction(message, "RUN_A2")}
                        className="h-7 px-2.5 rounded-md border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#101211] hover:bg-[#ECEAE2] dark:hover:bg-[#1A1C1A] text-[11px] font-mono font-medium text-[#111312] dark:text-[#F3EEDF] inline-flex items-center gap-1 whitespace-nowrap transition-colors disabled:opacity-45"
                      >
                        <Play className="w-2.5 h-2.5 fill-current text-[#FF790F]" />
                        RUN A2
                      </button>
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => onMessageAction(message, "RUN_ALL")}
                        className="h-7 px-2.5 rounded-md border border-[#164E3F]/45 dark:border-[#87C9AB]/40 bg-[#164E3F]/15 dark:bg-[#164E3F]/50 hover:bg-[#164E3F]/25 dark:hover:bg-[#164E3F]/80 text-[11px] font-mono font-semibold text-[#164E3F] dark:text-[#87C9AB] inline-flex items-center gap-1 whitespace-nowrap transition-colors disabled:opacity-45"
                      >
                        <Play className="w-2.5 h-2.5 fill-current" />
                        RUN ALL
                      </button>
                    </div>
                  )}

                  {/* Inline Sovereign Approval Gate Card — only for write/non-Ask actions */}
                  {showApprovalGate && (
                  <div
                    role="region"
                    aria-label="Sovereign Approval Gate"
                    className="rounded-xl border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#101211] p-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#FF790F]">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        Sovereign Approval Gate
                      </span>
                      <span className="font-mono text-[10.5px] text-[#82877D]">
                        {decision
                          ? `Decision: ${decision}`
                          : "Guardrail check · sensitive action"}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <input
                        type="text"
                        value={
                          draftGateComment[message.message_id] ??
                          gateCommentByMessageId[message.message_id] ??
                          ""
                        }
                        onChange={(e) =>
                          setDraftGateComment((prev) => ({
                            ...prev,
                            [message.message_id]: e.target.value,
                          }))
                        }
                        placeholder="Optional comment or guardrail note..."
                        aria-label="Approval gate comment"
                        className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-white dark:bg-[#080A09] border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#111312] dark:text-[#F3EEDF] placeholder:text-[#767A73] dark:placeholder:text-[#82877D] focus:outline-none focus:border-[#FF790F]/70"
                      />

                      <div className="grid grid-cols-3 sm:flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onMessageAction(
                              message,
                              "ACCEPT",
                              draftGateComment[message.message_id] ??
                                gateCommentByMessageId[message.message_id]
                            )
                          }
                          aria-pressed={decision === "ACCEPTED"}
                          className={`h-8 px-2 sm:px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                            decision === "ACCEPTED"
                              ? "bg-[#164E3F] border-[#87C9AB]/50 text-[#87C9AB]"
                              : "bg-[#164E3F]/30 border-[#87C9AB]/35 text-[#87C9AB] hover:bg-[#164E3F]/60"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          {decision === "ACCEPTED" ? "Accepted" : "Accept"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onMessageAction(
                              message,
                              "REJECT",
                              draftGateComment[message.message_id] ??
                                gateCommentByMessageId[message.message_id]
                            )
                          }
                          aria-pressed={decision === "REJECTED"}
                          className={`h-8 px-2 sm:px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                            decision === "REJECTED"
                              ? "bg-[#2A1212] border-[#7F1D1D] text-[#FCA5A5]"
                              : "bg-[#080A09] border-[#30332E] text-[#A8ACA3] hover:text-[#FCA5A5] hover:border-[#7F1D1D]"
                          }`}
                        >
                          <X className="w-3.5 h-3.5 shrink-0" />
                          {decision === "REJECTED" ? "Rejected" : "Reject"}
                        </button>

                        <button
                          type="button"
                          onClick={() => onMessageAction(message, "REVIEW")}
                          className="h-8 px-2 sm:px-2.5 rounded-lg border border-[#30332E] bg-[#080A09] hover:bg-[#1A1C1A] text-xs font-medium text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
                        >
                          <GitCompare className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />
                          Review
                        </button>
                      </div>
                    </div>

                    {gateCommentByMessageId[message.message_id] && (
                      <div className="text-[11px] font-mono text-[#87C9AB]">
                        Note recorded: &ldquo;
                        {gateCommentByMessageId[message.message_id]}&rdquo;
                      </div>
                    )}
                  </div>
                  )}
                </div>
              )}

              {/* Whisper-light Collapsible Inline Sources — collapsed by default, borderless */}
              {!isMessageStreaming &&
                message.sources &&
                message.sources.length > 0 && (() => {
                  const sourcesOpen = Boolean(sourcesOpenByMsgId[message.message_id]);
                  return (
                    <div className="pt-1.5">
                      <button
                        type="button"
                        data-testid="msg-sources-toggle"
                        aria-expanded={sourcesOpen}
                        onClick={() =>
                          setSourcesOpenByMsgId((prev) => ({
                            ...prev,
                            [message.message_id]: !prev[message.message_id],
                          }))
                        }
                        className="text-[11.5px] text-[#767676] hover:text-[#1F2320] dark:hover:text-[#D4D4D4] inline-flex items-center gap-1 py-0.5 transition-colors"
                      >
                        <span>{message.sources.length} nguồn</span>
                        {sourcesOpen ? (
                          <ChevronDown className="w-3 h-3 opacity-70" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                        )}
                      </button>

                      {sourcesOpen && (
                        <div
                          data-testid="msg-sources-list"
                          className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]"
                        >
                          {message.sources.map((src, idx) => {
                            const Icon =
                              src.kind === "web"
                                ? Globe
                                : src.kind === "memory"
                                ? Database
                                : FileCode2;
                            return (
                              <button
                                key={src.id}
                                type="button"
                                onClick={() => onSelectSourceChip(src)}
                                title={`Inspect citation [${idx + 1}]: ${src.path || src.url || src.title}`}
                                className="text-[#6B6E68] dark:text-[#8E8E8E] hover:text-[#1F2320] dark:hover:text-[#E8E8E8] hover:underline underline-offset-2 inline-flex items-center gap-1 transition-colors max-w-full"
                              >
                                <Icon
                                  className="w-3 h-3 opacity-70 shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="truncate max-w-[180px] sm:max-w-[260px]">
                                  {src.title}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

              {/* Completed Message Footer: Always shows hosted Model · Provider clearly + calm minimal actions */}
              {!isMessageStreaming && (
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 min-h-[28px]">
                  {/* Left: Hosted Model & Provider Attribution (always visible on Mobile & Desktop) */}
                  <div className="flex items-center gap-2 min-w-0">
                    {formatHostModelLabel(message.model_id, message.provider) && (
                      <span
                        title={`Hosted by ${message.model_id ?? "unknown"} (${message.provider ?? "Harness"})`}
                        className="text-[11px] font-mono text-[#767676] truncate max-w-[230px] sm:max-w-[360px]"
                      >
                        {formatHostModelLabel(message.model_id, message.provider)}
                        {message.latency_ms != null && message.latency_ms > 0
                          ? ` · ${(message.latency_ms / 1000).toFixed(1)}s`
                          : ""}
                      </span>
                    )}
                  </div>

                    <BrokerPacketViewer runId={message.run_id} />
                  {/* Right: Clean 3-button action bar (Copy, Regenerate, ...) + Telemetry on hover */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    <div
                      role="group"
                      aria-label="Message actions"
                      className="flex items-center gap-0.5 sm:opacity-75 sm:group-hover/msg:opacity-100 transition-opacity"
                    >
                      <button
                        type="button"
                        onClick={() => void handleCopyMessage(message)}
                        title="Copy response"
                        aria-label="Copy response"
                        className="h-7 px-1.5 rounded-md text-[11px] text-[#5B6059] dark:text-[#8A8E86] hover:text-[#111312] dark:hover:text-[#F3EEDF] hover:bg-[#ECEAE2] dark:hover:bg-[#1E1E1E] inline-flex items-center gap-1 transition-colors"
                      >
                        {copiedMsgId === message.message_id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#87C9AB]" />
                            <span className="text-[#87C9AB] font-mono">Copied</span>
                          </>
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {onRetryMessage && (
                        <button
                          type="button"
                          onClick={() => onRetryMessage(message)}
                          title="Tạo lại câu trả lời"
                          aria-label="Regenerate response"
                          className="h-7 px-1.5 rounded-md text-[11px] text-[#5B6059] dark:text-[#8A8E86] hover:text-[#111312] dark:hover:text-[#F3EEDF] hover:bg-[#ECEAE2] dark:hover:bg-[#1E1E1E] inline-flex items-center gap-1 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <MessageExtraMenu
                        message={message}
                        onForkFromMessage={onForkFromMessage}
                        feedback={feedbackByMsgId[message.message_id] ?? null}
                        onFeedback={(val) =>
                          setFeedbackByMsgId((prev) => ({
                            ...prev,
                            [message.message_id]:
                              prev[message.message_id] === val ? null : val,
                          }))
                        }
                        bookmarked={Boolean(bookmarkedMessageIds[message.message_id])}
                        onToggleBookmark={() =>
                          onToggleMessageBookmark(message.message_id)
                        }
                        metaOpen={Boolean(metaOpenByMsgId[message.message_id])}
                        onToggleMeta={() => toggleMessageMeta(message.message_id)}
                      />
                    </div>

                    <div className="hidden sm:flex opacity-0 group-hover/msg:opacity-100 focus-within:opacity-100 transition-opacity duration-150 items-center gap-1 shrink-0">
                      <MessageUsagePopover message={message} />
                    </div>
                  </div>
                </div>
              )}

              {!isUser && !isMessageStreaming && <ParallelBranchesCard runId={message.run_id} />}
              {/* Expandable Reasoning & Execution Meta Drawer */}
              {metaOpenByMsgId[message.message_id] && (
                <div
                  aria-label="Reasoning and execution metadata"
                  className="mt-2 rounded-lg border border-[#30332E] bg-[#101211] p-3 space-y-2.5 text-[11px] font-mono"
                >
                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <dt className="text-[#82877D]">Run ID</dt>
                      <dd className="text-[#F3EEDF] truncate">
                        {message.run_id ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#82877D]">Provider</dt>
                      <dd className="text-[#87C9AB] truncate">
                        {message.provider ?? "Harness"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#82877D]">Latency / Out</dt>
                      <dd className="text-[#F3EEDF] tabular-nums">
                        {message.latency_ms != null
                          ? `${message.latency_ms}ms`
                          : "—"}{" "}
                        ·{" "}
                        {message.tokens_out != null
                          ? `${message.tokens_out} tok`
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#82877D]">Timestamp (UTC)</dt>
                      <dd className="text-[#A8ACA3] tabular-nums truncate">
                        {(message.created_at_utc ?? "").replace("T", " ").slice(0, 19) || "—"}
                      </dd>
                    </div>
                  </dl>
                  {message.reasoning_trace && (
                    <div className="pt-2 border-t border-[#30332E]/70">
                      <div className="text-[10.5px] text-[#82877D] mb-1">
                        Reasoning Trace (&lt;think&gt;)
                      </div>
                      <pre className="whitespace-pre-wrap text-[11px] text-[#A8ACA3] bg-[#080A09] border border-[#30332E]/60 rounded p-2 leading-relaxed">
                        {message.reasoning_trace}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
        <div ref={bottomRef} />
          </div>
        </div>
      </div>
    </div>
  );
};
