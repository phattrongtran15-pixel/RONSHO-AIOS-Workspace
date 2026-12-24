import React, { useMemo, useState } from "react";
import "@blocknote/core/fonts/inter.css";
import "@blocknote/mantine/style.css";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import {
  ArrowLeft,
  ChevronRight,
  Lock,
  Unlock,
  MoreHorizontal,
  Search,
  SquarePen,
  X,
  Check,
  Copy,
  Send,
  Plus,
  Image as ImageIcon,
  Smile,
  Loader2,
} from "lucide-react";
import { RSIcon } from "../../../components/icons/RSIcon";
import { askLibrarianNoteAi } from "../utils/librarianApi";
import { sendCloudAwareChatMessage, useRuntimeMode } from "../../../lib/runtimeAdapter";

type FontStyle = "default" | "serif" | "mono";

interface NotionSandboxStudioProps {
  onClose?: () => void;
  embedded?: boolean;
}

const FONT_CLASS: Record<FontStyle, string> = {
  default: "font-sans",
  serif: "font-serif",
  mono: "font-mono",
};

const COVERS = [
  "",
  "linear-gradient(135deg, #1f2937 0%, #111827 50%, #312e81 100%)",
  "linear-gradient(135deg, #14532d 0%, #191919 60%, #0f172a 100%)",
  "linear-gradient(135deg, #451a03 0%, #191919 65%, #1f2937 100%)",
];

const ICONS = ["🧭", "📘", "🧠", "⚡", "🗂️", ""];

const INITIAL_BLOCKS = [
  {
    type: "paragraph" as const,
    content: [
      {
        type: "text" as const,
        text: "SANDBOX BLOCKNOTE · ",
        styles: { bold: true },
      },
      {
        type: "text" as const,
        text: "Gõ dấu / ở dòng mới để mở menu Block, bôi đen chữ để định dạng, hoặc bấm Ask AI ở thanh đáy để AI đọc trang này và chèn block trực tiếp.",
        styles: {},
      },
    ],
  },
  {
    type: "heading" as const,
    props: { level: 2 as const },
    content: "Mô hình trang ghi chú chuẩn Notion",
  },
  {
    type: "paragraph" as const,
    content:
      "Mỗi dòng, tiêu đề, danh sách kiểm tra hay khối mã đều là một Block độc lập. Trên máy tính anh có thể rê chuột sang trái để kéo thả block; trên điện thoại chạm trực tiếp vào dòng để soạn thảo mượt không bị vỡ khung.",
  },
  {
    type: "checkListItem" as const,
    props: { checked: true },
    content: "Bảng màu Dark Mode chuẩn Notion (#191919 / #252525 / #D4D4D4)",
  },
  {
    type: "checkListItem" as const,
    props: { checked: true },
    content: "Menu Actions trượt từ đáy (Ag Default / Serif / Mono, Icon, Cover, Lock)",
  },
  {
    type: "checkListItem" as const,
    props: { checked: false },
    content: "Test bấm Ask AI bên dưới -> Chèn kết quả thành block thật vào trang",
  },
];

