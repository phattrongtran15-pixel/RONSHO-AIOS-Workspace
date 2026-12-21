import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import { computeCleanBarAxisScale } from '../system/sysRadarMath';

export type SemanticTone = 'neutral' | 'info' | 'healthy' | 'warning' | 'critical' | 'accent';

const DOT_TONE: Record<SemanticTone, string> = {
  neutral: 'bg-[var(--status-unknown)]',
  info: 'bg-[var(--status-info)]',
  healthy: 'bg-[var(--status-ok)]',
  warning: 'bg-[var(--status-warn)]',
  critical: 'bg-[var(--status-danger)]',
  accent: 'bg-[var(--accent-primary)]',
};

const PILL_TONE: Record<SemanticTone, string> = {
  neutral: 'bg-[var(--status-unknown-bg)] text-[var(--text-secondary)]',
  info: 'bg-[var(--status-info-bg)] text-[var(--status-info)]',
  healthy: 'bg-[var(--status-ok-bg)] text-[var(--status-ok)]',
  warning: 'bg-[var(--status-warn-bg)] text-[var(--status-warn)]',
  critical: 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]',
  accent: 'bg-[var(--bg-elevated)] text-[var(--accent-kicker)]',
};

const METRIC_VALUE_TONE: Record<SemanticTone, string> = {
  neutral: 'text-[var(--text-primary)]',
  info: 'text-[var(--text-primary)]',
  healthy: 'text-[var(--text-primary)]',
  warning: 'text-[var(--status-warn)]',
  critical: 'text-[var(--status-danger)]',
  accent: 'text-[var(--text-primary)]',
};

/* -------------------------------------------------------------------------- */
/* 1. StatusPill — Disciplined compact status indicator                       */
/* -------------------------------------------------------------------------- */
export const StatusPill: React.FC<{
  tone?: SemanticTone;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}> = ({ tone = 'neutral', dot = false, children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono-tech text-[11px] font-medium whitespace-nowrap shrink-0 ${PILL_TONE[tone]} ${className}`}
  >
    {dot && <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${DOT_TONE[tone]}`} />}
    <span>{children}</span>
  </span>
);

/* -------------------------------------------------------------------------- */
/* 2. PageHeader — Single-row calm identity header (max 1 primary + 1 ghost)  */
/* -------------------------------------------------------------------------- */
export const PageHeader: React.FC<{
  code: string;
  domain: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}> = ({ code, domain, title, subtitle, actions }) => (
  <header
    data-testid="system-page-header"
    className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]"
  >
    <div className="min-w-0 space-y-1">
      <div className="flex items-center gap-2 text-[11px] font-mono-tech text-[var(--text-muted)]">
        <span className="text-[var(--text-secondary)] font-medium">{code}</span>
        <span aria-hidden="true">·</span>
        <span>{domain}</span>
      </div>
      <h1 className="text-[20px] sm:text-[22px] font-semibold tracking-tight text-[var(--text-primary)] leading-snug">
        {title}
      </h1>
      <p className="text-[12.5px] sm:text-[13px] text-[var(--text-secondary)] leading-relaxed max-w-3xl">
        {subtitle}
      </p>
    </div>
    {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
  </header>
);

/* -------------------------------------------------------------------------- */
/* 3. MetricCard & MetricStrip — Tonal borderless KPIs, zero truncation       */
/* -------------------------------------------------------------------------- */
export interface MetricItem {
  id: string;
  label: string;
  value: string | number;
  hint?: string;
  tone?: SemanticTone;
  active?: boolean;
  onClick?: () => void;
}

