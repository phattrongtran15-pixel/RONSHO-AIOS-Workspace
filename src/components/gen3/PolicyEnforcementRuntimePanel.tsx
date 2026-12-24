import React, { useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useControlCenter } from '../../state/ControlCenterContext';
import { RSIcon } from '../icons/RSIcon';
import {
  INITIAL_POLICY_AI_RECORDS,
  POLICY_LINE_POINTS,
  findNonAdjacentRepeatedFiles,
  type PolicyAiRecord,
  type PolicyDotColor,
  type PolicyLinePointSpec,
} from './policyRuntimeModel';

interface PolicyEnforcementRuntimePanelProps {
  compact?: boolean;
}

const DOT_COLOR_CLASS: Record<PolicyDotColor, string> = {
  GREEN: 'bg-[var(--status-ok)]',
  YELLOW: 'bg-[var(--status-warn)]',
  RED: 'bg-[var(--status-danger)]',
  GRAY: 'bg-[var(--text-muted)]',
};

const CELL_BG_CLASS: Record<PolicyDotColor, string> = {
  GREEN: 'bg-[var(--status-ok-bg)]/45 border-[var(--status-ok)]/30',
  YELLOW: 'bg-[var(--status-warn-bg)]/45 border-[var(--status-warn)]/30',
  RED: 'bg-[var(--status-danger-bg)]/55 border-[var(--status-danger)]/40',
  GRAY: 'bg-[var(--bg-canvas)] border-[var(--border-hairline)]',
};

