import React, { Suspense, lazy, useState } from 'react';
import { LayoutGrid, ListChecks } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

const LazyS22SovereignGateHost = lazy(() =>
  import('./S22SovereignGateHost').then((m) => ({ default: m.S22SovereignGateHost }))
);
const LazyM03WorkDispatch = lazy(() =>
  import('./M03WorkDispatch').then((m) => ({ default: m.M03WorkDispatch }))
);

type WorkTab = 'BOARD' | 'DISPATCH';

export const S22UnifiedWorkHost: React.FC<{ initialTab?: WorkTab }> = ({ initialTab = 'BOARD' }) => {
  const { bi } = useI18n();
  const [tab, setTab] = useState<WorkTab>(initialTab);

  return (
    <div data-testid="s22-unified-work-host" className="space-y-3">
      <div
        role="tablist"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 border-b border-[var(--border-hairline)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'BOARD'}
          data-testid="s22-tab-board"
          onClick={() => setTab('BOARD')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'BOARD'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5" />
          <span>{bi('Bảng Công việc & Duyệt', 'Task Board & Gate')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'DISPATCH'}
          data-testid="s22-tab-dispatch"
          onClick={() => setTab('DISPATCH')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'DISPATCH'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>{bi('Điều phối & Ma trận Ưu tiên', 'Dispatch & Priority Matrix')}</span>
        </button>
      </div>

      <Suspense
        fallback={
          <div className="p-6 text-center font-mono-tech text-[12px] text-[var(--text-muted)]">
            {bi('Đang tải khu vực công việc...', 'Loading task view...')}
          </div>
        }
      >
        {tab === 'BOARD' ? <LazyS22SovereignGateHost /> : <LazyM03WorkDispatch />}
      </Suspense>
    </div>
  );
};
