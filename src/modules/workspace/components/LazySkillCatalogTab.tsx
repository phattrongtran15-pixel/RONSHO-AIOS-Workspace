import React, { useEffect, useState } from "react";
import { Layers, RefreshCw, Search, Terminal, Zap } from "lucide-react";

interface SkillCatalogItem {
  slug: string; name: string; domain: string; one_line_purpose: string;
  keywords: string[]; compatible_modes: string[]; path: string;
  enabled: boolean; usage_count: number;
}
interface SkillCatalogPayload {
  ok: boolean; total_skills: number; enabled_skills: number;
  domains: Array<{ name: string; count: number }>;
  token_budget: { naive_all_skills_est: number; lazy_top3_est: number; saved_pct: number };
  skills: SkillCatalogItem[];
}

export const LazySkillCatalogTab: React.FC<{
  onUsePromptInChat?: (prompt: string) => void;
}> = ({ onUsePromptInChat }) => {
  const [data, setData] = useState<SkillCatalogPayload | null>(null);
  const [domain, setDomain] = useState<string>("all");
  const [q, setQ] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const load = async (dom = domain, query = q) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dom && dom !== "all") params.set("domain", dom);
      if (query.trim()) params.set("q", query.trim());
      const r = await fetch(`/api/v1/workspace/brain/skills?${params.toString()}`);
      if (r.ok) setData(await r.json());
    } finally { setLoading(false); }
  };
  useEffect(() => { void load("all", ""); }, []);

  const toggleSkill = async (sk: SkillCatalogItem) => {
    const r = await fetch("/api/v1/workspace/brain/skills", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: sk.slug, enabled: !sk.enabled }) });
    if (r.ok) void load(domain, q);
  };

  return (
    <div className="space-y-3" data-testid="lazy-skill-catalog-tab">
      {data && (
        <div className="rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[var(--rs-text)] flex items-center gap-1.5"><Zap className="w-4 h-4 text-[#FF790F]" />Lazy Skill Catalog ({data.enabled_skills}/{data.total_skills} Skills bật · Nạp tạm Top 1-3 theo Mode)</div>
            <p className="text-[11px] text-[var(--rs-text-secondary)] mt-0.5">Tiết kiệm <strong className="text-emerald-600 dark:text-emerald-400">{data.token_budget.saved_pct}%</strong> token ngữ cảnh (~{data.token_budget.lazy_top3_est} tok thay vì nhồi ~{data.token_budget.naive_all_skills_est.toLocaleString()} tok).</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative"><Search className="w-3.5 h-3.5 text-[var(--rs-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => { setQ(e.target.value); void load(domain, e.target.value); }} placeholder="Tìm skill theo miền/từ khóa..." className="h-8 pl-8 pr-2.5 rounded-lg bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-xs text-[var(--rs-text)]" /></div>
            <button type="button" onClick={() => void load(domain, q)} className="h-8 px-2.5 rounded-lg border border-[var(--rs-border)] text-xs text-[var(--rs-text-secondary)] inline-flex items-center gap-1"><RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /></button>
          </div>
        </div>
      )}
      {data && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => { setDomain("all"); void load("all", q); }} className={`px-2.5 py-1 rounded-lg text-xs border ${domain === "all" ? "bg-[#FF790F] text-[#080A09] border-[#FF790F] font-semibold" : "bg-[var(--rs-surface)] border-[var(--rs-border)] text-[var(--rs-text-secondary)]"}`}>Tất cả ({data.total_skills})</button>
          {data.domains.map((d) => (<button key={d.name} type="button" onClick={() => { setDomain(d.name); void load(d.name, q); }} className={`px-2.5 py-1 rounded-lg text-xs border inline-flex items-center gap-1 ${domain === d.name ? "bg-[#FF790F] text-[#080A09] border-[#FF790F] font-semibold" : "bg-[var(--rs-surface)] border-[var(--rs-border)] text-[var(--rs-text-secondary)]"}`}><Layers className="w-3 h-3" />{d.name} ({d.count})</button>))}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {(data?.skills ?? []).map((sk) => (
          <div key={sk.slug} className={`rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-3.5 flex flex-col justify-between gap-2 ${sk.enabled ? "" : "opacity-55"}`}>
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300 truncate">{sk.slug}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => void toggleSkill(sk)} className={`px-2 py-0.5 rounded text-[10px] font-mono border ${sk.enabled ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300" : "bg-[var(--rs-elevated)] border-[var(--rs-border)] text-[var(--rs-text-muted)]"}`}>{sk.enabled ? "BẬT" : "TẮT"}</button>
                  {onUsePromptInChat && <button type="button" onClick={() => onUsePromptInChat(`Dùng load_skill nạp hướng dẫn skill \"${sk.slug}\" và áp dụng ngay.`)} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--rs-elevated)] border border-[var(--rs-border)] text-[10.5px] text-[var(--rs-text)]"><Terminal className="w-3 h-3" />Chat</button>}
                </div>
              </div>
              <p className="text-xs text-[var(--rs-text-secondary)] mt-1 line-clamp-2">{sk.one_line_purpose}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-mono text-[var(--rs-text-muted)]">
              <span>{sk.domain} · Mode: {sk.compatible_modes.join(", ")}</span>
              <span>Dùng {sk.usage_count}x</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
