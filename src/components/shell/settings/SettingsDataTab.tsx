import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload, Users } from 'lucide-react';
import { useI18n } from '../../../i18n/I18nContext';
import { fetchBridge8001 } from '../../../services/bridge8001Client';
import { BUSINESS_SCENARIO_PRESETS } from '../../gen3/s12ScenarioModel';
import { useControlCenter } from '../../../state/ControlCenterContext';
import { useSettings } from '../../../state/SettingsContext';

export const SettingsDataTab: React.FC<{ onFlash: (msg: string) => void }> = ({ onFlash }) => {
  const { bi } = useI18n();
  const { exportConfigJson, importConfigJson, clearLocalCache, resetAllSettings, closeSettings } = useSettings();
  const { setImportModalOpen } = useControlCenter();

  const [confirmReset, setConfirmReset] = useState(false);
  const [cleaningS12, setCleaningS12] = useState(false);
  const importFileRef = useRef<HTMLInputElement | null>(null);

  const handleCleanS12Room = async () => {
    setCleaningS12(true);
    try {
      const cleanPreset = BUSINESS_SCENARIO_PRESETS[0];
      const roster = ['RON', ...cleanPreset.seats.map((s) => s.seatName)];
      localStorage.setItem('ronsho_s12_scenario_v2', JSON.stringify(cleanPreset));
      localStorage.setItem('ronsho_s12_room_turns_v1', JSON.stringify([]));
      const sync = await fetchBridge8001<{ upserted?: number }>('/api/v2/chatbot/sync/push', {
        method: 'POST',
        body: JSON.stringify({
          device_id: 'ronsho-settings-clean-s12',
          stores: {
            sessions: [{ id: 'S12-MULTI-AGENT-ROOM', roster, scenario: cleanPreset, turns: [], updatedAt: new Date().toISOString() }],
          },
        }),
      });
      onFlash(sync.ok ? bi('Đã dọn S12 về mặc định (:8001)', 'Cleaned S12 room (:8001)') : bi('Đã dọn S12 cục bộ', 'Cleaned S12 locally'));
    } finally {
      setCleaningS12(false);
    }
  };

  return (
    <div data-testid="settings-tab-data" className="space-y-4">
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5">
        <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">{bi('Sao lưu & Khôi phục Cấu hình', 'Backup & Restore Config')}</div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="settings-export-json-btn"
            onClick={() => {
              exportConfigJson();
              onFlash(bi('Đã xuất cấu hình JSON', 'Exported JSON config'));
            }}
            className="h-9 px-3 bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-mono-tech text-[11px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{bi('Xuất JSON', 'Export JSON')}</span>
          </button>

          <input
            ref={importFileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                const res = importConfigJson(String(reader.result ?? ''));
                onFlash(res.ok ? bi('Đã nhập cấu hình', 'Config imported') : res.error || 'Import failed');
              };
              reader.readAsText(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => importFileRef.current?.click()}
            className="h-9 px-3 border border-[var(--border-strong)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] font-semibold uppercase inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{bi('Nhập JSON', 'Import JSON')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              closeSettings();
              setImportModalOpen(true);
            }}
            className="h-9 px-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] uppercase inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{bi('Nhập Snapshot', 'Import Snapshot')}</span>
          </button>
        </div>
      </div>

      {/* S12 Clean Room Action */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">{bi('Dọn ghế test Phòng họp S12', 'Reset S12 Multi-Agent Room')}</div>
          <div className="text-[12px] text-[var(--text-muted)]">
            {bi('Đưa S12 trên :8001 về kịch bản chuẩn (#0 RON, #1 AGY-1, #2 CODEX-1).', 'Resets S12 on :8001 back to clean preset (#0 RON, #1 AGY-1, #2 CODEX-1).')}
          </div>
        </div>
        <button
          type="button"
          data-testid="settings-clean-s12-btn"
          disabled={cleaningS12}
          onClick={() => void handleCleanS12Room()}
          className="h-9 px-3 border border-[var(--border-strong)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] font-semibold uppercase inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Users className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>{cleaningS12 ? bi('Đang dọn...', 'Cleaning...') : bi('Dọn S12 ngay', 'Clean S12 Now')}</span>
        </button>
      </div>

      {/* Cache & Reset */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[13px] font-semibold text-[var(--text-primary)]">{bi('Xóa bộ nhớ đệm trình duyệt', 'Clear Local Cache')}</div>
            <div className="text-[11.5px] text-[var(--text-muted)]">{bi('Giữ nguyên cài đặt ngôn ngữ & kết nối.', 'Keeps language & endpoint settings intact.')}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              clearLocalCache();
              onFlash(bi('Đã xóa cache cục bộ', 'Local cache cleared'));
            }}
            className="h-8 px-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{bi('Xóa Cache', 'Clear Cache')}</span>
          </button>
        </div>

        <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[13px] font-semibold text-[var(--status-danger)]">{bi('Khôi phục cài đặt gốc', 'Reset All Settings')}</div>
            <div className="text-[11.5px] text-[var(--text-muted)]">{bi('Đưa theme, bảng màu và endpoints về mặc định.', 'Restores theme, palette and endpoints to defaults.')}</div>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="h-8 px-3 border border-[var(--border-strong)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{bi('Khôi phục', 'Reset')}</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  resetAllSettings();
                  setConfirmReset(false);
                  onFlash(bi('Đã khôi phục mặc định', 'Settings reset'));
                }}
                className="h-8 px-3 bg-[var(--status-danger)] text-[var(--bg-canvas)] font-mono-tech text-[11px] font-bold uppercase cursor-pointer"
              >
                {bi('Xác nhận', 'Confirm')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-8 px-2.5 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] cursor-pointer"
              >
                {bi('Hủy', 'Cancel')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
