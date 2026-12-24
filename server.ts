import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createArchifyRouter } from './server/archifyBridge.ts';
import { createMultiPortLiveProxy } from './server/liveApiProxy.ts';
import { createSwarmLeanRouter } from './server/swarmLeanBridge.ts';
import { createCanary10CoreRouter } from './server/canaryBridge.ts';
import { registerFunnelAccessGate } from './server/funnelAccessGate.ts';
import { createOpenBotBotsRouter } from './server/openbotBotsRouter.ts';
import { createOpenBotChannelsRouter } from './server/openbotChannelsRouter.ts';
import { createOpenBotWorkflowsMemoryRouter } from './server/openbotWorkflowsMemoryRouter.ts';
import { createStewardLiveRouter } from './server/stewardLiveRoutes.ts';
import { createI18nNormalizeRouter } from './server/i18nNormalizeRoutes.ts';
import { createChatAutoTitleRouter } from './server/chatAutoTitleRoutes.ts';
import { createAutomationLiveRouter } from './server/automationLiveRoutes.ts';
import { createSpaceWebhookRouter } from './server/spaceWebhookRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const workspaceRoot = __dirname;
const PORT = Number(process.env.PORT || 3001);
const BRIDGE_URL = process.env.RONSHO_BRIDGE_URL || 'http://127.0.0.1:8001';
const CONTROL_CENTER_URL = (process.env.RONSHO_BACKEND_URL || '').trim();
const WORKSPACE_URL = process.env.RONSHO_WORKSPACE_URL || BRIDGE_URL;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  // 0. Sovereign Funnel Access Gate (HMAC 30-day cookie on public Funnel; bypassed on localhost/Tailnet)
  registerFunnelAccessGate(app);

  // 1. Local Archify AST & Architecture Rule Engine
  app.use('/api/archify', express.json({ limit: '4mb' }), createArchifyRouter(workspaceRoot));

  // 1b. Live Swarm Cockpit + A2A Lean Core 14 Read-Only Bridge + Physical OpenBot Bot Vault
  app.use('/api/swarm-lean', createSwarmLeanRouter());
  app.use('/api/canary/10-core', createCanary10CoreRouter(BRIDGE_URL));
  app.use('/api/openbot/bots', express.json({ limit: '2mb' }), createOpenBotBotsRouter());
  app.use('/api/openbot/channels', express.json({ limit: '2mb' }), createOpenBotChannelsRouter());
  app.use('/api/openbot/ops', express.json({ limit: '2mb' }), createOpenBotWorkflowsMemoryRouter());
  app.use('/api/i18n', express.json({ limit: '2mb' }), createI18nNormalizeRouter(BRIDGE_URL));
  app.use('/api/chat/auto-title', express.json({ limit: '1mb' }), createChatAutoTitleRouter(BRIDGE_URL));
  app.use('/api/automation', express.json({ limit: '1mb' }), createAutomationLiveRouter(BRIDGE_URL));
  app.use('/api/workspace/webhooks', express.json({ limit: '1mb' }), createSpaceWebhookRouter());
  app.use(createStewardLiveRouter(BRIDGE_URL));

  // 2. Unified Live Data Proxy (:8001 MCP Bridge + Mounted Workspace API)
  app.use(
    createMultiPortLiveProxy(
      {
        bridgeUrl: BRIDGE_URL,
        controlCenterUrl: CONTROL_CENTER_URL,
        workspaceUrl: WORKSPACE_URL,
      },
      PORT
    )
  );

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(workspaceRoot, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[RON-SHO Server] http://localhost:${PORT} (Bridge -> ${BRIDGE_URL} | CC -> ${CONTROL_CENTER_URL} | WS -> ${WORKSPACE_URL})`
    );
  });
}

void startServer();
