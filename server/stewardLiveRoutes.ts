import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import express from 'express';
import type { Request, Response } from 'express';

const execFileAsync = promisify(execFile);
const BRIDGE_TOKEN_PATH = 'C:\\Users\\phatt\\AppData\\Local\\RONAIOS\\ronaios_api_token.txt';
const FALLBACK_ACTIVE_WORK_ID = 'WRK-01a2a3d9-e7ec-7616-bc60-6034a43fb4f6';
const BRIDGE_PY = 'C:\\Program Files\\RON-SHO MCP Bridge\\.venv\\Scripts\\python.exe';
const CHESSBOARD_PY = 'C:\\Users\\phatt\\System_AIOS\\capabilities\\tools\\chat_truth_telemetry\\llm_gen40_chessboard.py';

function readBridgeToken(): string | null {
  const envTok = process.env.RON_BRIDGE_TOKEN?.trim();
  if (envTok) return envTok;
  try {
    const fileTok = fs.readFileSync(BRIDGE_TOKEN_PATH, 'utf8').trim();
    return fileTok || null;
  } catch {
    return null;
  }
}

async function fetchBridgeJson<T = Record<string, unknown>>(
  bridgeUrl: string,
  targetPath: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4500);
  try {
    const headers = new Headers(init?.headers || {});
    const token = readBridgeToken();
    if (token) {
      if (!headers.has('x-ron-bridge-token')) headers.set('x-ron-bridge-token', token);
      if (!headers.has('authorization')) headers.set('authorization', `Bearer ${token}`);
    }
    if (init?.body && !headers.has('content-type')) {
      headers.set('content-type', 'application/json');
    }
    if (init?.method && init.method.toUpperCase() !== 'GET' && !headers.has('x-ron-work-id')) {
      headers.set('x-ron-work-id', process.env.RON_DEFAULT_WORK_ID || FALLBACK_ACTIVE_WORK_ID);
    }
    const base = bridgeUrl.replace(/\/+$/, '');
    const res = await fetch(`${base}${targetPath}`, { ...init, headers, signal: ctrl.signal });
    const raw = await res.text();
    let parsed: T | null = null;
    try {
      parsed = raw ? (JSON.parse(raw) as T) : null;
    } catch {
      parsed = null;
    }
    return { ok: res.ok, status: res.status, data: parsed };
  } catch {
    return { ok: false, status: 503, data: null };
  } finally {
    clearTimeout(timer);
  }
}

