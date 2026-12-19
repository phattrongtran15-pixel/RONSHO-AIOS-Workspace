import React, { useState } from "react";
import { ClipboardCopy, Copy, Download, FileText, RefreshCw, ShieldCheck, Upload } from "lucide-react";

interface PrioritizedAction { priority?: string; title?: string; location?: string; owner?: string; recommended_action?: string; sample_prompt?: string }
interface AdviseResult { operational_summary?: string; issues_count?: number; source_used?: string; prioritized_actions?: PrioritizedAction[]; advisor_markdown?: string }

function extractDossierMarkdown(payload: unknown): string {
  if (typeof payload === "string") return payload;
  if (!payload || typeof payload !== "object") return "";
  const p = payload as Record<string, any>;
  const nested = (p.dossier && typeof p.dossier === "object" ? p.dossier : {}) as Record<string, any>;
  const md = p.dossier_markdown ?? p.markdown ?? p.content ?? nested.dossier_markdown ?? nested.markdown ?? nested.content ?? "";
  return typeof md === "string" ? md : "";
}
function unwrapAdvise(payload: unknown): AdviseResult {
  if (!payload || typeof payload !== "object") return {};
  const p = payload as Record<string, any>;
  const inner = p.advisory ?? p.result ?? p.data ?? p.advice ?? p;
  return inner && typeof inner === "object" ? (inner as AdviseResult) : {};
}
function priorityPillClass(priority?: string): string {
  const p = (priority || "").trim().toUpperCase();
  if (p.includes("P0") || p.includes("CRITICAL")) return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40";
  if (p.includes("P1") || p.includes("HIGH")) return "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40";
  return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40";
}

