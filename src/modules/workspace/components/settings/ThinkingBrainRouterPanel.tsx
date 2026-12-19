import React, { useEffect, useState } from "react";
import { Activity, Check, Cpu, KeyRound, RefreshCw, ShieldCheck, Sparkles, Zap, X } from "lucide-react";
import type { WorkspacePreferences } from "./types";
import { DEFAULT_FIVE_LAYERS } from "./types";
import { ToggleSwitch } from "./GeneralSections";
import { VisualRoutingStudio, type ModeRouteMapItem } from "./VisualRoutingStudio";

interface KeySlot { slot_id: string; provider: string; label: string; masked: string; status: string; cooldown_sec: number; present: boolean; }
interface DeferredItem { queue_id: string; mode_id: string; prompt: string; earliest_retry_sec: number; deterministic_output: string; failure_trace: Array<{ stage: string; provider: string; model_id: string; error: string }>; created_at_utc: string; }
interface ModelCard { card_key: string; provider: string; model_id: string; display_name: string; context_window: string; supports_vision: boolean; supports_thinking: boolean; supports_tools: boolean; tier: string; status: string; latency_ms: number; purpose_vi: string; best_modes: string[]; known_failures: string[]; recovery_playbook: string; prevention_rules: string[]; win_count: number; loss_count: number; error_count: number; win_rate_pct: number; role_group?: string; enabled: boolean; }
interface RecodePattern { pattern_id: string; title: string; sample_prompt: string; repeat_count: number; avg_latency_ms: number; avg_tokens: number; status: string; automation_recipe_id: string; tool_sequence: string[]; }
interface BrainReport { report_id: string; kind: string; title: string; summary: string; changes: string[]; verifier_provider: string; verifier_verdict: string; created_at_utc: string; }
interface OverviewData {
  config: { sticky_session_enabled: boolean; ban_tier_c_browser: boolean; auto_scan_interval_hours: number; auto_recode_threshold: number; ollama_automation_only?: boolean; provider_priority?: string[]; };
  key_pool: { total_keys_detected: number; gemini_keys_count: number; slots: KeySlot[]; providers_ready?: Record<string, boolean>; };
  model_cards: ModelCard[];
  mode_routing_map?: ModeRouteMapItem[]; industry_packs?: Array<{ pack_id: string; name_vi: string; disc_code: string; enabled: boolean }>; mode_context_profiles?: Record<string, any>; operating_pipeline?: { steps?: any[] };
  catalog_breakdown?: { total: number; active_ab: number; reserve_filtered: number };
  deferred_queue?: DeferredItem[];
  memory_state?: { snapshots_count: number; digests_count: number; snapshots: any[]; digests: any[] };
  failback_policy?: { mid_session: string; new_session_or_mode_switch: string; fail_closed_steps: string[] };
  ld_summary: { wins: number; losses: number; errors: number; total_runs: number; win_rate_pct: number; avg_latency_ms: number; lessons: Array<{ lesson_id: string; domain_tag: string; lesson_text: string; hit_count: number }>; auto_recode_patterns: RecodePattern[]; ready_to_recode_count: number; };
  reports: BrainReport[];
}

