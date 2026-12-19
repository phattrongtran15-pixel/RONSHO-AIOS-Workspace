import React, { useEffect, useState } from "react";
import { Plus, RefreshCw, ShieldAlert, SlidersHorizontal, Sparkles, Trash2, Check } from "lucide-react";
import type { ThinkingBudget } from "../../contracts/harness";
import type { WorkspacePreferences } from "./types";
import { ToggleSwitch } from "./GeneralSections";
import { OperatingPipelineEditor } from "./OperatingPipelineEditor";
import { IndustryPacksPanel } from "./IndustryPacksPanel";

interface ThinkingModeItem {
  mode_id: string; label: string; label_vi: string; is_builtin: boolean;
  description: string; primary_axis: string; secondary_axis: string;
  trigger_keywords: string[]; allow_tools: boolean; allow_write: boolean;
  max_loops: number; anti_stuck_steps: number; cross_provider_audit: boolean;
  framework_steps: string[]; enabled: boolean;
}
interface BrainConfigState {
  sticky_session_enabled: boolean; action_first_enabled: boolean;
  anti_stuck_web_steps: number; ban_tier_c_browser: boolean;
  auto_scan_interval_hours: number; default_location: string;
  default_currency: string; default_timezone: string; auto_recode_threshold: number;
}
const AXES = [
  { id: "speed", label: "Tốc độ nhanh" },
  { id: "reasoning", label: "Suy luận sâu" },
  { id: "coding", label: "Lập trình / Debug" },
  { id: "tools", label: "Gọi công cụ" },
  { id: "long_read", label: "Đọc dài 1M" },
  { id: "vietnamese", label: "Tiếng Việt / Tài liệu" },
];
const BUDGET_OPTIONS: { value: ThinkingBudget; label: string }[] = [
  { value: "off", label: "Off" }, { value: "low", label: "Low" },
  { value: "medium", label: "Med" }, { value: "high", label: "High" },
];

