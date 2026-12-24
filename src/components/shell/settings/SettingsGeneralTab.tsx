import React from 'react';
import { Globe, ShieldCheck, User, Volume2, VolumeX } from 'lucide-react';
import { GEN3_SIX_PROJECTS } from '../../../config/gen3SixProjectRegistry';
import { useI18n } from '../../../i18n/I18nContext';
import { useSettings, type TimezoneFormatId } from '../../../state/SettingsContext';
import type { ModuleId } from '../../../types/controlCenter';
import { playSubtlePeakAlertChime, type AnomalyAudioVolume } from '../../editorial/anomalyAudioAlert';

export const SettingsGeneralTab: React.FC<{ onFlash: (msg: string) => void }> = ({ onFlash }) => {
  const { locale, setLocale, bi } = useI18n();
  const { settings, updateSettings, updateProfile } = useSettings();

  const allSheets = GEN3_SIX_PROJECTS.flatMap((p) =>
    p.sheets.map((s) => ({
      id: s.moduleId,
      label: `${s.sheetId} · ${locale === 'en' ? s.labelEn : s.labelVi}`,
    }))
  );

  const handleTestAudio = async () => {
    const res = await playSubtlePeakAlertChime({ volume: settings.anomalyAudioVolume, reason: 'test' });
    onFlash(res.played ? bi('Đã phát âm thử nghiệm', 'Test chime played') : bi('Trình duyệt chặn âm thanh', 'Audio blocked by browser'));
  };

  return (
    <div data-testid="settings-tab-general" className="space-y-5">
      {/* Language */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[13.5px] font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Globe className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>{bi('Ngôn ngữ Giao diện (Song ngữ)', 'Interface Language (Bilingual)')}</span>
          </div>
          <div className="text-[12px] text-[var(--text-muted)] mt-0.5">
            {bi('Đồng bộ toàn bộ nút, thanh bên & 20 trang tức thì.', 'Switches shell, 20 sheets & feature copy instantly.')}
          </div>
        </div>
        <div className="flex items-center border border-[var(--border-hairline)] shrink-0">
          {(['vi', 'en'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              data-testid={`settings-lang-${lang}`}
              onClick={() => {
                setLocale(lang);
                onFlash(lang === 'vi' ? 'Tiếng Việt (VI)' : 'English (EN)');
              }}
              className={`h-9 px-3.5 font-mono-tech text-[11.5px] font-bold uppercase cursor-pointer ${
                locale === lang
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {lang === 'vi' ? 'Tiếng Việt (VI)' : 'English (EN)'}
            </button>
          ))}
        </div>
      </div>

      {/* Operator Profile */}
      <div className="p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13.5px] font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <User className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>{bi('Hồ sơ Chủ quyền', 'Operator Profile')}</span>
          </span>
          <span className="font-mono-tech text-[10.5px] px-2 py-0.5 border border-[var(--status-ok)] text-[var(--status-ok)] inline-flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            {settings.profile.roleCeiling}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="space-y-1 text-[11.5px]">
            <span className="text-[var(--text-muted)]">{bi('Tên hiển thị', 'Display Name')}</span>
            <input
              data-testid="settings-profile-name"
              type="text"
              value={settings.profile.displayName}
              onChange={(e) => updateProfile({ displayName: e.target.value })}
              className="w-full h-9 px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[12.5px] text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1 text-[11.5px]">
            <span className="text-[var(--text-muted)]">{bi('Định danh Handle', 'Operator Handle')}</span>
            <input
              data-testid="settings-profile-handle"
              type="text"
              value={settings.profile.handle}
              onChange={(e) => updateProfile({ handle: e.target.value })}
              className="w-full h-9 px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] font-mono-tech text-[12.5px] text-[var(--text-primary)]"
            />
          </label>
        </div>
      </div>

      {/* Landing, Refresh, Timezone */}
      <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5">
        <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--text-primary)]">{bi('Trang mặc định khi mở', 'Default Landing Sheet')}</span>
          <select
            value={settings.defaultLandingModule}
            onChange={(e) => {
              updateSettings({ defaultLandingModule: e.target.value as ModuleId });
              onFlash(bi('Đã lưu trang mặc định', 'Default sheet saved'));
            }}
            className="h-9 px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-primary)] sm:w-64"
          >
            {allSheets.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>

        <div className="py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--text-primary)]">{bi('Tự làm mới dữ liệu', 'Auto-Refresh Interval')}</span>
          <div className="flex border border-[var(--border-hairline)]">
            {([0, 15, 30, 60] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => updateSettings({ autoRefreshSeconds: sec })}
                className={`h-8 px-3 font-mono-tech text-[11px] font-semibold cursor-pointer ${
                  settings.autoRefreshSeconds === sec
                    ? 'bg-[var(--filter-active-bg)] text-[var(--filter-active-ink)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                {sec === 0 ? bi('Tắt', 'Off') : `${sec}s`}
              </button>
            ))}
          </div>
        </div>

        <div className="py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[var(--text-primary)]">{bi('Múi giờ hiển thị', 'Timezone')}</span>
          <div className="flex border border-[var(--border-hairline)]">
            {(['LOCAL_ICT', 'UTC'] as TimezoneFormatId[]).map((tz) => (
              <button
                key={tz}
                type="button"
                onClick={() => updateSettings({ timezoneFormat: tz })}
                className={`h-8 px-3 font-mono-tech text-[11px] font-semibold cursor-pointer ${
                  settings.timezoneFormat === tz
                    ? 'bg-[var(--filter-active-bg)] text-[var(--filter-active-ink)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                {tz === 'LOCAL_ICT' ? 'ICT (+07:00)' : 'UTC (Z)'}
              </button>
            ))}
          </div>
        </div>

        <div className="py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)]">
            {settings.anomalyAudioAlerts ? <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" /> : <VolumeX className="w-4 h-4 text-[var(--text-muted)]" />}
            <span>{bi('Âm báo Đỉnh lỗi', 'Anomaly Chime')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['low', 'medium', 'high'] as AnomalyAudioVolume[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => updateSettings({ anomalyAudioVolume: v })}
                className={`h-8 px-2.5 border font-mono-tech text-[11px] uppercase cursor-pointer ${
                  settings.anomalyAudioVolume === v ? 'bg-[var(--filter-active-bg)] text-[var(--filter-active-ink)] border-[var(--filter-active-bg)]' : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                }`}
              >
                {v}
              </button>
            ))}
            <button type="button" onClick={() => void handleTestAudio()} className="h-8 px-2.5 border border-[var(--border-strong)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] cursor-pointer">
              {bi('Thử âm', 'Test')}
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={settings.anomalyAudioAlerts}
              onClick={() => updateSettings({ anomalyAudioAlerts: !settings.anomalyAudioAlerts })}
              className={`h-8 px-3 font-mono-tech text-[11px] font-bold cursor-pointer ${
                settings.anomalyAudioAlerts ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]' : 'bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-muted)]'
              }`}
            >
              {settings.anomalyAudioAlerts ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
