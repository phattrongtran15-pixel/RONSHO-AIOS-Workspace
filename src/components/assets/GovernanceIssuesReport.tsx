import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Info,
  ShieldAlert,
} from 'lucide-react';
import type {
  DomainDriftGroup,
  GovernanceIssueItem,
} from './assetGovernanceUtils';

interface Props {
  issues: GovernanceIssueItem[];
  domainDrifts: DomainDriftGroup[];
  onExecuteIssueAction: (issue: GovernanceIssueItem) => void;
  onFilterByDomain: (domainName: string) => void;
}

const MONO = { fontFamily: 'var(--font-mono)' };
const SERIF = { fontFamily: 'var(--font-display)' };

const SEVERITY_META: Record<
  GovernanceIssueItem['severity'],
  { label: string; textClass: string; icon: React.ReactNode }
> = {
  CRITICAL: {
    label: 'Nghiêm trọng',
    textClass: 'text-red-600 dark:text-red-400',
    icon: <ShieldAlert className="w-3.5 h-3.5 shrink-0" />,
  },
  WARNING: {
    label: 'Cảnh báo',
    textClass: 'text-amber-600 dark:text-amber-400',
    icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
  },
  MEDIUM: {
    label: 'Chuẩn hóa',
    textClass: 'text-sky-600 dark:text-sky-400',
    icon: <Info className="w-3.5 h-3.5 shrink-0" />,
  },
};

