import React, { useState } from "react";
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2, X } from "lucide-react";
import { AVAILABLE_TOOLS, MODEL_PRESETS, PipelineStep } from "./types";

interface PipelineStepsDrawerProps {
  steps: PipelineStep[];
  onClose: () => void;
  onSaveStep: (step: Partial<PipelineStep>) => Promise<void>;
  onDeleteStep: (stepId: string) => Promise<void>;
  onReorderSteps: (orderedIds: string[]) => Promise<void>;
  editingStep: Partial<PipelineStep> | null;
  setEditingStep: (step: Partial<PipelineStep> | null) => void;
}

export const PipelineStepsDrawer: React.FC<PipelineStepsDrawerProps> = ({
  steps,
  onClose,
  onSaveStep,
  onDeleteStep,
  onReorderSteps,
  editingStep,
  setEditingStep,
}) => {
  const [saving, setSaving] = useState(false);

  const openNewStep = () => {
    const nextNum = steps.length + 1;
    setEditingStep({
      name: `Chuyên gia #${nextNum}`,
      handle: `chuyen_gia_${nextNum}`,
      title: "Chuyên viên Phân tích",
      industry: "Đa ngành",
      identity: "Súc tích, bám sát thực tế.",
      instructions: "Kế thừa kết quả bước trước và triển khai phần việc chuyên môn của bạn.",
      provider: "auto",
      model: "auto",
      runtime: "api",
      tools: ["artifacts"],
      color: "#FF790F",
      enabled: true,
    });
  };

  const moveStep = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    const copy = [...steps];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    await onReorderSteps(copy.map((s) => s.id));
  };

  const handleToggleEnabled = async (step: PipelineStep) => {
    await onSaveStep({ ...step, enabled: !step.enabled });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStep) return;
    setSaving(true);
    try {
      await onSaveStep(editingStep);
      setEditingStep(null);
    } finally {
      setSaving(false);
    }
  };

  const toggleTool = (tool: string) => {
    if (!editingStep) return;
    const cur = editingStep.tools || [];
    const next = cur.includes(tool) ? cur.filter((t) => t !== tool) : [...cur, tool];
    setEditingStep({ ...editingStep, tools: next });
  };

  return (
    <aside className="w-[340px] shrink-0 border-l border-[var(--rs-border)] bg-[var(--rs-surface)] flex flex-col h-full">
      <div className="px-4 py-3.5 border-b border-[var(--rs-border)] flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--rs-text)]">
            Đội hình Pipeline ({steps.filter((s) => s.enabled).length}/{steps.length})
          </h3>
          <p className="text-[11px] text-[var(--rs-text-muted)] mt-0.5">
            Chạy tuần tự 1 → N · hỗ trợ mở rộng 20+ vai
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={openNewStep}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF790F]/15 text-[#FF790F] hover:bg-[#FF790F]/25 text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Bước mới
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--rs-text-muted)] hover:text-[var(--rs-text)] hover:bg-[var(--rs-hover)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {editingStep ? (
        <form onSubmit={handleSubmitForm} className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[var(--rs-text)]">
              {editingStep.id ? "Chỉnh sửa Bước" : "Thêm Bước mới"}
            </span>
            <button
              type="button"
              onClick={() => setEditingStep(null)}
              className="text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]"
            >
              Quay lại
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[var(--rs-text-muted)]">Tên chuyên gia</span>
              <input
                required
                value={editingStep.name || ""}
                onChange={(e) => setEditingStep({ ...editingStep, name: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--rs-canvas)] border border-[var(--rs-border-strong)] text-[var(--rs-text)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--rs-text-muted)]">@handle</span>
              <input
                required
                value={editingStep.handle || ""}
                onChange={(e) => setEditingStep({ ...editingStep, handle: e.target.value.replace(/^@/, "") })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--rs-canvas)] border border-[var(--rs-border-strong)] text-[var(--rs-text)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[var(--rs-text-muted)]">Chức danh (Title)</span>
              <input
                value={editingStep.title || ""}
                onChange={(e) => setEditingStep({ ...editingStep, title: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--rs-canvas)] border border-[var(--rs-border-strong)] text-[var(--rs-text)]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--rs-text-muted)]">Ngành (Industry)</span>
              <input
                value={editingStep.industry || ""}
                onChange={(e) => setEditingStep({ ...editingStep, industry: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--rs-canvas)] border border-[var(--rs-border-strong)] text-[var(--rs-text)]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[var(--rs-text-muted)]">Bản sắc (Identity)</span>
            <input
              value={editingStep.identity || ""}
              onChange={(e) => setEditingStep({ ...editingStep, identity: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--rs-canvas)] border border-[var(--rs-border-strong)] text-[var(--rs-text)]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[var(--rs-text-muted)]">Chỉ dẫn nhiệm vụ (Instructions)</span>
            <textarea
              rows={3}
              value={editingStep.instructions || ""}
              onChange={(e) => setEditingStep({ ...editingStep, instructions: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--rs-canvas)] border border-[var(--rs-border-strong)] text-[var(--rs-text)]"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[var(--rs-text-muted)]">Model</span>
              <select
                value={`${editingStep.provider || "auto"}|${editingStep.model || "auto"}`}
                onChange={(e) => {
                  const [provider, model] = e.target.value.split("|");
                  setEditingStep({ ...editingStep, provider, model });
                }}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--rs-canvas)] border border-[var(--rs-border-strong)] text-[var(--rs-text)]"
              >
                {MODEL_PRESETS.map((m) => (
                  <option key={m.label} value={`${m.provider}|${m.model}`}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[var(--rs-text-muted)]">Runtime</span>
              <select
                value={editingStep.runtime || "api"}
                onChange={(e) => setEditingStep({ ...editingStep, runtime: e.target.value })}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--rs-canvas)] border border-[var(--rs-border-strong)] text-[var(--rs-text)]"
              >
                <option value="api">API Cloud</option>
                <option value="web">Web AI</option>
                <option value="local">Local AI</option>
              </select>
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-[var(--rs-text-muted)]">Công cụ (Tools)</span>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_TOOLS.map((tool) => {
                const active = (editingStep.tools || []).includes(tool);
                return (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => toggleTool(tool)}
                    className={`px-2 py-1 rounded-md border text-[11px] transition-colors ${
                      active
                        ? "bg-[#FF790F]/20 border-[#FF790F]/50 text-[#FF790F]"
                        : "bg-[var(--rs-subtle)] border-[var(--rs-border)] text-[var(--rs-text-muted)] hover:text-[var(--rs-text)]"
                    }`}
                  >
                    {tool}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2 rounded-lg bg-[#FF790F] text-black font-semibold hover:bg-[#ff8c32] disabled:opacity-50"
          >
            {saving ? "Đang lưu..." : "Lưu Bước"}
          </button>
        </form>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {steps.map((step, idx) => (
            <div
              key={step.id}
              className={`rounded-xl border p-3 transition-colors ${
                step.enabled
                  ? "bg-[var(--rs-elevated)] border-[var(--rs-border)]"
                  : "bg-[var(--rs-surface)] border-white/[0.04] opacity-55"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center text-black shrink-0"
                    style={{ backgroundColor: step.color || "#FF790F" }}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--rs-text)] truncate">
                      {step.name}
                    </div>
                    <div className="text-[11px] text-[var(--rs-text-muted)] truncate">
                      @{step.handle} · {step.title || step.industry}
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={step.enabled}
                  onChange={() => handleToggleEnabled(step)}
                  title="Bật/tắt bước này"
                  className="accent-[#FF790F] mt-1 cursor-pointer"
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                <span className="px-1.5 py-0.5 rounded bg-[var(--rs-hover)] text-[var(--rs-text-secondary)]">
                  {step.provider === "auto" ? "Auto-Model" : `${step.provider}/${step.model}`}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--rs-hover)] text-[var(--rs-text-muted)] uppercase">
                  {step.runtime}
                </span>
                {(step.tools || []).slice(0, 3).map((t) => (
                  <span key={t} className="px-1.5 py-0.5 rounded bg-[#FF790F]/10 text-[#FF790F]/90">
                    {t}
                  </span>
                ))}
              </div>

              <div className="mt-2.5 pt-2 border-t border-white/[0.05] flex items-center justify-between text-[var(--rs-text-muted)]">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveStep(idx, -1)}
                    className="p-1 rounded hover:bg-[var(--rs-elevated)] disabled:opacity-30"
                    title="Đẩy lên trước"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === steps.length - 1}
                    onClick={() => moveStep(idx, 1)}
                    className="p-1 rounded hover:bg-[var(--rs-elevated)] disabled:opacity-30"
                    title="Đẩy xuống sau"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingStep(step)}
                    className="p-1 rounded hover:bg-[var(--rs-elevated)] hover:text-[var(--rs-text)]"
                    title="Chỉnh sửa"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteStep(step.id)}
                    className="p-1 rounded hover:bg-red-500/20 hover:text-red-400"
                    title="Xóa bước"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
};
