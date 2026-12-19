import type { CSSProperties } from 'react';
import { CANONICAL_MODULE_TAXONOMY } from '../data/moduleTaxonomy';
import type { AutomationLayerItem } from '../components/automation/automationTypes';
import type { EnrichedWorkItem, QuadrantCode } from '../components/work/workBoardModel';
import { SIGNAL_SPECS, type ExecutiveDomainFilter, type SignalSeverity } from './unifiedShellLogic';

export const RECHARTS_GRID_STROKE = 'var(--border-hairline)';

export const RECHARTS_AXIS_TICK = {
  fontSize: 10.5,
  fill: 'var(--text-secondary)',
} as const;

export const RECHARTS_Y_TICK = {
  fontSize: 10.5,
  fill: 'var(--text-muted)',
} as const;

export const RECHARTS_TOOLTIP_CONTENT_STYLE: CSSProperties = {
  backgroundColor: 'var(--bg-surface)',
  border: '1px solid var(--border-strong)',
  borderRadius: 10,
  padding: '8px 12px',
  fontSize: 11.5,
  color: 'var(--text-primary)',
  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.24)',
};

export const RECHARTS_TOOLTIP_LABEL_STYLE: CSSProperties = {
  color: 'var(--text-primary)',
  fontWeight: 600,
  marginBottom: 4,
};

export const RECHARTS_TOOLTIP_ITEM_STYLE: CSSProperties = {
  color: 'var(--text-secondary)',
  fontWeight: 500,
};

export const RECHARTS_LABEL_STYLE: CSSProperties = {
  fill: 'var(--text-primary)',
  fontSize: 10.5,
  fontWeight: 600,
  fontVariantNumeric: 'tabular-nums',
};

export interface FolderTelemetryPoint {
  folderId: 'REPORTS' | 'AI_WORKSPACE' | 'PROJECTS';
  filterKey: Exclude<ExecutiveDomainFilter, 'ALL'>;
  labelVi: string;
  reports: number;
  readyPct: number;
  severity: SignalSeverity;
  fill: string;
}

const FOLDER_READINESS_BASELINE: Record<'REPORTS' | 'AI_WORKSPACE' | 'PROJECTS', number> = {
  REPORTS: 100,
  AI_WORKSPACE: 96,
  PROJECTS: 95,
};

export function buildFolderChartSeries(
  activeFilter: ExecutiveDomainFilter = 'ALL'
): FolderTelemetryPoint[] {
  const defs: Array<{
    folderId: 'REPORTS' | 'AI_WORKSPACE' | 'PROJECTS';
    filterKey: Exclude<ExecutiveDomainFilter, 'ALL'>;
    labelVi: string;
  }> = [
    { folderId: 'REPORTS', filterKey: 'SYSTEM_CONTROL', labelVi: 'System Control' },
    { folderId: 'AI_WORKSPACE', filterKey: 'AI_SPACE', labelVi: 'Workspace AI' },
    { folderId: 'PROJECTS', filterKey: 'MORE', labelVi: 'More' },
  ];

  return defs.map((d) => {
    const reports = CANONICAL_MODULE_TAXONOMY.filter((m) => m.workspaceDomain === d.folderId).length;
    const readyPct = FOLDER_READINESS_BASELINE[d.folderId];
    const severity: SignalSeverity =
      readyPct >= 98 ? 'nominal' : readyPct >= 94 ? 'warning' : 'critical';
    return {
      folderId: d.folderId,
      filterKey: d.filterKey,
      labelVi: d.labelVi,
      reports,
      readyPct,
      severity,
      fill:
        activeFilter === 'ALL' || activeFilter === d.filterKey
          ? SIGNAL_SPECS[severity].hex
          : 'rgba(148, 163, 184, 0.32)',
    };
  });
}

export interface AutomationLayerChartPoint {
  code: string;
  label: string;
  active: number;
  inactive: number;
  total: number;
  status: string;
  fill: string;
}

export function buildAutomationLayerChartData(
  layers: AutomationLayerItem[]
): AutomationLayerChartPoint[] {
  return layers.map((layer) => {
    const active = Math.max(0, layer.active_count ?? 0);
    const total = Math.max(active, layer.total_count ?? active);
    const inactive = Math.max(0, total - active);
    const fill =
      layer.status === 'OK' || layer.status === 'READY' || layer.status === 'ONLINE'
        ? SIGNAL_SPECS.nominal.hex
        : layer.status === 'DEGRADED' || layer.status === 'WARN' || layer.status === 'NO_DATA'
          ? SIGNAL_SPECS.warning.hex
          : SIGNAL_SPECS.critical.hex;
    return {
      code: layer.code,
      label: `Lớp ${layer.code}`,
      active,
      inactive,
      total,
      status: layer.status,
      fill,
    };
  });
}

export interface QuadrantAgePoint {
  quadrant: QuadrantCode;
  label: string;
  lt24: number;
  d13: number;
  gt3: number;
  shipped: number;
  total: number;
}

export function buildDispatchQuadrantAgeSeries(items: EnrichedWorkItem[]): QuadrantAgePoint[] {
  const order: Array<{ code: QuadrantCode; label: string }> = [
    { code: 'Q1', label: 'Q1 · Làm ngay' },
    { code: 'Q2', label: 'Q2 · Lên lịch' },
    { code: 'Q3', label: 'Q3 · AI tự xử' },
    { code: 'Q4', label: 'Q4 · Gọn / Đóng' },
  ];

  return order.map(({ code, label }) => {
    const sub = items.filter((w) => w.quadrantCode === code);
    let lt24 = 0;
    let d13 = 0;
    let gt3 = 0;
    let shipped = 0;
    for (const w of sub) {
      if (w.station === 'ship') shipped += 1;
      else if (w.ageBucket === 'LT_24H') lt24 += 1;
      else if (w.ageBucket === 'D1_3') d13 += 1;
      else gt3 += 1;
    }
    return { quadrant: code, label, lt24, d13, gt3, shipped, total: sub.length };
  });
}
