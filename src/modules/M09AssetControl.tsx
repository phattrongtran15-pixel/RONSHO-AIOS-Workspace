import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  Download,
  FileJson,
  Layers,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { useControlCenter } from '../state/ControlCenterContext';
import type {
  AssetConsoleTab,
  SelectedAssetDetail,
  UnifiedAssetCatalogPayload,
} from '../components/assets/unifiedAssetTypes';
import { AssetDbTable } from '../components/assets/AssetDbTable';
import { AssetDetailDrawer } from '../components/assets/AssetDetailDrawer';
import { AssetMultiFilterPopover } from '../components/assets/AssetMultiFilterPopover';
import { AssetPillarsTables } from '../components/assets/AssetPillarsTables';
import { GovernanceIssuesReport } from '../components/assets/GovernanceIssuesReport';
import {
  ALL_FILE_FORMAT_BUCKETS,
  ALL_FUNCTIONAL_ROLE_BUCKETS,
  ALL_PLACEMENT_BUCKETS,
  CANONICAL_PLACEMENT_META,
  EMPTY_EXCLUSION_FILTER,
  FILE_FORMAT_META,
  FUNCTIONAL_ROLE_META,
  analyzeCompositionDiagnostics,
  analyzePlacementActions,
  buildAssetsCsv,
  buildB09ChecklistMarkdown,
  buildFileOnlyFormatSlices,
  buildGovernanceIssues,
  classifyAssetHealth,
  classifyCanonicalPlacement,
  classifyFileFormat,
  classifyFunctionalRole,
  countActiveExclusionGroups,
  countAssetHealth,
  detectDomainNamingDrift,
  evaluateProductIntegrity,
  extractB09Target,
  filterDbAssets,
  formatSnapshotAgeVi,
  isolateOrRestore,
  type AssetExclusionFilter,
  type CanonicalPlacementBucket,
  type CompositionRatioMetric,
  type FileFormatBucket,
  type FunctionalRoleBucket,
  type GovernanceIssueItem,
} from '../components/assets/assetGovernanceUtils';
import {
  RECHARTS_TOOLTIP_CONTENT_STYLE,
  RECHARTS_TOOLTIP_ITEM_STYLE,
  RECHARTS_TOOLTIP_LABEL_STYLE,
} from '../utils/rechartsTheme';

const MONO = { fontFamily: 'var(--font-mono)' };
const SERIF = { fontFamily: 'var(--font-display)' };

type CompositionMode = 'FILE_FORMAT' | 'FUNCTIONAL_ROLE';

function triggerBrowserDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface DonutSliceItem {
  key: string;
  label: string;
  count: number;
  pct: number;
  color: string;
  desc?: string;
  excluded: boolean;
  isolated: boolean;
}

const RATIO_STATUS_META: Record<
  CompositionRatioMetric['status'],
  { label: string; cls: string }
> = {
  BALANCED: { label: 'Cân đối', cls: 'text-emerald-600 dark:text-emerald-400' },
  LOW: { label: 'Thiếu', cls: 'text-amber-600 dark:text-amber-400' },
  HIGH: { label: 'Cao', cls: 'text-amber-600 dark:text-amber-400' },
  INFO: { label: 'Tách lớp', cls: 'text-[var(--text-muted)]' },
};

function LargeDonutCard({
  testId,
  title,
  subtitle,
  headerRight,
  total,
  centerLabel,
  slices,
  emptyLabel = 'Không có mục phù hợp trong phạm vi đang lọc.',
  onClickSlice,
  footer,
}: {
  testId: string;
  title: string;
  subtitle: string;
  headerRight?: React.ReactNode;
  total: number;
  centerLabel: string;
  slices: DonutSliceItem[];
  emptyLabel?: string;
  onClickSlice: (key: string) => void;
  footer?: React.ReactNode;
}) {
  const hasData = total > 0 && slices.length > 0;

  return (
    <div
      data-testid={testId}
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col gap-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-medium text-[var(--text-primary)] truncate" style={SERIF}>
            {title}
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] truncate" style={MONO} title={subtitle}>
            {subtitle}
          </p>
        </div>
        {headerRight}
      </div>

      {/* SYMMETRIC LARGE DONUT (192x192) + BOUNDED FIXED-HEIGHT LEGEND ZONE */}
      <div className="grid grid-cols-1 sm:grid-cols-[192px_1fr] items-center gap-5">
        <div className="relative h-[192px] w-[192px] mx-auto shrink-0">
          {hasData ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={slices.length > 1 ? 1.5 : 0}
                  stroke="none"
                  isAnimationActive={false}
                  onClick={(entry) => {
                    if (entry?.key) onClickSlice(String(entry.key));
                  }}
                >
                  {slices.map((d) => (
                    <Cell
                      key={d.key}
                      fill={d.color}
                      fillOpacity={d.excluded ? 0.18 : 1}
                      className="cursor-pointer outline-none"
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, name) => {
                    const num = Number(val ?? 0);
                    return [
                      `${num.toLocaleString()} mục (${((num / Math.max(1, total)) * 100).toFixed(1)}%)`,
                      String(name ?? ''),
                    ];
                  }}
                  contentStyle={RECHARTS_TOOLTIP_CONTENT_STYLE}
                  labelStyle={RECHARTS_TOOLTIP_LABEL_STYLE}
                  itemStyle={RECHARTS_TOOLTIP_ITEM_STYLE}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-[172px] h-[172px] rounded-full border-[18px] border-dashed border-[var(--border-hairline)]" />
            </div>
          )}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span
              className="text-[20px] font-semibold tabular-nums text-[var(--text-primary)] leading-none"
              style={MONO}
            >
              {total.toLocaleString()}
            </span>
            <span className="text-[10.5px] text-[var(--text-muted)] mt-1" style={MONO}>
              {centerLabel}
            </span>
          </div>
        </div>

        {/* STRICTLY BOUNDED LEGEND ZONE — NEVER EXPANDS BEYOND DONUT HEIGHT */}
        <div
          className="h-[192px] flex flex-col justify-center gap-1 overflow-y-auto pr-1 min-w-0"
          role="list"
          aria-label={title}
        >
          {hasData ? (
            slices.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={item.isolated}
                title={
                  item.desc ??
                  `${item.label}: ${item.count.toLocaleString()} mục (${item.pct.toFixed(1)}%)`
                }
                onClick={() => onClickSlice(item.key)}
                className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-sm text-left transition-colors cursor-pointer ${
                  item.isolated
                    ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-primary)]'
                    : item.excluded
                    ? 'opacity-40 hover:opacity-75'
                    : 'hover:bg-[var(--bg-hover)]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-[12px] font-medium text-[var(--text-primary)] truncate">
                    {item.label}
                  </span>
                </span>
                <span
                  className="text-[11.5px] tabular-nums text-[var(--text-secondary)] whitespace-nowrap shrink-0"
                  style={MONO}
                >
                  <strong className="text-[var(--text-primary)]">
                    {item.pct < 0.1 ? '<0.1%' : `${item.pct.toFixed(1)}%`}
                  </strong>{' '}
                  <span className="text-[var(--text-muted)]">· {item.count.toLocaleString()}</span>
                </span>
              </button>
            ))
          ) : (
            <div className="px-2.5 py-4 text-[11.5px] text-[var(--text-muted)] text-center">
              {emptyLabel}
            </div>
          )}
        </div>
      </div>

      {footer && (
        <div className="mt-auto pt-3 border-t border-[var(--border-hairline)]">{footer}</div>
      )}
    </div>
  );
}

