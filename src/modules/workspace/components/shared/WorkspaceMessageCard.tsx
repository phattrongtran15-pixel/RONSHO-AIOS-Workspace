import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

export interface WorkspaceMessageCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  accent?: boolean;
  copyText?: string;
  children: React.ReactNode;
}

export const WorkspaceMessageCard: React.FC<WorkspaceMessageCardProps> = ({
  title,
  subtitle,
  badge,
  accent = false,
  copyText,
  children,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors ${
        accent
          ? "bg-[var(--rs-elevated)] border-[var(--rs-border-strong)]"
          : "bg-[var(--rs-surface)] border-[var(--rs-border)]"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-[var(--rs-text)] truncate">{title}</span>
          {badge && (
            <span className="rounded-full bg-[var(--rs-subtle)] border border-[var(--rs-border)] px-2 py-0.5 text-[10px] font-medium text-[var(--rs-text-secondary)]">
              {badge}
            </span>
          )}
          {subtitle && (
            <span className="text-[11px] text-[var(--rs-text-muted)] truncate">{subtitle}</span>
          )}
        </div>
        {copyText && (
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[var(--rs-text-muted)] hover:bg-[var(--rs-hover)] hover:text-[var(--rs-text)]"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            {copied ? "Đã copy" : "Copy"}
          </button>
        )}
      </div>
      <div className="text-sm text-[var(--rs-text)] leading-relaxed">{children}</div>
    </div>
  );
};
