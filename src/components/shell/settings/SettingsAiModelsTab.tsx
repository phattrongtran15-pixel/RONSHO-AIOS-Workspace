import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Lock, Play, RefreshCw } from 'lucide-react';
import { RSIcon } from '../../icons/RSIcon';
import { useI18n } from '../../../i18n/I18nContext';
import { fetchBridge8001, maskApiKeyLast4 } from '../../../services/bridge8001Client';
import { EIGHT_KEY_POOL } from '../../gen3/s1ChatHelpers';
import { useControlCenter } from '../../../state/ControlCenterContext';
import { useSettings } from '../../../state/SettingsContext';

const AI_DEFAULTS_KEY = 'ronsho_ai_defaults_v1';
type VendorId = 'gemini' | 'groq' | 'cloudflare' | 'openrouter';

const VENDOR_MODELS: Record<VendorId, string> = {
  gemini: 'gemini-3.5-flash-lite',
  groq: 'openai/gpt-oss-120b',
  cloudflare: '@cf/meta/llama-3.1-8b-instruct',
  openrouter: 'openrouter/free',
};

export const SettingsAiModelsTab: React.FC<{ onFlash: (msg: string) => void }> = ({ onFlash }) => {
  const { bi } = useI18n();
  const { navigate } = useControlCenter();
  const { closeSettings } = useSettings();

  const [defaultVendor, setDefaultVendor] = useState<VendorId>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(AI_DEFAULTS_KEY) || '{}') as { defaultVendor?: VendorId };
      return saved.defaultVendor || 'gemini';
    } catch {
      return 'gemini';
    }
  });
  const [autoFailover, setAutoFailover] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(AI_DEFAULTS_KEY) || '{}') as { autoFailover?: boolean };
      return typeof saved.autoFailover === 'boolean' ? saved.autoFailover : true;
    } catch {
      return true;
    }
  });
  const [modelCount, setModelCount] = useState<number>(0);
  const [bridgeOnline, setBridgeOnline] = useState<boolean | null>(null);
  const [testVendor, setTestVendor] = useState<VendorId>('gemini');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const loadLiveStatus = useCallback(async () => {
    const [hRes, mRes] = await Promise.all([
      fetchBridge8001<{ status?: string }>('/health'),
      fetchBridge8001<{ models?: unknown[]; count?: number }>('/api/v1/workspace/models'),
    ]);
    setBridgeOnline(Boolean(hRes.ok));
    const list = Array.isArray(mRes.data?.models) ? mRes.data.models : [];
    setModelCount(mRes.data?.count ?? list.length);
  }, []);

  useEffect(() => {
    void loadLiveStatus();
  }, [loadLiveStatus]);

  const handleSaveDefaults = async (nextVendor: VendorId, nextFailover: boolean) => {
    setDefaultVendor(nextVendor);
    setAutoFailover(nextFailover);
    const payload = { defaultVendor: nextVendor, autoFailover: nextFailover, model: VENDOR_MODELS[nextVendor], updatedAt: new Date().toISOString() };
    localStorage.setItem(AI_DEFAULTS_KEY, JSON.stringify(payload));
    const res = await fetchBridge8001('/api/v2/chatbot/sync/push', {
      method: 'POST',
      body: JSON.stringify({ device_id: 'ronsho-settings-ai', stores: { settings_ai_defaults: [payload] } }),
    });
    onFlash(res.ok ? bi('Đã lưu & đồng bộ :8001', 'Saved & synced :8001') : bi('Đã lưu cục bộ', 'Saved locally'));
  };

  const handleTestLiveCall = async () => {
    if (testing) return;
    setTesting(true);
    const started = performance.now();
    try {
      const res = await fetchBridge8001<{ ok?: boolean; provider?: string; model?: string; reply?: string; detail?: string }>(
        '/api/v2/chatbot/completions',
        {
          method: 'POST',
          timeoutMs: 22000,
          body: JSON.stringify({
            provider: testVendor,
            model: VENDOR_MODELS[testVendor],
            messages: [{ role: 'user', text: 'Reply with exact word: OK' }],
            allow_fallback: false,
          }),
        }
      );
      const ms = Math.round(performance.now() - started);
      if (res.ok && res.data?.reply) {
        setTestResult(`HTTP ${res.status} · ${ms}ms · ${res.data.provider || testVendor}/${res.data.model || VENDOR_MODELS[testVendor]} -> "${res.data.reply.trim().slice(0, 60)}"`);
      } else {
        setTestResult(`HTTP ${res.status} (${ms}ms): ${res.data?.detail || res.error || 'Error'}`);
      }
    } finally {
      setTesting(false);
    }
  };

  return (
    <div data-testid="settings-tab-ai" className="space-y-4">
      {/* Live Status Bar */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          <RSIcon name="orchestration/smart-route" size={16} state="idle" />
          <span>{bi('4 Hãng LLM & 8 Khóa Pool', '4 LLM Vendors & 8-Key Pool')}</span>
          <span className={`font-mono-tech text-[10.5px] px-2 py-0.5 border ${bridgeOnline ? 'border-[var(--status-ok)] text-[var(--status-ok)]' : 'border-[var(--status-warn)] text-[var(--status-warn)]'}`}>
            {bridgeOnline === null ? '...' : bridgeOnline ? `:8001 LIVE (${modelCount} models)` : ':8001 OFFLINE'}
          </span>
        </div>
        <button type="button" onClick={() => void loadLiveStatus()} className="h-8 px-2.5 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] inline-flex items-center gap-1 cursor-pointer">
          <RefreshCw className="w-3 h-3" />
          <span>{bi('Làm mới', 'Refresh')}</span>
        </button>
      </div>

      {/* Masked 8-Key Pool */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5">
        <div className="flex items-center justify-between text-[12px] font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <RSIcon name="ui/key" size={14} state="idle" />
            <span>{bi('Khóa đã cấu hình (chỉ hiện 4 ký tự cuối)', 'Configured Keys (Last-4 Masked)')}</span>
          </span>
          <span className="font-mono-tech text-[10px] text-[var(--status-ok)] inline-flex items-center gap-1">
            <Lock className="w-3 h-3" /> SAFE
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {EIGHT_KEY_POOL.map((k) => (
            <div key={k.slotId} className="p-2 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[10.5px]">
              <div className="font-bold text-[var(--text-primary)]">{k.slotId} · {k.provider}</div>
              <div className="text-[var(--accent-primary)]">{maskApiKeyLast4(k.maskedKey)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Default Routing + Failover */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--text-primary)]">{bi('Hãng mặc định cho Chat', 'Default Chat Vendor')}</span>
          <select
            data-testid="settings-default-vendor"
            value={defaultVendor}
            onChange={(e) => void handleSaveDefaults(e.target.value as VendorId, autoFailover)}
            className="h-9 px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] font-mono-tech text-[12px]"
          >
            <option value="gemini">Gemini ({VENDOR_MODELS.gemini})</option>
            <option value="groq">Groq ({VENDOR_MODELS.groq})</option>
            <option value="openrouter">OpenRouter ({VENDOR_MODELS.openrouter})</option>
            <option value="cloudflare">Cloudflare ({VENDOR_MODELS.cloudflare})</option>
          </select>
        </div>
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
          <span className="text-[12.5px] text-[var(--text-secondary)]">{bi('Tự trượt sang khóa/hãng dự phòng khi lỗi', 'Auto-failover on quota/timeout')}</span>
          <button
            type="button"
            role="switch"
            aria-checked={autoFailover}
            onClick={() => void handleSaveDefaults(defaultVendor, !autoFailover)}
            className={`h-8 px-3 font-mono-tech text-[11px] font-bold cursor-pointer ${
              autoFailover ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]' : 'bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-muted)]'
            }`}
          >
            {autoFailover ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Live Vendor Ping Test */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5">
        <div className="text-[13px] font-semibold text-[var(--text-primary)]">{bi('Thử gọi LLM thật (:8001)', 'Live LLM Probe (:8001)')}</div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            data-testid="settings-probe-vendor-select"
            value={testVendor}
            onChange={(e) => setTestVendor(e.target.value as VendorId)}
            className="h-9 px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] font-mono-tech text-[12px]"
          >
            <option value="gemini">Gemini</option>
            <option value="groq">Groq</option>
            <option value="openrouter">OpenRouter</option>
            <option value="cloudflare">Cloudflare</option>
          </select>
          <button
            type="button"
            data-testid="settings-test-llm-btn"
            disabled={testing}
            onClick={() => void handleTestLiveCall()}
            className="h-9 px-3.5 bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-mono-tech text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{testing ? bi('Đang gọi...', 'Testing...') : bi('Gửi thử thật', 'Test Live Call')}</span>
          </button>
        </div>
        {testResult && (
          <div data-testid="settings-llm-probe-result" className="p-2.5 border border-[var(--border-strong)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] text-[var(--status-ok)] break-all">
            {testResult}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { closeSettings(); navigate('WS_ROUTING_43'); }} className="h-8 px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[12px] inline-flex items-center gap-1.5 cursor-pointer">
          <span>{bi('Mở S3.1 · 43 Models', 'Open S3.1 · 43 Models')}</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
        </button>
        <button type="button" onClick={() => { closeSettings(); navigate('M21_SYSTEM_ARSENAL'); }} className="h-8 px-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[12px] inline-flex items-center gap-1.5 cursor-pointer">
          <span>{bi('Mở S6.1 · Arsenal & MCP', 'Open S6.1 · Arsenal & MCP')}</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
        </button>
      </div>
    </div>
  );
};
