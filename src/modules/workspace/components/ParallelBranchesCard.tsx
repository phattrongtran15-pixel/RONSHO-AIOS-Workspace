import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, RefreshCw, ShieldCheck, Users } from "lucide-react";

interface ParallelBranch {
  branch_id: string; label_vi: string; verb_vi?: string; provider: string; model_id: string;
  display_name: string; status: string; ok: boolean; output: string; error: string; latency_ms: number;
}
interface ParallelRunData {
  run_id: string; execution_mode: string; industry_pack_id: string; status: string;
  succeeded: number; total_branches: number; total_latency_ms: number;
  judge_provider: string; judge_model_id: string; branches: ParallelBranch[];
}

export const ParallelBranchesCard: React.FC<{ runId?: string | null }> = ({ runId }) => {
  const [data, setData] = useState<ParallelRunData | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [openBranch, setOpenBranch] = useState<string | null>(null);

  useEffect(() => {
    if (!runId) return;
    let cancelled = false;
    fetch(`/api/v1/workspace/brain/parallel/${encodeURIComponent(runId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled && d?.ok && Array.isArray(d.branches) && d.branches.length > 0) setData(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [runId]);

  if (!data) return null;

  const retryBranch = async (branchId: string) => {
    setRetryingId(branchId);
    try {
      const r = await fetch(`/api/v1/workspace/brain/parallel/${encodeURIComponent(data.run_id)}/retry-branch`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ branch_id: branchId, rotate_provider: true }) });
      if (r.ok) { const upd = await r.json(); setData((prev) => prev ? { ...prev, status: upd.status, succeeded: upd.succeeded, branches: upd.branches } : prev); setOpenBranch(branchId); }
    } finally { setRetryingId(null); }
  };
  const isArena = data.execution_mode === "gp07_arena";
  return (
    <div data-testid="parallel-branches-card" className="mt-2 rounded-xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-3 space-y-2 text-[11px]">
      <button type="button" onClick={() => setExpanded((v) => !v)} className="w-full flex flex-wrap items-center justify-between gap-2 text-left">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rs-text)]">
          {isArena ? <ShieldCheck className="w-3.5 h-3.5 text-[#FF790F]" /> : <Users className="w-3.5 h-3.5 text-[#FF790F]" />}
          <span>{isArena ? "Đấu trường GP-07" : `Hội đồng Song song (${data.total_branches} AI)`}</span>
          <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${data.succeeded === data.total_branches ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-700 dark:text-amber-300"}`}>{data.succeeded}/{data.total_branches} sống · {(data.total_latency_ms / 1000).toFixed(1)}s</span>
          {data.industry_pack_id && <span className="px-1.5 py-0.5 rounded bg-[var(--rs-elevated)] border border-[var(--rs-border)] font-mono text-[10px] text-[var(--rs-text-secondary)]">Ngành: {data.industry_pack_id}</span>}
        </span>
        <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[var(--rs-text-muted)]">{isArena && data.judge_model_id ? `Trọng tài: ${data.judge_model_id}` : "Xem từng nhánh & Recovery"}{expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}</span>
      </button>
      <div className="flex flex-wrap gap-1.5">
        {data.branches.map((b) => (
          <button key={b.branch_id} type="button" onClick={() => { setExpanded(true); setOpenBranch(openBranch === b.branch_id ? null : b.branch_id); }} className={`px-2 py-1 rounded-lg border text-[10.5px] inline-flex items-center gap-1.5 transition-colors ${b.ok ? "border-emerald-500/30 bg-emerald-500/10 text-[var(--rs-text)]" : "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300"}`}>
            {b.ok ? <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" /> : <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />}
            <span className="font-medium">{b.label_vi}</span>
            <span className="font-mono text-[9.5px] opacity-75">{b.provider.split(" ")[0]} · {(b.latency_ms / 1000).toFixed(1)}s</span>
          </button>
        ))}
      </div>
      {expanded && (
        <div className="space-y-2 pt-1.5 border-t border-[var(--rs-border)]">
          {data.branches.filter((b) => !openBranch || b.branch_id === openBranch).map((b) => (
            <div key={b.branch_id} className="rounded-lg border border-[var(--rs-border)] bg-[var(--rs-elevated)] p-2.5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-semibold text-[var(--rs-text)]">{b.label_vi} <span className="font-mono font-normal text-[10px] text-[var(--rs-text-muted)]">({b.display_name} · {b.provider})</span></div>
                <button type="button" disabled={retryingId === b.branch_id} onClick={() => void retryBranch(b.branch_id)} data-testid={`retry-branch-${b.branch_id}`} className="h-6 px-2 rounded-md border border-[#FF790F]/50 bg-[#FF790F]/10 hover:bg-[#FF790F]/20 text-[#D96200] dark:text-[#FF9A44] text-[10px] font-mono inline-flex items-center gap-1 disabled:opacity-50"><RefreshCw className={`w-3 h-3 ${retryingId === b.branch_id ? "animate-spin" : ""}`} />{retryingId === b.branch_id ? "Đang chạy lại..." : "Chạy lại nhánh (Đổi hãng)"}</button>
              </div>
              {b.ok ? <div className="text-[11px] text-[var(--rs-text-secondary)] whitespace-pre-wrap leading-relaxed">{b.output}</div> : <div className="text-[11px] font-mono text-amber-700 dark:text-amber-300">Lỗi nhánh: {b.error || "TIMEOUT_OR_429"} — bấm "Chạy lại nhánh" để Recovery sang hãng Cloud khác mà không cần chạy lại cả phiên.</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
