import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Table2,
  Kanban,
  LayoutGrid,
  Calendar,
  Network,
  Sparkles,
  Plus,
  ShieldCheck,
  Upload,
  Search,
  GitFork,
  Link2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import {
  deleteLibrarianNote,
  fetchLibrarianBundle,
  ingestToLibrarian,
  runLibrarianLint,
  runLibrarianResearch,
  saveLibrarianNote,
  type LibrarianBundle,
  type LibrarianLintResult,
  type LibrarianNote,
  type LibrarianResearchResult,
  type LibrarianStatus,
  type LibrarianViewMode,
} from "../utils/librarianApi";
import { MarkGraphView } from "./MarkGraphView";
import { MarkNoteDrawer } from "./MarkNoteDrawer";
import { MarkDiagramRenderer } from "./MarkDiagramRenderer";
import { NotionSandboxStudio } from "./NotionSandboxStudio";

const STATUS_META: Record<LibrarianStatus, { label: string; color: string }> = {
  inbox: { label: "Inbox / Raw", color: "bg-slate-500/20 text-slate-300 border-slate-500/30" },
  in_progress: { label: "Đang xử lý", color: "bg-amber-500/20 text-amber-200 border-amber-500/30" },
  distilled: { label: "Đã chắt lọc", color: "bg-cyan-500/20 text-cyan-200 border-cyan-500/30" },
  canonical: { label: "Chuẩn hóa", color: "bg-emerald-500/20 text-emerald-200 border-emerald-500/30" },
};

