import React, { Suspense, lazy } from 'react';
import { Box, Columns2 } from 'lucide-react';
import { useUnifiedSplit } from '../state/UnifiedSplitContext';

const LazyThreeTopology = lazy(() =>
  import('../components/studio/ThreeTopologyCanvas').then((m) => ({
    default: m.ThreeTopologyCanvas,
  }))
);

export const WsTopology3DPage: React.FC = () => {
  const { openWithContext } = useUnifiedSplit();

  return (
    <div
      data-testid="module-ws-topology-3d"
      className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 py-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div>
          <div className="text-[11px] font-mono-tech text-[var(--text-muted)]">
            Workspace AI · AI-04 · Three.js Lazy-Loaded Spatial View
          </div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)] mt-0.5 flex items-center gap-2">
            <Box className="w-5 h-5 text-[var(--accent-primary)]" />
            <span>Đồ họa 3D Topology · Cấu trúc 3 Miền Hợp nhất</span>
          </h1>
        </div>
        <button
          type="button"
          onClick={() =>
            openWithContext({
              tab: 'routing',
              title: 'Đối chiếu 43 Models trên Topology 3D',
            })
          }
          className="h-8 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[12px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Columns2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>Mở Routing 43 song song</span>
        </button>
      </div>

      <Suspense
        fallback={
          <div className="h-96 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-center text-[13px] text-[var(--text-muted)]">
            Đang khởi tạo đồ họa Three.js 3D Topology...
          </div>
        }
      >
        <LazyThreeTopology heightClass="h-[420px]" />
      </Suspense>
    </div>
  );
};
