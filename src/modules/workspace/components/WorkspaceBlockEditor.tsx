import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Columns3,
  Heading1,
  Heading2,
  Lightbulb,
  List,
  ListChecks,
  Plus,
  Quote,
  Rows3,
  Table2,
  Trash2,
} from "lucide-react";

export type WorkspaceBlockType =
  | "paragraph"
  | "h1"
  | "h2"
  | "h3"
  | "todo"
  | "bullet"
  | "callout"
  | "table";

export interface WorkspaceBlock {
  id: string;
  type: WorkspaceBlockType;
  text: string;
  checked?: boolean;
  headers?: string[];
  rows?: string[][];
}

let blockCounter = 0;
export function createBlockId(): string {
  blockCounter += 1;
  return `blk_${Date.now().toString(36)}_${blockCounter}`;
}

export function createEmptyBlock(type: WorkspaceBlockType = "paragraph"): WorkspaceBlock {
  if (type === "table") {
    return {
      id: createBlockId(),
      type: "table",
      text: "",
      headers: ["Hạng mục", "Trạng thái", "Ghi chú"],
      rows: [
        ["", "Đang làm", ""],
        ["", "", ""],
      ],
    };
  }
  return {
    id: createBlockId(),
    type,
    text: "",
    checked: type === "todo" ? false : undefined,
  };
}

function parseTableCells(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((c) => c.trim());
}

function isSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("-")) return false;
  return /^\|?[\s:|-]+\|?$/.test(trimmed);
}

export function markdownToBlocks(md: string): WorkspaceBlock[] {
  const raw = (md || "").replace(/\r\n/g, "\n");
  if (!raw.trim()) {
    return [createEmptyBlock("paragraph")];
  }
  const lines = raw.split("\n");
  const blocks: WorkspaceBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Markdown Table
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isSeparatorLine(lines[i + 1])
    ) {
      const headers = parseTableCells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && !isSeparatorLine(lines[i])) {
        const cells = parseTableCells(lines[i]);
        while (cells.length < headers.length) cells.push("");
        rows.push(cells.slice(0, headers.length));
        i += 1;
      }
      if (rows.length === 0) {
        rows.push(headers.map(() => ""));
      }
      blocks.push({
        id: createBlockId(),
        type: "table",
        text: "",
        headers,
        rows,
      });
      continue;
    }

    // Headings
    const h3 = line.match(/^###\s*(.*)$/);
    if (h3) {
      blocks.push({ id: createBlockId(), type: "h3", text: h3[1] });
      i += 1;
      continue;
    }
    const h2 = line.match(/^##\s*(.*)$/);
    if (h2) {
      blocks.push({ id: createBlockId(), type: "h2", text: h2[1] });
      i += 1;
      continue;
    }
    const h1 = line.match(/^#\s*(.*)$/);
    if (h1) {
      blocks.push({ id: createBlockId(), type: "h1", text: h1[1] });
      i += 1;
      continue;
    }

    // Todo / Checklist
    const todo = line.match(/^\s*[-*]\s+\[([ xX])\]\s*(.*)$/);
    if (todo) {
      blocks.push({
        id: createBlockId(),
        type: "todo",
        checked: todo[1].toLowerCase() === "x",
        text: todo[2],
      });
      i += 1;
      continue;
    }

    // Bullet list
    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    if (bullet) {
      blocks.push({ id: createBlockId(), type: "bullet", text: bullet[1] });
      i += 1;
      continue;
    }

    // Callout / Blockquote
    const quote = line.match(/^>\s*(.*)$/);
    if (quote) {
      const quoteLines = [quote[1]];
      i += 1;
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s*/, ""));
        i += 1;
      }
      blocks.push({
        id: createBlockId(),
        type: "callout",
        text: quoteLines.join("\n"),
      });
      continue;
    }

    // Regular paragraph
    blocks.push({ id: createBlockId(), type: "paragraph", text: line });
    i += 1;
  }

  return blocks.length > 0 ? blocks : [createEmptyBlock("paragraph")];
}

