import type {
  UnifiedAssetCatalogPayload,
  UnifiedDbAsset,
  UnifiedProductItem,
} from './unifiedAssetTypes';

export type AssetHealthBucket = 'OPERATIONAL' | 'REVIEW' | 'ERROR';

/**
 * 4 MECE (Mutually Exclusive, Collectively Exhaustive) B09 Placement buckets:
 * - PLACED_VALID: Merges CORRECTLY_PLACED + CANONICAL_PLACED (both mean valid B09 placement)
 * - UNKNOWN: Unaudited (UNKNOWN_ZONE) — explicitly distinct from Sandbox
 * - SANDBOX_ISOLATED: Audited and intentionally isolated in 98_SANDBOX / 90_ARCHIVE
 * - MISPLACED: Audited and confirmed misplaced — requires relocation
 */
export type CanonicalPlacementBucket =
  | 'PLACED_VALID'
  | 'UNKNOWN'
  | 'SANDBOX_ISOLATED'
  | 'MISPLACED';

/**
 * 9 objective, non-overlapping file format buckets extracted directly from file paths.
 */
export type FileFormatBucket =
  | 'FOLDER_BUNDLE'
  | 'PYTHON'
  | 'MARKDOWN'
  | 'JSON'
  | 'TS_JS'
  | 'SCRIPT'
  | 'YAML'
  | 'DATABASE'
  | 'OTHER_FILE';

/**
 * 6 MECE functional role layers normalized from overlapping raw (asset_type, category_l1) tags.
 */
export type FunctionalRoleBucket =
  | 'BUNDLE_REPO'
  | 'SOURCE_CODE'
  | 'DOCUMENTATION'
  | 'CONFIGURATION'
  | 'DATA_STORAGE'
  | 'INFRA_IDENTITY';

export const ALL_HEALTH_BUCKETS: AssetHealthBucket[] = [
  'OPERATIONAL',
  'REVIEW',
  'ERROR',
];

export const ALL_PLACEMENT_BUCKETS: CanonicalPlacementBucket[] = [
  'PLACED_VALID',
  'UNKNOWN',
  'SANDBOX_ISOLATED',
  'MISPLACED',
];

export const ALL_FILE_FORMAT_BUCKETS: FileFormatBucket[] = [
  'FOLDER_BUNDLE',
  'PYTHON',
  'MARKDOWN',
  'JSON',
  'TS_JS',
  'SCRIPT',
  'YAML',
  'DATABASE',
  'OTHER_FILE',
];

export const ALL_FUNCTIONAL_ROLE_BUCKETS: FunctionalRoleBucket[] = [
  'BUNDLE_REPO',
  'SOURCE_CODE',
  'DOCUMENTATION',
  'CONFIGURATION',
  'DATA_STORAGE',
  'INFRA_IDENTITY',
];

export interface AssetHealthSummary {
  total: number;
  OPERATIONAL: number;
  REVIEW: number;
  ERROR: number;
  p0Total: number;
  p0Misplaced: number;
  misplaced: number;
  unknownPlacement: number;
  sandboxIsolated: number;
  placedValid: number;
  missingHash: number;
}

export interface DomainDriftGroup {
  prefix: string;
  domains: Array<{ name: string; count: number }>;
  totalAssets: number;
}

/**
 * Excel-style default-ALL-checked filter model:
 * - Every checkbox is CHECKED by default (`excluded*` is empty).
 * - Unchecking an item adds it to `excluded*`, immediately removing matching rows.
 * - Optional refinement flags (`onlyP0`, `onlyMissingHash`) narrow further when enabled.
 */
export interface AssetExclusionFilter {
  search: string;
  excludedHealth: AssetHealthBucket[];
  excludedPlacement: CanonicalPlacementBucket[];
  excludedFileFormats: FileFormatBucket[];
  excludedRoles: FunctionalRoleBucket[];
  excludedDomains: string[];
  onlyP0: boolean;
  onlyMissingHash: boolean;
}

export const EMPTY_EXCLUSION_FILTER: AssetExclusionFilter = {
  search: '',
  excludedHealth: [],
  excludedPlacement: [],
  excludedFileFormats: [],
  excludedRoles: [],
  excludedDomains: [],
  onlyP0: false,
  onlyMissingHash: false,
};

export interface GovernanceIssueItem {
  id: string;
  severity: 'CRITICAL' | 'WARNING' | 'MEDIUM';
  pillar: 'Đặt đúng chỗ' | 'Tính trọn vẹn' | 'Chuẩn hóa mã';
  title: string;
  detail: string;
  affectedCount: number;
  affectedUnit: string;
  actionType:
    | 'FILTER_MISPLACED'
    | 'FILTER_UNKNOWN'
    | 'FILTER_MISSING_HASH'
    | 'VIEW_PRODUCTS'
    | 'EXPAND_DRIFT';
}

export const HEALTH_STATUS_META: Record<
  AssetHealthBucket,
  { label: string; short: string; tone: 'forest' | 'amber' | 'rust' }
> = {
  OPERATIONAL: { label: 'Đang hoạt động', short: 'Hoạt động', tone: 'forest' },
  REVIEW: { label: 'Cần kiểm tra', short: 'Cần kiểm tra', tone: 'amber' },
  ERROR: { label: 'Lỗi', short: 'Lỗi', tone: 'rust' },
};

export const CANONICAL_PLACEMENT_META: Record<
  CanonicalPlacementBucket,
  { label: string; short: string; desc: string; color: string; tone: 'forest' | 'amber' | 'rust' | 'slate' }
