import React, { useCallback, useEffect, useState } from 'react';
import { Archive, Database, PackageCheck, RefreshCw } from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';

interface ThreeBoxesResp {
  ok?: boolean;
  seal_state?: string;
  drifted_anchors?: string[];
  manifest_file_sha256?: string;
  three_boxes_master_merkle_sha256?: string;
  manifest?: {
    contract_id?: string;
    all_boxes_verified?: boolean;
    boxes?: {
      box_1_clean_frame?: { blocks_count?: number; all_anchors_present?: boolean; box_merkle_sha256?: string; };
      box_2_skills_apps?: { disk_skills_count?: number; products_present?: string[]; box_merkle_sha256?: string; };
      box_3_aios_db_safe?: {
        journal_mode?: string;
        tables_count?: number;
        gp07_verifications_count?: number;
        bin_workflow_receipts_count?: number;
        box_merkle_sha256?: string;
      };
    };
  };
}

export const Gen3ThreeBoxesPanel: React.FC = () => {
  const [data, setData] = useState<ThreeBoxesResp | null>(null);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const loadBoxes = useCallback(async (refresh = false) => {
    setLoading(true);
    setErrMsg(null);
    try {
      const url = refresh ? '/a2a/inheritance/three-boxes?refresh=true' : '/a2a/inheritance/three-boxes';
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`ThreeBoxes HTTP ${res.status}`);
      setData((await res.json()) as ThreeBoxesResp);
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : 'Lỗi đọc Manifest 3 Hộp Truyền Thừa');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBoxes(false);
  }, [loadBoxes]);

  const boxes = data?.manifest?.boxes;
  const b1 = boxes?.box_1_clean_frame;
  const b2 = boxes?.box_2_skills_apps;
  const b3 = boxes?.box_3_aios_db_safe;
  const sealed =
    (data?.seal_state === 'SEALED_MATCH' || data?.manifest?.all_boxes_verified) &&
    (data?.drifted_anchors || []).length === 0;

  return (
    <section
      data-testid="gen3-three-boxes-panel"
      className="rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <PackageCheck className="w-4 h-4 text-[var(--accent-primary)]" />
          <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
            3 Hộp Truyền Thừa Gen 3 ({data?.manifest?.contract_id || 'CTR-GEN3-3BOX'})
          </h3>
          <span
            className={`px-2 py-0.5 rounded border font-mono-tech text-[10.5px] font-bold ${
              sealed
                ? 'bg-[var(--status-ok-bg)] text-[var(--status-ok)] border-[var(--status-ok)]/40'
                : 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/40'
            }`}
          >
            {data?.seal_state || (sealed ? 'SEALED_MATCH' : 'CHECKING')}
          </span>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadBoxes(true)}
          className="h-8 px-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Đối chiếu Merkle 3 Hộp</span>
        </button>
      </div>

      {errMsg && (
        <div className="rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] px-3 py-2 text-[12px] text-[var(--status-danger)]">
          {errMsg}
        </div>
      )}

      <div className="font-mono-tech text-[11px] text-[var(--text-secondary)] flex flex-wrap items-center gap-2">
        <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          Master Merkle: {(data?.three_boxes_master_merkle_sha256 || '').slice(0, 20) || '—'}
        </span>
        <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          Manifest SHA: {(data?.manifest_file_sha256 || '').slice(0, 16) || '—'}
        </span>
        <span className="px-2 py-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          Neo lệch: {(data?.drifted_anchors || []).length}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11.5px]">
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            <RSIcon name="governance/gp07-shield" size={14} state="idle" />
            <span>Hộp 1 · Khung Sạch 1-Chạm</span>
          </div>
          <div className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
            {b1?.blocks_count ?? 10} Core Blocks · Neo hiến pháp: {b1?.all_anchors_present ? 'ĐỦ 6/6' : 'KIỂM TRA'}
          </div>
          <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
            Merkle: {(b1?.box_merkle_sha256 || '').slice(0, 18) || '—'}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            <Archive className="w-3.5 h-3.5 text-[var(--accent-kicker)]" />
            <span>Hộp 2 · Kỹ Năng &amp; Ứng Dụng</span>
          </div>
          <div className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
            {b2?.disk_skills_count ?? 89} Kỹ năng đĩa · {(b2?.products_present || []).length} App sống
          </div>
          <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
            Merkle: {(b2?.box_merkle_sha256 || '').slice(0, 18) || '—'}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            <Database className="w-3.5 h-3.5 text-[var(--status-ok)]" />
            <span>Hộp 3 · Két Sắt AIOS.db 3-2-1</span>
          </div>
          <div className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
            {String(b3?.journal_mode || 'wal').toUpperCase()} · {b3?.tables_count ?? 0} bảng · {b3?.gp07_verifications_count ?? 0} VRF · {b3?.bin_workflow_receipts_count ?? 0} WFR
          </div>
          <div className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
            Merkle: {(b3?.box_merkle_sha256 || '').slice(0, 18) || '—'}
          </div>
        </div>
      </div>
    </section>
  );
};
