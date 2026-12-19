import React, { useEffect, useRef } from 'react';
import { Check, Filter, RotateCcw, X } from 'lucide-react';
import {
  ALL_HEALTH_BUCKETS,
  CANONICAL_PLACEMENT_META,
  FILE_FORMAT_META,
  FUNCTIONAL_ROLE_META,
  HEALTH_STATUS_META,
  countActiveExclusionGroups,
  isolateOrRestore,
  toggleExclusion,
  type AssetExclusionFilter,
  type AssetHealthSummary,
  type CanonicalPlacementBucket,
  type FileFormatBucket,
  type FunctionalRoleBucket,
} from './assetGovernanceUtils';

interface DonutOption<K extends string> {
  key: K;
  label: string;
  count: number;
}

interface Props {
  open: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  criteria: AssetExclusionFilter;
  onChangeCriteria: (next: AssetExclusionFilter) => void;
  onReset: () => void;
  healthCounts: AssetHealthSummary;
  placementOptions: Array<DonutOption<CanonicalPlacementBucket>>;
  formatOptions: Array<DonutOption<FileFormatBucket>>;
  roleOptions: Array<DonutOption<FunctionalRoleBucket>>;
  domainOptions: Array<[string, number]>;
  matchedCount: number;
  totalCount: number;
}

const MONO = { fontFamily: 'var(--font-mono)' };

