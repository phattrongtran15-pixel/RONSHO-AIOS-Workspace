import React, { useState } from 'react';
import { ArrowLeft, FileText, Grid, MessageSquare } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { AiCommTab } from '../components/ai-workspace/AiCommTab';
import { AiMoreToolsTab } from '../components/ai-workspace/AiMoreToolsTab';
import { AiNoteSoulTab } from '../components/ai-workspace/AiNoteSoulTab';
import { useAiWorkspaceNavigation } from '../components/ai-workspace/aiWorkspaceStore';
import { S11ChatCommandPanel } from '../components/gen3/S11ChatCommandPanel';

type S11ViewMode = 'GEN3_LIVE' | 'WORKSPACE_CLASSIC';

export const M17AiSteward: React.FC = () => {
  const { bi } = useI18n();
  const { pinnedIds, navState, togglePin, navigateTab, updateAiNavState } =
    useAiWorkspaceNavigation();
  const [chatView, setChatView] = useState<S11ViewMode>('GEN3_LIVE');

  if (navState.tab === 'comm') {
    return (
      <div
        data-testid="ai-workspace-root"
        className="h-[calc(100dvh-108px-env(safe-area-inset-bottom))] md:h-[calc(100dvh-3rem)] w-full flex flex-col overflow-hidden"
      >
        <div
          role="tablist"
          className="shrink-0 h-11 sm:h-10 px-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap max-w-full"
        >
          <button
            type="button"
            role="tab"
            data-testid="s11-tab-live-chat"
            aria-selected={chatView === 'GEN3_LIVE'}
            onClick={() => setChatView('GEN3_LIVE')}
            className={`shrink-0 h-9 sm:h-7 px-2.5 rounded-[var(--radius-sm)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              chatView === 'GEN3_LIVE'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{bi('Chat 1-1 (:8001)', '1-1 Chat (:8001)')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={chatView === 'WORKSPACE_CLASSIC'}
            onClick={() => setChatView('WORKSPACE_CLASSIC')}
            className={`shrink-0 h-9 sm:h-7 px-2.5 rounded-[var(--radius-sm)] text-[11.5px] cursor-pointer ${
              chatView === 'WORKSPACE_CLASSIC'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
            }`}
          >
            {bi('Chat Cổ điển', 'Classic Chat')}
          </button>
          <button
            type="button"
            onClick={() => navigateTab('note', null)}
            className="shrink-0 h-9 sm:h-7 px-2.5 rounded-[var(--radius-sm)] text-[11.5px] text-[var(--text-secondary)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] cursor-pointer"
          >
            {bi('Sổ & Nhân cách', 'Note & Soul')}
          </button>
          <button
            type="button"
            onClick={() => navigateTab('more', navState.activeTool)}
            className="shrink-0 h-9 sm:h-7 px-2.5 rounded-[var(--radius-sm)] text-[11.5px] text-[var(--text-secondary)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] cursor-pointer"
          >
            {bi('Công cụ', 'More Tools')}
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          <ErrorBoundary
            key={`ai-workspace:comm:${chatView}`}
            scope="ai-workspace:comm"
            onGoHome={() => navigateTab('comm', null)}
          >
            {chatView === 'GEN3_LIVE' ? (
              <S11ChatCommandPanel />
            ) : (
              <AiCommTab
                navState={navState}
                onUpdateNav={updateAiNavState}
                onOpenNoteSoul={() => navigateTab('note', null)}
                onOpenMoreTools={() => navigateTab('more', navState.activeTool)}
              />
            )}
          </ErrorBoundary>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="ai-workspace-root"
      className="h-[calc(100dvh-108px-env(safe-area-inset-bottom))] md:h-[calc(100dvh-3rem)] w-full flex flex-col bg-[var(--bg-canvas)] overflow-hidden"
    >
      <header className="h-11 shrink-0 px-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigateTab('comm', null)}
            className="h-7 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-[12px] text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{bi('Quay lại Chat', 'Back to Chat')}</span>
          </button>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)] truncate">
            {navState.tab === 'note' ? (
              <>
                <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>{bi('Sổ & Nhân cách 5 tầng', '5-Layer Note & Soul')}</span>
              </>
            ) : (
              <>
                <Grid className="w-3.5 h-3.5 text-[var(--status-info)]" />
                <span>{bi('Kho công cụ mở rộng', 'Extended AI Tools')}</span>
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigateTab('note', null)}
            className={`h-7 px-2.5 rounded-[var(--radius-sm)] text-[12px] cursor-pointer ${
              navState.tab === 'note'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {bi('Sổ & Nhân cách', 'Note & Soul')}
          </button>
          <button
            type="button"
            onClick={() => navigateTab('more', navState.activeTool)}
            className={`h-7 px-2.5 rounded-[var(--radius-sm)] text-[12px] cursor-pointer ${
              navState.tab === 'more'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {bi('Công cụ', 'More Tools')}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <ErrorBoundary
          key={`${navState.tab}:${navState.activeTool ?? 'root'}`}
          scope={`ai-workspace:${navState.tab}`}
          onGoHome={() => navigateTab('comm', null)}
        >
          {navState.tab === 'note' ? (
            <AiNoteSoulTab />
          ) : (
            <AiMoreToolsTab
              pinnedIds={pinnedIds}
              activeTool={navState.activeTool}
              onTogglePin={togglePin}
              onOpenTool={(toolId) => navigateTab('more', toolId)}
            />
          )}
        </ErrorBoundary>
      </div>
    </div>
  );
};
