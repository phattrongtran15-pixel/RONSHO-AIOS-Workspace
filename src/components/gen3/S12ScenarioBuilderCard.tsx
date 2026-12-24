import React from 'react';
import { Plus, RotateCcw, Save, Search, Sliders, Trash2, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import {
  BUSINESS_SCENARIO_PRESETS,
  PROVIDER_DEFAULT_MODELS,
  getLocalizedScenarioText,
  getLocalizedSeatRole,
  type BusinessScenarioSpec,
  type LlmProviderId,
  type RoomSeatConfig,
  type S12FilterSortMode,
} from './s12ScenarioModel';

interface S12ScenarioBuilderCardProps {
  scenario: BusinessScenarioSpec;
  scenarioEditorOpen: boolean;
  addAiOpen: boolean;
  filterSortMode: S12FilterSortMode;
  seatQuery: string;
  onFilterSortChange: (mode: S12FilterSortMode) => void;
  onSeatQueryChange: (q: string) => void;
  onToggleAddAi: () => void;
  onToggleScenarioEditor: () => void;
  onResetPreset: () => void;
  onChangeScenario: React.Dispatch<React.SetStateAction<BusinessScenarioSpec>>;
  onApplyPreset: (presetId: string) => void;
  onUpdateSeat: (seatIdx: number, patch: Partial<RoomSeatConfig>) => void;
  onRemoveSeat: (seatName: string) => void;
  onSaveScenario: () => void;
}

export const S12ScenarioBuilderCard: React.FC<S12ScenarioBuilderCardProps> = ({
  scenario,
  scenarioEditorOpen,
  addAiOpen,
  filterSortMode,
  seatQuery,
  onFilterSortChange,
  onSeatQueryChange,
  onToggleAddAi,
  onToggleScenarioEditor,
  onResetPreset,
  onChangeScenario,
  onApplyPreset,
  onUpdateSeat,
  onRemoveSeat,
  onSaveScenario,
}) => {
  const { locale, bi } = useI18n();
  const loc = getLocalizedScenarioText(scenario, locale);

  return (
    <>
      {/* Single Compact Unified Fill-Sort + Preset + Action Toolbar (0 duplicate title) */}
      <div
        data-testid="s12-unified-filter-sort-bar"
        className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] max-w-full"
      >
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 min-w-0 shrink-0 sm:shrink sm:flex-1">
          <select
            data-testid="s12-preset-select"
            aria-label={bi('Chọn kịch bản', 'Select scenario')}
            title={`${loc.name} · ${loc.industry}`}
            value={BUSINESS_SCENARIO_PRESETS.some((p) => p.id === scenario.id) ? scenario.id : ''}
            onChange={(e) => {
              if (e.target.value) onApplyPreset(e.target.value);
            }}
            className="h-9 sm:h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px] font-semibold text-[var(--text-primary)] max-w-[140px] sm:max-w-[230px] shrink-0"
          >
            <option value="" disabled>{bi('Kịch bản tùy biến', 'Custom Scenario')}</option>
            {BUSINESS_SCENARIO_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {getLocalizedScenarioText(p, locale).name}
              </option>
            ))}
          </select>

          <select
            data-testid="s12-filter-sort-select"
            aria-label={bi('Lọc và sắp xếp AI', 'Filter and sort AI seats')}
            value={filterSortMode}
            onChange={(e) => onFilterSortChange(e.target.value as S12FilterSortMode)}
            className="h-9 sm:h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] text-[var(--text-secondary)] max-w-[125px] sm:max-w-none shrink-0"
          >
            <option value="ALL_ORDER">{bi('Tất cả · Theo lượt', 'All · Turn Order')}</option>
            <option value="SORT_NAME">{bi('Sắp xếp: Tên A→Z', 'Sort: Name A→Z')}</option>
            <option value="SORT_PROVIDER">{bi('Sắp xếp: Hãng LLM', 'Sort: Provider')}</option>
            <option value="FILTER_GEMINI">{bi('Lọc: Gemini', 'Filter: Gemini')}</option>
            <option value="FILTER_GROQ">{bi('Lọc: Groq', 'Filter: Groq')}</option>
            <option value="FILTER_OPENROUTER">{bi('Lọc: OpenRouter', 'Filter: OpenRouter')}</option>
            <option value="FILTER_CLOUDFLARE">{bi('Lọc: Cloudflare', 'Filter: Cloudflare')}</option>
          </select>

          <div className="relative shrink-0">
            <Search className="w-3 h-3 text-[var(--text-muted)] absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              data-testid="s12-seat-search-input"
              value={seatQuery}
              onChange={(e) => onSeatQueryChange(e.target.value)}
              placeholder={bi('Tìm AI...', 'Search AI...')}
              className="h-9 sm:h-7 pl-6 pr-2 w-24 sm:w-36 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="s12-toggle-add-ai-btn"
            aria-expanded={addAiOpen}
            onClick={onToggleAddAi}
            className={`h-9 sm:h-7 px-2.5 sm:px-2 rounded-[var(--ui-radius-xs)] border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              addAiOpen
                ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            <Plus className="w-3 h-3" />
            <span>{bi('Thêm AI', 'Add AI')}</span>
          </button>

          <button
            type="button"
            data-testid="s12-toggle-scenario-btn"
            aria-expanded={scenarioEditorOpen}
            onClick={onToggleScenarioEditor}
            className={`h-9 sm:h-7 px-2.5 sm:px-2 rounded-[var(--ui-radius-xs)] border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              scenarioEditorOpen
                ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            <Sliders className="w-3 h-3" />
            <span>{bi('Kịch bản', 'Scenario')}</span>
          </button>

          <button
            type="button"
            data-testid="s12-reset-preset-btn"
            onClick={onResetPreset}
            title={bi('Đặt lại ghế về mặc định sạch', 'Reset seats to clean preset')}
            aria-label={bi('Đặt lại ghế mặc định', 'Reset seats to preset')}
            className="h-9 w-9 sm:h-7 sm:w-7 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {scenarioEditorOpen && (
        <div
          data-testid="s12-scenario-builder"
          className="p-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] space-y-2 text-[11.5px]"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <input
              data-testid="s12-scenario-name-input"
              value={loc.name}
              onChange={(e) =>
                onChangeScenario((p) => ({
                  ...p,
                  id: 'custom-scenario',
                  ...(locale === 'en' ? { scenarioNameEn: e.target.value } : { scenarioName: e.target.value }),
                }))
              }
              placeholder={bi('Tên kịch bản...', 'Scenario name...')}
              className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
            <input
              data-testid="s12-scenario-industry-input"
              value={loc.industry}
              onChange={(e) =>
                onChangeScenario((p) => ({
                  ...p,
                  id: 'custom-scenario',
                  ...(locale === 'en' ? { industryEn: e.target.value } : { industry: e.target.value }),
                }))
              }
              placeholder={bi('Ngành nghề...', 'Industry...')}
              className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
            />
          </div>
          <input
            data-testid="s12-scenario-goal-input"
            value={loc.goal}
            onChange={(e) =>
              onChangeScenario((p) => ({
                ...p,
                id: 'custom-scenario',
                ...(locale === 'en' ? { workflowGoalEn: e.target.value } : { workflowGoal: e.target.value }),
              }))
            }
            placeholder={bi('Mục tiêu luồng nghiệp vụ...', 'Workflow goal...')}
            className="w-full h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
          />

          <div className="space-y-1.5">
            {scenario.seats.map((seat, idx) => (
              <div
                key={seat.seatName}
                className="grid grid-cols-1 md:grid-cols-12 gap-1.5 items-center p-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
              >
                <span className="md:col-span-2 font-mono-tech font-bold text-[11px]">#{idx + 1} {seat.seatName}</span>
                <input
                  value={getLocalizedSeatRole(seat, locale)}
                  onChange={(e) =>
                    onUpdateSeat(idx, locale === 'en' ? { roleTitleEn: e.target.value } : { roleTitle: e.target.value })
                  }
                  placeholder={bi('Vai trò...', 'Role...')}
                  className="md:col-span-4 h-7 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
                />
                <select
                  value={seat.provider}
                  onChange={(e) => {
                    const prov = e.target.value as LlmProviderId;
                    onUpdateSeat(idx, { provider: prov, model: PROVIDER_DEFAULT_MODELS[prov] });
                  }}
                  className="md:col-span-2 h-7 px-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
                >
                  <option value="gemini">Gemini</option>
                  <option value="groq">Groq</option>
                  <option value="cloudflare">Cloudflare</option>
                  <option value="openrouter">OpenRouter</option>
                </select>
                <input
                  value={locale === 'en' ? seat.handoffRuleEn || seat.handoffRule : seat.handoffRule}
                  onChange={(e) =>
                    onUpdateSeat(idx, locale === 'en' ? { handoffRuleEn: e.target.value } : { handoffRule: e.target.value })
                  }
                  placeholder={bi('Luật bàn giao...', 'Handoff rule...')}
                  className="md:col-span-3 h-7 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => onRemoveSeat(seat.seatName)}
                  disabled={scenario.seats.length <= 1}
                  title={bi('Xóa ghế AI', 'Remove AI seat')}
                  className="md:col-span-1 h-7 px-2 rounded border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--status-danger)] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              data-testid="s12-save-scenario-btn"
              onClick={onSaveScenario}
              className="h-8 px-3 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold text-[11.5px] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{bi('Lưu (:8001)', 'Save (:8001)')}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

interface S12RosterBarProps {
  seats: RoomSeatConfig[];
  totalSeatsCount: number;
  addAiOpen: boolean;
  newAgentName: string;
  newAgentRole: string;
  newAgentProvider: LlmProviderId;
  onNameChange: (v: string) => void;
  onRoleChange: (v: string) => void;
  onProviderChange: (v: LlmProviderId) => void;
  onAddAgent: () => void;
  onRemoveSeat: (seatName: string) => void;
}

export const S12RosterBar: React.FC<S12RosterBarProps> = ({
  seats,
  totalSeatsCount,
  addAiOpen,
  newAgentName,
  newAgentRole,
  newAgentProvider,
  onNameChange,
  onRoleChange,
  onProviderChange,
  onAddAgent,
  onRemoveSeat,
}) => {
  const { locale, bi } = useI18n();
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:overflow-x-auto pb-0.5 max-w-full">
        <span className="shrink-0 px-2.5 py-1 rounded-[var(--ui-radius-xs)] border border-[var(--accent-primary)] bg-[var(--bg-elevated)] font-mono-tech text-[11px] font-bold">
          {bi('#0 RON (Chủ tọa)', '#0 RON (Chair)')}
        </span>
        {seats.map((seat, idx) => (
          <span
            key={seat.seatName}
            title={`${getLocalizedSeatRole(seat, locale)} (${seat.provider}/${seat.model})`}
            className="max-w-full sm:shrink-0 inline-flex items-center gap-1.5 px-2 py-1 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px] min-w-0"
          >
            <span className="truncate max-w-[240px] sm:max-w-none">#{idx + 1} {seat.seatName} · {getLocalizedSeatRole(seat, locale)}</span>
            {totalSeatsCount > 1 && (
              <button
                type="button"
                data-testid={`s12-remove-seat-${seat.seatName}`}
                onClick={() => onRemoveSeat(seat.seatName)}
                aria-label={bi(`Xóa ${seat.seatName}`, `Remove ${seat.seatName}`)}
                className="shrink-0 text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </span>
        ))}
        {seats.length === 0 && (
          <span className="text-[11px] text-[var(--text-muted)] italic px-1">
            {bi('Không có ghế khớp bộ lọc.', 'No seats match current filter.')}
          </span>
        )}
      </div>

      {addAiOpen && (
        <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <input
            data-testid="s12-add-agent-input"
            value={newAgentName}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder={bi('Tên AI (vd KILO-1)', 'AI name (e.g. KILO-1)')}
            className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px] w-32"
          />
          <input
            data-testid="s12-add-role-input"
            value={newAgentRole}
            onChange={(e) => onRoleChange(e.target.value)}
            placeholder={bi('Vai trò (vd Pháp chế)', 'Role (e.g. Compliance)')}
            className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11.5px] w-36"
          />
          <select
            aria-label={bi('Hãng LLM', 'LLM Provider')}
            value={newAgentProvider}
            onChange={(e) => onProviderChange(e.target.value as LlmProviderId)}
            className="h-7 px-1.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
          >
            <option value="openrouter">OpenRouter</option>
            <option value="gemini">Gemini</option>
            <option value="groq">Groq</option>
            <option value="cloudflare">Cloudflare</option>
          </select>
          <button
            type="button"
            data-testid="s12-add-agent-btn"
            onClick={onAddAgent}
            className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>{bi('Xác nhận thêm', 'Confirm Add')}</span>
          </button>
        </div>
      )}
    </div>
  );
};
