import React, { Suspense, lazy, useState } from 'react';
import { BookOpen, FileSpreadsheet, Workflow } from 'lucide-react';
import { S13VnWorkflowStudio } from '../components/gen3/S13VnWorkflowStudio';
import { S13MultiOutputExportPanel } from '../components/gen3/S13MultiOutputExportPanel';

const LazyM23LibraryStudio = lazy(() =>
  import('./M23LibraryStudio').then((m) => ({ default: m.M23LibraryStudio }))
);

type S13Tab = 'VN_DAG' | 'MULTI_EXPORT' | 'LIBRARY';

export const S13AutoFlowExportHost: React.FC = () => {
  const [tab, setTab] = useState<S13Tab>('VN_DAG');

  return (
    <div data-testid="module-s13-host" className="space-y-4">
      <div
        role="tablist"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 border-b border-[var(--border-hairline)]"
      >
        <button
          type="button"
          role="tab"
          data-testid="s13-tab-vn-dag"
          aria-selected={tab === 'VN_DAG'}
          onClick={() => setTab('VN_DAG')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'VN_DAG'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <Workflow className="w-3.5 h-3.5" />
          <span>Xưởng Luồng VN -&gt; DAG (2.1–2.3)</span>
        </button>
        <button
          type="button"
          role="tab"
          data-testid="s13-tab-multi-export"
          aria-selected={tab === 'MULTI_EXPORT'}
          onClick={() => setTab('MULTI_EXPORT')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'MULTI_EXPORT'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Xuất Đa Đầu ra CSV/HTML/WRK (1.6)</span>
        </button>
        <button
          type="button"
          role="tab"
          data-testid="s13-tab-library"
          aria-selected={tab === 'LIBRARY'}
          onClick={() => setTab('LIBRARY')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'LIBRARY'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Thư viện Tệp &amp; SOP</span>
        </button>
      </div>

      {tab === 'VN_DAG' ? (
        <S13VnWorkflowStudio />
      ) : tab === 'MULTI_EXPORT' ? (
        <S13MultiOutputExportPanel />
      ) : (
        <Suspense
          fallback={
            <div className="p-8 text-center font-mono-tech text-[12px] text-[var(--text-muted)]">
              Đang nạp Thư viện SOP...
            </div>
          }
        >
          <LazyM23LibraryStudio />
        </Suspense>
      )}
    </div>
  );
};
