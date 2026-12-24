import React, { useCallback, useEffect, useState } from 'react';
import { Play, Plus, RefreshCw } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { normalizeAsync } from '../../lib/bilingualNormalizer';
import { RSIcon } from '../icons/RSIcon';
import {
  SCHEDULE_PRESETS,
  deleteAutomationRecipe,
  listAutomationRuns,
  listAutomations,
  runAutomationNow,
  saveAutomationRecipe,
  testLiveActionNow,
  type AutomationActionType,
  type AutomationRecipeItem,
  type AutomationRunHistoryRow,
  type SchedulePresetId,
} from './automationWizardApi';

export const AutomationWizardPanel: React.FC = () => {
  const { locale, bi } = useI18n();
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [normPreview, setNormPreview] = useState<{ vi: string; en: string } | null>(null);
  const [presetId, setPresetId] = useState<SchedulePresetId>('daily_08');
  const [customCron, setCustomCron] = useState('0 1 * * *');
  const [runAtIso, setRunAtIso] = useState('');
  const [actionType, setActionType] = useState<AutomationActionType>('health_probe');
  const [aiPrompt, setAiPrompt] = useState('Summarize active task readiness in 1 concise sentence.');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [minQuotaPct, setMinQuotaPct] = useState(15);
  const [maxRetries, setMaxRetries] = useState(2);

  const [recipes, setRecipes] = useState<AutomationRecipeItem[]>([]);
  const [runs, setRuns] = useState<AutomationRunHistoryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const reloadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [rList, hList] = await Promise.all([listAutomations(), listAutomationRuns(12)]);
      setRecipes(rList);
      setRuns(hList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadAll();
  }, [reloadAll]);

  const activePreset = SCHEDULE_PRESETS.find((p) => p.id === presetId) ?? SCHEDULE_PRESETS[2];

  const handleSave = async () => {
    const cleanName = name.trim() || 'Daily Health & Quota Check';
    setSaving(true);
    setFeedback(null);
    try {
      const normName = await normalizeAsync(cleanName, 'automation');
      const normPurpose = purpose.trim() ? await normalizeAsync(purpose.trim(), 'automation') : null;
      setNormPreview({ vi: normName.vi, en: normName.en });

      const item: AutomationRecipeItem = {
        id: `auto-${Date.now().toString(36)}`,
        name: normName.vi,
        nameEn: normName.en,
        purpose: normPurpose?.vi || purpose.trim(),
        purposeEn: normPurpose?.en || purpose.trim(),
        schedule: activePreset.scheduleLabel,
        schedule_type: activePreset.scheduleType,
        cron_expr: presetId === 'custom_cron' ? customCron.trim() : activePreset.cronExpr,
        run_at_utc: presetId === 'once' ? runAtIso.trim() || new Date(Date.now() + 3600_000).toISOString() : undefined,
        action_type: actionType,
        action_config: {
          prompt: actionType === 'ai_prompt' ? aiPrompt.trim() : undefined,
          webhook_url: actionType === 'webhook_post' ? webhookUrl.trim() : undefined,
        },
        min_quota_pct: minQuotaPct,
        max_retries: maxRetries,
        enabled: true,
      };
      const res = await saveAutomationRecipe(item);
      if (res.ok) {
        if (Array.isArray(res.items)) setRecipes(res.items);
        setFeedback(bi(`Đã lưu Automation "${normName.en}" vào AIOS.db.`, `Saved automation "${normName.en}" to AIOS.db.`));
        setName('');
        setPurpose('');
        await reloadAll();
      } else {
        setFeedback(`Save failed: ${res.error || 'Unknown error'}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTestLive = async () => {
    setTesting(true);
    try {
      const res = await testLiveActionNow({
        action_type: actionType,
        recipe_name: name.trim() || 'Preview Automation',
        action_config: { prompt: aiPrompt.trim(), webhook_url: webhookUrl.trim() },
      });
      setFeedback(`[TEST ${res.status} · ${res.elapsed_ms}ms] ${res.summary}`);
    } finally {
      setTesting(false);
    }
  };

  const handleToggle = async (item: AutomationRecipeItem) => {
    await saveAutomationRecipe({ ...item, enabled: !item.enabled });
    await reloadAll();
  };

  const handleRunItem = async (id: string) => {
    const res = await runAutomationNow(id);
    setFeedback(`[RUN ${res.status} · ${res.elapsed_ms ?? 0}ms] ${res.summary}`);
    await reloadAll();
  };

  const handleDeleteItem = async (id: string) => {
    if (await deleteAutomationRecipe(id)) {
      setFeedback(bi(`Đã xóa ${id}.`, `Deleted ${id}.`));
      await reloadAll();
    }
  };

  return (
    <div data-testid="automation-wizard-panel" className="space-y-4">
      <section className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2">
            <RSIcon name="orchestration/rolling-wave" size={16} state="active" />
            <h2 className="text-[15px] font-bold text-[var(--text-primary)]">
              {bi('Thiết Lập Tự Động Hóa 4 Bước', '4-Step Guided Automation Setup')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void reloadAll()}
            disabled={loading}
            className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{bi('Làm mới', 'Refresh')}</span>
          </button>
        </header>

        {/* Step 1: Identity & Bilingual Purpose */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="space-y-1 text-[12px]">
            <span className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--text-muted)]">
              1. Automation Name (VI / EN)
            </span>
            <input
              data-testid="auto-wiz-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={bi('VD: Kiểm tra sức khỏe mỗi sáng...', 'e.g. Morning Health & Quota Digest')}
              className="w-full h-9 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px]"
            />
          </label>
          <label className="space-y-1 text-[12px]">
            <span className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--text-muted)]">
              Purpose / Expected Output
            </span>
            <input
              data-testid="auto-wiz-purpose-input"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder={bi('VD: Báo cáo sớm nếu dịch vụ chậm...', 'e.g. Alert early if latency degrades')}
              className="w-full h-9 px-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12.5px]"
            />
          </label>
        </div>

        {/* Step 2: Schedule */}
        <div className="space-y-2">
          <div className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--text-muted)]">
            2. Trigger Schedule
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SCHEDULE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                data-testid={`auto-wiz-sched-${p.id}`}
                onClick={() => {
                  setPresetId(p.id);
                  if (p.cronExpr) setCustomCron(p.cronExpr);
                }}
                className={`h-8 px-3 rounded-[var(--ui-radius-xs)] border text-[11.5px] font-semibold cursor-pointer ${
                  presetId === p.id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                }`}
              >
                {locale === 'en' ? p.labelEn : p.labelVi}
              </button>
            ))}
          </div>
          {presetId === 'custom_cron' && (
            <input
              value={customCron}
              onChange={(e) => setCustomCron(e.target.value)}
              placeholder="min hour dom month dow (UTC)"
              className="h-8 px-2.5 w-60 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11.5px]"
            />
          )}
          {presetId === 'once' && (
            <input
              value={runAtIso}
              onChange={(e) => setRunAtIso(e.target.value)}
              placeholder="ISO UTC e.g. 2026-12-25T02:00:00Z"
              className="h-8 px-2.5 w-72 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11.5px]"
            />
          )}
        </div>

        {/* Step 3: Action & Safety Guard */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-end">
          <label className="space-y-1 text-[12px]">
            <span className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--text-muted)]">
              3. Executable Action
            </span>
            <select
              data-testid="auto-wiz-action-select"
              value={actionType}
              onChange={(e) => setActionType(e.target.value as AutomationActionType)}
              className="w-full h-9 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px]"
            >
              <option value="health_probe">{bi('Kiểm tra Sức khỏe Dịch vụ (:8001)', 'Service Health & Keys Probe')}</option>
              <option value="ledger_digest">{bi('Tổng hợp Sổ Việc & Phiên AI', 'Operations Ledger Digest')}</option>
              <option value="ai_prompt">{bi('Chạy AI Prompt (4 Hãng Free)', 'Run AI Prompt (Free Pool)')}</option>
              <option value="webhook_post">{bi('Gửi HTTP Webhook POST', 'Send HTTP Webhook POST')}</option>
            </select>
          </label>

          {actionType === 'ai_prompt' && (
            <label className="space-y-1 text-[12px]">
              <span className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--text-muted)]">AI Prompt</span>
              <input
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px]"
              />
            </label>
          )}
          {actionType === 'webhook_post' && (
            <label className="space-y-1 text-[12px]">
              <span className="font-mono-tech text-[10.5px] font-bold uppercase text-[var(--text-muted)]">Webhook URL</span>
              <input
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://example.com/hook"
                className="w-full h-9 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[12px]"
              />
            </label>
          )}

          <div className="flex items-center gap-2">
            <label className="flex-1 space-y-1 text-[11px]">
              <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">Min Quota %</span>
              <input
                type="number"
                min={0}
                max={90}
                value={minQuotaPct}
                onChange={(e) => setMinQuotaPct(Number(e.target.value))}
                className="w-full h-9 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[12px]"
              />
            </label>
            <label className="flex-1 space-y-1 text-[11px]">
              <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">Retries</span>
              <input
                type="number"
                min={0}
                max={5}
                value={maxRetries}
                onChange={(e) => setMaxRetries(Number(e.target.value))}
                className="w-full h-9 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[12px]"
              />
            </label>
          </div>
        </div>

        {/* Step 4: Save & Test Actions */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            data-testid="auto-wiz-save-btn"
            disabled={saving}
            onClick={() => void handleSave()}
            className="h-9 px-4 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? bi('Đang lưu...', 'Saving...') : bi('4. Lưu Tự Động Hóa', '4. Save Automation')}</span>
          </button>
          <button
            type="button"
            data-testid="auto-wiz-test-btn"
            disabled={testing}
            onClick={() => void handleTestLive()}
            className="h-9 px-3.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{testing ? bi('Đang chạy thử...', 'Testing...') : bi('Chạy thử ngay', 'Test Run Now')}</span>
          </button>
          {normPreview && (
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              VI: {normPreview.vi} | EN: {normPreview.en}
            </span>
          )}
        </div>

        {feedback && (
          <div
            data-testid="auto-wiz-feedback"
            className="p-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] font-mono-tech text-[11.5px] text-[var(--status-ok)]"
          >
            {feedback}
          </div>
        )}
      </section>

      {/* Active Automations Table (Corporate English Headers) */}
      <section className="rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
        <table className="w-full text-left border-collapse text-[12px]">
          <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="py-2 px-3">Automation Name</th>
              <th className="py-2 px-3">Schedule</th>
              <th className="py-2 px-3">Action</th>
              <th className="py-2 px-3">Last Status</th>
              <th className="py-2 px-3 text-right">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {recipes.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-center text-[var(--text-muted)]">
                  {bi('Chưa có lịch tự động nào được lưu.', 'No saved automations yet.')}
                </td>
              </tr>
            ) : (
              recipes.map((r) => (
                <tr key={r.id} data-testid={`auto-wiz-row-${r.id}`} className="hover:bg-[var(--bg-hover)]/40">
                  <td className="py-2 px-3">
                    <div className="font-semibold text-[var(--text-primary)]">{locale === 'en' ? r.nameEn || r.name : r.name}</div>
                    <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">{r.id}</div>
                  </td>
                  <td className="py-2 px-3 font-mono-tech text-[11px]">{r.cron_expr || r.schedule}</td>
                  <td className="py-2 px-3 font-mono-tech text-[11px]">{r.action_type || 'health_probe'}</td>
                  <td className="py-2 px-3 text-[11.5px]">{r.lastStatus || 'READY'}</td>
                  <td className="py-2 px-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => void handleToggle(r)}
                      className="h-7 px-2 rounded border border-[var(--border-hairline)] font-mono-tech text-[10.5px] cursor-pointer"
                    >
                      {r.enabled ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      data-testid={`auto-wiz-run-${r.id}`}
                      onClick={() => void handleRunItem(r.id)}
                      className="h-7 px-2.5 rounded border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[11px] font-semibold cursor-pointer"
                    >
                      {bi('Chạy', 'Run')}
                    </button>
                    <button
                      type="button"
                      data-testid={`auto-wiz-del-${r.id}`}
                      onClick={() => void handleDeleteItem(r.id)}
                      className="h-7 px-2 rounded border border-[var(--border-hairline)] text-[11px] text-[var(--status-danger)] cursor-pointer"
                    >
                      {bi('Xóa', 'Delete')}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {/* Run History */}
      {runs.length > 0 && (
        <section className="rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11.5px]">
            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
              <tr>
                <th className="py-2 px-3">Time</th>
                <th className="py-2 px-3">Recipe</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">Output</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {runs.slice(0, 8).map((run, idx) => (
                <tr key={run.run_id || `${run.recipe_id}-${idx}`}>
                  <td className="py-1.5 px-3 font-mono-tech text-[10.5px] whitespace-nowrap">{run.started_at_utc || '—'}</td>
                  <td className="py-1.5 px-3 font-semibold">{run.recipe_name || run.recipe_id}</td>
                  <td className="py-1.5 px-3 font-mono-tech text-[10.5px]">{run.status}</td>
                  <td className="py-1.5 px-3 text-[var(--text-secondary)] truncate max-w-[360px]">{run.summary || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
};
