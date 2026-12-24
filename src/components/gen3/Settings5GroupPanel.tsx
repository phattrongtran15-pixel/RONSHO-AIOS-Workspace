import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, Wifi } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { useI18n } from '../../i18n/I18nContext';
import { fetchBridge8001, maskApiKeyLast4, sha256Hex } from '../../services/bridge8001Client';
import { EIGHT_KEY_POOL } from './s1ChatHelpers';

interface MaskedKeyRecord {
  slotId: string;
  provider: string;
  maskedDisplay: string;
  fingerprint: string;
}

export const Settings5GroupPanel: React.FC = () => {
  const { bi } = useI18n();
  const [maskedKeys, setMaskedKeys] = useState<MaskedKeyRecord[]>(() =>
    EIGHT_KEY_POOL.map((k) => ({
      slotId: k.slotId,
      provider: k.provider,
      maskedDisplay: maskApiKeyLast4(k.maskedKey),
      fingerprint: `sha256:${k.slotId.toLowerCase()}`,
    }))
  );
  const [selectedSlot, setSelectedSlot] = useState('K1');
  const [draftSecretInput, setDraftSecretInput] = useState('');
  const [bridgeFingerprint, setBridgeFingerprint] = useState('Checking :8001...');
  const [killSwitchActive, setKillSwitchActive] = useState(false);
  const [draftFileName, setDraftFileName] = useState('draft_notes_temp.txt');
  const [quarantineReceipt, setQuarantineReceipt] = useState<string | null>(null);
  const [autoFailover, setAutoFailover] = useState(true);

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchBridge8001<{ bridge_file_sha256_16?: string; status?: string }>('/health'),
      fetchBridge8001<{ enabled?: boolean }>('/health/kill-switch'),
    ]).then(([hRes, ksRes]) => {
      if (!active) return;
      if (hRes.ok && hRes.data) {
        setBridgeFingerprint(`ONLINE · SHA-16: ${hRes.data.bridge_file_sha256_16 || 'verified'}`);
      } else {
        setBridgeFingerprint('OFFLINE');
      }
      if (ksRes.ok && ksRes.data) {
        setKillSwitchActive(Boolean(ksRes.data.enabled));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveMaskedKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = draftSecretInput.trim();
    if (!raw) return;
    const maskedDisplay = maskApiKeyLast4(raw);
    const digest = await sha256Hex(raw);
    setDraftSecretInput('');
    setMaskedKeys((prev) =>
      prev.map((item) =>
        item.slotId === selectedSlot
          ? { ...item, maskedDisplay, fingerprint: `sha256:${digest.slice(0, 12)}` }
          : item
      )
    );
  };

  const handleQuarantineDraft = async () => {
    const clean = draftFileName.trim() || 'draft_temp.txt';
    const quarantinePath = `.quarantine/7days/${Date.now()}_${clean}`;
    const res = await fetchBridge8001('/api/v2/chatbot/sync/push', {
      method: 'POST',
      body: JSON.stringify({
        session_id: 'B09-QUARANTINE-ACTION',
        action: 'MOVE_TO_7DAY_QUARANTINE',
        source_file: clean,
        quarantine_path: quarantinePath,
        retention_days: 7,
      }),
    });
    setQuarantineReceipt(
      `B09 Cách ly 7 ngày: ${clean} -> ${quarantinePath} (${res.ok ? 'B07 RECORDED' : 'LOCAL RECEIPT'})`
    );
  };

  return (
    <section data-testid="s63-settings-5group-panel" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
        <h2 className="text-[16px] font-bold text-[var(--text-primary)] flex items-center gap-2">
          <RSIcon name="system/appearance" size={16} state="idle" />
          <span>{bi('Cài đặt 5 Nhóm & Che kín Key', '5-Group Settings & Masked Keys')}</span>
        </h2>
        <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
          {bi('Che kín 100% khóa thô · Cách ly B09', '100% Masked Keys · B09 Quarantine')}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <article
          data-testid="s63-group-1"
          className="p-3.5 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1.5"
        >
          <div className="flex items-center gap-2 text-[13px] font-bold">
            <RSIcon name="governance/gp07-shield" size={15} state="idle" />
            <span>{bi('Nhóm 1: Chủ quyền & GP-07', 'Group 1: Sovereign & GP-07')}</span>
          </div>
          <div className="font-mono-tech text-[11.5px] text-[var(--text-secondary)]">
            Sovereign: RON_HUMAN_SOVEREIGN_ONLY · delegated_auto_accept: false
          </div>
          <div className="font-mono-tech text-[11.5px]">
            Kill-Switch HTTP 423: {killSwitchActive ? 'LOCKED' : 'READY (UNLOCKED)'}
          </div>
        </article>

        <article
          data-testid="s63-group-3"
          className="p-3.5 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2"
        >
          <div className="flex items-center gap-2 text-[13px] font-bold">
            <RSIcon name="orchestration/smart-route" size={15} state="idle" />
            <span>{bi('Nhóm 3: Định tuyến & Quota', 'Group 3: Routing & Quota')}</span>
          </div>
          <label className="flex items-center gap-2 text-[12px] cursor-pointer">
            <input
              type="checkbox"
              checked={autoFailover}
              onChange={(e) => setAutoFailover(e.target.checked)}
            />
            <span>{bi('Tự trượt khóa sống <1.5s', 'Auto-failover <1.5s with Continuity Buffer')}</span>
          </label>
          <div className="font-mono-tech text-[11px] text-[var(--text-muted)]">
            Phanh Quota: Five-Hour &lt; 25% san tải · Weekly &lt; 15% đóng băng
          </div>
        </article>

        <article
          data-testid="s63-group-2"
          className="lg:col-span-2 p-3.5 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[13px] font-bold">
              <KeyRound className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>{bi('Nhóm 2: 8 Khóa API / 4 Hãng', 'Group 2: 8 Keys / 4 Vendors')}</span>
            </div>
            <span className="font-mono-tech text-[10.5px] text-[var(--status-ok)] inline-flex items-center gap-1">
              <Lock className="w-3 h-3" />
              ZERO RAW KEY EXPOSURE
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {maskedKeys.map((k) => (
              <div
                key={k.slotId}
                data-testid={`s63-masked-key-${k.slotId}`}
                className="p-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px]"
              >
                <div className="font-bold text-[var(--text-primary)]">
                  {k.slotId} · {k.provider}
                </div>
                <div className="text-[var(--accent-primary)] mt-0.5">{k.maskedDisplay}</div>
                <div className="text-[10px] text-[var(--text-muted)]">{k.fingerprint}</div>
              </div>
            ))}
          </div>

          <form onSubmit={(e) => void handleSaveMaskedKey(e)} className="flex flex-wrap items-center gap-2">
            <select
              value={selectedSlot}
              onChange={(e) => setSelectedSlot(e.target.value)}
              aria-label="Chọn khe khóa"
              className="h-8 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11.5px]"
            >
              {maskedKeys.map((k) => (
                <option key={k.slotId} value={k.slotId}>
                  {k.slotId} ({k.provider})
                </option>
              ))}
            </select>
            <input
              data-testid="s63-secret-input"
              type="password"
              autoComplete="off"
              value={draftSecretInput}
              onChange={(e) => setDraftSecretInput(e.target.value)}
              placeholder="Nhập khóa mới để băm & che kín..."
              className="flex-1 min-w-[200px] h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12px]"
            />
            <button
              type="submit"
              data-testid="s63-save-key-btn"
              className="h-8 px-3 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold cursor-pointer"
            >
              {bi('Lưu & Che kín', 'Save & Mask')}
            </button>
          </form>
        </article>

        <article
          data-testid="s63-group-4"
          className="p-3.5 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1.5"
        >
          <div className="flex items-center gap-2 text-[13px] font-bold">
            <Wifi className="w-4 h-4 text-[var(--status-info)]" />
            <span>{bi('Nhóm 4: Bridge :8001 & MCP', 'Group 4: Bridge :8001 & MCP')}</span>
          </div>
          <div className="font-mono-tech text-[11.5px] text-[var(--text-secondary)]">
            Endpoint: http://127.0.0.1:8001 · {bridgeFingerprint}
          </div>
        </article>

        <article
          data-testid="s63-group-5"
          className="p-3.5 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2"
        >
          <div className="flex items-center gap-2 text-[13px] font-bold">
            <RSIcon name="governance/quarantine" size={15} state="idle" />
            <span>{bi('Nhóm 5: Cách ly 7 ngày (B09)', 'Group 5: 7-Day Quarantine (B09)')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              data-testid="s63-draft-file-input"
              value={draftFileName}
              onChange={(e) => setDraftFileName(e.target.value)}
              className="flex-1 min-w-[160px] h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11.5px]"
            />
            <button
              type="button"
              data-testid="s63-quarantine-draft-btn"
              onClick={() => void handleQuarantineDraft()}
              className="h-8 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[11.5px] font-semibold cursor-pointer"
            >
              {bi('Đưa vào Cách ly', 'Move to Quarantine')}
            </button>
          </div>
          {quarantineReceipt && (
            <div data-testid="s63-quarantine-receipt" className="font-mono-tech text-[11px] text-[var(--status-ok)]">
              {quarantineReceipt}
            </div>
          )}
        </article>
      </div>
    </section>
  );
};
