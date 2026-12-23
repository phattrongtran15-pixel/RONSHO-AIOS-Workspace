import React from 'react';
import { Briefcase, Plus, Save, Trash2 } from 'lucide-react';
import {
  BUSINESS_SCENARIO_PRESETS,
  PROVIDER_DEFAULT_MODELS,
  type BusinessScenarioSpec,
  type LlmProviderId,
  type RoomSeatConfig,
} from './s12ScenarioModel';

interface S12ScenarioBuilderCardProps {
  scenario: BusinessScenarioSpec;
  scenarioEditorOpen: boolean;
  onChangeScenario: React.Dispatch<React.SetStateAction<BusinessScenarioSpec>>;
  onApplyPreset: (presetId: string) => void;
  onUpdateSeat: (seatIdx: number, patch: Partial<RoomSeatConfig>) => void;
  onRemoveSeat: (seatName: string) => void;
  onSaveScenario: () => void;
}

export const S12ScenarioBuilderCard: React.FC<S12ScenarioBuilderCardProps> = ({
  scenario,
  scenarioEditorOpen,
  onChangeScenario,
  onApplyPreset,
  onUpdateSeat,
  onRemoveSeat,
  onSaveScenario,
}) => (
  <>
    <div className="px-3 py-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
      <div className="flex items-center gap-2 min-w-0">
        <Briefcase className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
        <span className="font-semibold text-[var(--text-primary)] truncate">{scenario.scenarioName}</span>
        <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] font-mono-tech text-[10px] text-[var(--text-secondary)]">
          {scenario.industry}
        </span>
      </div>
      <select
        data-testid="s12-preset-select"
        aria-label="Chọn kịch bản nghiệp vụ mẫu"
        value={BUSINESS_SCENARIO_PRESETS.some((p) => p.id === scenario.id) ? scenario.id : ''}
        onChange={(e) => {
          if (e.target.value) onApplyPreset(e.target.value);
        }}
        className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
      >
        <option value="" disabled>Mẫu nghiệp vụ nhanh...</option>
        {BUSINESS_SCENARIO_PRESETS.map((p) => (
          <option key={p.id} value={p.id}>{p.scenarioName}</option>
        ))}
      </select>
    </div>

    {scenarioEditorOpen && (
      <div
        data-testid="s12-scenario-builder"
        className="p-3 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] space-y-2.5 text-[11.5px]"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <input
            data-testid="s12-scenario-name-input"
            value={scenario.scenarioName}
            onChange={(e) => onChangeScenario((p) => ({ ...p, scenarioName: e.target.value, id: 'custom-scenario' }))}
            placeholder="Tên kịch bản nghiệp vụ..."
            className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
          />
          <input
            data-testid="s12-scenario-industry-input"
            value={scenario.industry}
            onChange={(e) => onChangeScenario((p) => ({ ...p, industry: e.target.value, id: 'custom-scenario' }))}
            placeholder="Ngành nghề (vd: Bán lẻ, Tài chính, AIOS...)"
            className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
          />
        </div>
        <input
          data-testid="s12-scenario-goal-input"
          value={scenario.workflowGoal}
          onChange={(e) => onChangeScenario((p) => ({ ...p, workflowGoal: e.target.value, id: 'custom-scenario' }))}
          placeholder="Mục tiêu luồng nghiệp vụ..."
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
                value={seat.roleTitle}
                onChange={(e) => onUpdateSeat(idx, { roleTitle: e.target.value })}
                placeholder="Vai trò trong luồng..."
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
                value={seat.handoffRule}
                onChange={(e) => onUpdateSeat(idx, { handoffRule: e.target.value })}
                placeholder="Luật bàn giao..."
                className="md:col-span-3 h-7 px-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px]"
              />
              <button
                type="button"
                onClick={() => onRemoveSeat(seat.seatName)}
                disabled={scenario.seats.length <= 1}
                title="Xóa ghế AI"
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
            <span>Lưu kịch bản (:8001)</span>
          </button>
        </div>
      </div>
    )}
  </>
);

interface S12RosterBarProps {
  seats: RoomSeatConfig[];
  newAgentName: string;
  newAgentRole: string;
  newAgentProvider: LlmProviderId;
  onNameChange: (v: string) => void;
  onRoleChange: (v: string) => void;
  onProviderChange: (v: LlmProviderId) => void;
  onAddAgent: () => void;
}

export const S12RosterBar: React.FC<S12RosterBarProps> = ({
  seats,
  newAgentName,
  newAgentRole,
  newAgentProvider,
  onNameChange,
  onRoleChange,
  onProviderChange,
  onAddAgent,
}) => (
  <div className="flex flex-wrap items-center gap-1.5">
    <span className="px-2.5 py-1 rounded-[var(--ui-radius-xs)] border border-[var(--accent-primary)] bg-[var(--bg-elevated)] font-mono-tech text-[11px] font-bold">
      #0 RON (Chủ tọa)
    </span>
    {seats.map((seat, idx) => (
      <span
        key={seat.seatName}
        title={`${seat.roleTitle} (${seat.provider}/${seat.model})`}
        className="px-2.5 py-1 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono-tech text-[11px]"
      >
        #{idx + 1} {seat.seatName} · {seat.roleTitle}
      </span>
    ))}
    <input
      data-testid="s12-add-agent-input"
      value={newAgentName}
      onChange={(e) => onNameChange(e.target.value)}
      placeholder="Tên AI (vd KILO-1)"
      className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] w-32"
    />
    <input
      data-testid="s12-add-role-input"
      value={newAgentRole}
      onChange={(e) => onRoleChange(e.target.value)}
      placeholder="Vai trò (vd Pháp chế)..."
      className="h-7 px-2 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11.5px] w-36"
    />
    <select
      aria-label="Hãng LLM cho AI mới"
      value={newAgentProvider}
      onChange={(e) => onProviderChange(e.target.value as LlmProviderId)}
      className="h-7 px-1.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px]"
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
      className="h-7 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
    >
      <Plus className="w-3 h-3" />
      <span>Thêm AI</span>
    </button>
  </div>
);
