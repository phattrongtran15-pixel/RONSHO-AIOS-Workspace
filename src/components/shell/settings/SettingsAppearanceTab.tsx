import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useI18n } from '../../../i18n/I18nContext';
import {
  PALETTE_PRESETS,
  useSettings,
  type FontFamilyId,
  type FontSizeScaleId,
  type LayoutDensityId,
  type ThemePreference,
} from '../../../state/SettingsContext';

export const SettingsAppearanceTab: React.FC<{ onFlash: (msg: string) => void }> = ({ onFlash }) => {
  const { locale, bi } = useI18n();
  const { settings, updateSettings } = useSettings();

  const toggleRows: Array<{
    key: 'reducedMotion' | 'highContrastFocus' | 'dynamicIslandEnabled' | 'agentEdgeDockEnabled';
    label: string;
    val: boolean;
  }> = [
    { key: 'reducedMotion', label: bi('Giảm hiệu ứng chuyển động', 'Reduced Motion'), val: settings.reducedMotion },
    { key: 'highContrastFocus', label: bi('Viền tiêu điểm tương phản cao', 'High Contrast Focus Ring'), val: settings.highContrastFocus },
    { key: 'dynamicIslandEnabled', label: bi('Thanh trạng thái Dynamic Island', 'Dynamic Island Capsule'), val: settings.dynamicIslandEnabled },
    { key: 'agentEdgeDockEnabled', label: bi('Thanh nối Agent cạnh màn hình', 'Agent Edge Dock'), val: settings.agentEdgeDockEnabled },
  ];

  return (
    <div data-testid="settings-tab-appearance" className="space-y-4">
      {/* Theme Mode */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">{bi('Chế độ Sáng / Tối', 'Theme Mode')}</span>
        <div className="flex border border-[var(--border-hairline)]">
          {(
            [
              ['dark', bi('Tối', 'Dark'), Moon],
              ['light', bi('Sáng', 'Light'), Sun],
              ['system', bi('Hệ thống', 'System'), Monitor],
            ] as [ThemePreference, string, React.ElementType][]
          ).map(([id, lbl, Icon]) => (
            <button
              key={id}
              type="button"
              data-testid={`settings-theme-${id}`}
              onClick={() => {
                updateSettings({ themePreference: id });
                onFlash(lbl);
              }}
              className={`h-9 px-3.5 font-mono-tech text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                settings.themePreference === id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{lbl}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Palette Presets */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5">
        <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">{bi('Bảng màu Hệ thống', 'Color Palette')}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {PALETTE_PRESETS.slice(0, 6).map((preset) => {
            const active = settings.palette === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  updateSettings({ palette: preset.id });
                  onFlash(preset.name);
                }}
                className={`p-2.5 border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-[var(--text-primary)] truncate">{preset.name}</span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    {preset.swatches.map((hex, i) => (
                      <span key={i} className="w-3 h-3 rounded-sm border border-[var(--border-strong)]" style={{ backgroundColor: hex }} />
                    ))}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                  {locale === 'en' ? preset.moodEn : preset.moodVi}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Density, Font Family, Font Size */}
      <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5">
        <div className="py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--text-primary)]">{bi('Mật độ bố cục', 'Layout Density')}</span>
          <div className="flex border border-[var(--border-hairline)]">
            {(['compact', 'comfortable', 'spacious'] as LayoutDensityId[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => updateSettings({ layoutDensity: d })}
                className={`h-8 px-3 font-mono-tech text-[11px] uppercase cursor-pointer ${
                  settings.layoutDensity === d ? 'bg-[var(--filter-active-bg)] text-[var(--filter-active-ink)] font-bold' : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--text-primary)]">{bi('Phông chữ', 'Font Family')}</span>
          <select
            value={settings.fontFamily}
            onChange={(e) => updateSettings({ fontFamily: e.target.value as FontFamilyId })}
            className="h-9 px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)]"
          >
            <option value="plus-jakarta-sans">Plus Jakarta Sans</option>
            <option value="jetbrains-mono">JetBrains Mono</option>
            <option value="system-ui">System UI</option>
          </select>
        </div>

        <div className="py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--text-primary)]">{bi('Cỡ chữ gốc', 'Font Size')}</span>
          <div className="flex border border-[var(--border-hairline)]">
            {(['small', 'default', 'large', 'xl'] as FontSizeScaleId[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => updateSettings({ fontSizeScale: sz })}
                className={`h-8 px-3 font-mono-tech text-[11px] uppercase cursor-pointer ${
                  settings.fontSizeScale === sz ? 'bg-[var(--filter-active-bg)] text-[var(--filter-active-ink)] font-bold' : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                {sz === 'default' ? 'M' : sz === 'small' ? 'S' : sz === 'large' ? 'L' : 'XL'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Motion & Shell Switches */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {toggleRows.map((row) => (
          <div key={row.key} className="p-3 border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[var(--text-primary)]">{row.label}</span>
            <button
              type="button"
              role="switch"
              aria-checked={row.val}
              onClick={() => updateSettings({ [row.key]: !row.val })}
              className={`h-8 px-3 font-mono-tech text-[11px] font-bold cursor-pointer ${
                row.val ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]' : 'bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              {row.val ? 'ON' : 'OFF'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
