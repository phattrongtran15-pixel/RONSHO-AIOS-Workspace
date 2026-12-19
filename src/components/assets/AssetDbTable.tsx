import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import {
  shortHash,
  type SelectedAssetDetail,
  type UnifiedDbAsset,
} from './unifiedAssetTypes';
import {
  CANONICAL_PLACEMENT_META,
  FILE_FORMAT_META,
  FUNCTIONAL_ROLE_META,
  HEALTH_STATUS_META,
  classifyAssetHealth,
  classifyCanonicalPlacement,
  classifyFileFormat,
  classifyFunctionalRole,
  countActiveExclusionGroups,
  criticalityShortBadge,
  extractB09Target,
  hasValidSha256,
  type AssetExclusionFilter,
} from './assetGovernanceUtils';

interface Props {
  filtered: UnifiedDbAsset[];
  totalDb: number;
  criteria: AssetExclusionFilter;
  onResetFilters: () => void;
  onSelectDetail: (d: SelectedAssetDetail) => void;
}

const PAGE_SIZE = 50;
const MONO = { fontFamily: 'var(--font-mono)' };

const TONE_CLASS: Record<'forest' | 'amber' | 'rust' | 'slate', string> = {
  forest: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  rust: 'text-red-600 dark:text-red-400',
  slate: 'text-[var(--text-secondary)]',
};

const CRIT_CLASS: Record<'rust' | 'amber' | 'slate', string> = {
  rust: 'border-red-500/45 bg-red-500/12 text-red-600 dark:text-red-400',
  amber: 'border-amber-500/45 bg-amber-500/12 text-amber-600 dark:text-amber-400',
  slate: 'border-[var(--border-hairline)] bg-transparent text-[var(--text-muted)]',
};

