import React, { useEffect, useState } from "react";
import { Briefcase, Check, Plus, RefreshCw, Trash2 } from "lucide-react";
import { ToggleSwitch } from "./GeneralSections";

export interface IndustryPackItem {
  pack_id: string; name_vi: string; name_en: string; icon: string; disc_code: string;
  is_builtin: boolean; enabled: boolean; keywords: string[]; core_terms: string[];
  kpis: string[]; critique_questions: string[]; control_directive_en: string;
  top_skills: string[]; usage_count: number;
}

export const IndustryPacksPanel: React.FC<{ onSavedNotice?: (m: string) => void }> = ({ onSavedNotice }) => {
  const [packs, setPacks] = useState<IndustryPackItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("supply_chain");
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTerms, setNewTerms] = useState("");
  const [newKpis, setNewKpis] = useState("");
  const [newDir, setNewDir] = useState("");
  const [notice, setNotice] = useState("");

  const flash = (m: string) => { setNotice(m); onSavedNotice?.(m); window.setTimeout(() => setNotice(""), 2200); };
  const load = async () => {
    try { const r = await fetch("/api/v1/workspace/brain/industry-packs"); if (!r.ok) return; const d = await r.json(); if (Array.isArray(d.packs)) setPacks(d.packs); } catch {}
  };
  useEffect(() => { void load(); }, []);

  const savePack = async (p: IndustryPackItem) => {
    const r = await fetch("/api/v1/workspace/brain/industry-packs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
    if (r.ok) { await load(); flash(`Đã lưu Gói Ngành ${p.name_vi}`); }
  };
  const createPack = async (e: React.FormEvent) => {
    e.preventDefault(); if (!newName.trim()) return;
    const r = await fetch("/api/v1/workspace/brain/industry-packs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name_vi: newName.trim(), name_en: newName.trim(), core_terms: newTerms, kpis: newKpis, control_directive_en: newDir.trim(), keywords: newName.trim().toLowerCase() + (newTerms ? ", " + newTerms : "") }) });
    if (r.ok) { const d = await r.json(); setShowNew(false); setNewName(""); setNewTerms(""); setNewKpis(""); setNewDir(""); await load(); if (d.pack?.pack_id) setSelectedId(d.pack.pack_id); flash("Đã tạo Gói Ngành mới (tự gán DISC)"); }
  };
  const removePack = async (id: string) => {
    const r = await fetch(`/api/v1/workspace/brain/industry-packs/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (r.ok) { setSelectedId("supply_chain"); await load(); flash("Đã xóa Gói Ngành tùy chỉnh"); }
  };
  const active = packs.find((p) => p.pack_id === selectedId) || packs[0];
  return (
    <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-4 space-y-3" data-testid="industry-packs-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-[#FF790F]" />Thư viện Gói Ngành Nạp Lười — Industry Packs ({packs.filter((p) => p.enabled).length}/{packs.length} bật)</div><p className="text-[11px] text-[var(--rs-text-secondary)] mt-0.5">Chỉ nạp tối đa 1 Gói Ngành khớp nhất vào JSON Broker (&lt;140 tok), tự gán khung DISC và 3 câu hỏi phản biện chuyên sâu.</p></div>
        <div className="flex items-center gap-2"><button type="button" onClick={() => void load()} className="h-7 px-2.5 rounded-lg border border-[var(--rs-border)] text-[11px] text-[var(--rs-text-secondary)] inline-flex items-center gap-1"><RefreshCw className="w-3 h-3" />Tải lại</button><button type="button" onClick={() => setShowNew((v) => !v)} className="h-7 px-2.5 rounded-lg bg-[#FF790F] text-[#080A09] text-[11px] font-semibold inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Tạo Ngành mới</button></div>
      </div>
      {notice && <div className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5" />{notice}</div>}
      {showNew && (
        <form onSubmit={(e) => void createPack(e)} className="rounded-lg border border-[#FF790F]/40 bg-[var(--rs-elevated)] p-3 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Tên ngành mới (vd: Bất động sản / F&B)" className="h-8 px-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" />
            <input value={newTerms} onChange={(e) => setNewTerms(e.target.value)} placeholder="Thuật ngữ lõi (dấu phẩy)" className="h-8 px-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" />
          </div>
          <input value={newKpis} onChange={(e) => setNewKpis(e.target.value)} placeholder="KPI chuẩn của ngành (dấu phẩy)" className="w-full h-8 px-2.5 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" />
          <textarea rows={2} value={newDir} onChange={(e) => setNewDir(e.target.value)} placeholder="Chỉ dẫn điều phối Tiếng Anh ngắn gọn (để trống sẽ tự sinh theo DISC)" className="w-full p-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs font-mono text-[var(--rs-text)]" />
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowNew(false)} className="h-7 px-3 rounded-lg border border-[var(--rs-border)] text-xs text-[var(--rs-text-secondary)]">Hủy</button><button type="submit" className="h-7 px-3 rounded-lg bg-[#FF790F] text-[#080A09] text-xs font-semibold">Tạo Gói Ngành</button></div>
        </form>
      )}
      <div className="flex flex-wrap gap-1.5">
        {packs.map((p) => (
          <button key={p.pack_id} type="button" onClick={() => setSelectedId(p.pack_id)} className={`px-2.5 py-1.5 rounded-lg text-xs border inline-flex items-center gap-1.5 ${active?.pack_id === p.pack_id ? "bg-[#FF790F] text-[#080A09] border-[#FF790F] font-semibold" : "bg-[var(--rs-elevated)] text-[var(--rs-text-secondary)] border-[var(--rs-border)]"} ${p.enabled ? "" : "opacity-55"}`}>
            <span>{p.name_vi}</span><span className="font-mono text-[9.5px] opacity-80">DISC {p.disc_code}</span>{!p.is_builtin && <span>★</span>}
          </button>
        ))}
      </div>
      {active && (
        <div className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><div className="text-xs font-semibold text-[var(--rs-text)]">{active.name_vi} <span className="font-mono text-[10px] text-[#FF790F]">· DISC {active.disc_code} · Dùng {active.usage_count}x</span></div><div className="text-[10.5px] font-mono text-[var(--rs-text-muted)]">KPIs: {active.kpis.join(" · ") || "—"}</div></div>
            <div className="flex items-center gap-2"><ToggleSwitch checked={active.enabled} onChange={(v) => void savePack({ ...active, enabled: v })} ariaLabel={active.pack_id} />{!active.is_builtin && <button type="button" onClick={() => void removePack(active.pack_id)} className="h-7 px-2 rounded border border-red-500/40 text-red-500 text-[11px] inline-flex items-center gap-1"><Trash2 className="w-3 h-3" />Xóa</button>}<button type="button" onClick={() => void savePack(active)} className="h-7 px-3 rounded-lg bg-[#164E3F] text-[#F3EEDF] text-[11px] font-semibold">Lưu Ngành</button></div>
          </div>
          <div className="flex flex-wrap gap-1">{active.core_terms.map((t) => <span key={t} className="px-1.5 py-0.5 rounded bg-[var(--rs-surface)] border border-[var(--rs-border)] text-[10px] font-mono text-[var(--rs-text-secondary)]">{t}</span>)}</div>
          <div className="text-[11px] text-[var(--rs-text-secondary)] space-y-0.5"><div className="font-semibold text-[var(--rs-text)]">3 câu hỏi phản biện đặc thù của ngành:</div>{active.critique_questions.map((q, i) => <div key={i}>• {q}</div>)}</div>
          <label className="space-y-1 block text-[11px] text-[var(--rs-text-secondary)]"><span>Chỉ dẫn điều phối Tiếng Anh (bơm gọn vào JSON Broker)</span><textarea rows={2} value={active.control_directive_en} onChange={(e) => setPacks((prev) => prev.map((x) => x.pack_id === active.pack_id ? { ...x, control_directive_en: e.target.value } : x))} className="w-full p-2 rounded-lg bg-[var(--rs-surface)] border border-[var(--rs-border)] text-xs font-mono text-[var(--rs-text)]" /></label>
        </div>
      )}
    </div>
  );
};
