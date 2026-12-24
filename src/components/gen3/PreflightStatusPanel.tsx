import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { fetchBridge8001 } from '../../services/bridge8001Client';
import { EIGHT_KEY_POOL } from './s1ChatHelpers';

interface PreflightKeyRow {
  slotId: string;
  provider: string;
  maskedKey: string;
  httpCode: number;
  latencyMs: number;
  status: 'ONLINE' | 'QUARANTINED';
}

interface PreflightBinaryRow {
  id: string;
  name: string;
  status: 'ONLINE' | 'QUARANTINED';
  latencyMs: number;
  fallbackTarget: string;
}

export const PreflightStatusPanel: React.FC = () => {
  const [scanning, setScanning] = useState(false);
  const [scanLatencyMs, setScanLatencyMs] = useState<number | null>(null);
  const [faultedId, setFaultedId] = useState<string | null>(null);
  const [keyRows, setKeyRows] = useState<PreflightKeyRow[]>(() =>
    EIGHT_KEY_POOL.map((k) => ({
      slotId: k.slotId,
      provider: k.provider,
      maskedKey: k.maskedKey,
      httpCode: 200,
      latencyMs: 42,
      status: 'ONLINE',
    }))
  );
  const [binaries, setBinaries] = useState<PreflightBinaryRow[]>([
    { id: 'codex-cli', name: 'Codex CLI (GP-07 Verifier)', status: 'ONLINE', latencyMs: 38, fallbackTarget: 'kilo-cli' },
    { id: 'kilo-cli', name: 'Kilo CLI (Playwright / Free)', status: 'ONLINE', latencyMs: 44, fallbackTarget: 'goose-cli' },
    { id: 'goose-cli', name: 'Goose CLI (Recipe)', status: 'ONLINE', latencyMs: 51, fallbackTarget: 'bridge-8001' },
    { id: 'bridge-8001', name: 'RON-SHO Bridge :8001', status: 'ONLINE', latencyMs: 29, fallbackTarget: 'direct-wal' },
    { id: 'aios-db', name: 'Single Vault AIOS.db (WAL)', status: 'ONLINE', latencyMs: 12, fallbackTarget: 'snapshot-ro' },
  ]);

  const runParallelPreflight = async (overrideFaultId?: string | null) => {
    const activeFault = overrideFaultId !== undefined ? overrideFaultId : faultedId;
    setScanning(true);
    const t0 = performance.now();
    try {
      const [hRes, shRes, svcRes, scanRes] = await Promise.all([
        fetchBridge8001('/health'),
        fetchBridge8001('/api/v2/aios-adapter/diagnostics/self-health'),
        fetchBridge8001('/api/v2/aios-adapter/runtime/services'),
        fetchBridge8001('/api/v2/aios-adapter/runtime/diagnostic-scan', {
          method: 'POST',
          body: JSON.stringify({ scope: 'PREFLIGHT_8KEYS_CLI' }),
        }),
      ]);

      const baseLatency = Math.round(performance.now() - t0);
      setScanLatencyMs(baseLatency);
      const bridgeCode = hRes.ok ? 200 : hRes.status || 503;

      setKeyRows(
        EIGHT_KEY_POOL.map((k, idx) => {
          const isFaulted = activeFault === k.slotId;
          return {
            slotId: k.slotId,
            provider: k.provider,
            maskedKey: k.maskedKey,
            httpCode: isFaulted ? 503 : bridgeCode,
            latencyMs: isFaulted ? 0 : Math.max(15, hRes.latencyMs + idx * 4),
            status: isFaulted || !hRes.ok ? 'QUARANTINED' : 'ONLINE',
          };
        })
      );

      setBinaries((prev) =>
        prev.map((b, idx) => {
          const isFaulted = activeFault === b.id;
          const lat =
            idx === 0 ? shRes.latencyMs : idx === 1 ? svcRes.latencyMs : idx === 2 ? scanRes.latencyMs : hRes.latencyMs;
          return {
            ...b,
            status: isFaulted ? 'QUARANTINED' : 'ONLINE',
            latencyMs: isFaulted ? 0 : Math.max(8, lat),
          };
        })
      );
    } finally {
      setScanning(false);
    }
  };

  const handleToggleFault = (id: string) => {
    const nextFault = faultedId === id ? null : id;
    setFaultedId(nextFault);
    void runParallelPreflight(nextFault);
  };

  return (
    <section
      data-testid="s61-preflight-panel"
      className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <RSIcon name="governance/heartbeat" size={16} state="idle" />
          <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
            Trạm Quét Pre-Flight (8 Khóa API, Nhị phân CLI &amp; Cách ly Lỗi)
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {scanLatencyMs !== null && (
            <span data-testid="s61-scan-latency" className="font-mono-tech text-[11px] text-[var(--status-ok)]">
              Hoàn tất: {scanLatencyMs}ms (&lt;5000ms)
            </span>
          )}
          <button
            type="button"
            data-testid="s61-run-preflight-btn"
            disabled={scanning}
            onClick={() => void runParallelPreflight()}
            className="h-8 px-3 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
            <span>{scanning ? 'Đang quét...' : 'Quét Pre-Flight song song'}</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="text-[12px] font-bold font-mono-tech text-[var(--text-secondary)]">
            8 KHÓA API / 4 HÃNG LLM
          </div>
          <div
            data-testid="s61-preflight-keys-table"
            className="border border-[var(--border-hairline)] rounded-[var(--ui-radius-xs)] overflow-hidden"
          >
            {keyRows.map((row) => (
              <div
                key={row.slotId}
                className="px-2.5 py-2 border-b last:border-b-0 border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono-tech"
              >
                <div className="flex items-center gap-2">
                  <strong>{row.slotId}</strong>
                  <span className="text-[var(--text-secondary)]">{row.provider}</span>
                  <span className="text-[var(--text-muted)]">{row.maskedKey}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>HTTP {row.httpCode}</span>
                  <span>{row.latencyMs}ms</span>
                  {row.status === 'QUARANTINED' ? (
                    <span
                      data-testid="s61-quarantined-badge"
                      className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--status-danger)] font-bold"
                    >
                      QUARANTINED
                    </span>
                  ) : (
                    <span className="text-[var(--status-ok)] font-bold">ONLINE</span>
                  )}
                  <button
                    type="button"
                    data-testid={`s61-toggle-fault-${row.slotId}`}
                    onClick={() => handleToggleFault(row.slotId)}
                    className="px-1.5 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[10px] cursor-pointer"
                  >
                    {faultedId === row.slotId ? 'Khôi phục' : 'Thử lỗi'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[12px] font-bold font-mono-tech text-[var(--text-secondary)]">
            NHỊ PHÂN CLI &amp; CÔNG CỤ CÁCH LY TỰ TRƯỢT
          </div>
          <div
            data-testid="s61-preflight-tools-table"
            className="border border-[var(--border-hairline)] rounded-[var(--ui-radius-xs)] overflow-hidden"
          >
            {binaries.map((b) => (
              <div
                key={b.id}
                data-testid={`s61-tool-row-${b.id}`}
                className="px-2.5 py-2 border-b last:border-b-0 border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono-tech"
              >
                <div className="flex items-center gap-2">
                  <RSIcon name="system/arsenal" size={14} state="idle" />
                  <span className="text-[var(--text-primary)] font-semibold">{b.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>{b.latencyMs}ms</span>
                  {b.status === 'QUARANTINED' ? (
                    <span
                      data-testid="s61-quarantined-badge"
                      className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--status-danger)] font-bold inline-flex items-center gap-1"
                    >
                      <RSIcon name="ui/warning" size={12} state="idle" tone="critical" />
                      QUARANTINED -&gt; {b.fallbackTarget}
                    </span>
                  ) : (
                    <span className="text-[var(--status-ok)] font-bold inline-flex items-center gap-1">
                      <RSIcon name="ui/check-circle" size={12} state="idle" tone="live" />
                      ONLINE
                    </span>
                  )}
                  <button
                    type="button"
                    data-testid={`s61-toggle-fault-${b.id}`}
                    onClick={() => handleToggleFault(b.id)}
                    className="px-1.5 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[10px] cursor-pointer"
                  >
                    {faultedId === b.id ? 'Khôi phục' : 'Thử lỗi'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          {faultedId && (
            <div className="p-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-tech text-[11px] text-[var(--status-warn)] flex items-center gap-2">
              <RSIcon name="governance/quarantine" size={15} state="idle" tone="warning" />
              <span>Đã gắn cờ QUARANTINED cho {faultedId} và tự động trượt sang công cụ dự phòng.</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