> = {
  PLACED_VALID: {
    label: 'Đúng chuẩn B09',
    short: 'Đúng chuẩn',
    desc: 'Đã kiểm toán, nằm đúng phân khu B09 (gồm vị trí chuẩn & gốc)',
    color: '#10B981',
    tone: 'forest',
  },
  UNKNOWN: {
    label: 'Chưa đối soát',
    short: 'Chưa đối soát',
    desc: 'Chưa chạy quy tắc phân loại vị trí (UNKNOWN_ZONE)',
    color: '#F59E0B',
    tone: 'amber',
  },
  SANDBOX_ISOLATED: {
    label: 'Cách ly Sandbox',
    short: 'Sandbox',
    desc: 'Đã kiểm toán, chủ động cách ly tại 98_SANDBOX / 90_ARCHIVE',
    color: '#64748B',
    tone: 'slate',
  },
  MISPLACED: {
    label: 'Cần di dời B09',
    short: 'Cần di dời',
    desc: 'Nằm lệch thư mục quy hoạch B09, cần chuyển về đích chuẩn',
    color: '#F87171',
    tone: 'rust',
  },
};

export const FILE_FORMAT_META: Record<
  FileFormatBucket,
  { label: string; color: string }
> = {
  FOLDER_BUNDLE: { label: 'Thư mục / Gói', color: '#64748B' },
  PYTHON: { label: 'Python (.py)', color: '#38BDF8' },
  MARKDOWN: { label: 'Markdown (.md)', color: '#10B981' },
  JSON: { label: 'JSON (.json)', color: '#F59E0B' },
  TS_JS: { label: 'TS / JS', color: '#8B5CF6' },
  SCRIPT: { label: 'Script (.bat/.ps1)', color: '#FB7185' },
  YAML: { label: 'YAML (.yaml)', color: '#F97316' },
  DATABASE: { label: 'DB (.db/.sql)', color: '#14B8A6' },
  OTHER_FILE: { label: 'Định dạng khác', color: '#94A3B8' },
};

export const FUNCTIONAL_ROLE_META: Record<
  FunctionalRoleBucket,
  { label: string; color: string }
> = {
  BUNDLE_REPO: { label: 'Gói & Kho dự án', color: '#38BDF8' },
  SOURCE_CODE: { label: 'Mã nguồn', color: '#8B5CF6' },
  DOCUMENTATION: { label: 'Tài liệu & Hồ sơ', color: '#10B981' },
  CONFIGURATION: { label: 'Cấu hình', color: '#F59E0B' },
  DATA_STORAGE: { label: 'Dữ liệu & DB', color: '#14B8A6' },
  INFRA_IDENTITY: { label: 'Hạ tầng', color: '#F97316' },
};

export interface CompactFormatSlice {
  key: string;
  label: string;
  desc: string;
  color: string;
  formats: FileFormatBucket[];
  count: number;
  pct: number;
}

const FILE_ONLY_COMPACT_SPEC: Array<{
  key: string;
  label: string;
  desc: string;
  color: string;
  formats: FileFormatBucket[];
}> = [
  {
    key: 'PYTHON',
    label: 'Python (.py)',
    desc: 'Mã nguồn Python thực thi lõi và tự động hóa',
    color: '#38BDF8',
    formats: ['PYTHON'],
  },
  {
    key: 'MARKDOWN',
    label: 'Markdown (.md)',
    desc: 'Tài liệu kỹ thuật, SOP và đặc tả hệ thống',
    color: '#10B981',
    formats: ['MARKDOWN'],
  },
  {
    key: 'JSON',
    label: 'JSON (.json)',
    desc: 'Tệp cấu hình, thẻ định danh và dữ liệu chuẩn JSON',
    color: '#F59E0B',
    formats: ['JSON'],
  },
  {
    key: 'TS_JS',
    label: 'TS / JS (.ts/.tsx)',
    desc: 'Mã nguồn giao diện web TypeScript / JavaScript',
    color: '#8B5CF6',
    formats: ['TS_JS'],
  },
  {
    key: 'YAML',
    label: 'YAML (.yaml)',
    desc: 'Hợp đồng quy hoạch và cấu hình khai báo YAML',
    color: '#F97316',
    formats: ['YAML'],
  },
  {
    key: 'OTHER_FILES',
    label: 'Khác (.bat, .db…)',
    desc: 'Script vận hành (.bat/.ps1), Database (.db/.sql) và tệp định dạng khác',
    color: '#64748B',
    formats: ['SCRIPT', 'DATABASE', 'OTHER_FILE'],
  },
];

/**
 * Strictly separates container folders/bundles (FOLDER_BUNDLE) from individual files
 * so the File Format Donut only compares true file extensions summing to 100%.
 */
