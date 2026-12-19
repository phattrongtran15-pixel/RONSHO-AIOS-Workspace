import React, { useEffect, useMemo, useState } from "react";
import type { WorkspaceMessage } from "../contracts/harness";

interface ConversationTimelineRailProps {
  messages: WorkspaceMessage[];
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}

function formatCompactRelativeTime(isoString: string, nowMs: number): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return "now";
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return "now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d`;
  const diffMo = Math.floor(diffDay / 30);
  return `${diffMo}mo`;
}

export const ConversationTimelineRail: React.FC<
  ConversationTimelineRailProps
> = ({ messages, scrollContainerRef }) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeId, setActiveId] = useState<string | null>(null);

  // Build turn markers (pair user/assistant turns or every user turn + standalone assistant turns)
  const turnMarkers = useMemo(() => {
    const markers: Array<{
      id: string;
      created_at_utc: string;
      preview: string;
      role: "user" | "assistant" | "system";
    }> = [];
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      if (m.role === "user" || i === 0 || messages[i - 1]?.role !== "user") {
        const snippet = (m.content || "").replace(/\s+/g, " ").trim().slice(0, 48);
        markers.push({
          id: m.message_id,
          created_at_utc: m.created_at_utc,
          preview: snippet || (m.role === "user" ? "User turn" : "AI reply"),
          role: m.role,
        });
      }
    }
    return markers;
  }, [messages]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const root = scrollContainerRef.current;
    if (!root || turnMarkers.length === 0) return;

    const elements = turnMarkers
      .map((m) => root.querySelector<HTMLElement>(`[data-msg-id="${m.id}"]`))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;
    setActiveId((prev) =>
      prev && turnMarkers.some((m) => m.id === prev)
        ? prev
        : turnMarkers[turnMarkers.length - 1].id
    );

    const visibleMap = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const msgId = (entry.target as HTMLElement).dataset.msgId;
          if (!msgId) continue;
          if (entry.isIntersecting) {
            visibleMap.set(msgId, entry.intersectionRatio);
          } else {
            visibleMap.delete(msgId);
          }
        }
        if (visibleMap.size > 0) {
          let bestId: string | null = null;
          let bestRatio = -1;
          for (const [id, ratio] of visibleMap.entries()) {
            if (ratio >= bestRatio) {
              bestRatio = ratio;
              bestId = id;
            }
          }
          if (bestId) setActiveId(bestId);
        }
      },
      {
        root,
        rootMargin: "-10% 0px -55% 0px",
        threshold: [0, 0.15, 0.5, 1],
      }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [scrollContainerRef, turnMarkers]);

  if (turnMarkers.length < 2) return null;

  const handleJump = (msgId: string) => {
    const root = scrollContainerRef.current;
    const target = root?.querySelector<HTMLElement>(`[data-msg-id="${msgId}"]`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveId(msgId);
    }
  };

  return (
    <nav
      aria-label="Conversation timeline"
      data-testid="conversation-timeline-rail"
      className="hidden md:flex flex-col items-center shrink-0 w-12 py-3 px-1 border-r border-[#242723]/70 bg-[#0B0D0C]/80 overflow-y-auto select-none"
    >
      <div className="relative flex flex-col items-center gap-1.5 w-full">
        {turnMarkers.map((marker) => {
          const isActive = activeId === marker.id;
          const label = formatCompactRelativeTime(marker.created_at_utc, nowMs);
          return (
            <button
              key={marker.id}
              type="button"
              onClick={() => handleJump(marker.id)}
              title={`${label} — ${marker.preview}`}
              aria-current={isActive ? "location" : undefined}
              className={`w-full py-1 px-1 rounded-md font-mono text-[10px] leading-none text-center transition-all ${
                isActive
                  ? "bg-[#FF790F]/20 text-[#FF9D4D] border border-[#FF790F]/45 font-semibold shadow-sm"
                  : "text-[#6E736B] hover:text-[#D5D1C4] hover:bg-[#1A1C1A] border border-transparent"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
