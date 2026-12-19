import React from "react";
import { ArrowRight, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { PipelineStep } from "./types";

interface PipelineFlowBarProps {
  steps: PipelineStep[];
  running: boolean;
  onClickStep: (step: PipelineStep) => void;
}

export const PipelineFlowBar: React.FC<PipelineFlowBarProps> = ({
  steps,
  running,
  onClickStep,
}) => {
  const activeSteps = steps.filter((s) => s.enabled);

  return (
    <div className="px-6 py-2.5 border-b border-[var(--rs-border)] bg-[var(--rs-surface)]/80 flex items-center gap-2 overflow-x-auto no-scrollbar">
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--rs-hover)] border border-[var(--rs-border)] text-[11.5px] text-[var(--rs-text-secondary)] shrink-0">
        <Sparkles className="w-3 h-3 text-[#FF790F]" />
        <span>Đề bài</span>
      </div>

      {activeSteps.map((step, idx) => (
        <React.Fragment key={step.id}>
          <ArrowRight className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
          <button
            type="button"
            onClick={() => onClickStep(step)}
            title={`Bước ${idx + 1}: ${step.name} (@${step.handle}) — ${step.title}`}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--rs-subtle)] hover:bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-[11.5px] text-[var(--rs-text)] transition-colors shrink-0"
          >
            <span
              className="w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center text-black shrink-0"
              style={{ backgroundColor: step.color || "#FF790F" }}
            >
              {idx + 1}
            </span>
            <span className="font-medium max-w-[130px] truncate">{step.name}</span>
            {step.runtime === "local" && (
              <span className="text-[9.5px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 uppercase">
                Local
              </span>
            )}
            {step.runtime === "web" && (
              <span className="text-[9.5px] px-1 py-0.2 rounded bg-sky-500/20 text-sky-700 dark:text-sky-300 uppercase">
                Web
              </span>
            )}
          </button>
        </React.Fragment>
      ))}

      <ArrowRight className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF790F]/10 border border-[#FF790F]/25 text-[11.5px] text-[#FF790F] shrink-0">
        {running ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : (
          <CheckCircle2 className="w-3 h-3" />
        )}
        <span>{running ? "Đang chạy chuỗi..." : "Đầu ra"}</span>
      </div>
    </div>
  );
};