export const ThinkingBrainRouterPanel: React.FC<{
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}> = ({ preferences, onUpdatePreferences }) => {
  const [data, setData] = useState<OverviewData | null>(null);
  const [scanning, setScanning] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<string>("ALL");
  const [showReserve, setShowReserve] = useState(false);
  const [notice, setNotice] = useState("");
  const fl = preferences.fiveLayers ?? DEFAULT_FIVE_LAYERS;

  const load = async () => {
    setLoadingData(true); setLoadError(null);
    try {
      const r = await fetch("/api/v1/workspace/brain/overview");
      if (!r.ok) { setLoadError(`API trả mã HTTP ${r.status} — bấm Thử lại để nạp dữ liệu.`); return; }
      setData(await r.json());
    } catch { setLoadError("Mất kết nối tới cổng 8791 khi nạp bảng Định tuyến — bấm Thử lại."); } finally { setLoadingData(false); }
  };
  useEffect(() => { void load(); }, []);
  const flash = (m: string) => { setNotice(m); window.setTimeout(() => setNotice(""), 2500); };

  const runScan = async () => {
    setScanning(true);
    try {
      const r = await fetch("/api/v1/workspace/brain/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ force: true, allow_network: true }) });
      if (r.ok) { const d = await r.json(); await load(); flash(`Đã quét xong: ${d.discovered_count ?? 0} model (${d.new_models?.length ?? 0} mới)`); }
    } finally { setScanning(false); }
  };
  const patchCfg = async (patch: Record<string, unknown>) => {
    const r = await fetch("/api/v1/workspace/brain/config", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    if (r.ok) { await load(); flash("Đã lưu cấu hình định tuyến"); }
  };
  const patchCard = async (card_key: string, patch: Record<string, unknown>) => {
    const r = await fetch("/api/v1/workspace/brain/model-cards", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ card_key, ...patch }) });
    if (r.ok) { await load(); flash("Đã cập nhật AI Model Card"); }
  };
  const dismissDeferred = async (qid: string) => { const r = await fetch(`/api/v1/workspace/brain/deferred/${encodeURIComponent(qid)}/dismiss`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }); if (r.ok) { await load(); flash("Đã đóng mục hàng đợi Fail-Closed"); } };
  const actRecode = async (patternId: string, action: "approve" | "dismiss") => {
    const r = await fetch(`/api/v1/workspace/brain/auto-recode/${encodeURIComponent(patternId)}/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    if (r.ok) { await load(); flash(action === "approve" ? "Đã đóng gói thành Máy chạy 0-Token!" : "Đã bỏ qua đề xuất"); }
  };

  const allCards = (data?.model_cards ?? []).filter((c) => tierFilter === "ALL" || c.tier === tierFilter);
  const cards = allCards.filter((c) => (c.role_group ?? (c.tier === "C" ? "RESERVE_FILTERED" : "ACTIVE_PRIMARY")) === "ACTIVE_PRIMARY");
  const reserveCards = allCards.filter((c) => (c.role_group ?? (c.tier === "C" ? "RESERVE_FILTERED" : "ACTIVE_PRIMARY")) !== "ACTIVE_PRIMARY");
  return (
    <div className="space-y-4" data-testid="thinking-brain-router-panel">
      {loadError && <div data-testid="router-load-error" className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300 flex items-center justify-between gap-2"><span>{loadError}</span><button type="button" onClick={() => void load()} className="px-2.5 py-1 rounded-lg bg-[#FF790F] text-[#080A09] font-semibold text-[11px]">Thử lại</button></div>}
      {loadingData && !data && <div data-testid="router-loading" className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] px-4 py-3 text-xs font-mono text-[var(--rs-text-secondary)] flex items-center gap-2"><RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FF790F]" />Đang nạp 8 Key, Ma trận 4 Cloud và 43 AI Model Card...</div>}
      {notice && <div className="px-3 py-1.5 rounded-lg text-xs font-mono bg-[#164E3F]/15 text-[#164E3F] dark:text-[#87C9AB] inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5" />{notice}</div>}
      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><KeyRound className="w-4 h-4 text-[#FF790F]" />Kho 8 Key / 4 Hãng &amp; Quét Sống 6 Giờ/Lần ({data?.key_pool.total_keys_detected ?? 0} keys sẵn sàng)</div><p className="text-[11px] text-[var(--rs-text-secondary)] mt-0.5">Xoay ngang từng Key khi gặp 429; trượt hãng có Gói Bàn Giao Ngữ Cảnh để giữ liền giọng.</p></div>
          <button type="button" disabled={scanning} onClick={() => void runScan()} className="h-8 px-3 rounded-lg bg-[#FF790F] hover:bg-[#FF8C31] disabled:opacity-50 text-[#080A09] text-xs font-semibold inline-flex items-center gap-1.5"><RefreshCw className={`w-3.5 h-3.5 ${scanning ? "animate-spin" : ""}`} />{scanning ? "Đang quét 4 hãng..." : "Quét sống 6h ngay"}</button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(data?.key_pool.slots ?? []).map((s) => (
            <div key={s.slot_id} className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] px-2.5 py-2 text-[11px]">
              <div className="font-semibold text-[var(--rs-text)] truncate">{s.label}</div>
              <div className="flex items-center justify-between mt-1 font-mono text-[10px]"><span className="text-[var(--rs-text-muted)]">{s.masked}</span><span className={s.status === "READY" ? "text-emerald-700 dark:text-emerald-400 font-semibold" : "text-amber-700 dark:text-amber-400"}>{s.status}</span></div>
            </div>
          ))}
        </div>
        {data?.config && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[var(--rs-border)] text-xs">
            <div className="flex items-center justify-between gap-2"><span className="text-[var(--rs-text)]">Khóa phiên (Sticky Session)</span><ToggleSwitch checked={data.config.sticky_session_enabled} onChange={(v) => void patchCfg({ sticky_session_enabled: v })} ariaLabel="Sticky Session" /></div>
            <div className="flex items-center justify-between gap-2"><span className="text-[var(--rs-text)]">Cấm Hạng C dùng Browser/Tool</span><ToggleSwitch checked={data.config.ban_tier_c_browser} onChange={(v) => void patchCfg({ ban_tier_c_browser: v })} ariaLabel="Ban Tier C" /></div>
            <div className="flex items-center justify-between gap-2"><span className="text-[var(--rs-text)]">Ollama chỉ chạy Automation</span><ToggleSwitch checked={data.config.ollama_automation_only !== false} onChange={(v) => void patchCfg({ ollama_automation_only: v })} ariaLabel="Ollama Automation Only" /></div>
            <label className="space-y-1 text-[11px] text-[var(--rs-text-secondary)]"><span>Cửa sổ nhớ: <strong className="text-[var(--rs-text)]">{fl.context.historyWindow} tin</strong> · Nén {preferences.compactThresholdPct}%</span><input type="range" min={6} max={40} step={2} value={fl.context.historyWindow} onChange={(e) => onUpdatePreferences({ fiveLayers: { ...fl, context: { ...fl.context, historyWindow: Number(e.target.value) } } })} className="w-full accent-[#FF790F]" /></label>
          </div>
        )}
      </div>
      <VisualRoutingStudio modeRoutingMap={data?.mode_routing_map ?? []} modelCards={data?.model_cards ?? []} providerPriority={data?.config?.provider_priority ?? []} providersReady={data?.key_pool?.providers_ready ?? {}} industryPacks={data?.industry_packs ?? []} modeContextProfiles={data?.mode_context_profiles ?? {}} pipelineStepsCount={data?.operating_pipeline?.steps?.length ?? 6} failbackPolicy={data?.failback_policy} onReload={load} onFlash={flash} />
      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><Cpu className="w-4 h-4 text-[#FF790F]" />Thẻ AI Model Card Sống ({cards.length} chủ lực / {allCards.length} tổng · B05+Live)</div>
          <div className="flex gap-1">{["ALL", "A", "B", "C"].map((t) => (<button key={t} type="button" onClick={() => setTierFilter(t)} className={`px-2 py-0.5 rounded text-[11px] font-mono border ${tierFilter === t ? "bg-[#FF790F] text-[#080A09] border-[#FF790F] font-semibold" : "border-[var(--rs-border)] text-[var(--rs-text-secondary)]"}`}>{t === "ALL" ? "Tất cả" : `Hạng ${t}`}</button>))}</div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {cards.map((c) => (
            <div key={c.card_key} className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><div className="text-xs font-semibold text-[var(--rs-text)] truncate">{c.display_name}</div><div className="text-[10.5px] font-mono text-[var(--rs-text-muted)] truncate">{c.provider} · {c.context_window} · WIN {c.win_rate_pct}% ({c.win_count}W/{c.loss_count}L/{c.error_count}E)</div></div>
                <div className="flex items-center gap-1.5 shrink-0"><select value={c.tier} onChange={(e) => void patchCard(c.card_key, { tier: e.target.value })} className="h-6 px-1.5 rounded bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[10.5px] font-mono text-[var(--rs-text)]"><option value="A">Hạng A</option><option value="B">Hạng B</option><option value="C">Hạng C</option></select><ToggleSwitch checked={c.enabled} onChange={(v) => void patchCard(c.card_key, { enabled: v })} ariaLabel={c.model_id} /></div>
              </div>
              <p className="text-[11px] text-[var(--rs-text-secondary)] leading-snug">{c.purpose_vi}</p>
              {c.known_failures.length > 0 && <div className="text-[10.5px] text-amber-700 dark:text-amber-300"><strong>Lỗi hay gặp:</strong> {c.known_failures[0]}</div>}
              <div className="text-[10.5px] text-[var(--rs-text-secondary)]"><strong>Khắc phục &amp; Phòng ngừa:</strong> {c.recovery_playbook}</div>
              <div className="flex flex-wrap gap-1">{c.best_modes.map((m) => <span key={m} className="px-1.5 py-0.5 rounded bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[9.5px] font-mono text-[var(--rs-text-secondary)]">{m}</span>)}{c.prevention_rules.map((r) => <span key={r} className="px-1.5 py-0.5 rounded bg-[#FF790F]/15 text-[#D96200] dark:text-[#FF9A44] text-[9.5px] font-mono">{r}</span>)}</div>
            </div>
          ))}
        </div>
        {reserveCards.length > 0 && (<div className="pt-2 border-t border-[var(--rs-border)] space-y-2"><button type="button" onClick={() => setShowReserve((v) => !v)} className="text-xs font-medium text-[#B84C00] dark:text-[#FF9A44] hover:underline">{showReserve ? "Thu gọn" : "Xem thêm"} Kho Dự bị &amp; Đã lọc ({reserveCards.length} models — Hạng C / Audio / Tắt)</button>{showReserve && (<div className="grid grid-cols-1 md:grid-cols-2 gap-2">{reserveCards.map((c) => (<div key={c.card_key} className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-2.5 space-y-1 opacity-85"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-[var(--rs-text)] truncate">{c.display_name} <span className="font-mono text-[10px] text-[var(--rs-text-muted)]">({c.provider} · Hạng {c.tier})</span></span><ToggleSwitch checked={c.enabled} onChange={(v) => void patchCard(c.card_key, { enabled: v })} ariaLabel={c.model_id} /></div><p className="text-[10.5px] text-[var(--rs-text-secondary)]">{c.purpose_vi}</p></div>))}</div>)}</div>)}
      </div>
      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-2.5" data-testid="fail-closed-policy-box">
        <div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-[#FF790F]" />Kịch bản Fail-Closed (0 AI sống) &amp; Hàng đợi Chờ ({data?.deferred_queue?.length ?? 0})</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[var(--rs-text-secondary)]">{(data?.failback_policy?.fail_closed_steps ?? []).map((st, i) => <div key={i} className="rounded-lg bg-[var(--rs-elevated)] border border-[var(--rs-border)] px-2.5 py-1.5">{st}</div>)}</div>
        {(data?.deferred_queue?.length ?? 0) > 0 && (<div className="space-y-1.5 pt-1">{data?.deferred_queue?.map((dq) => (<div key={dq.queue_id} className="rounded-lg border border-amber-500/40 bg-[var(--rs-elevated)] px-3 py-2 flex items-center justify-between gap-2 text-[11px]"><div className="min-w-0"><div className="font-mono text-[10px] text-amber-700 dark:text-amber-400">{dq.queue_id} · Mode {dq.mode_id} · Thử lại sau ~{dq.earliest_retry_sec}s</div><div className="text-[var(--rs-text)] truncate">{dq.prompt}</div></div><button type="button" onClick={() => void dismissDeferred(dq.queue_id)} className="h-6 px-2 rounded border border-[var(--rs-border)] text-[10px] text-[var(--rs-text-secondary)] shrink-0">Đóng</button></div>))}</div>)}
      </div>
      <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><Activity className="w-4 h-4 text-[#FF790F]" />Khung Học Hỏi L&amp;D (Win / Loss / Error) &amp; Đóng gói Máy 0-Token (≥ 3 lần)</div>
          {data?.ld_summary && <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">WIN {data.ld_summary.win_rate_pct}% ({data.ld_summary.wins}W / {data.ld_summary.losses}L / {data.ld_summary.errors}E · {data.ld_summary.avg_latency_ms}ms)</span>}
        </div>
        {(data?.ld_summary.auto_recode_patterns?.length ?? 0) === 0 ? (
          <p className="text-[11px] text-[var(--rs-text-secondary)]">Hệ thống đang tự theo dõi các tác vụ lặp lại. Khi 1 thao tác không cần tư duy lặp từ 3 lần trở lên, thẻ đề xuất đóng gói Máy 0-Token sẽ tự hiện tại đây để anh Ron bấm duyệt 1 chạm.</p>
        ) : (
          <div className="space-y-2">
            {data?.ld_summary.auto_recode_patterns.map((pt) => (
              <div key={pt.pattern_id} className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-[#FF790F]" /><span>{pt.title}</span><span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--rs-surface)] border border-[var(--rs-border)]">Lặp {pt.repeat_count}x · ~{pt.avg_tokens} tok</span></div>
                  <p className="text-[11px] text-[var(--rs-text-secondary)] truncate">{pt.sample_prompt}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {pt.status === "APPROVED_MACHINE" ? (
                    <span className="px-2 py-1 rounded text-[10.5px] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">ĐÃ ĐÓNG GÓI 0-TOKEN</span>
                  ) : (
                    <><button type="button" onClick={() => void actRecode(pt.pattern_id, "approve")} className="h-7 px-2.5 rounded-lg bg-[#FF790F] text-[#080A09] text-[11px] font-semibold inline-flex items-center gap-1"><Sparkles className="w-3 h-3" />Duyệt thành Máy</button><button type="button" onClick={() => void actRecode(pt.pattern_id, "dismiss")} className="h-7 w-7 rounded-lg border border-[var(--rs-border)] inline-flex items-center justify-center text-[var(--rs-text-muted)]"><X className="w-3 h-3" /></button></>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {(data?.ld_summary.lessons?.length ?? 0) > 0 && (
          <div className="pt-2 border-t border-[var(--rs-border)] space-y-1">
            <div className="text-[11px] font-semibold text-[var(--rs-text)]">Bài học tự rút ra đang bơm ngược vào prompt:</div>
            {data?.ld_summary.lessons.slice(0, 4).map((ls) => (<div key={ls.lesson_id} className="text-[11px] text-[var(--rs-text-secondary)]">• [{ls.domain_tag}] {ls.lesson_text} <span className="font-mono text-[10px] text-[var(--rs-text-muted)]">({ls.hit_count}x)</span></div>))}
          </div>
        )}
      </div>
      {(data?.reports?.length ?? 0) > 0 && (
        <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-2">
          <div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />Bản tin Thay đổi Model &amp; Xác minh Độc lập ({data?.reports.length})</div>
          <div className="space-y-1.5">
            {data?.reports.slice(0, 5).map((rp) => (
              <div key={rp.report_id} className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] px-3 py-2 text-[11px]">
                <div className="flex items-center justify-between gap-2"><strong className="text-[var(--rs-text)]">{rp.title}</strong><span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">{rp.verifier_verdict}</span></div>
                <div className="text-[var(--rs-text-secondary)] mt-0.5">{rp.summary}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
