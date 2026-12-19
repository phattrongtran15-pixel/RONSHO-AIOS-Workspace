import React from "react";

export interface WorkspaceEmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  starters?: string[];
  onPickStarter?: (prompt: string) => void;
}

export const WorkspaceEmptyState: React.FC<WorkspaceEmptyStateProps> = ({
  icon,
  title,
  description,
  starters = [],
  onPickStarter,
}) => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[var(--rs-accent)]">
          {icon}
        </div>
      )}
      <h2 className="text-lg font-semibold text-[var(--rs-text)]">{title}</h2>
      {description && (
        <p className="mt-1.5 max-w-md text-xs text-[var(--rs-text-muted)] leading-relaxed">
          {description}
        </p>
      )}
      {starters.length > 0 && onPickStarter && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 max-w-2xl">
          {starters.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onPickStarter(s)}
              className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3.5 py-2 text-xs text-[var(--rs-text-secondary)] hover:bg-[var(--rs-hover)] hover:text-[var(--rs-text)] transition-colors text-left"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
