import React, { useState } from 'react';
import { FileCode2, FileSpreadsheet, ShieldCheck } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { downloadTextFile, fetchBridge8001, sha256Hex } from '../../services/bridge8001Client';
import { LATEST_EXTRACT_KEY } from './s1ChatHelpers';

export const S13MultiOutputExportPanel: React.FC = () => {
  const { bi } = useI18n();
  const [contentText, setContentText] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(LATEST_EXTRACT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { rawCsv?: string };
        if (parsed.rawCsv) return parsed.rawCsv;
      }
    } catch {
      /* ignore */
    }
    return 'ma_hang,ten_hang,ton_kho,dinh_muc\nVT-01,Cảm biến quang,3,10\nVT-02,Bộ nguồn 24V,2,8\n';
  });
  const [receipt, setReceipt] = useState<{
    kind: string;
    fileOrId: string;
    sha256: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleExportCsv = async () => {
    const hash = await sha256Hex(contentText);
    const fname = `ronsho_export_${Date.now()}.csv`;
    downloadTextFile(fname, contentText, 'text/csv;charset=utf-8');
    setReceipt({ kind: 'CSV UTF-8', fileOrId: fname, sha256: hash });
  };

  const handleExportHtml = async () => {
    const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><title>Thành phẩm RON-SHO</title><body><h1>Báo cáo Thành phẩm S1.3</h1><pre>${contentText}</pre></body></html>`;
    const hash = await sha256Hex(html);
    const fname = `ronsho_export_${Date.now()}.html`;
    downloadTextFile(fname, html, 'text/html;charset=utf-8');
    setReceipt({ kind: 'HTML', fileOrId: fname, sha256: hash });
  };

  const handleCreateWrk = async () => {
    setBusy(true);
    try {
      const projRes = await fetchBridge8001<{ data?: Array<{ id: string }> }>('/api/v2/aios-adapter/projects');
      const projectId = projRes.data?.data?.[0]?.id || 'PRJ-RONSHO-CONTROL-CENTER';
      const createRes = await fetchBridge8001<{ data?: { id?: string; work_id?: string } }>(
        `/api/v2/aios-adapter/projects/${projectId}/tasks`,
        {
          method: 'POST',
          body: JSON.stringify({
            title: `Phiếu việc xuất từ S1.3 (${contentText.split(/\r?\n/).length} dòng)`,
            priority: 'P1',
            riskLevel: 'LOW',
            assigneeAgent: 'ANTIGRAVITY_EXEC',
            verifierAgent: 'CODEX_EXEC',
          }),
        }
      );
      const wrkId = createRes.data?.data?.id || createRes.data?.data?.work_id || `WRK-${Date.now()}`;
      const hash = await sha256Hex(`${wrkId}|${contentText}`);
      setReceipt({ kind: 'WORK_REGISTER', fileOrId: wrkId, sha256: hash });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      data-testid="s13-multi-output-export"
      className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
          {bi('Xuất Thành phẩm (CSV / HTML / WRK-*)', 'Export Deliverables (CSV / HTML / WRK-*)')}
        </h2>
        <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">B07 + SHA-256</span>
      </div>

      <textarea
        data-testid="s13-export-source"
        value={contentText}
        onChange={(e) => setContentText(e.target.value)}
        rows={6}
        className="w-full p-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] font-mono-tech text-[12px]"
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="s13-export-csv-btn"
          onClick={() => void handleExportCsv()}
          className="h-8 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>{bi('Xuất CSV UTF-8', 'Export CSV UTF-8')}</span>
        </button>
        <button
          type="button"
          data-testid="s13-export-html-btn"
          onClick={() => void handleExportHtml()}
          className="h-8 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FileCode2 className="w-3.5 h-3.5 text-[var(--status-info)]" />
          <span>{bi('Xuất HTML', 'Export HTML')}</span>
        </button>
        <button
          type="button"
          data-testid="s13-create-wrk-btn"
          disabled={busy}
          onClick={() => void handleCreateWrk()}
          className="h-8 px-3 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{busy ? bi('Đang tạo...', 'Creating...') : bi('Tạo phiếu WRK-*', 'Create WRK-*')}</span>
        </button>
      </div>

      {receipt && (
        <div
          data-testid="s13-export-receipt"
          className="p-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] space-y-0.5"
        >
          <div className="text-[var(--status-ok)] font-bold">
            ĐÃ XUẤT {receipt.kind}: {receipt.fileOrId}
          </div>
          <div className="text-[var(--text-secondary)] break-all">SHA-256: {receipt.sha256}</div>
        </div>
      )}
    </section>
  );
};
