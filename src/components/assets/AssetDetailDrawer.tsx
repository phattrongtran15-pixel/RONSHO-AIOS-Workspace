import React, { useEffect, useState } from 'react';
import { Copy, FileCode2, X } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import type { SelectedAssetDetail } from './unifiedAssetTypes';

interface AssetDetailDrawerProps {
  detail: SelectedAssetDetail | null;
  onClose: () => void;
}

const TONE_BADGE: Record<SelectedAssetDetail['statusTone'], string> = {
  forest:
    'border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  rust: 'border-red-500/40 bg-red-500/12 text-red-600 dark:text-red-400',
  slate: 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]',
};

const COPYABLE_LABELS = new Set([
  'Đường dẫn',
  'Đường dẫn chuẩn',
  'Đường dẫn SSOT',
  'Đường dẫn thẻ',
  'SHA-256',
  'Đích đề xuất B09',
  'Mã Tool',
  'Skill ID',
  'Process ID',
  'Mã Asset',
  'Executor',
]);

export const AssetDetailDrawer: React.FC<AssetDetailDrawerProps> = ({ detail, onClose }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!detail) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detail, onClose]);

  useEffect(() => {
    setCopiedKey(null);
  }, [detail?.id]);

  if (!detail) return null;

  const copyText = async (key: string, value: string) => {
    const text = String(value || '').trim();
    if (!text || text === '—') return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const copySummary = () => {
    const lines = [
      `${detail.id} — ${detail.title}`,
      `Trạng thái: ${detail.statusLabel}`,
      ...detail.fields.map((f) => `- ${f.label}: ${f.value || '—'}`),
    ];
    void copyText('__SUMMARY__', lines.join('\n'));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết tài sản ${detail.id}`}
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] h-full bg-[var(--bg-canvas)] border-l border-[var(--border-hairline)] flex flex-col overflow-hidden"
      >
        {/* HEADER */}
        <div className="shrink-0 px-5 py-4 border-b border-[var(--border-hairline)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyText('__ID__', detail.id)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-kicker)] hover:underline cursor-pointer"
                style={{ fontFamily: 'var(--font-mono)' }}
                title="Sao chép mã tài sản"
              >
                <span>{detail.id}</span>
                {copiedKey === '__ID__' ? (
                  <RSIcon name="ui/check" size={12} state="active" tone="live" />
                ) : (
                  <Copy className="w-3 h-3 opacity-70" />
                )}
              </button>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[10px] font-semibold ${TONE_BADGE[detail.statusTone]}`}
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {detail.statusTone === 'rust' ? (
                  <RSIcon name="governance/incident" size={12} state="idle" tone="critical" />
                ) : (
                  <RSIcon name="ui/check-circle" size={12} state="idle" tone="live" />
                )}
                <span>{detail.statusLabel}</span>
              </span>
            </div>
            <h2
              className="mt-1.5 text-[18px] leading-snug font-normal text-[var(--text-primary)] break-words"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {detail.title}
            </h2>
            {detail.subtitle && (
              <p className="mt-1 text-[12px] text-[var(--text-secondary)] break-words">
                {detail.subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thẻ chi tiết"
            title="Đóng (Esc)"
            className="w-8 h-8 rounded-sm border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--data-coral)] inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* DESCRIPTION LIST */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-3">
          <div
            className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Hồ sơ thuộc tính chuẩn hóa</span>
          </div>
          <dl className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
            {detail.fields.map((f) => {
              const canCopy =
                COPYABLE_LABELS.has(f.label) &&
                Boolean(f.value) &&
                f.value !== '—' &&
                !f.value.startsWith('Thiếu ');
              return (
                <div key={f.label} className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-3">
                  <dt
                    className="text-[11px] text-[var(--text-muted)]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {f.label}
                  </dt>
                  <dd className="sm:col-span-2 flex items-start justify-between gap-2 min-w-0">
                    <span
                      className={`text-[12.5px] text-[var(--text-primary)] break-all ${
                        f.mono ? 'text-[11.5px]' : ''
                      }`}
                      style={
                        f.mono
                          ? { fontFamily: 'var(--font-mono)' }
                          : { fontFamily: 'var(--font-sans)' }
                      }
                    >
                      {f.value || '—'}
                    </span>
                    {canCopy && (
                      <button
                        type="button"
                        onClick={() => void copyText(f.label, f.value)}
                        aria-label={`Sao chép ${f.label}`}
                        className="h-6 px-1.5 rounded-sm border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {copiedKey === f.label ? (
                          <>
                            <RSIcon name="ui/check" size={12} state="active" tone="live" />
                            <span>Đã chép</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Chép</span>
                          </>
                        )}
                      </button>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>

        {/* FOOTER ACTIONS */}
        <div className="shrink-0 px-5 py-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 bg-[var(--bg-surface)]">
          <span className="text-[11px] text-[var(--text-muted)]" style={{ fontFamily: 'var(--font-mono)' }}>
            Nhấn Esc để đóng
          </span>
          <button
            type="button"
            onClick={copySummary}
            className="h-8 px-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === '__SUMMARY__' ? (
              <>
                <RSIcon name="ui/check" size={14} state="active" tone="live" />
                <span>Đã chép hồ sơ</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Chép toàn bộ hồ sơ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
