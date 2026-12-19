import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight, GitBranch, LayoutGrid, Pin, PinOff, RotateCcw, ShieldCheck, Sparkles, Users } from "lucide-react";

export interface RoutingSlotNode { model_id: string; display_name: string; provider: string; tier: string; win_rate_pct?: number; }
export interface ModeRouteMapItem {
  mode_id: string; label: string; label_vi: string; primary_axis: string; secondary_axis: string; cross_provider_audit: boolean;
  primary: RoutingSlotNode | null; backup_1?: RoutingSlotNode | null; backup_2?: RoutingSlotNode | null; backup_3?: RoutingSlotNode | null; offline?: RoutingSlotNode | null;
  terminal_policy?: string; ollama_automation_only?: boolean; fallbacks: RoutingSlotNode[];
  is_pinned_primary?: boolean; pinned_primary_model?: string; pinned_backup_1?: string; pinned_backup_2?: string; pinned_backup_3?: string;
  default_execution_mode?: "single" | "council" | "gp07_arena"; default_parallel_count?: number; default_industry_pack?: string; override_active?: boolean;
}
interface ModelOption { model_id: string; display_name: string; provider: string; tier: string; win_rate_pct: number; enabled: boolean; role_group?: string; }
interface IndustryOption { pack_id: string; name_vi: string; disc_code: string; enabled: boolean; }
interface VisualRoutingStudioProps {
  modeRoutingMap: ModeRouteMapItem[]; modelCards: ModelOption[]; providerPriority: string[]; providersReady: Record<string, boolean>;
  industryPacks: IndustryOption[]; modeContextProfiles?: Record<string, any>; pipelineStepsCount?: number;
  failbackPolicy?: { mid_session: string; new_session_or_mode_switch: string };
  onReload: () => Promise<void>; onFlash: (msg: string) => void;
}
const CLOUD_PROVIDERS = ["Gemini Free Pool", "Groq / Cerebras", "OpenRouter Free", "Cloudflare Free"];
const SHORT_PROV = (p: string) => p.startsWith("Gemini") ? "Gemini" : p.startsWith("Groq") ? "Groq" : p.startsWith("OpenRouter") ? "OpenRouter" : p.startsWith("Cloudflare") ? "Cloudflare" : p.split(" ")[0];

