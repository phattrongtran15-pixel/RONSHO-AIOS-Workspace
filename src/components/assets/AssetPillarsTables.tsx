import React, { useMemo, useState } from 'react';
import { RSIcon } from '../icons/RSIcon';
import { useI18n } from '../../i18n/I18nContext';
import type {
  SelectedAssetDetail,
  UnifiedAssetCatalogPayload,
  UnifiedProductItem,
  UnifiedRegistryCard,
} from './unifiedAssetTypes';

interface Props {
  catalog: UnifiedAssetCatalogPayload;
  search: string;
  onSelectDetail: (d: SelectedAssetDetail) => void;
}

const MONO = { fontFamily: 'var(--font-mono)' };

export const AssetPillarsTables: React.FC<Props> = ({
  catalog,
  search,
  onSelectDetail,
}) => {
  const { bi } = useI18n();
  const [subView, setSubView] = useState<'PRODUCTS' | 'REGISTRY'>('PRODUCTS');
  const q = search.trim().toLowerCase();

  const products = useMemo(
    () =>
      catalog.products.filter(
        (p) => !q || `${p.slug} ${p.path}`.toLowerCase().includes(q)
      ),
    [catalog.products, q]
  );

  const cards = useMemo(
    () =>
      catalog.registry_cards.filter(
        (c) =>
          !q ||
          `${c.asset_id} ${c.name} ${c.slug} ${c.card_path}`.toLowerCase().includes(q)
      ),
    [catalog.registry_cards, q]
  );

  const openProduct = (p: UnifiedProductItem) => {
    const score =
      (p.has_asset_card ? 1 : 0) +
      (p.has_box_contract ? 1 : 0) +
      (p.has_readme ? 1 : 0);
    onSelectDetail({
      kind: 'PRODUCT',
      id: p.slug,
      title: p.slug,
      subtitle: 'Sản phẩm đóng gói trong products/',
      statusLabel:
        score === 3
          ? 'Trọn vẹn (3/3)'
          : score >= 2
          ? `Thiếu README (${score}/3)`
          : `Thiếu hồ sơ gốc (${score}/3)`,
      statusTone: score === 3 ? 'forest' : score >= 2 ? 'slate' : 'rust',
      fields: [
        { label: 'Đường dẫn', value: p.path, mono: true },
        { label: 'Số mục cấp 1', value: String(p.top_entries), mono: true },
        { label: 'ASSET_ID_CARD', value: p.has_asset_card ? 'Đạt' : 'Thiếu', mono: true },
        { label: 'BOX_CONTRACT', value: p.has_box_contract ? 'Đạt' : 'Thiếu', mono: true },
        { label: 'README / DOC', value: p.has_readme ? 'Đạt' : 'Thiếu', mono: true },
      ],
    });
  };

  const openReg = (c: UnifiedRegistryCard) =>
    onSelectDetail({
      kind: 'REGISTRY',
      id: c.asset_id,
      title: c.name,
      subtitle: c.slug,
      statusLabel: c.valid ? 'Schema hợp lệ' : 'Lỗi Schema',
      statusTone: c.valid ? 'forest' : 'rust',
      fields: [
        { label: 'Mã Asset', value: c.asset_id, mono: true },
        { label: 'Slug', value: c.slug, mono: true },
        { label: 'Miền', value: c.domain, mono: true },
        { label: 'Đường dẫn thẻ', value: c.card_path, mono: true },
        {
          label: 'Lỗi kiểm định',
          value: c.errors.length ? c.errors.join(' · ') : '0 lỗi',
        },
      ],
    });

  return (
    <div className="space-y-3">
      {/* SUB-VIEW SWITCH: PRODUCTS (PRIMARY) vs ASSET_ID_CARD REGISTRY (VERIFICATION LEDGER) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
        <div className="inline-flex items-center p-0.5 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <button
            type="button"
            onClick={() => setSubView('PRODUCTS')}
            className={`h-7 px-3 rounded-[3px] text-[11px] font-medium cursor-pointer transition-colors ${
              subView === 'PRODUCTS'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            9 Sản phẩm đóng gói (products/)
          </button>
          <button
            type="button"
            onClick={() => setSubView('REGISTRY')}
            className={`h-7 px-3 rounded-[3px] text-[11px] font-medium cursor-pointer transition-colors ${
              subView === 'REGISTRY'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            20 Thẻ định danh (ASSET_ID_CARD)
          </button>
        </div>

        <span className="text-[11px] text-[var(--text-muted)]" style={MONO}>
          {subView === 'PRODUCTS'
            ? 'Kiểm tra mỗi sản phẩm đã đủ 3 hồ sơ trọn vẹn chưa: Thẻ định danh · Hợp đồng đóng gói · README'
            : '20 tệp khai sinh ASSET_ID_CARD.json cấp cho Sản phẩm và 10 Khối lõi hệ thống'}
        </span>
      </div>

      {subView === 'PRODUCTS' ? (
        <div className="overflow-auto border border-[var(--border-hairline)] rounded-md">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead
              className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[10.5px] font-semibold text-[var(--text-secondary)]"
              style={MONO}
            >
              <tr>
                <th className="py-2.5 px-3">Sản phẩm & Đường dẫn</th>
                <th className="py-2.5 px-3 text-right">Mục cấp 1</th>
                <th className="py-2.5 px-3">ASSET_ID_CARD</th>
                <th className="py-2.5 px-3">BOX_CONTRACT</th>
                <th className="py-2.5 px-3">README / DOC</th>
                <th className="py-2.5 px-3 text-right">Mức trọn vẹn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {products.map((p) => {
                const score =
                  (p.has_asset_card ? 1 : 0) +
                  (p.has_box_contract ? 1 : 0) +
                  (p.has_readme ? 1 : 0);
                const statusColor =
                  score === 3
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : score >= 2
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-red-600 dark:text-red-400';

                return (
                  <tr
                    key={p.slug}
                    onClick={() => openProduct(p)}
                    className="hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[var(--text-primary)]" style={MONO}>
                        {p.slug}
                      </div>
                      <div className="text-[10.5px] text-[var(--text-muted)]" style={MONO}>
                        {p.path}
                        {p.top_entries === 0 ? ' · Thư mục rỗng' : ''}
                      </div>
                    </td>
                    <td
                      className="py-2.5 px-3 text-right tabular-nums text-[var(--text-secondary)]"
                      style={MONO}
                    >
                      {p.top_entries}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap" style={MONO}>
                      {p.has_asset_card ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                          <RSIcon name="ui/check-circle" size={14} state="idle" tone="live" /> {bi('Đạt', 'Pass')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-red-600 dark:text-red-400 font-medium">
                          <RSIcon name="governance/incident" size={14} state="idle" tone="critical" /> {bi('Thiếu', 'Missing')}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap" style={MONO}>
                      {p.has_box_contract ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                          <RSIcon name="ui/check-circle" size={14} state="idle" tone="live" /> {bi('Đạt', 'Pass')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-red-600 dark:text-red-400 font-medium">
                          <RSIcon name="governance/incident" size={14} state="idle" tone="critical" /> {bi('Thiếu', 'Missing')}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap" style={MONO}>
                      {p.has_readme ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                          <RSIcon name="ui/check-circle" size={14} state="idle" tone="live" /> {bi('Đạt', 'Pass')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                          <RSIcon name="ui/warning" size={14} state="idle" tone="warning" /> {bi('Thiếu', 'Missing')}
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap ${statusColor}`}
                      style={MONO}
                    >
                      {score}/3 tiêu chí
                    </td>
                  </tr>
                );
              })}
              {products.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[12px] text-[var(--text-muted)]">
                    Không có sản phẩm nào khớp từ khóa tìm kiếm.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-[420px] overflow-auto border border-[var(--border-hairline)] rounded-md">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead
              className="sticky top-0 z-10 bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] text-[10.5px] font-semibold text-[var(--text-secondary)]"
              style={MONO}
            >
              <tr>
                <th className="py-2.5 px-3">Mã Asset</th>
                <th className="py-2.5 px-3">Tên / Slug</th>
                <th className="py-2.5 px-3">Kiểm định Schema</th>
                <th className="py-2.5 px-3">Đường dẫn thẻ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {cards.map((c) => (
                <tr
                  key={`${c.asset_id}-${c.slug}`}
                  onClick={() => openReg(c)}
                  className="hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                >
                  <td
                    className="py-2 px-3 text-[11px] font-semibold text-[var(--accent-kicker)] whitespace-nowrap"
                    style={MONO}
                  >
                    {c.asset_id}
                  </td>
                  <td className="py-2 px-3">
                    <div className="font-medium text-[var(--text-primary)]">{c.name}</div>
                    <div className="text-[10.5px] text-[var(--text-muted)]" style={MONO}>
                      {c.slug}
                    </div>
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap" style={MONO}>
                    {c.valid ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <RSIcon name="ui/check-circle" size={14} state="idle" tone="live" /> {bi('Hợp lệ', 'Valid')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400">
                        <RSIcon name="governance/incident" size={14} state="idle" tone="critical" /> {bi('Lỗi schema', 'Schema Error')}
                      </span>
                    )}
                  </td>
                  <td
                    className="py-2 px-3 text-[11px] text-[var(--text-muted)] max-w-[360px] truncate"
                    style={MONO}
                  >
                    {c.errors.length > 0 ? c.errors.join(' · ') : c.card_path}
                  </td>
                </tr>
              ))}
              {cards.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-[12px] text-[var(--text-muted)]">
                    Không có thẻ định danh nào khớp từ khóa tìm kiếm.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
