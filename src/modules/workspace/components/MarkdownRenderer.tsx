import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

interface MarkdownRendererProps {
  content: string;
}

type BlockNode =
  | { type: "code"; lang: string; code: string }
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "blockquote"; text: string }
  | { type: "paragraph"; text: string };

function isSafeHref(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("/api/v1/workspace/")
  );
}

function isSafeImageSrc(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.startsWith("/api/v1/workspace/browser/screenshots/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("data:image/png;base64,") ||
    trimmed.startsWith("data:image/jpeg;base64,") ||
    trimmed.startsWith("data:image/webp;base64,")
  );
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(line);
}

function parseBlocks(markdown: string): BlockNode[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```([\w-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "text";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].startsWith("```")) {
        i += 1;
      }
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length as 1 | 2 | 3,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // Markdown table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "blockquote", text: quoteLines.join(" ") });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^```/.test(lines[i]) &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: "paragraph", text: paraLines.join(" ") });
  }

  return blocks;
}

function renderInline(text: string): React.ReactNode[] {
  const tokenRegex =
    /(!\[[^\]]*\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\)|\[\d+\])/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    const imgMatch = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const [, alt, rawSrc] = imgMatch;
      const src = rawSrc.trim();
      if (isSafeImageSrc(src)) {
        return (
          <a
            key={idx}
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="my-2.5 block w-fit max-w-full overflow-hidden rounded-xl border border-[#30332E] bg-[#080A09] shadow-sm hover:border-[#FF790F]/70 transition-colors"
            title={alt || "Mở ảnh kích thước đầy đủ"}
          >
            <img
              src={src}
              alt={alt || "Screenshot"}
              loading="lazy"
              className="block max-h-[460px] w-auto max-w-full object-contain"
            />
          </a>
        );
      }
      return <span key={idx}>{alt || "Image"}</span>;
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md bg-[#ECE9E0] dark:bg-[#1E211E] text-[0.86em] font-mono text-[#1F2320] dark:text-[#E8E8E8] [overflow-wrap:anywhere] break-words"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-[#111312] dark:text-[#F3EEDF]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={idx} className="italic text-[#3A3E38] dark:text-[#D4D1C5]">
          {part.slice(1, -1)}
        </em>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (href.trim().startsWith("/api/v1/workspace/exports/")) {
        const cleanHref = href.trim();
        const extMatch = cleanHref.match(/\.([a-z0-9]+)(?:\?.*)?$/i);
        const extBadge = (extMatch ? extMatch[1] : "FILE").toUpperCase();
        return (
          <a
            key={idx}
            href={cleanHref}
            target="_blank"
            rel="noopener noreferrer"
            className="my-1.5 mr-2 inline-flex items-center gap-2 rounded-lg border border-[#FF790F]/50 bg-[#1A1612] px-3 py-1.5 text-xs font-medium text-[#F3EEDF] hover:bg-[#261E16] hover:border-[#FF790F] transition-colors"
          >
            <span className="rounded bg-[#FF790F] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#080A09]">
              {extBadge}
            </span>
            <span className="truncate max-w-[260px]">{label}</span>
            <span className="text-[11px] text-[#87C9AB]">↗</span>
          </a>
        );
      }
      if (isSafeHref(href)) {
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#164E3F] dark:text-[#87C9AB] underline decoration-[#164E3F]/40 dark:decoration-[#87C9AB]/40 hover:decoration-[#164E3F] dark:hover:decoration-[#87C9AB] transition-colors [overflow-wrap:anywhere]"
          >
            {label}
          </a>
        );
      }
      return <span key={idx}>{label}</span>;
    }

    const citeMatch = part.match(/^\[(\d+)\]$/);
    if (citeMatch) {
      return (
        <sup
          key={idx}
          title={`Nguồn [${citeMatch[1]}]`}
          className="ml-0.5 inline-flex items-center justify-center rounded border border-[#87C9AB]/40 bg-[#164E3F]/35 px-1 py-0 font-mono text-[10px] font-semibold text-[#87C9AB]"
        >
          {citeMatch[1]}
        </sup>
      );
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const CodeBlock: React.FC<{ lang: string; code: string }> = ({ lang, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div className="my-3 rounded-lg border border-[#30332E] bg-[#080A09] overflow-hidden max-w-full">
      <div className="px-3 py-1.5 bg-[#ECEAE2] dark:bg-[#101211] border-b border-[#D4D1C7] dark:border-[#30332E] flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono text-[#82877D]">{lang}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copy code block"
          className="text-[11px] font-mono text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1 transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[#87C9AB]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-[12px] sm:text-[12.5px] leading-relaxed font-mono text-[#E5E1D4]">
        <code>{code}</code>
      </pre>
    </div>
  );
};

const KpiStripBlock: React.FC<{ code: string }> = ({ code }) => {
  try {
    const items = JSON.parse(code);
    if (!Array.isArray(items) || items.length === 0) return <CodeBlock lang="kpi" code={code} />;
    return (
      <div className="my-3 grid grid-cols-2 gap-2.5 rounded-xl border border-[#30332E] bg-[#101211] p-3.5 sm:grid-cols-4">
        {items.slice(0, 8).map((it: { label?: string; value?: string; delta?: string; tone?: string }, i: number) => (
          <div key={i} className="min-w-0 rounded-lg border border-[#232622] bg-[#080A09] px-3 py-2.5">
            <div className="truncate text-[11px] text-[#9EA49B]">{String(it.label || "")}</div>
            <div className="mt-1 truncate text-lg font-bold tracking-tight text-[#F3EEDF]">
              {String(it.value || "")}
            </div>
            {it.delta && (
              <div
                className={`mt-0.5 truncate text-[11px] font-medium ${
                  it.tone === "down"
                    ? "text-[#EF4444]"
                    : it.tone === "warn"
                    ? "text-[#FF790F]"
                    : "text-[#87C9AB]"
                }`}
              >
                {String(it.delta)}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  } catch {
    return <CodeBlock lang="kpi" code={code} />;
  }
};

const CalloutBlock: React.FC<{ code: string }> = ({ code }) => {
  let title = "Lưu ý quan trọng";
  let body = code.trim();
  let tone: "warn" | "info" | "success" = "warn";
  try {
    const parsed = JSON.parse(code);
    if (parsed && typeof parsed === "object") {
      if (parsed.title) title = String(parsed.title);
      if (parsed.body) body = String(parsed.body);
      if (parsed.tone === "info" || parsed.tone === "success" || parsed.tone === "warn") tone = parsed.tone;
    }
  } catch {
    const lines = code.trim().split("\n");
    if (lines.length > 1) {
      title = lines[0];
      body = lines.slice(1).join(" ");
    }
  }
  const palette =
    tone === "success"
      ? "border-[#87C9AB]/40 bg-[#164E3F]/20 text-[#87C9AB]"
      : tone === "info"
      ? "border-[#60A5FA]/40 bg-[#1E3A5F]/20 text-[#93C5FD]"
      : "border-[#FF790F]/45 bg-[#FF790F]/10 text-[#FFB36B]";
  return (
    <div className={`my-3 rounded-xl border px-4 py-3 ${palette}`}>
      <div className="text-xs font-semibold">{title}</div>
      <div className="mt-1 text-[13px] leading-relaxed text-[#1F2320] dark:text-[#E5E1D4]">{renderInline(body)}</div>
    </div>
  );
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const blocks = parseBlocks(content);

  return (
    <div className="min-w-0 max-w-full space-y-2.5 text-[14px] sm:text-[14.5px] leading-[1.65] text-[#111312] dark:text-[#DFDCD0] break-words">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "heading": {
            const sizeClass =
              block.level === 1
                ? "text-lg font-semibold text-[#111312] dark:text-[#F3EEDF] pt-1"
                : block.level === 2
                ? "text-base font-semibold text-[#111312] dark:text-[#F3EEDF] pt-1"
                : "text-[15px] font-semibold text-[#111312] dark:text-[#F3EEDF] pt-1";
            return (
              <h3 key={index} className={sizeClass}>
                {renderInline(block.text)}
              </h3>
            );
          }

          case "code": {
            const lowerLang = block.lang.toLowerCase();
            if (lowerLang === "kpi") return <KpiStripBlock key={index} code={block.code} />;
            if (lowerLang === "callout") return <CalloutBlock key={index} code={block.code} />;
            return <CodeBlock key={index} lang={block.lang} code={block.code} />;
          }

          case "table":
            return (
              <div
                key={index}
                className="my-3 overflow-x-auto rounded-lg border border-[#D4D1C7] dark:border-[#30332E]"
              >
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#ECEAE2] dark:bg-[#101211] border-b border-[#D4D1C7] dark:border-[#30332E]">
                      {block.headers.map((header, hi) => (
                        <th
                          key={hi}
                          className="px-3 py-2 font-medium text-[#3A3E38] dark:text-[#A8ACA3] whitespace-nowrap"
                        >
                          {renderInline(header)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2DFD5] dark:divide-[#30332E]/70 bg-white dark:bg-[#080A09]">
                    {block.rows.map((row, ri) => (
                      <tr key={ri} className="hover:bg-[#F4F2EC] dark:hover:bg-[#101211]/70">
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            className="px-3 py-2 text-[#111312] dark:text-[#DFDCD0] tabular-nums align-top"
                          >
                            {renderInline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case "list":
            if (block.ordered) {
              return (
                <ol
                  key={index}
                  className="list-decimal pl-5 space-y-1.5 marker:text-[#5B6059] dark:marker:text-[#82877D] marker:font-mono"
                >
                  {block.items.map((item, li) => (
                    <li key={li}>{renderInline(item)}</li>
                  ))}
                </ol>
              );
            }
            return (
              <ul
                key={index}
                className="list-disc pl-5 space-y-1.5 marker:text-[#5B6059] dark:marker:text-[#82877D]"
              >
                {block.items.map((item, li) => (
                  <li key={li}>{renderInline(item)}</li>
                ))}
              </ul>
            );

          case "blockquote":
            return (
              <blockquote
                key={index}
                className="rounded-lg border border-[#D4D1C7] dark:border-[#30332E] bg-[#F4F2EC] dark:bg-[#101211] px-3.5 py-2.5 text-sm text-[#2A2E29] dark:text-[#A8ACA3]"
              >
                {renderInline(block.text)}
              </blockquote>
            );

          case "paragraph":
          default:
            return <p key={index}>{renderInline(block.text)}</p>;
        }
      })}
    </div>
  );
};
