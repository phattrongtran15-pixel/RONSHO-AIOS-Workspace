import crypto from 'node:crypto';
import fs from 'node:fs';
import { Router } from 'express';

function readToken(): string | null {
  if (process.env.RON_BRIDGE_TOKEN?.trim()) return process.env.RON_BRIDGE_TOKEN.trim();
  try {
    return fs.readFileSync('C:\\Users\\phatt\\AppData\\Local\\RONAIOS\\ronaios_api_token.txt', 'utf8').trim() || null;
  } catch {
    return null;
  }
}

export function createAutomationLiveRouter(bridgeUrl: string): Router {
  const router = Router();
  const base = bridgeUrl.replace(/\/$/, '');

  router.post('/test-action', async (req, res) => {
    const started = Date.now();
    const body = (req.body || {}) as {
      action_type?: string;
      recipe_name?: string;
      action_config?: { prompt?: string; webhook_url?: string; secret?: string };
    };
    const actionType = String(body.action_type || 'health_probe').toLowerCase();
    const token = readToken();
    const authHdr: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      if (actionType === 'ai_prompt') {
        const prompt = String(body.action_config?.prompt || 'Report live system status in one short sentence.');
        const r = await fetch(`${base}/api/v2/chatbot/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHdr },
          body: JSON.stringify({
            provider: 'gemini',
            model: 'gemini-3.5-flash-lite',
            messages: [{ role: 'user', text: prompt.slice(0, 400) }],
            allow_fallback: true,
          }),
        });
        const j = (await r.json()) as { reply?: string; text?: string; detail?: string; provider?: string; model?: string };
        const txt = String(j.reply || j.text || j.detail || '');
        res.status(r.ok ? 200 : r.status).json({
          ok: r.ok && Boolean(txt),
          status: r.ok ? 'OK' : 'WARN',
          action_type: actionType,
          summary: `${j.provider || 'llm'}/${j.model || 'auto'}: ${txt.slice(0, 140)}`,
          elapsed_ms: Date.now() - started,
          ran_at_utc: new Date().toISOString(),
        });
        return;
      }

      if (actionType === 'webhook_post') {
        const targetUrl = String(body.action_config?.webhook_url || '').trim();
        if (!/^https?:\/\//i.test(targetUrl)) {
          res.status(400).json({ ok: false, status: 'BLOCKED', action_type: actionType, summary: 'Valid http(s) webhook_url required' });
          return;
        }
        const payload = JSON.stringify({
          event: 'RONSHO_AUTOMATION_TEST',
          recipe_name: body.recipe_name || 'Test Recipe',
          timestamp_utc: new Date().toISOString(),
        });
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (body.action_config?.secret) {
          const sig = crypto.createHmac('sha256', body.action_config.secret).update(payload).digest('hex');
          headers['X-RON-Signature-256'] = `sha256=${sig}`;
        }
        const r = await fetch(targetUrl, { method: 'POST', headers, body: payload });
        res.json({
          ok: r.ok,
          status: r.ok ? 'OK' : 'WARN',
          action_type: actionType,
          summary: `POST ${targetUrl} -> HTTP ${r.status}`,
          elapsed_ms: Date.now() - started,
          ran_at_utc: new Date().toISOString(),
        });
        return;
      }

      if (actionType === 'ledger_digest') {
        const r = await fetch(`${base}/api/v2/aios-adapter/overview`, { headers: authHdr });
        const j = (await r.json()) as { counts?: Record<string, number> };
        const counts = j.counts || {};
        res.status(r.ok ? 200 : r.status).json({
          ok: r.ok,
          status: r.ok ? 'OK' : 'WARN',
          action_type: actionType,
          summary: `Works=${counts.totalWorks ?? '?'} · Done=${counts.done ?? '?'} · Verified=${counts.verified ?? '?'} · Sessions=${counts.sessions ?? '?'}`,
          elapsed_ms: Date.now() - started,
          ran_at_utc: new Date().toISOString(),
        });
        return;
      }

      const [hRes, capRes] = await Promise.all([
        fetch(`${base}/health`, { headers: authHdr }),
        fetch(`${base}/api/v1/workspace/capabilities`, { headers: authHdr }),
      ]);
      res.json({
        ok: hRes.ok && capRes.ok,
        status: hRes.ok ? 'OK' : 'WARN',
        action_type: 'health_probe',
        summary: `Bridge :8001 HTTP ${hRes.status} · Workspace API HTTP ${capRes.status}`,
        elapsed_ms: Date.now() - started,
        ran_at_utc: new Date().toISOString(),
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        status: 'FAILED',
        action_type: actionType,
        summary: err instanceof Error ? err.message : String(err),
        elapsed_ms: Date.now() - started,
        ran_at_utc: new Date().toISOString(),
      });
    }
  });

  return router;
}
