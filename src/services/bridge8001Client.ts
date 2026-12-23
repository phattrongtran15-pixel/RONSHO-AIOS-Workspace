/**
 * Live Bridge (:8001) & Same-Origin Proxy Client for Station 2 Gen-3 UI.
 * Tries relative URL first (:3001 liveApiProxy), then falls back to direct :8001 CORS origin.
 */

export const BRIDGE_DIRECT_ORIGIN = 'http://127.0.0.1:8001';
export const DEFAULT_STATION2_WORK_ID = 'WRK-01a2a289-9741-7962-ae76-e0bcea215ee3';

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

  const attempt = async (url: string): Promise<{ res: Response | null; err: string | null }> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const headers = new Headers(init?.headers || {});
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const method = (init?.method || 'GET').toUpperCase();
      if (method !== 'GET' && !headers.has('X-RON-Work-Id')) {
        headers.set('X-RON-Work-Id', DEFAULT_STATION2_WORK_ID);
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

  const first = await attempt(normalized);
  if (first.res) {
    const { parsed, rawText } = await readResponseSafe<T>(first.res);
    if (!shouldFallbackToDirect(first.res.status, rawText)) {
      return {
        ok: first.res.ok,
        status: first.res.status,
        data: parsed,
        latencyMs: Math.round(performance.now() - t0),
        via: 'PROXY',
        error: first.res.ok ? null : rawText.slice(0, 200) || `HTTP ${first.res.status}`,
      };
    }
  }

  const second = await attempt(`${BRIDGE_DIRECT_ORIGIN}${normalized}`);
  const latencyMs = Math.round(performance.now() - t0);
  if (second.res) {
    const { parsed, rawText } = await readResponseSafe<T>(second.res);
    return {
      ok: second.res.ok,
      status: second.res.status,
      data: parsed,
      latencyMs,
      via: 'DIRECT_8001',
      error: second.res.ok ? null : rawText.slice(0, 200) || `HTTP ${second.res.status}`,
    };
  }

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
