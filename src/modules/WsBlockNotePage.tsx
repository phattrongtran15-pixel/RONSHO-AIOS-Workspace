import React, { Suspense, lazy, useState } from 'react';
import { Columns2, FileText, Users } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useControlCenter } from '../state/ControlCenterContext';
import { useUnifiedSplit } from '../state/UnifiedSplitContext';
import { S12MultiAgentRoomPanel } from '../components/gen3/S12MultiAgentRoomPanel';

const LazyNotionSandbox = lazy(() =>
  import('./workspace/components/NotionSandboxStudio').then((m) => ({
    default: m.NotionSandboxStudio,
  }))
);

type S12Tab = 'MULTI_AGENT_ROOM' | 'BLOCKNOTE';

export const WsBlockNotePage: React.FC = () => {
  const { bi } = useI18n();
  const { navigate } = useControlCenter();
  const { openWithContext } = useUnifiedSplit();
  const [tab, setTab] = useState<S12Tab>('MULTI_AGENT_ROOM');

  return (
    <div data-testid="module-ws-blocknote" className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 py-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-2.5">
        <h1 className="text-[19px] font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
          <Users className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>{bi('Phòng họp Đa AI & Tài liệu', 'Multi-AI Room & Docs')}</span>
        </h1>
        <button
          type="button"
          onClick={() =>
            openWithContext({
              tab: 'chat',
              title: bi('Trợ lý S1.2', 'S1.2 Assistant'),
              prompt: bi('Tóm tắt phiên họp #0 Anh Ron và tài liệu BlockNote.', 'Summarize #0 Ron room turns and BlockNote draft.'),
            })
          }
          className="h-8 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Columns2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>{bi('Mở AI Chat song song', 'Open Split AI Chat')}</span>
        </button>
      </div>

      <div role="tablist" className="flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-0.5">
        <button
          type="button"
          role="tab"
          data-testid="s12-tab-room"
          aria-selected={tab === 'MULTI_AGENT_ROOM'}
          onClick={() => setTab('MULTI_AGENT_ROOM')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'MULTI_AGENT_ROOM'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>{bi('Phòng họp Đa AI', 'Multi-AI Room')}</span>
        </button>
        <button
          type="button"
          role="tab"
          data-testid="s12-tab-blocknote"
          aria-selected={tab === 'BLOCKNOTE'}
          onClick={() => setTab('BLOCKNOTE')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'BLOCKNOTE'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{bi('Soạn thảo BlockNote', 'BlockNote Editor')}</span>
        </button>
      </div>

      {tab === 'MULTI_AGENT_ROOM' ? (
        <S12MultiAgentRoomPanel />
      ) : (
        <div className="rounded-xl border border-[var(--border-strong)] overflow-hidden h-[calc(100vh-13rem)] min-h-[500px] bg-[var(--viz-canvas)]">
          <Suspense
            fallback={
              <div className="h-full flex items-center justify-center text-[13px] text-[var(--text-muted)]">
                {bi('Đang nạp trình soạn thảo BlockNote...', 'Loading BlockNote editor...')}
              </div>
            }
          >
            <LazyNotionSandbox embedded onClose={() => navigate('M01_EXECUTIVE')} />
          </Suspense>
        </div>
      )}
    </div>
  );
};