export const M09AssetControl: React.FC = () => {
  const { snapshot, navigate } = useControlCenter();
  const [catalog, setCatalog] = useState<UnifiedAssetCatalogPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [tab, setTab] = useState<AssetConsoleTab>('ASSETS_DB');
  const [compositionMode, setCompositionMode] = useState<CompositionMode>('FILE_FORMAT');
  const [criteria, setCriteria] = useState<AssetExclusionFilter>(EMPTY_EXCLUSION_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedChecklist, setCopiedChecklist] = useState(false);
  const [detail, setDetail] = useState<SelectedAssetDetail | null>(null);

  const exportRef = useRef<HTMLDivElement | null>(null);
  const tableSectionRef = useRef<HTMLElement | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setLoadErr(null);
    try {
      const r = await fetch(`/unified_asset_catalog.json?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = (await r.json()) as UnifiedAssetCatalogPayload;
      if (!j?.ok) throw new Error('Dữ liệu danh mục tài sản không hợp lệ');
      setCatalog(j);
    } catch (e) {
      setLoadErr(e instanceof Error ? e.message : 'Không tải được danh mục tài sản');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (!exportOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [exportOpen]);

  const summary = catalog?.summary;

  const healthCounts = useMemo(
    () => (catalog ? countAssetHealth(catalog.assets) : null),
    [catalog]
  );

  const productStats = useMemo(
    () => (catalog ? evaluateProductIntegrity(catalog.products) : null),
    [catalog]
  );

  const filteredAssets = useMemo(
    () => (catalog ? filterDbAssets(catalog.assets, criteria) : []),
    [catalog, criteria]
  );

  // Full-catalog option lists for the Filter Popover (always keep every checkbox visible)
  const allPlacementOptions = useMemo(() => {
    if (!catalog) return [];
    const counts: Record<CanonicalPlacementBucket, number> = {
      PLACED_VALID: 0,
      UNKNOWN: 0,
      SANDBOX_ISOLATED: 0,
      MISPLACED: 0,
    };
    for (const a of catalog.assets) {
      counts[classifyCanonicalPlacement(a.placement_status)] += 1;
    }
    return ALL_PLACEMENT_BUCKETS.map((k) => ({
      key: k,
      label: CANONICAL_PLACEMENT_META[k].label,
      count: counts[k],
    })).filter((x) => x.count > 0);
  }, [catalog]);

  const allFileFormatOptions = useMemo(() => {
    if (!catalog) return [];
    const counts: Record<FileFormatBucket, number> = {
      FOLDER_BUNDLE: 0,
      PYTHON: 0,
      MARKDOWN: 0,
      JSON: 0,
      TS_JS: 0,
      SCRIPT: 0,
      YAML: 0,
      DATABASE: 0,
      OTHER_FILE: 0,
    };
    for (const a of catalog.assets) {
      counts[classifyFileFormat(a)] += 1;
    }
    return ALL_FILE_FORMAT_BUCKETS.map((k) => ({
      key: k,
      label: FILE_FORMAT_META[k].label,
      count: counts[k],
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [catalog]);

  const allRoleOptions = useMemo(() => {
    if (!catalog) return [];
    const counts: Record<FunctionalRoleBucket, number> = {
      BUNDLE_REPO: 0,
      SOURCE_CODE: 0,
      DOCUMENTATION: 0,
      CONFIGURATION: 0,
      DATA_STORAGE: 0,
      INFRA_IDENTITY: 0,
    };
    for (const a of catalog.assets) {
      counts[classifyFunctionalRole(a)] += 1;
    }
    return ALL_FUNCTIONAL_ROLE_BUCKETS.map((k) => ({
      key: k,
      label: FUNCTIONAL_ROLE_META[k].label,
      count: counts[k],
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [catalog]);

  // LIVE Donut 1 (B09 Placement) — recalculates dynamically whenever filters change
  const livePlacementSlices = useMemo<DonutSliceItem[]>(() => {
    const total = filteredAssets.length;
    if (total === 0) return [];
    const counts: Record<CanonicalPlacementBucket, number> = {
      PLACED_VALID: 0,
      UNKNOWN: 0,
      SANDBOX_ISOLATED: 0,
      MISPLACED: 0,
    };
    for (const a of filteredAssets) {
      counts[classifyCanonicalPlacement(a.placement_status)] += 1;
    }
    return ALL_PLACEMENT_BUCKETS.map((k) => {
      const count = counts[k];
      const excluded = criteria.excludedPlacement.includes(k);
      const isolated =
        allPlacementOptions.length > 1 &&
        criteria.excludedPlacement.length === allPlacementOptions.length - 1 &&
        !excluded;
      return {
        key: k,
        label: CANONICAL_PLACEMENT_META[k].label,
        desc: CANONICAL_PLACEMENT_META[k].desc,
        count,
        pct: (count / total) * 100,
        color: CANONICAL_PLACEMENT_META[k].color,
        excluded,
        isolated,
      };
    }).filter((x) => x.count > 0);
  }, [filteredAssets, criteria.excludedPlacement, allPlacementOptions.length]);

  // LIVE Donut 2 (FILE_FORMAT mode): strictly excludes FOLDER_BUNDLE so files sum to 100%
  const liveFileOnly = useMemo(
    () => buildFileOnlyFormatSlices(filteredAssets),
    [filteredAssets]
  );

  // LIVE Donut 2 (FUNCTIONAL_ROLE mode): 6 MECE roles over filteredAssets
  const liveRoleSlices = useMemo<DonutSliceItem[]>(() => {
    const total = filteredAssets.length;
    if (total === 0) return [];
    const counts: Record<FunctionalRoleBucket, number> = {
      BUNDLE_REPO: 0,
      SOURCE_CODE: 0,
      DOCUMENTATION: 0,
      CONFIGURATION: 0,
      DATA_STORAGE: 0,
      INFRA_IDENTITY: 0,
    };
    for (const a of filteredAssets) {
      counts[classifyFunctionalRole(a)] += 1;
    }
    return ALL_FUNCTIONAL_ROLE_BUCKETS.map((k) => {
      const count = counts[k];
      const excluded = criteria.excludedRoles.includes(k);
      const isolated =
        allRoleOptions.length > 1 &&
        criteria.excludedRoles.length === allRoleOptions.length - 1 &&
        !excluded;
      return {
        key: k,
        label: FUNCTIONAL_ROLE_META[k].label,
        count,
        pct: (count / total) * 100,
        color: FUNCTIONAL_ROLE_META[k].color,
        excluded,
        isolated,
      };
    })
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [filteredAssets, criteria.excludedRoles, allRoleOptions.length]);

  // LIVE deterministic machine conclusions for both report charts
  const placementReport = useMemo(
    () => analyzePlacementActions(filteredAssets),
    [filteredAssets]
  );

  const compositionReport = useMemo(
    () => analyzeCompositionDiagnostics(filteredAssets),
    [filteredAssets]
  );

  const hasActiveFilter =
    countActiveExclusionGroups(criteria) > 0 || criteria.search.trim().length > 0;

  const domainOptions = useMemo(
    () => (summary ? Object.entries(summary.domain_counts).sort((a, b) => b[1] - a[1]) : []),
    [summary]
  );

  const domainDrifts = useMemo(
    () => (summary ? detectDomainNamingDrift(summary.domain_counts) : []),
    [summary]
  );

  const governanceIssues = useMemo(() => {
    if (!catalog || !summary || !healthCounts) return [];
    return buildGovernanceIssues(summary, healthCounts, catalog.products, domainDrifts);
  }, [catalog, summary, healthCounts, domainDrifts]);

  const snapshotAge = useMemo(
    () => formatSnapshotAgeVi(catalog?.generated_at_utc),
    [catalog?.generated_at_utc]
  );

  const totalAssets = summary?.db_assets_total ?? 0;
  const misplacedCount = healthCounts?.misplaced ?? 0;
  const unknownCount = healthCounts?.unknownPlacement ?? 0;
  const sandboxCount = healthCounts?.sandboxIsolated ?? 0;
  const validPlacementCount = healthCounts?.placedValid ?? 0;
  const missingHashCount = healthCounts?.missingHash ?? 0;
  const validPlacementPct =
    totalAssets > 0 ? ((validPlacementCount / totalAssets) * 100).toFixed(1) : '0.0';
  const hashedPct =
    summary && totalAssets > 0
      ? ((summary.db_assets_hashed / totalAssets) * 100).toFixed(1)
      : '0.0';

  const runtimeServicesCnt = snapshot.services.length;
  const runtimeSessionsCnt = snapshot.sessions.length;

  const scrollToTable = () => {
    tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetFilters = () => {
    setCriteria(EMPTY_EXCLUSION_FILTER);
  };

  const handleExportCsv = () => {
    if (filteredAssets.length === 0) return;
    const csv = buildAssetsCsv(filteredAssets);
    triggerBrowserDownload(
      csv,
      `ronsho-assets-b09-${filteredAssets.length}.csv`,
      'text/csv;charset=utf-8;'
    );
    setExportOpen(false);
  };

  const handleExportJson = () => {
    if (filteredAssets.length === 0) return;
    const payload = JSON.stringify(
      {
        exported_at_utc: new Date().toISOString(),
        total_exported: filteredAssets.length,
        items: filteredAssets.map((a) => ({
          asset_id: a.asset_id,
          name_vi: a.name_vi,
          health_status: classifyAssetHealth(a),
          functional_role: classifyFunctionalRole(a),
          file_format: classifyFileFormat(a),
          criticality: a.criticality,
          domain: a.domain,
          b09_placement: classifyCanonicalPlacement(a.placement_status),
          b09_target: extractB09Target(a.placement_guidance),
          location_endpoint: a.location_endpoint,
          evidence_hash: a.evidence_hash,
        })),
      },
      null,
      2
    );
    triggerBrowserDownload(
      payload,
      `ronsho-assets-b09-${filteredAssets.length}.json`,
      'application/json;charset=utf-8;'
    );
    setExportOpen(false);
  };

  const handleCopyChecklist = async () => {
    if (filteredAssets.length === 0) return;
    const md = buildB09ChecklistMarkdown(filteredAssets);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedChecklist(true);
      window.setTimeout(() => setCopiedChecklist(false), 2000);
    } catch {
      triggerBrowserDownload(
        md,
        `ronsho-b09-checklist-${filteredAssets.length}.md`,
        'text/markdown;charset=utf-8;'
      );
    }
    setExportOpen(false);
  };

  const handleIssueAction = (issue: GovernanceIssueItem) => {
    if (issue.actionType === 'VIEW_PRODUCTS') {
      setTab('PRODUCTS_INTEGRITY');
      scrollToTable();
      return;
    }
    setTab('ASSETS_DB');
    if (issue.actionType === 'FILTER_MISPLACED') {
      setCriteria({
        ...EMPTY_EXCLUSION_FILTER,
        excludedPlacement: ALL_PLACEMENT_BUCKETS.filter((k) => k !== 'MISPLACED'),
      });
    } else if (issue.actionType === 'FILTER_UNKNOWN') {
      setCriteria({
        ...EMPTY_EXCLUSION_FILTER,
        excludedPlacement: ALL_PLACEMENT_BUCKETS.filter((k) => k !== 'UNKNOWN'),
      });
    } else if (issue.actionType === 'FILTER_MISSING_HASH') {
      setCriteria({ ...EMPTY_EXCLUSION_FILTER, onlyMissingHash: true });
    }
    scrollToTable();
  };

  const handleFilterByDomain = (domainName: string) => {
    setTab('ASSETS_DB');
    const allDomKeys = domainOptions.map(([d]) => d);
    setCriteria({
      ...EMPTY_EXCLUSION_FILTER,
      excludedDomains: allDomKeys.filter((d) => d !== domainName),
    });
    scrollToTable();
  };

  // Build Donut 2 slices dynamically based on active composition mode (FILE_FORMAT vs FUNCTIONAL_ROLE)
  const compositionSlices: DonutSliceItem[] =
    compositionMode === 'FILE_FORMAT'
      ? liveFileOnly.slices.map((s) => {
          const allFormats = allFileFormatOptions.map((o) => o.key);
          const allSliceFormatsExcluded = s.formats.every((f) =>
            criteria.excludedFileFormats.includes(f)
          );
          const expectedExcluded = allFormats.filter((f) => !s.formats.includes(f));
          const isolated =
            criteria.excludedFileFormats.length === expectedExcluded.length &&
            s.formats.every((f) => !criteria.excludedFileFormats.includes(f));
          return {
            key: s.key,
            label: s.label,
            desc: s.desc,
            count: s.count,
            pct: s.pct,
            color: s.color,
            excluded: allSliceFormatsExcluded,
            isolated,
          };
        })
      : liveRoleSlices;

  const handleCompositionSliceClick = (sliceKey: string) => {
    setTab('ASSETS_DB');
    if (compositionMode === 'FILE_FORMAT') {
      const targetSlice = liveFileOnly.slices.find((s) => s.key === sliceKey);
      if (!targetSlice) return;
      const allFormats = allFileFormatOptions.map((o) => o.key);
      const targetExcluded = allFormats.filter((f) => !targetSlice.formats.includes(f));
      setCriteria((prev) => {
        const alreadyIsolated =
          prev.excludedFileFormats.length === targetExcluded.length &&
          targetSlice.formats.every((f) => !prev.excludedFileFormats.includes(f));
        return {
          ...prev,
          excludedFileFormats: alreadyIsolated ? [] : targetExcluded,
        };
      });
    } else {
      setCriteria((prev) => ({
        ...prev,
        excludedRoles: isolateOrRestore(
          allRoleOptions.map((d) => d.key),
          prev.excludedRoles,
          sliceKey as FunctionalRoleBucket
        ),
      }));
    }
  };

  const handlePlacementActionClick = (targetPlacement: CanonicalPlacementBucket) => {
    setTab('ASSETS_DB');
    setCriteria((prev) => ({
      ...prev,
      excludedPlacement: ALL_PLACEMENT_BUCKETS.filter((k) => k !== targetPlacement),
    }));
    scrollToTable();
  };

  const kpiCards = [
    {
      key: 'PLACED_RIGHT',
      label: 'Đặt đúng chỗ (B09)',
      value: summary ? `${validPlacementPct}%` : '—',
      sub: summary
        ? `${validPlacementCount.toLocaleString()} chuẩn B09 · ${sandboxCount.toLocaleString()} cách ly Sandbox`
        : 'Đang đối soát...',
      tone: 'forest' as const,
      active:
        tab === 'ASSETS_DB' &&
        criteria.excludedPlacement.length === ALL_PLACEMENT_BUCKETS.length - 1 &&
        !criteria.excludedPlacement.includes('PLACED_VALID'),
      onClick: () => {
        setTab('ASSETS_DB');
        setCriteria((prev) => ({
          ...EMPTY_EXCLUSION_FILTER,
          excludedPlacement: isolateOrRestore(
            ALL_PLACEMENT_BUCKETS,
            prev.excludedPlacement,
            'PLACED_VALID'
          ),
        }));
      },
    },
    {
      key: 'MISPLACED',
      label: 'Cần di dời & Điểm mù',
      value: summary ? misplacedCount.toLocaleString() : '—',
      sub: healthCounts
        ? `${healthCounts.p0Misplaced} ưu tiên P0 · ${unknownCount.toLocaleString()} chưa đối soát`
        : 'Đang đối soát...',
      tone: 'rust' as const,
      active:
        tab === 'ASSETS_DB' &&
        criteria.excludedPlacement.length === ALL_PLACEMENT_BUCKETS.length - 1 &&
        !criteria.excludedPlacement.includes('MISPLACED'),
      onClick: () => {
        setTab('ASSETS_DB');
        setCriteria((prev) => ({
          ...EMPTY_EXCLUSION_FILTER,
          excludedPlacement: isolateOrRestore(
            ALL_PLACEMENT_BUCKETS,
            prev.excludedPlacement,
            'MISPLACED'
          ),
        }));
      },
    },
    {
      key: 'SEALED_HASH',
      label: 'Niêm phong SHA-256',
      value: summary ? `${hashedPct}%` : '—',
      sub: summary
        ? `${summary.db_assets_hashed.toLocaleString()} / ${summary.db_assets_total.toLocaleString()} có hash · ${missingHashCount} thiếu`
        : 'Đang đối soát...',
      tone: missingHashCount > 0 ? ('amber' as const) : ('forest' as const),
      active: tab === 'ASSETS_DB' && criteria.onlyMissingHash,
      onClick: () => {
        setTab('ASSETS_DB');
        setCriteria((prev) => ({
          ...EMPTY_EXCLUSION_FILTER,
          onlyMissingHash: !prev.onlyMissingHash,
        }));
      },
    },
    {
      key: 'PRODUCT_INTEGRITY',
      label: 'Hồ sơ Đóng gói Sản phẩm',
      value: productStats
        ? `${productStats.withCardAndContract} / ${productStats.total}`
        : '—',
      sub:
        productStats && summary
          ? `${productStats.missingCardOrContract} thiếu Card/Contract · ${summary.registry_valid}/${summary.registry_total} Thẻ hợp lệ`
          : 'Đang kiểm định...',
      tone:
        (productStats?.missingCardOrContract ?? 0) > 0
          ? ('amber' as const)
          : ('forest' as const),
      active: tab === 'PRODUCTS_INTEGRITY',
      onClick: () => {
        setTab('PRODUCTS_INTEGRITY');
        scrollToTable();
      },
    },
  ];

  const kpiValueColor = {
    rust: 'text-red-600 dark:text-red-400',
    amber: 'text-amber-600 dark:text-amber-400',
    forest: 'text-emerald-600 dark:text-emerald-400',
  };

  return (
    <div
      data-testid="module-m09-asset-control"
      className="w-full min-h-[calc(100dvh-3.2rem)] bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-20 md:pb-8"
    >
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 md:sticky md:top-12 md:z-20 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 md:px-7 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div className="min-w-0">
            <div
              className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]"
              style={MONO}
            >
              <span className="font-semibold text-[var(--accent-kicker)]">SYS-04</span>
              <span aria-hidden="true">·</span>
              <span>System Control / Quản trị Tài sản B09</span>
              {catalog && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      snapshotAge.isStale
                        ? 'text-amber-600 dark:text-amber-400 font-medium'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    <span>
                      Snapshot {snapshotAge.dateText} ({snapshotAge.relativeText})
                    </span>
                  </span>
                </>
              )}
            </div>
            <h1
              className="mt-0.5 text-[19px] sm:text-[21px] font-semibold tracking-tight text-[var(--text-primary)]"
              style={SERIF}
            >
              Quản trị Tài sản Hệ thống
            </h1>
            <p className="text-[11.5px] text-[var(--text-secondary)] truncate">
              Kiểm soát 2 trạng thái cốt lõi:{' '}
              <strong className="font-medium text-[var(--text-primary)]">
                Đặt đúng chỗ (B09)
              </strong>{' '}
              trên{' '}
              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                {summary ? summary.db_assets_total.toLocaleString() : '…'}
              </span>{' '}
              mục AIOS.db và{' '}
              <strong className="font-medium text-[var(--text-primary)]">
                Tính trọn vẹn Sản phẩm
              </strong>
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('SUB_BIN_GUARDIAN')}
              className="h-8 px-2.5 rounded-sm border border-[var(--border-strong)] bg-transparent hover:bg-[var(--bg-hover)] text-[11.5px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Mở Cách ly & Dọn dẹp Hệ thống để kiểm tra tài liệu chưa đăng ký và khu vực cách ly"
            >
              <Trash2 className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
              <span>Cách ly & Dọn dẹp</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
            </button>
            <button
              type="button"
              onClick={() => navigate('M16_SELF_HEALTH')}
              className="h-8 px-2.5 rounded-sm border border-[var(--border-strong)] bg-transparent hover:bg-[var(--bg-hover)] text-[11.5px] font-medium text-[var(--accent-kicker)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Phần Dịch vụ, Daemon, Worker và Phiên AI chạy sống đã tách sang SYS-05"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                Runtime sống ({runtimeServicesCnt} cổng · {runtimeSessionsCnt} AI) → SYS-05
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void loadCatalog()}
              disabled={loading}
              className="h-8 px-3 rounded-sm bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Đồng bộ sổ</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto px-4 md:px-7 py-5 space-y-5">
        {loadErr && (
          <div className="px-3.5 py-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--status-danger-bg)] text-[12px] text-[var(--status-danger)]">
            Lỗi tải danh mục tài sản thống nhất: {loadErr}
          </div>
        )}

        {/* BAND 1: 4 MISSION-ALIGNED KPI CARDS */}
        <section
          aria-label="Chỉ số 2 mục tiêu quản trị tài sản"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {kpiCards.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={c.onClick}
              className={`text-left rounded-[var(--radius-card)] border px-4 py-3.5 transition-colors cursor-pointer flex flex-col justify-between ${
                c.active
                  ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div
                className="flex items-center justify-between gap-1 text-[10.5px] text-[var(--text-muted)]"
                style={MONO}
              >
                <span className="truncate">{c.label}</span>
                {c.key === 'PRODUCT_INTEGRITY' ? (
                  <PackageCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                ) : c.tone === 'rust' ? (
                  <ShieldAlert className="w-3.5 h-3.5 text-red-500 shrink-0" />
                ) : c.tone === 'amber' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                )}
              </div>
              <div
                className={`mt-1 text-[22px] font-semibold tabular-nums leading-tight ${kpiValueColor[c.tone]}`}
                style={MONO}
              >
                {c.value}
              </div>
              <div
                className="mt-1 text-[11px] text-[var(--text-secondary)] truncate"
                title={c.sub}
              >
                {c.sub}
              </div>
            </button>
          ))}
        </section>

        {/* BAND 2: 2 LARGE SYMMETRIC DONUT CHARTS + LIVE MACHINE CONCLUSIONS */}
        <section
          aria-label="Biểu đồ tròn kiểm toán vị trí và cấu thành hệ thống"
          className="grid grid-cols-1 lg:grid-cols-2 gap-4"
        >
          {/* LEFT (INDEPENDENT): B09 PLACEMENT AUDIT DONUT + ACTION CONCLUSION */}
          <LargeDonutCard
            testId="donut-b09-placement"
            title="Kiểm toán Quy hoạch Vị trí (B09)"
            subtitle={
              hasActiveFilter
                ? `Đang lọc ${filteredAssets.length.toLocaleString()}/${totalAssets.toLocaleString()} mục · Kết luận cập nhật động`
                : '4 lớp không chồng chéo (100%) · Bấm lát cắt để khoanh vùng'
            }
            total={filteredAssets.length}
            centerLabel="tài sản B09"
            slices={livePlacementSlices}
            onClickSlice={(key) => {
              setTab('ASSETS_DB');
              setCriteria((prev) => ({
                ...prev,
                excludedPlacement: isolateOrRestore(
                  allPlacementOptions.map((d) => d.key),
                  prev.excludedPlacement,
                  key as CanonicalPlacementBucket
                ),
              }));
            }}
            footer={
              <div data-testid="placement-action-conclusion" className="space-y-2">
                <div
                  className="flex items-center justify-between gap-2 text-[10.5px]"
                  style={MONO}
                >
                  <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Kết luận hành động · Cơ chế máy
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex items-center gap-1 text-[var(--accent-kicker)] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Khôi phục lọc</span>
                      </button>
                    )}
                    <span
                      className={
                        placementReport.status === 'STABLE_GREEN'
                          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                          : placementReport.status === 'ACTION_REQUIRED'
                          ? 'text-amber-600 dark:text-amber-400 font-semibold'
                          : 'text-[var(--text-muted)]'
                      }
                    >
                      {placementReport.status === 'STABLE_GREEN'
                        ? '100% Ổn định'
                        : placementReport.status === 'ACTION_REQUIRED'
                        ? `${placementReport.actions.length} việc cần làm`
                        : 'Trống'}
                    </span>
                  </div>
                </div>

                {placementReport.status === 'STABLE_GREEN' ? (
                  <div className="rounded-sm border border-emerald-500/35 bg-emerald-500/8 px-3 py-2.5 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Hệ thống ổn định (100% chuẩn B09)
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        Toàn bộ {filteredAssets.length.toLocaleString()} tài sản trong phạm vi đang xem đã đặt đúng vị trí, không còn tác vụ tồn đọng.
                      </p>
                    </div>
                  </div>
                ) : placementReport.status === 'EMPTY' ? (
                  <p className="text-[11.5px] text-[var(--text-muted)]">
                    {placementReport.headline}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <p className="text-[11.5px] text-[var(--text-secondary)]">
                      {placementReport.headline}
                    </p>
                    <div className="space-y-1">
                      {placementReport.actions.map((act) => {
                        const dotColor = CANONICAL_PLACEMENT_META[act.targetPlacement].color;
                        return (
                          <button
                            key={act.key}
                            type="button"
                            onClick={() => handlePlacementActionClick(act.targetPlacement)}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] text-left transition-colors cursor-pointer"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: dotColor }}
                              />
                              <span
                                className="text-[10.5px] font-semibold text-[var(--text-muted)] tabular-nums shrink-0"
                                style={MONO}
                              >
                                {act.priority}.
                              </span>
                              <span className="text-[11.5px] font-medium text-[var(--text-primary)] truncate">
                                {act.title}
                              </span>
                            </span>
                            <span
                              className="inline-flex items-center gap-1.5 text-[10.5px] tabular-nums text-[var(--text-secondary)] whitespace-nowrap shrink-0"
                              style={MONO}
                            >
                              <span>{act.summary}</span>
                              <ArrowRight className="w-3 h-3 text-[var(--accent-kicker)]" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            }
          />

          {/* RIGHT (UNIFIED WITH 1-CLICK SWITCHER): FILE-ONLY FORMAT vs FUNCTIONAL ROLE + ARCHITECTURAL RATIO DIAGNOSIS */}
          <LargeDonutCard
            testId="donut-system-composition"
            title="Cấu thành Hệ thống"
            subtitle={
              compositionMode === 'FILE_FORMAT'
                ? `${liveFileOnly.filesTotal.toLocaleString()} tệp đơn lẻ · tách riêng ${liveFileOnly.containersTotal.toLocaleString()} gói`
                : `6 lớp công năng (MECE) · ${filteredAssets.length.toLocaleString()} mục`
            }
            headerRight={
              <div
                role="group"
                aria-label="Chọn góc nhìn cấu thành hệ thống"
                className="inline-flex items-center p-0.5 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] shrink-0"
              >
                <button
                  type="button"
                  aria-pressed={compositionMode === 'FILE_FORMAT'}
                  onClick={() => setCompositionMode('FILE_FORMAT')}
                  className={`h-6 px-2.5 rounded-[3px] text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    compositionMode === 'FILE_FORMAT'
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Định dạng tệp
                </button>
                <button
                  type="button"
                  aria-pressed={compositionMode === 'FUNCTIONAL_ROLE'}
                  onClick={() => setCompositionMode('FUNCTIONAL_ROLE')}
                  className={`h-6 px-2.5 rounded-[3px] text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    compositionMode === 'FUNCTIONAL_ROLE'
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Công năng
                </button>
              </div>
            }
            total={
              compositionMode === 'FILE_FORMAT'
                ? liveFileOnly.filesTotal
                : filteredAssets.length
            }
            centerLabel={compositionMode === 'FILE_FORMAT' ? 'tệp đơn lẻ' : 'mục AIOS.db'}
            slices={compositionSlices}
            emptyLabel={
              compositionMode === 'FILE_FORMAT' && liveFileOnly.containersTotal > 0
                ? `Phạm vi đang lọc chỉ gồm ${liveFileOnly.containersTotal.toLocaleString()} gói/thư mục, không có tệp đơn lẻ.`
                : 'Không có mục phù hợp trong phạm vi đang lọc.'
            }
            onClickSlice={handleCompositionSliceClick}
            footer={
              <div data-testid="composition-diagnostic-conclusion" className="space-y-2">
                <div
                  className="flex items-center justify-between gap-2 text-[10.5px]"
                  style={MONO}
                >
                  <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Chẩn đoán cấu thành · Cơ chế máy
                  </span>
                  <span className="tabular-nums text-[var(--text-muted)] shrink-0">
                    {compositionReport.filesTotal.toLocaleString()} tệp ·{' '}
                    {compositionReport.containersTotal.toLocaleString()} gói
                  </span>
                </div>

                <div>
                  <div className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                    {compositionReport.profileTitle}
                  </div>
                  <p
                    className="text-[11px] text-[var(--text-secondary)] truncate"
                    title={compositionReport.profileDetail}
                  >
                    {compositionReport.profileDetail}
                  </p>
                </div>

                {compositionReport.ratios.length > 0 && (
                  <div className="space-y-1">
                    {compositionReport.ratios.map((r) => {
                      const meta = RATIO_STATUS_META[r.status];
                      return (
                        <div
                          key={r.key}
                          className="px-2.5 py-1.5 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] font-medium text-[var(--text-primary)]">
                              {r.label}
                            </span>
                            <span className="text-[10.5px] text-[var(--text-secondary)]">
                              {' '}
                              — {r.verdict}
                            </span>
                          </div>
                          <div
                            className="flex items-center gap-2 text-[10.5px] tabular-nums whitespace-nowrap shrink-0"
                            style={MONO}
                          >
                            <span className="text-[var(--text-primary)] font-medium">
                              {r.valueText}
                            </span>
                            <span className={`font-semibold ${meta.cls}`}>{meta.label}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            }
          />
        </section>

        {/* BAND 3: GOVERNANCE ISSUES REPORT (RIGHT BELOW DONUTS, ABOVE DETAIL TABLE) */}
        <GovernanceIssuesReport
          issues={governanceIssues}
          domainDrifts={domainDrifts}
          onExecuteIssueAction={handleIssueAction}
          onFilterByDomain={handleFilterByDomain}
        />

        {/* BAND 4: UNIFIED SINGLE-ROW TOOLBAR + ASSET DATA TABLE */}
        <section
          ref={tableSectionRef}
          id="asset-management-table"
          className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-2.5">
            <div
              role="tablist"
              aria-label="2 phân khu sổ quản trị tài sản"
              className="flex items-center gap-5 -mb-[11px]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'ASSETS_DB'}
                onClick={() => setTab('ASSETS_DB')}
                className={`pb-2.5 border-b-2 text-[12.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  tab === 'ASSETS_DB'
                    ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>Sổ Tài sản (AIOS.db)</span>
                <span
                  className="text-[11px] font-normal text-[var(--text-muted)] tabular-nums"
                  style={MONO}
                >
                  {summary ? summary.db_assets_total.toLocaleString() : '…'}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'PRODUCTS_INTEGRITY'}
                onClick={() => setTab('PRODUCTS_INTEGRITY')}
                className={`pb-2.5 border-b-2 text-[12.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  tab === 'PRODUCTS_INTEGRITY'
                    ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>Hồ sơ Đóng gói Sản phẩm</span>
                <span
                  className="text-[11px] font-normal text-[var(--text-muted)] tabular-nums"
                  style={MONO}
                >
                  {summary ? summary.products_total : '…'}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <label htmlFor="asset-table-search" className="sr-only">
                  Tìm kiếm theo tên hoặc mã tài sản
                </label>
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="asset-table-search"
                  type="text"
                  value={criteria.search}
                  onChange={(e) =>
                    setCriteria((prev) => ({ ...prev, search: e.target.value }))
                  }
                  placeholder={
                    tab === 'ASSETS_DB'
                      ? 'Tìm tên, mã tài sản...'
                      : 'Tìm sản phẩm hoặc thẻ...'
                  }
                  className="h-8 pl-8 pr-7 w-52 sm:w-64 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[11.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
                {criteria.search.trim().length > 0 && (
                  <button
                    type="button"
                    aria-label="Xóa từ khóa tìm kiếm"
                    onClick={() => setCriteria((prev) => ({ ...prev, search: '' }))}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-sm inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {tab === 'ASSETS_DB' && catalog && healthCounts && (
                <>
                  <AssetMultiFilterPopover
                    open={filterOpen}
                    onToggleOpen={() => {
                      setFilterOpen((v) => !v);
                      setExportOpen(false);
                    }}
                    onClose={() => setFilterOpen(false)}
                    criteria={criteria}
                    onChangeCriteria={setCriteria}
                    onReset={resetFilters}
                    healthCounts={healthCounts}
                    placementOptions={allPlacementOptions}
                    formatOptions={allFileFormatOptions}
                    roleOptions={allRoleOptions}
                    domainOptions={domainOptions}
                    matchedCount={filteredAssets.length}
                    totalCount={catalog.summary.db_assets_total}
                  />

                  <div ref={exportRef} className="relative">
                    <button
                      type="button"
                      aria-expanded={exportOpen}
                      aria-haspopup="menu"
                      disabled={filteredAssets.length === 0}
                      onClick={() => {
                        setExportOpen((v) => !v);
                        setFilterOpen(false);
                      }}
                      className="h-8 px-2.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
                    >
                      {copiedChecklist ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedChecklist ? 'Đã chép' : 'Xuất'}</span>
                      <ChevronDown className="w-3 h-3 opacity-70" />
                    </button>

                    {exportOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 mt-1.5 w-52 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl py-1 z-40 text-[11.5px]"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleExportCsv}
                          className="w-full px-3 py-2 text-left hover:bg-[var(--bg-hover)] flex items-center gap-2 text-[var(--text-primary)] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          <span>Tải tệp CSV ({filteredAssets.length.toLocaleString()})</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleExportJson}
                          className="w-full px-3 py-2 text-left hover:bg-[var(--bg-hover)] flex items-center gap-2 text-[var(--text-primary)] cursor-pointer"
                        >
                          <FileJson className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          <span>Tải tệp JSON</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleCopyChecklist()}
                          className="w-full px-3 py-2 text-left hover:bg-[var(--bg-hover)] flex items-center gap-2 text-[var(--accent-kicker)] cursor-pointer"
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          <span>Chép Checklist B09 (.md)</span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {!catalog ? (
            <div className="py-14 text-center text-[12.5px] text-[var(--text-muted)]">
              {loading
                ? 'Đang nạp sổ tài sản thống nhất từ B09 Single Vault...'
                : 'Chưa có dữ liệu danh mục tài sản.'}
            </div>
          ) : tab === 'ASSETS_DB' ? (
            <AssetDbTable
              filtered={filteredAssets}
              totalDb={catalog.summary.db_assets_total}
              criteria={criteria}
              onResetFilters={resetFilters}
              onSelectDetail={setDetail}
            />
          ) : (
            <AssetPillarsTables
              catalog={catalog}
              search={criteria.search}
              onSelectDetail={setDetail}
            />
          )}
        </section>

        {/* QUIET CROSS-MODULE LINKS FOOTER */}
        <footer className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[var(--text-muted)]" style={MONO}>
              Phân khu liên quan:
            </span>
            <button
              type="button"
              onClick={() => navigate('M21_SYSTEM_ARSENAL')}
              className="text-[var(--accent-kicker)] hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
            >
              <span>Công cụ MCP & Kỹ năng → Kho Công cụ AI (AI-05)</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <button
              type="button"
              onClick={() => navigate('M20_AUTOMATION_CONTROL')}
              className="text-[var(--accent-kicker)] hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
            >
              <span>Quy trình → Tự động hóa & Tiến trình nền (SYS-08)</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <button
              type="button"
              onClick={() => navigate('M08_ARCHITECTURE')}
              className="text-[var(--accent-kicker)] hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
            >
              <span>10 Khối lõi → Kiến trúc (SYS-07)</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          {catalog && (
            <span
              className="inline-flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)]"
              style={MONO}
            >
              <Wrench className="w-3 h-3" />
              <span>AIOS.db (B09 Read-Only)</span>
              <span aria-hidden="true">·</span>
              <Layers className="w-3 h-3" />
              <span>
                {snapshotAge.dateText} ({catalog.db_mode})
              </span>
            </span>
          )}
        </footer>
      </div>

      <AssetDetailDrawer detail={detail} onClose={() => setDetail(null)} />
    </div>
  );
};
