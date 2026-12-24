import { DEMO_SNAPSHOT } from './demoSnapshot';
import type {
  ControlCenterCounts,
  ControlCenterSnapshot,
  DataMode,
} from '../types/controlCenter';
import {
  buildReportCsvV2,
  buildReportHtmlV2,
  buildReportJsonV2,
  buildReportMarkdown,
  computeReportHealthSummary,
  computeWorkFunnel,
  sortSessionsOnlineFirst,
  type ReportAutomationSummary,
  type ReportDomainScope,
  type ReportExportOptions,
  type ReportHealthSummary,
  type ReportWorkFunnel,
} from './reportExporters';
import {
  resolveInspectorDetail,
  searchSnapshot,
  type InspectorDetailModel,
} from './adapterInspectorHelpers';

export type ReportMode =
  | 'EXECUTIVE_BRIEF'
  | 'OPERATIONAL'
  | 'ARCHITECTURE'
  | 'PERFORMANCE'
  | 'WORK_AI'
  | 'QUALITY_EVIDENCE'
  | 'EVOLUTION';

/**
 * Strictly preserves null / undefined as "UNKNOWN". Never coerces missing data into 0.
 */
export function formatNullableMetric(value: number | null | undefined, suffix = ''): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'UNKNOWN';
  }
  return `${value.toLocaleString('vi-VN')}${suffix}`;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) {
    return 'UNKNOWN';
  }
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function shortHash(hash: string | null | undefined, len = 12): string {
  if (!hash) return 'UNKNOWN';
  return hash.length > len ? `${hash.slice(0, len)}…` : hash;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Formats an ISO-8601 UTC timestamp deterministically into Vietnam time (UTC+7):
 * "DD/MM/YYYY · HH:mm (+07)"
 */
export function formatVietnamTime(raw: string | null | undefined): string {
  if (!raw || raw.trim() === '') return 'UNKNOWN';
  const trimmed = raw.trim();
  if (trimmed.includes('(+07)')) return trimmed;

  const isoMatch = trimmed.match(/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2}))/);
  if (!isoMatch) return trimmed;

  const parsed = new Date(isoMatch[1]);
  if (Number.isNaN(parsed.getTime())) return trimmed;

  const vn = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
  const dd = pad2(vn.getUTCDate());
  const mm = pad2(vn.getUTCMonth() + 1);
  const yyyy = vn.getUTCFullYear();
  const hh = pad2(vn.getUTCHours());
  const min = pad2(vn.getUTCMinutes());
  return `${dd}/${mm}/${yyyy} · ${hh}:${min} (+07)`;
}

/**
 * Formats a UTC audit window such as "2026-11-28T12:31Z–12:34Z" into:
 * "28/11/2026 · 19:31–19:34 (+07)"
 */
export function formatAuditWindowVN(raw: string | null | undefined): string {
  if (!raw || raw.trim() === '') return 'UNKNOWN';
  const trimmed = raw.trim();
  if (trimmed.includes('(+07)')) return trimmed;

  const winMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})Z\s*[–-]\s*(\d{2}):(\d{2})Z$/);
  if (winMatch) {
    const [, datePart, sh, sm, eh, em] = winMatch;
    const startUtc = new Date(`${datePart}T${sh}:${sm}:00Z`);
    const endUtc = new Date(`${datePart}T${eh}:${em}:00Z`);
    if (!Number.isNaN(startUtc.getTime()) && !Number.isNaN(endUtc.getTime())) {
      const sVn = new Date(startUtc.getTime() + 7 * 60 * 60 * 1000);
      const eVn = new Date(endUtc.getTime() + 7 * 60 * 60 * 1000);
      const dd = pad2(sVn.getUTCDate());
      const mm = pad2(sVn.getUTCMonth() + 1);
      const yyyy = sVn.getUTCFullYear();
      return `${dd}/${mm}/${yyyy} · ${pad2(sVn.getUTCHours())}:${pad2(sVn.getUTCMinutes())}–${pad2(eVn.getUTCHours())}:${pad2(eVn.getUTCMinutes())} (+07)`;
    }
  }
  return formatVietnamTime(trimmed);
}

/**
 * Validates that canonical work states sum properly and are NEVER inflated by verifier queue items.
 */
