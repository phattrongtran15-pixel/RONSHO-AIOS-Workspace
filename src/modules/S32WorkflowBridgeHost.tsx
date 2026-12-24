import React, { Suspense, lazy, useState } from 'react';
import { GitBranch, Webhook } from 'lucide-react';
import { SpaceWebhookManager } from '../components/ai-workspace/SpaceWebhookManager';
import { useI18n } from '../i18n/I18nContext';
import { RSIcon } from '../components/icons/RSIcon';
import { AutomationWizardPanel } from '../components/automation/AutomationWizardPanel';
import { S13VnWorkflowStudio } from '../components/gen3/S13VnWorkflowStudio';

const LazyM22WorkflowsStudio = lazy(() =>
  import('./M22WorkflowsStudio').then((m) => ({ default: m.M22WorkflowsStudio }))
);

type S32Tab = 'AUTOMATION_WIZARD' | 'VN_DAG' | 'OPENBOT_STUDIO' | 'WEBHOOKS';

export const S32WorkflowBridgeHost: React.FC = () => {
  const { bi } = useI18n();
  const [tab, setTab] = useState<S32Tab>('AUTOMATION_WIZARD');

  return (
    <div data-testid="module-s32-host" className="space-y-4">
      <div
        role="tablist"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 border-b border-[var(--border-hairline)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'AUTOMATION_WIZARD'}
          onClick={() => setTab('AUTOMATION_WIZARD')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'AUTOMATION_WIZARD'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <RSIcon name="orchestration/rolling-wave" size={14} state={tab === 'AUTOMATION_WIZARD' ? 'active' : 'idle'} />
          <span>{bi('Tạo Tự Động Hóa (4 Bước)', 'Automation Builder (4-Step)')}</span>
        </button>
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
          <RSIcon name="orchestration/pipeline" size={14} state={tab === 'VN_DAG' ? 'active' : 'idle'} />
          <span>{bi('Biên dịch DAG 3 Trạm', 'Quick 3-Step DAG')}</span>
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
          <span>{bi('Canvas 9-Node Nâng cao', 'Advanced 9-Node Canvas')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'WEBHOOKS'}
          data-testid="s32-tab-webhooks"
          onClick={() => setTab('WEBHOOKS')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'WEBHOOKS'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <Webhook className="w-3.5 h-3.5" />
          <span>{bi('Webhooks AIOSpace', 'AIOSpace Webhooks')}</span>
        </button>
      </div>

      {tab === 'AUTOMATION_WIZARD' ? (
        <AutomationWizardPanel />
      ) : tab === 'VN_DAG' ? (
        <S13VnWorkflowStudio />
      ) : tab === 'WEBHOOKS' ? (
        <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <SpaceWebhookManager spaceId="default" />
        </div>
      ) : (
        <Suspense
          fallback={
            <div className="p-8 text-center font-mono-tech text-[12px] text-[var(--text-muted)]">
              {bi('Đang tải Workflows Studio...', 'Loading Workflows Studio...')}
            </div>
          }
        >
          <LazyM22WorkflowsStudio />
        </Suspense>
      )}
    </div>
  );
};
