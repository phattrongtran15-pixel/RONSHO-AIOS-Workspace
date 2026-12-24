import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Server, ShieldCheck } from 'lucide-react';
import { useI18n } from '../../../i18n/I18nContext';
import { fetchBridge8001 } from '../../../services/bridge8001Client';
import { useControlCenter } from '../../../state/ControlCenterContext';
import { useSettings } from '../../../state/SettingsContext';
import { TailscaleRemotePanel } from './TailscaleRemotePanel';

interface PingState {
  status: 'idle' | 'pinging' | 'ok' | 'fail';
  detail?: string;
}

export const SettingsConnectionsTab: React.FC<{ onFlash: (msg: string) => void }> = ({ onFlash }) => {
  const { bi } = useI18n();
  const { settings, updateEndpointUrl } = useSettings();
  const { refreshSnapshot, isRefreshing } = useControlCenter();

  const [pingMap, setPingMap] = useState<Record<string, PingState>>({});
  const [bridgeMeta, setBridgeMeta] = useState<{ version?: string; sha16?: string; blocks?: number; killSwitch?: boolean } | null>(null);

  const loadBridgeTelemetry = useCallback(async () => {
    const [hRes, kRes] = await Promise.all([
      fetchBridge8001<{ runtime_version?: string; bridge_file_sha256_16?: string; core_blocks_wired?: string[] }>('/health'),
      fetchBridge8001<{ enabled?: boolean }>('/health/kill-switch'),
    ]);
    if (hRes.ok && hRes.data) {
      setBridgeMeta({
        version: hRes.data.runtime_version,
        sha16: hRes.data.bridge_file_sha256_16,
        blocks: Array.isArray(hRes.data.core_blocks_wired) ? hRes.data.core_blocks_wired.length : 10,
        killSwitch: Boolean(kRes.data?.enabled),
      });
    } else {
      setBridgeMeta(null);
    }
  }, []);

  useEffect(() => {
    void loadBridgeTelemetry();
  }, [loadBridgeTelemetry]);

  const pingEndpoint = async (id: string, baseUrl: string, healthPath: string) => {
    const clean = baseUrl.trim().replace(/\/+$/, '');
    setPingMap((prev) => ({ ...prev, [id]: { status: 'pinging' } }));
    const started = performance.now();
    try {
      if (clean.includes('127.0.0.1:8001') || clean.includes('localhost:8001')) {
        const res = await fetchBridge8001(healthPath, { method: 'GET', timeoutMs: 4000 });
        const ms = Math.round(performance.now() - started);
        setPingMap((prev) => ({
          ...prev,
          [id]: { status: res.ok ? 'ok' : 'fail', detail: `HTTP ${res.status || 503} · ${ms}ms` },
        }));
        return;
      }
      if (clean.includes('127.0.0.1:3001') || clean.includes('localhost:3001')) {
        const res = await fetch(healthPath, { method: 'GET' });
        const ms = Math.round(performance.now() - started);
        setPingMap((prev) => ({
          ...prev,
          [id]: { status: res.ok ? 'ok' : 'fail', detail: `HTTP ${res.status} · ${ms}ms` },
        }));
        return;
      }
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch(`${clean}${healthPath}`, { method: 'GET', signal: ctrl.signal });
      window.clearTimeout(timer);
      const ms = Math.round(performance.now() - started);
      setPingMap((prev) => ({
        ...prev,
        [id]: { status: res.ok ? 'ok' : 'fail', detail: `HTTP ${res.status} · ${ms}ms` },
      }));
    } catch {
      setPingMap((prev) => ({
        ...prev,
        [id]: { status: 'fail', detail: 'UNREACHABLE' },
      }));
    }
  };

  const pingAll = () => {
    settings.endpoints.forEach((ep) => {
      void pingEndpoint(ep.id, ep.url, ep.healthPath);
    });
    void loadBridgeTelemetry();
  };

  return (
    <div data-testid="settings-tab-connections" className="space-y-4">
      {/* Live Bridge Telemetry */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)]">
            <ShieldCheck className="w-4 h-4 text-[var(--status-ok)]" />
            <span>{bi('Trạng thái Bridge :8001 & Kill-Switch', 'Bridge :8001 & Kill-Switch')}</span>
          </div>
          <div className="font-mono-tech text-[11px] text-[var(--text-muted)]">
            {bridgeMeta
              ? `ONLINE · ${bridgeMeta.version || 'v2.1'} · SHA16=${bridgeMeta.sha16 || 'ok'} · ${bridgeMeta.blocks}/10 Blocks · KillSwitch=${bridgeMeta.killSwitch ? 'LOCKED' : 'UNLOCKED'}`
              : bi('Đang chờ tín hiệu :8001...', 'Waiting for :8001 telemetry...')}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              void refreshSnapshot();
              onFlash(bi('Đã làm mới Snapshot', 'Snapshot refreshed'));
            }}
            disabled={isRefreshing}
            className="h-8 px-2.5 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{bi('Đồng bộ DB', 'Sync DB')}</span>
          </button>
          <button
            type="button"
            data-testid="settings-ping-all-btn"
            onClick={pingAll}
            className="h-8 px-3 bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-mono-tech text-[11px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Server className="w-3 h-3" />
            <span>{bi('Ping tất cả', 'Ping All')}</span>
          </button>
        </div>
      </div>

      {/* Endpoint Cards */}
      <div className="space-y-2.5">
        {settings.endpoints.map((ep) => {
          const p = pingMap[ep.id] ?? { status: 'idle' };
          return (
            <div key={ep.id} data-testid={`settings-endpoint-${ep.id}`} className="p-3 bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      p.status === 'ok' ? 'status-dot-live' : p.status === 'fail' ? 'status-dot-alert' : p.status === 'pinging' ? 'status-dot-warn' : 'status-dot-unknown'
                    }`}
                  />
                  <span className="text-[13px] font-bold text-[var(--text-primary)]">{ep.name}</span>
                  <span className="font-mono-tech text-[11px] text-[var(--accent-kicker)]">{ep.portLabel}</span>
                </div>
                <span data-testid={`settings-ping-status-${ep.id}`} className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                  {p.status === 'idle' ? `GET ${ep.healthPath}` : p.status === 'pinging' ? 'PINGING...' : p.detail}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={ep.url}
                  onChange={(e) => updateEndpointUrl(ep.id, e.target.value)}
                  aria-label={`${ep.name} URL`}
                  className="flex-1 h-8 px-2.5 font-mono-tech text-[12px] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => void pingEndpoint(ep.id, ep.url, ep.healthPath)}
                  className="h-8 px-3 font-mono-tech text-[11px] font-semibold uppercase border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] cursor-pointer shrink-0"
                >
                  Ping
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <TailscaleRemotePanel />
    </div>
  );
};
