import React from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type {
  HealthRadarTab,
  SystemHealthDiagnosis,
  SystemHealthLayerRow,
} from './systemHealthModel';

interface SystemHealthOverviewMatrixProps {
  layers: SystemHealthLayerRow[];
  diagnosis: SystemHealthDiagnosis;
  activeTab: HealthRadarTab;
  onSelectTab: (tab: HealthRadarTab) => void;
}

const TONE_BAR_FILL: Record<SystemHealthLayerRow['statusTone'], string> = {
  nominal: 'bg-[var(--status-ok)]',
  warning: 'bg-[var(--status-warn)]',
  critical: 'bg-[var(--status-danger)]',
  simulated: 'bg-[var(--text-muted)]/45',
};

const TONE_TEXT: Record<SystemHealthLayerRow['statusTone'], string> = {
  nominal: 'text-[var(--status-ok)]',
  warning: 'text-[var(--status-warn)]',
  critical: 'text-[var(--status-danger)]',
  simulated: 'text-[var(--text-muted)]',
};

const TONE_LABEL: Record<SystemHealthLayerRow['statusTone'], string> = {
  nominal: 'Ổn định',
  warning: 'Cảnh báo',
  critical: 'Có lỗi',
  simulated: 'Mô phỏng',
};

export const SystemHealthOverviewMatrix: React.FC<SystemHealthOverviewMatrixProps> = ({
  layers,
  diagnosis,
  activeTab,
  onSelectTab,
}) => {
  const verdictTone =
    diagnosis.verdict === 'CRITICAL'
      ? {
          text: 'text-[var(--status-danger)]',
          border: 'border-[var(--status-danger)]/35',
          icon: <ShieldAlert className="w-4 h-4 text-[var(--status-danger)] shrink-0" />,
        }
      : diagnosis.verdict === 'WARNING'
        ? {
            text: 'text-[var(--status-warn)]',
            border: 'border-[var(--status-warn)]/35',
            icon: <AlertTriangle className="w-4 h-4 text-[var(--status-warn)] shrink-0" />,
          }
        : {
            text: 'text-[var(--status-ok)]',
            border: 'border-[var(--status-ok)]/35',
            icon: <CheckCircle2 className="w-4 h-4 text-[var(--status-ok)] shrink-0" />,
          };

  return (
    <div
      data-testid="system-health-overview-matrix"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
    >
      {/* LEFT (7 cols): Standardized 4-Layer Stability Matrix (Same 0-100% Scale) */}
      <div className="lg:col-span-7 flex flex-col justify-between">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
          <div>
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              Độ ổn định theo 4 Lớp Sức khỏe Hệ thống
            </h2>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Quy chuẩn cùng một thước đo % ổn định (0–100%) trên từng lớp độc lập · Bấm vào từng lớp để xem chi tiết
            </p>
          </div>
          <div className="font-mono-tech text-[11.5px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
            Trung bình lớp đo thật:{' '}
            <strong className="text-[var(--text-primary)]">
              {diagnosis.overallLivePct != null ? `${diagnosis.overallLivePct}%` : '—'}
            </strong>
          </div>
        </div>

        <div className="mt-2.5 space-y-2">
          {layers.map((layer) => {
            const isActive = activeTab === layer.targetTab;
            const barWidth = layer.stabilityPct != null ? `${layer.stabilityPct}%` : '100%';
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => onSelectTab(layer.targetTab)}
                className={`w-full text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[var(--accent-primary)]/60 bg-[var(--bg-canvas)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 hover:bg-[var(--bg-hover)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                      {layer.label}
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                    <span className={`font-mono-tech text-[10.5px] font-semibold shrink-0 ${TONE_TEXT[layer.statusTone]}`}>
                      {TONE_LABEL[layer.statusTone]}
                    </span>
                  </div>
                  <div className="font-mono-tech text-[12px] font-bold tabular-nums text-[var(--text-primary)] shrink-0">
                    {layer.stabilityPct != null ? `${layer.stabilityPct}%` : 'Mô phỏng'}
                  </div>
                </div>

                {/* Normalized 0-100% horizontal stability bar */}
                <div className="mt-1.5 h-2 w-full rounded-sm bg-[var(--bg-surface)] overflow-hidden border border-[var(--border-hairline)]/60">
                  <div
                    className={`h-full transition-all duration-300 ${TONE_BAR_FILL[layer.statusTone]} ${
                      layer.statusTone === 'simulated' ? 'opacity-60' : ''
                    }`}
                    style={{ width: barWidth }}
                  />
                </div>

                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                  <span className="truncate">{layer.summaryText}</span>
                  <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)] shrink-0 whitespace-nowrap">
                    Mở tab ↗
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT (5 cols): Diagnostic Verdict & Prioritized Action Plan */}
      <div
        className={`lg:col-span-5 rounded-lg border ${verdictTone.border} bg-[var(--bg-canvas)] p-3 flex flex-col justify-between`}
        data-testid="system-health-diagnosis-panel"
      >
        <div>
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-2 min-w-0">
              {verdictTone.icon}
              <span className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                Kết luận Chẩn đoán &amp; Hành động
              </span>
            </div>
            <span className={`font-mono-tech text-[11px] font-bold shrink-0 whitespace-nowrap ${verdictTone.text}`}>
              {diagnosis.verdictLabel}
            </span>
          </div>

          <div className="mt-2.5 space-y-1">
            <div className="text-[12.5px] font-semibold text-[var(--text-primary)] leading-snug">
              {diagnosis.headline}
            </div>
            <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
              {diagnosis.summary}
            </p>
          </div>

          {/* Action Checklist */}
          <div className="mt-3 space-y-1.5">
            {diagnosis.actions.length === 0 ? (
              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-[11.5px] text-[var(--text-secondary)] flex items-center gap-2">
                <Info className="w-3.5 h-3.5 text-[var(--status-ok)] shrink-0" />
                <span>Không có hạng mục khẩn cấp cần can thiệp. Tiếp tục duy trì giám sát định kỳ.</span>
              </div>
            ) : (
              diagnosis.actions.slice(0, 4).map((act, idx) => {
                const priColor =
                  act.priority === 'P0'
                    ? 'text-[var(--status-danger)]'
                    : act.priority === 'P1'
                      ? 'text-[var(--accent-kicker)]'
                      : 'text-[var(--status-warn)]';
                return (
                  <div
                    key={act.id}
                    className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11.5px]">
                        <span className={`font-mono-tech text-[10.5px] font-bold shrink-0 ${priColor}`}>
                          {idx + 1}. {act.priority}
                        </span>
                        <span className="font-medium text-[var(--text-primary)] truncate" title={act.title}>
                          {act.title}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5" title={act.detail}>
                        {act.detail}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectTab(act.targetTab)}
                      className="h-7 px-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      <span>{act.ctaLabel}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
