import React, { useState } from 'react';
import { CheckSquare, Square, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useControlCenter } from '../../state/ControlCenterContext';
import { normalizeAsync, type NormalizedPair } from '../../lib/bilingualNormalizer';
import {
  ALL_SHEET_RUNBOOKS,
  ZERO_WASTE_AUDIT_SUMMARY,
  getSheetRunbook,
} from '../../config/sheetRunbookRegistry';
import { RSIcon } from '../icons/RSIcon';

interface SheetRunbookDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const SheetRunbookDrawer: React.FC<SheetRunbookDrawerProps> = ({ open, onClose }) => {
  const { locale, bi } = useI18n();
  const { activeModule, navigate } = useControlCenter();
  const [tab, setTab] = useState<'CURRENT' | 'AUDIT_20'>('CURRENT');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [normInput, setNormInput] = useState('');
  const [normOut, setNormOut] = useState<NormalizedPair | null>(null);
  const [normalizing, setNormalizing] = useState(false);

  if (!open) return null;

  const spec = getSheetRunbook(activeModule);
  const steps = locale === 'en' ? spec.stepsEn : spec.stepsVi;

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleTestNormalize = async () => {
    if (!normInput.trim()) return;
    setNormalizing(true);
    try {
      const res = await normalizeAsync(normInput.trim(), 'body');
      setNormOut(res);
    } finally {
      setNormalizing(false);
    }
  };

