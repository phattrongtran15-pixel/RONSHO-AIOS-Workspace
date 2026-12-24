import React, { useRef, useState } from 'react';
import { FileSpreadsheet, Paperclip, Send } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { useI18n } from '../../i18n/I18nContext';
import type { ParsedAttachment } from './s1ChatAttachments';

interface S11ComposerFooterProps {
  draft: string;
  sending: boolean;
  attachments: ParsedAttachment[];
  exportReceipt: string | null;
  onDraftChange: (value: string) => void;
  onFiles: (files: FileList | null) => Promise<void>;
  onAddUrl: (url: string) => void;
  onSend: () => void;
  onExportCsv: () => void;
  onExportHtml: () => void;
  onCreateWrk: () => void;
}

export const S11ComposerFooter: React.FC<S11ComposerFooterProps> = ({
  draft,
  sending,
  attachments,
  exportReceipt,
  onDraftChange,
  onFiles,
  onAddUrl,
  onSend,
  onExportCsv,
  onExportHtml,
  onCreateWrk,
}) => {
  const { bi } = useI18n();
  const [urlInput, setUrlInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    onAddUrl(clean);
    setUrlInput('');
  };

  return (
    <footer className="p-3 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
      <div
        data-testid="s11-multi-input-dropzone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void onFiles(e.dataTransfer.files);
        }}
        className="flex flex-wrap items-center gap-2 p-2 rounded-[var(--ui-radius-xs)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[11.5px]"
      >
        <input
          ref={fileInputRef}
          data-testid="s11-file-input"
          type="file"
          multiple
          accept=".csv,.py,.ts,.tsx,.txt,.json,.pdf,image/*"
          onChange={(e) => void onFiles(e.target.files)}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] inline-flex items-center gap-1 cursor-pointer"
        >
          <Paperclip className="w-3.5 h-3.5" />
          <span>{bi('Đính kèm', 'Attach')}</span>
        </button>
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder={bi('Dán URL...', 'Paste URL...')}
          className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px] w-40"
        />
        <button
          type="button"
          onClick={handleAddUrl}
          className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] cursor-pointer"
        >
          {bi('Thêm URL', 'Add URL')}
        </button>
        {attachments.map((att) => (
          <span
            key={att.id}
            data-testid="s11-attachment-chip"
            className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] font-mono-tech text-[10.5px]"
          >
            {att.name}: {att.summaryVi}
          </span>
        ))}
      </div>

      <div className="flex gap-2">
        <textarea
          data-testid="s11-chat-input"
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          rows={2}
          placeholder={bi('Nhập lệnh cho AI...', 'Message AI...')}
          className="flex-1 p-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[13px]"
        />
        <button
          type="button"
          data-testid="s11-send-btn"
          disabled={sending}
          onClick={onSend}
          className="px-4 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold text-[12.5px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{sending ? bi('Đang gửi', 'Sending') : bi('Gửi', 'Send')}</span>
        </button>
      </div>

      <div data-testid="s11-export-bar" className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="s11-export-csv-btn"
            onClick={onExportCsv}
            className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] inline-flex items-center gap-1 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{bi('Xuất CSV', 'Export CSV')}</span>
          </button>
          <button
            type="button"
            onClick={onExportHtml}
            className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] cursor-pointer"
          >
            {bi('Xuất HTML', 'Export HTML')}
          </button>
          <button
            type="button"
            data-testid="s11-create-wrk-btn"
            onClick={onCreateWrk}
            className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <RSIcon name="governance/gp07-shield" size={14} state="idle" />
            <span>{bi('Tạo WRK-*', 'New WRK-*')}</span>
          </button>
        </div>
        {exportReceipt && (
          <span data-testid="s11-export-receipt" className="font-mono-tech text-[10.5px] text-[var(--status-ok)]">
            {exportReceipt}
          </span>
        )}
      </div>
    </footer>
  );
};
