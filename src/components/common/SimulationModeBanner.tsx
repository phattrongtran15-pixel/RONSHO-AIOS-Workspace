import React from 'react';
import { RSIcon } from '../icons/RSIcon';

interface SimulationModeBannerProps {
  scopeLabel?: string;
  description?: string;
  compact?: boolean;
}

/**
 * Transparent indicator displayed whenever a view falls back to realistic
 * Cloud Preview simulation fixtures because local backend services (:8001 / :8791)
 * are not connected. Never impersonates live production execution.
 */
export const SimulationModeBanner: React.FC<SimulationModeBannerProps> = ({
  scopeLabel,
  description,
  compact = false,
}) => (
  <div
    data-testid="simulation-mode-banner"
    role="status"
    className={`rounded-lg border border-amber-500/35 bg-amber-500/8 text-amber-700 dark:text-amber-300 flex flex-wrap items-center justify-between gap-2 ${
      compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-[11.5px]'
    }`}
  >
    <div className="flex items-center gap-2 min-w-0">
      <RSIcon name="orchestration/smart-route" size={14} state="idle" tone="warning" />
      <span className="font-medium">
        <strong className="font-semibold">Dữ liệu mô phỏng (Cloud Preview)</strong>
        {scopeLabel ? ` · ${scopeLabel}` : ''} — {description || 'Hiển thị kịch bản mẫu để minh họa luồng vận hành khi chưa kết nối máy chủ cục bộ.'}
      </span>
    </div>
    <span className="font-mono-tech text-[10px] uppercase tracking-[0.06em] px-1.5 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 shrink-0">
      SANDBOX SIMULATED
    </span>
  </div>
);
