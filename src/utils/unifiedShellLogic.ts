import {
  CLOUD_PROVIDERS,
  REAL_SNAPSHOT_MODELS_43,
  type SnapshotModelCard,
} from '../fixtures/realSnapshot';
import type { ControlCenterSnapshot, ModuleId } from '../types/controlCenter';
import { CANONICAL_MODULE_TAXONOMY } from '../data/moduleTaxonomy';

export type SignalSeverity = 'nominal' | 'warning' | 'critical';

export interface SignalSpec {
  severity: SignalSeverity;
  labelVi: string;
  shortVi: string;
  hex: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  dotClass: string;
}

export const SIGNAL_SPECS: Record<SignalSeverity, SignalSpec> = {
  nominal: {
    severity: 'nominal',
    labelVi: 'Ổn định',
    shortVi: 'Ổn định',
    hex: '#10B981',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    bgClass: 'bg-emerald-500/10',
    borderClass: 'border-emerald-500/35',
    dotClass: 'bg-emerald-500',
  },
  warning: {
    severity: 'warning',
    labelVi: 'Cảnh báo / Chờ duyệt',
    shortVi: 'Chờ duyệt',
    hex: '#F59E0B',
    textClass: 'text-amber-600 dark:text-amber-400',
    bgClass: 'bg-amber-500/10',
    borderClass: 'border-amber-500/35',
    dotClass: 'bg-amber-500',
  },
  critical: {
    severity: 'critical',
    labelVi: 'Lỗi / Nghẽn',
    shortVi: 'Lỗi / Nghẽn',
    hex: '#EF4444',
    textClass: 'text-red-600 dark:text-red-400',
    bgClass: 'bg-red-500/10',
    borderClass: 'border-red-500/35',
    dotClass: 'bg-red-500',
  },
};

export function evaluateSystemSignal(params: {
  degradedServices: number;
  sickDiagnostics: number;
  a2aDlqCount: number;
  blockedWorks: number;
  openP0Decisions: number;
  misplacedAssets: number;
}): {
  severity: SignalSeverity;
  score: number;
  headlineVi: string;
  bottleneckCount: number;
} {
  const criticalCount =
    params.degradedServices + params.sickDiagnostics + params.a2aDlqCount;
  const warningCount =
    params.blockedWorks + params.openP0Decisions + (params.misplacedAssets > 0 ? 1 : 0);
  const bottleneckCount = criticalCount + params.blockedWorks + params.openP0Decisions;

  const rawScore = Math.max(
    40,
    Math.min(100, 100 - criticalCount * 14 - warningCount * 4)
  );

  if (criticalCount > 0) {
    return {
      severity: 'critical',
      score: rawScore,
      headlineVi: `${criticalCount} lỗi hạ tầng cần xử lý ngay`,
      bottleneckCount,
    };
  }
  if (warningCount > 0) {
    return {
      severity: 'warning',
      score: rawScore,
      headlineVi: `${params.openP0Decisions} chờ duyệt T4 · ${params.blockedWorks} việc nghẽn`,
      bottleneckCount,
    };
  }
  return {
    severity: 'nominal',
    score: rawScore,
    headlineVi: 'Toàn hệ thống 3 Miền vận hành thông suốt',
    bottleneckCount: 0,
  };
}

export type ModelCapability = 'Reasoning' | 'Coding' | 'Fast Chat' | 'Long Context';
export type ModelStatus = 'ready' | 'throttled' | 'reserve';

export interface EnrichedModelCard extends SnapshotModelCard {
  capability: ModelCapability;
  status: ModelStatus;
  latencyMs: number;
  contextWindowK: number;
  rankIndex: number;
}

const CAPABILITY_ORDER: ModelCapability[] = [
  'Reasoning',
  'Coding',
  'Fast Chat',
  'Long Context',
];

