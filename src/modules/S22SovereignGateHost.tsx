import React, { Suspense, lazy, useState } from 'react';
import { ListChecks, ShieldCheck } from 'lucide-react';
import { S22SovereignGatePanel } from '../components/gen3/S22SovereignGatePanel';

const LazyM03WorkControl = lazy(() =>
  import('./M03WorkControl').then((m) => ({ default: m.M03WorkControl }))
);

type S22Tab = 'SOVEREIGN_GATE' | 'WORK_BOARD';

export const S22SovereignGateHost: React.FC = () => {
  const [tab, setTab] = useState<S22Tab>('SOVEREIGN_GATE');

  return (
    <div data-testid="module-s22-host" className="space-y-4">
      <div
        role="tablist"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 border-b border-[var(--border-hairline)]"
      >
        <button
          type="button"
          role="tab"
          data-testid="s22-tab-gate"
          aria-selected={tab === 'SOVEREIGN_GATE'}
          onClick={() => setTab('SOVEREIGN_GATE')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'SOVEREIGN_GATE'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Bàn Duyệt Chủ Quyền 2 Cửa (4.4)</span>
        </button>
        <button
          type="button"
          role="tab"
          data-testid="s22-tab-workboard"
          aria-selected={tab === 'WORK_BOARD'}
          onClick={() => setTab('WORK_BOARD')}
          className={`shrink-0 h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'WORK_BOARD'
              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5" />
          <span>Bảng WRK-* Chi tiết (M03)</span>
        </button>
      </div>

      {tab === 'SOVEREIGN_GATE' ? (
        <S22SovereignGatePanel />
      ) : (
        <Suspense
          fallback={
            <div className="p-8 text-center font-mono-tech text-[12px] text-[var(--text-muted)]">
              Đang nạp Bảng WRK-*...
            </div>
          }
        >
          <LazyM03WorkControl />
        </Suspense>
      )}
    </div>
  );
};
