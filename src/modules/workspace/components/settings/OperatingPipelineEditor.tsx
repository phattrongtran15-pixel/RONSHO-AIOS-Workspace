import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Check, RotateCcw, Save, Workflow } from "lucide-react";
import { ToggleSwitch } from "./GeneralSections";

export interface OperatingPipelineStep {
  step_id: string; order_index: number; title_vi: string; description_vi: string;
  enabled: boolean; control_instruction_en: string; params: Record<string, any>;
}

export const OperatingPipelineEditor: React.FC<{ onSavedNotice?: (msg: string) => void }> = ({ onSavedNotice }) => {
  const [steps, setSteps] = useState<OperatingPipelineStep[]>([]);
  const [isCustom, setIsCustom] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState("");
  const notify = (msg: string) => { setLocalNotice(msg); onSavedNotice?.(msg); window.setTimeout(() => setLocalNotice(""), 2400); };
  const loadPipeline = async () => { try { const r = await fetch("/api/v1/workspace/brain/pipeline"); if (!r.ok) return; const d = await r.json(); if (Array.isArray(d.steps)) setSteps(d.steps); setIsCustom(Boolean(d.is_customized)); } catch {} };
  useEffect(() => { void loadPipeline(); }, []);
  const moveStep = (idx: number, dir: -1 | 1) => { const t = idx + dir; if (t < 0 || t >= steps.length) return; const nx = [...steps]; const [p] = nx.splice(idx, 1); nx.splice(t, 0, p); setSteps(nx.map((s, i) => ({ ...s, order_index: i + 1 }))); };
  const patchStep = (id: string, patch: Partial<OperatingPipelineStep>) => setSteps((prev) => prev.map((s) => (s.step_id === id ? { ...s, ...patch } : s)));
  const patchParam = (id: string, k: string, v: any) => setSteps((prev) => prev.map((s) => (s.step_id === id ? { ...s, params: { ...(s.params || {}), [k]: v } } : s)));
  const saveAll = async () => { setSaving(true); try { const r = await fetch("/api/v1/workspace/brain/pipeline", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ steps }) }); if (r.ok) { const d = await r.json(); if (Array.isArray(d.steps)) setSteps(d.steps); setIsCustom(true); notify("Đã lưu thứ tự & nội dung Quy trình Vận hành"); } } finally { setSaving(false); } };
  const resetDefault = async () => { setSaving(true); try { const r = await fetch("/api/v1/workspace/brain/pipeline/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }); if (r.ok) { const d = await r.json(); if (Array.isArray(d.steps)) setSteps(d.steps); setIsCustom(false); notify("Đã khôi phục Quy trình mặc định 6 tầng"); } } finally { setSaving(false); } };
  return (
    <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3" data-testid="operating-pipeline-editor">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><Workflow className="w-4 h-4 text-[#FF790F]" /><span>Quy trình Vận hành Thực chiến ({steps.filter((s) => s.enabled).length}/{steps.length} tầng bật)</span>{isCustom && <span className="px-1.5 py-0.5 rounded bg-[#FF790F]/15 text-[#D96200] dark:text-[#FF9A44] text-[9.5px] font-mono">ĐÃ TÙY CHỈNH</span>}</div>
          <p className="text-[11px] text-[var(--rs-text-secondary)] mt-0.5">Chủ động đảo thứ tự (↑/↓), bật/tắt hoặc sửa chỉ dẫn điều phối Tiếng Anh từng tầng — thay đổi ăn thẳng vào JSON Broker (đầu ra luôn khóa Tiếng Việt).</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" disabled={saving} onClick={() => void resetDefault()} className="h-7 px-2.5 rounded-lg border border-[var(--rs-border)] text-[11px] text-[var(--rs-text-secondary)] inline-flex items-center gap-1"><RotateCcw className="w-3 h-3" />Mặc định</button>
          <button type="button" disabled={saving} onClick={() => void saveAll()} className="h-7 px-3 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] disabled:opacity-50 text-[#080A09] text-[11px] font-semibold inline-flex items-center gap-1"><Save className="w-3 h-3" />{saving ? "Đang lưu..." : "Lưu Quy trình"}</button>
        </div>
      </div>
      {localNotice && <div className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5" />{localNotice}</div>}
      <div className="space-y-2">
        {steps.map((st, idx) => {
          const isOpen = expandedId === st.step_id;
          return (
            <div key={st.step_id} className={`rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-2.5 space-y-2 ${st.enabled ? "" : "opacity-60"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" onClick={() => setExpandedId(isOpen ? null : st.step_id)} className="flex items-center gap-2 text-left min-w-0 flex-1">
                  <span className="h-5 w-5 rounded-md bg-[#FF790F] text-[#080A09] text-[10.5px] font-mono font-bold inline-flex items-center justify-center shrink-0">{idx + 1}</span>
                  <div className="min-w-0"><div className="text-xs font-semibold text-[var(--rs-text)] truncate">{st.title_vi}</div><div className="text-[10.5px] text-[var(--rs-text-secondary)] truncate">{st.description_vi}</div></div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" disabled={idx === 0} onClick={() => moveStep(idx, -1)} aria-label="Move up" className="h-6 w-6 rounded border border-[var(--rs-border)] bg-[var(--rs-surface)] disabled:opacity-35 inline-flex items-center justify-center text-[var(--rs-text-secondary)]"><ArrowUp className="w-3 h-3" /></button>
                  <button type="button" disabled={idx === steps.length - 1} onClick={() => moveStep(idx, 1)} aria-label="Move down" className="h-6 w-6 rounded border border-[var(--rs-border)] bg-[var(--rs-surface)] disabled:opacity-35 inline-flex items-center justify-center text-[var(--rs-text-secondary)]"><ArrowDown className="w-3 h-3" /></button>
                  <ToggleSwitch checked={st.enabled} onChange={(v) => patchStep(st.step_id, { enabled: v })} ariaLabel={st.step_id} />
                </div>
              </div>
              {isOpen && (
                <div className="pt-2 border-t border-[var(--rs-border)] space-y-2 text-[11px]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="space-y-1 text-[var(--rs-text-secondary)]"><span>Tên hiển thị bước</span><input value={st.title_vi} onChange={(e) => patchStep(st.step_id, { title_vi: e.target.value })} className="w-full h-8 px-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
                    <label className="space-y-1 text-[var(--rs-text-secondary)]"><span>Mô tả vai trò</span><input value={st.description_vi} onChange={(e) => patchStep(st.step_id, { description_vi: e.target.value })} className="w-full h-8 px-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
                  </div>
                  <label className="space-y-1 block text-[var(--rs-text-secondary)]"><span>Chỉ dẫn điều phối Tiếng Anh (bơm thẳng vào JSON Broker)</span><textarea rows={2} value={st.control_instruction_en} onChange={(e) => patchStep(st.step_id, { control_instruction_en: e.target.value })} className="w-full p-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs font-mono text-[var(--rs-text)]" /></label>
                  {st.step_id === "tier1_baseline" && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <label className="space-y-1 text-[var(--rs-text-secondary)]"><span>Ngôn ngữ đầu ra</span><input value={String(st.params?.output_language ?? "Vietnamese")} onChange={(e) => patchParam(st.step_id, "output_language", e.target.value)} className="w-full h-8 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
                      <label className="space-y-1 text-[var(--rs-text-secondary)]"><span>Gọi chủ nhân</span><input value={String(st.params?.address_user ?? "anh Ron")} onChange={(e) => patchParam(st.step_id, "address_user", e.target.value)} className="w-full h-8 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
                      <label className="space-y-1 text-[var(--rs-text-secondary)]"><span>AI tự xưng</span><input value={String(st.params?.self_pronoun ?? "em")} onChange={(e) => patchParam(st.step_id, "self_pronoun", e.target.value)} className="w-full h-8 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
                    </div>
                  )}
                  {st.step_id === "tier3_broker_grants" && (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1 text-[var(--rs-text-secondary)]"><span>Max Lazy Skills</span><input type="number" min={0} max={5} value={Number(st.params?.max_lazy_skills ?? 3)} onChange={(e) => patchParam(st.step_id, "max_lazy_skills", Number(e.target.value))} className="w-full h-8 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
                      <label className="space-y-1 text-[var(--rs-text-secondary)]"><span>Trần Web chống kẹt</span><input type="number" min={1} max={5} value={Number(st.params?.anti_stuck_web_steps ?? 2)} onChange={(e) => patchParam(st.step_id, "anti_stuck_web_steps", Number(e.target.value))} className="w-full h-8 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
                    </div>
                  )}
                  {st.step_id === "tier4_memory_prefetch" && (
                    <label className="space-y-1 block text-[var(--rs-text-secondary)]"><span>Số dòng Mục lục Con trỏ (Pointer Index)</span><input type="number" min={0} max={15} value={Number(st.params?.pointer_limit ?? 10)} onChange={(e) => patchParam(st.step_id, "pointer_limit", Number(e.target.value))} className="w-full h-8 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
