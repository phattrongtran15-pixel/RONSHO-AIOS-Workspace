import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  clampPaneWidth,
  computeResizedPane,
  readPersistedPaneWidth,
  writePersistedPaneWidth,
  type ResizeEdge,
} from './resizablePaneUtils';

export interface UseResizablePaneOptions {
  storageKey: string;
  defaultWidth: number;
  minWidth: number;
  maxWidth: number;
  edge: ResizeEdge;
  collapseThreshold?: number;
  onCollapse?: () => void;
}

export function useResizablePane({
  storageKey,
  defaultWidth,
  minWidth,
  maxWidth,
  edge,
  collapseThreshold,
  onCollapse,
}: UseResizablePaneOptions) {
  const [width, setWidth] = useState<number>(() =>
    readPersistedPaneWidth(storageKey, defaultWidth, minWidth, maxWidth)
  );
  const [isDragging, setIsDragging] = useState(false);
  const [collapseArmed, setCollapseArmed] = useState(false);

  const widthRef = useRef(width);
  widthRef.current = width;

  const dragStateRef = useRef<{
    startX: number;
    startWidth: number;
    shouldCollapse: boolean;
  } | null>(null);

  const persistWidth = useCallback(
    (nextWidth: number) => {
      const clamped = clampPaneWidth(nextWidth, minWidth, maxWidth);
      setWidth(clamped);
      writePersistedPaneWidth(storageKey, clamped);
    },
    [storageKey, minWidth, maxWidth]
  );

  const resetWidth = useCallback(() => {
    persistWidth(defaultWidth);
  }, [persistWidth, defaultWidth]);

  // Keep persisted sidebar width synchronized across tabs/sessions
  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key !== storageKey) return;
      setWidth(readPersistedPaneWidth(storageKey, defaultWidth, minWidth, maxWidth));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storageKey, defaultWidth, minWidth, maxWidth]);

  useEffect(() => {
    if (!isDragging) return;
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
    };
  }, [isDragging]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      dragStateRef.current = {
        startX: e.clientX,
        startWidth: widthRef.current,
        shouldCollapse: false,
      };
      setIsDragging(true);
      setCollapseArmed(false);
    },
    []
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const calc = computeResizedPane({
        startWidth: drag.startWidth,
        deltaX: e.clientX - drag.startX,
        edge,
        minWidth,
        maxWidth,
        collapseThreshold,
      });
      drag.shouldCollapse = calc.shouldCollapse;
      setCollapseArmed(calc.shouldCollapse);
      setWidth(calc.width);
    },
    [edge, minWidth, maxWidth, collapseThreshold]
  );

  const finishDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      const shouldCollapse = drag.shouldCollapse;
      dragStateRef.current = null;
      setIsDragging(false);
      setCollapseArmed(false);

      if (shouldCollapse && onCollapse) {
        onCollapse();
      } else {
        writePersistedPaneWidth(storageKey, widthRef.current);
      }
    },
    [onCollapse, storageKey]
  );

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const step = e.shiftKey ? 32 : 16;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        persistWidth(widthRef.current + (edge === 'right' ? step : -step));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        persistWidth(widthRef.current + (edge === 'right' ? -step : step));
      } else if (e.key === 'Home') {
        e.preventDefault();
        persistWidth(minWidth);
      } else if (e.key === 'End') {
        e.preventDefault();
        persistWidth(maxWidth);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        resetWidth();
      }
    },
    [edge, minWidth, maxWidth, persistWidth, resetWidth]
  );

  return {
    width,
    isDragging,
    collapseArmed,
    resetWidth,
    handleProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
      onDoubleClick: resetWidth,
      onKeyDown,
      role: 'separator' as const,
      tabIndex: 0,
      'aria-orientation': 'vertical' as const,
      'aria-valuemin': minWidth,
      'aria-valuemax': maxWidth,
      'aria-valuenow': width,
    },
  };
}
