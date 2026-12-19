import React, { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  GitBranch,
  GitFork,
  Info,
  Languages,
  Loader2,
  MoreHorizontal,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import type { WorkspaceMessage } from "../contracts/harness";

const LANG_OPTIONS = [
  { code: "vi", label: "Tiếng Việt" },
  { code: "en", label: "English" },
  { code: "ja", label: "Tiếng Nhật" },
  { code: "ko", label: "Tiếng Hàn" },
  { code: "zh", label: "Tiếng Trung" },
  { code: "de", label: "Tiếng Đức" },
  { code: "fr", label: "Tiếng Pháp" },
];

interface MessageExtraMenuProps {
  message: WorkspaceMessage;
  onSessionBranched?: (newSessionId: string) => void;
  onForkFromMessage?: (messageId: string) => void;
  feedback?: "up" | "down" | null;
  onFeedback?: (val: "up" | "down") => void;
  bookmarked?: boolean;
  onToggleBookmark?: () => void;
  metaOpen?: boolean;
  onToggleMeta?: () => void;
}

export const MessageExtraMenu: React.FC<MessageExtraMenuProps> = ({
  message,
  onSessionBranched,
  onForkFromMessage,
  feedback,
  onFeedback,
  bookmarked = false,
  onToggleBookmark,
  metaOpen = false,
  onToggleMeta,
}) => {
  const [open, setOpen] = useState(false);
  const [alignLeft, setAlignLeft] = useState(false);
  const [langMenu, setLangMenu] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [branching, setBranching] = useState(false);
  const [translation, setTranslation] = useState<{
    lang: string;
    text: string;
    model: string;
  } | null>(null);
  const [branchMsg, setBranchMsg] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setLangMenu(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setLangMenu(false);
      }
    };
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleTranslate = async (langCode: string) => {
    setTranslating(true);
    setOpen(false);
    setLangMenu(false);
    try {
      const res = await fetch("/api/v1/workspace/messages/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message.content, target_lang: langCode }),
      });
      const data = await res.json();
      if (res.ok && data.translated_text) {
        setTranslation({
          lang: data.target_label || langCode,
          text: data.translated_text,
          model: data.model_id || "flash",
        });
      }
    } finally {
      setTranslating(false);
    }
  };

  const handleBranch = async () => {
    setBranching(true);
    setOpen(false);
    try {
      const res = await fetch(`/api/v1/workspace/sessions/${message.session_id}/branch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ up_to_message_id: message.message_id }),
      });
      const data = await res.json();
      if (res.ok && data.session_id) {
        setBranchMsg(`Đã tạo chủ đề phụ (${data.copied_messages || 0} tin nhắn)`);
        onSessionBranched?.(data.session_id);
        setTimeout(() => setBranchMsg(""), 3000);
      }
    } finally {
      setBranching(false);
    }
  };

  return (
    <div ref={containerRef} className="relative inline-flex flex-col items-start">
      <div className="relative inline-flex items-center gap-1">
        <button
          type="button"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setAlignLeft(rect.left < 240);
            setOpen((v) => !v);
            setLangMenu(false);
          }}
          title="Thêm thao tác (Đánh giá, Lưu, Fork, Dịch, Meta)"
          aria-label="More message actions"
          aria-expanded={open}
          data-testid={`message-more-btn-${message.message_id}`}
          className={`inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[11px] transition-colors ${
            open
              ? "bg-[#1E1E1E] text-[#F3EEDF]"
              : "text-[#82877D] hover:bg-[#1A1C1A] hover:text-[#F3EEDF]"
          }`}
        >
          {translating || branching ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF790F]" />
          ) : (
            <MoreHorizontal className="h-3.5 w-3.5" />
          )}
        </button>

        {branchMsg && (
          <span className="rounded bg-[#164E3F]/30 px-1.5 py-0.5 text-[10px] text-[#87C9AB]">
            ✓ {branchMsg}
          </span>
        )}

        {open && (
          <div
            role="menu"
            className={`absolute bottom-8 ${
              alignLeft ? "left-0" : "right-0"
            } z-40 w-52 max-w-[85vw] rounded-xl border border-[#30332E] bg-[#141715] p-1.5 text-xs shadow-2xl space-y-0.5`}
          >
            {onFeedback && (
              <div className="flex items-center gap-1 px-1 pb-1 mb-1 border-b border-[#252824]">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onFeedback("up");
                    setOpen(false);
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] transition-colors ${
                    feedback === "up"
                      ? "bg-[#164E3F]/45 text-[#87C9AB]"
                      : "text-[#D6D9D2] hover:bg-[#1E221F]"
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>Hữu ích</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onFeedback("down");
                    setOpen(false);
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] transition-colors ${
                    feedback === "down"
                      ? "bg-[#3A1B1B] text-[#FCA5A5]"
                      : "text-[#D6D9D2] hover:bg-[#1E221F]"
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                  <span>Chưa đạt</span>
                </button>
              </div>
            )}

            {onToggleBookmark && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleBookmark();
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left transition-colors ${
                  bookmarked
                    ? "bg-[#24160B] text-[#FF790F]"
                    : "text-[#E5E7EB] hover:bg-[#1E221F]"
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? "fill-current" : ""}`} />
                <span>{bookmarked ? "Bỏ đánh dấu" : "Đánh dấu tin nhắn"}</span>
              </button>
            )}

            {onToggleMeta && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleMeta();
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left transition-colors ${
                  metaOpen
                    ? "bg-[#164E3F]/35 text-[#87C9AB]"
                    : "text-[#E5E7EB] hover:bg-[#1E221F]"
                }`}
              >
                <Info className="h-3.5 w-3.5 text-[#87C9AB]" />
                <span>{metaOpen ? "Ẩn thông tin Meta" : "Thông tin Reasoning & Meta"}</span>
              </button>
            )}

            {onForkFromMessage && message.status === "DONE" && (
              <button
                type="button"
                role="menuitem"
                data-testid={`fork-btn-${message.message_id}`}
                onClick={() => {
                  onForkFromMessage(message.message_id);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-[#1E221F] transition-colors"
              >
                <GitFork className="h-3.5 w-3.5 text-[#87C9AB]" />
                <span>Tách nhánh (Fork)</span>
              </button>
            )}

            <div className="my-1 border-t border-[#252824]" />

            <button
              type="button"
              role="menuitem"
              onClick={() => setLangMenu((v) => !v)}
              className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-[#1E221F] transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Languages className="h-3.5 w-3.5 text-[#87C9AB]" />
                Dịch (Flash)
              </span>
              <span className="text-[10px] text-[#82877D]">▸</span>
            </button>
            {langMenu && (
              <div className="my-1 grid grid-cols-2 gap-1 rounded border border-[#232622] bg-[#080A09] p-1">
                {LANG_OPTIONS.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => void handleTranslate(l.code)}
                    className="rounded px-2 py-1 text-left text-[11px] text-[#D6D9D2] hover:bg-[#164E3F]/40 hover:text-[#87C9AB]"
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleBranch()}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[#E5E7EB] hover:bg-[#1E221F] transition-colors"
            >
              <GitBranch className="h-3.5 w-3.5 text-[#FF790F]" />
              Tạo chủ đề phụ
            </button>
          </div>
        )}
      </div>

      {translation && (
        <div className="mt-2 w-full max-w-xl rounded-lg border border-[#164E3F] bg-[#0D1915] p-2.5 text-xs text-[#DFDCD0]">
          <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#87C9AB]">
            <span>
              Bản dịch ({translation.lang}) · {translation.model}
            </span>
            <button
              type="button"
              onClick={() => setTranslation(null)}
              className="rounded p-0.5 hover:bg-[#164E3F]/50"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <div className="whitespace-pre-wrap leading-relaxed">{translation.text}</div>
        </div>
      )}
    </div>
  );
};
