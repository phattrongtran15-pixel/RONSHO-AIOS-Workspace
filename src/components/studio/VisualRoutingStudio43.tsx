import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Layers,
  MessageSquare,
  Pin,
  PinOff,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CLOUD_PROVIDERS } from '../../fixtures/realSnapshot';
import {
  SIGNAL_SPECS,
  buildProviderPoolStats,
  buildRoutingChain,
  enrichSnapshotModels43,
  filterModels43,
  shortProviderName,
  type EnrichedModelCard,
  type ModelCapability,
  type ModelStatus,
} from '../../utils/unifiedShellLogic';
import { useUnifiedSplit } from '../../state/UnifiedSplitContext';

interface VisualRoutingStudio43Props {
  compact?: boolean;
  initialHighlightModelId?: string | null;
}

const CAPABILITIES: Array<'ALL' | ModelCapability> = [
  'ALL',
  'Reasoning',
  'Coding',
  'Fast Chat',
  'Long Context',
];

const TIERS: Array<'ALL' | 'S' | 'A' | 'B' | 'C'> = ['ALL', 'S', 'A', 'B', 'C'];

const STATUS_OPTIONS: Array<{ id: 'ALL' | ModelStatus; label: string }> = [
  { id: 'ALL', label: 'Mọi trạng thái' },
  { id: 'ready', label: 'Sẵn sàng' },
  { id: 'throttled', label: 'Giới hạn / Tạm tắt' },
  { id: 'reserve', label: 'Dự phòng (Tier C)' },
];

function getStatusBadge(status: ModelStatus) {
  if (status === 'ready') {
    return { label: 'Ổn định', spec: SIGNAL_SPECS.nominal };
  }
  if (status === 'reserve') {
    return { label: 'Dự phòng', spec: SIGNAL_SPECS.warning };
  }
  return { label: 'Giới hạn', spec: SIGNAL_SPECS.critical };
}

