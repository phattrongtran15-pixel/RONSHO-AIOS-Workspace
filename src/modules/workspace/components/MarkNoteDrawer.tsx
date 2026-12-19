import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  MoreHorizontal,
  Save,
  Lock,
  Globe,
  Star,
  SlidersHorizontal,
  Eye,
  Edit3,
  Link2,
  Quote,
  Heading2,
  CheckSquare,
  GitFork,
} from "lucide-react";
import { MarkDiagramRenderer } from "./MarkDiagramRenderer";
import { COVER_PRESETS, MarkPageActionsSheet } from "./MarkPageActionsSheet";
import {
  MarkFloatingBottomBar,
  MarkNoteAiPanel,
  MarkQuickJumpModal,
  type AiTurn,
} from "./MarkNoteAiDock";
import {
  loadNotePageStyle,
  saveNotePageStyle,
  type LibrarianLayer,
  type LibrarianNote,
  type LibrarianPriority,
  type LibrarianStatus,
  type NotePageStyle,
} from "../utils/librarianApi";

interface MarkNoteDrawerProps {
  note: LibrarianNote;
  allNotes: LibrarianNote[];
  onClose: () => void;
  onSave: (payload: Partial<LibrarianNote>) => Promise<void>;
  onDelete: (slug: string) => Promise<void>;
  onOpenSlug: (slug: string) => void;
  onCreateBlank?: () => Promise<void>;
  onDuplicateNote?: (note: LibrarianNote) => Promise<void>;
}