function CheckboxRow({
  checked,
  label,
  count,
  toneClass,
  strikeWhenUnchecked = true,
  onToggle,
  onIsolate,
}: {
  checked: boolean;
  label: string;
  count: number;
  toneClass?: string;
  strikeWhenUnchecked?: boolean;
  onToggle: () => void;
  onIsolate?: () => void;
}) {
  return (
    <div className="group flex items-center justify-between gap-1.5 px-2 py-1 rounded-sm hover:bg-[var(--bg-hover)] text-[11.5px]">
      <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="sr-only"
        />
        <span
          aria-hidden="true"
          className={`w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors ${
            checked
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
              : 'border-[var(--border-strong)] bg-[var(--bg-canvas)]'
          }`}
        >
          {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
        </span>
        <span
          className={`truncate ${
            checked
              ? toneClass ?? 'text-[var(--text-primary)]'
              : strikeWhenUnchecked
              ? 'text-[var(--text-muted)] line-through opacity-75'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          {label}
        </span>
      </label>

      <div className="flex items-center gap-1.5 shrink-0">
        {onIsolate && (
          <button
            type="button"
            onClick={onIsolate}
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[10px] text-[var(--accent-kicker)] hover:underline cursor-pointer transition-opacity"
            style={MONO}
          >
            Chỉ chọn
          </button>
        )}
        <span
          className="text-[10.5px] tabular-nums text-[var(--text-muted)]"
          style={MONO}
        >
          {count.toLocaleString()}
        </span>
      </div>
    </div>
  );
}

function GroupHeader({
  title,
  checkedCount,
  totalCount,
  onSelectAll,
  onClearAll,
}: {
  title: string;
  checkedCount: number;
  totalCount: number;
  onSelectAll: () => void;
  onClearAll: () => void;
}) {
  const isPartial = checkedCount < totalCount;
  return (
    <div className="flex items-center justify-between gap-2 px-2 pb-1 mb-1 border-b border-[var(--border-hairline)]">
      <span
        className="text-[10.5px] font-semibold text-[var(--text-secondary)]"
        style={MONO}
      >
        {title}{' '}
        <span className={isPartial ? 'text-[var(--accent-kicker)]' : 'text-[var(--text-muted)]'}>
          ({checkedCount}/{totalCount})
        </span>
      </span>
      <div className="flex items-center gap-2 text-[10px]" style={MONO}>
        {isPartial && (
          <button
            type="button"
            onClick={onSelectAll}
            className="text-[var(--accent-kicker)] hover:underline cursor-pointer"
          >
            Tích hết
          </button>
        )}
        {checkedCount > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Bỏ hết
          </button>
        )}
      </div>
    </div>
  );
}

export const AssetMultiFilterPopover: React.FC<Props> = ({
  open,
  onToggleOpen,
  onClose,
  criteria,
  onChangeCriteria,
  onReset,
  healthCounts,
  placementOptions,
  formatOptions,
  roleOptions,
  domainOptions,
  matchedCount,
  totalCount,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const activeGroups = countActiveExclusionGroups(criteria);
  const allPlacementKeys = placementOptions.map((o) => o.key);
  const allFormatKeys = formatOptions.map((o) => o.key);
  const allRoleKeys = roleOptions.map((o) => o.key);
  const allDomainKeys = domainOptions.map(([d]) => d);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        data-testid="asset-filter-trigger"
        onClick={onToggleOpen}
        className={`h-8 px-2.5 rounded-sm border text-[11.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
          activeGroups > 0 || open
            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--accent-kicker)]'
            : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
        }`}
      >
        <Filter className="w-3.5 h-3.5" />
        <span>Bộ lọc</span>
        {activeGroups > 0 && (
          <span
            className="px-1.5 py-0.2 rounded-sm bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[10px] font-semibold tabular-nums"
            style={MONO}
          >
            {activeGroups}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Bộ lọc đa chiều tài sản AIOS.db"
          className="absolute right-0 mt-1.5 w-[min(94vw,760px)] rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl z-40 overflow-hidden"
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 bg-[var(--bg-elevated)]">
            <div>
              <div className="text-[12px] font-semibold text-[var(--text-primary)]">
                Bộ lọc hiển thị (Mặc định tích hết — bỏ tích để ẩn khỏi báo cáo & bảng)
              </div>
              <div className="text-[10.5px] text-[var(--text-muted)]" style={MONO}>
                Biểu đồ tròn và kết luận máy tự tính lại ngay khi bỏ tích · Di chuột bấm "Chỉ chọn" để xem riêng 1 mục
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bộ lọc"
              className="w-7 h-7 rounded-sm inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 max-h-[430px] overflow-y-auto">
            {/* Column 1: Trạng thái + Quy hoạch vị trí B09 + Điều kiện nhanh */}
            <div className="space-y-3.5">
              <div>
                <GroupHeader
                  title="Trạng thái"
                  checkedCount={ALL_HEALTH_BUCKETS.length - criteria.excludedHealth.length}
                  totalCount={ALL_HEALTH_BUCKETS.length}
                  onSelectAll={() =>
                    onChangeCriteria({ ...criteria, excludedHealth: [] })
                  }
                  onClearAll={() =>
                    onChangeCriteria({ ...criteria, excludedHealth: [...ALL_HEALTH_BUCKETS] })
                  }
                />
                <div className="space-y-0.5">
                  {ALL_HEALTH_BUCKETS.map((st) => {
                    const checked = !criteria.excludedHealth.includes(st);
                    const toneClass =
                      st === 'ERROR'
                        ? 'text-red-600 dark:text-red-400 font-medium'
                        : st === 'REVIEW'
                        ? 'text-amber-600 dark:text-amber-400 font-medium'
                        : 'text-emerald-600 dark:text-emerald-400 font-medium';
                    return (
                      <CheckboxRow
                        key={st}
                        checked={checked}
                        label={HEALTH_STATUS_META[st].label}
                        count={healthCounts[st]}
                        toneClass={toneClass}
                        onToggle={() =>
                          onChangeCriteria({
                            ...criteria,
                            excludedHealth: toggleExclusion(criteria.excludedHealth, st),
                          })
                        }
                        onIsolate={() =>
                          onChangeCriteria({
                            ...criteria,
                            excludedHealth: isolateOrRestore(
                              ALL_HEALTH_BUCKETS,
                              criteria.excludedHealth,
                              st
                            ),
                          })
                        }
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <GroupHeader
                  title="Vị trí B09 (4 lớp)"
                  checkedCount={allPlacementKeys.length - criteria.excludedPlacement.length}
                  totalCount={allPlacementKeys.length}
                  onSelectAll={() =>
                    onChangeCriteria({ ...criteria, excludedPlacement: [] })
                  }
                  onClearAll={() =>
                    onChangeCriteria({ ...criteria, excludedPlacement: [...allPlacementKeys] })
                  }
                />
                <div className="space-y-0.5">
                  {placementOptions.map((opt) => (
                    <CheckboxRow
                      key={opt.key}
                      checked={!criteria.excludedPlacement.includes(opt.key)}
                      label={CANONICAL_PLACEMENT_META[opt.key].short}
                      count={opt.count}
                      onToggle={() =>
                        onChangeCriteria({
                          ...criteria,
                          excludedPlacement: toggleExclusion(
                            criteria.excludedPlacement,
                            opt.key
                          ),
                        })
                      }
                      onIsolate={() =>
                        onChangeCriteria({
                          ...criteria,
                          excludedPlacement: isolateOrRestore(
                            allPlacementKeys,
                            criteria.excludedPlacement,
                            opt.key
                          ),
                        })
                      }
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="px-2 pb-1 mb-1 border-b border-[var(--border-hairline)]">
                  <span
                    className="text-[10.5px] font-semibold text-[var(--text-secondary)]"
                    style={MONO}
                  >
                    Lọc bổ sung (Thu hẹp)
                  </span>
                </div>
                <div className="space-y-0.5">
                  <CheckboxRow
                    checked={criteria.onlyP0}
                    strikeWhenUnchecked={false}
                    label="Chỉ hiện ưu tiên P0"
                    count={healthCounts.p0Total}
                    toneClass="text-red-600 dark:text-red-400 font-medium"
                    onToggle={() =>
                      onChangeCriteria({ ...criteria, onlyP0: !criteria.onlyP0 })
                    }
                  />
                  <CheckboxRow
                    checked={criteria.onlyMissingHash}
                    strikeWhenUnchecked={false}
                    label="Chỉ hiện thiếu SHA-256"
                    count={healthCounts.missingHash}
                    toneClass="text-amber-600 dark:text-amber-400 font-medium"
                    onToggle={() =>
                      onChangeCriteria({
                        ...criteria,
                        onlyMissingHash: !criteria.onlyMissingHash,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Column 2: Định dạng tệp + Công năng hệ thống */}
            <div className="space-y-3.5">
              <div>
                <GroupHeader
                  title="Định dạng tệp"
                  checkedCount={allFormatKeys.length - criteria.excludedFileFormats.length}
                  totalCount={allFormatKeys.length}
                  onSelectAll={() =>
                    onChangeCriteria({ ...criteria, excludedFileFormats: [] })
                  }
                  onClearAll={() =>
                    onChangeCriteria({ ...criteria, excludedFileFormats: [...allFormatKeys] })
                  }
                />
                <div className="space-y-0.5">
                  {formatOptions.map((opt) => (
                    <CheckboxRow
                      key={opt.key}
                      checked={!criteria.excludedFileFormats.includes(opt.key)}
                      label={FILE_FORMAT_META[opt.key].label}
                      count={opt.count}
                      onToggle={() =>
                        onChangeCriteria({
                          ...criteria,
                          excludedFileFormats: toggleExclusion(
                            criteria.excludedFileFormats,
                            opt.key
                          ),
                        })
                      }
                      onIsolate={() =>
                        onChangeCriteria({
                          ...criteria,
                          excludedFileFormats: isolateOrRestore(
                            allFormatKeys,
                            criteria.excludedFileFormats,
                            opt.key
                          ),
                        })
                      }
                    />
                  ))}
                </div>
              </div>

              <div>
                <GroupHeader
                  title="Công năng (MECE)"
                  checkedCount={allRoleKeys.length - criteria.excludedRoles.length}
                  totalCount={allRoleKeys.length}
                  onSelectAll={() =>
                    onChangeCriteria({ ...criteria, excludedRoles: [] })
                  }
                  onClearAll={() =>
                    onChangeCriteria({ ...criteria, excludedRoles: [...allRoleKeys] })
                  }
                />
                <div className="space-y-0.5">
                  {roleOptions.map((opt) => (
                    <CheckboxRow
                      key={opt.key}
                      checked={!criteria.excludedRoles.includes(opt.key)}
                      label={FUNCTIONAL_ROLE_META[opt.key].label}
                      count={opt.count}
                      onToggle={() =>
                        onChangeCriteria({
                          ...criteria,
                          excludedRoles: toggleExclusion(criteria.excludedRoles, opt.key),
                        })
                      }
                      onIsolate={() =>
                        onChangeCriteria({
                          ...criteria,
                          excludedRoles: isolateOrRestore(
                            allRoleKeys,
                            criteria.excludedRoles,
                            opt.key
                          ),
                        })
                      }
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Column 3: Miền quản trị */}
            <div>
              <GroupHeader
                title="Miền quản trị"
                checkedCount={allDomainKeys.length - criteria.excludedDomains.length}
                totalCount={allDomainKeys.length}
                onSelectAll={() =>
                  onChangeCriteria({ ...criteria, excludedDomains: [] })
                }
                onClearAll={() =>
                  onChangeCriteria({ ...criteria, excludedDomains: [...allDomainKeys] })
                }
              />
              <div className="space-y-0.5 max-h-[345px] overflow-y-auto pr-1">
                {domainOptions.map(([dom, cnt]) => (
                  <CheckboxRow
                    key={dom}
                    checked={!criteria.excludedDomains.includes(dom)}
                    label={dom}
                    count={cnt}
                    onToggle={() =>
                      onChangeCriteria({
                        ...criteria,
                        excludedDomains: toggleExclusion(criteria.excludedDomains, dom),
                      })
                    }
                    onIsolate={() =>
                      onChangeCriteria({
                        ...criteria,
                        excludedDomains: isolateOrRestore(
                          allDomainKeys,
                          criteria.excludedDomains,
                          dom
                        ),
                      })
                    }
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-between gap-2">
            <span
              className="text-[11px] text-[var(--text-secondary)] tabular-nums"
              style={MONO}
            >
              Đang hiện:{' '}
              <strong className="text-[var(--text-primary)]">
                {matchedCount.toLocaleString()}
              </strong>{' '}
              / {totalCount.toLocaleString()} tài sản
            </span>
            <div className="flex items-center gap-2">
              {activeGroups > 0 && (
                <button
                  type="button"
                  onClick={onReset}
                  className="h-7 px-2.5 rounded-sm border border-[var(--border-strong)] bg-transparent hover:bg-[var(--bg-hover)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Tích lại tất cả</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="h-7 px-3 rounded-sm bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11px] font-semibold cursor-pointer"
              >
                Xong
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