export function buildFileOnlyFormatSlices(assets: UnifiedDbAsset[]): {
  filesTotal: number;
  containersTotal: number;
  slices: CompactFormatSlice[];
} {
  const perFormat: Record<FileFormatBucket, number> = {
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

  for (const a of assets) {
    perFormat[classifyFileFormat(a)] += 1;
  }

  const containersTotal = perFormat.FOLDER_BUNDLE;
  const filesTotal = Math.max(0, assets.length - containersTotal);
  const denom = Math.max(1, filesTotal);

  const slices = FILE_ONLY_COMPACT_SPEC.map((spec) => {
    const count = spec.formats.reduce((sum, f) => sum + perFormat[f], 0);
    return {
      ...spec,
      count,
      pct: filesTotal > 0 ? (count / denom) * 100 : 0,
    };
  }).filter((s) => s.count > 0);

  return { filesTotal, containersTotal, slices };
}

export interface PlacementActionDirective {
  key: 'RELOCATE' | 'AUDIT_UNKNOWN' | 'INVENTORY_SANDBOX';
  priority: number;
  title: string;
  summary: string;
  count: number;
  pct: number;
  tone: 'rust' | 'amber' | 'slate';
  targetPlacement: CanonicalPlacementBucket;
}

export interface PlacementActionReport {
  status: 'EMPTY' | 'STABLE_GREEN' | 'ACTION_REQUIRED';
  headline: string;
  validPct: number;
  actions: PlacementActionDirective[];
}

/**
 * Deterministic rule engine for B09 Placement Audit conclusions.
 * Recalculates live over whatever asset subset is currently active after filtering.
 */
export function analyzePlacementActions(
  assets: UnifiedDbAsset[]
): PlacementActionReport {
  const total = assets.length;
  if (total === 0) {
    return {
      status: 'EMPTY',
      headline: 'Không có tài sản nào trong phạm vi đang lọc để đánh giá quy hoạch vị trí.',
      validPct: 0,
      actions: [],
    };
  }

  let placedValid = 0;
  let misplaced = 0;
  let p0Misplaced = 0;
  let unknown = 0;
  let sandbox = 0;

  for (const a of assets) {
    const bucket = classifyCanonicalPlacement(a.placement_status);
    if (bucket === 'PLACED_VALID') {
      placedValid += 1;
    } else if (bucket === 'MISPLACED') {
      misplaced += 1;
      if (isP0Critical(a.criticality)) p0Misplaced += 1;
    } else if (bucket === 'UNKNOWN') {
      unknown += 1;
    } else {
      sandbox += 1;
    }
  }

  const validPct = (placedValid / total) * 100;
  if (misplaced === 0 && unknown === 0 && sandbox === 0) {
    return {
      status: 'STABLE_GREEN',
      headline: `Hệ thống ổn định (100% chuẩn B09): Toàn bộ ${placedValid.toLocaleString()} tài sản đang xem đã đặt đúng vị trí, không còn tác vụ tồn đọng.`,
      validPct: 100,
      actions: [],
    };
  }

  const actions: PlacementActionDirective[] = [];
  if (misplaced > 0) {
    actions.push({
      key: 'RELOCATE',
      priority: 1,
      title: 'Thực hiện di dời về đích B09',
      summary: `${misplaced.toLocaleString()} mục (${((misplaced / total) * 100).toFixed(1)}%)${p0Misplaced > 0 ? ` · ${p0Misplaced} P0` : ''}`,
      count: misplaced,
      pct: (misplaced / total) * 100,
      tone: 'rust',
      targetPlacement: 'MISPLACED',
    });
  }
  if (unknown > 0) {
    actions.push({
      key: 'AUDIT_UNKNOWN',
      priority: 2,
      title: 'Thực hiện đối soát tài sản (UNKNOWN)',
      summary: `${unknown.toLocaleString()} mục (${((unknown / total) * 100).toFixed(1)}%)`,
      count: unknown,
      pct: (unknown / total) * 100,
      tone: 'amber',
      targetPlacement: 'UNKNOWN',
    });
  }
  if (sandbox > 0) {
    actions.push({
      key: 'INVENTORY_SANDBOX',
      priority: 3,
      title: 'Thực hiện kiểm kê cách ly Sandbox',
      summary: `${sandbox.toLocaleString()} mục (${((sandbox / total) * 100).toFixed(1)}%)`,
      count: sandbox,
      pct: (sandbox / total) * 100,
      tone: 'slate',
      targetPlacement: 'SANDBOX_ISOLATED',
    });
  }

  return {
    status: 'ACTION_REQUIRED',
    headline: `Cần thực hiện ${actions.length} hành động để đưa ${total.toLocaleString()} tài sản đang xem về trạng thái xanh ổn định (hiện đạt ${validPct.toFixed(1)}%).`,
    validPct,
    actions,
  };
}

export interface CompositionRatioMetric {
  key: 'DOC_TO_CODE' | 'CONFIG_TO_CODE' | 'YAML_VS_JSON' | 'CONTAINER_SHARE';
  label: string;
  valueText: string;
  status: 'BALANCED' | 'LOW' | 'HIGH' | 'INFO';
  verdict: string;
}

export interface CompositionDiagnosticReport {
  filesTotal: number;
  containersTotal: number;
  profileTitle: string;
  profileDetail: string;
  ratios: CompositionRatioMetric[];
}

/**
 * Deterministic software-architecture ratio analyzer.
 * Separates files from folders and evaluates live Doc/Code, Config/Code, and format balance.
 */
export function analyzeCompositionDiagnostics(
  assets: UnifiedDbAsset[]
): CompositionDiagnosticReport {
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

  for (const a of assets) {
    counts[classifyFileFormat(a)] += 1;
  }

  const containersTotal = counts.FOLDER_BUNDLE;
  const filesTotal = Math.max(0, assets.length - containersTotal);

  if (assets.length === 0) {
    return {
      filesTotal: 0,
      containersTotal: 0,
      profileTitle: 'Chưa có dữ liệu trong bộ lọc',
      profileDetail: 'Hãy tích lại ít nhất 1 nhóm trong Bộ lọc để hệ thống phân tích cấu thành.',
      ratios: [],
    };
  }

  if (filesTotal === 0) {
    return {
      filesTotal: 0,
      containersTotal,
      profileTitle: 'Phạm vi đang lọc chỉ gồm Gói / Thư mục gộp',
      profileDetail: `${containersTotal.toLocaleString()} mục đang quản lý ở cấp kho chứa (chưa mở chi tiết từng tệp đơn lẻ).`,
      ratios: [
        {
          key: 'CONTAINER_SHARE',
          label: 'Tỉ lệ gói gộp',
          valueText: '100%',
          status: 'HIGH',
          verdict: 'Không có tệp đơn lẻ để tính tỉ lệ mã nguồn / tài liệu',
        },
      ],
    };
  }

  const codeCount = counts.PYTHON + counts.TS_JS + counts.SCRIPT;
  const docCount = counts.MARKDOWN;
  const cfgCount = counts.JSON + counts.YAML;
  const dbCount = counts.DATABASE;

  const pyPct = (counts.PYTHON / filesTotal) * 100;
  const docPct = (docCount / filesTotal) * 100;
  const cfgPct = (cfgCount / filesTotal) * 100;
  const uiPct = (counts.TS_JS / filesTotal) * 100;

  let profileTitle = 'Hệ thống cân bằng đa tầng';
  let profileDetail = `Mã nguồn (${codeCount}), Tài liệu (${docCount}) và Cấu hình (${cfgCount}) phân bổ tương đối đều trong ${filesTotal.toLocaleString()} tệp đơn lẻ.`;

  if (pyPct >= 35) {
    const uiRatio = counts.TS_JS > 0 ? `${(counts.PYTHON / counts.TS_JS).toFixed(1)}×` : 'áp đảo';
    profileTitle = 'Thiên về Lõi Backend & Tự động hóa Python';
    profileDetail = `Python (.py) chiếm ${pyPct.toFixed(1)}% tệp đơn lẻ (${counts.PYTHON} tệp), gấp ${uiRatio} lớp giao diện TS/JS (${counts.TS_JS} tệp).`;
  } else if (docPct >= 35) {
    profileTitle = 'Thiên về Tri thức, Quy chuẩn & Tài liệu (.md)';
    profileDetail = `Markdown (.md) chiếm ${docPct.toFixed(1)}% (${docCount}/${filesTotal} tệp) — phạm vi đang xem mang tính quản trị/hồ sơ đậm nét.`;
  } else if (cfgPct >= 35) {
    profileTitle = 'Thiên về Cấu hình & Hợp đồng dữ liệu (JSON/YAML)';
    profileDetail = `Cấu hình chiếm ${cfgPct.toFixed(1)}% (${cfgCount}/${filesTotal} tệp) — cần rà soát nguy cơ phình tệp cấu hình trùng lặp.`;
  } else if (uiPct >= 30) {
    profileTitle = 'Thiên về Giao diện Ứng dụng (TypeScript/JS)';
    profileDetail = `TS/JS chiếm ${uiPct.toFixed(1)}% (${counts.TS_JS}/${filesTotal} tệp) trong phạm vi đang chọn.`;
  }

  const ratios: CompositionRatioMetric[] = [];

  // 1. Doc-to-Code Ratio (Healthy engineering band: 0.25 – 0.65)
  if (codeCount > 0) {
    const docToCode = docCount / codeCount;
    const status =
      docToCode < 0.2 ? 'LOW' : docToCode > 0.75 ? 'HIGH' : 'BALANCED';
    const verdict =
      status === 'LOW'
        ? 'Thiếu tài liệu so với mã nguồn (<0.20) · rủi ro khó bàn giao'
        : status === 'HIGH'
        ? 'Tài liệu vượt cao hơn mã nguồn (>0.75) · rà soát tài liệu cũ'
        : 'Cân đối chuẩn kỹ thuật (0.25–0.75)';
    ratios.push({
      key: 'DOC_TO_CODE',
      label: 'Tài liệu / Mã nguồn',
      valueText: `${docToCode.toFixed(2)} (${docCount}:${codeCount})`,
      status,
      verdict,
    });

    // 2. Config-to-Code Ratio (Healthy band: 0.15 – 0.45)
    const cfgToCode = cfgCount / codeCount;
    const cfgStatus =
      cfgToCode < 0.12 ? 'LOW' : cfgToCode > 0.5 ? 'HIGH' : 'BALANCED';
    const cfgVerdict =
      cfgStatus === 'LOW'
        ? 'Ít tệp cấu hình rời (<0.12) · lưu ý rủi ro hardcode'
        : cfgStatus === 'HIGH'
        ? 'Tỉ lệ cấu hình cao (>0.50) · kiểm tra config dư thừa'
        : 'Cân đối chuẩn (0.15–0.45)';
    ratios.push({
      key: 'CONFIG_TO_CODE',
      label: 'Cấu hình / Mã nguồn',
      valueText: `${cfgToCode.toFixed(2)} (${cfgCount}:${codeCount})`,
      status: cfgStatus,
      verdict: cfgVerdict,
    });
  } else {
    ratios.push({
      key: 'DOC_TO_CODE',
      label: 'Mã nguồn thực thi',
      valueText: '0 tệp',
      status: 'INFO',
      verdict: 'Không có tệp mã nguồn trong phạm vi đang lọc',
    });
  }

  // 3. Container granularity & DB concentration note
  const containerShare = (containersTotal / Math.max(1, assets.length)) * 100;
  ratios.push({
    key: 'CONTAINER_SHARE',
    label: 'Gói/Thư mục · DB',
    valueText: `${containersTotal.toLocaleString()} gói (${containerShare.toFixed(0)}%) · ${dbCount} DB`,
    status: containerShare > 45 ? 'HIGH' : 'INFO',
    verdict:
      containerShare > 45
        ? 'Tỉ trọng gói gộp cao · tách khỏi biểu đồ tệp'
        : 'Đã tách sạch khỏi tỉ trọng tệp đơn lẻ',
  });

  return {
    filesTotal,
    containersTotal,
    profileTitle,
    profileDetail,
    ratios,
  };
}

export function hasValidSha256(hash: string | null | undefined): boolean {
  const s = String(hash ?? '').trim();
  return s.length > 0 && s.toUpperCase() !== 'UNKNOWN' && s !== '—';
}

export function isP0Critical(criticality: string | null | undefined): boolean {
  return String(criticality ?? '').toUpperCase().startsWith('P0');
}

export function criticalityShortBadge(criticality: string | null | undefined): {
  code: 'P0' | 'P1' | 'P2';
  label: string;
  tone: 'rust' | 'amber' | 'slate';
} {
  const raw = String(criticality ?? '').toUpperCase();
  if (raw.startsWith('P0')) {
    return { code: 'P0', label: 'P0 Trọng yếu', tone: 'rust' };
  }
  if (raw.startsWith('P1') || raw === 'HIGH') {
    return { code: 'P1', label: 'P1 Vận hành', tone: 'amber' };
  }
  return { code: 'P2', label: 'P2 Hỗ trợ', tone: 'slate' };
}

/**
 * Maps raw placement_status into 4 clean, non-overlapping MECE buckets.
 * Merges CORRECTLY_PLACED + CANONICAL_PLACED into PLACED_VALID.
 */
export function classifyCanonicalPlacement(
  rawPlacement: string | null | undefined
): CanonicalPlacementBucket {
  const s = String(rawPlacement ?? '').toUpperCase();
  if (s === 'CORRECTLY_PLACED' || s === 'CANONICAL_PLACED') {
    return 'PLACED_VALID';
  }
  if (s === 'SANDBOX_ISOLATED') {
    return 'SANDBOX_ISOLATED';
  }
  if (s === 'MISPLACED_RECOMMEND_MOVE') {
    return 'MISPLACED';
  }
  return 'UNKNOWN';
}

/**
 * Classifies an asset strictly by its real file extension from location_endpoint / name_vi.
 * Dot-directories (.git, .github, .vscode) and versioned names (v2.6) are treated as FOLDER_BUNDLE.
 */
export function classifyFileFormat(asset: UnifiedDbAsset): FileFormatBucket {
  const rawPath = String(asset.location_endpoint || asset.name_vi || '').trim();
  // Remove trailing slash
  const cleaned = rawPath.replace(/[\\/]+$/, '');
  const base = cleaned.split(/[\\/]/).pop() ?? '';

  // Must have a non-empty stem before the final dot, and extension must start with a letter
  const match = base.match(/^.+\.([a-zA-Z][a-zA-Z0-9]*)$/);
  if (!match) {
    return 'FOLDER_BUNDLE';
  }

  const ext = match[1].toLowerCase();
  if (ext === 'py') return 'PYTHON';
  if (ext === 'md') return 'MARKDOWN';
  if (ext === 'json' || ext === 'jsonl') return 'JSON';
  if (ext === 'ts' || ext === 'tsx' || ext === 'js' || ext === 'jsx') return 'TS_JS';
  if (ext === 'yaml' || ext === 'yml') return 'YAML';
  if (ext === 'bat' || ext === 'ps1' || ext === 'cmd' || ext === 'sh') return 'SCRIPT';
  if (ext === 'db' || ext === 'sql' || ext === 'sqlite') return 'DATABASE';
  return 'OTHER_FILE';
}

/**
 * Classifies each asset into 1 of 6 strictly MECE functional role layers,
 * resolving overlaps in raw (asset_type, category_l1).
 */
export function classifyFunctionalRole(asset: UnifiedDbAsset): FunctionalRoleBucket {
  const cat = String(asset.category_l1 ?? '').toUpperCase();
  const type = String(asset.asset_type ?? '').toUpperCase();

  // 1. Bundles, repositories, workspaces
  if (
    type === 'BLOCK_REPO' ||
    type === 'PROJECT' ||
    cat.startsWith('BUNDLE_') ||
    cat === 'BLOCK_REPO' ||
    cat === 'CAT_WORKSPACE' ||
    cat === 'CAT_GIT_WORKTREES' ||
    cat === 'CAT_AIOS_TEAM_MONOREPO' ||
    cat === 'CAT_AIOS_TEAM_BACKUP' ||
    cat === 'CAT_LEGACY_REPO' ||
    cat === 'CONTROL_PLANE'
  ) {
    return 'BUNDLE_REPO';
  }

  // 2. Source code & executable skills/services
  if (
    type === 'CODE' ||
    cat === 'CODE_MODULE' ||
    cat === 'SOURCE_CODE' ||
    cat === 'CAT_SOURCE_CODE' ||
    cat === 'AGENT_SKILL' ||
    cat === 'CORE_SERVICE' ||
    cat === 'REST_SERVER' ||
    cat === 'GRAPH_ENGINE' ||
    cat === 'SECURITY_TOOL' ||
    cat === 'CAT_SEAL_ENGINE' ||
    cat === 'CAT_CI_CD_WORKFLOWS'
  ) {
    return 'SOURCE_CODE';
  }

  // 3. Documentation, specs, dossiers, reports, rules
  if (
    type === 'DOC' ||
    cat === 'DOCUMENT_ARTIFACT' ||
    cat === 'DOC_GUIDE' ||
    cat === 'SPEC_DOCUMENT' ||
    cat === 'AUDIT_REPORT' ||
    cat.startsWith('DOSSIER_') ||
    cat === 'CAT_SPEC_FRAMEWORK' ||
    cat === 'CAT_CONSTITUTION_RULES' ||
    cat === 'CAT_SHARED_SKILLS_RULES'
  ) {
    return 'DOCUMENTATION';
  }

  // 4. Configuration, schemas, contracts, budgets
  if (
    type === 'CFG' ||
    cat === 'CONFIG_CONTRACT' ||
    cat === 'CONFIGURATION' ||
    cat === 'CAT_CONFIG' ||
    cat === 'CONFIG_CORE' ||
    cat === 'CAT_CONFIG_AND_PLUGINS' ||
    cat === 'CAT_QUOTA_BUDGET' ||
    cat === 'CAT_CONTEXT_MANAGEMENT'
  ) {
    return 'CONFIGURATION';
  }

  // 5. Databases, ledgers, storage drives, caches
  if (
    type === 'DATA' ||
    cat === 'DATA_LEDGER' ||
    cat === 'CANONICAL_DATABASE' ||
    cat === 'CAT_DATABASE_LEDGER' ||
    cat === 'CAT_TELEMETRY_DB' ||
    cat === 'CAT_CRAWLER_CACHE' ||
    cat === 'STORAGE_DRIVE' ||
    cat === 'CAT_CLOUD_STORAGE'
  ) {
    return 'DATA_STORAGE';
  }

  // 6. Infrastructure, hardware, OS, accounts
  return 'INFRA_IDENTITY';
}

export function classifyAssetHealth(asset: UnifiedDbAsset): AssetHealthBucket {
  const placement = classifyCanonicalPlacement(asset.placement_status);
  const state = String(asset.state ?? '').toUpperCase();

  if (
    placement === 'MISPLACED' ||
    state === 'STOPPED' ||
    state === 'DEPRECATED_LEGACY' ||
    state === 'ERROR' ||
    state === 'FAILED'
  ) {
    return 'ERROR';
  }

  if (
    placement === 'UNKNOWN' ||
    !hasValidSha256(asset.evidence_hash) ||
    state === 'STANDBY' ||
    state === 'DRAFT'
  ) {
    return 'REVIEW';
  }

  return 'OPERATIONAL';
}

export function countAssetHealth(assets: UnifiedDbAsset[]): AssetHealthSummary {
  const counts: AssetHealthSummary = {
    total: assets.length,
    OPERATIONAL: 0,
    REVIEW: 0,
    ERROR: 0,
    p0Total: 0,
    p0Misplaced: 0,
    misplaced: 0,
    unknownPlacement: 0,
    sandboxIsolated: 0,
    placedValid: 0,
    missingHash: 0,
  };

  for (const asset of assets) {
    counts[classifyAssetHealth(asset)] += 1;

    const p0 = isP0Critical(asset.criticality);
    if (p0) counts.p0Total += 1;

    const place = classifyCanonicalPlacement(asset.placement_status);
    if (place === 'MISPLACED') {
      counts.misplaced += 1;
      if (p0) counts.p0Misplaced += 1;
    } else if (place === 'UNKNOWN') {
      counts.unknownPlacement += 1;
    } else if (place === 'SANDBOX_ISOLATED') {
      counts.sandboxIsolated += 1;
    } else {
      counts.placedValid += 1;
    }

    if (!hasValidSha256(asset.evidence_hash)) {
      counts.missingHash += 1;
    }
  }

  return counts;
}

export function toggleExclusion<T>(excluded: T[], value: T): T[] {
  return excluded.includes(value)
    ? excluded.filter((item) => item !== value)
    : [...excluded, value];
}

/**
 * Isolates a single option inside a default-all-checked group by excluding all others.
 * If it is ALREADY the only checked item, restores all items (clears exclusion).
 */
export function isolateOrRestore<T>(allValues: T[], currentExcluded: T[], target: T): T[] {
  const targetExcluded = allValues.filter((v) => v !== target);
  const alreadyIsolated =
    currentExcluded.length === targetExcluded.length &&
    !currentExcluded.includes(target);
  return alreadyIsolated ? [] : targetExcluded;
}

export function countActiveExclusionGroups(c: AssetExclusionFilter): number {
  let n = 0;
  if (c.excludedHealth.length > 0) n += 1;
  if (c.excludedPlacement.length > 0) n += 1;
  if (c.excludedFileFormats.length > 0) n += 1;
  if (c.excludedRoles.length > 0) n += 1;
  if (c.excludedDomains.length > 0) n += 1;
  if (c.onlyP0) n += 1;
  if (c.onlyMissingHash) n += 1;
  return n;
}

export function filterDbAssets(
  assets: UnifiedDbAsset[],
  criteria: AssetExclusionFilter
): UnifiedDbAsset[] {
  const q = criteria.search.trim().toLowerCase();
  const hasExHealth = criteria.excludedHealth.length > 0;
  const hasExPlace = criteria.excludedPlacement.length > 0;
  const hasExFmt = criteria.excludedFileFormats.length > 0;
  const hasExRole = criteria.excludedRoles.length > 0;
  const hasExDomain = criteria.excludedDomains.length > 0;

  return assets.filter((a) => {
    if (hasExHealth && criteria.excludedHealth.includes(classifyAssetHealth(a))) {
      return false;
    }
    if (
      hasExPlace &&
      criteria.excludedPlacement.includes(classifyCanonicalPlacement(a.placement_status))
    ) {
      return false;
    }
    if (hasExFmt && criteria.excludedFileFormats.includes(classifyFileFormat(a))) {
      return false;
    }
    if (hasExRole && criteria.excludedRoles.includes(classifyFunctionalRole(a))) {
      return false;
    }
    if (hasExDomain && criteria.excludedDomains.includes(a.domain)) {
      return false;
    }
    if (criteria.onlyP0 && !isP0Critical(a.criticality)) {
      return false;
    }
    if (criteria.onlyMissingHash && hasValidSha256(a.evidence_hash)) {
      return false;
    }
    if (q) {
      const hay =
        `${a.asset_id} ${a.name_vi} ${a.name_en} ${a.domain} ${a.storage_zone} ${a.location_endpoint} ${a.criticality}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function extractB09Target(guidance: string | null | undefined): string {
  const raw = String(guidance ?? '').trim();
  if (!raw) return '—';
  const marker = /đề xuất dời về\s*:\s*([^.]+)/i;
  const match = raw.match(marker);
  if (match && match[1]) {
    return match[1].trim();
  }
  if (/đúng vị trí|hợp lệ/i.test(raw)) {
    return 'Đúng chuẩn B09';
  }
  return raw.length > 48 ? `${raw.slice(0, 45)}…` : raw;
}

export function detectDomainNamingDrift(
  domainCounts: Record<string, number>
): DomainDriftGroup[] {
  const groups = new Map<string, Array<{ name: string; count: number }>>();

  for (const [name, count] of Object.entries(domainCounts)) {
    const match = name.match(/^D?(\d{2})_/i);
    if (!match) continue;
    const prefix = `D${match[1]}`;
    const list = groups.get(prefix) ?? [];
    list.push({ name, count });
    groups.set(prefix, list);
  }

  const drifts: DomainDriftGroup[] = [];
  for (const [prefix, domains] of groups.entries()) {
    if (domains.length > 1) {
      domains.sort((a, b) => b.count - a.count);
      const totalAssets = domains.reduce((acc, item) => acc + item.count, 0);
      drifts.push({ prefix, domains, totalAssets });
    }
  }

  drifts.sort((a, b) => b.totalAssets - a.totalAssets);
  return drifts;
}

export function evaluateProductIntegrity(products: UnifiedProductItem[]): {
  total: number;
  withCardAndContract: number;
  missingCardOrContract: number;
  missingReadme: number;
  emptyFolders: number;
} {
  let withCardAndContract = 0;
  let missingReadme = 0;
  let emptyFolders = 0;

  for (const p of products) {
    if (p.has_asset_card && p.has_box_contract) withCardAndContract += 1;
    if (!p.has_readme) missingReadme += 1;
    if (p.top_entries === 0) emptyFolders += 1;
  }

  return {
    total: products.length,
    withCardAndContract,
    missingCardOrContract: products.length - withCardAndContract,
    missingReadme,
    emptyFolders,
  };
}

export function buildGovernanceIssues(
  summary: UnifiedAssetCatalogPayload['summary'],
  health: AssetHealthSummary,
  products: UnifiedProductItem[],
  domainDrifts: DomainDriftGroup[]
): GovernanceIssueItem[] {
  const issues: GovernanceIssueItem[] = [];
  const prodStats = evaluateProductIntegrity(products);

  if (health.misplaced > 0) {
    issues.push({
      id: 'ISS-B09-01',
      severity: 'CRITICAL',
      pillar: 'Đặt đúng chỗ',
      title: 'Tài sản đặt sai phân khu B09 cần di dời',
      detail: `Có ${health.misplaced.toLocaleString()} mục nằm lệch thư mục chuẩn (gồm ${health.p0Misplaced} mục ưu tiên P0) cần chuyển về đúng đích quy hoạch.`,
      affectedCount: health.misplaced,
      affectedUnit: 'tài sản',
      actionType: 'FILTER_MISPLACED',
    });
  }

  if (health.unknownPlacement > 0) {
    issues.push({
      id: 'ISS-B09-02',
      severity: 'WARNING',
      pillar: 'Đặt đúng chỗ',
      title: 'Điểm mù chưa đối soát vị trí (UNKNOWN)',
      detail: `${health.unknownPlacement.toLocaleString()} mục thuộc UNKNOWN_ZONE chưa chạy quy tắc phân loại vị trí (khác với 301 mục đã chủ động cách ly Sandbox).`,
      affectedCount: health.unknownPlacement,
      affectedUnit: 'tài sản',
      actionType: 'FILTER_UNKNOWN',
    });
  }

  if (health.missingHash > 0) {
    issues.push({
      id: 'ISS-INT-01',
      severity: 'WARNING',
      pillar: 'Tính trọn vẹn',
      title: 'Tài sản chưa có mã băm niêm phong SHA-256',
      detail: `${health.missingHash.toLocaleString()} mục thiếu bằng chứng băm SHA-256, chưa thể xác minh toàn vẹn tệp.`,
      affectedCount: health.missingHash,
      affectedUnit: 'tài sản',
      actionType: 'FILTER_MISSING_HASH',
    });
  }

  if (prodStats.missingCardOrContract > 0 || prodStats.missingReadme > 0) {
    issues.push({
      id: 'ISS-PRD-01',
      severity: prodStats.missingCardOrContract > 0 ? 'WARNING' : 'MEDIUM',
      pillar: 'Tính trọn vẹn',
      title: 'Hồ sơ đóng gói sản phẩm chưa trọn vẹn',
      detail: `${prodStats.missingCardOrContract}/${prodStats.total} sản phẩm thiếu ASSET_ID_CARD & BOX_CONTRACT${prodStats.emptyFolders > 0 ? ` (${prodStats.emptyFolders} thư mục rỗng)` : ''}; ${prodStats.missingReadme}/${prodStats.total} thiếu tài liệu README.`,
      affectedCount: Math.max(prodStats.missingCardOrContract, prodStats.missingReadme),
      affectedUnit: 'sản phẩm',
      actionType: 'VIEW_PRODUCTS',
    });
  }

  if (domainDrifts.length > 0) {
    const totalAffected = domainDrifts.reduce((sum, g) => sum + g.totalAssets, 0);
    issues.push({
      id: 'ISS-NAM-01',
      severity: 'MEDIUM',
      pillar: 'Chuẩn hóa mã',
      title: `${domainDrifts.length} nhóm miền đặt tên trùng mã tiền tố`,
      detail: `Tồn tại các mã miền song song (${domainDrifts.map((g) => g.prefix).join(', ')}) ảnh hưởng ${totalAffected.toLocaleString()} mục, cần gộp chuẩn hóa tên miền trong AIOS.db.`,
      affectedCount: domainDrifts.length,
      affectedUnit: 'nhóm miền',
      actionType: 'EXPAND_DRIFT',
    });
  }

  if (summary.registry_invalid > 0) {
    issues.push({
      id: 'ISS-REG-01',
      severity: 'CRITICAL',
      pillar: 'Tính trọn vẹn',
      title: 'Thẻ định danh Registry lỗi lược đồ',
      detail: `${summary.registry_invalid}/${summary.registry_total} thẻ ASSET_ID_CARD.json không đạt kiểm định schema.`,
      affectedCount: summary.registry_invalid,
      affectedUnit: 'thẻ',
      actionType: 'VIEW_PRODUCTS',
    });
  }

  return issues;
}

export function formatSnapshotAgeVi(
  isoUtc: string | null | undefined,
  nowMs: number = Date.now()
): { dateText: string; relativeText: string; isStale: boolean } {
  if (!isoUtc) {
    return { dateText: 'Chưa rõ mốc thời gian', relativeText: 'Không rõ độ mới', isStale: true };
  }
  const ts = Date.parse(isoUtc);
  if (Number.isNaN(ts)) {
    return { dateText: isoUtc, relativeText: 'Không rõ độ mới', isStale: true };
  }

  const dateObj = new Date(ts);
  const dd = String(dateObj.getUTCDate()).padStart(2, '0');
  const mm = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = dateObj.getUTCFullYear();
  const hh = String(dateObj.getUTCHours()).padStart(2, '0');
  const min = String(dateObj.getUTCMinutes()).padStart(2, '0');
  const dateText = `${dd}/${mm}/${yyyy} ${hh}:${min} UTC`;

  const diffMs = Math.max(0, nowMs - ts);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) {
    return { dateText, relativeText: 'Vừa đồng bộ (< 1 giờ)', isStale: false };
  }
  if (diffHours < 24) {
    return { dateText, relativeText: `${diffHours} giờ trước`, isStale: false };
  }
  return {
    dateText,
    relativeText: `${diffDays} ngày trước`,
    isStale: diffDays >= 2,
  };
}

function escapeCsvCell(val: string): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildAssetsCsv(assets: UnifiedDbAsset[]): string {
  const header = [
    'asset_id',
    'name_vi',
    'health_status',
    'criticality',
    'functional_role',
    'file_format',
    'domain',
    'b09_placement',
    'b09_target',
    'storage_zone',
    'location_endpoint',
    'evidence_hash',
  ];
  const rows = assets.map((a) =>
    [
      a.asset_id,
      a.name_vi,
      HEALTH_STATUS_META[classifyAssetHealth(a)].label,
      a.criticality,
      FUNCTIONAL_ROLE_META[classifyFunctionalRole(a)].label,
      FILE_FORMAT_META[classifyFileFormat(a)].label,
      a.domain,
      CANONICAL_PLACEMENT_META[classifyCanonicalPlacement(a.placement_status)].label,
      extractB09Target(a.placement_guidance),
      a.storage_zone,
      a.location_endpoint,
      hasValidSha256(a.evidence_hash) ? a.evidence_hash : '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return `\uFEFF${header.join(',')}\n${rows.join('\n')}`;
}

export function buildB09ChecklistMarkdown(
  assets: UnifiedDbAsset[],
  maxItems: number = 100
): string {
  const slice = assets.slice(0, maxItems);
  const lines: string[] = [
    `# Checklist Xử lý Tài sản B09 (${assets.length} mục)`,
    '',
  ];
  for (const a of slice) {
    const crit = criticalityShortBadge(a.criticality).code;
    const status = HEALTH_STATUS_META[classifyAssetHealth(a)].label;
    const target = extractB09Target(a.placement_guidance);
    lines.push(
      `- [ ] [${crit}] \`${a.asset_id}\` (${status}) — ${a.name_vi}`,
      `  - Hiện tại: \`${a.location_endpoint || a.storage_zone}\``,
      `  - Đích B09: ${target}`
    );
  }
  if (assets.length > maxItems) {
    lines.push('', `... còn ${assets.length - maxItems} tài sản khác (dùng Xuất CSV để lấy đủ toàn bộ).`);
  }
  return lines.join('\n');
}
