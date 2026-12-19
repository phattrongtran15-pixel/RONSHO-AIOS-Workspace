import type { ModelDescriptor, WorkspaceMessage } from "../contracts/harness";

export type DiffFileStatus = "M" | "A" | "D";

export interface ModifiedFileEntry {
  path: string;
  status: DiffFileStatus;
  additions: number;
  deletions: number;
  diffLines: string[];
}

export interface UnifiedDiffRow {
  type: "hunk" | "context" | "add" | "del";
  oldLine: number | null;
  newLine: number | null;
  prefix: string;
  content: string;
}

export interface DiffTotals {
  fileCount: number;
  additions: number;
  deletions: number;
}

export interface SessionTelemetry {
  estimatedTokens: number;
  contextLimit: number;
  contextPct: number;
  costDisplay: string;
  isFreeTier: boolean;
}

/**
 * Parses unified diff strings into numbered line-by-line rows
 * for high-contrast rendering in the Changes diff viewer.
 */
export function parseUnifiedDiff(rawLines: string[]): UnifiedDiffRow[] {
  const rows: UnifiedDiffRow[] = [];
  let oldLine = 1;
  let newLine = 1;

  for (const raw of rawLines) {
    if (raw.startsWith("@@")) {
      const match = raw.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (match) {
        oldLine = Number.parseInt(match[1], 10);
        newLine = Number.parseInt(match[2], 10);
      }
      rows.push({
        type: "hunk",
        oldLine: null,
        newLine: null,
        prefix: "@@",
        content: raw,
      });
      continue;
    }

    if (raw.startsWith("+")) {
      rows.push({
        type: "add",
        oldLine: null,
        newLine,
        prefix: "+",
        content: raw.slice(1),
      });
      newLine += 1;
      continue;
    }

    if (raw.startsWith("-")) {
      rows.push({
        type: "del",
        oldLine,
        newLine: null,
        prefix: "-",
        content: raw.slice(1),
      });
      oldLine += 1;
      continue;
    }

    rows.push({
      type: "context",
      oldLine,
      newLine,
      prefix: " ",
      content: raw.startsWith(" ") ? raw.slice(1) : raw,
    });
    oldLine += 1;
    newLine += 1;
  }

  return rows;
}

export function summarizeDiffTotals(
  files: ReadonlyArray<Pick<ModifiedFileEntry, "additions" | "deletions">>
): DiffTotals {
  let additions = 0;
  let deletions = 0;
  for (const file of files) {
    additions += file.additions;
    deletions += file.deletions;
  }
  return {
    fileCount: files.length,
    additions,
    deletions,
  };
}

export function filterChangedFiles<T extends { path: string }>(
  files: readonly T[],
  query: string
): T[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...files];
  return files.filter((file) => file.path.toLowerCase().includes(normalized));
}

export function parseContextWindowTokens(contextWindow?: string): number {
  if (!contextWindow) return 128_000;
  const match = contextWindow.trim().toUpperCase().match(/^(\d+(?:\.\d+)?)\s*([KM])?$/);
  if (!match) return 128_000;
  const value = Number.parseFloat(match[1]);
  const unit = match[2];
  if (unit === "M") return Math.round(value * 1_000_000);
  if (unit === "K") return Math.round(value * 1_000);
  return Math.round(value);
}

/**
 * Estimates live session context window usage and free-tier session cost.
 * Includes a realistic workspace system prompt & repo index baseline so
 * users can monitor context headroom before hitting auto-compaction.
 */
export function estimateSessionTelemetry(
  messages: readonly WorkspaceMessage[],
  activeModel?: ModelDescriptor
): SessionTelemetry {
  const contextLimit = parseContextWindowTokens(activeModel?.context_window);

  // Baseline system prompt + active repo index + MCP lazy descriptors
  const baselineTokens = Math.round(Math.min(contextLimit * 0.14, 18_400));

  let conversationTokens = 0;
  for (const msg of messages) {
    if (msg.tokens_out && msg.tokens_out > 0) {
      conversationTokens += msg.tokens_out;
    } else {
      conversationTokens += Math.ceil((msg.content?.length ?? 0) / 3.8);
    }
    if (msg.reasoning_trace) {
      conversationTokens += Math.ceil(msg.reasoning_trace.length / 4);
    }
    if (msg.sources && msg.sources.length > 0) {
      conversationTokens += msg.sources.length * 420;
    }
  }

  const estimatedTokens = Math.min(
    contextLimit,
    baselineTokens + conversationTokens
  );
  const contextPct = Math.min(
    100,
    Math.max(1, Math.round((estimatedTokens / contextLimit) * 100))
  );

  // Sovereign Wave 1A routes across free pools & local offline models
  const isFreeTier = true;

  return {
    estimatedTokens,
    contextLimit,
    contextPct,
    costDisplay: "$0.00",
    isFreeTier,
  };
}
