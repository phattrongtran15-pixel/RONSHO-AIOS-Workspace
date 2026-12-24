import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Router } from 'express';

const execFileAsync = promisify(execFile);
const SCRIPT_PATH =
  process.env.RON_WEBHOOKS_SCRIPT ||
  'C:\\Users\\phatt\\System_AIOS\\products\\ronsho_workspace\\backend\\ws_space_webhooks.py';

async function runWebhookCli(args: string[]): Promise<Record<string, unknown>> {
  const { stdout } = await execFileAsync('python', [SCRIPT_PATH, '--json', ...args], {
    timeout: 12000,
    maxBuffer: 2 * 1024 * 1024,
    windowsHide: true,
  });
  const text = stdout.trim();
  if (!text) return { ok: false, error: 'EMPTY_CLI_OUTPUT' };
  return JSON.parse(text) as Record<string, unknown>;
}

export function createSpaceWebhookRouter(): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    try {
      const spaceId = typeof req.query.space_id === 'string' ? req.query.space_id.trim() : '';
      const args = ['list'];
      if (spaceId) args.push('--space-id', spaceId);
      const data = await runWebhookCli(args);
      res.status(data.ok ? 200 : 400).json(data);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const targetUrl = String(req.body?.target_url ?? req.body?.url ?? '').trim();
      const spaceId = String(req.body?.space_id ?? 'default').trim();
      const eventsRaw = req.body?.events;
      const events = Array.isArray(eventsRaw)
        ? eventsRaw.map((e) => String(e).trim()).filter(Boolean).join(',')
        : String(eventsRaw ?? 'message.created').trim();
      if (!name || !targetUrl) {
        res.status(400).json({ ok: false, error: 'NAME_AND_TARGET_URL_REQUIRED' });
        return;
      }
      const data = await runWebhookCli([
        'create',
        '--name',
        name,
        '--url',
        targetUrl,
        '--space-id',
        spaceId || 'default',
        '--events',
        events || 'message.created',
      ]);
      res.status(data.ok ? 201 : 400).json(data);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.post('/:id/test', async (req, res) => {
    try {
      const id = String(req.params.id ?? '').trim();
      const data = await runWebhookCli(['test', '--id', id]);
      res.status(data.ok ? 200 : 404).json(data);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      const id = String(req.params.id ?? '').trim();
      const data = await runWebhookCli(['delete', '--id', id]);
      res.status(data.ok ? 200 : 404).json(data);
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  return router;
}
