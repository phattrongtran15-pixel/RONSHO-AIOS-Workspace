/**
 * Live Bridge (:8001) & Same-Origin Proxy Client for Station 2 Gen-3 UI.
 * Tries relative URL first (:3001 liveApiProxy), then falls back to direct :8001 CORS origin.
 */

export const BRIDGE_DIRECT_ORIGIN = 'http://127.0.0.1:8001';
export const DEFAULT_STATION2_WORK_ID = 'WRK-01a2a3d9-e7ec-7616-bc60-6034a43fb4f6';

let cachedActiveWorkId: string | null = null;
let inFlightWorkIdResolve: Promise<string> | null = null;

export async function resolveActiveBridgeWorkId(forceRefresh = false): Promise<string> {
  if (cachedActiveWorkId && !forceRefresh) return cachedActiveWorkId;
  if (inFlightWorkIdResolve && !forceRefresh) return inFlightWorkIdResolve;

  inFlightWorkIdResolve = (async () => {
    const allowedStates = new Set(['PENDING', 'IN_PROCESS', 'ACCEPTED', 'VERIFIED', 'DONE']);
    for (const url of ['/api/v2/aios-adapter/works?limit=8', `${BRIDGE_DIRECT_ORIGIN}/api/v2/aios-adapter/works?limit=8`]) {
      try {
        const res = await fetch(url, { method: 'GET', cache: 'no-store' });
        if (!res.ok) continue;
        const json = (await res.json()) as { data?: Array<{ id?: string; state?: string; status?: string }> };
        const items = json?.data || [];
        const active = items.find((w) => {
          const st = String(w.state || w.status || '').toUpperCase();
          return Boolean(w.id) && allowedStates.has(st);
        });
        if (active?.id) {
          cachedActiveWorkId = active.id;
          return cachedActiveWorkId;
        }
      } catch {
        // try next origin
      }
    }
    return cachedActiveWorkId || DEFAULT_STATION2_WORK_ID;
  })().finally(() => {
    inFlightWorkIdResolve = null;
  });

  return inFlightWorkIdResolve;
}

export interface BridgeFetchResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  latencyMs: number;
  via: 'PROXY' | 'DIRECT_8001' | 'ERROR';
  error: string | null;
}

function shouldFallbackToDirect(status: number, text: string): boolean {
  if (status === 404 || status === 502 || status === 503 || status === 0) return true;
  if (text.includes('CONTROL_CENTER_UNREACHABLE') || text.includes('WORKSPACE_UPSTREAM_UNREACHABLE')) {
    return true;
  }
  return false;
}

async function readResponseSafe<T>(res: Response): Promise<{ parsed: T | null; rawText: string }> {
  const rawText = await res.text().catch(() => '');
  if (!rawText) return { parsed: null, rawText: '' };
  try {
    return { parsed: JSON.parse(rawText) as T, rawText };
  } catch {
    return { parsed: null, rawText };
  }
}

export async function fetchBridge8001<T = unknown>(
  path: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<BridgeFetchResult<T>> {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const t0 = performance.now();
  const timeoutMs = init?.timeoutMs ?? 8000;

  const attempt = async (url: string, overrideWorkId?: string): Promise<{ res: Response | null; err: string | null }> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const headers = new Headers(init?.headers || {});
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const method = (init?.method || 'GET').toUpperCase();
      if (overrideWorkId) {
        headers.set('X-RON-Work-Id', overrideWorkId);
      } else if (method !== 'GET' && !headers.has('X-RON-Work-Id')) {
        headers.set('X-RON-Work-Id', cachedActiveWorkId || DEFAULT_STATION2_WORK_ID);
      }
      const res = await fetch(url, {
        ...init,
        headers,
        cache: 'no-store',
        signal: init?.signal || controller.signal,
      });
      return { res, err: null };
    } catch (e) {
      return { res: null, err: e instanceof Error ? e.message : String(e) };
    } finally {
      window.clearTimeout(timer);
    }
  };

  const formatHit = (
    parsed: T | null,
    rawText: string,
    status: number,
    ok: boolean,
    via: 'PROXY' | 'DIRECT_8001'
  ): BridgeFetchResult<T> => ({
    ok,
    status,
    data: parsed,
    latencyMs: Math.round(performance.now() - t0),
    via,
    error: ok ? null : rawText.slice(0, 200) || `HTTP ${status}`,
  });

  const retryIfBanned = async (
    url: string,
    status: number,
    rawText: string,
    via: 'PROXY' | 'DIRECT_8001'
  ): Promise<BridgeFetchResult<T> | null> => {
    const explicitWorkId = new Headers(init?.headers || {}).has('X-RON-Work-Id');
    if (status === 403 && !explicitWorkId && rawText.includes('L1_WORK_STATE_BANNED')) {
      const freshId = await resolveActiveBridgeWorkId(true);
      const retried = await attempt(url, freshId);
      if (retried.res) {
        const { parsed, rawText: rText } = await readResponseSafe<T>(retried.res);
        return formatHit(parsed, rText, retried.res.status, retried.res.ok, via);
      }
    }
    return null;
  };

  const first = await attempt(normalized);
  if (first.res) {
    const { parsed, rawText } = await readResponseSafe<T>(first.res);
    if (!shouldFallbackToDirect(first.res.status, rawText)) {
      const recovered = await retryIfBanned(normalized, first.res.status, rawText, 'PROXY');
      return recovered || formatHit(parsed, rawText, first.res.status, first.res.ok, 'PROXY');
    }
  }

  const directUrl = `${BRIDGE_DIRECT_ORIGIN}${normalized}`;
  const second = await attempt(directUrl);
  if (second.res) {
    const { parsed, rawText } = await readResponseSafe<T>(second.res);
    const recovered = await retryIfBanned(directUrl, second.res.status, rawText, 'DIRECT_8001');
    return recovered || formatHit(parsed, rawText, second.res.status, second.res.ok, 'DIRECT_8001');
  }

  const latencyMs = Math.round(performance.now() - t0);
  return {
    ok: false,
    status: 0,
    data: null,
    latencyMs,
    via: 'ERROR',
    error: second.err || first.err || 'Bridge :8001 unreachable',
  };
}

export async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function maskApiKeyLast4(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '••••••••****';
  if (cleaned.length <= 4) return '••••••••****';
  return `••••••••${cleaned.slice(-4)}`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const isCsv = filename.toLowerCase().endsWith('.csv') || mimeType.includes('csv');
  const payload = isCsv && !content.startsWith('\uFEFF') ? `\uFEFF${content}` : content;
  const blob = new Blob([payload], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