export function blocksToMarkdown(blocks: WorkspaceBlock[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.type === "h1") {
      out.push(`# ${b.text}`);
    } else if (b.type === "h2") {
      out.push(`## ${b.text}`);
    } else if (b.type === "h3") {
      out.push(`### ${b.text}`);
    } else if (b.type === "todo") {
      out.push(`- [${b.checked ? "x" : " "}] ${b.text}`);
    } else if (b.type === "bullet") {
      out.push(`- ${b.text}`);
    } else if (b.type === "callout") {
      const lines = (b.text || "").split("\n");
      out.push(lines.map((l) => `> ${l}`).join("\n"));
    } else if (b.type === "table") {
      const headers = b.headers && b.headers.length > 0 ? b.headers : ["Cột 1", "Cột 2"];
      const safeCell = (s: string) => (s || "").replace(/\|/g, "/").replace(/\n/g, " ");
      const headerRow = `| ${headers.map(safeCell).join(" | ")} |`;
      const sepRow = `| ${headers.map(() => "---").join(" | ")} |`;
      const bodyRows = (b.rows || []).map(
        (r) => `| ${headers.map((_, idx) => safeCell(r[idx] || "")).join(" | ")} |`
      );
      out.push([headerRow, sepRow, ...bodyRows].join("\n"));
    } else {
      out.push(b.text);
    }
  }
  return out.join("\n\n").trim();
}

interface AutoGrowTextareaProps {
  value: string;
  placeholder: string;
  className: string;
  onChange: (val: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onPaste?: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  onFocus: () => void;
  inputRef: (el: HTMLTextAreaElement | null) => void;
}

const AutoGrowTextarea: React.FC<AutoGrowTextareaProps> = ({
  value,
  placeholder,
  className,
  onChange,
  onKeyDown,
  onPaste,
  onFocus,
  inputRef,
}) => {
  const localRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = localRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={(el) => {
        localRef.current = el;
        inputRef(el);
      }}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      onFocus={onFocus}
      placeholder={placeholder}
      className={`w-full bg-transparent outline-none resize-none overflow-hidden ${className}`}
    />
  );
};

interface WorkspaceBlockEditorProps {
  blocks: WorkspaceBlock[];
  focusedBlockId: string | null;
  onChangeBlocks: (next: WorkspaceBlock[]) => void;
  onFocusBlock: (id: string) => void;
  focusRequestBlockId?: string | null;
  onClearFocusRequest?: () => void;
}

const SLASH_OPTIONS: { type: WorkspaceBlockType; label: string; hint: string; icon: React.FC<{ className?: string }> }[] = [
  { type: "h1", label: "Mục lớn", hint: "Tiêu đề H1", icon: Heading1 },
  { type: "h2", label: "Mục nhỏ", hint: "Tiêu đề H2", icon: Heading2 },
  { type: "todo", label: "Checklist", hint: "Việc cần làm", icon: ListChecks },
  { type: "bullet", label: "Gạch đầu dòng", hint: "Danh sách", icon: List },
  { type: "table", label: "Bảng", hint: "Bảng dữ liệu", icon: Table2 },
  { type: "callout", label: "Callout", hint: "Khối nổi bật", icon: Quote },
];

