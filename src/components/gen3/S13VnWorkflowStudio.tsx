import React, { useState } from 'react';
import { ArrowRight, BookmarkCheck, Play } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { RSIcon } from '../icons/RSIcon';
import {
  DEFAULT_VN_WORKFLOW_PROMPT,
  compileVietnameseTo3StepDag,
  runIsolatedDryRunGp04,
  saveAndExecuteWorkflowWfr,
  type Compiled3StepDag,
  type DryRunGp04Result,
  type WorkflowReceiptWfr,
} from './s13WorkflowHelpers';

const WFR_LEDGER_KEY = 'ronsho_s13_wfr_ledger_v1';

export const S13VnWorkflowStudio: React.FC = () => {
  const { bi } = useI18n();
  const [vnPrompt, setVnPrompt] = useState(DEFAULT_VN_WORKFLOW_PROMPT);
  const [dag, setDag] = useState<Compiled3StepDag>(() =>
    compileVietnameseTo3StepDag(DEFAULT_VN_WORKFLOW_PROMPT)
  );
  const [sampleData, setSampleData] = useState('VT-01,Cảm biến,3,10\nVT-02,Nguồn 24V,12,8');
  const [dryRunResult, setDryRunResult] = useState<DryRunGp04Result | null>(null);
  const [templateName, setTemplateName] = useState('Kiểm tra Thiếu Hàng');
  const [ledger, setLedger] = useState<WorkflowReceiptWfr[]>(() => {
    try {
      const raw = localStorage.getItem(WFR_LEDGER_KEY);
      return raw ? (JSON.parse(raw) as WorkflowReceiptWfr[]) : [];
    } catch {
      return [];
    }
  });
  const [runningDry, setRunningDry] = useState(false);
  const [runningWfr, setRunningWfr] = useState(false);

  const handleCompile = () => {
    setDag(compileVietnameseTo3StepDag(vnPrompt));
  };

  const handleDryRun = async () => {
    setRunningDry(true);
    try {
      const res = await runIsolatedDryRunGp04(dag, sampleData);
      setDryRunResult(res);
    } finally {
      setRunningDry(false);
    }
  };

  const handleSaveAndRunWfr = async () => {
    setRunningWfr(true);
    try {
      const receipt = await saveAndExecuteWorkflowWfr(templateName, dag);
      const next = [receipt, ...ledger].slice(0, 20);
      setLedger(next);
      localStorage.setItem(WFR_LEDGER_KEY, JSON.stringify(next));
    } finally {
      setRunningWfr(false);
    }
  };

  return (
    <section
      data-testid="s13-vn-workflow-studio"
      className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <RSIcon name="orchestration/pipeline" size={16} state="idle" />
          <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
            {bi('Xưởng Dựng Luồng -> DAG 3 Trạm', 'Workflow -> 3-Step DAG Studio')}
          </h2>
        </div>
        <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          {dag.scheduleLabel}
        </span>
      </header>

      <div className="space-y-2">
        <label className="block text-[12px] font-semibold text-[var(--text-secondary)]">
          {bi('Mô tả quy trình tự động:', 'Describe automated workflow:')}
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            data-testid="s13-vn-prompt-input"
            value={vnPrompt}
            onChange={(e) => setVnPrompt(e.target.value)}
            className="flex-1 min-w-[220px] h-9 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[13px]"
          />
          <button
            type="button"
            data-testid="s13-compile-dag-btn"
            onClick={handleCompile}
            className="h-9 px-3.5 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12.5px] font-semibold cursor-pointer"
          >
            {bi('Biên dịch DAG', 'Compile DAG')}
          </button>
        </div>
      </div>

      <div
        data-testid="s13-dag-diagram"
        className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch"
      >
        {dag.stations.map((st, idx) => (
          <div
            key={st.stationId}
            data-testid={`s13-dag-station-${st.stepNumber}`}
            className="p-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] flex flex-col justify-between gap-2"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10.5px] font-bold text-[var(--accent-primary)]">
                  {st.stationId}
                </span>
                {idx < 2 && <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
              </div>
              <div className="text-[13px] font-bold text-[var(--text-primary)]">{st.title}</div>
              <div className="text-[12px] text-[var(--text-secondary)]">{st.actionSummary}</div>
            </div>
            <div className="pt-2 border-t border-[var(--border-hairline)] font-mono-tech text-[10.5px] space-y-1">
              <div>
                <span className="text-[var(--text-muted)]">{bi('Đầu vào', 'Input')}:</span> {st.inputSpec}
              </div>
              <div>
                <span className="text-[var(--text-muted)]">{bi('Đầu ra', 'Output')}:</span>{' '}
                <span className="text-[var(--status-ok)]">{st.outputSpec}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[12px] font-semibold text-[var(--text-primary)]">
            {bi('Chạy thử cô lập (GP-04)', 'Isolated Dry-Run (GP-04)')}
          </div>
          <button
            type="button"
            data-testid="s13-dry-run-btn"
            disabled={runningDry}
            onClick={() => void handleDryRun()}
            className="h-8 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 text-[var(--status-info)]" />
            <span>{runningDry ? bi('Đang chạy...', 'Running...') : bi('Chạy thử GP-04', 'Run GP-04 Dry-Run')}</span>
          </button>
        </div>
        <textarea
          value={sampleData}
          onChange={(e) => setSampleData(e.target.value)}
          rows={2}
          aria-label="Dữ liệu mẫu Dry-Run"
          className="w-full p-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono-tech text-[11.5px]"
        />
        {dryRunResult && (
          <div
            data-testid="s13-dry-run-log"
            className="p-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono-tech text-[11px] space-y-1"
          >
            <div className="text-[var(--status-ok)] font-bold">
              GP-04 ISOLATED PASS · AIOS.db thật: {dryRunResult.aiosDbBytesChanged} byte thay đổi ({dryRunResult.latencyMs}ms)
            </div>
            {dryRunResult.stepLogs.map((line) => (
              <div key={line} className="text-[var(--text-secondary)]">
                {line}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            data-testid="s13-template-name-input"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            placeholder={bi('Tên mẫu quy trình...', 'Template name...')}
            className="flex-1 min-w-[200px] h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[12.5px]"
          />
          <button
            type="button"
            data-testid="s13-save-run-wfr-btn"
            disabled={runningWfr}
            onClick={() => void handleSaveAndRunWfr()}
            className="h-8 px-3 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>{runningWfr ? bi('Đang ghi WFR...', 'Saving WFR...') : bi('Lưu & Chạy WFR-*', 'Save & Run WFR-*')}</span>
          </button>
        </div>

        <div data-testid="s13-wfr-ledger" className="space-y-1.5">
          <div className="text-[11.5px] font-mono-tech font-bold text-[var(--text-muted)]">
            {bi('SỔ BIÊN LAI WFR-*', 'WFR-* RECEIPTS')} ({ledger.length})
          </div>
          {ledger.map((item) => (
            <div
              key={item.wfrId}
              data-testid="s13-wfr-row"
              className="p-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-mono-tech text-[11px] flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <RSIcon name="governance/gp07-shield" size={14} state="idle" />
                <strong className="text-[var(--text-primary)]">{item.wfrId}</strong>
                <span>{item.templateName}</span>
              </div>
              <div className="text-[var(--text-secondary)]">
                exit={item.exitCode} · {item.ranAtUtc} · {item.outputFile}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