export function enrichSnapshotModels43(
  source: SnapshotModelCard[] = REAL_SNAPSHOT_MODELS_43,
  disabledIds: Set<string> = new Set()
): EnrichedModelCard[] {
  return source.map((m, idx) => {
    const capability =
      m.tier === 'S'
        ? idx % 2 === 0
          ? 'Reasoning'
          : 'Coding'
        : CAPABILITY_ORDER[idx % CAPABILITY_ORDER.length];
    const isDisabled = disabledIds.has(m.model_id) || !m.enabled;
    const status: ModelStatus = isDisabled
      ? 'throttled'
      : m.role_group === 'RESERVE_FILTERED'
        ? 'reserve'
        : idx % 11 === 9
          ? 'throttled'
          : 'ready';
    const baseLatency =
      m.provider === 'Groq / Cerebras'
        ? 180
        : m.provider === 'Gemini Free Pool'
          ? 340
          : m.provider === 'Cloudflare Free'
            ? 290
            : 520;
    const latencyMs = baseLatency + (idx % 7) * 45;
    const contextWindowK =
      m.provider === 'Gemini Free Pool'
        ? 1000
        : m.tier === 'S'
          ? 256
          : m.tier === 'A'
            ? 128
            : 64;
    return {
      ...m,
      enabled: !isDisabled,
      capability,
      status,
      latencyMs,
      contextWindowK,
      rankIndex: idx + 1,
    };
  });
}

export interface ModelFilterCriteria {
  provider: string;
  tier: 'ALL' | 'S' | 'A' | 'B' | 'C';
  capability: 'ALL' | ModelCapability;
  status: 'ALL' | ModelStatus;
  search: string;
}

export function filterModels43(
  models: EnrichedModelCard[],
  criteria: ModelFilterCriteria
): EnrichedModelCard[] {
  const q = criteria.search.trim().toLowerCase();
  return models.filter((m) => {
    if (criteria.provider !== 'ALL' && m.provider !== criteria.provider) return false;
    if (criteria.tier !== 'ALL' && m.tier !== criteria.tier) return false;
    if (criteria.capability !== 'ALL' && m.capability !== criteria.capability) return false;
    if (criteria.status !== 'ALL' && m.status !== criteria.status) return false;
    if (!q) return true;
    const hay = `${m.display_name} ${m.model_id} ${m.provider} tier ${m.tier} ${m.capability} ${m.status}`.toLowerCase();
    return hay.includes(q);
  });
}

export interface ProviderPoolStats {
  provider: string;
  shortName: string;
  total: number;
  readyCount: number;
  reserveCount: number;
  throttledCount: number;
  avgWinRate: number;
  avgLatencyMs: number;
  severity: SignalSeverity;
}

export function shortProviderName(provider: string): string {
  if (provider.startsWith('Gemini')) return 'Gemini Pool';
  if (provider.startsWith('Groq')) return 'Groq / Cerebras';
  if (provider.startsWith('OpenRouter')) return 'OpenRouter';
  if (provider.startsWith('Cloudflare')) return 'Cloudflare';
  return provider;
}

export function buildProviderPoolStats(models: EnrichedModelCard[]): ProviderPoolStats[] {
  return CLOUD_PROVIDERS.map((provider) => {
    const list = models.filter((m) => m.provider === provider);
    const readyCount = list.filter((m) => m.status === 'ready').length;
    const reserveCount = list.filter((m) => m.status === 'reserve').length;
    const throttledCount = list.filter((m) => m.status === 'throttled').length;
    const avgWinRate = list.length
      ? Math.round(list.reduce((s, m) => s + m.win_rate_pct, 0) / list.length)
      : 0;
    const avgLatencyMs = list.length
      ? Math.round(list.reduce((s, m) => s + m.latencyMs, 0) / list.length)
      : 0;
    const severity: SignalSeverity =
      readyCount === 0
        ? 'critical'
        : throttledCount >= 2
          ? 'warning'
          : 'nominal';
    return {
      provider,
      shortName: shortProviderName(provider),
      total: list.length,
      readyCount,
      reserveCount,
      throttledCount,
      avgWinRate,
      avgLatencyMs,
      severity,
    };
  });
}

export interface RoutingChainResult {
  primary: EnrichedModelCard | null;
  backups: EnrichedModelCard[];
  fallbackPolicy: string;
}

