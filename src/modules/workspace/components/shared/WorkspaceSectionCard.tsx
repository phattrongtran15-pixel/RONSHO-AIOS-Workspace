import React from "react";

export interface WorkspaceSectionCardProps {
  title: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export const WorkspaceSectionCard: React.FC<WorkspaceSectionCardProps> = ({
  title,
  icon,
  headerRight,
  children,
}) => {
  return (
    <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          {icon}
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--rs-text-secondary)] truncate">
            {title}
          </h4>
        </div>
        {headerRight}
      </div>
      {children}
    </div>
  );
};
