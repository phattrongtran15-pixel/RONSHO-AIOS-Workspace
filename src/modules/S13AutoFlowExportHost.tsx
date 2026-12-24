import React, { Suspense, lazy, useState } from 'react';
import { BookOpen, FileSpreadsheet, Workflow } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { S13VnWorkflowStudio } from '../components/gen3/S13VnWorkflowStudio';
import { S13MultiOutputExportPanel } from '../components/gen3/S13MultiOutputExportPanel';

const LazyM23LibraryStudio = lazy(() =>
  import('./M23LibraryStudio').then((m) => ({ default: m.M23LibraryStudio }))
);

type S13Tab = 'VN_DAG' | 'MULTI_EXPORT' | 'LIBRARY';

export const S13AutoFlowExportHost: React.FC = () => {
  const { bi } = useI18n();
  const [tab, setTab] = useState<S13Tab>('VN_DAG');

  return (
    <div data-testid="module-s13-host" className="space-y-4">
      <div role="tablist" className="flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 border-b border-[var(--border-hairline)]">
        <button
          type="button"
          role="tab"
          data-testid="s13-tab-vn-dag"
          aria-selected={tab === 'VN_DAG'}
          onClick={() => setTab('VN_DAG')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'VN_DAG' ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <Workflow className="w-3.5 h-3.5" />
          <span>{bi('Xưởng Luồng -> DAG', 'Workflow -> DAG')}</span>
        </button>
        <button
          type="button"
          role="tab"
          data-testid="s13-tab-multi-export"
          aria-selected={tab === 'MULTI_EXPORT'}
          onClick={() => setTab('MULTI_EXPORT')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'MULTI_EXPORT' ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>{bi('Xuất CSV / HTML / WRK', 'Export CSV / HTML / WRK')}</span>
        </button>
        <button
          type="button"
          role="tab"
          data-testid="s13-tab-library"
          aria-selected={tab === 'LIBRARY'}
          onClick={() => setTab('LIBRARY')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'LIBRARY' ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>{bi('Thư viện Tệp & SOP', 'Files & SOP Library')}</span>
        </button>
      </div>

      {tab === 'VN_DAG' ? (
        <S13VnWorkflowStudio />
      ) : tab === 'MULTI_EXPORT' ? (
        <S13MultiOutputExportPanel />
      ) : (
        <Suspense fallback={<div className="p-8 text-center font-mono-tech text-[12px] text-[var(--text-muted)]">{bi('Đang nạp Thư viện...', 'Loading Library...')}</div>}>
          <LazyM23LibraryStudio />
        </Suspense>
      )}
    </div>
  );
};
