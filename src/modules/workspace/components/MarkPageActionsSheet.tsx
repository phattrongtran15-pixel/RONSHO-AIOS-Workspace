import React, { useState } from "react";
import {
  X,
  Star,
  Copy,
  Files,
  Download,
  Trash2,
  Lock,
  Unlock,
  Sparkles,
  Languages,
  GitFork,
  RefreshCw,
  Smile,
  Image as ImageIcon,
  Link2,
  Check,
} from "lucide-react";
import type { LibrarianLayer, NoteFontStyle, NotePageStyle } from "../utils/librarianApi";

const ICON_PRESETS = ["🧭", "📝", "🧠", "⚡", "📊", "🎯", "🚀", "🛡️", "📚", "🔍", "🏗️", "💡"];

export const COVER_PRESETS: Array<{ id: string; label: string; cls: string }> = [
  { id: "", label: "Không bìa", cls: "bg-transparent" },
  { id: "indigo", label: "Indigo", cls: "bg-gradient-to-r from-indigo-950 via-cyan-900/70 to-slate-900" },
  { id: "emerald", label: "Emerald", cls: "bg-gradient-to-r from-emerald-950 via-teal-900/70 to-slate-900" },
  { id: "amber", label: "Amber", cls: "bg-gradient-to-r from-amber-950 via-orange-900/60 to-slate-900" },
  { id: "rose", label: "Crimson", cls: "bg-gradient-to-r from-rose-950 via-fuchsia-900/60 to-slate-900" },
  { id: "obsidian", label: "Obsidian", cls: "bg-gradient-to-r from-slate-800 via-zinc-900 to-black" },
];

interface MarkPageActionsSheetProps {
  style: NotePageStyle;
  layer: LibrarianLayer;
  onUpdateStyle: (patch: Partial<NotePageStyle>) => void;
  onToggleLayer: () => void;
  onCopyLink: () => void;
  onCopyContent: () => void;
  onDuplicate: () => void;
  onExportMd: () => void;
  onDelete: () => void;
  onOpenAi: (presetAction?: string) => void;
  onClose: () => void;
}

