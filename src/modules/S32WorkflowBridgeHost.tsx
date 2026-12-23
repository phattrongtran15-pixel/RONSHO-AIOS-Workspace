import React, { Suspense, lazy, useState } from 'react';
import { GitBranch, Workflow } from 'lucide-react';
import { S13VnWorkflowStudio } from '../components/gen3/S13VnWorkflowStudio';

const LazyM22WorkflowsStudio = lazy(() =>
  import('./M22WorkflowsStudio').then((m) => ({ default: m.M22WorkflowsStudio }))
);

type S32Tab = 'VN_DAG' | 'OPENBOT_STUDIO';

export const S32WorkflowBridgeHost: React.FC = () => {
  const [tab, setTab] = useState<S32Tab>('VN_DAG');

  return (
    <div data-testid="module-s32-host" className="space-y-4">
      <div
        role="tablist"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 border-b border-[var(--border-hairline)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'VN_DAG'}
          onClick={() => setTab('VN_DAG')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'VN_DAG'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <Workflow className="w-3.5 h-3.5" />
          <span>Xưởng Luồng VN -&gt; DAG (GP-04)</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'OPENBOT_STUDIO'}
          onClick={() => setTab('OPENBOT_STUDIO')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'OPENBOT_STUDIO'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <GitBranch className="w-3.5 h-3.5" />
          <span>OpenBot 9-Node Studio (M22)</span>
        </button>
      </div>

      {tab === 'VN_DAG' ? (
        <S13VnWorkflowStudio />
      ) : (
        <Suspense
          fallback={
            <div className="p-8 text-center font-mono-tech text-[12px] text-[var(--text-muted)]">
              Đang nạp OpenBot Workflows Studio...
            </div>
          }
        >
          <LazyM22WorkflowsStudio />
        </Suspense>
      )}
    </div>
  );
};
