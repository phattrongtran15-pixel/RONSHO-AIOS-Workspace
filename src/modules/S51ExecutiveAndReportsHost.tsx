import React, { Suspense, lazy, useState } from 'react';
import { FileBarChart, LayoutDashboard } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { M01ExecutiveOverview } from './M01ExecutiveOverview';

const LazyM11ReportStudio = lazy(() =>
  import('./M11ReportStudio').then((m) => ({ default: m.M11ReportStudio }))
);

type ExecTab = 'OVERVIEW' | 'REPORTS';

export const S51ExecutiveAndReportsHost: React.FC<{ initialTab?: ExecTab }> = ({ initialTab = 'OVERVIEW' }) => {
  const { bi } = useI18n();
  const [tab, setTab] = useState<ExecTab>(initialTab);

  return (
    <div data-testid="s51-exec-reports-host" className="space-y-3">
      <div
        role="tablist"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 border-b border-[var(--border-hairline)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'OVERVIEW'}
          data-testid="s51-tab-overview"
          onClick={() => setTab('OVERVIEW')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'OVERVIEW'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          <span>{bi('Tổng quan Điều hành', 'Executive Dashboard')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'REPORTS'}
          data-testid="s51-tab-reports"
          onClick={() => setTab('REPORTS')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'REPORTS'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <FileBarChart className="w-3.5 h-3.5" />
          <span>{bi('Báo cáo & Xuất tệp', 'Reports & Exports')}</span>
        </button>
      </div>

      {tab === 'OVERVIEW' ? (
        <M01ExecutiveOverview />
      ) : (
        <Suspense
          fallback={
            <div className="p-6 text-center font-mono-tech text-[12px] text-[var(--text-muted)]">
              {bi('Đang tải Báo cáo & Xuất tệp...', 'Loading Reports & Exports...')}
            </div>
          }
        >
          <LazyM11ReportStudio />
        </Suspense>
      )}
    </div>
  );
};