export const AssetDbTable: React.FC<Props> = ({
  filtered,
  totalDb,
  criteria,
  onResetFilters,
  onSelectDetail,
}) => {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [criteria]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const curPage = Math.min(page, totalPages);
  const startIdx = filtered.length === 0 ? 0 : (curPage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(curPage * PAGE_SIZE, filtered.length);
  const slice = useMemo(
    () => filtered.slice((curPage - 1) * PAGE_SIZE, curPage * PAGE_SIZE),
    [filtered, curPage]
  );

  const hasAnyFilter =
    countActiveExclusionGroups(criteria) > 0 || criteria.search.trim().length > 0;

  const openDetail = (a: UnifiedDbAsset) => {
    const health = classifyAssetHealth(a);
    const healthMeta = HEALTH_STATUS_META[health];
    const placeBucket = classifyCanonicalPlacement(a.placement_status);
    const placeMeta = CANONICAL_PLACEMENT_META[placeBucket];
    const roleMeta = FUNCTIONAL_ROLE_META[classifyFunctionalRole(a)];
    const fmtMeta = FILE_FORMAT_META[classifyFileFormat(a)];

    onSelectDetail({
      kind: 'DB_ASSET',
      id: a.asset_id,
      title: a.name_vi || a.asset_id,
      subtitle: a.name_en && a.name_en !== a.name_vi ? a.name_en : a.domain,
      statusLabel: `${healthMeta.label} · ${placeMeta.short}`,
      statusTone: health === 'ERROR' ? 'rust' : health === 'OPERATIONAL' ? 'forest' : 'slate',
      fields: [
        { label: 'Trạng thái tổng hợp', value: `${healthMeta.label} (${a.state})`, mono: true },
        { label: 'Mức trọng yếu', value: a.criticality, mono: true },
        { label: 'Công năng (MECE)', value: `${roleMeta.label} (${a.asset_type} / ${a.category_l1})`, mono: true },
        { label: 'Định dạng tệp', value: fmtMeta.label, mono: true },
        { label: 'Miền quản trị', value: a.domain, mono: true },
        { label: 'Phân vùng lưu trữ', value: a.storage_zone, mono: true },
        { label: 'Đường dẫn', value: a.location_endpoint, mono: true },
        { label: 'Vị trí B09', value: `${placeMeta.label} (${a.placement_status})`, mono: true },
        { label: 'Đích đề xuất B09', value: extractB09Target(a.placement_guidance), mono: true },
        { label: 'Hướng dẫn B09 đầy đủ', value: a.placement_guidance },
        {
          label: 'SHA-256',
          value: hasValidSha256(a.evidence_hash) ? a.evidence_hash : 'Thiếu mã băm SHA-256',
          mono: true,
        },
        { label: 'Chủ sở hữu', value: a.owner_raci, mono: true },
        { label: 'Cập nhật', value: a.updated_at, mono: true },
      ],
    });
  };

  return (
    <div className="flex flex-col gap-2.5">
      {/* DATA TABLE — ZERO EXPOSED CHIP WALL ABOVE THE TABLE */}
      <div className="h-[460px] overflow-auto border border-[var(--border-hairline)] rounded-md">
        <table className="w-full text-left border-collapse text-[12px]">
          <thead
            className="sticky top-0 z-10 bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[10.5px] font-semibold text-[var(--text-secondary)]"
            style={MONO}
          >
            <tr>
              <th className="py-2.5 px-3 whitespace-nowrap">Mã & Mức độ</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Tên & Miền quản trị</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Trạng thái</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Công năng & Định dạng</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Quy hoạch B09 & Đích đề xuất</th>
              <th className="py-2.5 px-3 whitespace-nowrap">SHA-256</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {slice.map((a) => {
              const health = classifyAssetHealth(a);
              const healthMeta = HEALTH_STATUS_META[health];
              const crit = criticalityShortBadge(a.criticality);
              const placeBucket = classifyCanonicalPlacement(a.placement_status);
              const placeMeta = CANONICAL_PLACEMENT_META[placeBucket];
              const roleMeta = FUNCTIONAL_ROLE_META[classifyFunctionalRole(a)];
              const fmtMeta = FILE_FORMAT_META[classifyFileFormat(a)];
              const b09Target = extractB09Target(a.placement_guidance);
              const hashed = hasValidSha256(a.evidence_hash);

              return (
                <tr
                  key={a.asset_id}
                  tabIndex={0}
                  onClick={() => openDetail(a)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openDetail(a);
                    }
                  }}
                  className="hover:bg-[var(--bg-hover)] focus-visible:outline-none focus-visible:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                >
                  <td className="py-2 px-3 whitespace-nowrap align-top">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="text-[11px] font-semibold text-[var(--accent-kicker)]"
                        style={MONO}
                      >
                        {a.asset_id}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-sm border text-[9.5px] font-semibold ${CRIT_CLASS[crit.tone]}`}
                        style={MONO}
                        title={a.criticality}
                      >
                        {crit.code}
                      </span>
                    </div>
                  </td>

                  <td className="py-2 px-3 max-w-[290px] align-top">
                    <div
                      className="font-medium text-[var(--text-primary)] truncate"
                      title={a.name_vi}
                    >
                      {a.name_vi}
                    </div>
                    <div
                      className="text-[10.5px] text-[var(--text-muted)] truncate"
                      style={MONO}
                    >
                      {a.domain} · {a.storage_zone}
                    </div>
                  </td>

                  <td className="py-2 px-3 whitespace-nowrap align-top">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${TONE_CLASS[healthMeta.tone]}`}
                    >
                      {health === 'ERROR' ? (
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      ) : health === 'REVIEW' ? (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{healthMeta.label}</span>
                    </span>
                  </td>

                  <td className="py-2 px-3 whitespace-nowrap align-top">
                    <span className="text-[11px] text-[var(--text-primary)]" style={MONO}>
                      {roleMeta.label}
                    </span>
                    <div className="text-[10px] text-[var(--text-muted)]" style={MONO}>
                      {fmtMeta.label}
                    </div>
                  </td>

                  <td className="py-2 px-3 max-w-[260px] align-top">
                    <div
                      className={`text-[11px] font-semibold ${TONE_CLASS[placeMeta.tone]}`}
                      style={MONO}
                    >
                      {placeMeta.short}
                    </div>
                    <div
                      className="text-[10.5px] text-[var(--text-secondary)] truncate"
                      style={MONO}
                      title={a.placement_guidance || b09Target}
                    >
                      {placeBucket === 'MISPLACED' ? `→ ${b09Target}` : b09Target}
                    </div>
                  </td>

                  <td className="py-2 px-3 whitespace-nowrap align-top" style={MONO}>
                    {hashed ? (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {shortHash(a.evidence_hash)}
                      </span>
                    ) : (
                      <span className="text-[10.5px] font-semibold text-amber-600 dark:text-amber-400">
                        Thiếu SHA-256
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}

            {slice.length === 0 && (
              <tr>
                <td colSpan={6} className="py-14 text-center">
                  <div className="text-[12.5px] text-[var(--text-muted)]">
                    Không có tài sản nào khớp bộ lọc hiện tại.
                  </div>
                  {hasAnyFilter && (
                    <button
                      type="button"
                      onClick={onResetFilters}
                      className="mt-2.5 h-8 px-3 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Tích lại toàn bộ bộ lọc</span>
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* TABLE FOOTER: MATCH COUNT + PAGINATION */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--text-secondary)] tabular-nums"
        style={MONO}
      >
        <span>
          Hiển thị{' '}
          <strong className="text-[var(--text-primary)]">
            {startIdx.toLocaleString()}–{endIdx.toLocaleString()}
          </strong>{' '}
          trong{' '}
          <strong className="text-[var(--text-primary)]">
            {filtered.length.toLocaleString()}
          </strong>{' '}
          khớp lọc (tổng {totalDb.toLocaleString()} tài sản AIOS.db)
        </span>

        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            disabled={curPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="h-7 px-2.5 rounded-sm border border-[var(--border-hairline)] hover:border-[var(--border-strong)] disabled:opacity-35 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-3 h-3" />
            <span>Trước</span>
          </button>
          <span className="px-1.5 whitespace-nowrap text-[var(--text-primary)]">
            {curPage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={curPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="h-7 px-2.5 rounded-sm border border-[var(--border-hairline)] hover:border-[var(--border-strong)] disabled:opacity-35 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Sau</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
