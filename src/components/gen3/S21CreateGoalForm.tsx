import React from 'react';
import { Plus, Target } from 'lucide-react';
import type { ProjectGoalInput } from './s21ProjectGoalHelpers';

interface S21CreateGoalFormProps {
  form: ProjectGoalInput;
  formErrors: Record<string, string>;
  saveBanner: string | null;
  onChange: (next: ProjectGoalInput) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const S21CreateGoalForm: React.FC<S21CreateGoalFormProps> = ({
  form,
  formErrors,
  saveBanner,
  onChange,
  onSubmit,
}) => (
  <form
    data-testid="s21-create-project-form"
    onSubmit={onSubmit}
    className="p-4 rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3"
  >
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-[15px] font-bold text-[var(--text-primary)] flex items-center gap-2">
        <Target className="w-4 h-4 text-[var(--accent-primary)]" />
        <span>Tạo Project = Goal (Bắt buộc Goal / Đầu ra FG / KPI / Leadtime)</span>
      </h2>
      {saveBanner && (
        <span data-testid="s21-save-success" className="font-mono-tech text-[11px] text-[var(--status-ok)]">
          {saveBanner}
        </span>
      )}
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
      <input
        data-testid="s21-input-name"
        value={form.name}
        onChange={(e) => onChange({ ...form, name: e.target.value })}
        placeholder="Tên Project *"
        className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px]"
      />
      <input
        data-testid="s21-input-goal"
        value={form.goal}
        onChange={(e) => onChange({ ...form, goal: e.target.value })}
        placeholder="Mục tiêu (Goal) *"
        className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px]"
      />
      <input
        data-testid="s21-input-fg"
        value={form.fgOutput}
        onChange={(e) => onChange({ ...form, fgOutput: e.target.value })}
        placeholder="Đầu ra Thành phẩm (FG) *"
        className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px]"
      />
      <input
        data-testid="s21-input-kpi"
        value={form.kpi}
        onChange={(e) => onChange({ ...form, kpi: e.target.value })}
        placeholder="Chỉ số KPI *"
        className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px]"
      />
      <input
        data-testid="s21-input-leadtime"
        value={form.leadtime}
        onChange={(e) => onChange({ ...form, leadtime: e.target.value })}
        placeholder="Leadtime *"
        className="h-8 px-2.5 rounded-[var(--ui-radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[12.5px]"
      />
      <button
        type="submit"
        data-testid="s21-save-project-btn"
        className="h-8 px-3 rounded-[var(--ui-radius-xs)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Lưu PRJ-GOAL-*</span>
      </button>
    </div>

    {Object.keys(formErrors).length > 0 && (
      <div
        data-testid="s21-form-error"
        className="p-2 rounded-[var(--ui-radius-xs)] border border-[var(--status-danger)] bg-[var(--bg-elevated)] text-[11.5px] text-[var(--status-danger)]"
      >
        {Object.values(formErrors).join(' · ')}
      </div>
    )}
  </form>
);
