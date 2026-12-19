import React, { useEffect, useRef, useState } from 'react';
import { Cloud, Radio, RefreshCw } from 'lucide-react';
import { probeRuntimeMode, useRuntimeMode } from '../../lib/runtimeAdapter';

interface RuntimeModeBadgeProps {
  inline?: boolean;
}

export const RuntimeModeBadge: React.FC<RuntimeModeBadgeProps> = ({ inline = false }) => {
  const runtime = useRuntimeMode();
  const [open, setOpen] = useState(false);
  const [probing, setProbing] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const isLive = runtime.mode === 'LOCAL_LIVE';

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleReprobe = async () => {
    setProbing(true);
    try {
      await probeRuntimeMode(true);
    } finally {
      setProbing(false);
    }
  };

  return (
    <div
      ref={rootRef}
      data-testid="runtime-mode-badge"
      className={inline ? 'relative no-print' : 'fixed bottom-3 right-3 z-50 no-print'}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={isLive ? 'Chế độ Local Live (:8791)' : 'Chế độ Cloud Preview Snapshot'}
        className={`h-7 px-2.5 rounded-md border font-mono-tech text-[10.5px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
          isLive
            ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : 'border-amber-500/45 bg-amber-500/10 text-amber-600 dark:text-amber-400'
        }`}
      >
        {isLive ? <Radio className="w-3 h-3 shrink-0" /> : <Cloud className="w-3 h-3 shrink-0" />}
        <span>{isLive ? 'Local Live' : 'Cloud Preview'}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Thông tin Dual-Mode Runtime Adapter"
          className={`w-72 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5 text-[11.5px] shadow-2xl z-50 ${
            inline ? 'absolute right-0 top-full mt-2' : 'absolute right-0 bottom-full mb-2'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="font-semibold text-[var(--text-primary)]">
              {isLive ? 'Local Live (:8791)' : 'Cloud Preview Snapshot'}
            </span>
            <span
              className={`font-mono-tech text-[10px] font-semibold ${
                isLive ? 'text-emerald-500' : 'text-amber-500'
              }`}
            >
              {isLive ? 'LIVE' : 'SNAPSHOT'}
            </span>
          </div>
          <p className="text-[var(--text-secondary)] leading-relaxed mb-3">
            {runtime.reason}
          </p>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <span className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
              {runtime.endpoint}
            </span>
            <button
              type="button"
              onClick={() => void handleReprobe()}
              disabled={probing}
              className="h-7 px-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)] text-[10.5px] font-mono-tech font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-3 h-3 ${probing ? 'animate-spin' : ''}`} />
              <span>Thử kết nối :8791</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
