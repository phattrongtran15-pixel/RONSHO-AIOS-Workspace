import express from 'express';
import { OpenBotFsmState, OpenBotWorkflowMemoryStore } from './openbotWorkflowMemoryStore';

export function createOpenBotWorkflowsMemoryRouter(store = new OpenBotWorkflowMemoryStore()) {
  const router = express.Router();

  router.get('/workflows', async (_req, res) => {
    try {
      res.json({ ok: true, ...(await store.listWorkflows()) });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to list workflows' });
    }
  });

  router.post('/workflows', async (req, res) => {
    try {
      res.json({ ok: true, ...(await store.saveWorkflow(req.body || {})) });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to save workflow' });
    }
  });

  router.post('/workflows/:id/transition', async (req, res) => {
    try {
      const toState = String(req.body?.toState || '') as OpenBotFsmState;
      res.json({ ok: true, ...(await store.transitionFsm(req.params.id, toState, req.body?.note)) });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'FSM transition failed' });
    }
  });

  router.post('/workflows/:id/restore', async (req, res) => {
    try {
      res.json({ ok: true, ...(await store.restoreVersion(req.params.id, String(req.body?.versionId || ''))) });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Version restore failed' });
    }
  });

  router.get('/routines', async (_req, res) => {
    try {
      res.json({ ok: true, routines: await store.listRoutines() });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to list routines' });
    }
  });

  router.post('/routines', async (req, res) => {
    try {
      res.json({ ok: true, routine: await store.saveRoutine(req.body || {}) });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to save routine' });
    }
  });

  router.post('/routines/:id/trigger', async (req, res) => {
    try {
      res.json({ ok: true, ...(await store.triggerRoutine(req.params.id, req.body || {})) });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to trigger routine' });
    }
  });

  router.get('/memories', async (req, res) => {
    try {
      const agentId = typeof req.query.agentId === 'string' ? req.query.agentId : undefined;
      res.json({ ok: true, memories: await store.listMemories(agentId) });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to list memories' });
    }
  });

  router.post('/memories', async (req, res) => {
    try {
      res.json({ ok: true, ...(await store.upsertMemory(req.body || {})) });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to save memory' });
    }
  });

  router.patch('/memories/:id/toggle', async (req, res) => {
    try {
      res.json({ ok: true, memory: await store.toggleMemorySelected(req.params.id, req.body?.selected) });
    } catch (err) {
      res.status(404).json({ ok: false, error: err instanceof Error ? err.message : 'Memory not found' });
    }
  });

  router.delete('/memories/:id', async (req, res) => {
    try {
      const deleted = await store.deleteMemory(req.params.id);
      if (!deleted) return res.status(404).json({ ok: false, error: 'Memory not found' });
      res.json({ ok: true, deleted: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to delete memory' });
    }
  });

  router.post('/skills/install', async (req, res) => {
    try {
      const { botId, skillName, skillContent } = req.body || {};
      const result = await store.installSkillForAgent(String(botId || ''), String(skillName || ''), String(skillContent || ''));
      res.json({ ...result, ok: true });
    } catch (err) {
      res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Skill install failed' });
    }
  });

  return router;
}