export const MarkLibrarianView: React.FC = () => {
  const [bundle, setBundle] = useState<LibrarianBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<LibrarianViewMode>("table");
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [layerFilter, setLayerFilter] = useState<"ALL" | "wiki" | "raw">("ALL");
  const [activeNoteSlug, setActiveNoteSlug] = useState<string | null>(null);
  const [sandboxOpen, setSandboxOpen] = useState(false);

  // Deep Research 1-Click Panel
  const [researchOpen, setResearchOpen] = useState(false);
  const [researchTopic, setResearchTopic] = useState("");
  const [researchBusy, setResearchBusy] = useState(false);
  const [researchRes, setResearchRes] = useState<LibrarianResearchResult | null>(null);

  // Ingest / URL Clipper / Code-to-Diagram Panel
  const [ingestOpen, setIngestOpen] = useState(false);
  const [ingestTitle, setIngestTitle] = useState("");
  const [ingestUrl, setIngestUrl] = useState("");
  const [ingestContent, setIngestContent] = useState("");
  const [ingestBusy, setIngestBusy] = useState(false);

  // Lint Audit
  const [lintRes, setLintRes] = useState<LibrarianLintResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const reload = async () => {
    setLoading(true);
    try {
      const data = await fetchLibrarianBundle();
      setBundle(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
  }, []);

  const projects = useMemo(() => {
    const s = new Set<string>();
    bundle?.notes.forEach((n) => s.add(n.project));
    return ["ALL", ...Array.from(s)];
  }, [bundle]);

  const filteredNotes = useMemo(() => {
    if (!bundle) return [];
    const q = search.trim().toLowerCase();
    return bundle.notes.filter((n) => {
      if (projectFilter !== "ALL" && n.project !== projectFilter) return false;
      if (layerFilter !== "ALL" && n.layer !== layerFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q)) ||
        n.project.toLowerCase().includes(q)
      );
    });
  }, [bundle, search, projectFilter, layerFilter]);

  const activeNote = useMemo(
    () => bundle?.notes.find((n) => n.slug === activeNoteSlug) || null,
    [bundle, activeNoteSlug]
  );

  const handleSaveNote = async (payload: Partial<LibrarianNote>) => {
    const res = await saveLibrarianNote(payload);
    if (res.ok) {
      await reload();
      setActiveNoteSlug(res.note.slug);
      showToast(`Đã lưu tệp ${res.note.file_relpath} & cập nhật mục lục`);
    }
  };

  const handleDeleteNote = async (slug: string) => {
    await deleteLibrarianNote(slug);
    setActiveNoteSlug(null);
    await reload();
    showToast(`Đã xóa ghi chú ${slug}`);
  };

  const handleNewNote = async () => {
    const res = await saveLibrarianNote({
      title: `Ghi chú mới ${new Date().toLocaleTimeString("vi-VN")}`,
      layer: "wiki",
      status: "in_progress",
      category: "Kiến thức",
      project: projectFilter !== "ALL" ? projectFilter : "Mark Librarian OS",
      body_md: "# Ghi chú mới\n\nLiên kết với [[kien-truc-thu-thu-mark]].\n",
    });
    if (res.ok) {
      await reload();
      setActiveNoteSlug(res.note.slug);
    }
  };

  const handleRunResearch = async () => {
    if (!researchTopic.trim()) return;
    setResearchBusy(true);
    try {
      const res = await runLibrarianResearch({ topic: researchTopic.trim(), auto_save: false });
      setResearchRes(res);
    } finally {
      setResearchBusy(false);
    }
  };

  const handleSaveResearchToNote = async () => {
    if (!researchRes) return;
    const res = await ingestToLibrarian({
      title: `Research: ${researchRes.topic}`,
      content: researchRes.draft_md,
      category: "Nghiên cứu",
      project: "Nghiên cứu",
      tags: ["deep-research", "mark-synthesis"],
      auto_diagram: false,
    });
    if (res.ok && res.wiki_note) {
      setResearchOpen(false);
      await reload();
      setActiveNoteSlug(res.wiki_note.slug);
      showToast("Đã dán kết quả Nghiên cứu sâu thành Note trong kho Mark!");
    }
  };

  const handleIngestSubmit = async () => {
    if (!ingestContent.trim() && !ingestUrl.trim()) return;
    setIngestBusy(true);
    try {
      const res = await ingestToLibrarian({
        title: ingestTitle.trim() || undefined,
        source_url: ingestUrl.trim() || undefined,
        content: ingestContent.trim() || undefined,
        auto_diagram: true,
      });
      if (res.ok && res.wiki_note) {
        setIngestOpen(false);
        setIngestTitle("");
        setIngestUrl("");
        setIngestContent("");
        await reload();
        setActiveNoteSlug(res.wiki_note.slug);
        showToast("Đã nạp raw/ → chắt lọc wiki/ & dựng sơ đồ tự động!");
      }
    } finally {
      setIngestBusy(false);
    }
  };

  const handleRunLint = async () => {
    const res = await runLibrarianLint();
    setLintRes(res);
    showToast(`Kiểm toán Lint hoàn tất: Điểm sức khỏe ${res.health_score}/100`);
  };

  const handleCreateBlankNote = async () => {
    const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    const res = await saveLibrarianNote({
      title: `Ghi chú mới (${stamp})`,
      layer: "wiki",
      status: "inbox",
      category: "Ghi chú",
      project: "RON-SHO AIOS",
      priority: "medium",
      tags: ["note-studio"],
      body_md: "> **Ghi chú nhanh cùng Mark AI.** Bấm nút Ask AI bên dưới để vừa viết vừa trao đổi trong cùng một khung hình.\n\n## Ý chính\n\n- ",
    });
    if (res.ok && res.note) {
      await reload();
      setActiveNoteSlug(res.note.slug);
      showToast("Đã mở trang Note + AI mới!");
    }
  };

  const handleDuplicateNote = async (src: LibrarianNote) => {
    const res = await saveLibrarianNote({
      title: `${src.title} (Bản sao)`,
      layer: src.layer,
      status: src.status,
      category: src.category,
      project: src.project,
      priority: src.priority,
      tags: src.tags,
      body_md: src.body_md,
    });
    if (res.ok && res.note) {
      await reload();
      setActiveNoteSlug(res.note.slug);
      showToast("Đã nhân bản trang ghi chú!");
    }
  };

  return (
    <div data-testid="mark-librarian-view" className="h-full overflow-y-auto bg-[#090d16] text-slate-100 p-4 sm:p-6 space-y-5">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-medium mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Mark Librarian OS · Notion AI × Obsidian LLM-Wiki</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Thư viện Thủ thành Mark (All-in-One)</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Kho Markdown cục bộ (`raw/` → `wiki/`) kết hợp Note Studio + Ask AI trong 1 khung hình, Nghiên cứu 1 chạm & Graph View.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="mark-open-notion-sandbox"
            onClick={() => setSandboxOpen(true)}
            className="px-3 py-2 rounded-xl bg-white text-[#191919] hover:bg-slate-200 text-xs font-bold flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Notion Sandbox (BlockNote)</span>
          </button>
          <button
            type="button"
            data-testid="mark-new-note-studio"
            onClick={() => void handleCreateBlankNote()}
            className="px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-xs font-semibold text-white flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Note + AI mới</span>
          </button>
          <button
            type="button"
            onClick={() => setResearchOpen((v) => !v)}
            className="px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-xs font-semibold text-white flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Nghiên cứu 1 chạm</span>
          </button>
          <button
            type="button"
            onClick={() => setIngestOpen((v) => !v)}
            className="px-3 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-xs font-semibold text-purple-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Nạp Raw / Code → Sơ đồ</span>
          </button>
          <button
            type="button"
            onClick={handleRunLint}
            className="px-3 py-2 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 text-xs font-semibold text-emerald-200 flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Lint Kho {lintRes ? `(${lintRes.health_score}/100)` : ""}</span>
          </button>
          <button
            type="button"
            onClick={handleNewNote}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tạo Note</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI & Project Rollup Strip */}
      {bundle && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { label: "Tổng kho sách", value: bundle.stats.total_notes, sub: `${bundle.stats.wiki_count} wiki · ${bundle.stats.raw_count} raw` },
            { label: "Có Sơ đồ trực quan", value: bundle.stats.diagram_count, sub: "Mermaid SVG sống" },
            { label: "Liên kết 2 chiều", value: bundle.stats.total_links, sub: "Wikilinks & Relations" },
            { label: "Trang mồ côi", value: bundle.stats.orphan_count, sub: bundle.stats.orphan_count === 0 ? "Kho sạch 100%" : "Cần nối thêm link" },
            { label: "Dự án Rollup", value: bundle.project_rollups.length, sub: bundle.project_rollups[0] ? `${bundle.project_rollups[0].project} (${bundle.project_rollups[0].completion_pct}%)` : "—" },
          ].map((k) => (
            <div key={k.label} className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="text-[11px] text-slate-400">{k.label}</div>
              <div className="text-xl font-bold text-white mt-0.5">{k.value}</div>
              <div className="text-[10px] text-cyan-300/80 truncate mt-0.5">{k.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* 1-Click Deep Research Panel */}
      {researchOpen && (
        <div className="p-4 rounded-2xl bg-[#0e1526] border border-cyan-500/40 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={researchTopic}
              onChange={(e) => setResearchTopic(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleRunResearch()}
              placeholder="Nhập chủ đề cần Mark nghiên cứu sâu (vd: Kiến trúc AI Agent Multi-Memory 2026)..."
              className="flex-1 min-w-[220px] rounded-xl bg-[#070b14] border border-white/15 px-3 py-2 text-sm text-white"
            />
            <button
              type="button"
              disabled={researchBusy}
              onClick={handleRunResearch}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white cursor-pointer"
            >
              {researchBusy ? "Đang gom nguồn..." : "Chạy Deep Research"}
            </button>
          </div>
          {researchRes && (
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-cyan-300 font-semibold">
                  Đã gom {researchRes.sources.length} nguồn ngoài · {researchRes.local_hits.length} ghi chú sẵn có trong kho Mark
                </span>
                <button
                  type="button"
                  onClick={handleSaveResearchToNote}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                >
                  Dán thẳng thành Note (1 chạm)
                </button>
              </div>
              <MarkDiagramRenderer code={researchRes.diagram.mermaid} compact />
              <pre className="p-3 rounded-xl bg-[#070b14] text-xs text-slate-300 whitespace-pre-wrap max-h-56 overflow-y-auto">
                {researchRes.draft_md}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* 1-Click Ingest / URL Clipper / Code-to-Diagram Panel */}
      {ingestOpen && (
        <div className="p-4 rounded-2xl bg-[#130f24] border border-purple-500/40 space-y-2.5">
          <div className="text-xs font-semibold text-purple-200">
            Nạp nguyên liệu vào tầng raw/ → Mark tự chắt lọc sang wiki/, dựng sơ đồ trực quan & gắn [[wikilinks]]
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input value={ingestTitle} onChange={(e) => setIngestTitle(e.target.value)} placeholder="Tiêu đề tài liệu (tùy chọn)" className="rounded-xl bg-[#070b14] border border-white/15 px-3 py-2 text-xs text-white" />
            <input value={ingestUrl} onChange={(e) => setIngestUrl(e.target.value)} placeholder="Dán URL Web Clipper (tùy chọn)" className="rounded-xl bg-[#070b14] border border-white/15 px-3 py-2 text-xs text-white" />
          </div>
          <textarea value={ingestContent} onChange={(e) => setIngestContent(e.target.value)} rows={4} placeholder="Hoặc dán đoạn code khô khan, ghi chú thô, đoạn chat để Mark chắt lọc & vẽ sơ đồ..." className="w-full rounded-xl bg-[#070b14] border border-white/15 p-3 text-xs font-mono text-slate-200" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIngestOpen(false)} className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-slate-300 cursor-pointer">Đóng</button>
            <button type="button" disabled={ingestBusy} onClick={handleIngestSubmit} className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white cursor-pointer">
              {ingestBusy ? "Đang nạp..." : "Nạp & Chắt lọc ngay"}
            </button>
          </div>
        </div>
      )}

      {/* Lint Report Banner */}
      {lintRes && (
        <div className="p-3.5 rounded-xl bg-[#0c1a16] border border-emerald-500/30 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-emerald-300">Báo cáo Kiểm toán Thủ thành (Lint Wiki): {lintRes.health_score}/100</span>
            <button type="button" onClick={() => setLintRes(null)} className="text-slate-400 hover:text-white cursor-pointer">Ẩn</button>
          </div>
          <div className="flex flex-wrap gap-4 text-slate-300">
            <span>Link gãy: <strong>{lintRes.broken_links.length}</strong></span>
            <span>Trang mồ côi: <strong>{lintRes.orphans.length}</strong></span>
            <span>Thiếu metadata: <strong>{lintRes.missing_metadata.length}</strong></span>
          </div>
          {lintRes.orphans.length > 0 && (
            <div className="text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Trang chưa liên kết: {lintRes.orphans.map((o) => o.slug).join(", ")}</span>
            </div>
          )}
        </div>
      )}

      {/* Multi-View Switcher + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
          {[
            { id: "table", label: "Bảng", icon: Table2 },
            { id: "board", label: "Kanban", icon: Kanban },
            { id: "gallery", label: "Thẻ", icon: LayoutGrid },
            { id: "timeline", label: "Tiến độ", icon: Calendar },
            { id: "graph", label: "Graph View", icon: Network },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id as LibrarianViewMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                viewMode === id ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40" : "text-slate-400 hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tiêu đề, tag, nội dung..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs text-white w-48 sm:w-56"
            />
          </div>
          <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="px-2.5 py-1.5 rounded-lg bg-[#111827] border border-white/10 text-xs text-slate-200">
            {projects.map((p) => (
              <option key={p} value={p}>{p === "ALL" ? "Mọi dự án" : p}</option>
            ))}
          </select>
          <select value={layerFilter} onChange={(e) => setLayerFilter(e.target.value as "ALL" | "wiki" | "raw")} className="px-2.5 py-1.5 rounded-lg bg-[#111827] border border-white/10 text-xs text-slate-200">
            <option value="ALL">Cả raw/ & wiki/</option>
            <option value="wiki">Chỉ wiki/</option>
            <option value="raw">Chỉ raw/</option>
          </select>
        </div>
      </div>

      {/* Main Content Area by ViewMode */}
      {loading && !bundle ? (
        <div className="py-12 text-center text-sm text-slate-400">Đang mở kho sách Thủ thư Mark...</div>
      ) : viewMode === "graph" && bundle ? (
        <MarkGraphView
          nodes={bundle.graph.nodes}
          edges={bundle.graph.edges}
          selectedSlug={activeNoteSlug}
          onSelectNode={(slug) => setActiveNoteSlug(slug)}
        />
      ) : viewMode === "table" ? (
        <div className="rounded-2xl border border-white/10 overflow-x-auto bg-white/[0.02]">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-white/[0.04] text-slate-400 border-b border-white/10">
              <tr>
                <th className="px-3.5 py-2.5">Tài liệu (.md)</th>
                <th className="px-3 py-2.5">Tầng</th>
                <th className="px-3 py-2.5">Trạng thái</th>
                <th className="px-3 py-2.5">Dự án</th>
                <th className="px-3 py-2.5">Sơ đồ / Link</th>
                <th className="px-3 py-2.5">Tags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredNotes.map((n) => (
                <tr key={n.slug} onClick={() => setActiveNoteSlug(n.slug)} className="hover:bg-white/[0.04] cursor-pointer">
                  <td className="px-3.5 py-2.5">
                    <div className="font-semibold text-white">{n.title}</div>
                    <div className="text-[11px] text-slate-400 truncate max-w-xs">{n.summary}</div>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-cyan-300">{n.layer}/</td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full border text-[11px] ${STATUS_META[n.status].color}`}>
                      {STATUS_META[n.status].label}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-300">{n.project}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2 text-slate-300">
                      {n.has_diagram && <span className="inline-flex items-center gap-0.5 text-cyan-300"><GitFork className="w-3 h-3" />Sơ đồ</span>}
                      <span className="inline-flex items-center gap-0.5"><Link2 className="w-3 h-3 text-purple-400" />{n.backlinks.length + n.outgoing_links.length}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {n.tags.slice(0, 3).map((t) => (
                        <span key={t} className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-slate-300">#{t}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : viewMode === "board" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(["inbox", "in_progress", "distilled", "canonical"] as LibrarianStatus[]).map((st) => {
            const colNotes = filteredNotes.filter((n) => n.status === st);
            return (
              <div key={st} className="rounded-2xl border border-white/10 bg-white/[0.02] p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className={`px-2 py-0.5 rounded-full border ${STATUS_META[st].color}`}>{STATUS_META[st].label}</span>
                  <span className="text-slate-400">{colNotes.length}</span>
                </div>
                <div className="space-y-2">
                  {colNotes.map((n) => (
                    <button
                      key={n.slug}
                      type="button"
                      onClick={() => setActiveNoteSlug(n.slug)}
                      className="w-full text-left p-3 rounded-xl bg-[#101726] hover:bg-[#162036] border border-white/10 space-y-1.5 cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-white">{n.title}</div>
                      <div className="text-[11px] text-slate-400 line-clamp-2">{n.summary}</div>
                      <div className="flex items-center justify-between text-[10px] text-cyan-300">
                        <span>{n.project}</span>
                        <span>{n.has_diagram ? "Có sơ đồ" : `${n.word_count} từ`}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === "gallery" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredNotes.map((n) => (
            <button
              key={n.slug}
              type="button"
              onClick={() => setActiveNoteSlug(n.slug)}
              className="text-left p-4 rounded-2xl bg-gradient-to-br from-[#10182b] to-[#0b101d] hover:border-cyan-500/40 border border-white/10 space-y-2.5 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-cyan-300">{n.layer}/</span>
                <span className={`px-2 py-0.5 rounded-full border ${STATUS_META[n.status].color}`}>{STATUS_META[n.status].label}</span>
              </div>
              <div className="text-sm font-bold text-white">{n.title}</div>
              <p className="text-xs text-slate-400 line-clamp-3">{n.summary}</p>
              <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[11px] text-slate-400">
                <span>{n.project}</span>
                <span>{n.backlinks.length + n.outgoing_links.length} liên kết</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredNotes.map((n) => (
            <button
              key={n.slug}
              type="button"
              onClick={() => setActiveNoteSlug(n.slug)}
              className="w-full text-left flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/10 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="px-2 py-1 rounded bg-cyan-500/15 text-cyan-300 font-mono text-[11px] shrink-0">
                  {n.due_date || n.updated_at.slice(0, 10)}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{n.title}</div>
                  <div className="text-xs text-slate-400 truncate">{n.project} · {n.category}</div>
                </div>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full border text-[11px] ${STATUS_META[n.status].color}`}>
                {STATUS_META[n.status].label}
              </span>
            </button>
          ))}
        </div>
      )}

      {activeNote && bundle && (
        <MarkNoteDrawer
          note={activeNote}
          allNotes={bundle.notes}
          onClose={() => setActiveNoteSlug(null)}
          onSave={handleSaveNote}
          onDelete={handleDeleteNote}
          onOpenSlug={(slug) => setActiveNoteSlug(slug)}
          onCreateBlank={handleCreateBlankNote}
          onDuplicateNote={handleDuplicateNote}
        />
      )}

      {sandboxOpen && <NotionSandboxStudio onClose={() => setSandboxOpen(false)} />}
    </div>
  );
};
