import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { useI18n } from '../../i18n/I18nContext';
import { VisualRoutingStudio43 } from './VisualRoutingStudio43';

interface BrainOverview {
  ok: boolean;
  catalog_breakdown?: {
    total: number;
    active_ab: number;
    reserve_filtered: number;
  };
  tier_breakdown?: Record<string, number>;
  key_pool?: {
    providers_ready?: Record<string, boolean>;
    ready_keys?: number;
    total_keys?: number;
  };
}

export const LiveAutoRoutingStudio: React.FC = () => {
  const { bi } = useI18n();
  const [overview, setOverview] = useState<BrainOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [probing, setProbing] = useState<boolean>(false);
  const [probeNote, setProbeNote] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const loadOverview = useCallback(async (outerSignal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 20000);
    const onOuterAbort = () => ctrl.abort();
    outerSignal?.addEventListener('abort', onOuterAbort, { once: true });
    try {
      const res = await fetch('/api/v1/workspace/brain/overview', { signal: ctrl.signal, cache: 'no-store' });
      const data = (await res.json()) as BrainOverview;
      if (!res.ok || !data?.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      if (mountedRef.current && !outerSignal?.aborted) setOverview(data);
    } catch (e) {
      if (mountedRef.current && !outerSignal?.aborted) {
        setError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      window.clearTimeout(timer);
      outerSignal?.removeEventListener('abort', onOuterAbort);
      if (mountedRef.current && !outerSignal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const ctrl = new AbortController();
    void loadOverview(ctrl.signal);
    return () => {
      mountedRef.current = false;
      ctrl.abort();
    };
  }, [loadOverview]);

  const runModeQueueProbe = useCallback(async () => {
    setProbing(true);
    setProbeNote(null);
    try {
      const res = await fetch('/api/v1/workspace/brain/mode-queues');
      const data = await res.json();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const queueKeys = Object.keys(data?.queues || data || {}).length;
      setProbeNote(
        bi(
          `Đồng bộ mode-queues OK (${queueKeys} nhóm tuyến sống từ :8001).`,
          `mode-queues probe OK (${queueKeys} live routing groups from :8001).`
        )
      );
    } catch (e) {
      setProbeNote(
        bi(
          `Lỗi kiểm tra mode-queues: ${e instanceof Error ? e.message : String(e)}`,
          `mode-queues probe error: ${e instanceof Error ? e.message : String(e)}`
        )
      );
    } finally {
      setProbing(false);
    }
  }, [bi]);

  const totalModels = overview?.catalog_breakdown?.total ?? 0;
  const activeAb = overview?.catalog_breakdown?.active_ab ?? 0;
  const providersMap = overview?.key_pool?.providers_ready || {};
  const providerEntries = Object.entries(providersMap);
  const readyProviders = providerEntries.filter(([, ok]) => ok).length;
  const readyKeys = overview?.key_pool?.ready_keys ?? 0;
  const totalKeys = overview?.key_pool?.total_keys ?? 0;
  const tierMap = overview?.tier_breakdown || {};

  return (
    <div className="flex flex-col gap-3" data-testid="live-auto-routing-studio">
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2 min-w-0">
            <RSIcon name="orchestration/smart-route" size={16} state="active" />
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                {bi(
                  'Định tuyến Tự động Sống · 4+ Hãng & 43+ Models Miễn phí (:8001)',
                  'Live Multi-Vendor Auto-Routing · 4+ Vendors & 43+ Free Models (:8001)'
                )}
              </div>
              <div className="text-[10.5px] font-mono-tech text-[var(--text-muted)]">
                GET /api/v1/workspace/brain/overview · GET /api/v1/workspace/brain/mode-queues
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void runModeQueueProbe()}
              disabled={probing}
              data-testid="routing-probe-mode-queues"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" />
              {probing ? bi('Đang kiểm tra...', 'Probing...') : bi('Test mode-queues', 'Test mode-queues')}
            </button>
            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loading}
              data-testid="routing-refresh-live"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 px-2.5 py-1.5 text-[11px] font-medium text-[var(--accent-kicker)] hover:bg-[var(--accent-primary)]/20 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              {bi('Tải lại', 'Refresh')}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-2.5 rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 px-3 py-2 text-[11px] text-[var(--status-danger)]">
            {bi('Không đọc được brain/overview: ', 'Failed to read brain/overview: ')}
            {error}
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
            <div className="text-[10px] font-mono-tech text-[var(--text-muted)] uppercase">
              {bi('Tổng Model Catalog', 'Total Models')}
            </div>
            <div className="text-[18px] font-semibold font-mono-tech text-[var(--text-primary)]" data-testid="routing-total-models">
              {loading ? '...' : totalModels}
            </div>
            <div className="text-[10.5px] text-[var(--text-muted)]">
              {bi(`Hoạt động A/B: ${activeAb}`, `Active A/B: ${activeAb}`)}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
            <div className="text-[10px] font-mono-tech text-[var(--text-muted)] uppercase">
              {bi('Hãng Sẵn Sàng', 'Vendors Ready')}
            </div>
            <div className="text-[18px] font-semibold font-mono-tech text-[var(--status-ok)]" data-testid="routing-ready-providers">
              {loading ? '...' : `${readyProviders}/${providerEntries.length || 4}`}
            </div>
            <div className="text-[10.5px] text-[var(--text-muted)]">
              {bi(`Khóa API: ${readyKeys}/${totalKeys}`, `API Keys: ${readyKeys}/${totalKeys}`)}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
            <div className="text-[10px] font-mono-tech text-[var(--text-muted)] uppercase">
              {bi('Phân Tầng S / A / B / C', 'Tier Split S / A / B / C')}
            </div>
            <div className="text-[13px] font-semibold font-mono-tech text-[var(--text-primary)] mt-1">
              {loading
                ? '...'
                : `S:${tierMap.S ?? 0} · A:${tierMap.A ?? 0} · B:${tierMap.B ?? 0} · C:${tierMap.C ?? 0}`}
            </div>
            <div className="text-[10.5px] text-[var(--text-muted)]">
              {bi('Cân bằng tải tốc độ & miễn phí', 'Speed & free-tier failover')}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
            <div className="text-[10px] font-mono-tech text-[var(--text-muted)] uppercase">
              {bi('Trạng Thái Pool', 'Pool Health')}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {providerEntries.map(([name, ok]) => (
                <span
                  key={name}
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-mono-tech border ${
                    ok
                      ? 'border-[var(--status-ok)]/40 text-[var(--status-ok)] bg-[var(--status-ok)]/10'
                      : 'border-[var(--border-hairline)] text-[var(--text-muted)] bg-[var(--bg-surface)]'
                  }`}
                >
                  {ok ? '●' : '○'} {name.replace(' Pool', '').replace(' Offline', '')}
                </span>
              ))}
            </div>
          </div>
        </div>

        {probeNote && (
          <div className="mt-2.5 rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-3 py-1.5 text-[11px] font-mono-tech text-[var(--text-primary)]">
            {probeNote}
          </div>
        )}
      </section>

      <VisualRoutingStudio43 />
    </div>
  );
};