export const MarkPageActionsSheet: React.FC<MarkPageActionsSheetProps> = ({
  style,
  layer,
  onUpdateStyle,
  onToggleLayer,
  onCopyLink,
  onCopyContent,
  onDuplicate,
  onExportMd,
  onDelete,
  onOpenAi,
  onClose,
}) => {
  const [showIcons, setShowIcons] = useState(false);
  const [showCovers, setShowCovers] = useState(false);
  const [copiedFlag, setCopiedFlag] = useState<string | null>(null);

  const flash = (key: string, fn: () => void) => {
    fn();
    setCopiedFlag(key);
    window.setTimeout(() => setCopiedFlag(null), 1400);
  };

  const fonts: Array<{ id: NoteFontStyle; label: string; sampleCls: string }> = [
    { id: "default", label: "Default", sampleCls: "font-sans" },
    { id: "serif", label: "Serif", sampleCls: "font-serif" },
    { id: "mono", label: "Mono", sampleCls: "font-mono" },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        data-testid="mark-page-actions-sheet"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[86vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#16171a] border border-white/10 shadow-2xl p-4 space-y-3"
      >
        <div className="flex items-center justify-between pb-1">
          <div className="w-8" />
          <div className="text-sm font-bold text-white">Tùy biến & Hành động</div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Typography 3-column selector (Notion style) */}
        <div className="grid grid-cols-3 gap-2 p-2 rounded-2xl bg-white/[0.04] border border-white/5">
          {fonts.map((f) => {
            const active = style.font === f.id;
            return (
              <button
                key={f.id}
                type="button"
                data-testid={`mark-font-${f.id}`}
                onClick={() => onUpdateStyle({ font: f.id })}
                className={`flex flex-col items-center py-2.5 rounded-xl transition cursor-pointer ${
                  active ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40" : "text-slate-300 hover:bg-white/5"
                }`}
              >
                <span className={`text-2xl font-semibold ${f.sampleCls}`}>Ag</span>
                <span className="text-[11px] mt-0.5">{f.label}</span>
              </button>
            );
          })}
        </div>

        {/* Customize Page Group */}
        <div className="rounded-2xl bg-white/[0.04] border border-white/5 divide-y divide-white/5 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowIcons((v) => !v)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Smile className="w-4 h-4 text-slate-400" />
              Đổi biểu tượng trang (Icon)
            </span>
            <span className="text-base">{style.icon || "—"}</span>
          </button>
          {showIcons && (
            <div className="p-3 flex flex-wrap gap-2 bg-black/25">
              {ICON_PRESETS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => onUpdateStyle({ icon: ic })}
                  className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center cursor-pointer ${
                    style.icon === ic ? "bg-cyan-500/25 border border-cyan-400" : "bg-white/5 hover:bg-white/10"
                  }`}
                >
                  {ic}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onUpdateStyle({ icon: "" })}
                className="px-2.5 h-9 rounded-xl text-xs text-slate-400 bg-white/5 hover:bg-white/10 cursor-pointer"
              >
                Ẩn
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowCovers((v) => !v)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <ImageIcon className="w-4 h-4 text-slate-400" />
              Ảnh bìa trang (Cover)
            </span>
            <span className="text-xs text-cyan-300">{style.cover ? style.cover : "Tắt"}</span>
          </button>
          {showCovers && (
            <div className="p-3 grid grid-cols-3 gap-2 bg-black/25">
              {COVER_PRESETS.map((cv) => (
                <button
                  key={cv.id || "none"}
                  type="button"
                  onClick={() => onUpdateStyle({ cover: cv.id })}
                  className={`h-10 rounded-xl text-[11px] font-medium border cursor-pointer ${cv.cls} ${
                    style.cover === cv.id ? "border-cyan-400 text-white" : "border-white/10 text-slate-300"
                  }`}
                >
                  {cv.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            data-testid="mark-toggle-lock"
            onClick={() => onUpdateStyle({ locked: !style.locked })}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              {style.locked ? <Lock className="w-4 h-4 text-amber-400" /> : <Unlock className="w-4 h-4 text-slate-400" />}
              Khóa trang (Lock page)
            </span>
            <span
              className={`w-10 h-5 rounded-full flex items-center px-0.5 transition ${
                style.locked ? "bg-cyan-500 justify-end" : "bg-white/15 justify-start"
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleLayer();
              onClose();
            }}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <RefreshCw className="w-4 h-4 text-slate-400" />
              {layer === "raw" ? "Chuyển thành Wiki (Turn into wiki)" : "Chuyển về Bản nháp (raw/)"}
            </span>
            <span className="text-xs font-mono text-cyan-300">{layer}/</span>
          </button>
        </div>

        {/* AI Quick Actions Group */}
        <div className="rounded-2xl bg-white/[0.04] border border-white/5 divide-y divide-white/5 overflow-hidden">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAi();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-cyan-300 hover:bg-white/5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Làm việc với Mark AI trong khung hình
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAi("translate_en");
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <Languages className="w-4 h-4 text-slate-400" />
            Dịch trang sang Tiếng Anh (Translate)
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAi("diagram");
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <GitFork className="w-4 h-4 text-slate-400" />
            Vẽ sơ đồ trực quan từ ghi chú
          </button>
        </div>

        {/* Page Utility Group */}
        <div className="rounded-2xl bg-white/[0.04] border border-white/5 divide-y divide-white/5 overflow-hidden">
          <button
            type="button"
            onClick={() => onUpdateStyle({ favorite: !style.favorite })}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Star className={`w-4 h-4 ${style.favorite ? "text-amber-400 fill-amber-400" : "text-slate-400"}`} />
              {style.favorite ? "Bỏ khỏi Yêu thích" : "Thêm vào Yêu thích (Favorites)"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => flash("link", onCopyLink)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Link2 className="w-4 h-4 text-slate-400" />
              Sao chép liên kết [[wikilink]]
            </span>
            {copiedFlag === "link" && <Check className="w-4 h-4 text-emerald-400" />}
          </button>
          <button
            type="button"
            onClick={() => flash("content", onCopyContent)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Copy className="w-4 h-4 text-slate-400" />
              Sao chép toàn bộ nội dung
            </span>
            {copiedFlag === "content" && <Check className="w-4 h-4 text-emerald-400" />}
          </button>
          <button
            type="button"
            onClick={() => {
              onDuplicate();
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <Files className="w-4 h-4 text-slate-400" />
            Nhân bản trang (Duplicate)
          </button>
          <button
            type="button"
            onClick={() => {
              onExportMd();
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-slate-200 hover:bg-white/5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-400" />
            Xuất file Markdown (.md)
          </button>
          <button
            type="button"
            onClick={() => {
              onDelete();
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Xóa trang (Move to Trash)
          </button>
        </div>
      </div>
    </div>
  );
};
