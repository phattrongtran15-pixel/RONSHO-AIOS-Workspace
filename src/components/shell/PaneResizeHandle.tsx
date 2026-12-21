import React from 'react';
import type { ResizeEdge } from './resizablePaneUtils';

interface PaneResizeHandleProps {
  edge: ResizeEdge;
  isDragging: boolean;
  collapseArmed?: boolean;
  testId?: string;
  label?: string;
  handleProps: React.HTMLAttributes<HTMLDivElement>;
}

/**
 * Tactile, invisible-at-rest vertical drag handle for resizing sidebars & drawers.
 * Double-click resets to default width; dragging past threshold softly signals snap-collapse.
 */
export const PaneResizeHandle: React.FC<PaneResizeHandleProps> = ({
  edge,
  isDragging,
  collapseArmed = false,
  testId = 'sidebar-resize-handle',
  label = 'Kéo để co giãn độ rộng thanh bên (nhấn đúp để đặt lại)',
  handleProps,
}) => {
  const positionClass = edge === 'right' ? '-right-1.5' : '-left-1.5';

  return (
    <div
      {...handleProps}
      data-testid={testId}
      aria-label={label}
      title={label}
      className={`group hidden md:flex items-center justify-center absolute top-0 bottom-0 ${positionClass} w-3 z-20 cursor-col-resize select-none touch-none focus:outline-none`}
    >
      {/* Hairline guide that reveals softly on hover or drag */}
      <span
        aria-hidden="true"
        className={`h-full transition-all duration-150 ${
          collapseArmed
            ? 'w-[2px] bg-[var(--status-warn)]'
            : isDragging
              ? 'w-[2px] bg-[var(--border-strong)]'
              : 'w-[1.5px] bg-transparent group-hover:bg-[var(--border-strong)]/80 group-focus-visible:bg-[var(--border-strong)]'
        }`}
      />
      {/* Subtle centered tactile grip pill on hover/drag */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 w-[3px] h-7 rounded-full transition-opacity duration-150 ${
          collapseArmed
            ? 'bg-[var(--status-warn)] opacity-100'
            : isDragging
              ? 'bg-[var(--text-secondary)] opacity-90'
              : 'bg-[var(--text-muted)] opacity-0 group-hover:opacity-65'
        }`}
      />
    </div>
  );
};
