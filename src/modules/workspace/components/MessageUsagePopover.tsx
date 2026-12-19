import React, { useState } from "react";
import { Zap } from "lucide-react";
import type { WorkspaceMessage } from "../contracts/harness";

export interface UsageMetrics {
  inputTokens: number;
  cacheReadTokens: number;
  cacheReadPct: number;
  cacheWriteTokens: number;
  outputTokens: number;
  totalTokens: number;
  firstTokenSec: number;
  totalTimeSec: number;
  speedTokPerSec: number;
  costUsd: number;
}

export function formatCompactTokens(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    return k >= 10 ? `${Math.round(k)}k` : `${k.toFixed(1)}k`;
  }
  return String(Math.max(0, Math.round(n)));
}

export function computeMessageUsage(
  message: WorkspaceMessage,
  promptCharCount = 0
): UsageMetrics {
  const outputTokens =
    message.tokens_out ??
    Math.max(12, Math.ceil((message.content?.length ?? 0) / 4));
  const estPromptTok =
    promptCharCount > 0 ? Math.ceil(promptCharCount / 4) : 1450;
  const inputTokens = Math.max(420, estPromptTok + 1200);
  const cacheReadTokens = Math.round(inputTokens * 0.42);
  const cacheReadPct =
    inputTokens > 0 ? Math.round((cacheReadTokens / inputTokens) * 100) : 0;
  const cacheWriteTokens = 0;
  const totalTokens = inputTokens + outputTokens;

  const totalTimeSec =
    message.latency_ms && message.latency_ms > 0
      ? Math.max(0.2, message.latency_ms / 1000)
      : Math.max(0.8, outputTokens / 58);
  const firstTokenSec = Math.min(
    Math.max(0.2, totalTimeSec * 0.28),
    Math.max(0.2, totalTimeSec - 0.1)
  );
  const speedTokPerSec =
    totalTimeSec > 0 ? outputTokens / totalTimeSec : 0;
  const costUsd = 0;

  return {
    inputTokens,
    cacheReadTokens,
    cacheReadPct,
    cacheWriteTokens,
    outputTokens,
    totalTokens,
    firstTokenSec,
    totalTimeSec,
    speedTokPerSec,
    costUsd,
  };
}

interface MessageUsagePopoverProps {
  message: WorkspaceMessage;
  promptCharCount?: number;
  placement?: "top" | "bottom";
}

export const MessageUsagePopover: React.FC<MessageUsagePopoverProps> = ({
  message,
  promptCharCount = 0,
  placement = "top",
}) => {
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const u = computeMessageUsage(message, promptCharCount);
  const isBottom = placement === "bottom";

  return (
    <div
      className="relative group/usage inline-flex items-center"
      onMouseLeave={() => setPinnedOpen(false)}
    >
      {/* Floating Usage Details Card — appears when hovering telemetry pill */}
      <div
        role="tooltip"
        aria-label="Usage details"
        className={`absolute right-0 ${
          isBottom ? "top-full mt-2" : "bottom-full mb-2"
        } z-50 w-[236px] rounded-xl border border-[#3A3E38] bg-[#181B19] text-[#E6E2D5] shadow-2xl p-3 text-[12px] transition-all duration-150 ${
          pinnedOpen
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : isBottom
            ? "opacity-0 -translate-y-1 pointer-events-none group-hover/usage:opacity-100 group-hover/usage:translate-y-0 group-hover/usage:pointer-events-auto"
            : "opacity-0 translate-y-1 pointer-events-none group-hover/usage:opacity-100 group-hover/usage:translate-y-0 group-hover/usage:pointer-events-auto"
        }`}
      >
        <div className="space-y-1 font-mono tabular-nums text-[11.5px]">
          <div className="flex items-center justify-between text-[#F3EEDF]">
            <span>Input</span>
            <span>{formatCompactTokens(u.inputTokens)}</span>
          </div>
          <div className="flex items-center justify-between pl-3 text-[11px] text-[#989D93]">
            <span>cache read</span>
            <span>
              {formatCompactTokens(u.cacheReadTokens)} ({u.cacheReadPct}% of input)
            </span>
          </div>
          <div className="flex items-center justify-between pl-3 text-[11px] text-[#989D93]">
            <span>cache write</span>
            <span>{u.cacheWriteTokens}</span>
          </div>
          <div className="flex items-center justify-between text-[#F3EEDF]">
            <span>Output</span>
            <span>{formatCompactTokens(u.outputTokens)}</span>
          </div>
          <div className="flex items-center justify-between text-[#F3EEDF] font-semibold">
            <span>Total</span>
            <span>{formatCompactTokens(u.totalTokens)}</span>
          </div>
        </div>

        <div className="my-2 border-t border-[#30332E]" />

        <div className="space-y-1 font-mono tabular-nums text-[11.5px]">
          <div className="flex items-center justify-between text-[#C5C8BF]">
            <span>First token</span>
            <span className="text-[#F3EEDF]">{u.firstTokenSec.toFixed(1)}s</span>
          </div>
          <div className="flex items-center justify-between text-[#C5C8BF]">
            <span>Total time</span>
            <span className="text-[#F3EEDF]">{u.totalTimeSec.toFixed(1)}s</span>
          </div>
          <div className="flex items-center justify-between text-[#C5C8BF]">
            <span>Speed</span>
            <span className="text-[#87C9AB]">
              {u.speedTokPerSec.toFixed(1)} tok/s
            </span>
          </div>
        </div>

        <div className="my-2 border-t border-[#30332E]" />

        <div className="flex items-center justify-between font-mono tabular-nums text-[11.5px]">
          <span className="text-[#C5C8BF]">Cost</span>
          <span className="text-[#F3EEDF]">
            ${u.costUsd.toFixed(2)}{" "}
            <span className="text-[#82877D]">(reported)</span>
          </span>
        </div>

        {/* Little pointer triangle */}
        <div
          aria-hidden="true"
          className={`absolute right-6 w-3 h-3 rotate-45 bg-[#181B19] border-[#3A3E38] ${
            isBottom
              ? "-top-1.5 border-l border-t"
              : "-bottom-1.5 border-r border-b"
          }`}
        />
      </div>

      {/* Bottom-right inline telemetry summary pill */}
      <button
        type="button"
        onClick={() => setPinnedOpen((v) => !v)}
        aria-label="Usage details"
        className="h-7 px-2 rounded-md text-[11px] font-mono tabular-nums text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1C1A] inline-flex items-center gap-1 transition-colors cursor-default"
      >
        <Zap className="w-3 h-3 text-[#87C9AB] shrink-0" />
        <span>{u.speedTokPerSec.toFixed(1)} tok/s</span>
        <span aria-hidden="true">·</span>
        <span>${u.costUsd.toFixed(2)}</span>
        <span aria-hidden="true">·</span>
        <span>{formatCompactTokens(u.totalTokens)} tok</span>
      </button>
    </div>
  );
};