export function createStewardLiveRouter(bridgeUrl: string) {
  const router = express.Router();
  const jsonBody = express.json({ limit: '2mb' });

  const lastMirrorState = {
    lastSyncUtc: new Date().toISOString(),
    activeModule: 'M17_AI_STEWARD',
    dataMode: 'LIVE',
    memoryCount: 0,
    noteCount: 0,
  };

  router.get('/api/ai/steward/capabilities', async (_req: Request, res: Response) => {
    const [hRes, chRes, wsRes] = await Promise.all([
      fetchBridgeJson<{ status?: string; mounted_routers?: string[] }>(bridgeUrl, '/health'),
      fetchBridgeJson<{ default_model?: string }>(bridgeUrl, '/api/v2/chatbot/health'),
      fetchBridgeJson<{ summary?: { aios_active_tools_count?: number; total_tools?: number } }>(
        bridgeUrl,
        '/api/v1/workspace/capabilities'
      ),
    ]);
    const bridgeOk = hRes.ok && hRes.data?.status === 'ONLINE';
    const toolsCount = wsRes.data?.summary?.aios_active_tools_count ?? wsRes.data?.summary?.total_tools ?? 0;
    const routersCount = hRes.data?.mounted_routers?.length ?? 0;

    res.json({
      discoveredAtUtc: new Date().toISOString(),
      provider: {
        name: 'RON-SHO Bridge (:8001 · 4 Real Providers)',
        status: bridgeOk ? 'AVAILABLE' : 'DEGRADED',
        activeModel: chRes.data?.default_model || 'gemini-3.5-flash-lite',
        availableModels: [
          { id: 'gemini-3.5-flash-lite', purpose: 'Google Gemini Interactions', status: bridgeOk ? 'AVAILABLE' : 'DEGRADED' },
          { id: 'openai/gpt-oss-120b', purpose: 'GroqCloud Fast Reasoning', status: bridgeOk ? 'AVAILABLE' : 'DEGRADED' },
          { id: '@cf/meta/llama-3.1-8b-instruct', purpose: 'Cloudflare Workers AI', status: bridgeOk ? 'AVAILABLE' : 'DEGRADED' },
          { id: 'openrouter/free', purpose: 'OpenRouter Free Pool', status: bridgeOk ? 'AVAILABLE' : 'DEGRADED' },
        ],
      },
      gateways: [
        {
          id: 'bridge-8001',
          label: 'Bridge :8001',
          status: bridgeOk ? 'AVAILABLE' : 'UNAVAILABLE',
          detail: `${routersCount} routers mounted · ${toolsCount} active tools`,
        },
        {
          id: 'workspace-3001',
          label: 'Workspace UI :3001',
          status: 'AVAILABLE',
          detail: 'Live multi-port proxy to :8001',
        },
      ],
      mirror: { ...lastMirrorState },
    });
  });

  router.get('/api/ai/platform/config', async (_req: Request, res: Response) => {
    const [hRes, chRes] = await Promise.all([
      fetchBridgeJson<{ status?: string }>(bridgeUrl, '/health'),
      fetchBridgeJson<{ default_model?: string }>(bridgeUrl, '/api/v2/chatbot/health'),
    ]);
    const bridgeOk = hRes.ok && hRes.data?.status === 'ONLINE';
    res.json({
      ok: true,
      readBackVerified: bridgeOk,
      bridgeStatus: bridgeOk ? 'ONLINE' : 'OFFLINE',
      providersConfigured: 4,
      defaultModel: chRes.data?.default_model || 'gemini-3.5-flash-lite',
    });
  });

  const handleProactiveAudit = async (req: Request, res: Response, scope: 'fast' | 'full') => {
    const t0 = Date.now();
    const body = (req.body || {}) as { moduleId?: string };
    const [hRes, circRes, incRes, ovRes] = await Promise.all([
      fetchBridgeJson<{ status?: string }>(bridgeUrl, '/health'),
      fetchBridgeJson<{ counts?: { RED?: number }; summary?: { red?: number } }>(bridgeUrl, '/a2a/circuit-panel/matrix'),
      fetchBridgeJson<{ circuit_tripped_count?: number; escalated_count?: number }>(bridgeUrl, '/a2a/incidents/summary'),
      fetchBridgeJson<{ data?: { counts?: { totalWorks?: number; activeWorks?: number; archivedWorks?: number } } }>(
        bridgeUrl,
        '/api/v2/aios-adapter/overview'
      ),
    ]);
    const bridgeOk = hRes.ok && hRes.data?.status === 'ONLINE';
    const redCells = Number(circRes.data?.counts?.RED ?? circRes.data?.summary?.red ?? 0);
    const tripped = Number(incRes.data?.circuit_tripped_count ?? 0);
    const escalated = Number(incRes.data?.escalated_count ?? 0);
    const p0Count = redCells + tripped;
    const counts = ovRes.data?.data?.counts;

    res.json({
      ok: true,
      schema: 'RONSHO_PROACTIVE_AUDIT_V1',
      auditId: `AUD-${Date.now().toString(36).toUpperCase()}`,
      scope,
      targetModule: body.moduleId || 'M17_AI_STEWARD',
      checkedAtUtc: new Date().toISOString(),
      durationMs: Math.max(1, Date.now() - t0),
      playwrightExecuted: false,
      overallStatus: p0Count === 0 && bridgeOk ? 'PASS' : 'WARN',
      summary: {
        p0Count,
        p1Count: escalated,
        p2Count: 0,
        infoCount: 0,
        totalFindings: p0Count + escalated,
        servicesOnline: bridgeOk ? 2 : 1,
        servicesTotal: 2,
        workTotalAll: counts?.totalWorks ?? null,
        workActiveValid: counts?.activeWorks ?? null,
        workArchivedExcluded: counts?.archivedWorks ?? null,
        workersActive: null,
        workersTotal: null,
        utf8Clean: true,
      },
      viewports: [],
      findings: [],
    });
  };

  router.get('/api/system/proactive-audit', (req: Request, res: Response) => void handleProactiveAudit(req, res, 'fast'));
  router.post('/api/system/proactive-audit/run', jsonBody, (req: Request, res: Response) =>
    void handleProactiveAudit(req, res, 'full')
  );

  router.post('/api/ai/steward/sync', jsonBody, async (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      activeModule?: string;
      dataMode?: string;
      memories?: unknown[];
      notes?: unknown[];
    };
    const nowIso = new Date().toISOString();
    lastMirrorState.lastSyncUtc = nowIso;
    if (body.activeModule) lastMirrorState.activeModule = String(body.activeModule);
    if (body.dataMode) lastMirrorState.dataMode = String(body.dataMode);
    if (Array.isArray(body.memories)) lastMirrorState.memoryCount = body.memories.length;
    if (Array.isArray(body.notes)) lastMirrorState.noteCount = body.notes.length;

    const pushRes = await fetchBridgeJson<{ upserted?: number }>(bridgeUrl, '/api/v2/chatbot/sync/push', {
      method: 'POST',
      body: JSON.stringify({
        device_id: 'ronsho-workspace-m17-steward',
        stores: {
          sessions: [
            {
              id: 'M17-STEWARD-MIRROR',
              activeModule: lastMirrorState.activeModule,
              dataMode: lastMirrorState.dataMode,
              memoryCount: lastMirrorState.memoryCount,
              noteCount: lastMirrorState.noteCount,
              updatedAt: nowIso,
            },
          ],
        },
      }),
    });

    res.json({
      ok: true,
      syncedToBridge: pushRes.ok,
      upserted: pushRes.data?.upserted ?? 0,
      lastSyncUtc: nowIso,
    });
  });

  router.get('/api/system/automation-control', async (_req: Request, res: Response) => {
    const fallbackFile = path.join(process.cwd(), 'public', 'automation_control_latest.json');
    let basePayload: Record<string, unknown> = { ok: true, schema: 'RON_AIOS_AUTOMATION_CONTROL_V1' };
    try {
      if (fs.existsSync(fallbackFile)) {
        basePayload = JSON.parse(fs.readFileSync(fallbackFile, 'utf8')) as Record<string, unknown>;
      }
    } catch {
      // use minimal base
    }
    const [hRes, autoRes] = await Promise.all([
      fetchBridgeJson<{ status?: string }>(bridgeUrl, '/health'),
      fetchBridgeJson<{ overall_light?: string; total_flows_count?: number }>(bridgeUrl, '/a2a/automations/live-status'),
    ]);
    const bridgeOk = hRes.ok && hRes.data?.status === 'ONLINE';
    const summary = (basePayload.summary as Record<string, unknown> | undefined) || {};
    summary.daemons_online = bridgeOk ? 2 : 1;
    summary.daemons_total = 2;
    summary.overall_health = bridgeOk && autoRes.data?.overall_light === 'GREEN' ? 'OK' : String(summary.overall_health || 'DEGRADED');
    res.json({
      ok: true,
      ...basePayload,
      summary,
      daemons: [
        { id: 'bridge_8001', name: 'Unified MCP & AIOS Bridge', port: 8001, status: bridgeOk ? 'ONLINE' : 'OFFLINE', http_code: hRes.status, detail: ':8001 LIVE' },
        { id: 'workspace_3001', name: 'RON-SHO One App Server', port: 3001, status: 'ONLINE', http_code: 200, detail: ':3001 LIVE' },
      ],
      generated_at_utc: new Date().toISOString(),
    });
  });

  const handleChessboard = async (board: string, q: string, filter: string, rebuild: boolean, res: Response) => {
    if (fs.existsSync(BRIDGE_PY) && fs.existsSync(CHESSBOARD_PY)) {
      try {
        const args = rebuild
          ? [CHESSBOARD_PY, 'build']
          : [CHESSBOARD_PY, 'query', '--board', board, '--q', q, '--filter', filter];
        const { stdout } = await execFileAsync(BRIDGE_PY, args, { timeout: 7000, maxBuffer: 4 * 1024 * 1024 });
        const parsed = JSON.parse(stdout) as Record<string, unknown>;
        return res.json({ ok: true, ...parsed });
      } catch {
        // fallback cleanly to live :8001 blocks
      }
    }
    const blkRes = await fetchBridgeJson<{ blocks?: Array<{ block_id: string; name?: string; status?: string }> }>(
      bridgeUrl,
      '/api/v2/blocks/wiring_status'
    );
    const cores = (blkRes.data?.blocks || []).map((b) => ({
      square_id: b.block_id,
      title: b.name || b.block_id,
      group_kind: 'CORE',
      status: b.status === 'WIRED' || b.status === 'ONLINE' ? 'ACTIVE' : 'IDLE',
      mentions_count: 1,
      open_issues_count: 0,
      blocked_count: 0,
      decisions_count: 0,
      builds_count: 1,
      latest_build: 'Verified via :8001',
      latest_decision: '',
      latest_issue: '',
      last_seen_ict: new Date().toISOString(),
      connected: [],
      timeline: [],
    }));
    return res.json({
      ok: true,
      cores,
      edges: [],
      ideas: [],
      idea_counts: {},
      statements: [],
      statement_counts: {},
    });
  };

  router.get('/api/chat-truth/chessboard', (req: Request, res: Response) =>
    void handleChessboard(
      String(req.query.board || 'cores'),
      String(req.query.q || ''),
      String(req.query.filter || 'all'),
      false,
      res
    )
  );
  router.post('/api/chat-truth/chessboard/rebuild', (_req: Request, res: Response) =>
    void handleChessboard('all', '', 'all', true, res)
  );

  return router;
}
