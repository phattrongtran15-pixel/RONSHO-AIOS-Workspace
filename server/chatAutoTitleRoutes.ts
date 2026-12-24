import { execFile } from 'node:child_process';
import { Router } from 'express';

const PYTHON_NAMER_SCRIPT =
  'C:\\Users\\phatt\\System_AIOS\\products\\ronsho_workspace\\backend\\ws_chat_title_namer.py';

export function createChatAutoTitleRouter(bridgeUrl: string): Router {
  const router = Router();

  router.post('/', (req, res) => {
    const body = (req.body || {}) as { prompt?: string; locale?: string; use_llm?: boolean };
    const prompt = String(body.prompt || '').trim();
    if (!prompt) {
      res.status(400).json({ ok: false, error: 'EMPTY_PROMPT', title: 'New AI Session' });
      return;
    }

    const payload = JSON.stringify({
      prompt,
      locale: String(body.locale || 'vi'),
      bridge_url: bridgeUrl,
      use_llm: body.use_llm !== false,
    });

    execFile(
      'python',
      [PYTHON_NAMER_SCRIPT, '--json', payload],
      { timeout: 10000, maxBuffer: 512 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          res.status(500).json({
            ok: false,
            error: `PY_AUTO_TITLE_FAILED: ${err.message}`,
            stderr: stderr.slice(0, 200),
          });
          return;
        }
        try {
          const parsed = JSON.parse(stdout.trim());
          res.json(parsed);
        } catch {
          res.status(500).json({
            ok: false,
            error: 'INVALID_PYTHON_JSON',
            raw: stdout.slice(0, 200),
          });
        }
      }
    );
  });

  return router;
}
