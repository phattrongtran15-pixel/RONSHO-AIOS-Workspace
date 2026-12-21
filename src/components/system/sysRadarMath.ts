/**
 * Pure scale & tick calculation helpers for SYS-05 Signal Radar bar charts.
 * Ensures clean round Y-axis increments (steps of 5 or 10) instead of awkward 0/6/12/18 or 0/7/14/21.
 */
export interface CleanAxisScale {
  domainMax: number;
  ticks: number[];
}

export function computeCleanBarAxisScale(values: number[], minCeiling = 10): CleanAxisScale {
  const maxVal = values.reduce((acc, v) => (Number.isFinite(v) && v > acc ? v : acc), 0);
  const rawMax = Math.max(maxVal, minCeiling);

  let step = 5;
  if (rawMax > 120) step = 50;
  else if (rawMax > 60) step = 20;
  else if (rawMax > 30) step = 10;
  else step = 5;

  // Ensure at least 1 step headroom above max bar so top value labels never clip
  const paddedMax = maxVal >= rawMax ? maxVal + Math.ceil(step * 0.4) : rawMax;
  const domainMax = Math.max(minCeiling, Math.ceil(paddedMax / step) * step);

  const ticks: number[] = [];
  for (let v = 0; v <= domainMax; v += step) {
    ticks.push(v);
  }
  return { domainMax, ticks };
}
