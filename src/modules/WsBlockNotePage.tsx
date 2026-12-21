import React, { Suspense, lazy } from 'react';
import { Columns2, FileText } from 'lucide-react';
import { useControlCenter } from '../state/ControlCenterContext';
import { useUnifiedSplit } from '../state/UnifiedSplitContext';

const LazyNotionSandbox = lazy(() =>
  import('./workspace/components/NotionSandboxStudio').then((m) => ({
    default: m.NotionSandboxStudio,
  }))
);

export const WsBlockNotePage: React.FC = () => {
  const { navigate } = useControlCenter();
  const { openWithContext } = useUnifiedSplit();

  return (
    <div
      data-testid="module-ws-blocknote"
      className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 py-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div>
          <div className="text-[11px] font-mono-tech text-[var(--text-muted)]">
            Workspace AI · AI-03 · BlockNote (Mantine 9 + Tailwind 4 Layer Isolation)
          </div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)] mt-0.5 flex items-center gap-2">
            <FileText className="w-5 h-5 text-[var(--accent-primary)]" />
            <span>BlockNote Studio · Soạn thảo Tài liệu Khối</span>
          </h1>
        </div>
        <button
          type="button"
          onClick={() =>
            openWithContext({
              tab: 'chat',
              title: 'Trợ lý viết BlockNote Studio',
              prompt: 'Giúp tôi tóm tắt tài liệu BlockNote và đề xuất checklist triển khai Wave 5.',
            })
          }
          className="h-8 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Columns2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>Mở AI Chat song song</span>
        </button>
      </div>

      <div className="rounded-xl border border-[var(--border-strong)] overflow-hidden h-[calc(100vh-11rem)] min-h-[540px] bg-[var(--viz-canvas)]">
        <Suspense
          fallback={
            <div className="h-full flex items-center justify-center text-[13px] text-[var(--text-muted)]">
              Đang nạp trình soạn thảo BlockNote (lazy-load)...
            </div>
          }
        >
          <LazyNotionSandbox
            embedded
            onClose={() => navigate('M01_EXECUTIVE')}
          />
        </Suspense>
      </div>
    </div>
  );
};