export function buildRoutingChain(
  models: EnrichedModelCard[],
  capability: 'ALL' | ModelCapability,
  pinnedPrimaryId?: string | null
): RoutingChainResult {
  const readyPool = models
    .filter((m) => m.status === 'ready')
    .sort((a, b) => b.win_rate_pct - a.win_rate_pct || a.latencyMs - b.latencyMs);

  const matching =
    capability === 'ALL'
      ? readyPool
      : readyPool.filter((m) => m.capability === capability);

  const candidates = matching.length > 0 ? matching : readyPool;

  const pinned = pinnedPrimaryId
    ? models.find((m) => m.model_id === pinnedPrimaryId && m.enabled) ?? null
    : null;
  const primary = pinned ?? candidates[0] ?? null;

  const backups: EnrichedModelCard[] = [];
  const usedProviders = new Set<string>(primary ? [primary.provider] : []);

  // Prefer cross-provider failover chain first
  for (const cand of candidates) {
    if (primary && cand.model_id === primary.model_id) continue;
    if (!usedProviders.has(cand.provider)) {
      backups.push(cand);
      usedProviders.add(cand.provider);
      if (backups.length >= 3) break;
    }
  }
  // Fill remaining slots if fewer than 3 providers had matches
  if (backups.length < 3) {
    for (const cand of readyPool) {
      if (primary && cand.model_id === primary.model_id) continue;
      if (backups.some((b) => b.model_id === cand.model_id)) continue;
      backups.push(cand);
      if (backups.length >= 3) break;
    }
  }

  return {
    primary,
    backups,
    fallbackPolicy: 'Fail-Closed 4-Cloud · Tự hồi vị khi pool chính sẵn sàng',
  };
}

export interface WaveMilestone {
  id: string;
  wave: 'Wave 4' | 'Wave 5';
  title: string;
  domain: 'SYSTEM_CONTROL' | 'AI_SPACE' | 'MORE';
  progressPct: number;
  status: SignalSeverity;
  targetModule: ModuleId;
  summary: string;
}

export const WAVE_4_5_MILESTONES: readonly WaveMilestone[] = [
  {
    id: 'W4-UNIFIED-SHELL',
    wave: 'Wave 4',
    title: 'Hợp nhất Khung 1-App 3 Miền',
    domain: 'SYSTEM_CONTROL',
    progressPct: 100,
    status: 'nominal',
    targetModule: 'M01_EXECUTIVE',
    summary: 'Hợp nhất Control Center 3 Miền (11 Tab / 116 mô-đun) & Dual-Mode Adapter.',
  },
  {
    id: 'W4-BLOCKNOTE-3D',
    wave: 'Wave 4',
    title: 'Workspace AI: BlockNote & 3D Topology',
    domain: 'AI_SPACE',
    progressPct: 96,
    status: 'nominal',
    targetModule: 'WS_BLOCKNOTE',
    summary: 'Soạn thảo BlockNote (Mantine 9) tách lớp Tailwind 4 + Three.js lazy-load.',
  },
  {
    id: 'W5-ROUTING-43',
    wave: 'Wave 5',
    title: 'Visual Routing Studio 43 Models',
    domain: 'AI_SPACE',
    progressPct: 100,
    status: 'nominal',
    targetModule: 'WS_ROUTING_43',
    summary: 'Phân tầng 4 Pool Cloud Free, sơ đồ định tuyến 5 chặng và thử nghiệm tức thì.',
  },
  {
    id: 'W5-MODE-STUDIO',
    wave: 'Wave 5',
    title: 'Mode Studio & Kiểm định GP-07',
    domain: 'MORE',
    progressPct: 92,
    status: 'warning',
    targetModule: 'M03_WORK',
    summary: 'Còn quyết định T4 & hàng đợi kiểm định độc lập GP-07 chờ phê duyệt.',
  },
] as const;

export type ExecutiveDomainFilter = 'ALL' | 'SYSTEM_CONTROL' | 'AI_SPACE' | 'MORE';

export function filterModulesByExecutiveDomain(
  domain: ExecutiveDomainFilter
): typeof CANONICAL_MODULE_TAXONOMY[number][] {
  if (domain === 'ALL') return [...CANONICAL_MODULE_TAXONOMY];
  if (domain === 'SYSTEM_CONTROL') {
    return CANONICAL_MODULE_TAXONOMY.filter((m) => m.workspaceDomain === 'REPORTS');
  }
  if (domain === 'AI_SPACE') {
    return CANONICAL_MODULE_TAXONOMY.filter((m) => m.workspaceDomain === 'AI_WORKSPACE');
  }
  return CANONICAL_MODULE_TAXONOMY.filter((m) => m.workspaceDomain === 'PROJECTS');
}