export const VisualRoutingStudio43: React.FC<VisualRoutingStudio43Props> = ({
  compact = false,
  initialHighlightModelId = null,
}) => {
  const { open: splitOpen, presentationMode, openWithContext } = useUnifiedSplit();
  const isNarrow = compact || (splitOpen && presentationMode === 'split');
  const [providerFilter, setProviderFilter] = useState<string>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'S' | 'A' | 'B' | 'C'>('ALL');
  const [capabilityFilter, setCapabilityFilter] = useState<'ALL' | ModelCapability>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ModelStatus>('ALL');
  const [search, setSearch] = useState('');
  const [groupBy, setGroupBy] = useState<'provider' | 'tier'>('provider');
  const [pinnedPrimaryId, setPinnedPrimaryId] = useState<string | null>(
    initialHighlightModelId || null
  );
  const [disabledIds, setDisabledIds] = useState<Set<string>>(() => new Set());
  const [activeStage, setActiveStage] = useState<number>(2);

  const enrichedModels = useMemo(
    () => enrichSnapshotModels43(undefined, disabledIds),
    [disabledIds]
  );

  const poolStats = useMemo(
    () => buildProviderPoolStats(enrichedModels),
    [enrichedModels]
  );

  const routingChain = useMemo(
    () => buildRoutingChain(enrichedModels, capabilityFilter, pinnedPrimaryId),
    [enrichedModels, capabilityFilter, pinnedPrimaryId]
  );

  const filteredModels = useMemo(
    () =>
      filterModels43(enrichedModels, {
        provider: providerFilter,
        tier: tierFilter,
        capability: capabilityFilter,
        status: statusFilter,
        search,
      }),
    [enrichedModels, providerFilter, tierFilter, capabilityFilter, statusFilter, search]
  );

  const groupedEntries = useMemo(() => {
    const map = new Map<string, EnrichedModelCard[]>();
    if (groupBy === 'provider') {
      for (const p of CLOUD_PROVIDERS) map.set(p, []);
      for (const m of filteredModels) {
        const list = map.get(m.provider) ?? [];
        list.push(m);
        map.set(m.provider, list);
      }
    } else {
      for (const t of ['S', 'A', 'B', 'C'] as const) map.set(`Hạng ${t}`, []);
      for (const m of filteredModels) {
        const key = `Hạng ${m.tier}`;
        const list = map.get(key) ?? [];
        list.push(m);
        map.set(key, list);
      }
    }
    return Array.from(map.entries()).filter(([, list]) => list.length > 0);
  }, [filteredModels, groupBy]);

  const readyTotal = useMemo(
    () => enrichedModels.filter((m) => m.status === 'ready').length,
    [enrichedModels]
  );

  const toggleModelEnabled = (modelId: string) => {
    setDisabledIds((prev) => {
      const next = new Set(prev);
      if (next.has(modelId)) next.delete(modelId);
      else next.add(modelId);
      return next;
    });
  };

  const resetFilters = () => {
    setProviderFilter('ALL');
    setTierFilter('ALL');
    setCapabilityFilter('ALL');
    setStatusFilter('ALL');
    setSearch('');
  };

  const hasFilters =
    providerFilter !== 'ALL' ||
    tierFilter !== 'ALL' ||
    capabilityFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    search.trim().length > 0;

  const testModelInChat = (model: EnrichedModelCard) => {
    openWithContext({
      tab: 'chat',
      title: `Kiểm thử ${model.display_name} (${shortProviderName(model.provider)})`,
      modelId: model.model_id,
      prompt: `Kiểm tra tuyến định tuyến cho ${model.display_name} (Hạng ${model.tier} · ${model.capability} · Win ${model.win_rate_pct}%) và đề xuất chuỗi dự phòng tối ưu.`,
    });
  };

  return (
    <div
      data-testid="visual-routing-studio-43"
      className={compact ? 'space-y-4' : 'space-y-5 max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 py-4'}
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div className="min-w-0">
          <div className="text-[11px] font-mono-tech text-[var(--text-muted)]">
            Workspace AI · AI-02 · 4 Cloud Free Pools · 0 Paid API Key
          </div>
          <h1
            className={`font-semibold tracking-tight text-[var(--text-primary)] mt-0.5 ${
              compact ? 'text-[16px]' : 'text-[22px]'
            }`}
          >
            Visual Routing Studio — 43 Models
          </h1>
          <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5 max-w-2xl">
            Quan sát luồng định tuyến 5 chặng, lọc nhanh theo năng lực và trạng thái pool, ghim model chủ lực hoặc thử nghiệm trực tiếp trong Split-View Chat.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right font-mono-tech text-[11px] text-[var(--text-secondary)] tabular-nums pr-2">
            <span className="text-emerald-400 font-semibold">{readyTotal} sẵn sàng</span>
            <span className="mx-1.5 text-[var(--text-muted)]">·</span>
            <span>{enrichedModels.length} tổng model</span>
          </div>
          {pinnedPrimaryId && (
            <button
              type="button"
              onClick={() => setPinnedPrimaryId(null)}
              className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[11.5px] text-[var(--text-secondary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PinOff className="w-3.5 h-3.5" />
              <span>Bỏ ghim #1</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Interactive 5-Stage Visual Routing Pipeline */}
      <section
        aria-label="Sơ đồ Luồng Định tuyến Trực quan"
        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Sơ đồ Luồng Định tuyến Trực quan (Cross-Provider Failover)
            </h2>
            <p className="text-[11.5px] text-[var(--text-muted)]">
              Chọn năng lực mục tiêu để xem chuỗi Primary → Dự phòng 3 tầng tự động điều chỉnh tức thì.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)]">
            {CAPABILITIES.map((cap) => {
              const active = capabilityFilter === cap;
              return (
                <button
                  key={cap}
                  type="button"
                  onClick={() => setCapabilityFilter(cap)}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cap === 'ALL' ? 'Mọi năng lực' : cap}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5 Visual Flow Stations */}
        <div
          className={`grid gap-2.5 ${
            isNarrow
              ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
              : 'grid-cols-1 md:grid-cols-5'
          }`}
        >
          {[
            {
              step: 1,
              title: '1. Phân loại Nhu cầu',
              metric: capabilityFilter === 'ALL' ? 'AUTO Demand' : capabilityFilter,
              detail: 'Định tuyến 0-token theo ý định & ngữ cảnh',
              severity: 'nominal' as const,
            },
            {
              step: 2,
              title: '2. Primary (#1 Chính)',
              metric: routingChain.primary ? routingChain.primary.display_name : 'Không có',
              detail: routingChain.primary
                ? `${shortProviderName(routingChain.primary.provider)} · Hạng ${routingChain.primary.tier} · Win ${routingChain.primary.win_rate_pct}%`
                : 'Bật ít nhất 1 model sẵn sàng',
              severity: routingChain.primary ? ('nominal' as const) : ('critical' as const),
            },
            {
              step: 3,
              title: '3. Dự phòng BK1 → BK2',
              metric: routingChain.backups.slice(0, 2).map((b) => shortProviderName(b.provider)).join(' → ') || '—',
              detail: routingChain.backups[0]
                ? `${routingChain.backups[0].display_name} (${routingChain.backups[0].latencyMs}ms)`
                : 'Chưa có model dự phòng',
              severity: routingChain.backups.length >= 2 ? ('nominal' as const) : ('warning' as const),
            },
            {
              step: 4,
              title: '4. Dự phòng BK3 & GP-07',
              metric: routingChain.backups[2] ? shortProviderName(routingChain.backups[2].provider) : 'Fail-Closed',
              detail: 'Kiểm định chéo hãng · Không gọi Paid Key',
              severity: 'nominal' as const,
            },
            {
              step: 5,
              title: '5. Phản hồi & Hồi vị',
              metric: 'Cloud Preview / Live',
              detail: routingChain.fallbackPolicy,
              severity: 'nominal' as const,
            },
          ].map((node, idx) => {
            const spec = SIGNAL_SPECS[node.severity];
            const selected = activeStage === node.step;
            return (
              <button
                key={node.step}
                type="button"
                onClick={() => setActiveStage(node.step)}
                className={`relative text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                  selected
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[var(--text-secondary)] truncate">
                    {node.title}
                  </span>
                  <span className={`font-mono-tech text-[10px] font-semibold shrink-0 ${spec.textClass}`}>
                    {spec.shortVi}
                  </span>
                </div>
                <div className="mt-1.5 text-[13px] font-semibold text-[var(--text-primary)] truncate">
                  {node.metric}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)] line-clamp-2 leading-snug">
                  {node.detail}
                </div>
                {!isNarrow && idx < 4 && (
                  <ArrowRight
                    aria-hidden="true"
                    className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)] z-10 bg-[var(--bg-surface)] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Active Routing Chain Summary Strip */}
        {routingChain.primary && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)] text-[12px]">
            <div className="flex flex-wrap items-center gap-2 text-[var(--text-secondary)] min-w-0">
              <Zap className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <span className="font-medium text-[var(--text-primary)]">Tuyến đang chọn:</span>
              <span className="font-mono-tech text-[11.5px] text-[var(--accent-kicker)]">
                {routingChain.primary.display_name}
              </span>
              {routingChain.backups.map((bk, idx) => (
                <React.Fragment key={bk.model_id}>
                  <span className="text-[var(--text-muted)]">→</span>
                  <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                    BK{idx + 1}: {bk.display_name}
                  </span>
                </React.Fragment>
              ))}
            </div>
            <button
              type="button"
              onClick={() => testModelInChat(routingChain.primary!)}
              className="h-7 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Thử tuyến này trong Chat</span>
            </button>
          </div>
        )}
      </section>

      {/* 2. 4 Cloud Provider Pools + Distribution Chart */}
      {!compact && (
        <div className={`grid grid-cols-1 ${isNarrow ? '2xl:grid-cols-12' : 'lg:grid-cols-12'} gap-4`}>
          <div className={`${isNarrow ? '2xl:col-span-7' : 'lg:col-span-7'} grid grid-cols-1 sm:grid-cols-2 gap-3`}>
            {poolStats.map((pool) => {
              const spec = SIGNAL_SPECS[pool.severity];
              const isSelected = providerFilter === pool.provider;
              return (
                <button
                  key={pool.provider}
                  type="button"
                  onClick={() =>
                    setProviderFilter(isSelected ? 'ALL' : pool.provider)
                  }
                  className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                      {pool.provider}
                    </span>
                    <span className={`font-mono-tech text-[10.5px] font-semibold shrink-0 ${spec.textClass}`}>
                      {spec.shortVi}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="text-[22px] font-semibold tabular-nums text-[var(--text-primary)]">
                      {pool.readyCount}
                      <span className="text-[13px] font-normal text-[var(--text-muted)]">
                        /{pool.total}
                      </span>
                    </span>
                    <span className="font-mono-tech text-[11.5px] tabular-nums text-[var(--text-secondary)]">
                      Win {pool.avgWinRate}% · {pool.avgLatencyMs}ms
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--bg-canvas)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.round((pool.readyCount / Math.max(1, pool.total)) * 100)}%`,
                        backgroundColor: spec.hex,
                      }}
                    />
                  </div>
                  <div className="mt-2 text-[11px] text-[var(--text-muted)] flex items-center justify-between">
                    <span>Dự phòng: {pool.reserveCount} · Giới hạn: {pool.throttledCount}</span>
                    <span className="text-[var(--accent-kicker)] shrink-0">
                      {isSelected ? 'Đang lọc ✓' : 'Lọc pool →'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className={`${isNarrow ? '2xl:col-span-5' : 'lg:col-span-5'} rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex flex-col`}>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                Hiệu suất Trung bình theo Pool (Win Rate %)
              </h3>
              <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
                4 Cloud Free
              </span>
            </div>
            <div className="flex-1 min-h-[175px]">
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={poolStats} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" />
                  <XAxis
                    dataKey="shortName"
                    interval={0}
                    tickFormatter={(v: string) =>
                      v.startsWith('Groq') ? 'Groq' : v.startsWith('Gemini') ? 'Gemini' : v
                    }
                    tick={{ fontSize: 10.5, fill: 'var(--text-muted)' }}
                  />
                  <YAxis
                    domain={[60, 100]}
                    tick={{ fontSize: 10.5, fill: 'var(--text-muted)' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--bg-hover)' }}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 8,
                      fontSize: 11.5,
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Bar dataKey="avgWinRate" name="Win Rate %" radius={[6, 6, 0, 0]}>
                    {poolStats.map((entry) => (
                      <Cell
                        key={entry.provider}
                        fill={
                          providerFilter === entry.provider
                            ? '#FF790F'
                            : SIGNAL_SPECS[entry.severity].hex
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* 3. Multi-Axis Filter & Grouping Controls */}
      <section
        aria-label="Bộ lọc 43 Models"
        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Tìm model theo tên, hãng hoặc năng lực"
              placeholder="Tìm model (VD: Model #01, Gemini, Reasoning, Tier S)..."
              className="w-full h-8 pl-8 pr-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] focus:border-[var(--accent-primary)] outline-none text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          {/* Tier Segmented Filter */}
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)]">
            {TIERS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTierFilter(t)}
                className={`px-2 py-1 rounded-md font-mono-tech text-[11px] font-medium cursor-pointer transition-colors ${
                  tierFilter === t
                    ? 'bg-[var(--filter-active-bg)] text-[var(--filter-active-ink)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t === 'ALL' ? 'Mọi Hạng' : `Hạng ${t}`}
              </button>
            ))}
          </div>

          {/* Status Select */}
          <select
            aria-label="Lọc theo trạng thái model"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ModelStatus)}
            className="h-8 px-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] outline-none"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Group Mode Toggle */}
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setGroupBy('provider')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                groupBy === 'provider'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>Theo Hãng</span>
            </button>
            <button
              type="button"
              onClick={() => setGroupBy('tier')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                groupBy === 'tier'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Theo Hạng</span>
            </button>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Xóa lọc</span>
            </button>
          )}
        </div>

        <div className="flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
          <span>
            Đang hiển thị <strong className="text-[var(--text-primary)] tabular-nums">{filteredModels.length}</strong> / 43 model
            {providerFilter !== 'ALL' ? ` · Pool: ${providerFilter}` : ''}
          </span>
          <span className="hidden sm:inline font-mono-tech text-[10.5px]">
            Ghim #1 để ưu tiên định tuyến · Bấm Thử Chat để kiểm chứng tức thì
          </span>
        </div>
      </section>

      {/* 4. Grouped Model Matrix (Clean, Scannable, Zero Clutter) */}
      {groupedEntries.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center space-y-2">
          <p className="text-[13.5px] font-medium text-[var(--text-primary)]">
            Không có model nào khớp bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="h-8 px-3 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold cursor-pointer"
          >
            Khôi phục toàn bộ 43 model
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedEntries.map(([groupName, items]) => (
            <section
              key={groupName}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
            >
              <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Cpu className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <h3 className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                    {groupName}
                  </h3>
                  <span className="font-mono-tech text-[11px] text-[var(--text-muted)] tabular-nums">
                    ({items.length} model)
                  </span>
                </div>
                <span className="font-mono-tech text-[11px] text-emerald-400 tabular-nums shrink-0">
                  {items.filter((i) => i.status === 'ready').length} sẵn sàng
                </span>
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                {items.map((model) => {
                  const statusInfo = getStatusBadge(model.status);
                  const isPinned = pinnedPrimaryId === model.model_id;
                  const isPrimary = routingChain.primary?.model_id === model.model_id;
                  return (
                    <div
                      key={model.model_id}
                      data-testid={`routing-model-card-${model.model_id}`}
                      className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 transition-colors hover:bg-[var(--bg-hover)] ${
                        isPrimary ? 'bg-[var(--bg-elevated)]/60' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                            {model.display_name}
                          </span>
                          <span className="font-mono-tech text-[11px] text-[var(--accent-kicker)] shrink-0">
                            Hạng {model.tier}
                          </span>
                          {isPrimary && (
                            <span className="font-mono-tech text-[10.5px] font-semibold text-emerald-400 inline-flex items-center gap-1 shrink-0">
                              <CheckCircle2 className="w-3 h-3" />
                              {isPinned ? 'Đang ghim #1' : 'Tuyến #1'}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[var(--text-muted)] font-mono-tech tabular-nums">
                          <span>{model.capability}</span>
                          <span aria-hidden="true">·</span>
                          <span>{shortProviderName(model.provider)}</span>
                          <span aria-hidden="true">·</span>
                          <span>Win {model.win_rate_pct}%</span>
                          <span aria-hidden="true">·</span>
                          <span>{model.latencyMs}ms</span>
                          <span aria-hidden="true">·</span>
                          <span>{model.contextWindowK}k ctx</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`font-mono-tech text-[11px] font-semibold ${statusInfo.spec.textClass}`}>
                          {statusInfo.label}
                        </span>

                        <button
                          type="button"
                          onClick={() => toggleModelEnabled(model.model_id)}
                          aria-pressed={model.enabled}
                          className={`h-7 px-2 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                            model.enabled
                              ? 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              : 'border-red-500/40 bg-red-500/10 text-red-400'
                          }`}
                        >
                          {model.enabled ? 'Đang bật' : 'Đã tắt'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setPinnedPrimaryId(isPinned ? null : model.model_id)
                          }
                          disabled={!model.enabled}
                          title={isPinned ? 'Gỡ ghim tuyến #1' : 'Ghim làm tuyến #1'}
                          className={`h-7 px-2 rounded-md border text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 ${
                            isPinned
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                          <span className="hidden sm:inline">{isPinned ? 'Bỏ ghim' : 'Ghim #1'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => testModelInChat(model)}
                          className="h-7 px-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ShieldCheck className="w-3 h-3 text-[var(--accent-primary)]" />
                          <span>Thử Chat</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
