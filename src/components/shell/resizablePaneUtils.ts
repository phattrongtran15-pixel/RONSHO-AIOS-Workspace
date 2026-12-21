export type ResizeEdge = 'right' | 'left';

export interface ResizeCalculationInput {
  startWidth: number;
  deltaX: number;
  edge: ResizeEdge;
  minWidth: number;
  maxWidth: number;
  collapseThreshold?: number;
}

export interface ResizeCalculationResult {
  width: number;
  rawWidth: number;
  shouldCollapse: boolean;
}

export function clampPaneWidth(value: number, minWidth: number, maxWidth: number): number {
  if (!Number.isFinite(value)) return minWidth;
  return Math.round(Math.min(maxWidth, Math.max(minWidth, value)));
}

/**
 * Computes next sidebar width from pointer horizontal delta.
 * - `edge: 'right'` (left sidebar): dragging right (+deltaX) expands width.
 * - `edge: 'left'` (right panel/drawer): dragging left (-deltaX) expands width.
 * Flags `shouldCollapse` if user intentionally drags far past the collapse threshold.
 */
export function computeResizedPane({
  startWidth,
  deltaX,
  edge,
  minWidth,
  maxWidth,
  collapseThreshold,
}: ResizeCalculationInput): ResizeCalculationResult {
  const signedDelta = edge === 'right' ? deltaX : -deltaX;
  const rawWidth = startWidth + signedDelta;
  const shouldCollapse =
    typeof collapseThreshold === 'number' && rawWidth <= collapseThreshold;
  const width = clampPaneWidth(rawWidth, minWidth, maxWidth);
  return { width, rawWidth, shouldCollapse };
}

export function readPersistedPaneWidth(
  storageKey: string,
  defaultWidth: number,
  minWidth: number,
  maxWidth: number
): number {
  if (typeof window === 'undefined') return defaultWidth;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return defaultWidth;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return defaultWidth;
    return clampPaneWidth(parsed, minWidth, maxWidth);
  } catch {
    return defaultWidth;
  }
}

export function writePersistedPaneWidth(storageKey: string, width: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, String(Math.round(width)));
  } catch {
    // Ignore quota or storage restriction errors
  }
}
