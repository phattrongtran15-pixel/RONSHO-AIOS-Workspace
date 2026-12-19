import React, { useState } from "react";
import {
  Sparkles,
  Send,
  PlusCircle,
  Replace,
  Copy,
  X,
  Search,
  SquarePen,
  Loader2,
  Check,
} from "lucide-react";
import { askLibrarianNoteAi, type LibrarianNote } from "../utils/librarianApi";
import { MarkDiagramRenderer } from "./MarkDiagramRenderer";

export interface AiTurn {
  role: "user" | "assistant";
  content: string;
  provider?: string;
  model_id?: string;
}

interface MarkNoteAiPanelProps {
  noteTitle: string;
  noteBody: string;
  turns: AiTurn[];
  setTurns: React.Dispatch<React.SetStateAction<AiTurn[]>>;
  pendingAction?: string | null;
  onClearPendingAction: () => void;
  onAppendToNote: (md: string) => void;
  onReplaceNote: (md: string) => void;
  onClose: () => void;
}

const AI_PRESETS = [
  { id: "summarize", label: "Tóm tắt" },
  { id: "expand", label: "Mở rộng ý" },
  { id: "callout", label: "Tạo Callout" },
  { id: "diagram", label: "Vẽ sơ đồ" },
  { id: "translate_en", label: "Dịch EN" },
  { id: "translate_vi", label: "Dịch VI" },
];