export const ThinkingBrainModesPanel: React.FC<{
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}> = ({ preferences, onUpdatePreferences }) => {
  const [modes, setModes] = useState<ThinkingModeItem[]>([]);
  const [cfg, setCfg] = useState<BrainConfigState | null>(null);
  const [ctxProfiles, setCtxProfiles] = useState<Record<string, any>>({});
  const [routeMap, setRouteMap] = useState<Record<string, { primary?: { display_name: string; provider: string; tier: string }; fallbacks?: Array<{ display_name: string; provider: string }> }>>({});
  const [selectedId, setSelectedId] = useState<string>("ask");
  const [showNew, setShowNew] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newAxis, setNewAxis] = useState("reasoning");
  const [newKeywords, setNewKeywords] = useState("");
  const [newSteps, setNewSteps] = useState("1. Chốt mục tiêu chính\n2. Hành động trực tiếp bằng dữ kiện thật\n3. Kết luận ngắn gọn có bảng đối chiếu");
  const [notice, setNotice] = useState("");

  const loadData = async () => {
    try {
      const res = await fetch("/api/v1/workspace/brain/overview");
      if (!res.ok) return;
      const d = await res.json();
      if (Array.isArray(d.modes)) setModes(d.modes);
      if (d.config) setCfg(d.config);
      if (d.mode_context_profiles) setCtxProfiles(d.mode_context_profiles);
      if (Array.isArray(d.mode_routing_map)) { const rm: Record<string, any> = {}; d.mode_routing_map.forEach((x: any) => { rm[x.mode_id] = x; }); setRouteMap(rm); }
    } catch {}
  };
  useEffect(() => { void loadData(); }, []);
  const flash = (msg: string) => { setNotice(msg); window.setTimeout(() => setNotice(""), 2200); };
  const patchCfg = async (patch: Partial<BrainConfigState>) => {
    const res = await fetch("/api/v1/workspace/brain/config", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    if (res.ok) { const d = await res.json(); setCfg(d.config); flash("Đã lưu cấu hình tư duy"); }
  };
  const saveMode = async (m: ThinkingModeItem) => {
    const res = await fetch("/api/v1/workspace/brain/modes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(m) });
    if (res.ok) { await loadData(); flash(`Đã lưu Mode ${m.label}`); }
  };
  const createCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const res = await fetch("/api/v1/workspace/brain/modes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: newLabel.trim(), label_vi: newLabel.trim(), description: newDesc.trim(), primary_axis: newAxis, secondary_axis: "speed", trigger_keywords: newKeywords.split(",").map((x) => x.trim()).filter(Boolean), framework_steps: newSteps.split("\n").map((x) => x.trim()).filter(Boolean), allow_tools: true, max_loops: 4, anti_stuck_steps: 2 }) });
    if (res.ok) { const d = await res.json(); setShowNew(false); setNewLabel(""); setNewDesc(""); setNewKeywords(""); await loadData(); if (d.mode?.mode_id) setSelectedId(d.mode.mode_id); flash("Đã tạo Mode Custom mới"); }
  };
  const removeMode = async (modeId: string) => {
    const res = await fetch(`/api/v1/workspace/brain/modes/${encodeURIComponent(modeId)}`, { method: "DELETE" });
    if (res.ok) { setSelectedId("ask"); await loadData(); flash("Đã xóa Mode Custom"); }
  };

  const active = modes.find((m) => m.mode_id === selectedId) || modes[0];
  return (
    <div className="space-y-4" data-testid="thinking-brain-modes-panel">
      {notice && <div className="px-3 py-1.5 rounded-lg text-xs font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5" />{notice}</div>}
      <OperatingPipelineEditor onSavedNotice={flash} />
      {cfg && (
        <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--rs-text)]"><Sparkles className="w-4 h-4 text-[#FF790F]" />Luật Chủ Động (Action-First) &amp; Hồ sơ Nền Mặc định</div>
            <ToggleSwitch checked={cfg.action_first_enabled} onChange={(v) => void patchCfg({ action_first_enabled: v })} ariaLabel="Action-First" />
          </div>
          <p className="text-[11px] text-[var(--rs-text-secondary)]">Tự áp hồ sơ mặc định (TP.HCM, VND) để trả kết quả thật trước, chỉ hỏi ngược với thao tác không thể hoàn tác. Web bị pop-up chặn quá trần bước sẽ tự chuyển tìm kiếm tổng hợp.</p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <label className="space-y-1 text-[11px] text-[var(--rs-text-secondary)]"><span>Khu vực mặc định</span><input value={cfg.default_location} onChange={(e) => setCfg({ ...cfg, default_location: e.target.value })} onBlur={() => void patchCfg({ default_location: cfg.default_location })} className="w-full h-8 px-2.5 rounded-lg bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
            <label className="space-y-1 text-[11px] text-[var(--rs-text-secondary)]"><span>Tiền tệ</span><input value={cfg.default_currency} onChange={(e) => setCfg({ ...cfg, default_currency: e.target.value })} onBlur={() => void patchCfg({ default_currency: cfg.default_currency })} className="w-full h-8 px-2.5 rounded-lg bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
            <label className="space-y-1 text-[11px] text-[var(--rs-text-secondary)]"><span>Múi giờ</span><input value={cfg.default_timezone} onChange={(e) => setCfg({ ...cfg, default_timezone: e.target.value })} onBlur={() => void patchCfg({ default_timezone: cfg.default_timezone })} className="w-full h-8 px-2.5 rounded-lg bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
            <label className="space-y-1 text-[11px] text-[var(--rs-text-secondary)]"><span>Thoát bẫy Web ({cfg.anti_stuck_web_steps} bước)</span><input type="range" min={1} max={5} value={cfg.anti_stuck_web_steps} onChange={(e) => void patchCfg({ anti_stuck_web_steps: Number(e.target.value) })} className="w-full accent-[#FF790F]" /></label>
          </div>
        </div>
      )}
      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2"><span className="text-xs font-semibold text-[var(--rs-text)] block">Ngân sách suy nghĩ (Thinking Budget)</span><div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[var(--rs-elevated)] border border-[var(--rs-border)]">{BUDGET_OPTIONS.map((b) => (<button key={b.value} type="button" onClick={() => onUpdatePreferences({ defaultThinkingBudget: b.value })} className={`h-8 rounded-md text-xs font-medium ${preferences.defaultThinkingBudget === b.value ? "bg-[#FF790F] text-[#080A09] font-semibold" : "text-[var(--rs-text-secondary)]"}`}>{b.label}</button>))}</div></div>
        <div className="flex items-center justify-between gap-3"><div><div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><ShieldAlert className="w-3.5 h-3.5 text-[#FF790F]" />Chốt duyệt An toàn &amp; GP-07</div><p className="text-[11px] text-[var(--rs-text-secondary)] mt-0.5">Hỏi duyệt trước khi sửa file nhạy cảm; Mode Test/Audit tự ép khác hãng với Build.</p></div><ToggleSwitch checked={preferences.approvalGateEnabled} onChange={(v) => onUpdatePreferences({ approvalGateEnabled: v })} ariaLabel="Approval Gate" /></div>
      </div>
      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><SlidersHorizontal className="w-4 h-4 text-[#FF790F]" />8 Chế độ Hành vi Chuẩn &amp; Mode Custom ({modes.length})</div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => void loadData()} className="h-7 px-2.5 rounded-lg border border-[var(--rs-border)] text-[11px] text-[var(--rs-text-secondary)] inline-flex items-center gap-1"><RefreshCw className="w-3 h-3" />Tải lại</button>
            <button type="button" onClick={() => setShowNew((v) => !v)} className="h-7 px-2.5 rounded-lg bg-[#FF790F] text-[#080A09] text-[11px] font-semibold inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Thêm Mode Custom</button>
          </div>
        </div>
        {showNew && (
          <form onSubmit={(e) => void createCustom(e)} className="rounded-lg border border-[#FF790F]/40 bg-[var(--rs-elevated)] p-3 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input required value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Tên Mode (vd: Supply Chain)" className="h-8 px-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" />
              <select value={newAxis} onChange={(e) => setNewAxis(e.target.value)} className="h-8 px-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]">{AXES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select>
              <input value={newKeywords} onChange={(e) => setNewKeywords(e.target.value)} placeholder="Từ khóa kích hoạt (dấu phẩy)" className="h-8 px-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" />
            </div>
            <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Mô tả ngắn vai trò Mode" className="w-full h-8 px-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" />
            <textarea rows={3} value={newSteps} onChange={(e) => setNewSteps(e.target.value)} className="w-full p-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs font-mono text-[var(--rs-text)]" />
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowNew(false)} className="h-7 px-3 rounded-lg border border-[var(--rs-border)] text-xs text-[var(--rs-text-secondary)]">Hủy</button><button type="submit" className="h-7 px-3 rounded-lg bg-[#FF790F] text-[#080A09] text-xs font-semibold">Tạo Mode</button></div>
          </form>
        )}
        <div className="flex flex-wrap gap-1.5">{modes.map((m) => (<button key={m.mode_id} type="button" onClick={() => setSelectedId(m.mode_id)} className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border ${active?.mode_id === m.mode_id ? "bg-[#FF790F] text-[#080A09] border-[#FF790F] font-semibold" : "bg-[var(--rs-elevated)] text-[var(--rs-text-secondary)] border-[var(--rs-border)]"}`}>{m.label}{!m.is_builtin ? " ★" : ""}</button>))}</div>
        {active && (
          <div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-xs font-semibold text-[var(--rs-text)]">{active.label} — {active.label_vi}</div><p className="text-[11px] text-[var(--rs-text-secondary)]">{active.description}</p></div><div className="flex items-center gap-2">{!active.is_builtin && <button type="button" onClick={() => void removeMode(active.mode_id)} className="h-7 px-2 rounded border border-red-500/40 text-red-500 text-[11px] inline-flex items-center gap-1"><Trash2 className="w-3 h-3" />Xóa</button>}<button type="button" onClick={() => void saveMode(active)} className="h-7 px-3 rounded-lg bg-[#164E3F] text-[#F3EEDF] text-[11px] font-semibold">Lưu Mode này</button></div></div>
            {routeMap[active.mode_id]?.primary && (<div className="rounded-lg border border-[#FF790F]/35 bg-[var(--rs-surface)] px-3 py-2 text-[11px] flex flex-wrap items-center gap-1.5"><span className="px-1.5 py-0.5 rounded bg-[#FF790F] text-[#080A09] text-[9.5px] font-mono font-bold">MODEL MAP</span><strong className="text-[var(--rs-text)]">{routeMap[active.mode_id].primary?.display_name}</strong><span className="font-mono text-[10px] text-[var(--rs-text-muted)]">({routeMap[active.mode_id].primary?.provider} · Hạng {routeMap[active.mode_id].primary?.tier})</span>{(routeMap[active.mode_id].fallbacks?.length ?? 0) > 0 && <span className="font-mono text-[10px] text-[var(--rs-text-secondary)]">→ {routeMap[active.mode_id].fallbacks?.map((f) => f.display_name).join(" → ")}</span>}</div>)}
            {ctxProfiles[active.mode_id] && (<div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface)] px-3 py-2 text-[10.5px] font-mono text-[var(--rs-text-secondary)] space-y-1"><div><strong className="text-[var(--rs-text)]">Broker Context Profile:</strong> Tree={ctxProfiles[active.mode_id].include_workspace_tree ? "ON" : "OFF (Nhẹ)"} · Web2Stage={ctxProfiles[active.mode_id].prefetch_web_2stage ? "ON" : "OFF"} · Pull-on-Miss=recall_session</div><div className="truncate">Allowed: {(ctxProfiles[active.mode_id].allowed_tools ?? []).join(", ")}</div>{(ctxProfiles[active.mode_id].blocked_tools ?? []).length > 0 && <div className="truncate text-amber-700 dark:text-amber-300">Blocked: {ctxProfiles[active.mode_id].blocked_tools.join(", ")}</div>}</div>)}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
              <label className="space-y-1 text-[var(--rs-text-secondary)]"><span>Trục Model ưu tiên</span><select value={active.primary_axis} onChange={(e) => setModes((prev) => prev.map((x) => x.mode_id === active.mode_id ? { ...x, primary_axis: e.target.value } : x))} className="w-full h-8 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]">{AXES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
              <label className="space-y-1 text-[var(--rs-text-secondary)]"><span>Trần vòng lặp ({active.max_loops})</span><input type="number" min={1} max={12} value={active.max_loops} onChange={(e) => setModes((prev) => prev.map((x) => x.mode_id === active.mode_id ? { ...x, max_loops: Number(e.target.value) } : x))} className="w-full h-8 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
              <label className="space-y-1 text-[var(--rs-text-secondary)]"><span>Từ khóa Auto-Route</span><input value={active.trigger_keywords.join(", ")} onChange={(e) => setModes((prev) => prev.map((x) => x.mode_id === active.mode_id ? { ...x, trigger_keywords: e.target.value.split(",").map((k) => k.trim()).filter(Boolean) } : x))} className="w-full h-8 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></label>
            </div>
            <label className="space-y-1 block text-[11px] text-[var(--rs-text-secondary)]"><span>Khung Tư duy nạp cho Model (mỗi dòng 1 bước)</span><textarea rows={4} value={active.framework_steps.join("\n")} onChange={(e) => setModes((prev) => prev.map((x) => x.mode_id === active.mode_id ? { ...x, framework_steps: e.target.value.split("\n") } : x))} className="w-full p-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs font-mono text-[var(--rs-text)]" /></label>
          </div>
        )}
      </div>
      <IndustryPacksPanel onSavedNotice={flash} />
    </div>
  );
};