  return (
    <div
      data-testid="sheet-runbook-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Sheet Operations Runbook"
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[680px] h-full bg-[var(--bg-canvas)] border-l border-[var(--border-strong)] flex flex-col overflow-hidden"
      >
        <header className="shrink-0 px-4 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono-tech text-[10.5px] font-bold text-[var(--accent-kicker)]">
              <RSIcon name="knowledge/citation-source" size={14} state="active" />
              <span>RUNBOOK · {spec.sheetId}</span>
              <span className="px-1.5 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
                {spec.valueTier}
              </span>
            </div>
            <h2 className="text-[15px] font-bold text-[var(--text-primary)] truncate mt-0.5">
              {spec.headerEn}
            </h2>
          </div>
          <button
            type="button"
            data-testid="runbook-drawer-close"
            onClick={onClose}
            aria-label="Close Runbook"
            className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="shrink-0 px-4 pt-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center gap-2">
          <button
            type="button"
            data-testid="runbook-tab-current"
            onClick={() => setTab('CURRENT')}
            className={`px-3 py-1.5 rounded-t-lg text-[12px] font-semibold cursor-pointer ${
              tab === 'CURRENT'
                ? 'bg-[var(--bg-canvas)] border border-b-0 border-[var(--border-hairline)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            {bi(`Hướng dẫn ${spec.sheetId}`, `${spec.sheetId} Guide`)}
          </button>
          <button
            type="button"
            data-testid="runbook-tab-audit"
            onClick={() => setTab('AUDIT_20')}
            className={`px-3 py-1.5 rounded-t-lg text-[12px] font-semibold cursor-pointer ${
              tab === 'AUDIT_20'
                ? 'bg-[var(--bg-canvas)] border border-b-0 border-[var(--border-hairline)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            {bi(
              `Kiểm toán 20 Trang (${ZERO_WASTE_AUDIT_SUMMARY.mergeCandidateCount} nên gộp)`,
              `20-Sheet Value Audit (${ZERO_WASTE_AUDIT_SUMMARY.mergeCandidateCount} merge)`
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'CURRENT' ? (
            <>
              {/* 4 Mandatory Governance Answers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--accent-kicker)]">
                    PURPOSE · {bi('Tồn tại để làm gì', 'Why It Exists')}
                  </div>
                  <p className="text-[12px] text-[var(--text-primary)] leading-snug">
                    {locale === 'en' ? spec.purposeEn : spec.purposeVi}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--accent-kicker)]">
                    SERVES REPORT · {bi('Phục vụ báo cáo', 'Report Served')}
                  </div>
                  <p className="text-[12px] text-[var(--text-primary)] leading-snug">
                    {locale === 'en' ? spec.servesReportEn : spec.servesReportVi}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--accent-kicker)]">
                    CHECK SCHEDULE · {bi('Mấy giờ kiểm tra', 'When To Inspect')}
                  </div>
                  <p className="text-[12px] font-semibold text-[var(--status-ok)] leading-snug">
                    {locale === 'en' ? spec.checkCadenceEn : spec.checkCadenceVi}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1">
                  <div className="font-mono-tech text-[10px] font-bold uppercase text-[var(--accent-kicker)]">
                    DECISION HARVEST · {bi('Lợi ích thu hoạch', 'Actionable Harvest')}
                  </div>
                  <p className="text-[12px] text-[var(--text-primary)] leading-snug">
                    {locale === 'en' ? spec.harvestEn : spec.harvestVi}
                  </p>
                </div>
              </div>

              {/* Zero-Waste Verdict */}
              <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[11.5px] text-[var(--text-secondary)]">
                <strong className="font-mono-tech text-[10.5px] uppercase text-[var(--text-primary)] mr-1.5">
                  CAPACITY VERDICT:
                </strong>
                {locale === 'en' ? spec.auditNoteEn : spec.auditNoteVi}
              </div>

              {/* Interactive Step-by-Step Guide */}
              <div className="p-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
                <div className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--text-muted)]">
                  STEP-BY-STEP CLICK GUIDE
                </div>
                <div className="space-y-1.5">
                  {steps.map((stepText, idx) => {
                    const key = `${spec.sheetId}-${idx}`;
                    const done = Boolean(checkedSteps[key]);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleStep(key)}
                        className="w-full p-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] flex items-start gap-2 text-left text-[12px] cursor-pointer"
                      >
                        {done ? (
                          <CheckSquare className="w-4 h-4 text-[var(--status-ok)] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
                        )}
                        <span className={done ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}>
                          {stepText}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live VI <-> EN Normalizer Utility */}
              <div className="p-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
                <div className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--text-muted)]">
                  BILINGUAL NORMALIZER LIVE CHECK (VI ↔ EN)
                </div>
                <div className="flex gap-2">
                  <input
                    data-testid="runbook-norm-input"
                    value={normInput}
                    onChange={(e) => setNormInput(e.target.value)}
                    placeholder={bi('Nhập câu VI hoặc EN để chuẩn hóa 2 lớp...', 'Enter VI or EN text to normalize...')}
                    className="flex-1 h-8 px-2.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px]"
                  />
                  <button
                    type="button"
                    data-testid="runbook-norm-btn"
                    disabled={normalizing}
                    onClick={() => void handleTestNormalize()}
                    className="h-8 px-3 rounded bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-mono-tech text-[11px] font-bold cursor-pointer"
                  >
                    {normalizing ? '...' : 'Normalize'}
                  </button>
                </div>
                {normOut && (
                  <div className="p-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] space-y-0.5">
                    <div>HEADER_EN: <strong>{normOut.header_en}</strong> ({normOut.tier})</div>
                    <div>EN: {normOut.en}</div>
                    <div>VI: {normOut.vi}</div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11.5px]">
                <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="py-2 px-2.5">Sheet</th>
                    <th className="py-2 px-2.5">Check Schedule</th>
                    <th className="py-2 px-2.5">Serves Report</th>
                    <th className="py-2 px-2.5">Capacity Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {ALL_SHEET_RUNBOOKS.map((s) => (
                    <tr
                      key={s.sheetId}
                      onClick={() => {
                        navigate(s.moduleId);
                        onClose();
                      }}
                      className="hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      <td className="py-2 px-2.5 font-mono-tech font-bold text-[var(--accent-kicker)] whitespace-nowrap">
                        {s.sheetId} · {locale === 'en' ? s.titleEn : s.titleVi}
                      </td>
                      <td className="py-2 px-2.5 text-[var(--text-secondary)]">
                        {locale === 'en' ? s.checkCadenceEn : s.checkCadenceVi}
                      </td>
                      <td className="py-2 px-2.5 text-[var(--text-primary)]">
                        {locale === 'en' ? s.servesReportEn : s.servesReportVi}
                      </td>
                      <td className="py-2 px-2.5 font-mono-tech text-[10.5px]">
                        <span
                          className={
                            s.valueTier === 'MERGE_CANDIDATE'
                              ? 'text-[var(--status-warn)] font-bold'
                              : 'text-[var(--status-ok)]'
                          }
                        >
                          {s.valueTier}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