export const NotionSandboxStudio: React.FC<NotionSandboxStudioProps> = ({ onClose, embedded = false }) => {
  const runtime = useRuntimeMode();
  const [title, setTitle] = useState("RON-SHO | NOTION BLOCKNOTE SANDBOX");
  const [iconIdx, setIconIdx] = useState(0);
  const [coverIdx, setCoverIdx] = useState(0);
  const [fontStyle, setFontStyle] = useState<FontStyle>("default");
  const [locked, setLocked] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<Array<{ role: "user" | "ai"; text: string }>>([]);

  const editor = useCreateBlockNote({
    initialContent: INITIAL_BLOCKS,
  });

  const handleResetNewPage = () => {
    setTitle("Ghi chú mới");
    setIconIdx(1);
    setCoverIdx(0);
    setLocked(false);
    editor.replaceBlocks(editor.document, [
      {
        type: "paragraph",
        content: "",
      },
    ]);
  };

  const handleCopyMarkdown = async () => {
    const md = await editor.blocksToMarkdownLossy(editor.document);
    try {
      await navigator.clipboard.writeText(`# ${title}\n\n${md}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleAskAi = async (customPrompt?: string) => {
    const q = (customPrompt ?? aiPrompt).trim();
    if (!q || aiLoading) return;
    setAiPrompt("");
    setAiMessages((prev) => [...prev, { role: "user", text: q }]);
    setAiLoading(true);
    try {
      const md = await editor.blocksToMarkdownLossy(editor.document);
      if (runtime.mode === "LOCAL_LIVE") {
        const res = await askLibrarianNoteAi({
          prompt: q,
          note_title: title,
          note_body: md,
          action: "chat",
        });
        const reply = res.reply_md || res.error || "Chưa nhận được phản hồi từ AI.";
        setAiMessages((prev) => [...prev, { role: "ai", text: reply }]);
      } else {
        const res = await sendCloudAwareChatMessage(
          `[BlockNote: ${title}] ${q}`,
          runtime.mode,
          "Gemini Free Pool (BlockNote AI)"
        );
        setAiMessages((prev) => [...prev, { role: "ai", text: res.reply }]);
      }
    } catch (err) {
      const res = await sendCloudAwareChatMessage(
        `[BlockNote: ${title}] ${q}`,
        "CLOUD_PREVIEW",
        "Gemini Free Pool (BlockNote AI)"
      );
      setAiMessages((prev) => [...prev, { role: "ai", text: res.reply }]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleInsertAiIntoPage = async (text: string) => {
    const blocks = await editor.tryParseMarkdownToBlocks(text);
    const lastBlock = editor.document[editor.document.length - 1];
    if (lastBlock && blocks.length > 0) {
      editor.insertBlocks(blocks, lastBlock, "after");
    }
    setShowAiPanel(false);
  };

  const searchMatches = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return editor.document.filter((b) => JSON.stringify(b.content || "").toLowerCase().includes(q));
  }, [searchQuery, editor.document]);

  return (
    <div
      data-testid="notion-sandbox-studio"
      className={`${
        embedded
          ? "relative h-full min-h-[540px] w-full"
          : "fixed inset-0 z-50"
      } flex flex-col bg-[#191919] text-[#D4D4D4] ${FONT_CLASS[fontStyle]}`}
    >
      {/* Top Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/10 px-3">
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9B9B9B] hover:bg-white/10 hover:text-white"
          aria-label="Quay lại"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => setShowActions(true)}
          className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#252525] px-3 py-1 text-xs font-medium text-[#D4D4D4]"
        >
          {locked ? <Lock className="h-3.5 w-3.5 text-amber-400" /> : <Unlock className="h-3.5 w-3.5 text-[#9B9B9B]" />}
          <span>{locked ? "Locked" : "Private"}</span>
          <ChevronRight className="h-3.5 w-3.5 text-[#9B9B9B]" />
        </button>

        <button
          type="button"
          data-testid="notion-sandbox-actions-btn"
          onClick={() => setShowActions(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9B9B9B] hover:bg-white/10 hover:text-white"
          aria-label="Actions"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>
      </header>

      {/* Quick Search Bar */}
      {showSearch && (
        <div className="flex items-center gap-2 border-b border-white/10 bg-[#202020] px-4 py-2">
          <Search className="h-4 w-4 text-[#9B9B9B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm block trong trang..."
            className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-[#9B9B9B]"
            autoFocus
          />
          {searchQuery && (
            <span className="text-xs text-[#9B9B9B]">{searchMatches.length} kết quả</span>
          )}
          <button type="button" onClick={() => { setShowSearch(false); setSearchQuery(""); }}>
            <X className="h-4 w-4 text-[#9B9B9B]" />
          </button>
        </div>
      )}

      {/* Main Scrollable Document Canvas */}
      <main className="flex-1 overflow-y-auto pb-28">
        {COVERS[coverIdx] && (
          <div className="h-28 w-full" style={{ background: COVERS[coverIdx] }} />
        )}
        <div className="mx-auto w-full max-w-[720px] px-4 pt-6 sm:px-8">
          {ICONS[iconIdx] && (
            <button
              type="button"
              onClick={() => setIconIdx((i) => (i + 1) % ICONS.length)}
              className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#252525] text-3xl hover:bg-white/10"
              title="Đổi biểu tượng"
            >
              {ICONS[iconIdx]}
            </button>
          )}

          <input
            type="text"
            value={title}
            disabled={locked}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tiêu đề trang..."
            className="mb-4 w-full bg-transparent text-2xl font-bold tracking-tight text-white outline-none placeholder:text-[#666] sm:text-3xl"
          />

          <div
            data-testid="notion-blocknote-editor"
            className="notion-blocknote-host -mx-3 sm:-mx-4"
            style={
              {
                "--bn-colors-editor-background": "#191919",
                "--bn-colors-editor-text": "#D4D4D4",
                "--bn-colors-menu-background": "#252525",
                "--bn-colors-menu-text": "#D4D4D4",
                "--bn-colors-hovered-background": "#2f2f2f",
                "--bn-colors-border": "rgba(255,255,255,0.13)",
              } as React.CSSProperties
            }
          >
            <BlockNoteView editor={editor} editable={!locked} theme="dark" />
          </div>
        </div>
      </main>

      {/* Bottom Floating Pill Bar (Notion Style) */}
      <div
        className={`pointer-events-none ${
          embedded ? "sticky bottom-3 mt-auto" : "fixed inset-x-0 bottom-4"
        } z-30 flex justify-center px-4 pb-[env(safe-area-inset-bottom)]`}
      >
        <div className="pointer-events-auto flex w-full max-w-md items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowSearch((s) => !s)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#252525]/95 text-[#D4D4D4] shadow-lg backdrop-blur hover:bg-[#303030]"
            aria-label="Tìm kiếm"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            data-testid="notion-sandbox-ask-ai"
            onClick={() => setShowAiPanel(true)}
            className="flex h-11 flex-1 items-center gap-2.5 rounded-full border border-white/15 bg-[#252525]/95 px-4 text-left text-sm text-[#9B9B9B] shadow-lg backdrop-blur hover:border-white/25 hover:text-white"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#191919]">
              <RSIcon name="orchestration/smart-route" size={14} state="idle" className="text-[#191919]" />
            </span>
            <span>Ask AI</span>
          </button>

          <button
            type="button"
            onClick={handleResetNewPage}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#252525]/95 text-[#D4D4D4] shadow-lg backdrop-blur hover:bg-[#303030]"
            aria-label="Trang mới"
          >
            <SquarePen className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Notion-Style Actions Bottom Sheet */}
      {showActions && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center"
          onClick={() => setShowActions(false)}
        >
          <div
            data-testid="notion-sandbox-actions-sheet"
            className="w-full max-w-md rounded-t-2xl border border-white/10 bg-[#202020] p-4 pb-8 text-[#D4D4D4] sm:rounded-2xl sm:pb-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="mb-3 text-center text-sm font-semibold text-white">Actions</div>

            {/* Ag Default / Serif / Mono */}
            <div className="mb-3 grid grid-cols-3 gap-2 rounded-xl bg-[#2a2a2a] p-1.5">
              {(
                [
                  { id: "default", label: "Default", cls: "font-sans" },
                  { id: "serif", label: "Serif", cls: "font-serif" },
                  { id: "mono", label: "Mono", cls: "font-mono" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFontStyle(f.id)}
                  className={`flex flex-col items-center rounded-lg py-2 ${
                    fontStyle === f.id ? "bg-white/10 text-[#529cca]" : "text-[#D4D4D4] hover:bg-white/5"
                  }`}
                >
                  <span className={`text-xl font-medium ${f.cls}`}>Ag</span>
                  <span className="text-[11px]">{f.label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-1 rounded-xl bg-[#2a2a2a] p-1">
              <button
                type="button"
                onClick={() => setIconIdx((i) => (i + 1) % ICONS.length)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-white/5"
              >
                <Smile className="h-4 w-4 text-[#9B9B9B]" />
                <span>Đổi / Ẩn biểu tượng trang</span>
              </button>
              <button
                type="button"
                onClick={() => setCoverIdx((i) => (i + 1) % COVERS.length)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-white/5"
              >
                <ImageIcon className="h-4 w-4 text-[#9B9B9B]" />
                <span>Đổi / Ẩn ảnh bìa</span>
              </button>
              <button
                type="button"
                onClick={() => setLocked((l) => !l)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm hover:bg-white/5"
              >
                <span className="flex items-center gap-3">
                  {locked ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-[#9B9B9B]" />}
                  <span>Lock page</span>
                </span>
                <span className={`text-xs ${locked ? "text-amber-400" : "text-[#9B9B9B]"}`}>
                  {locked ? "ON" : "OFF"}
                </span>
              </button>
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-white/5"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4 text-[#9B9B9B]" />}
                <span>{copied ? "Đã copy Markdown!" : "Copy page Markdown"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-Frame Ask AI Drawer */}
      {showAiPanel && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-end sm:justify-end sm:p-4"
          onClick={() => setShowAiPanel(false)}
        >
          <div
            data-testid="notion-sandbox-ai-panel"
            className="flex max-h-[75vh] w-full max-w-lg flex-col rounded-t-2xl border border-white/15 bg-[#202020] shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <RSIcon name="orchestration/smart-route" size={15} state="idle" className="text-[#529cca]" />
                <span>Mark AI · Đang đọc trang này</span>
              </div>
              <button type="button" onClick={() => setShowAiPanel(false)}>
                <X className="h-4 w-4 text-[#9B9B9B]" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 border-b border-white/10 px-4 py-2">
              {["Tóm tắt trang này", "Lập danh sách 5 việc cần làm", "Viết tiếp 1 đoạn giải thích rõ hơn"].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAskAi(preset)}
                    className="rounded-full bg-[#2a2a2a] px-2.5 py-1 text-xs text-[#D4D4D4] hover:bg-white/15"
                  >
                    {preset}
                  </button>
                )
              )}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
              {aiMessages.length === 0 && (
                <div className="text-xs text-[#9B9B9B]">
                  Hỏi bất cứ điều gì về trang đang mở — AI trả lời xong bấm nút Chèn vào trang là thành block thật ngay.
                </div>
              )}
              {aiMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl p-3 ${
                    m.role === "user" ? "ml-8 bg-[#2b3744] text-white" : "mr-4 bg-[#2a2a2a] text-[#D4D4D4]"
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.text}</div>
                  {m.role === "ai" && (
                    <button
                      type="button"
                      onClick={() => handleInsertAiIntoPage(m.text)}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#529cca]/20 px-2.5 py-1 text-xs font-medium text-[#7ec3ed] hover:bg-[#529cca]/30"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Chèn thành block vào trang</span>
                    </button>
                  )}
                </div>
              ))}
              {aiLoading && (
                <div className="flex items-center gap-2 text-xs text-[#9B9B9B]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Đang suy nghĩ...</span>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskAi();
              }}
              className="flex items-center gap-2 border-t border-white/10 p-3"
            >
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Nhờ AI viết, tóm tắt, hay cấu trúc lại..."
                className="flex-1 rounded-xl bg-[#2a2a2a] px-3 py-2 text-sm text-white outline-none placeholder:text-[#9B9B9B]"
              />
              <button
                type="submit"
                disabled={aiLoading || !aiPrompt.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#529cca] text-white disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
