import { Router } from 'express';
import {
  OpenBotChannelStore,
  resolveChannelRecipients,
  type ChannelMember,
  type SidebarLayoutConfig,
} from './openbotChannelStore.ts';

export function createOpenBotChannelsRouter(store = new OpenBotChannelStore()): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    try {
      res.json({ ok: true, channels: store.listChannels() });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const body = (req.body || {}) as {
        name?: string;
        members?: ChannelMember[];
        leadAgentId?: string;
      };
      const result = await store.createChannel({
        name: String(body.name || ''),
        members: Array.isArray(body.members) ? body.members : [],
        leadAgentId: body.leadAgentId,
      });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/:id/messages', async (req, res) => {
    try {
      const result = await store.postChannelMessage(req.params.id, req.body || {});
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/:id/resolve-recipients', (req, res) => {
    try {
      const ch = store.listChannels().find((c) => c.id === req.params.id);
      if (!ch) {
        res.status(404).json({ ok: false, error: `Channel "${req.params.id}" not found.` });
        return;
      }
      const body = (req.body || {}) as {
        text?: string;
        explicitRecipientId?: string;
        repliedToAgentId?: string;
      };
      res.json({
        ok: true,
        resolution: resolveChannelRecipients(
          ch,
          String(body.text || ''),
          body.explicitRecipientId,
          body.repliedToAgentId
        ),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.get('/waits', (_req, res) => {
    try {
      res.json({ ok: true, waits: store.listAgentWaits() });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/waits', async (req, res) => {
    try {
      const result = await store.registerAgentWait(req.body || {});
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/waits/:waitId/wake', async (req, res) => {
    try {
      const body = (req.body || {}) as { wakeDeliveryId?: string };
      const result = await store.wakeAgentWait(req.params.waitId, body.wakeDeliveryId);
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/transfers', async (req, res) => {
    try {
      const result = await store.commitMessageTransfer(req.body || {});
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.get('/sidebar-layout', (_req, res) => {
    try {
      res.json({ ok: true, layout: store.getSidebarLayout() });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.put('/sidebar-layout', async (req, res) => {
    try {
      const body = (req.body || {}) as { layout?: SidebarLayoutConfig } & SidebarLayoutConfig;
      const layout = body.layout || body;
      const result = await store.saveSidebarLayout(layout);
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  return router;
}