export const MetricCard: React.FC<{ item: MetricItem; compact?: boolean }> = ({
  item,
  compact = false,
}) => {
  const tone = item.tone ?? 'neutral';
  const valStr = String(item.value);
  const isLongValue = valStr.length > 9;
  const surfaceClass = item.active
    ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:bg-[var(--bg-elevated)]/75 hover:border-[var(--border-strong)]';

  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_TONE[tone]}`} />
          <span className="text-[11.5px] sm:text-[12px] font-medium text-[var(--text-secondary)] leading-snug">
            {item.label}
          </span>
        </div>
        {item.onClick && !compact && (
          <ArrowUpRight
            aria-hidden="true"
            className={`w-3.5 h-3.5 shrink-0 transition-opacity duration-150 ${
              item.active
                ? 'text-[var(--text-secondary)] opacity-90'
                : 'text-[var(--text-muted)] opacity-0 group-hover:opacity-80'
            }`}
          />
        )}
      </div>

      <div
        className={`mt-2 font-mono-tech font-semibold tabular-nums tracking-tight leading-snug whitespace-nowrap ${
          compact
            ? 'text-[15.5px] xl:text-[17px]'
            : isLongValue
              ? 'text-[18px] sm:text-[19px]'
              : 'text-[22px] sm:text-[24px]'
        } ${METRIC_VALUE_TONE[tone]}`}
      >
        {item.value}
      </div>

      {item.hint && (
        <div className="mt-1.5 text-[11px] sm:text-[11.5px] text-[var(--text-muted)] leading-snug">
          {item.hint}
        </div>
      )}

      {item.active && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-3.5 right-3.5 h-[2px] rounded-full bg-[var(--accent-primary)]/85"
        />
      )}
    </>
  );

  const sharedCls = `group relative rounded-[var(--radius-card)] border text-left transition-colors duration-150 flex flex-col justify-between ${
    compact ? 'px-3.5 py-3 min-h-[96px]' : 'px-4 py-3.5 min-h-[104px]'
  } ${surfaceClass}`;

  if (item.onClick) {
    return (
      <button type="button" onClick={item.onClick} className={`${sharedCls} cursor-pointer`}>
        {body}
      </button>
    );
  }
  return <div className={sharedCls}>{body}</div>;
};

export const MetricStrip: React.FC<{
  items: MetricItem[];
  ariaLabel?: string;
  testId?: string;
}> = ({ items, ariaLabel = 'Chỉ số trọng yếu', testId }) => {
  const isFive = items.length === 5;
  const gridCls =
    items.length >= 6
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6'
      : isFive
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <section aria-label={ariaLabel} data-testid={testId} className={`grid gap-3 ${gridCls}`}>
      {items.map((item) => (
        <MetricCard key={item.id} item={item} compact={isFive} />
      ))}
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. UnderlineTabs — Strict single-line underline tabs + right metadata slot */
/* -------------------------------------------------------------------------- */
export interface UnderlineTabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

export function UnderlineTabs<T extends string>({
  tabs,
  activeId,
  onSelect,
  ariaLabel,
  rightSlot,
  testId,
}: {
  tabs: UnderlineTabItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  ariaLabel: string;
  rightSlot?: React.ReactNode;
  testId?: string;
}) {
  return (
    <div className="px-4 sm:px-5 pt-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-4">
      <div
        role="tablist"
        aria-label={ariaLabel}
        data-testid={testId}
        className="flex items-center gap-1 overflow-x-auto no-scrollbar whitespace-nowrap min-w-0"
      >
        {tabs.map((tab) => {
          const active = activeId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(tab.id)}
              className={`relative px-2.5 pb-2.5 pt-1 text-[12px] transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                active
                  ? 'text-[var(--text-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[var(--accent-primary)]"
                />
              )}
            </button>
          );
        })}
      </div>
      {rightSlot && (
        <div className="hidden lg:inline-flex items-center gap-1.5 pb-2.5 text-[11px] font-mono-tech text-[var(--text-muted)] shrink-0 whitespace-nowrap">
          {rightSlot}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. SectionPanel — Single-elevation obsidian card container                 */
/* -------------------------------------------------------------------------- */
export const SectionPanel: React.FC<{
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  noPadding?: boolean;
  testId?: string;
  ariaLabel?: string;
}> = ({ title, subtitle, rightSlot, children, noPadding = false, testId, ariaLabel }) => (
  <section
    data-testid={testId}
    aria-label={ariaLabel ?? title}
    className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
  >
    {(title || rightSlot) && (
      <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2 min-w-0">
          {title && (
            <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
              {title}
            </h2>
          )}
          {subtitle && <span className="text-[12px] text-[var(--text-muted)]">{subtitle}</span>}
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
    )}
    <div className={noPadding ? '' : 'p-4 sm:p-5'}>{children}</div>
  </section>
);

/* -------------------------------------------------------------------------- */
/* 6. AlertBanner — Calm tonal alert strip (zero heavy red gradient boxes)    */
/* -------------------------------------------------------------------------- */
export const AlertBanner: React.FC<{
  title: string;
  caption?: string;
  countLabel: string;
  tone?: 'critical' | 'warning';
  children: React.ReactNode;
  testId?: string;
}> = ({ title, caption, countLabel, tone = 'critical', children, testId }) => (
  <section
    data-testid={testId}
    className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
  >
    <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span aria-hidden="true" className={`w-2 h-2 rounded-full shrink-0 ${DOT_TONE[tone]}`} />
        <h2 className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">{title}</h2>
        {caption && (
          <span className="hidden sm:inline text-[11.5px] text-[var(--text-muted)] truncate">
            · {caption}
          </span>
        )}
      </div>
      <StatusPill tone={tone}>{countLabel}</StatusPill>
    </div>
    {children}
  </section>
);

/* -------------------------------------------------------------------------- */
/* 7. SignalBarChart — Clean round-tick bar chart with zero-value baseline    */
/* -------------------------------------------------------------------------- */
export interface SignalBarDatum {
  name: string;
  count: number;
  color: string;
  key?: string;
}

export const SignalBarChart: React.FC<{
  data: SignalBarDatum[];
  height?: number;
  unitLabel?: string;
  onBarClick?: (datum: SignalBarDatum) => void;
}> = ({ data, height = 196, unitLabel = 'mục', onBarClick }) => {
  const axisScale = computeCleanBarAxisScale(
    data.map((d) => d.count),
    10
  );

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 20, right: 12, left: -18, bottom: 2 }}
          barCategoryGap="28%"
        >
          <CartesianGrid vertical={false} stroke="var(--border-hairline)" strokeDasharray="2 4" />
          <XAxis
            dataKey="name"
            axisLine={{ stroke: 'var(--border-hairline)' }}
            tickLine={false}
            tick={{ fontSize: 11.5, fill: 'var(--text-secondary)' }}
            dy={6}
          />
          <YAxis
            domain={[0, axisScale.domainMax]}
            ticks={axisScale.ticks}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: 'var(--bg-hover)', opacity: 0.45 }}
            formatter={(value) => [`${value ?? 0} ${unitLabel}`, 'Số lượng']}
            contentStyle={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-strong)',
              borderRadius: 10,
              fontSize: 12,
              color: 'var(--text-primary)',
              padding: '6px 10px',
            }}
          />
          <Bar
            dataKey="count"
            maxBarSize={42}
            minPointSize={3}
            radius={[6, 6, 2, 2]}
            className={onBarClick ? 'cursor-pointer' : undefined}
            onClick={(entry) => {
              if (!onBarClick || !entry) return;
              const match = data.find((d) => d.name === String(entry.name ?? ''));
              if (match) onBarClick(match);
            }}
          >
            {data.map((entry) => (
              <Cell
                key={entry.name}
                fill={entry.count === 0 ? 'var(--border-strong)' : entry.color}
                fillOpacity={entry.count === 0 ? 0.55 : 0.88}
              />
            ))}
            <LabelList
              dataKey="count"
              position="top"
              offset={6}
              style={{
                fill: 'var(--text-secondary)',
                fontSize: 11.5,
                fontFamily: 'var(--font-mono)',
                fontWeight: 500,
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. CleanListRow — Borderless divider row with subtle hover action          */
/* -------------------------------------------------------------------------- */
export const CleanListRow: React.FC<{
  badge: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  onClick?: () => void;
}> = ({ badge, title, subtitle, action, onClick }) => (
  <div
    onClick={onClick}
    className={`group px-4 sm:px-5 py-3 hover:bg-[var(--bg-hover)]/55 transition-colors flex items-center justify-between gap-4 ${
      onClick ? 'cursor-pointer' : ''
    }`}
  >
    <div className="flex items-start gap-3 min-w-0">
      <div className="mt-0.5 shrink-0">{badge}</div>
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-[var(--text-primary)] leading-snug truncate">
          {title}
        </div>
        {subtitle && (
          <div className="text-[12px] text-[var(--text-muted)] leading-snug mt-0.5 truncate">
            {subtitle}
          </div>
        )}
      </div>
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

/* -------------------------------------------------------------------------- */
/* 9. TopologyLayout — Balanced 2-Rail + Center layout (never crushed)        */
/* -------------------------------------------------------------------------- */
export const TopologyLayout: React.FC<{
  leftRail: React.ReactNode;
  center: React.ReactNode;
  rightRail: React.ReactNode;
}> = ({ leftRail, center, rightRail }) => (
  <div className="grid grid-cols-1 xl:grid-cols-[196px_minmax(0,1fr)_196px] gap-3.5 items-stretch">
    {leftRail}
    <div className="space-y-3 min-w-0">{center}</div>
    {rightRail}
  </div>
);
