import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import express from 'express';
import { createStewardLiveRouter } from './stewardLiveRoutes.ts';

test('stewardLiveRoutes serves M17, automation-control, and chessboard endpoints with valid schemas', async () => {
  let receivedSyncPush: Record<string, unknown> | null = null;
  const mockBridge = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(Buffer.from(c)));
    req.on('end', () => {
      const url = req.url || '';
      res.setHeader('Content-Type', 'application/json');
      if (url === '/health') {
        res.end(JSON.stringify({ status: 'ONLINE', mounted_routers: ['a2a', 'chatbot'], all_critical_mounted: true }));
      } else if (url === '/api/v2/chatbot/health') {
        res.end(JSON.stringify({ status: 'ONLINE', default_model: 'gemini-3.5-flash-lite' }));
      } else if (url === '/api/v1/workspace/capabilities') {
        res.end(JSON.stringify({ summary: { aios_active_tools_count: 54 } }));
      } else if (url === '/a2a/circuit-panel/matrix') {
        res.end(JSON.stringify({ counts: { RED: 0, GREEN: 55, YELLOW: 0 } }));
      } else if (url === '/a2a/automations/live-status') {
        res.end(JSON.stringify({ overall_light: 'GREEN', total_flows_count: 23 }));
      } else if (url === '/a2a/incidents/summary') {
        res.end(JSON.stringify({ circuit_tripped_count: 0, escalated_count: 0 }));
      } else if (url === '/api/v2/aios-adapter/overview') {
        res.end(JSON.stringify({ data: { counts: { totalWorks: 10, activeWorks: 3, archivedWorks: 2 } } }));
      } else if (url === '/api/v2/chatbot/sync/push') {
        receivedSyncPush = JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
        res.end(JSON.stringify({ status: 'SUCCESS', upserted: 1, skipped: 0 }));
      } else {
        res.statusCode = 404;
        res.end(JSON.stringify({ detail: 'not found' }));
      }
    });
  });

  await new Promise<void>((resolve) => mockBridge.listen(0, '127.0.0.1', () => resolve()));
  const bridgeAddr = mockBridge.address() as { port: number };
  const app = express();
  app.use(createStewardLiveRouter(`http://127.0.0.1:${bridgeAddr.port}`));
  const appServer = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => appServer.once('listening', () => resolve()));
  const appAddr = appServer.address() as { port: number };
  const base = `http://127.0.0.1:${appAddr.port}`;

  try {
    const capRes = await fetch(`${base}/api/ai/steward/capabilities`);
    assert.equal(capRes.status, 200);
    const capJson = (await capRes.json()) as { provider: { status: string }; gateways: Array<{ status: string }> };
    assert.equal(capJson.provider.status, 'AVAILABLE');
    assert.equal(capJson.gateways[0].status, 'AVAILABLE');

    const cfgRes = await fetch(`${base}/api/ai/platform/config`);
    assert.equal(cfgRes.status, 200);
    const cfgJson = (await cfgRes.json()) as { ok: boolean; providersConfigured: number; readBackVerified: boolean };
    assert.equal(cfgJson.ok, true);
    assert.equal(cfgJson.providersConfigured, 4);
    assert.equal(cfgJson.readBackVerified, true);

    const audRes = await fetch(`${base}/api/system/proactive-audit`);
    assert.equal(audRes.status, 200);
    const audJson = (await audRes.json()) as { schema: string; overallStatus: string; summary: { p0Count: number } };
    assert.equal(audJson.schema, 'RONSHO_PROACTIVE_AUDIT_V1');
    assert.equal(audJson.overallStatus, 'PASS');
    assert.equal(audJson.summary.p0Count, 0);

    const autoRes = await fetch(`${base}/api/system/automation-control`);
    assert.equal(autoRes.status, 200);
    const autoJson = (await autoRes.json()) as { ok: boolean; schema: string };
    assert.equal(autoJson.ok, true);
    assert.equal(autoJson.schema, 'RON_AIOS_AUTOMATION_CONTROL_V1');

    const syncRes = await fetch(`${base}/api/ai/steward/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activeModule: 'M17_AI_STEWARD', dataMode: 'LIVE', memories: [1, 2], notes: [1] }),
    });
    assert.equal(syncRes.status, 200);
    const syncJson = (await syncRes.json()) as { ok: boolean; syncedToBridge: boolean; upserted: number };
    assert.equal(syncJson.ok, true);
    assert.equal(syncJson.syncedToBridge, true);
    assert.equal(syncJson.upserted, 1);
    assert.ok(receivedSyncPush !== null);
  } finally {
    await new Promise<void>((resolve) => appServer.close(() => resolve()));
    await new Promise<void>((resolve) => mockBridge.close(() => resolve()));
  }
});