export function computeWorkStateMatrix(counts: ControlCenterCounts) {
  const accounted = counts.done + counts.verified + counts.accepted + counts.holdPending;
  return {
    totalWorks: counts.totalWorks,
    accountedSum: accounted,
    reconciled: accounted === counts.totalWorks,
    verifierQueueSeparate: counts.openVerifierQueue,
    rows: [
      { key: 'ACCEPTED' as const, label: 'ACCEPTED (Sovereign Sign-off)', count: counts.accepted, note: 'Historical sovereign sign-off record' },
      { key: 'DONE' as const, label: 'DONE (Pending QA)', count: counts.done, note: 'Execution completed, awaiting independent QA verification' },
      { key: 'HOLD_PENDING' as const, label: 'HOLD / PENDING', count: counts.holdPending, note: 'Paused awaiting review or blocker clearance' },
      { key: 'VERIFIED' as const, label: 'VERIFIED (QA Passed)', count: counts.verified, note: 'Independently verified and awaiting sovereign sign-off' },
    ],
  };
}

/**
 * Normalizes an imported JSON snapshot (either sandbox 8814 `/report.json` or `PHYSICAL_AUDIT.json`)
 * into a unified ControlCenterSnapshot without overwriting missing fields with fabricated zeros.
 */
export function normalizeExternalSnapshot(
  raw: unknown,
  sourceLabel: string,
  mode: DataMode,
  baseSnapshot: ControlCenterSnapshot = DEMO_SNAPSHOT
): { ok: true; snapshot: ControlCenterSnapshot } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Dữ liệu JSON không hợp lệ: gốc tài liệu phải là một đối tượng (JSON object).' };
  }

  const obj = raw as Record<string, unknown>;
  const hasKnownShape =
    'blocks' in obj ||
    'runtime' in obj ||
    'counts' in obj ||
    'works' in obj ||
    'sessions' in obj ||
    'capture_at' in obj ||
    'meta' in obj;

  if (!hasKnownShape) {
    return {
      ok: false,
      error:
        'Không nhận diện được cấu trúc snapshot (thiếu các khóa chuẩn như counts, works, sessions, runtime hoặc blocks).',
    };
  }

  const clone: ControlCenterSnapshot = structuredClone(baseSnapshot);
  const nowIso = new Date().toISOString();

  if (obj.meta && typeof obj.meta === 'object' && obj.counts && typeof obj.counts === 'object') {
    const incomingMeta = obj.meta as Partial<ControlCenterSnapshot['meta']>;
    const incomingCounts = obj.counts as Partial<ControlCenterCounts>;
    clone.meta = {
      ...clone.meta,
      ...incomingMeta,
      dataMode: mode,
      freshness: mode === 'CONNECTED' ? 'FRESH' : 'DEMO_SNAPSHOT',
      captureAt: incomingMeta.captureAt || nowIso,
      lastError: null,
      scopeNote: `Imported snapshot from ${sourceLabel} (${mode}).`,
    };
    clone.counts = { ...clone.counts, ...incomingCounts };
    return { ok: true, snapshot: clone };
  }

  if (Array.isArray(obj.blocks) || (obj.runtime && typeof obj.runtime === 'object')) {
    const rt = (obj.runtime || {}) as Record<string, unknown>;
    const shift = (rt.shift || {}) as Record<string, unknown>;
    const shiftCounts = (shift.counts || {}) as Record<string, unknown>;
    const pulse = (rt.pulse || {}) as Record<string, unknown>;
    const dashboard = (rt.dashboard || {}) as Record<string, unknown>;
    const bridge = (rt.bridge_health || {}) as Record<string, unknown>;
    const skills = (obj.skills || {}) as Record<string, unknown>;
    const db = (obj.db || {}) as Record<string, unknown>;

    clone.meta = {
      ...clone.meta,
      version: typeof obj.version === 'string' ? obj.version : clone.meta.version,
      host: typeof obj.host === 'string' ? obj.host : clone.meta.host,
      gitHead: typeof obj.git_head === 'string' ? obj.git_head : clone.meta.gitHead,
      auditWindowUtc: typeof obj.audit_utc_window === 'string' ? obj.audit_utc_window : clone.meta.auditWindowUtc,
      captureAt: typeof obj.audit_utc_window === 'string' ? obj.audit_utc_window : nowIso,
      workId: typeof obj.work_id === 'string' ? obj.work_id : 'UNKNOWN',
      actorReceipt: typeof obj.actor_receipt === 'string' ? obj.actor_receipt : 'UNKNOWN',
      dataMode: mode,
      freshness: mode === 'CONNECTED' ? 'FRESH' : 'DEMO_SNAPSHOT',
      lastError: null,
      scopeNote: `Imported PHYSICAL_AUDIT from ${sourceLabel} at ${nowIso}.`,
    };

    if (typeof shift.works === 'number') clone.counts.totalWorks = shift.works;
    if (typeof shiftCounts.done === 'number') clone.counts.done = shiftCounts.done;
    if (typeof shiftCounts.verified === 'number') clone.counts.verified = shiftCounts.verified;
    if (typeof shiftCounts.accepted === 'number') clone.counts.accepted = shiftCounts.accepted;
    if (typeof shiftCounts.hold_pending === 'number') clone.counts.holdPending = shiftCounts.hold_pending;
    if (typeof shiftCounts.open_verifier_queue === 'number') clone.counts.openVerifierQueue = shiftCounts.open_verifier_queue;
    if (typeof shift.active_locks === 'number') clone.counts.activeLocks = shift.active_locks;
    if (typeof dashboard.sessions === 'number') clone.counts.sessions = dashboard.sessions;
    if (typeof dashboard.needs_ron === 'number') clone.counts.needsRon = dashboard.needs_ron;
    if (typeof pulse.in_flight === 'number') clone.counts.inFlight = pulse.in_flight;
    if (typeof pulse.stuck === 'number') clone.counts.stuck = pulse.stuck;
    if (typeof pulse.kill_switch_enabled === 'boolean') clone.counts.killSwitchEnabled = pulse.kill_switch_enabled;
    if (typeof bridge.total_canonical_tools === 'number') clone.counts.canonicalTools = bridge.total_canonical_tools;
    if (typeof bridge.actual_mcp_tool_count === 'number') clone.counts.actualMcpTools = bridge.actual_mcp_tool_count;
    if (typeof skills.cards === 'number') clone.counts.skillCardsPhysical = skills.cards;
    if (typeof skills.master_reported === 'number') clone.counts.skillCardsMasterReported = skills.master_reported;
    if (typeof db.bytes === 'number') clone.counts.dbBytes = db.bytes;

    return { ok: true, snapshot: clone };
  }

  const rawCounts = (obj.counts || {}) as Record<string, unknown>;
  const captureAt = typeof obj.capture_at === 'string' ? obj.capture_at : nowIso;
  const baseline = typeof obj.baseline === 'string' ? obj.baseline : clone.meta.baseline;

  clone.meta = {
    ...clone.meta,
    baseline,
    captureAt,
    dataMode: mode,
    freshness: mode === 'CONNECTED' ? 'FRESH' : 'DEMO_SNAPSHOT',
    lastError: null,
    scopeNote: `Imported /report.json snapshot from ${sourceLabel} (capture_at: ${captureAt}).`,
  };

  if (typeof rawCounts.works === 'number') clone.counts.totalWorks = rawCounts.works;
  if (typeof rawCounts.done === 'number') clone.counts.done = rawCounts.done;
  if (typeof rawCounts.verified === 'number') clone.counts.verified = rawCounts.verified;
  if (typeof rawCounts.accepted === 'number') clone.counts.accepted = rawCounts.accepted;
  if (typeof rawCounts.hold_pending === 'number') clone.counts.holdPending = rawCounts.hold_pending;
  if (typeof rawCounts.needs_ron === 'number') clone.counts.needsRon = rawCounts.needs_ron;
  if (typeof rawCounts.open_verifier_queue === 'number') clone.counts.openVerifierQueue = rawCounts.open_verifier_queue;
  if (typeof rawCounts.sessions === 'number') clone.counts.sessions = rawCounts.sessions;
  if (typeof rawCounts.active_locks === 'number') clone.counts.activeLocks = rawCounts.active_locks;

  return { ok: true, snapshot: clone };
}

export {
  buildReportMarkdown,
  computeReportHealthSummary,
  computeWorkFunnel,
  resolveInspectorDetail,
  searchSnapshot,
  sortSessionsOnlineFirst,
  type InspectorDetailModel,
  type ReportAutomationSummary,
  type ReportDomainScope,
  type ReportExportOptions,
  type ReportHealthSummary,
  type ReportWorkFunnel,
};

export function buildReportCsv(
  snapshot: ControlCenterSnapshot,
  mode: ReportMode,
  options?: ReportExportOptions
): string {
  return buildReportCsvV2(snapshot, mode, options);
}

export function buildReportJson(
  snapshot: ControlCenterSnapshot,
  mode: ReportMode,
  options?: ReportExportOptions
): string {
  return buildReportJsonV2(snapshot, mode, options);
}

export function buildReportHtml(
  snapshot: ControlCenterSnapshot,
  mode: ReportMode,
  options?: ReportExportOptions
): string {
  return buildReportHtmlV2(snapshot, mode, options);
}
