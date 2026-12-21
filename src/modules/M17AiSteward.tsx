import React from 'react';
import { ArrowLeft, FileText, Grid } from 'lucide-react';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { AiCommTab } from '../components/ai-workspace/AiCommTab';
import { AiMoreToolsTab } from '../components/ai-workspace/AiMoreToolsTab';
import { AiNoteSoulTab } from '../components/ai-workspace/AiNoteSoulTab';
import { useAiWorkspaceNavigation } from '../components/ai-workspace/aiWorkspaceStore';

export const M17AiSteward: React.FC = () => {
  const { pinnedIds, navState, togglePin, navigateTab, updateAiNavState } =
    useAiWorkspaceNavigation();

  if (navState.tab === 'comm') {
    return (
      <div
        data-testid="ai-workspace-root"
        className="h-[calc(100dvh-108px-env(safe-area-inset-bottom))] md:h-[calc(100dvh-3rem)] w-full overflow-hidden"
      >
        <ErrorBoundary
          key="ai-workspace:comm"
          scope="ai-workspace:comm"
          onGoHome={() => navigateTab('comm', null)}
        >
          <AiCommTab
            navState={navState}
            onUpdateNav={updateAiNavState}
            onOpenNoteSoul={() => navigateTab('note', null)}
            onOpenMoreTools={() => navigateTab('more', navState.activeTool)}
          />
        </ErrorBoundary>
      </div>
    );
  }

  return (
    <div
      data-testid="ai-workspace-root"
      className="h-[calc(100dvh-108px-env(safe-area-inset-bottom))] md:h-[calc(100dvh-3rem)] w-full flex flex-col bg-[var(--bg-canvas)] overflow-hidden"
    >
      {/* Single 44px TopBar when viewing Note & Soul or More Tools */}
      <header className="h-11 shrink-0 px-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigateTab('comm', null)}
            className="h-7 px-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-[12px] text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Chat</span>
          </button>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)] truncate">
            {navState.tab === 'note' ? (
              <>
                <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Note &amp; Soul 5-Tầng</span>
              </>
            ) : (
              <>
                <Grid className="w-3.5 h-3.5 text-[var(--status-info)]" />
                <span>Kho công cụ mở rộng (More)</span>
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
            Note &amp; Soul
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
            More Tools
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
