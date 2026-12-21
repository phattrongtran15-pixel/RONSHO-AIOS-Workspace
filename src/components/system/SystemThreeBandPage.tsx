import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  MetricStrip,
  PageHeader,
  SectionPanel,
  StatusPill,
  type MetricItem,
  type SemanticTone,
} from '../ui/studioPrimitives';

export interface KpiCardItem {
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'neutral' | 'info' | 'success' | 'nominal' | 'warning' | 'critical';
  onClick?: () => void;
  active?: boolean;
}

interface SystemThreeBandPageProps {
  testId: string;
  code: string;
  topModel: string;
  title: string;
  subtitle: string;
  headerActions?: React.ReactNode;
  kpis: KpiCardItem[];
  radarChart?: React.ReactNode;
  belowRadarContent?: React.ReactNode;
  reviewTitle: string;
  reviewCount: number;
  reviewEmptyText?: string;
  reviewContent?: React.ReactNode;
  hideReviewBand?: boolean;
  detailTitle?: string;
  detailActions?: React.ReactNode;
  detailContent?: React.ReactNode;
}

function mapLegacyTone(tone?: KpiCardItem['tone']): SemanticTone {
  if (tone === 'success' || tone === 'nominal') return 'healthy';
  if (tone === 'warning') return 'warning';
  if (tone === 'critical') return 'critical';
  if (tone === 'info') return 'info';
  return 'neutral';
}

/**
 * Global System Control Page Archetype — built 100% from OpenBot shared UI primitives.
 * Automatically upgrades all System Control modules (M01, M03, M04, M09, M16, M20, etc.)
 * with borderless tonal surfaces, zero truncation, and generous bottom safe clearance.
 */
export const SystemThreeBandPage: React.FC<SystemThreeBandPageProps> = ({
  testId,
  code,
  topModel,
  title,
  subtitle,
  headerActions,
  kpis,
  radarChart,
  belowRadarContent,
  reviewTitle,
  reviewCount,
  reviewEmptyText = 'Không có điểm nóng cần quyết định — Trạng thái ổn định.',
  reviewContent,
  hideReviewBand = false,
  detailTitle,
  detailActions,
  detailContent,
}) => {
  const metricItems: MetricItem[] = kpis.map((k) => ({
    id: k.label,
    label: k.label,
    value: k.value,
    hint: k.hint,
    tone: mapLegacyTone(k.tone),
    active: k.active,
    onClick: k.onClick,
  }));

  return (
    <div
      data-testid={testId}
      className="w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-28 md:pb-24"
    >
      <div className="w-full max-w-[1400px] mx-auto px-4 md:px-7 pt-5 space-y-5">
        <PageHeader
          code={code}
          domain={topModel}
          title={title}
          subtitle={subtitle}
          actions={headerActions}
        />

        <MetricStrip items={metricItems} ariaLabel="Chỉ số trọng yếu" testId="system-band-3" />

        {radarChart && (
          <SectionPanel testId="system-band-4" ariaLabel="Radar tín hiệu 3 giây">
            {radarChart}
          </SectionPanel>
        )}

        {belowRadarContent && (
          <section aria-label="Bảng theo dõi phụ" data-testid="system-band-4b">
            {belowRadarContent}
          </section>
        )}

        {!hideReviewBand && (
          <SectionPanel
            testId="system-band-5"
            title={reviewTitle}
            noPadding
            rightSlot={
              <StatusPill tone={reviewCount > 0 ? 'critical' : 'healthy'} dot>
                {reviewCount > 0 ? `${reviewCount} cần xử lý` : 'Ổn định'}
              </StatusPill>
            }
          >
            <div className="max-h-[340px] overflow-y-auto">
              {reviewCount === 0 || !reviewContent ? (
                <div className="px-5 py-8 flex items-center justify-center gap-2.5 text-[13px] text-[var(--text-secondary)]">
                  <CheckCircle2 className="w-4 h-4 text-[var(--status-ok)] shrink-0" />
                  <span>{reviewEmptyText}</span>
                </div>
              ) : (
                reviewContent
              )}
            </div>
          </SectionPanel>
        )}

        {detailContent && (
          <section
            aria-label="Sổ giám sát chi tiết"
            data-testid="system-band-6"
            className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
          >
            {detailTitle && (
              <div className="px-4 sm:px-5 pt-3 border-b border-[var(--border-hairline)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
                <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)] pb-2 lg:pb-3 shrink-0">
                  {detailTitle}
                </h2>
                {detailActions && (
                  <div className="min-w-0 max-w-full overflow-x-auto no-scrollbar">
                    {detailActions}
                  </div>
                )}
              </div>
            )}
            <div className="p-4 sm:p-5">{detailContent}</div>
          </section>
        )}
      </div>
    </div>
  );
};