export type PaletteCategory = 'all' | 'modules' | 'waves' | 'models' | 'docs';

export interface UnifiedPaletteItem {
  id: string;
  category: Exclude<PaletteCategory, 'all'>;
  title: string;
  subtitle: string;
  badge: string;
  keywords: string;
  targetModule?: ModuleId;
  modelId?: string;
  entityRef?: { type: ControlCenterSnapshot['works'][number] extends never ? never : 'WORK' | 'DECISION' | 'GAP' | 'WORKFLOW' | 'ASSET'; id: string };
}

export function buildUnifiedPaletteItems(
  snapshot: ControlCenterSnapshot
): UnifiedPaletteItem[] {
  const items: UnifiedPaletteItem[] = [];

  // 1. Modules across all 3 Domains + Workspace AI
  for (const mod of CANONICAL_MODULE_TAXONOMY) {
    items.push({
      id: `mod-${mod.id}`,
      category: 'modules',
      title: mod.shortLabel,
      subtitle: `${mod.group} · ${mod.description}`,
      badge: mod.domainId,
      keywords: `${mod.id} ${mod.code} ${mod.domainId} ${mod.label} ${mod.shortLabel} ${mod.group} ${mod.description}`.toLowerCase(),
      targetModule: mod.id,
    });
  }

  // 2. Wave 4 & Wave 5 Milestones
  for (const w of WAVE_4_5_MILESTONES) {
    items.push({
      id: `wave-${w.id}`,
      category: 'waves',
      title: `${w.wave} · ${w.title}`,
      subtitle: `${w.progressPct}% hoàn tất · ${w.summary}`,
      badge: `${w.progressPct}%`,
      keywords: `${w.id} ${w.wave} ${w.title} ${w.summary} ${w.domain}`.toLowerCase(),
      targetModule: w.targetModule,
    });
  }

  // 3. 43 Routing Models
  const enrichedModels = enrichSnapshotModels43();
  for (const m of enrichedModels) {
    items.push({
      id: `model-${m.model_id}`,
      category: 'models',
      title: m.display_name,
      subtitle: `${m.provider} · ${m.capability} · Win ${m.win_rate_pct}% · ${m.latencyMs}ms`,
      badge: `Tier ${m.tier}`,
      keywords: `${m.model_id} ${m.display_name} ${m.provider} tier ${m.tier} ${m.capability} routing model 43`.toLowerCase(),
      targetModule: 'WS_ROUTING_43',
      modelId: m.model_id,
    });
  }

  // 4. Docs, Workflows, Decisions, Gaps & Works
  for (const doc of snapshot.knowledgeDocs) {
    items.push({
      id: `doc-${doc.id}`,
      category: 'docs',
      title: doc.title,
      subtitle: `${doc.category} · ${doc.sourcePath}`,
      badge: doc.version,
      keywords: `${doc.id} ${doc.title} ${doc.category} ${doc.summary} ${doc.sourcePath}`.toLowerCase(),
      targetModule: 'M10_KNOWLEDGE',
    });
  }
  for (const dec of snapshot.decisions.slice(0, 12)) {
    items.push({
      id: `dec-${dec.id}`,
      category: 'docs',
      title: dec.mission,
      subtitle: `Quyết định ${dec.priority} · ${dec.problem}`,
      badge: dec.priority,
      keywords: `${dec.id} ${dec.workId} ${dec.mission} ${dec.problem} decision quyet dinh`.toLowerCase(),
      targetModule: 'M03_WORK',
      entityRef: { type: 'DECISION', id: dec.id },
    });
  }
  for (const gap of snapshot.gaps.slice(0, 10)) {
    items.push({
      id: `gap-${gap.id}`,
      category: 'docs',
      title: gap.title,
      subtitle: `Lỗ hổng ${gap.severity} · ${gap.summary}`,
      badge: gap.severity,
      keywords: `${gap.id} ${gap.title} ${gap.summary} gap lo hong`.toLowerCase(),
      targetModule: 'M16_SELF_HEALTH',
      entityRef: { type: 'GAP', id: gap.id },
    });
  }

  return items;
}

export function filterUnifiedPaletteItems(
  items: UnifiedPaletteItem[],
  query: string,
  category: PaletteCategory
): UnifiedPaletteItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.keywords.includes(q)
    );
  });
}
