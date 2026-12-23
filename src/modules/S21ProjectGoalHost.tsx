import React, { Suspense, lazy, useState } from 'react';
import { FolderKanban, Target } from 'lucide-react';
import { S21ProjectGoalPanel } from '../components/gen3/S21ProjectGoalPanel';

const LazyM15ProjectHub = lazy(() =>
  import('./M15ProjectHub').then((m) => ({ default: m.M15ProjectHub }))
);

type S21Tab = 'PROJECT_GOAL' | 'PROJECT_HUB';

export const S21ProjectGoalHost: React.FC = () => {
  const [tab, setTab] = useState<S21Tab>('PROJECT_GOAL');

  return (
    <div data-testid="module-s21-host" className="space-y-4">
      <div
        role="tablist"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 border-b border-[var(--border-hairline)]"
      >
        <button
          type="button"
          role="tab"
          data-testid="s21-tab-goal"
          aria-selected={tab === 'PROJECT_GOAL'}
          onClick={() => setTab('PROJECT_GOAL')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'PROJECT_GOAL'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>Project = Goal &amp; QC (3.1–3.4)</span>
        </button>
        <button
          type="button"
          role="tab"
          data-testid="s21-tab-hub"
          aria-selected={tab === 'PROJECT_HUB'}
          onClick={() => setTab('PROJECT_HUB')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'PROJECT_HUB'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <FolderKanban className="w-3.5 h-3.5" />
          <span>Danh mục Dự án Tổng hợp (M15)</span>
        </button>
      </div>

      {tab === 'PROJECT_GOAL' ? (
        <S21ProjectGoalPanel />
      ) : (
        <Suspense
          fallback={
            <div className="p-8 text-center font-mono-tech text-[12px] text-[var(--text-muted)]">
              Đang nạp Project Hub...
            </div>
          }
        >
          <LazyM15ProjectHub />
        </Suspense>
      )}
    </div>
  );
};