export const WorkspaceBlockEditor: React.FC<WorkspaceBlockEditorProps> = ({
  blocks,
  focusedBlockId,
  onChangeBlocks,
  onFocusBlock,
  focusRequestBlockId,
  onClearFocusRequest,
}) => {
  const inputRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const [slashBlockId, setSlashBlockId] = useState<string | null>(null);
  const [allBlocksSelected, setAllBlocksSelected] = useState<boolean>(false);
  const undoStackRef = useRef<WorkspaceBlock[][]>([]);

  const pushUndo = (snapshot: WorkspaceBlock[]) => {
    undoStackRef.current = [...undoStackRef.current.slice(-29), snapshot.map((b) => ({ ...b }))];
  };

  useEffect(() => {
    if (!allBlocksSelected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        pushUndo(blocks);
        const fresh = createEmptyBlock("paragraph");
        onChangeBlocks([fresh]);
        onFocusBlock(fresh.id);
        setAllBlocksSelected(false);
        window.setTimeout(() => inputRefs.current[fresh.id]?.focus(), 20);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        e.preventDefault();
        void navigator.clipboard?.writeText(blocksToMarkdown(blocks));
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "x") {
        e.preventDefault();
        pushUndo(blocks);
        void navigator.clipboard?.writeText(blocksToMarkdown(blocks));
        const fresh = createEmptyBlock("paragraph");
        onChangeBlocks([fresh]);
        onFocusBlock(fresh.id);
        setAllBlocksSelected(false);
        window.setTimeout(() => inputRefs.current[fresh.id]?.focus(), 20);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        const prev = undoStackRef.current.pop();
        if (prev) {
          e.preventDefault();
          onChangeBlocks(prev);
          setAllBlocksSelected(false);
        }
        return;
      }
      if (e.key === "Escape") {
        setAllBlocksSelected(false);
      }
    };
    const onDown = () => setAllBlocksSelected(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [allBlocksSelected, blocks, onChangeBlocks, onFocusBlock]);

  useEffect(() => {
    if (!slashBlockId) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest('[data-testid="ws-slash-menu"]') ||
        target.closest('[data-testid="ws-block-insert-btn"]')
      ) {
        return;
      }
      setSlashBlockId(null);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSlashBlockId(null);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [slashBlockId]);

  useEffect(() => {
    if (!focusRequestBlockId) return;
    const el = inputRefs.current[focusRequestBlockId];
    if (el) {
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }
    onClearFocusRequest?.();
  }, [focusRequestBlockId, blocks, onClearFocusRequest]);

  const updateBlock = (id: string, patch: Partial<WorkspaceBlock>) => {
    onChangeBlocks(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const handleTextChange = (block: WorkspaceBlock, nextText: string) => {
    // Notion-style live markdown shortcuts on paragraph
    if (block.type === "paragraph") {
      if (nextText.startsWith("### ")) {
        updateBlock(block.id, { type: "h3", text: nextText.slice(4) });
        return;
      }
      if (nextText.startsWith("## ")) {
        updateBlock(block.id, { type: "h2", text: nextText.slice(3) });
        return;
      }
      if (nextText.startsWith("# ")) {
        updateBlock(block.id, { type: "h1", text: nextText.slice(2) });
        return;
      }
      if (nextText.startsWith("[] ") || nextText.startsWith("- [ ] ")) {
        const clean = nextText.startsWith("[] ") ? nextText.slice(3) : nextText.slice(6);
        updateBlock(block.id, { type: "todo", checked: false, text: clean });
        return;
      }
      if (nextText.startsWith("- ") || nextText.startsWith("* ")) {
        updateBlock(block.id, { type: "bullet", text: nextText.slice(2) });
        return;
      }
      if (nextText.startsWith("> ")) {
        updateBlock(block.id, { type: "callout", text: nextText.slice(2) });
        return;
      }
    }
    updateBlock(block.id, { text: nextText });
    if (block.type === "paragraph" && nextText.startsWith("/") && !nextText.includes(" ") && nextText.length <= 14) {
      setSlashBlockId(block.id);
    } else if (slashBlockId === block.id) {
      setSlashBlockId(null);
    }
  };

  const applySlashCommand = (blockId: string, nextType: WorkspaceBlockType) => {
    setSlashBlockId(null);
    const idx = blocks.findIndex((b) => b.id === blockId);
    const target = idx >= 0 ? blocks[idx] : null;
    const canReplaceInPlace =
      target !== null &&
      target.type === "paragraph" &&
      (!target.text.trim() || target.text.trim().startsWith("/"));

    if (canReplaceInPlace) {
      if (nextType === "table") {
        updateBlock(blockId, {
          type: "table",
          text: "",
          headers: ["Hạng mục", "Trạng thái", "Ghi chú"],
          rows: [
            ["", "Đang làm", ""],
            ["", "", ""],
          ],
        });
        return;
      }
      updateBlock(blockId, {
        type: nextType,
        text: "",
        checked: nextType === "todo" ? false : undefined,
      });
      window.setTimeout(() => inputRefs.current[blockId]?.focus(), 20);
      return;
    }

    const created = createEmptyBlock(nextType);
    const nextList = [...blocks];
    const insertAt = idx >= 0 ? idx + 1 : nextList.length;
    nextList.splice(insertAt, 0, created);
    onChangeBlocks(nextList);
    onFocusBlock(created.id);
    if (nextType !== "table") {
      window.setTimeout(() => inputRefs.current[created.id]?.focus(), 20);
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    block: WorkspaceBlock,
    index: number
  ) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
      const ta = e.currentTarget;
      const whole = ta.value.length === 0 || (ta.selectionStart === 0 && ta.selectionEnd === ta.value.length);
      if (whole && blocks.length > 0) {
        e.preventDefault();
        setAllBlocksSelected(true);
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey && block.type === "paragraph" && !block.text && undoStackRef.current.length > 0) {
      const prevSnap = undoStackRef.current.pop();
      if (prevSnap) {
        e.preventDefault();
        onChangeBlocks(prevSnap);
      }
      return;
    }
    if (e.key === "ArrowUp" && index > 0 && e.currentTarget.selectionStart === 0 && e.currentTarget.selectionEnd === 0) {
      e.preventDefault();
      const prevBlock = blocks[index - 1];
      onFocusBlock(prevBlock.id);
      window.setTimeout(() => inputRefs.current[prevBlock.id]?.focus(), 10);
      return;
    }
    if (e.key === "ArrowDown" && index < blocks.length - 1 && e.currentTarget.selectionStart === e.currentTarget.value.length && e.currentTarget.selectionEnd === e.currentTarget.value.length) {
      e.preventDefault();
      const nextBlock = blocks[index + 1];
      onFocusBlock(nextBlock.id);
      window.setTimeout(() => {
        const el = inputRefs.current[nextBlock.id];
        if (el) { el.focus(); el.setSelectionRange(0, 0); }
      }, 10);
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      // Allow newline inside callout with Shift+Enter; normal Enter creates next block
      e.preventDefault();
      if ((block.type === "todo" || block.type === "bullet") && !block.text.trim()) {
        updateBlock(block.id, { type: "paragraph", checked: undefined });
        return;
      }
      const nextType: WorkspaceBlockType =
        block.type === "todo"
          ? "todo"
          : block.type === "bullet"
          ? "bullet"
          : "paragraph";
      const created = createEmptyBlock(nextType);
      const nextList = [...blocks];
      nextList.splice(index + 1, 0, created);
      onChangeBlocks(nextList);
      onFocusBlock(created.id);
      window.setTimeout(() => {
        inputRefs.current[created.id]?.focus();
      }, 20);
      return;
    }

    if (e.key === "Backspace" && !block.text) {
      if (block.type !== "paragraph") {
        e.preventDefault();
        updateBlock(block.id, { type: "paragraph", checked: undefined });
        return;
      }
      if (blocks.length > 1) {
        e.preventDefault();
        const prevBlock = blocks[Math.max(0, index - 1)];
        const nextList = blocks.filter((b) => b.id !== block.id);
        onChangeBlocks(nextList);
        if (prevBlock) {
          onFocusBlock(prevBlock.id);
          window.setTimeout(() => {
            const el = inputRefs.current[prevBlock.id];
            if (el) {
              el.focus();
              const len = el.value.length;
              el.setSelectionRange(len, len);
            }
          }, 20);
        }
      }
    }
  };

  // Multi-line paste: split pasted lines into blocks (first line merges into
  // the current block at the cursor, following lines become paragraphs).
  // Previously only paragraph blocks handled this; pasting multi-line text
  // into a heading/todo/bullet/callout inserted raw "\n" into that block,
  // which corrupts its single-line Markdown form on save.
  const handleBlockPaste = (
    e: React.ClipboardEvent<HTMLTextAreaElement>,
    block: WorkspaceBlock,
    index: number
  ) => {
    const raw = e.clipboardData?.getData("text/plain") ?? "";
    if (!raw.includes("\n")) return;
    e.preventDefault();
    const el = e.currentTarget;
    const selStart = el.selectionStart ?? block.text.length;
    const selEnd = el.selectionEnd ?? selStart;
    const before = block.text.slice(0, selStart);
    const after = block.text.slice(selEnd);
    const lines = raw.replace(/\r\n/g, "\n").split("\n");
    pushUndo(blocks);
    const inserted: WorkspaceBlock[] = lines.map((line, i) => {
      const text =
        i === 0
          ? before + line
          : i === lines.length - 1
            ? line + after
            : line;
      return i === 0
        ? { ...block, text }
        : { ...createEmptyBlock("paragraph"), text };
    });
    const nextBlocks = [
      ...blocks.slice(0, index),
      ...inserted,
      ...blocks.slice(index + 1),
    ];
    const lastInserted = inserted[inserted.length - 1];
    const cursorPos = lastInserted.text.length - after.length;
    onChangeBlocks(nextBlocks);
    onFocusBlock(lastInserted.id);
    window.setTimeout(() => {
      const targetEl = inputRefs.current[lastInserted.id];
      if (targetEl) {
        targetEl.focus();
        targetEl.setSelectionRange(cursorPos, cursorPos);
      }
    }, 20);
  };

  const removeBlock = (id: string) => {
    if (blocks.length <= 1) {
      onChangeBlocks([createEmptyBlock("paragraph")]);
      return;
    }
    onChangeBlocks(blocks.filter((b) => b.id !== id));
  };

  const updateTableHeader = (block: WorkspaceBlock, colIdx: number, val: string) => {
    const nextHeaders = [...(block.headers || [])];
    nextHeaders[colIdx] = val;
    updateBlock(block.id, { headers: nextHeaders });
  };

  const updateTableCell = (
    block: WorkspaceBlock,
    rowIdx: number,
    colIdx: number,
    val: string
  ) => {
    const nextRows = (block.rows || []).map((r, rI) =>
      rI === rowIdx ? r.map((c, cI) => (cI === colIdx ? val : c)) : r
    );
    updateBlock(block.id, { rows: nextRows });
  };

  const addTableRow = (block: WorkspaceBlock) => {
    const cols = (block.headers || []).length || 3;
    const nextRows = [...(block.rows || []), Array.from({ length: cols }, () => "")];
    updateBlock(block.id, { rows: nextRows });
  };

  const addTableColumn = (block: WorkspaceBlock) => {
    const nextHeaders = [...(block.headers || []), `Cột ${(block.headers || []).length + 1}`];
    const nextRows = (block.rows || []).map((r) => [...r, ""]);
    updateBlock(block.id, { headers: nextHeaders, rows: nextRows });
  };

  const removeTableRow = (block: WorkspaceBlock, rowIdx: number) => {
    const rows = block.rows || [];
    if (rows.length <= 1) return;
    updateBlock(block.id, { rows: rows.filter((_, i) => i !== rowIdx) });
  };

  return (
    <div
      data-testid="ws-block-editor"
      data-all-selected={allBlocksSelected ? "true" : "false"}
      className="flex flex-col gap-2 min-h-[48vh]"
    >
      {blocks.map((block, index) => {
        const isFocused = block.id === focusedBlockId;

        return (
          <div
            key={block.id}
            data-block-id={block.id}
            className={`group relative flex items-start gap-1.5 rounded-lg transition-colors ${
              allBlocksSelected ? "bg-[#FF790F]/15 ring-1 ring-[#FF790F]/35" : ""
            }`}
          >
            {/* Left-margin + Insert Block Trigger */}
            <button
              type="button"
              data-testid="ws-block-insert-btn"
              title="Chèn khối (hoặc gõ /)"
              onMouseDown={(e) => {
                e.preventDefault();
                onFocusBlock(block.id);
                setSlashBlockId((prev) => (prev === block.id ? null : block.id));
              }}
              className={`mt-1 p-1 rounded-md text-[#7B8177] dark:text-[#5D635A] hover:text-[#D96200] dark:hover:text-[#FF790F] hover:bg-[#ECE9DF] dark:hover:bg-[#1B1F1C] shrink-0 transition-opacity ${
                isFocused || slashBlockId === block.id
                  ? "opacity-75 hover:opacity-100"
                  : "opacity-0 group-hover:opacity-80"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>

            {slashBlockId === block.id && (
              <div
                data-testid="ws-slash-menu"
                className="absolute left-7 top-full mt-1 z-40 w-60 rounded-xl border border-[#D5D1C7] dark:border-[#2B302B] bg-white dark:bg-[#101311] shadow-2xl p-1.5 space-y-0.5"
              >
                <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[#6E746B]">
                  Chèn khối (+ / Slash)
                </div>
                {SLASH_OPTIONS.map((opt) => {
                  const OptIcon = opt.icon;
                  return (
                    <button
                      key={opt.type}
                      type="button"
                      data-testid={`ws-slash-opt-${opt.type}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        applySlashCommand(block.id, opt.type);
                      }}
                      className="w-full px-2 py-1.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 text-[#141715] dark:text-[#F3EEDF] hover:bg-[#EFECE3] dark:hover:bg-[#1A1E1B] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <OptIcon className="w-3.5 h-3.5 text-[#FF790F]" />
                        <span>{opt.label}</span>
                      </span>
                      <span className="text-[10px] text-[#787E74]">{opt.hint}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Main Block Content */}
            <div className="flex-1 min-w-0">
              {block.type === "h1" && (
                <AutoGrowTextarea
                  value={block.text}
                  placeholder="Tiêu đề mục lớn..."
                  className="text-xl sm:text-2xl font-bold tracking-tight text-[#141715] dark:text-[#F6F2E4] placeholder:text-[#8E938A] dark:placeholder:text-[#4E544B] pt-2 pb-0.5"
                  onChange={(v) => handleTextChange(block, v)}
                  onPaste={(e) => handleBlockPaste(e, block, index)}
                  onKeyDown={(e) => handleKeyDown(e, block, index)}
                  onFocus={() => onFocusBlock(block.id)}
                  inputRef={(el) => {
                    inputRefs.current[block.id] = el;
                  }}
                />
              )}

              {block.type === "h2" && (
                <AutoGrowTextarea
                  value={block.text}
                  placeholder="Tiêu đề mục nhỏ..."
                  className="text-lg sm:text-xl font-semibold tracking-tight text-[#1C201D] dark:text-[#EFEAD8] placeholder:text-[#8E938A] dark:placeholder:text-[#4E544B] pt-1.5 pb-0.5"
                  onChange={(v) => handleTextChange(block, v)}
                  onPaste={(e) => handleBlockPaste(e, block, index)}
                  onKeyDown={(e) => handleKeyDown(e, block, index)}
                  onFocus={() => onFocusBlock(block.id)}
                  inputRef={(el) => {
                    inputRefs.current[block.id] = el;
                  }}
                />
              )}

              {block.type === "h3" && (
                <AutoGrowTextarea
                  value={block.text}
                  placeholder="Tiêu đề phụ..."
                  className="text-base sm:text-lg font-medium text-[#252A26] dark:text-[#E4DFCE] placeholder:text-[#8E938A] dark:placeholder:text-[#4E544B] pt-1"
                  onChange={(v) => handleTextChange(block, v)}
                  onPaste={(e) => handleBlockPaste(e, block, index)}
                  onKeyDown={(e) => handleKeyDown(e, block, index)}
                  onFocus={() => onFocusBlock(block.id)}
                  inputRef={(el) => {
                    inputRefs.current[block.id] = el;
                  }}
                />
              )}

              {block.type === "todo" && (
                <div className="flex items-start gap-2.5 py-0.5">
                  <button
                    type="button"
                    aria-label={block.checked ? "Bỏ đánh dấu hoàn thành" : "Đánh dấu hoàn thành"}
                    onClick={() => updateBlock(block.id, { checked: !block.checked })}
                    className={`mt-1 w-[18px] h-[18px] rounded-[5px] border inline-flex items-center justify-center shrink-0 transition-colors ${
                      block.checked
                        ? "border-[#FF790F] bg-[#FF790F] text-[#080A09]"
                        : "border-[#B6B2A6] dark:border-[#4A5047] bg-white dark:bg-[#111513] hover:border-[#FF790F]/70 text-transparent"
                    }`}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </button>
                  <AutoGrowTextarea
                    value={block.text}
                    placeholder="Việc cần làm..."
                    className={`text-[15px] leading-relaxed placeholder:text-[#8E938A] dark:placeholder:text-[#52584F] ${
                      block.checked
                        ? "line-through text-[#7B8177]"
                        : "text-[#141715] dark:text-[#E7E3D5]"
                    }`}
                    onChange={(v) => handleTextChange(block, v)}
                    onPaste={(e) => handleBlockPaste(e, block, index)}
                    onKeyDown={(e) => handleKeyDown(e, block, index)}
                    onFocus={() => onFocusBlock(block.id)}
                    inputRef={(el) => {
                      inputRefs.current[block.id] = el;
                    }}
                  />
                </div>
              )}

              {block.type === "bullet" && (
                <div className="flex items-start gap-2.5 py-0.5">
                  <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#FF790F] shrink-0" />
                  <AutoGrowTextarea
                    value={block.text}
                    placeholder="Ý gạch đầu dòng..."
                    className="text-[15px] leading-relaxed text-[#141715] dark:text-[#E7E3D5] placeholder:text-[#8E938A] dark:placeholder:text-[#52584F]"
                    onChange={(v) => handleTextChange(block, v)}
                    onPaste={(e) => handleBlockPaste(e, block, index)}
                    onKeyDown={(e) => handleKeyDown(e, block, index)}
                    onFocus={() => onFocusBlock(block.id)}
                    inputRef={(el) => {
                      inputRefs.current[block.id] = el;
                    }}
                  />
                </div>
              )}

              {block.type === "callout" && (
                <div className="my-1 rounded-xl border border-[#DDD8CC] dark:border-[#2C322C] border-l-[3px] border-l-[#FF790F] bg-[#F5F2EA] dark:bg-[#121614] px-3.5 py-2.5 flex items-start gap-2.5">
                  <span className="mt-0.5 w-6 h-6 rounded-lg bg-[#FF790F]/15 text-[#D96200] dark:text-[#FF790F] inline-flex items-center justify-center shrink-0">
                    <Lightbulb className="w-3.5 h-3.5" />
                  </span>
                  <AutoGrowTextarea
                    value={block.text}
                    placeholder="Ghi chú nổi bật / quyết định quan trọng..."
                    className="text-[14px] leading-relaxed text-[#141715] dark:text-[#EDE9DB] placeholder:text-[#8E938A] dark:placeholder:text-[#63695F]"
                    onChange={(v) => handleTextChange(block, v)}
                    onPaste={(e) => handleBlockPaste(e, block, index)}
                    onKeyDown={(e) => handleKeyDown(e, block, index)}
                    onFocus={() => onFocusBlock(block.id)}
                    inputRef={(el) => {
                      inputRefs.current[block.id] = el;
                    }}
                  />
                </div>
              )}

              {block.type === "table" && (
                <div className="my-2 rounded-xl border border-[#D5D1C7] dark:border-[#262B26] bg-white dark:bg-[#0E1110] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-[#EFECE3] dark:bg-[#151A17] border-b border-[#D5D1C7] dark:border-[#262B26]">
                          {(block.headers || []).map((h, colIdx) => (
                            <th
                              key={`h-${colIdx}`}
                              className="p-0 border-r last:border-r-0 border-[#DDD8CC] dark:border-[#222722]"
                            >
                              <input
                                type="text"
                                value={h}
                                onFocus={() => onFocusBlock(block.id)}
                                onChange={(e) =>
                                  updateTableHeader(block, colIdx, e.target.value)
                                }
                                placeholder={`Cột ${colIdx + 1}`}
                                className="w-full bg-transparent px-3 py-2 font-semibold text-[#141715] dark:text-[#F3EEDF] placeholder:text-[#8E938A] dark:placeholder:text-[#656B61] outline-none focus:bg-[#E7E3D7] dark:focus:bg-[#1B211D]"
                              />
                            </th>
                          ))}
                          <th className="w-8 bg-[#EFECE3] dark:bg-[#151A17]" />
                        </tr>
                      </thead>
                      <tbody>
                        {(block.rows || []).map((row, rowIdx) => (
                          <tr
                            key={`r-${rowIdx}`}
                            className="border-b last:border-b-0 border-[#E5E2D9] dark:border-[#1F241F] hover:bg-[#F7F5EE] dark:hover:bg-[#121614]"
                          >
                            {(block.headers || []).map((_, colIdx) => (
                              <td
                                key={`c-${rowIdx}-${colIdx}`}
                                className="p-0 border-r last:border-r-0 border-[#E5E2D9] dark:border-[#1F241F]"
                              >
                                <input
                                  type="text"
                                  value={row[colIdx] || ""}
                                  onFocus={() => onFocusBlock(block.id)}
                                  onChange={(e) =>
                                    updateTableCell(block, rowIdx, colIdx, e.target.value)
                                  }
                                  placeholder="..."
                                  className="w-full bg-transparent px-3 py-2 text-[#1F2420] dark:text-[#DFDCD0] placeholder:text-[#9CA297] dark:placeholder:text-[#4C5249] outline-none focus:bg-[#EFECE3] dark:focus:bg-[#181D1A]"
                                />
                              </td>
                            ))}
                            <td className="w-8 text-center">
                              {(block.rows || []).length > 1 && (
                                <button
                                  type="button"
                                  title="Xóa hàng"
                                  onClick={() => removeTableRow(block, rowIdx)}
                                  className="p-1 text-[#7B8177] dark:text-[#63695F] hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="px-2.5 py-1.5 border-t border-[#E5E2D9] dark:border-[#1F241F] bg-[#F5F2EA] dark:bg-[#101412] flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addTableRow(block)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] text-[#4A4E48] dark:text-[#9AA095] hover:text-[#141715] dark:hover:text-[#F3EEDF] hover:bg-[#E7E3D7] dark:hover:bg-[#1A1F1C] transition-colors"
                    >
                      <Rows3 className="w-3 h-3 text-[#2D7A5E] dark:text-[#87C9AB]" />
                      <span>+ Hàng</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => addTableColumn(block)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] text-[#4A4E48] dark:text-[#9AA095] hover:text-[#141715] dark:hover:text-[#F3EEDF] hover:bg-[#E7E3D7] dark:hover:bg-[#1A1F1C] transition-colors"
                    >
                      <Columns3 className="w-3 h-3 text-[#FF790F]" />
                      <span>+ Cột</span>
                    </button>
                  </div>
                </div>
              )}

              {block.type === "paragraph" && (
                <AutoGrowTextarea
                  value={block.text}
                  placeholder={
                    index === 0
                      ? "Gõ tự do như Google Docs / Notion (thử /, #, [], > đầu dòng)..."
                      : "Gõ / hoặc bấm + bên trái để chèn khối..."
                  }
                  className="text-[15px] leading-relaxed text-[#141715] dark:text-[#E7E3D5] placeholder:text-[#8E938A] dark:placeholder:text-[#555B52] py-0.5"
                  onChange={(v) => handleTextChange(block, v)}
                  onPaste={(e) => handleBlockPaste(e, block, index)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && slashBlockId === block.id) {
                      setSlashBlockId(null);
                      return;
                    }
                    handleKeyDown(e, block, index);
                  }}
                  onFocus={() => onFocusBlock(block.id)}
                  inputRef={(el) => {
                    inputRefs.current[block.id] = el;
                  }}
                />
              )}
            </div>

            {/* Subtle Delete Block Button on Hover / Focus */}
            <button
              type="button"
              title="Xóa khối này"
              onClick={() => removeBlock(block.id)}
              className={`mt-1 p-1 rounded-md text-[#7B8177] dark:text-[#5D635A] hover:text-rose-500 dark:hover:text-rose-400 hover:bg-[#ECE9DF] dark:hover:bg-[#1B1F1C] shrink-0 transition-opacity ${
                isFocused || block.type === "table" || block.type === "callout"
                  ? "opacity-70 hover:opacity-100"
                  : "opacity-0 group-hover:opacity-80"
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}

      {/* Click empty space below to add a new paragraph */}
      <button
        type="button"
        onClick={() => {
          const last = blocks[blocks.length - 1];
          if (last && last.type === "paragraph" && !last.text.trim()) {
            onFocusBlock(last.id);
            inputRefs.current[last.id]?.focus();
            return;
          }
          const created = createEmptyBlock("paragraph");
          onChangeBlocks([...blocks, created]);
          onFocusBlock(created.id);
          window.setTimeout(() => inputRefs.current[created.id]?.focus(), 20);
        }}
        className="mt-2 self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[#6B7167] hover:text-[#141715] dark:hover:text-[#C5C8BE] hover:bg-[#ECE9DF] dark:hover:bg-[#131715] transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Thêm dòng mới</span>
      </button>
    </div>
  );
};
