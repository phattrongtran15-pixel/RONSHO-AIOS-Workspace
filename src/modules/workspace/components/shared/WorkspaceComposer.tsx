import React from "react";
import { Send, Square } from "lucide-react";

export interface WorkspaceComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  running?: boolean;
  placeholder?: string;
  sendLabel?: string;
  stopLabel?: string;
  rows?: number;
  leftMeta?: React.ReactNode;
}

export const WorkspaceComposer: React.FC<WorkspaceComposerProps> = ({
  value,
  onChange,
  onSend,
  onStop,
  running = false,
  placeholder = "Nhập yêu cầu...",
  sendLabel = "Gửi",
  stopLabel = "Dừng",
  rows = 2,
  leftMeta,
}) => {
  return (
    <div className="px-6 pb-5 pt-2">
      <div className="max-w-3xl mx-auto rounded-2xl bg-[var(--rs-surface)] border border-[var(--rs-border)] focus-within:border-[var(--rs-accent)]/50 transition-colors p-3">
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (!running && value.trim()) onSend();
            }
          }}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm text-[var(--rs-text)] placeholder:text-[var(--rs-text-muted)] resize-none focus:outline-none"
        />
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[var(--rs-text-muted)]">
          <div className="flex items-center gap-2 overflow-x-auto min-w-0">
            {leftMeta}
          </div>
          {running && onStop ? (
            <button
              type="button"
              onClick={onStop}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-500/20 text-red-600 dark:text-red-300 hover:bg-red-500/30 font-medium shrink-0"
            >
              <Square className="w-3.5 h-3.5" /> {stopLabel}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSend}
              disabled={!value.trim() || running}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FF790F] text-black font-semibold hover:bg-[#ff8c32] disabled:opacity-40 shrink-0"
            >
              <Send className="w-3.5 h-3.5" /> {sendLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
