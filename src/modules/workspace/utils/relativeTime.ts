/**
 * Formats an ISO-8601 UTC timestamp into compact relative age ("now", "2m", "4h", "2d", "3w").
 */
export function formatRelativeTime(
  isoUtc: string,
  nowMs: number = Date.now()
): string {
  const parsed = Date.parse(isoUtc);
  if (Number.isNaN(parsed)) {
    return "—";
  }

  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) {
    return "now";
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin}m`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours}h`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays}d`;
  }
  const diffWeeks = Math.floor(diffDays / 7);
  return `${diffWeeks}w`;
}

/**
 * Determines whether a quick-bar query looks like a URL or host address.
 */
export function isLikelyUrl(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(trimmed)) return true;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/.*)?$/i.test(trimmed);
}

export function normalizePreviewUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(localhost|127\.0\.0\.1)/i.test(trimmed)) return `http://${trimmed}`;
  return `https://${trimmed}`;
}