export const GovernanceIssuesReport: React.FC<Props> = ({
  issues,
  domainDrifts,
  onExecuteIssueAction,
  onFilterByDomain,
}) => {
  const [driftExpanded, setDriftExpanded] = useState(false);

  if (issues.length === 0) return null;

  return (
    <section
      aria-label="Báo cáo Vấn đề Quản trị Tài sản"
      data-testid="governance-issues-report"
      className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]" style={SERIF}>
            Báo cáo Vấn đề Quản trị & Lệch chuẩn
          </h2>
          <p className="text-[11.5px] text-[var(--text-secondary)]">
            Tổng hợp có cấu trúc các sai lệch ảnh hưởng tới 2 mục tiêu: Đặt đúng chỗ (B09) và Tính trọn vẹn Sản phẩm.
          </p>
        </div>
        <span className="text-[11px] text-[var(--text-muted)] tabular-nums" style={MONO}>
          {issues.length} hạng mục cần xử lý
        </span>
      </div>

      {/* Mobile Stacked Issue Cards (< md) */}
      <div className="md:hidden divide-y divide-[var(--border-hairline)]">
        {issues.map((iss) => {
          const sev = SEVERITY_META[iss.severity];
          const isDrift = iss.actionType === 'EXPAND_DRIFT';
          return (
            <div key={`mob-${iss.id}`} className="p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-[11px] font-bold text-[var(--accent-kicker)]">{iss.id}</span>
                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${sev.textClass}`}>
                  {sev.icon}
                  <span>{sev.label}</span>
                </span>
              </div>
              <div className="text-[12.5px] font-medium text-[var(--text-primary)]">{iss.title}</div>
              <div className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{iss.detail}</div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="font-mono-tech text-[10.5px] text-[var(--text-muted)]">
                  {iss.pillar} · {iss.affectedCount.toLocaleString()} {iss.affectedUnit}
                </span>
                {isDrift ? (
                  <button
                    type="button"
                    onClick={() => setDriftExpanded((v) => !v)}
                    className="min-h-[36px] px-2.5 rounded-sm border border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{driftExpanded ? 'Thu gọn' : 'Chi tiết nhóm'}</span>
                    {driftExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onExecuteIssueAction(iss)}
                    className="min-h-[36px] px-2.5 rounded-sm border border-[var(--border-strong)] text-[11px] font-medium text-[var(--accent-kicker)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{iss.actionType === 'VIEW_PRODUCTS' ? 'Xem Sản phẩm' : 'Lọc bảng'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Full Table (md+) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse text-[12px]">
          <thead
            className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[10.5px] font-semibold text-[var(--text-secondary)]"
            style={MONO}
          >
            <tr>
              <th className="py-2.5 px-4 whitespace-nowrap">Mã vấn đề</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Mức độ</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Trụ quản trị</th>
              <th className="py-2.5 px-3">Nội dung & Phạm vi ảnh hưởng</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Ảnh hưởng</th>
              <th className="py-2.5 px-4 text-right whitespace-nowrap">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {issues.map((iss) => {
              const sev = SEVERITY_META[iss.severity];
              const isDrift = iss.actionType === 'EXPAND_DRIFT';

              return (
                <React.Fragment key={iss.id}>
                  <tr className="hover:bg-[var(--bg-hover)]/60 transition-colors">
                    <td
                      className="py-2.5 px-4 text-[11px] font-semibold text-[var(--accent-kicker)] whitespace-nowrap align-top"
                      style={MONO}
                    >
                      {iss.id}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap align-top">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${sev.textClass}`}
                      >
                        {sev.icon}
                        <span>{sev.label}</span>
                      </span>
                    </td>
                    <td
                      className="py-2.5 px-3 whitespace-nowrap align-top text-[11px] text-[var(--text-secondary)]"
                      style={MONO}
                    >
                      {iss.pillar}
                    </td>
                    <td className="py-2.5 px-3 align-top">
                      <div className="font-medium text-[var(--text-primary)]">
                        {iss.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {iss.detail}
                      </div>
                    </td>
                    <td
                      className="py-2.5 px-3 text-right whitespace-nowrap align-top tabular-nums"
                      style={MONO}
                    >
                      <span className="font-semibold text-[var(--text-primary)]">
                        {iss.affectedCount.toLocaleString()}
                      </span>{' '}
                      <span className="text-[10.5px] text-[var(--text-muted)]">
                        {iss.affectedUnit}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap align-top">
                      {isDrift ? (
                        <button
                          type="button"
                          onClick={() => setDriftExpanded((v) => !v)}
                          aria-expanded={driftExpanded}
                          className="h-7 px-2.5 rounded-sm border border-[var(--border-strong)] bg-transparent hover:bg-[var(--bg-hover)] text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{driftExpanded ? 'Thu gọn' : 'Chi tiết nhóm'}</span>
                          {driftExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onExecuteIssueAction(iss)}
                          className="h-7 px-2.5 rounded-sm border border-[var(--border-strong)] bg-transparent hover:bg-[var(--bg-hover)] text-[11px] font-medium text-[var(--accent-kicker)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>
                            {iss.actionType === 'VIEW_PRODUCTS' ? 'Xem Sản phẩm' : 'Lọc bảng'}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>

                  {isDrift && driftExpanded && (
                    <tr className="bg-[var(--bg-canvas)]/70">
                      <td colSpan={6} className="px-4 py-3">
                        <div className="text-[11px] font-medium text-[var(--text-secondary)] mb-2">
                          Chi tiết {domainDrifts.length} nhóm miền đặt tên trùng mã tiền tố — bấm vào mã miền để lọc trực tiếp trên Sổ tài sản AIOS.db:
                        </div>
                        <div className="border border-[var(--border-hairline)] rounded-sm overflow-hidden">
                          <table className="w-full text-left border-collapse text-[11.5px]">
                            <thead
                              className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[10px] text-[var(--text-muted)]"
                              style={MONO}
                            >
                              <tr>
                                <th className="py-1.5 px-3">Tiền tố</th>
                                <th className="py-1.5 px-3">Các mã miền đang tồn tại song song</th>
                                <th className="py-1.5 px-3 text-right">Tổng ảnh hưởng</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-hairline)]">
                              {domainDrifts.map((grp) => (
                                <tr key={grp.prefix}>
                                  <td
                                    className="py-2 px-3 font-semibold text-[var(--accent-kicker)] whitespace-nowrap"
                                    style={MONO}
                                  >
                                    {grp.prefix}
                                  </td>
                                  <td className="py-2 px-3">
                                    <div className="flex flex-wrap items-center gap-2" style={MONO}>
                                      {grp.domains.map((dom, idx) => (
                                        <React.Fragment key={dom.name}>
                                          {idx > 0 && (
                                            <span className="text-[var(--text-muted)]">↔</span>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => onFilterByDomain(dom.name)}
                                            className="text-[11px] text-[var(--text-primary)] hover:text-[var(--accent-kicker)] hover:underline cursor-pointer"
                                          >
                                            {dom.name}{' '}
                                            <span className="text-[var(--text-muted)]">
                                              ({dom.count})
                                            </span>
                                          </button>
                                        </React.Fragment>
                                      ))}
                                    </div>
                                  </td>
                                  <td
                                    className="py-2 px-3 text-right tabular-nums text-[var(--text-secondary)] whitespace-nowrap"
                                    style={MONO}
                                  >
                                    {grp.totalAssets.toLocaleString()} mục
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