export const VisualRoutingStudio: React.FC<VisualRoutingStudioProps> = ({ modeRoutingMap, modelCards, providerPriority, providersReady, industryPacks, modeContextProfiles = {}, pipelineStepsCount = 6, failbackPolicy, onReload, onFlash }) => {
  const [viewMode, setViewMode] = useState<"matrix" | "flow">("matrix");
  const [selectedFlowMode, setSelectedFlowMode] = useState<string>("ask");
  const [selectedStation, setSelectedStation] = useState<number>(3);
  const [expandedModeId, setExpandedModeId] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const cloudModels = useMemo(() => modelCards.filter((c) => c.enabled && c.provider !== "Local Offline" && (c.role_group ?? (c.tier === "C" ? "RESERVE_FILTERED" : "ACTIVE_PRIMARY")) === "ACTIVE_PRIMARY"), [modelCards]);
  const groupedModels = useMemo(() => { const m: Record<string, ModelOption[]> = {}; CLOUD_PROVIDERS.forEach((p) => { m[p] = []; }); cloudModels.forEach((c) => { (m[c.provider] = m[c.provider] || []).push(c); }); return m; }, [cloudModels]);
  const orderedProviders = useMemo(() => { const cl = (providerPriority || []).filter((p) => CLOUD_PROVIDERS.includes(p)); CLOUD_PROVIDERS.forEach((p) => { if (!cl.includes(p)) cl.push(p); }); return cl; }, [providerPriority]);
  const saveOverride = async (modeId: string, patch: Record<string, unknown>, label: string) => { setBusyKey(modeId); try { const r = await fetch("/api/v1/workspace/brain/routing-map", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode_id: modeId, ...patch }) }); if (r.ok) { await onReload(); onFlash(label); } } finally { setBusyKey(null); } };
  const resetModeOverride = async (modeId: string) => { setBusyKey(modeId); try { const r = await fetch(`/api/v1/workspace/brain/routing-map/${encodeURIComponent(modeId)}`, { method: "DELETE" }); if (r.ok) { await onReload(); onFlash(`Đã gỡ ghim Mode ${modeId} về tự động`); } } finally { setBusyKey(null); } };
  const moveProvider = async (idx: number, dir: -1 | 1) => { const t = idx + dir; if (t < 0 || t >= orderedProviders.length) return; const nx = [...orderedProviders]; const [pk] = nx.splice(idx, 1); nx.splice(t, 0, pk); setBusyKey("providers"); try { const r = await fetch("/api/v1/workspace/brain/routing-map/provider-priority", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider_priority: nx }) }); if (r.ok) { await onReload(); onFlash(`Ưu tiên 4 Hãng Cloud: ${nx.map(SHORT_PROV).join(" → ")}`); } } finally { setBusyKey(null); } };
  const renderModelSelect = (value: string, autoLabel: string, onChange: (v: string) => void, disabled: boolean, ariaLabel: string) => (
    <select aria-label={ariaLabel} disabled={disabled} value={value || "auto"} onChange={(e) => onChange(e.target.value)} className="h-7 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[11px] font-mono text-[var(--rs-text)] w-full min-w-0 truncate">
      <option value="auto">Tự động ({autoLabel})</option>
      {CLOUD_PROVIDERS.map((prov) => (groupedModels[prov]?.length ?? 0) > 0 ? (<optgroup key={prov} label={prov}>{groupedModels[prov].map((m) => <option key={m.model_id} value={m.model_id}>{m.display_name} · Hạng {m.tier} · {m.win_rate_pct}%</option>)}</optgroup>) : null)}
    </select>
  );
  const flowMode = modeRoutingMap.find((m) => m.mode_id === selectedFlowMode) || modeRoutingMap[0] || null;
  const flowCtx = flowMode ? modeContextProfiles[flowMode.mode_id] : null;
  const pinnedCount = modeRoutingMap.filter((m) => m.override_active).length;
  const execValueOf = (rm: ModeRouteMapItem) => rm.default_execution_mode === "gp07_arena" ? "gp07_arena" : rm.default_execution_mode === "council" ? ((rm.default_parallel_count ?? 3) >= 5 ? "council5" : "council3") : "single";
  const onExecSelect = (modeId: string, val: string) => {
    if (val === "single") void saveOverride(modeId, { default_execution_mode: "single", default_parallel_count: 3 }, `Đã đặt ${modeId}: 1 AI đơn`);
    else if (val === "council3") void saveOverride(modeId, { default_execution_mode: "council", default_parallel_count: 3 }, `Đã đặt ${modeId}: Hội đồng 3 AI`);
    else if (val === "council5") void saveOverride(modeId, { default_execution_mode: "council", default_parallel_count: 5 }, `Đã đặt ${modeId}: Hội đồng 5 AI`);
    else void saveOverride(modeId, { default_execution_mode: "gp07_arena", default_parallel_count: 3 }, `Đã đặt ${modeId}: Đấu trường GP-07`);
  };
  return (
    <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3.5" data-testid="visual-routing-studio">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-[#FF790F]" /><span>Visual Routing Studio — Bản đồ Model Map ↔ Mode ({modeRoutingMap.length} Modes{pinnedCount > 0 ? ` · ${pinnedCount} đang ghim` : ""})</span></div>
          <p className="text-[11px] text-[var(--rs-text-secondary)] mt-0.5">Ghim/đổi trực tiếp Model #1, dự phòng 4 Hãng Cloud, Kiểu chạy song song và Gói Ngành cho từng Mode; chuyển 1 chạm sang Sơ đồ Luồng Sống.</p>
        </div>
        <div className="inline-flex rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-0.5 gap-0.5">
          <button type="button" data-testid="routing-view-matrix" onClick={() => setViewMode("matrix")} className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 ${viewMode === "matrix" ? "bg-[#FF790F] text-[#080A09] font-semibold" : "text-[var(--rs-text-secondary)] hover:text-[var(--rs-text)]"}`}><LayoutGrid className="w-3.5 h-3.5" />Bảng Ma trận</button>
          <button type="button" data-testid="routing-view-flow" onClick={() => setViewMode("flow")} className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 ${viewMode === "flow" ? "bg-[#FF790F] text-[#080A09] font-semibold" : "text-[var(--rs-text-secondary)] hover:text-[var(--rs-text)]"}`}><GitBranch className="w-3.5 h-3.5" />Sơ đồ Luồng Sống</button>
        </div>
      </div>
      <div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] px-3 py-2 flex flex-wrap items-center justify-between gap-2" data-testid="provider-priority-bar">
        <span className="text-[11px] font-semibold text-[var(--rs-text)]">Thứ tự ưu tiên 4 Hãng Cloud:</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {orderedProviders.map((prov, idx) => { const isUp = providersReady[prov] !== false; return (
            <div key={prov} className="inline-flex items-center gap-1 rounded-lg border border-[var(--rs-border)] bg-[var(--rs-surface)] px-2 py-1 text-[10.5px] font-mono">
              <span className={`w-2 h-2 rounded-full ${isUp ? "bg-emerald-500" : "bg-amber-500"}`} /><span className="text-[var(--rs-text-muted)]">#{idx + 1}</span><span className="font-semibold text-[var(--rs-text)]">{SHORT_PROV(prov)}</span>
              <button type="button" disabled={idx === 0 || busyKey === "providers"} onClick={() => void moveProvider(idx, -1)} aria-label={`Đẩy ${prov} lên`} className="p-0.5 rounded hover:bg-[var(--rs-elevated)] disabled:opacity-30 text-[var(--rs-text-secondary)]"><ArrowLeft className="w-3 h-3" /></button>
              <button type="button" disabled={idx === orderedProviders.length - 1 || busyKey === "providers"} onClick={() => void moveProvider(idx, 1)} aria-label={`Đẩy ${prov} xuống`} className="p-0.5 rounded hover:bg-[var(--rs-elevated)] disabled:opacity-30 text-[var(--rs-text-secondary)]"><ArrowRight className="w-3 h-3" /></button>
            </div>
          ); })}
        </div>
      </div>
      {viewMode === "matrix" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5" data-testid="mode-routing-matrix">
          {modeRoutingMap.map((rm) => { const isExp = expandedModeId === rm.mode_id; const isBusy = busyKey === rm.mode_id; const priUp = rm.primary ? providersReady[rm.primary.provider] !== false : false; return (
            <div key={rm.mode_id} className={`rounded-lg border p-3 space-y-2 ${rm.override_active ? "border-[#FF790F]/55" : "border-[var(--rs-border)]"} bg-[var(--rs-elevated)]`}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full shrink-0 ${priUp ? "bg-emerald-500" : "bg-amber-500"}`} /><span className="text-xs font-semibold text-[var(--rs-text)] truncate">{rm.label} <span className="font-normal text-[var(--rs-text-secondary)]">· {rm.label_vi}</span></span></div>
                <div className="flex items-center gap-1 shrink-0">
                  {rm.is_pinned_primary && <span className="px-1.5 py-0.5 rounded bg-[#FF790F]/20 text-[#D96200] dark:text-[#FF9A44] text-[9.5px] font-mono font-semibold inline-flex items-center gap-0.5"><Pin className="w-2.5 h-2.5" />PINNED</span>}
                  {rm.override_active && <button type="button" disabled={isBusy} onClick={() => void resetModeOverride(rm.mode_id)} title="Gỡ ghim về tự động" className="h-5 px-1.5 rounded border border-[var(--rs-border)] bg-[var(--rs-surface)] text-[9.5px] font-mono text-[var(--rs-text-secondary)] hover:text-[var(--rs-text)] inline-flex items-center gap-0.5"><PinOff className="w-2.5 h-2.5" />Auto</button>}
                  <span className="px-1.5 py-0.5 rounded bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[9.5px] font-mono text-[var(--rs-text-muted)]">{rm.primary_axis}/{rm.secondary_axis}{rm.cross_provider_audit ? " · GP-07" : ""}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-[#FF790F] text-[#080A09] text-[9.5px] font-mono font-bold shrink-0">#1 CHÍNH</span>
                <div className="flex-1 min-w-[160px]">{renderModelSelect(rm.pinned_primary_model || "auto", rm.primary?.display_name || "Auto", (v) => void saveOverride(rm.mode_id, { pinned_primary_model: v }, v === "auto" ? `Bỏ ghim #1 Mode ${rm.label}` : `Đã ghim ${v} làm #1 cho ${rm.label}`), isBusy, `Model chính ${rm.label}`)}</div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                <select aria-label={`Kiểu chạy ${rm.label}`} disabled={isBusy} value={execValueOf(rm)} onChange={(e) => onExecSelect(rm.mode_id, e.target.value)} className="h-7 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[10.5px] font-mono text-[var(--rs-text)]"><option value="single">Chạy: 1 AI đơn</option><option value="council3">Chạy: Hội đồng 3 AI</option><option value="council5">Chạy: Hội đồng 5 AI</option><option value="gp07_arena">Chạy: Đấu trường GP-07</option></select>
                <select aria-label={`Gói ngành ${rm.label}`} disabled={isBusy} value={rm.default_industry_pack || "auto"} onChange={(e) => void saveOverride(rm.mode_id, { default_industry_pack: e.target.value }, `Cập nhật Gói Ngành cho ${rm.label}`)} className="h-7 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[10.5px] text-[var(--rs-text)] truncate"><option value="auto">Ngành: Tự động</option><option value="none">Ngành: Tắt</option>{industryPacks.filter((p) => p.enabled).map((p) => <option key={p.pack_id} value={p.pack_id}>{p.name_vi}</option>)}</select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-[var(--rs-text-secondary)] pt-0.5">
                <div className="truncate">{rm.backup_1 ? `BK1: ${rm.backup_1.display_name} (${SHORT_PROV(rm.backup_1.provider)})` : ""}{rm.backup_2 ? ` → BK2: ${SHORT_PROV(rm.backup_2.provider)}` : ""}{rm.backup_3 ? ` → BK3: ${SHORT_PROV(rm.backup_3.provider)}` : ""}</div>
                <button type="button" onClick={() => setExpandedModeId(isExp ? null : rm.mode_id)} className="inline-flex items-center gap-0.5 text-[#B84C00] dark:text-[#FF9A44] hover:underline shrink-0"><span>{isExp ? "Ẩn BK" : "Chỉnh BK"}</span>{isExp ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}</button>
              </div>
              {isExp && (
                <div className="pt-2 border-t border-[var(--rs-border)] space-y-1.5 text-[10.5px]">
                  {([["pinned_backup_1", "BK #1", rm.backup_1?.display_name || "Auto"], ["pinned_backup_2", "BK #2", rm.backup_2?.display_name || "Auto"], ["pinned_backup_3", "BK #3", rm.backup_3?.display_name || "Auto"]] as const).map(([f, l, an]) => (<div key={f} className="flex items-center gap-2"><span className="w-10 font-mono text-[var(--rs-text-muted)] shrink-0">{l}</span><div className="flex-1 min-w-0">{renderModelSelect(String((rm as any)[f] || "auto"), an, (v) => void saveOverride(rm.mode_id, { [f]: v }, `Đã cập nhật ${l} cho ${rm.label}`), isBusy, `${l} ${rm.label}`)}</div></div>))}
                  <div className="text-[10px] text-amber-700 dark:text-amber-300 font-mono">Cuối chuỗi: Fail-Closed 4 bước (Ollama chỉ chạy Automation)</div>
                </div>
              )}
            </div>
          ); })}
        </div>
      )}
      {viewMode === "flow" && flowMode && (
        <div className="space-y-3" data-testid="visual-routing-flow-diagram">
          <div className="flex flex-wrap items-center gap-1.5">
            {modeRoutingMap.map((m) => (<button key={m.mode_id} type="button" onClick={() => setSelectedFlowMode(m.mode_id)} className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${flowMode.mode_id === m.mode_id ? "bg-[#FF790F] text-[#080A09] border-[#FF790F] font-semibold" : "bg-[var(--rs-elevated)] text-[var(--rs-text-secondary)] border-[var(--rs-border)]"}`}>{m.label}{m.is_pinned_primary ? " 📌" : ""}</button>))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-2 items-stretch">
            {[
              { id: 1, title: "1. Demand & Ngành", badge: flowMode.label, lines: [`Trục: ${flowMode.primary_axis} / ${flowMode.secondary_axis}`, `Ngành: ${flowMode.default_industry_pack && flowMode.default_industry_pack !== "auto" ? flowMode.default_industry_pack : "Tự động theo từ khóa"}`] },
              { id: 2, title: "2. JSON Broker (EN)", badge: `${pipelineStepsCount} tầng`, lines: [`Tree: ${flowCtx?.include_workspace_tree ? "ON (Code)" : "OFF (Nhẹ)"}`, `Web 2 tầng: ${flowCtx?.prefetch_web_2stage ? "ON" : "OFF"} · Pull-on-Miss`] },
              { id: 3, title: "3. Thực thi 4 Cloud", badge: flowMode.default_execution_mode === "gp07_arena" ? "Đấu trường GP-07" : flowMode.default_execution_mode === "council" ? `Hội đồng ${flowMode.default_parallel_count ?? 3} AI` : "1 AI + 3 Dự phòng", lines: [`#1: ${flowMode.primary?.display_name || "Auto"} (${SHORT_PROV(flowMode.primary?.provider || "Cloud")})`, `BK: ${[flowMode.backup_1, flowMode.backup_2, flowMode.backup_3].filter(Boolean).map((x) => SHORT_PROV(x!.provider)).join(" → ")}`] },
              { id: 4, title: "4. Cổng An toàn", badge: flowMode.cross_provider_audit ? "GP-07 Khác hãng" : "Fail-Closed", lines: ["Ollama chỉ chạy Automation", "0 Cloud sống → Hàng đợi 0-Token"] },
              { id: 5, title: "5. Tiếng Việt & Nhớ", badge: "Output Lock VI", lines: ["Trả lời tự nhiên (anh Ron / em)", "Tự ghi 2 Tầng Lai + Hindsight + L&D"] },
            ].map((st) => { const active = selectedStation === st.id; return (
              <button key={st.id} type="button" onClick={() => setSelectedStation(st.id)} className={`text-left rounded-xl border p-3 space-y-1.5 transition-all ${active ? "border-[#FF790F] bg-[#FF790F]/10 ring-1 ring-[#FF790F]/40" : "border-[var(--rs-border)] bg-[var(--rs-elevated)] hover:border-[#FF790F]/50"}`}>
                <div className="text-[11px] font-semibold text-[var(--rs-text)]">{st.title}</div>
                <span className="inline-block px-1.5 py-0.5 rounded bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[9.5px] font-mono text-[#D96200] dark:text-[#FF9A44]">{st.badge}</span>
                <div className="space-y-0.5 text-[10.5px] text-[var(--rs-text-secondary)]">{st.lines.map((ln, i) => <div key={i} className="truncate">{ln}</div>)}</div>
              </button>
            ); })}
          </div>
          <div className="rounded-xl border border-[#FF790F]/35 bg-[var(--rs-elevated)] p-3.5 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-[var(--rs-text)] flex items-center gap-1.5">{selectedStation === 3 ? <Users className="w-4 h-4 text-[#FF790F]" /> : <ShieldCheck className="w-4 h-4 text-[#FF790F]" />}<span>Chỉnh nhanh Trạm {selectedStation} — Mode {flowMode.label} ({flowMode.label_vi})</span></div>
              {flowMode.override_active && <button type="button" onClick={() => void resetModeOverride(flowMode.mode_id)} className="h-6 px-2 rounded border border-[var(--rs-border)] bg-[var(--rs-surface)] text-[10.5px] font-mono text-[var(--rs-text-secondary)] inline-flex items-center gap-1"><RotateCcw className="w-3 h-3" />Khôi phục Auto</button>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="space-y-1 text-[11px] text-[var(--rs-text-secondary)]"><span>Model #1 Chính (Ghim trực tiếp)</span>{renderModelSelect(flowMode.pinned_primary_model || "auto", flowMode.primary?.display_name || "Auto", (v) => void saveOverride(flowMode.mode_id, { pinned_primary_model: v }, `Đã cập nhật #1 cho ${flowMode.label}`), busyKey === flowMode.mode_id, `Model #1 sơ đồ ${flowMode.label}`)}</label>
              <label className="space-y-1 text-[11px] text-[var(--rs-text-secondary)]"><span>Kiểu chạy (Đơn / Hội đồng / GP-07)</span><select value={execValueOf(flowMode)} onChange={(e) => onExecSelect(flowMode.mode_id, e.target.value)} className="w-full h-7 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[11px] font-mono text-[var(--rs-text)]"><option value="single">1 AI đơn (Tốc độ tối đa)</option><option value="council3">Hội đồng 3 AI song song</option><option value="council5">Hội đồng 5 AI song song</option><option value="gp07_arena">Đấu trường GP-07 (3 AI + Trọng tài)</option></select></label>
              <label className="space-y-1 text-[11px] text-[var(--rs-text-secondary)]"><span>Gói Ngành mặc định (Industry Pack)</span><select value={flowMode.default_industry_pack || "auto"} onChange={(e) => void saveOverride(flowMode.mode_id, { default_industry_pack: e.target.value }, `Đã gắn Gói Ngành cho ${flowMode.label}`)} className="w-full h-7 px-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[11px] text-[var(--rs-text)]"><option value="auto">Tự động nhận diện</option><option value="none">Tắt</option>{industryPacks.filter((p) => p.enabled).map((p) => <option key={p.pack_id} value={p.pack_id}>{p.name_vi} (DISC {p.disc_code})</option>)}</select></label>
            </div>
          </div>
        </div>
      )}
      {failbackPolicy && (<div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] px-3 py-2 text-[11px] text-[var(--rs-text-secondary)] space-y-1"><div><strong className="text-[var(--rs-text)]">Luật Failback (Hồi vị):</strong> {failbackPolicy.mid_session}</div><div>{failbackPolicy.new_session_or_mode_switch}</div></div>)}
    </div>
  );
};
