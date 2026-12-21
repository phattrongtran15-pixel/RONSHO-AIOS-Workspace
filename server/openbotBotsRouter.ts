import { Router } from 'express';
import { OpenBotBotStore } from './openbotBotStore.ts';

export function createOpenBotBotsRouter(store = new OpenBotBotStore()): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    try {
      res.json({ ok: true, ...store.listBots() });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.get('/events', (req, res) => {
    try {
      const limit = Number(req.query.limit || 50);
      res.json({ ok: true, events: store.listEvents(limit) });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const input = (body.input && typeof body.input === 'object' ? body.input : body) as {
        name: string;
        role?: string;
        primaryModelId?: string | null;
        fallbackModelId?: string | null;
        providerId?: string | null;
        backupModels?: string[];
        workspaceAccess?: 'workspace' | 'full';
        computerUse?: boolean;
        reasoningEffort?: 'low' | 'medium' | 'high';
      };
      const operationId = String(body.operationId || '');
      const result = await store.createBot(input, operationId);
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/:id/duplicate', async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const operationId = String(body.operationId || '');
      const fallbackSource =
        body.fallbackSource && typeof body.fallbackSource === 'object'
          ? (body.fallbackSource as Parameters<typeof store.duplicateBot>[2])
          : undefined;
      const result = await store.duplicateBot(req.params.id, operationId, fallbackSource);
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.patch('/:id', async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const patch = (body.patch && typeof body.patch === 'object' ? body.patch : body) as Record<
        string,
        unknown
      >;
      const result = await store.updateBot(req.params.id, patch);
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      const result = await store.deleteBot(req.params.id);
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  return router;
}
