export interface ParsedSlashCommand {
  type: 'btw' | 'none';
  question: string;
}

/**
 * Parses slash commands typed in the main Pill Composer.
 * Recognizes `/btw` (open empty side chat) and `/btw <question>` (open and immediately ask).
 */
export function parseSlashCommand(rawInput: string): ParsedSlashCommand {
  const trimmed = rawInput.trim();
  if (!trimmed.startsWith('/')) {
    return { type: 'none', question: '' };
  }
  const match = trimmed.match(/^\/btw(?:\s+([\s\S]*))?$/i);
  if (!match) {
    return { type: 'none', question: '' };
  }
  return {
    type: 'btw',
    question: (match[1] ?? '').trim(),
  };
}

/**
 * Returns true while the user is typing `/btw` (or prefix `/b`, `/bt`, `/btw ...`)
 * so the composer can display a subtle, non-intrusive slash-command hint.
 */
export function isBtwCommandDraft(rawDraft: string): boolean {
  const trimmed = rawDraft.trimStart();
  if (!trimmed.startsWith('/')) return false;
  return /^\/(?:b$|bt$|btw(?:\s|$))/i.test(trimmed);
}

export interface ScrollFollowMetrics {
  scrollHeight: number;
  scrollTop: number;
  clientHeight: number;
  thresholdPx?: number;
}

/**
 * Pure helper determining whether the user is anchored near the bottom of a rolling stream.
 * If the user scrolls upward beyond `thresholdPx`, auto-roll pauses so the UI never fights manual reading.
 */
export function isNearStreamBottom({
  scrollHeight,
  scrollTop,
  clientHeight,
  thresholdPx = 96,
}: ScrollFollowMetrics): boolean {
  const distance = scrollHeight - scrollTop - clientHeight;
  return distance <= thresholdPx;
}

/**
 * Splits a raw reasoning trace into clean, airy lines for the borderless scrollable thinking stream.
 */
export function splitThinkingLines(trace: string): string[] {
  return trace
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Splits a text response into natural rolling chunks for smooth live reveal.
 */
export function splitRollingChunks(text: string, wordsPerChunk = 4): string[] {
  const tokens = text.match(/\S+\s*|\n+/g);
  if (!tokens || tokens.length === 0) return [];
  const chunks: string[] = [];
  for (let i = 0; i < tokens.length; i += wordsPerChunk) {
    chunks.push(tokens.slice(i, i + wordsPerChunk).join(''));
  }
  return chunks;
}

export interface BtwSideReply {
  thinking: string;
  answer: string;
}

/**
 * Builds a concise, context-aware offline fallback reply for the `/btw` side-question thread.
 */
export function buildBtwOfflineReply(params: {
  question: string;
  agentName: string;
  mainTopicHint?: string;
}): BtwSideReply {
  const topic = params.mainTopicHint?.trim()
    ? params.mainTopicHint.trim().slice(0, 90)
    : 'phiên làm việc hiện tại';

  const thinking = [
    `Đọc nhanh bối cảnh từ luồng chính (${params.agentName}): "${topic}".`,
    'Tách biệt ngữ cảnh hỏi nhanh /btw để không làm nhiễu lịch sử phiên chính.',
    'Tổng hợp câu trả lời ngắn gọn, đi thẳng vào trọng tâm câu hỏi bên lề.',
  ].join('\n');

  const answer = [
    `Trả lời nhanh bên lề (cùng bối cảnh **${params.agentName}**, không ghi vào luồng chính):`,
    '',
    `- **Câu hỏi:** ${params.question}`,
    `- **Gợi ý ngắn:** Có thể giữ nguyên luồng hiện tại đang xử lý "${topic}", đồng thời áp dụng kiểm tra nhanh này độc lập.`,
    '- **Thao tác tiếp:** Nhấn **Chèn vào chat chính** nếu anh muốn đưa kết luận này vào cuộc hội thoại chính.',
  ].join('\n');

  return { thinking, answer };
}
