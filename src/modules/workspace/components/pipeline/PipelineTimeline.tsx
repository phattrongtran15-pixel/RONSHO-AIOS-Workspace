import React, { useEffect, useRef } from "react";
import { Clock, Cpu, Sparkles, Workflow, Wrench } from "lucide-react";
import { PipelineMessage, PipelineProject } from "./types";

interface PipelineTimelineProps {
  pipeline: PipelineProject | null;
  messages: PipelineMessage[];
  running: boolean;
  onPickStarter: (prompt: string) => void;
}

const STARTER_PROMPTS = [
  "Thiết kế một ứng dụng quản lý tài chính cá nhân tối giản cho người đi làm — chạy đủ chuỗi 1 → N",
  "Đề xuất kiến trúc hệ thống đặt lịch hẹn tự động cho phòng khám vừa và nhỏ, kèm bản mẫu [ARTIFACT]",
  "Kiểm tra kế hoạch đồng bộ công việc giữa Web AI và máy cục bộ System_AIOS",
];

export const PipelineTimeline: React.FC<PipelineTimelineProps> = ({
  pipeline,
  messages,
  running,
  onPickStarter,
}) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, running]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-6 py-12">
        <div className="w-14 h-14 rounded-2xl bg-[var(--rs-surface)] border border-[var(--rs-border)] flex items-center justify-center mb-5 shadow-lg">
          <Workflow className="w-7 h-7 text-[#FF790F]" />
        </div>
        <h1 className="text-2xl font-semibold text-[var(--rs-text)] tracking-tight text-center">
          {pipeline?.name || "Pipeline Chat"}
        </h1>
        <p className="text-sm text-[var(--rs-text-muted)] mt-2 text-center max-w-lg">
          {pipeline?.description ||
            "Đề bài đi tuần tự từ Bước 1 → Bước N. Kết quả của bước trước là đầu vào cho bước kế tiếp."}
        </p>

        <div className="mt-8 w-full max-w-2xl space-y-2.5">
          {STARTER_PROMPTS.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onPickStarter(item)}
              className="w-full text-left px-4 py-3 rounded-xl bg-[var(--rs-surface)] hover:bg-[var(--rs-elevated)] border border-[var(--rs-border)] hover:border-[#FF790F]/40 text-sm text-[var(--rs-text-secondary)] transition-colors flex items-center gap-3"
            >
              <Sparkles className="w-4 h-4 text-[#FF790F] shrink-0" />
              <span>{item}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">
      <div className="max-w-3xl mx-auto space-y-5">
        {messages.map((m) => {
          const isUser = m.sender_type === "user";
          if (isUser) {
            return (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[82%] rounded-2xl bg-[var(--rs-elevated)] border border-[var(--rs-border)] px-4 py-3 text-sm text-[var(--rs-text)] leading-relaxed whitespace-pre-wrap">
                  {m.content}
                </div>
              </div>
            );
          }

          return (
            <div
              key={m.id}
              className="rounded-2xl bg-[var(--rs-surface)] border border-[var(--rs-border)] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--rs-border)]">
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded-full bg-[#FF790F]/15 border border-[#FF790F]/30 text-[11px] font-semibold text-[#FF790F]">
                    Bước {m.step_order || 1}
                  </span>
                  <span className="text-sm font-semibold text-[var(--rs-text)]">{m.sender_name}</span>
                  {m.sender_title && (
                    <span className="text-xs text-[var(--rs-text-muted)]">· {m.sender_title}</span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px] text-[var(--rs-text-muted)]">
                  {m.model && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--rs-hover)]">
                      <Cpu className="w-3 h-3 text-[var(--rs-text-muted)]" />
                      {m.provider}/{m.model}
                    </span>
                  )}
                  {m.latency_ms > 0 && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {(m.latency_ms / 1000).toFixed(1)}s
                    </span>
                  )}
                </div>
              </div>

              <div className="text-[14px] text-[var(--rs-text)] leading-relaxed whitespace-pre-wrap">
                {m.content}
              </div>

              {m.tools_used && m.tools_used.length > 0 && (
                <div className="pt-1 flex flex-wrap items-center gap-1.5">
                  <Wrench className="w-3 h-3 text-[var(--rs-text-muted)]" />
                  {m.tools_used.map((t) => (
                    <span
                      key={t}
                      className="text-[10.5px] px-2 py-0.5 rounded-md bg-[var(--rs-subtle)] border border-[var(--rs-border)] text-[var(--rs-text-muted)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {running && (
          <div className="rounded-2xl bg-[var(--rs-surface)] border border-[#FF790F]/30 px-4 py-3.5 text-sm text-[var(--rs-text-secondary)] flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-[#FF790F] animate-pulse" />
            <span>Đang chạy tuần tự các bước trong chuỗi Pipeline...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