export const MarkNoteDrawer: React.FC<MarkNoteDrawerProps> = ({
  note,
  allNotes,
  onClose,
  onSave,
  onDelete,
  onOpenSlug,
  onCreateBlank,
  onDuplicateNote,
}) => {
  const [title, setTitle] = useState(note.title);
  const [layer, setLayer] = useState<LibrarianLayer>(note.layer);
  const [status, setStatus] = useState<LibrarianStatus>(note.status);
  const [category, setCategory] = useState(note.category);
  const [project, setProject] = useState(note.project);
  const [priority, setPriority] = useState<LibrarianPriority>(note.priority);
  const [tagsText, setTagsText] = useState(note.tags.join(", "));
  const [dueDate, setDueDate] = useState(note.due_date);
  const [bodyMd, setBodyMd] = useState(note.body_md);

  const [mode, setMode] = useState<"read" | "edit">(note.body_md.trim() ? "read" : "edit");
  const [showProps, setShowProps] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [showQuickJump, setShowQuickJump] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTurns, setAiTurns] = useState<AiTurn[]>([]);
  const [pendingAiAction, setPendingAiAction] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pageStyle, setPageStyle] = useState<NotePageStyle>(() => loadNotePageStyle(note.slug));

  useEffect(() => {
    setTitle(note.title);
    setLayer(note.layer);
    setStatus(note.status);
    setCategory(note.category);
    setProject(note.project);
    setPriority(note.priority);
    setTagsText(note.tags.join(", "));
    setDueDate(note.due_date);
    setBodyMd(note.body_md);
    setMode(note.body_md.trim() ? "read" : "edit");
    setDirty(false);
    setAiTurns([]);
    setPageStyle(loadNotePageStyle(note.slug));
  }, [note.slug, note.updated_at]);

  const updateStyle = (patch: Partial<NotePageStyle>) => {
    setPageStyle((prev) => {
      const next = { ...prev, ...patch };
      saveNotePageStyle(note.slug, next);
      if (patch.locked) setMode("read");
      return next;
    });
  };

  const fontCls =
    pageStyle.font === "serif" ? "font-serif" : pageStyle.font === "mono" ? "font-mono" : "font-sans";
  const coverObj = COVER_PRESETS.find((c) => c.id === pageStyle.cover);

  const persistNote = async (override?: Partial<LibrarianNote>) => {
    setSaving(true);
    try {
      await onSave({
        slug: note.slug,
        title,
        layer,
        status,
        category,
        project,
        priority,
        tags: tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        due_date: dueDate,
        body_md: bodyMd,
        relations: note.relations,
        source_url: note.source_url,
        ...override,
      });
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const insertSnippet = (snippet: string) => {
    if (pageStyle.locked) return;
    setBodyMd((prev) => `${prev.trimEnd()}\n\n${snippet}`);
    setDirty(true);
    setMode("edit");
  };

  const handleAppendAi = (md: string) => {
    if (pageStyle.locked) return;
    const nextBody = bodyMd.trim() ? `${bodyMd.trimEnd()}\n\n${md.trim()}\n` : `${md.trim()}\n`;
    setBodyMd(nextBody);
    setDirty(true);
    void persistNote({ body_md: nextBody });
  };

  const handleReplaceAi = (md: string) => {
    if (pageStyle.locked) return;
    const nextBody = `${md.trim()}\n`;
    setBodyMd(nextBody);
    setDirty(true);
    void persistNote({ body_md: nextBody });
  };

  const handleExportMd = () => {
    const content = `# ${title}\n\n${bodyMd}`;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${note.slug}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const segments = useMemo(() => {
    const out: Array<{ type: "text" | "mermaid"; content: string }> = [];
    const regex = /```mermaid\s*\n([\s\S]*?)```/gi;
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(bodyMd)) !== null) {
      if (match.index > lastIdx) {
        out.push({ type: "text", content: bodyMd.slice(lastIdx, match.index) });
      }
      out.push({ type: "mermaid", content: match[1].trim() });
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < bodyMd.length) {
      out.push({ type: "text", content: bodyMd.slice(lastIdx) });
    }
    return out;
  }, [bodyMd]);

  const renderInline = (line: string) => {
    const parts = line.split(/(\[\[[^\[\]]+\]\]|\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      const wm = part.match(/^\[\[([^\[\]|]+)(?:\|([^\[\]]+))?\]\]$/);
      if (wm) {
        const target = wm[1].trim();
        const label = (wm[2] || wm[1]).trim();
        const targetNote = allNotes.find(
          (n) => n.slug === target || n.title.toLowerCase() === target.toLowerCase(),
        );
        return (
          <button
            key={idx}
            type="button"
            onClick={() => targetNote && onOpenSlug(targetNote.slug)}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 text-xs cursor-pointer"
          >
            <Link2 className="w-3 h-3" />
            <span>{targetNote ? targetNote.title : label}</span>
          </button>
        );
      }
      const bm = part.match(/^\*\*([^*]+)\*\*$/);
      if (bm) return <strong key={idx} className="font-bold text-white">{bm[1]}</strong>;
      return <span key={idx}>{part}</span>;
    });
  };

  const renderMarkdownBlock = (block: string) => {
    const lines = block.split("\n");
    return (
      <div className="space-y-2.5">
        {lines.map((raw, i) => {
          const line = raw.trim();
          if (!line) return <div key={i} className="h-1" />;
          if (line.startsWith("> ")) {
            return (
              <div
                key={i}
                className="pl-4 py-1.5 border-l-2 border-slate-300/80 text-slate-200 text-sm leading-relaxed bg-white/[0.02] rounded-r-lg"
              >
                {renderInline(line.slice(2))}
              </div>
            );
          }
          if (line.startsWith("### ")) {
            return <h4 key={i} className="text-base font-bold text-white pt-2">{renderInline(line.slice(4))}</h4>;
          }
          if (line.startsWith("## ")) {
            return <h3 key={i} className="text-xl font-bold text-white pt-3">{renderInline(line.slice(3))}</h3>;
          }
          if (line.startsWith("# ")) {
            return <h2 key={i} className="text-2xl font-extrabold text-white pt-3">{renderInline(line.slice(2))}</h2>;
          }
          if (line.startsWith("- [x] ") || line.startsWith("- [ ] ")) {
            const done = line.startsWith("- [x] ");
            return (
              <div key={i} className="flex items-start gap-2 text-sm text-slate-200">
                <span className={`mt-0.5 text-xs ${done ? "text-emerald-400" : "text-slate-500"}`}>
                  {done ? "☑" : "☐"}
                </span>
                <span className={done ? "line-through text-slate-400" : ""}>{renderInline(line.slice(6))}</span>
              </div>
            );
          }
          if (line.startsWith("- ") || line.startsWith("* ")) {
            return (
              <div key={i} className="flex items-start gap-2 text-sm text-slate-200 leading-relaxed pl-1">
                <span className="text-cyan-400 mt-0.5">•</span>
                <span>{renderInline(line.slice(2))}</span>
              </div>
            );
          }
          return (
            <p key={i} className="text-sm text-slate-200 leading-relaxed">
              {renderInline(raw)}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div
      data-testid="mark-note-studio"
      className={`fixed inset-0 z-50 bg-[#0d0f13] text-slate-100 flex flex-col ${fontCls}`}
    >
      {/* Notion-style Top Bar */}
      <div className="h-12 px-3 sm:px-4 border-b border-white/10 bg-[#0d0f13]/95 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 text-xs font-medium cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Thư viện</span>
        </button>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-xs text-slate-200 min-w-0">
          {layer === "raw" ? <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" /> : <Globe className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
          <span className="truncate max-w-[160px] sm:max-w-[260px]">
            {layer === "raw" ? "Private" : "Wiki"} · {project}
          </span>
          {pageStyle.locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
        </div>

        <div className="flex items-center gap-1">
          {!pageStyle.locked && (
            <button
              type="button"
              onClick={() => setMode((m) => (m === "read" ? "edit" : "read"))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
            >
              {mode === "read" ? <Edit3 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{mode === "read" ? "Viết" : "Xem"}</span>
            </button>
          )}
          {dirty && !pageStyle.locked && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void persistNote()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "..." : "Lưu"}
            </button>
          )}
          <button
            type="button"
            onClick={() => updateStyle({ favorite: !pageStyle.favorite })}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
            title="Yêu thích"
          >
            <Star className={`w-4 h-4 ${pageStyle.favorite ? "text-amber-400 fill-amber-400" : "text-slate-400"}`} />
          </button>
          <button
            type="button"
            data-testid="mark-open-actions"
            onClick={() => setShowActions(true)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            title="Tùy biến & Hành động"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Workspace: Note Canvas + Optional In-Frame Split Ask AI */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Left/Main Note Canvas */}
        <div className={`flex-1 min-h-0 overflow-y-auto ${aiOpen ? "h-1/2 lg:h-full" : "h-full"}`}>
          {coverObj && coverObj.id && <div className={`w-full h-24 sm:h-32 ${coverObj.cls} border-b border-white/10`} />}

          <div className="max-w-3xl mx-auto px-5 sm:px-8 py-6 space-y-4">
            {/* Page Icon + Big Notion Title */}
            {pageStyle.icon && (
              <button
                type="button"
                onClick={() => setShowActions(true)}
                className="text-5xl leading-none hover:scale-105 transition cursor-pointer block"
                title="Đổi biểu tượng"
              >
                {pageStyle.icon}
              </button>
            )}

            <input
              value={title}
              readOnly={pageStyle.locked}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              placeholder="Tiêu đề trang ghi chú..."
              className="w-full bg-transparent text-2xl sm:text-4xl font-extrabold text-white tracking-tight focus:outline-none placeholder:text-slate-600"
            />

            {/* Compact Properties Toggle & Quick Insert Bar */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setShowProps((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-slate-300 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Thuộc tính ({status})
              </button>
              {!pageStyle.locked && (
                <>
                  <button
                    type="button"
                    onClick={() => insertSnippet("> **Lưu ý cốt lõi:** ")}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 cursor-pointer"
                  >
                    <Quote className="w-3 h-3" /> Callout
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet("## Mục mới\n")}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 cursor-pointer"
                  >
                    <Heading2 className="w-3 h-3" /> Tiêu đề
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet("- [ ] Việc cần làm 1\n- [ ] Việc cần làm 2")}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 cursor-pointer"
                  >
                    <CheckSquare className="w-3 h-3" /> Checklist
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAiOpen(true);
                      setPendingAiAction("diagram");
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 cursor-pointer"
                  >
                    <GitFork className="w-3 h-3" /> Vẽ sơ đồ
                  </button>
                </>
              )}
            </div>

            {showProps && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-2xl bg-white/[0.03] border border-white/10 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-400">Trạng thái</span>
                  <select
                    disabled={pageStyle.locked}
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value as LibrarianStatus);
                      setDirty(true);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#0d1220] border border-white/10 text-white"
                  >
                    <option value="inbox">Inbox</option>
                    <option value="in_progress">Đang làm</option>
                    <option value="distilled">Đã chắt lọc</option>
                    <option value="canonical">Chuẩn Canonical</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Dự án</span>
                  <input
                    disabled={pageStyle.locked}
                    value={project}
                    onChange={(e) => {
                      setProject(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#0d1220] border border-white/10 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Phân loại</span>
                  <input
                    disabled={pageStyle.locked}
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#0d1220] border border-white/10 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Ưu tiên</span>
                  <select
                    disabled={pageStyle.locked}
                    value={priority}
                    onChange={(e) => {
                      setPriority(e.target.value as LibrarianPriority);
                      setDirty(true);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#0d1220] border border-white/10 text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Hạn mốc</span>
                  <input
                    type="date"
                    disabled={pageStyle.locked}
                    value={dueDate}
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#0d1220] border border-white/10 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Tags</span>
                  <input
                    disabled={pageStyle.locked}
                    value={tagsText}
                    onChange={(e) => {
                      setTagsText(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-[#0d1220] border border-white/10 text-white"
                  />
                </label>
              </div>
            )}

            {/* Editor or Rich Read Canvas */}
            {mode === "edit" && !pageStyle.locked ? (
              <textarea
                value={bodyMd}
                onChange={(e) => {
                  setBodyMd(e.target.value);
                  setDirty(true);
                }}
                rows={16}
                placeholder="Bắt đầu ghi chú tại đây... Dùng > cho khối Callout, ## cho Tiêu đề, [[slug]] để nối liên kết, hoặc bấm Ask AI bên dưới để viết cùng Mark."
                className="w-full min-h-[340px] p-4 rounded-2xl bg-white/[0.03] border border-white/10 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-cyan-500/50 resize-y"
              />
            ) : (
              <div
                onDoubleClick={() => !pageStyle.locked && setMode("edit")}
                className="space-y-4 min-h-[240px]"
              >
                {segments.length === 0 ? (
                  <p className="text-sm text-slate-500 italic">
                    Trang đang trống — bấm nút Viết ở góc trên hoặc bấm Ask AI ở thanh dưới để bắt đầu cùng Mark.
                  </p>
                ) : (
                  segments.map((seg, idx) =>
                    seg.type === "mermaid" ? (
                      <MarkDiagramRenderer key={idx} code={seg.content} />
                    ) : (
                      <div key={idx}>{renderMarkdownBlock(seg.content)}</div>
                    ),
                  )
                )}
              </div>
            )}

            {/* Linked Backlinks */}
            {note.backlinks.length > 0 && (
              <div className="pt-4 border-t border-white/10 space-y-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Các trang liên kết tới đây ({note.backlinks.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {note.backlinks.map((bSlug) => {
                    const bn = allNotes.find((x) => x.slug === bSlug);
                    return (
                      <button
                        key={bSlug}
                        type="button"
                        onClick={() => onOpenSlug(bSlug)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-cyan-500/15 border border-white/10 text-xs text-slate-200 cursor-pointer"
                      >
                        <Link2 className="w-3 h-3 text-cyan-400" />
                        {bn ? bn.title : bSlug}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right / Bottom In-Frame Ask AI Co-Pilot */}
        {aiOpen && (
          <div className="h-1/2 lg:h-full lg:w-[400px] xl:w-[440px] shrink-0 min-h-0">
            <MarkNoteAiPanel
              noteTitle={title}
              noteBody={bodyMd}
              turns={aiTurns}
              setTurns={setAiTurns}
              pendingAction={pendingAiAction}
              onClearPendingAction={() => setPendingAiAction(null)}
              onAppendToNote={handleAppendAi}
              onReplaceNote={handleReplaceAi}
              onClose={() => setAiOpen(false)}
            />
          </div>
        )}
      </div>

      {/* Notion Floating Bottom Pill Bar */}
      <MarkFloatingBottomBar
        aiOpen={aiOpen}
        onToggleAi={() => setAiOpen((v) => !v)}
        onQuickSearch={() => setShowQuickJump(true)}
        onNewBlankNote={() => {
          if (onCreateBlank) void onCreateBlank();
        }}
      />

      {showActions && (
        <MarkPageActionsSheet
          style={pageStyle}
          layer={layer}
          onUpdateStyle={updateStyle}
          onToggleLayer={() => {
            const nextLayer: LibrarianLayer = layer === "raw" ? "wiki" : "raw";
            setLayer(nextLayer);
            void persistNote({ layer: nextLayer });
          }}
          onCopyLink={() => navigator.clipboard?.writeText(`[[${note.slug}]]`)}
          onCopyContent={() => navigator.clipboard?.writeText(`# ${title}\n\n${bodyMd}`)}
          onDuplicate={() => {
            if (onDuplicateNote) void onDuplicateNote({ ...note, title, body_md: bodyMd, layer, status, project, category });
          }}
          onExportMd={handleExportMd}
          onDelete={() => void onDelete(note.slug)}
          onOpenAi={(preset) => {
            setAiOpen(true);
            if (preset) setPendingAiAction(preset);
          }}
          onClose={() => setShowActions(false)}
        />
      )}

      {showQuickJump && (
        <MarkQuickJumpModal
          notes={allNotes}
          onSelect={(slug) => onOpenSlug(slug)}
          onClose={() => setShowQuickJump(false)}
        />
      )}
    </div>
  );
};