export const PolicyEnforcementRuntimePanel: React.FC<PolicyEnforcementRuntimePanelProps> = ({
  compact = false,
}) => {
  const { locale, bi } = useI18n();
  const { refreshSnapshot, isRefreshing } = useControlCenter();
  const [viewMode, setViewMode] = useState<'STACK_3' | 'DOTS_ONLY'>('STACK_3');
  const [selectedPoint, setSelectedPoint] = useState<PolicyLinePointSpec['id'] | 'ALL'>('ALL');
  const [homeFilter, setHomeFilter] = useState<string>('ALL');
  const [laneFilter, setLaneFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [hoveredFile, setHoveredFile] = useState<string | null>(null);

  const records = INITIAL_POLICY_AI_RECORDS;

  const stats = useMemo(() => {
    let totalReq = 0;
    let greenCnt = 0;
    let redCnt = 0;
    let repeatActors = 0;
    let quotaSum = 0;
    for (const r of records) {
      quotaSum += r.quotaPct;
      if (findNonAdjacentRepeatedFiles(r).length > 0) repeatActors += 1;
      for (const lp of POLICY_LINE_POINTS) {
        const c = r.points[lp.id].color;
        if (c !== 'GRAY') {
          totalReq += 1;
          if (c === 'GREEN') greenCnt += 1;
          if (c === 'RED') redCnt += 1;
        }
      }
    }
    const pct = totalReq > 0 ? Math.round((greenCnt / totalReq) * 100) : 0;
    const avgQ = records.length > 0 ? Math.round(quotaSum / records.length) : 0;
    return { totalReq, greenCnt, redCnt, repeatActors, pct, avgQ };
  }, [records]);

  const pointRedCounts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const lp of POLICY_LINE_POINTS) {
      out[lp.id] = records.filter((r) => r.points[lp.id].color === 'RED').length;
    }
    return out;
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r: PolicyAiRecord) => {
      if (homeFilter !== 'ALL' && r.home !== homeFilter) return false;
      if (laneFilter !== 'ALL' && r.lane !== laneFilter) return false;
      if (selectedPoint !== 'ALL' && r.points[selectedPoint].color === 'GREEN') return false;
      if (!q) return true;
      const hay = `${r.idAi} ${r.shortPlatform} ${Object.values(r.points)
        .map((p) => `${p.mech} ${p.file}`)
        .join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [records, homeFilter, laneFilter, selectedPoint, search]);

  const findings = useMemo(() => {
    const items: Array<{ id: string; ai: string; kind: 'RED' | 'REPEAT'; detail: string }> = [];
    for (const r of records) {
      for (const lp of POLICY_LINE_POINTS) {
        const c = r.points[lp.id];
        if (c.color === 'RED') {
          items.push({
            id: `${r.id}-${lp.id}`,
            ai: `${r.idAi} (${r.shortPlatform})`,
            kind: 'RED',
            detail: `#${lp.num} ${locale === 'en' ? lp.nameEn : lp.nameVi}: ${c.mech} · ${c.quota}`,
          });
        }
      }
      for (const hit of findNonAdjacentRepeatedFiles(r)) {
        items.push({
          id: `${r.id}-rep-${hit.file}`,
          ai: `${r.idAi} (${r.shortPlatform})`,
          kind: 'REPEAT',
          detail: `${hit.file} repeated at ${hit.pointIds.join(', ')}`,
        });
      }
    }
    return items;
  }, [records, locale]);

  return (
    <section
      data-testid="policy-enforcement-runtime-panel"
      className="rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <RSIcon name="governance/eight-gate" size={16} state="active" />
            <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
              {bi(
                'Runtime Giám Sát Cơ Chế Áp Lên AI (Đường Thẳng 9 Điểm)',
                'AI Policy Enforcement Runtime (9-Point Turn Line)'
              )}
            </h2>
          </div>
          <p className="text-[11.5px] text-[var(--text-secondary)]">
            {bi(
              'Theo dõi 9 chốt bắt buộc theo từng lượt của ChatGPT, Gemini, Claude, Antigravity & CLI (3 dòng: Cơ chế · Tệp · Quota).',
              'Monitors 9 mandatory per-turn checkpoints across ChatGPT, Gemini, Claude, Antigravity & CLI (3 rows: Mechanism · File · Quota).'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshSnapshot()}
          disabled={isRefreshing}
          className="h-8 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{bi('Làm mới', 'Refresh')}</span>
        </button>
      </header>

      <div className="p-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-[var(--text-primary)]">
            {bi(
              'Trục chuẩn 1 lượt AI (bấm điểm bất kỳ để lọc AI đang thiếu/lỗi điểm đó):',
              'Standard 9-Point Turn Axis (click any point to filter missing/failing actors):'
            )}
          </span>
          {selectedPoint !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedPoint('ALL')}
              className="font-mono-tech text-[10.5px] text-[var(--accent-kicker)] hover:underline cursor-pointer"
            >
              {bi('Hiện đủ 9 điểm', 'Show All 9 Points')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5" data-testid="policy-9-point-rail">
          {POLICY_LINE_POINTS.map((lp) => {
            const reds = pointRedCounts[lp.id] || 0;
            const active = selectedPoint === lp.id;
            return (
              <button
                key={lp.id}
                type="button"
                data-testid={`policy-point-btn-${lp.id}`}
                onClick={() => setSelectedPoint(active ? 'ALL' : lp.id)}
                className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-mono-tech text-[10px]">
                  <span className="font-bold text-[var(--text-primary)]">#{lp.num}</span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      reds > 0 ? 'bg-[var(--status-danger)]' : 'bg-[var(--status-ok)]'
                    }`}
                  />
                </div>
                <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate mt-0.5">
                  {locale === 'en' ? lp.nameEn : lp.nameVi}
                </div>
                <div className="font-mono-tech text-[9.5px] text-[var(--text-muted)]">
                  {reds > 0 ? `${reds} ${bi('lỗi', 'gaps')}` : 'OK'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <div className="font-mono-tech text-[10px] text-[var(--text-muted)] uppercase">Green Checkpoints</div>
          <div className="font-mono-tech text-[18px] font-bold text-[var(--status-ok)]">
            {stats.greenCnt}/{stats.totalReq} ({stats.pct}%)
          </div>
        </div>
        <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <div className="font-mono-tech text-[10px] text-[var(--text-muted)] uppercase">Red Gaps</div>
          <div className="font-mono-tech text-[18px] font-bold text-[var(--status-danger)]">{stats.redCnt}</div>
        </div>
        <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <div className="font-mono-tech text-[10px] text-[var(--text-muted)] uppercase">Repeated File Actors</div>
          <div className="font-mono-tech text-[18px] font-bold text-[var(--status-warn)]">{stats.repeatActors} AI</div>
        </div>
        <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <div className="font-mono-tech text-[10px] text-[var(--text-muted)] uppercase">Avg Quota / Turn</div>
          <div className="font-mono-tech text-[18px] font-bold text-[var(--text-primary)]">{stats.avgQ}%</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 gap-0.5">
          <button
            type="button"
            onClick={() => setViewMode('STACK_3')}
            className={`h-7 px-2.5 rounded text-[11px] font-semibold cursor-pointer ${
              viewMode === 'STACK_3'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {bi('Đường thẳng + 3 Dòng', 'Line + 3 Rows')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('DOTS_ONLY')}
            className={`h-7 px-2.5 rounded text-[11px] font-semibold cursor-pointer ${
              viewMode === 'DOTS_ONLY'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {bi('Chỉ Chấm Màu', 'Status Dots')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={bi('Tìm AI, hook, tên tệp...', 'Search AI, hook, file...')}
              className="h-8 pl-7 pr-2.5 w-44 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px]"
            />
          </div>
          <select
            aria-label="Filter Platform"
            value={homeFilter}
            onChange={(e) => setHomeFilter(e.target.value)}
            className="h-8 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px]"
          >
            <option value="ALL">{bi('Mọi nền tảng', 'All Platforms')}</option>
            <option value="ANTIGRAVITY">Antigravity IDE</option>
            <option value="CHATGPT_WEB">ChatGPT Web</option>
            <option value="GEMINI_WEB">Gemini Web</option>
            <option value="CLAUDE_CODE">Claude Code</option>
            <option value="CODEX_CLI">Codex CLI</option>
            <option value="KILO_CLI">Kilo CLI</option>
            <option value="GOOSE_CLI">Goose CLI</option>
          </select>
          <select
            aria-label="Filter Lane"
            value={laneFilter}
            onChange={(e) => setLaneFilter(e.target.value)}
            className="h-8 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px]"
          >
            <option value="ALL">{bi('Mọi làn', 'All Lanes')}</option>
            <option value="E3_WORK">E3_WORK</option>
            <option value="E1_LIGHT">E1_LIGHT</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
        <table className="w-full min-w-[980px] text-left border-collapse text-[11px]">
          <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="py-2 px-2.5 w-36">AI Actor</th>
              {POLICY_LINE_POINTS.map((lp) => (
                <th key={lp.id} className="py-2 px-2">
                  #{lp.num} {lp.nameEn}
                </th>
              ))}
              <th className="py-2 px-2 text-right w-20">Quota</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            {filtered.map((rec) => (
              <tr key={rec.id} className="hover:bg-[var(--bg-hover)]/40 align-top">
                <td className="py-2 px-2.5">
                  <div className="font-mono-tech font-bold text-[var(--text-primary)]">{rec.idAi}</div>
                  <div className="text-[10.5px] text-[var(--text-secondary)]">{rec.shortPlatform}</div>
                  <div className="font-mono-tech text-[9.5px] text-[var(--text-muted)]">{rec.lane}</div>
                </td>
                {POLICY_LINE_POINTS.map((lp) => {
                  const cell = rec.points[lp.id];
                  const isFileHovered = hoveredFile && cell.file === hoveredFile;
                  return (
                    <td
                      key={lp.id}
                      onMouseEnter={() => cell.file !== '—' && setHoveredFile(cell.file)}
                      onMouseLeave={() => setHoveredFile(null)}
                      className={`p-1.5 border-l border-[var(--border-hairline)] ${
                        isFileHovered ? 'ring-1 ring-[var(--accent-primary)]' : ''
                      }`}
                    >
                      <div className={`p-1.5 rounded border space-y-0.5 ${CELL_BG_CLASS[cell.color]}`}>
                        <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${DOT_COLOR_CLASS[cell.color]}`} />
                          <span className="truncate">{cell.color}</span>
                        </div>
                        {viewMode === 'STACK_3' && (
                          <>
                            <div className="text-[10px] text-[var(--text-secondary)] truncate" title={cell.mech}>
                              1. {cell.mech}
                            </div>
                            <div className="font-mono-tech text-[9.5px] text-[var(--accent-kicker)] truncate" title={cell.file}>
                              2. {cell.file}
                            </div>
                            <div className="font-mono-tech text-[9.5px] text-[var(--text-muted)] truncate">
                              3. {cell.quota}
                            </div>
                          </>
                        )}
                      </div>
                    </td>
                  );
                })}
                <td className="py-2 px-2.5 text-right font-mono-tech font-bold text-[var(--text-primary)]">
                  {rec.quotaPct}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!compact && findings.length > 0 && (
        <div className="p-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] space-y-1.5">
          <div className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--text-muted)]">
            {bi('Điểm hở & Tệp lặp cần xử lý', 'Policy Gaps & Repeated Files')} ({findings.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px]">
            {findings.slice(0, 8).map((f) => (
              <div
                key={f.id}
                className="px-2.5 py-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-2"
              >
                <span className="font-semibold text-[var(--text-primary)] truncate">{f.ai}</span>
                <span className="font-mono-tech text-[10px] text-[var(--text-secondary)] truncate">{f.detail}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