export const SystemAdvisorDossierBox: React.FC = () => {
  const [busy, setBusy] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [errorNote, setErrorNote] = useState<string>("");
  const [dossierInput, setDossierInput] = useState<string>("");
  const [focusQuestion, setFocusQuestion] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [advisory, setAdvisory] = useState<AdviseResult | null>(null);
  const [lastDossierMarkdown, setLastDossierMarkdown] = useState<string>("");

  const beginBusy = (kind: string) => { setBusy(kind); setNote(""); setErrorNote(""); };
  const failWith = (err: unknown, fallback: string) => setErrorNote(err instanceof Error && err.message ? `${fallback} (${err.message})` : fallback);
  const fetchDossierMarkdown = async (url: string): Promise<string> => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const md = extractDossierMarkdown(await res.json().catch(() => null));
    if (!md) throw new Error("Phan hoi khong co dossier_markdown");
    setLastDossierMarkdown(md);
    return md;
  };
  const handleCopyForNotebookLM = async () => {
    beginBusy("copy");
    try { const md = await fetchDossierMarkdown("/api/v1/workspace/system-advisor/dossier"); await navigator.clipboard.writeText(md); setNote(`Da sao chep ho so (${md.length} ky tu) vao clipboard cho NotebookLM.`); }
    catch (err) { failWith(err, "Khong lay/sao chep duoc ho so tu he thong"); } finally { setBusy(""); }
  };
  const handleRefreshAndExportDrive = async () => {
    beginBusy("refresh");
    try {
      const res = await fetch("/api/v1/workspace/system-advisor/dossier/refresh");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json().catch(() => null);
      const md = extractDossierMarkdown(payload);
      if (md) setLastDossierMarkdown(md);
      const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, any>;
      const driveRef = [p.drive_url, p.google_drive_url, p.drive_file_id, p.file_id].find((v) => typeof v === "string" && v);
      setNote(`Da lam moi ho so va xuat Drive${typeof driveRef === "string" ? ` (${driveRef})` : ""}.`);
    } catch (err) { failWith(err, "Khong lam moi/xuat Drive duoc ho so"); } finally { setBusy(""); }
  };
  const handleDownloadMarkdown = async () => {
    beginBusy("download");
    try {
      const md = await fetchDossierMarkdown("/api/v1/workspace/system-advisor/dossier").catch(() => lastDossierMarkdown);
      if (!md) throw new Error("Chua co noi dung ho so de tai xuong");
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = "00_SYSTEM_ADVISORY_DOSSIER.md";
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      URL.revokeObjectURL(url);
      setNote("Da tai file 00_SYSTEM_ADVISORY_DOSSIER.md.");
    } catch (err) { failWith(err, "Khong tai duoc file .md ho so"); } finally { setBusy(""); }
  };
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    try { setDossierInput(await file.text()); setNote(`Da nap file ${file.name} vao o ho so.`); setErrorNote(""); }
    catch (err) { failWith(err, "Khong doc duoc file da chon"); } finally { event.target.value = ""; }
  };
  const handleAdvise = async () => {
    beginBusy("advise");
    try {
      const res = await fetch("/api/v1/workspace/system-advisor/advise", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dossier_markdown: dossierInput, focus_question: focusQuestion }) });
      const payload = await res.json().catch(() => null);
      if (!res.ok) { const d = (payload as Record<string, any> | null)?.detail ?? (payload as Record<string, any> | null)?.error; throw new Error(typeof d === "string" ? d : `HTTP ${res.status}`); }
      setAdvisory(unwrapAdvise(payload));
      setNote("Da nhan tu van he thong (read-only advisory).");
    } catch (err) { failWith(err, "Khong phan tich tu van duoc"); } finally { setBusy(""); }
  };
  const handleCopySamplePrompt = async (samplePrompt?: string) => {
    if (!samplePrompt) return;
    try { await navigator.clipboard.writeText(samplePrompt); setNote("Da sao chep sample_prompt vao clipboard."); setErrorNote(""); }
    catch (err) { failWith(err, "Khong sao chep duoc sample_prompt"); }
  };

  const actions = advisory?.prioritized_actions || [];
  const outlineBtn = "px-2.5 py-1 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] text-[11px] font-medium text-[#2E322D] dark:text-[#D5D8CF] hover:bg-[#ECE9E0] dark:hover:bg-[#1D201D] inline-flex items-center gap-1 disabled:opacity-60 max-w-full";
  const inputCls = "w-full max-w-full min-w-0 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-white dark:bg-[#0D0F0E] px-2.5 py-2 text-[11px] text-[#2E322D] dark:text-[#D5D8CF] placeholder:text-[#8A8F87] dark:placeholder:text-[#6E7369] focus:outline-none focus:ring-1 focus:ring-sky-500/40";

  return (
    <div data-testid="system-advisor-dossier-box" className="rounded-xl border border-[#D4D1C7] dark:border-[#2A2D28] bg-white dark:bg-[#141715] p-4 space-y-3 min-w-0 w-full overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 min-w-0">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <h5 className="text-xs font-semibold uppercase tracking-wider text-[#111312] dark:text-[#F3EEDF] break-words">Ho So Chan Doan &amp; Co Van He Thong</h5>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40">READ_ONLY_ADVISORY</span>
          </div>
          <p className="text-[11px] text-[#4A4E48] dark:text-[#A8ACA3] leading-snug break-words">Chi doc va tu van — khong sua ma, khong tu dong ghi he thong. Lay ho so live, dua file/dan ho so tuy chon, roi nhan danh sach hanh dong uu tien kem sample prompt de anh Ron tu quyet dinh.</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 shrink-0 min-w-0">
          <button type="button" disabled={!!busy} onClick={() => void handleCopyForNotebookLM()} className={outlineBtn}><ClipboardCopy className="w-3 h-3 shrink-0" /><span className="break-words">Copy Ho so cho NotebookLM</span></button>
          <button type="button" disabled={!!busy} onClick={() => void handleRefreshAndExportDrive()} className={outlineBtn}><RefreshCw className={`w-3 h-3 shrink-0 ${busy === "refresh" ? "animate-spin" : ""}`} /><span className="break-words">Lam moi va Xuat Drive</span></button>
          <button type="button" disabled={!!busy} onClick={() => void handleDownloadMarkdown()} className="px-2.5 py-1 rounded-lg bg-[#164E3F] text-[#F3EEDF] hover:brightness-110 text-[11px] font-medium inline-flex items-center gap-1 disabled:opacity-60 max-w-full"><Download className="w-3 h-3 shrink-0" /><span className="break-words">Tai file .md</span></button>
        </div>
      </div>
      {note && <div className="text-[11px] font-mono break-words [overflow-wrap:anywhere] text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-1.5">{note}</div>}
      {errorNote && <div className="text-[11px] font-mono break-words [overflow-wrap:anywhere] text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2.5 py-1.5">{errorNote}</div>}
      <div className="rounded-lg border border-[#E2DFD6] dark:border-[#252824] bg-[#F8F6F1] dark:bg-[#0D0F0E] p-3 space-y-2.5 min-w-0">
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5B6059] dark:text-[#9A9E96] flex flex-wrap items-center gap-1.5 min-w-0"><FileText className="w-3 h-3 shrink-0" /><span className="break-words">Dua File / Dan Ho So va Nhan Tu Van He Thong</span></div>
        <label className="block space-y-1 min-w-0">
          <span className="text-[11px] text-[#2E322D] dark:text-[#D5D8CF] inline-flex items-center gap-1"><Upload className="w-3 h-3 shrink-0" /> Chon file ho so (.md / .txt / .json)</span>
          <input type="file" accept=".md,.txt,.json" onChange={(e) => void handleFileChange(e)} className="block w-full max-w-full min-w-0 text-[11px] text-[#4A4E48] dark:text-[#A8ACA3] file:mr-2 file:px-2.5 file:py-1 file:rounded-lg file:border file:border-[#D4D1C7] dark:file:border-[#30332E] file:bg-white dark:file:bg-[#141715] file:text-[11px] file:text-[#2E322D] dark:file:text-[#D5D8CF]" />
          {fileName && <span className="block font-mono text-[10px] text-sky-700 dark:text-sky-400 truncate max-w-full">{fileName}</span>}
        </label>
        <textarea value={dossierInput} onChange={(e) => setDossierInput(e.target.value)} rows={5} placeholder="Dan dossier_markdown vao day (tuy chon — de trong se phan tich ho so live cua he thong)..." className={`${inputCls} font-mono resize-y break-words`} />
        <input type="text" value={focusQuestion} onChange={(e) => setFocusQuestion(e.target.value)} placeholder="Cau hoi tap trung (tuy chon) — vi du: Nen xu ly loi nao truoc va o dau?" className={inputCls} />
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
          <button type="button" disabled={!!busy} onClick={() => void handleAdvise()} className="px-3 py-1.5 rounded-lg bg-[#164E3F] text-[#F3EEDF] hover:brightness-110 text-[11px] font-medium inline-flex items-center justify-center gap-1 disabled:opacity-60 shrink-0">{busy === "advise" ? <RefreshCw className="w-3 h-3 animate-spin shrink-0" /> : <ShieldCheck className="w-3 h-3 shrink-0" />}<span>{busy === "advise" ? "Dang phan tich..." : "Phan tich va Tu van He thong"}</span></button>
          <span className="text-[10.5px] text-[#5B6059] dark:text-[#9A9E96] break-words min-w-0">De trong o ho so = dung ho so live. Ket qua chi la tu van read-only, khong tu dong sua he thong.</span>
        </div>
      </div>
      {advisory && (
        <div className="rounded-lg border border-[#E2DFD6] dark:border-[#252824] bg-[#F8F6F1] dark:bg-[#0D0F0E] p-3 space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5B6059] dark:text-[#9A9E96]">Ket qua tu van</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono border bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40">issues_count: {advisory.issues_count ?? 0}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono border bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40 break-all [overflow-wrap:anywhere] max-w-full">source_used: {advisory.source_used || "—"}</span>
          </div>
          <p className="text-[11px] leading-snug text-[#2E322D] dark:text-[#D5D8CF] break-words [overflow-wrap:anywhere]">{advisory.operational_summary || "—"}</p>
          {actions.length > 0 ? (
            <div className="space-y-2 min-w-0">
              {actions.map((action, idx) => (
                <div key={`${action.priority ?? "P"}-${action.title ?? idx}-${idx}`} className="rounded-lg border border-[#E6E3DA] dark:border-[#1E211E] bg-white dark:bg-[#141715] p-2.5 space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border shrink-0 ${priorityPillClass(action.priority)}`}>{(action.priority || "P2").trim().toUpperCase()}</span>
                    <span className="text-[11px] font-semibold text-[#111312] dark:text-[#F3EEDF] break-words [overflow-wrap:anywhere] min-w-0">{action.title || `Hanh dong ${idx + 1}`}</span>
                  </div>
                  <p className="font-mono text-[10.5px] text-sky-700 dark:text-sky-400 break-all [overflow-wrap:anywhere]">{action.location || "—"}</p>
                  <p className="text-[11px] text-[#4A4E48] dark:text-[#A8ACA3] break-words"><span className="font-semibold">Owner:</span> {action.owner || "—"}</p>
                  <p className="text-[11px] leading-snug text-[#2E322D] dark:text-[#D5D8CF] break-words [overflow-wrap:anywhere]">{action.recommended_action || "—"}</p>
                  {action.sample_prompt && (
                    <div className="flex flex-col sm:flex-row sm:items-start gap-1.5 min-w-0">
                      <p className="flex-1 min-w-0 font-mono text-[10px] leading-snug text-[#5B6059] dark:text-[#9A9E96] whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{action.sample_prompt}</p>
                      <button type="button" onClick={() => void handleCopySamplePrompt(action.sample_prompt)} className={`${outlineBtn} shrink-0`}><Copy className="w-3 h-3 shrink-0" /><span>Copy sample_prompt</span></button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : <p className="text-[11px] text-[#5B6059] dark:text-[#9A9E96] break-words">Khong co hanh dong uu tien nao trong ket qua tu van.</p>}
          {advisory.advisor_markdown && <pre className="rounded-lg border border-[#E6E3DA] dark:border-[#1E211E] bg-white dark:bg-[#141715] p-2.5 font-mono text-[10.5px] leading-relaxed text-[#2E322D] dark:text-[#D5D8CF] whitespace-pre-wrap break-words [overflow-wrap:anywhere] max-h-72 overflow-y-auto overflow-x-hidden min-w-0">{advisory.advisor_markdown}</pre>}
        </div>
      )}
    </div>
  );
};