export const MarkNoteAiPanel: React.FC<MarkNoteAiPanelProps> = ({
  noteTitle,
  noteBody,
  turns,
  setTurns,
  pendingAction,
  onClearPendingAction,
  onAppendToNote,
  onReplaceNote,
  onClose,
}) => {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const runAsk = async (promptText: string, actionId = "custom") => {
    const cleanPrompt = promptText.trim();
    if (!cleanPrompt && actionId === "custom") return;
    setBusy(true);
    const displayLabel = cleanPrompt || AI_PRESETS.find((p) => p.id === actionId)?.label || actionId;
    const nextHistory: AiTurn[] = [...turns, { role: "user", content: displayLabel }];
    setTurns(nextHistory);
    setInput("");
    try {
      const res = await askLibrarianNoteAi({
        prompt: cleanPrompt,
        action: actionId,
        note_title: noteTitle,
        note_body: noteBody,
        history: nextHistory.slice(-6).map((t) => ({ role: t.role, content: t.content })),
      });
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.ok ? res.reply_md : `Lỗi AI: ${res.error || "Không phản hồi"}`,
          provider: res.provider,
          model_id: res.model_id,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  React.useEffect(() => {
    if (pendingAction) {
      const act = pendingAction;
      onClearPendingAction();
      void runAsk("", act);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAction]);

  const extractMermaid = (md: string) => {
    const m = md.match(/```mermaid\s*\n([\s\S]*?)```/i);
    return m ? m[1].trim() : null;
  };

  return (
    <div
      data-testid="mark-note-ai-panel"
      className="flex flex-col h-full bg-[#0e1320] border-t lg:border-t-0 lg:border-l border-white/10"
    >
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-full bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300 shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">Mark Ask AI · Đang đọc trang này</div>
            <div className="text-[10px] text-slate-400 truncate">Chèn thẳng kết quả vào Note bằng 1 chạm</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Action Chips */}
      <div className="px-3 py-2 flex items-center gap-1.5 overflow-x-auto border-b border-white/5 shrink-0">
        {AI_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={busy}
            onClick={() => void runAsk("", p.id)}
            className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-cyan-500/20 hover:text-cyan-200 border border-white/10 text-[11px] text-slate-200 whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Conversation Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {turns.length === 0 ? (
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 text-xs text-slate-400 space-y-1.5">
            <div className="font-semibold text-slate-200">Vừa ghi chú vừa làm việc với Mark AI</div>
            <p>
              Hỏi bất cứ điều gì về trang <strong className="text-cyan-300">{noteTitle}</strong>, yêu cầu viết tiếp,
              phản biện, dịch thuật hoặc vẽ sơ đồ — rồi bấm <strong className="text-white">Chèn vào Note</strong> ngay
              tại đây.
            </p>
          </div>
        ) : (
          turns.map((t, idx) => {
            const mermaidCode = t.role === "assistant" ? extractMermaid(t.content) : null;
            return (
              <div
                key={idx}
                className={`rounded-2xl p-3 text-xs leading-relaxed ${
                  t.role === "user"
                    ? "bg-cyan-500/15 border border-cyan-500/25 text-cyan-100 ml-6"
                    : "bg-white/[0.04] border border-white/10 text-slate-200 mr-2 space-y-2"
                }`}
              >
                {t.role === "assistant" && t.model_id && (
                  <div className="text-[10px] font-mono text-slate-400">
                    {t.provider} · {t.model_id}
                  </div>
                )}
                <div className="whitespace-pre-wrap break-words">{t.content}</div>
                {mermaidCode && <MarkDiagramRenderer code={mermaidCode} />}
                {t.role === "assistant" && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => onAppendToNote(t.content)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-[11px] font-medium cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      Chèn vào Note
                    </button>
                    <button
                      type="button"
                      onClick={() => onReplaceNote(t.content)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-[11px] cursor-pointer"
                    >
                      <Replace className="w-3 h-3" />
                      Thay thế
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(t.content);
                        setCopiedIdx(idx);
                        window.setTimeout(() => setCopiedIdx(null), 1200);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] cursor-pointer"
                    >
                      {copiedIdx === idx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
        {busy && (
          <div className="flex items-center gap-2 text-xs text-cyan-300 px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Mark đang đọc ghi chú và soạn câu trả lời...
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runAsk(input, "custom");
        }}
        className="p-2.5 border-t border-white/10 flex items-center gap-2 bg-[#0a0f1a]"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nhắn Mark AI viết tiếp, phân tích, vẽ sơ đồ..."
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="p-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

interface MarkFloatingBottomBarProps {
  aiOpen: boolean;
  onToggleAi: () => void;
  onQuickSearch: () => void;
  onNewBlankNote: () => void;
}

export const MarkFloatingBottomBar: React.FC<MarkFloatingBottomBarProps> = ({
  aiOpen,
  onToggleAi,
  onQuickSearch,
  onNewBlankNote,
}) => (
  <div className="px-4 py-2.5 border-t border-white/10 bg-[#0b0e14]/95 backdrop-blur-md flex items-center justify-center gap-2.5 shrink-0">
    <button
      type="button"
      title="Tìm nhanh ghi chú"
      onClick={onQuickSearch}
      className="w-10 h-10 rounded-full bg-white/[0.06] hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
    >
      <Search className="w-4 h-4" />
    </button>
    <button
      type="button"
      data-testid="mark-floating-ask-ai"
      onClick={onToggleAi}
      className={`flex-1 max-w-md h-10 px-4 rounded-full border flex items-center gap-2.5 text-sm transition cursor-pointer ${
        aiOpen
          ? "bg-cyan-500/20 border-cyan-400/60 text-cyan-200"
          : "bg-white/[0.06] hover:bg-white/10 border-white/10 text-slate-300"
      }`}
    >
      <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-400 text-slate-950 flex items-center justify-center shrink-0">
        <Sparkles className="w-3.5 h-3.5" />
      </span>
      <span className="truncate">{aiOpen ? "Đang mở Mark AI bên cạnh..." : "Ask AI · Hỏi Mark trên trang này"}</span>
    </button>
    <button
      type="button"
      title="Tạo trang ghi chú mới"
      data-testid="mark-floating-new-note"
      onClick={onNewBlankNote}
      className="w-10 h-10 rounded-full bg-white/[0.06] hover:bg-cyan-500/20 border border-white/10 flex items-center justify-center text-slate-200 hover:text-cyan-300 cursor-pointer shrink-0"
    >
      <SquarePen className="w-4 h-4" />
    </button>
  </div>
);

interface MarkQuickJumpModalProps {
  notes: LibrarianNote[];
  onSelect: (slug: string) => void;
  onClose: () => void;
}

export const MarkQuickJumpModal: React.FC<MarkQuickJumpModalProps> = ({ notes, onSelect, onClose }) => {
  const [q, setQ] = useState("");
  const hits = notes.filter(
    (n) => !q.trim() || `${n.title} ${n.project} ${n.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="fixed inset-0 z-[75] flex items-start justify-center pt-16 bg-black/70 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#141923] border border-white/15 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-white/10">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm và nhảy nhanh sang ghi chú khác..."
            className="flex-1 bg-transparent text-sm text-white focus:outline-none"
          />
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
          {hits.map((n) => (
            <button
              key={n.slug}
              type="button"
              onClick={() => {
                onSelect(n.slug);
                onClose();
              }}
              className="w-full text-left px-3.5 py-2.5 hover:bg-white/5 cursor-pointer"
            >
              <div className="text-xs font-semibold text-white truncate">{n.title}</div>
              <div className="text-[11px] text-slate-400 truncate">
                {n.layer}/ · {n.project}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
