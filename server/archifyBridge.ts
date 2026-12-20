import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { Router, type Request, type Response } from 'express';
import {
  buildRonshoNativeIr,
  loadRepoLiveMetrics,
  NATIVE_ARCHIFY_EXAMPLES,
  type NativeArchifyType,
} from './ronshoArchifyIrBuilder.ts';

const execFileAsync = promisify(execFile);

const ALLOWED_TYPES = new Set<NativeArchifyType>(
  Object.keys(NATIVE_ARCHIFY_EXAMPLES) as NativeArchifyType[]
);

interface ExecResult {
  ok: boolean;
  code: number;
  stdout: string;
  stderr: string;
  durationMs: number;
}

function parseJsonLoose(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function createArchifyRouter(workspaceRoot: string): Router {
  const router = Router();
  const archifyPkgRoot = fs.existsSync(path.join(workspaceRoot, 'vendor/archify/bin/archify.mjs')) ? path.join(workspaceRoot, 'vendor/archify') : path.join(workspaceRoot, 'vendor/archify/archify');
  const cliPath = path.join(archifyPkgRoot, 'bin/archify.mjs');
  const artifactRoot = path.join(os.tmpdir(), 'ronsho-archify-studio-artifacts');
  const codeAnalysisDir = path.join(artifactRoot, 'code-analysis');
  fs.mkdirSync(artifactRoot, { recursive: true });

  async function runArchify(args: string[], timeoutMs = 45000): Promise<ExecResult> {
    const t0 = Date.now();
    try {
      const { stdout, stderr } = await execFileAsync(process.execPath, [cliPath, ...args], {
        cwd: workspaceRoot,
        timeout: timeoutMs,
        maxBuffer: 25 * 1024 * 1024,
        env: { ...process.env, NO_COLOR: '1' },
      });
      return {
        ok: true,
        code: 0,
        stdout: String(stdout ?? ''),
        stderr: String(stderr ?? ''),
        durationMs: Date.now() - t0,
      };
    } catch (err: unknown) {
      const e = err as { code?: number; stdout?: string; stderr?: string; message?: string };
      return {
        ok: false,
        code: typeof e.code === 'number' ? e.code : 1,
        stdout: String(e.stdout ?? ''),
        stderr: String(e.stderr ?? e.message ?? 'Execution failed'),
        durationMs: Date.now() - t0,
      };
    }
  }

  function safeArtifactPath(relPath: string): string | null {
    const resolved = path.resolve(artifactRoot, relPath);
    if (!resolved.startsWith(artifactRoot + path.sep) && resolved !== artifactRoot) {
      return null;
    }
    return resolved;
  }

  // 1. GET /api/archify/catalog — Full inventory of integrated Archify capabilities
  router.get('/catalog', (_req: Request, res: Response) => {
    const liveMetrics = loadRepoLiveMetrics(workspaceRoot);
    const types = (Object.keys(NATIVE_ARCHIFY_EXAMPLES) as NativeArchifyType[]).map((type) => ({
      type,
      titleVi: NATIVE_ARCHIFY_EXAMPLES[type].titleVi,
      categoryVi: NATIVE_ARCHIFY_EXAMPLES[type].categoryVi,
      hasRonshoLiveAdapter: [
        'architecture',
        'workflow',
        'sequence',
        'dataflow',
        'lifecycle',
        'explainer',
      ].includes(type),
      exampleFile: NATIVE_ARCHIFY_EXAMPLES[type].file,
    }));

    res.json({
      ok: true,
      engine: 'tt-a1i/archify (Full Local Runtime)',
      cliPath: 'vendor/archify/bin/archify.mjs',
      types,
      liveMetrics,
      codeAnalysisPrepared: fs.existsSync(path.join(codeAnalysisDir, 'index.html')),
    });
  });

  // 2. GET /api/archify/doctor — Executes real `archify doctor` (27 runtime checks)
  router.get('/doctor', async (_req: Request, res: Response) => {
    const result = await runArchify(['doctor']);
    const lines = result.stdout
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const checks = lines
      .filter((l) => l.startsWith('['))
      .map((l) => {
        const m = /^\[(ok|missing|invalid)\]\s+(.+)$/i.exec(l);
        return {
          status: m ? m[1].toLowerCase() : 'ok',
          label: m ? m[2] : l,
        };
      });
    res.json({
      ok: result.ok,
      ready: result.stdout.includes('Archify is ready'),
      durationMs: result.durationMs,
      totalChecks: checks.length,
      passedChecks: checks.filter((c) => c.status === 'ok').length,
      checks,
      raw: result.stdout || result.stderr,
    });
  });

  // 3. POST /api/archify/render — Runs real validate + deliver + check on RON-SHO Live IR or any of 11 Native Examples
  router.post('/render', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      type?: string;
      source?: 'ronsho' | 'example';
      scenario?: 'live' | 'clean' | 'fault';
      quality?: 'standard' | 'showcase';
    };

    const type = (body.type ?? 'architecture') as NativeArchifyType;
    if (!ALLOWED_TYPES.has(type)) {
      res.status(400).json({ ok: false, error: `Unsupported diagram type: ${String(body.type)}` });
      return;
    }

    const source = body.source === 'example' ? 'example' : 'ronsho';
    const scenario =
      body.scenario === 'clean' || body.scenario === 'fault' ? body.scenario : 'live';
    const quality = body.quality === 'standard' ? 'standard' : 'showcase';

    const artifactId = `${source}-${type}-${scenario}`;
    const irPath = path.join(artifactRoot, `${artifactId}.ir.json`);
    const htmlFilename = `${artifactId}.html`;
    const htmlPath = path.join(artifactRoot, htmlFilename);

    let irObject: Record<string, unknown>;
    try {
      if (source === 'example') {
        const exPath = path.join(
          workspaceRoot,
          path.relative(workspaceRoot, path.join(archifyPkgRoot, 'examples')),
          NATIVE_ARCHIFY_EXAMPLES[type].file
        );
        irObject = JSON.parse(fs.readFileSync(exPath, 'utf8')) as Record<string, unknown>;
      } else {
        irObject = buildRonshoNativeIr(workspaceRoot, type, scenario);
      }
      fs.writeFileSync(irPath, JSON.stringify(irObject, null, 2), 'utf8');
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to prepare IR JSON',
      });
      return;
    }

    // Step A: real `archify validate <type> <ir> --json --with-layout`
    const validateArgs = ['validate', type, irPath, '--json'];
    if (type !== 'explainer') validateArgs.push('--with-layout', '--quality', quality);
    const validateRes = await runArchify(validateArgs);

    // Step B: real `archify deliver <type> <ir> <htmlPath> --json --no-update-notice`
    const deliverArgs = ['deliver', type, irPath, htmlPath, '--json', '--no-update-notice'];
    if (type !== 'explainer') deliverArgs.push('--quality', quality);
    const deliverRes = await runArchify(deliverArgs);

    // Step C: real `archify check <htmlPath> --json --require-provenance`
    const htmlExists = fs.existsSync(htmlPath);
    const checkRes = htmlExists
      ? await runArchify(['check', htmlPath, '--json', '--require-provenance'])
      : { ok: false, code: 1, stdout: '', stderr: 'HTML output missing', durationMs: 0 };

    res.json({
      ok: htmlExists && deliverRes.ok,
      artifactId,
      type,
      source,
      scenario,
      artifactUrl: htmlExists ? `/api/archify/artifacts/${htmlFilename}?t=${Date.now()}` : null,
      irJson: irObject,
      gates: {
        validate: {
          ok: validateRes.ok,
          durationMs: validateRes.durationMs,
          parsed: parseJsonLoose(validateRes.stdout) ?? parseJsonLoose(validateRes.stderr),
          raw: (validateRes.stdout || validateRes.stderr).slice(0, 2000),
        },
        deliver: {
          ok: deliverRes.ok,
          durationMs: deliverRes.durationMs,
          parsed: parseJsonLoose(deliverRes.stdout) ?? parseJsonLoose(deliverRes.stderr),
          raw: (deliverRes.stdout || deliverRes.stderr).slice(0, 2000),
        },
        check: {
          ok: checkRes.ok,
          durationMs: checkRes.durationMs,
          parsed: parseJsonLoose(checkRes.stdout) ?? parseJsonLoose(checkRes.stderr),
          raw: (checkRes.stdout || checkRes.stderr).slice(0, 2000),
        },
      },
      totalDurationMs: validateRes.durationMs + deliverRes.durationMs + checkRes.durationMs,
    });
  });

  // 4. POST /api/archify/compare — Real `archify compare architecture` (Clean Target vs Live Drift)
  router.post('/compare', async (_req: Request, res: Response) => {
    const baseIr = buildRonshoNativeIr(workspaceRoot, 'architecture', 'clean');
    const headIr = buildRonshoNativeIr(workspaceRoot, 'architecture', 'live');
    const basePath = path.join(artifactRoot, 'compare-base.architecture.json');
    const headPath = path.join(artifactRoot, 'compare-head.architecture.json');
    const outFile = 'ronsho-architecture-delta.html';
    const outPath = path.join(artifactRoot, outFile);

    fs.writeFileSync(basePath, JSON.stringify(baseIr, null, 2), 'utf8');
    fs.writeFileSync(headPath, JSON.stringify(headIr, null, 2), 'utf8');

    const cmpRes = await runArchify([
      'compare',
      'architecture',
      basePath,
      headPath,
      outPath,
      '--json',
      '--quality',
      'showcase',
    ]);

    const htmlExists = fs.existsSync(outPath);
    res.json({
      ok: cmpRes.ok && htmlExists,
      durationMs: cmpRes.durationMs,
      artifactUrl: htmlExists ? `/api/archify/artifacts/${outFile}?t=${Date.now()}` : null,
      result: parseJsonLoose(cmpRes.stdout) ?? parseJsonLoose(cmpRes.stderr),
      raw: (cmpRes.stdout || cmpRes.stderr).slice(0, 2500),
    });
  });

  // 5. POST /api/archify/code-analysis/check — Real AST analysis on THIS live workspace
  router.post('/code-analysis/check', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { language?: string };
    const language = ['ts', 'py', 'java', 'go', 'rust'].includes(String(body.language ?? 'ts'))
      ? String(body.language ?? 'ts')
      : 'ts';

    const checkRes = await runArchify(
      ['code-analysis', 'check', workspaceRoot, '--language', language, '--json'],
      60000
    );

    const parsed = parseJsonLoose(checkRes.stdout);
    res.json({
      ok: Boolean(parsed),
      exitCode: checkRes.code,
      durationMs: checkRes.durationMs,
      report: parsed,
      rawError: parsed ? null : checkRes.stderr.slice(0, 1500),
    });
  });

  // 6. POST /api/archify/code-analysis/prepare — Builds the REAL tt-a1i/archify Interactive Dependency Star Map & Code Analysis Workbench HTML
  router.post('/code-analysis/prepare', async (_req: Request, res: Response) => {
    // Also link RON-SHO live architecture IR so Code Analysis overlays architecture boundaries
    const archIrPath = path.join(artifactRoot, 'ronsho-code-analysis.architecture.json');
    const archIr = buildRonshoNativeIr(workspaceRoot, 'architecture', 'live');
    fs.writeFileSync(archIrPath, JSON.stringify(archIr, null, 2), 'utf8');

    const prepRes = await runArchify(
      [
        'code-analysis',
        'prepare',
        workspaceRoot,
        '--out',
        codeAnalysisDir,
        '--language',
        'ts',
        '--ir',
        archIrPath,
        '--quality',
        'showcase',
      ],
      90000
    );

    const indexExists = fs.existsSync(path.join(codeAnalysisDir, 'index.html'));
    const generatedFiles = fs.existsSync(codeAnalysisDir)
      ? fs.readdirSync(codeAnalysisDir).slice(0, 25)
      : [];

    res.json({
      ok: prepRes.ok && indexExists,
      durationMs: prepRes.durationMs,
      workbenchUrl: indexExists
        ? `/api/archify/artifacts/code-analysis/index.html?t=${Date.now()}`
        : null,
      generatedFiles,
      stdout: prepRes.stdout.slice(0, 2000),
      stderr: prepRes.stderr.slice(0, 1500),
    });
  });

  // 7. POST /api/archify/code-analysis/task — Generates a real fix task brief for any finding ID
  router.post('/code-analysis/task', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { findingId?: string };
    const findingId = String(body.findingId ?? '').trim();
    if (!/^[A-Z0-9_-]{4,64}$/i.test(findingId)) {
      res.status(400).json({ ok: false, error: 'Invalid findingId' });
      return;
    }

    if (!fs.existsSync(path.join(codeAnalysisDir, 'index.html'))) {
      await runArchify(
        ['code-analysis', 'prepare', workspaceRoot, '--out', codeAnalysisDir, '--language', 'ts'],
        90000
      );
    }

    const taskRes = await runArchify([
      'code-analysis',
      'task',
      codeAnalysisDir,
      '--finding',
      findingId,
      '--root',
      workspaceRoot,
      '--format',
      'md',
    ]);

    res.json({
      ok: taskRes.ok,
      findingId,
      durationMs: taskRes.durationMs,
      markdown: taskRes.stdout || taskRes.stderr,
    });
  });

  // 8. POST /api/archify/export — Real `archify export-svg` / `archify export-excalidraw` / standalone `.html` / `.ir.json`
  router.post('/export', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      artifactId?: string;
      type?: string;
      format?: 'svg' | 'excalidraw' | 'html' | 'ir';
      theme?: 'dark' | 'light';
    };

    const artifactId = String(body.artifactId ?? '').trim();
    const type = String(body.type ?? 'architecture') as NativeArchifyType;
    const format = body.format ?? 'svg';
    const theme = body.theme === 'light' ? 'light' : 'dark';

    if (!/^[a-z0-9_-]+$/i.test(artifactId) || !ALLOWED_TYPES.has(type)) {
      res.status(400).json({ ok: false, error: 'Invalid artifactId or type' });
      return;
    }

    const irPath = safeArtifactPath(`${artifactId}.ir.json`);
    const htmlPath = safeArtifactPath(`${artifactId}.html`);
    if (!irPath || !htmlPath || !fs.existsSync(irPath)) {
      res.status(404).json({ ok: false, error: 'Artifact IR not found — render diagram first' });
      return;
    }

    if (format === 'ir') {
      res.json({
        ok: true,
        filename: `${artifactId}.ir.json`,
        mime: 'application/json;charset=utf-8',
        content: fs.readFileSync(irPath, 'utf8'),
      });
      return;
    }

    if (format === 'html') {
      if (!fs.existsSync(htmlPath)) {
        res.status(404).json({ ok: false, error: 'HTML artifact not found' });
        return;
      }
      res.json({
        ok: true,
        filename: `${artifactId}.html`,
        mime: 'text/html;charset=utf-8',
        content: fs.readFileSync(htmlPath, 'utf8'),
      });
      return;
    }

    if (format === 'svg') {
      const svgOut = path.join(artifactRoot, `${artifactId}-${theme}.svg`);
      const expRes = await runArchify([
        'export-svg',
        type,
        irPath,
        svgOut,
        '--theme',
        theme,
        '--animate-flow',
        '--json',
      ]);
      if (!fs.existsSync(svgOut)) {
        res.status(500).json({ ok: false, error: expRes.stderr || expRes.stdout || 'SVG export failed' });
        return;
      }
      res.json({
        ok: true,
        filename: `${artifactId}-${theme}.svg`,
        mime: 'image/svg+xml;charset=utf-8',
        content: fs.readFileSync(svgOut, 'utf8'),
        meta: parseJsonLoose(expRes.stdout),
      });
      return;
    }

    if (format === 'excalidraw') {
      const excOut = path.join(artifactRoot, `${artifactId}-${theme}.excalidraw`);
      const expRes = await runArchify([
        'export-excalidraw',
        type,
        irPath,
        excOut,
        '--theme',
        theme,
        '--json',
      ]);
      if (!fs.existsSync(excOut)) {
        res.status(500).json({
          ok: false,
          error: expRes.stderr || expRes.stdout || 'Excalidraw export failed',
        });
        return;
      }
      res.json({
        ok: true,
        filename: `${artifactId}-${theme}.excalidraw`,
        mime: 'application/json;charset=utf-8',
        content: fs.readFileSync(excOut, 'utf8'),
        meta: parseJsonLoose(expRes.stdout),
      });
      return;
    }

    res.status(400).json({ ok: false, error: 'Unsupported export format' });
  });

  // 9. POST /api/archify/story/scan — Real `archify story scan <artifact.html> --json`
  router.post('/story/scan', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { artifactId?: string };
    const artifactId = String(body.artifactId ?? '').trim();
    if (!/^[a-z0-9_-]+$/i.test(artifactId)) {
      res.status(400).json({ ok: false, error: 'Invalid artifactId' });
      return;
    }
    const htmlPath = safeArtifactPath(`${artifactId}.html`);
    if (!htmlPath || !fs.existsSync(htmlPath)) {
      res.status(404).json({ ok: false, error: 'Rendered HTML artifact not found' });
      return;
    }
    const scanRes = await runArchify(['story', 'scan', htmlPath, '--json']);
    res.json({
      ok: scanRes.ok,
      durationMs: scanRes.durationMs,
      scan: parseJsonLoose(scanRes.stdout) ?? parseJsonLoose(scanRes.stderr),
      raw: (scanRes.stdout || scanRes.stderr).slice(0, 2000),
    });
  });

  // 10. GET /api/archify/guide — Real `archify guide <query> --json`
  router.get('/guide', async (req: Request, res: Response) => {
    const q = String(req.query.q ?? 'agent workflow').slice(0, 120);
    const guideRes = await runArchify(['guide', q, '--json']);
    res.json({
      ok: guideRes.ok,
      durationMs: guideRes.durationMs,
      guide: parseJsonLoose(guideRes.stdout),
      raw: (guideRes.stdout || guideRes.stderr).slice(0, 2000),
    });
  });

  // 11. POST /api/archify/pr/preflight — Real `archify pr preflight --repo-root . --json`
  router.post('/pr/preflight', async (_req: Request, res: Response) => {
    const prRes = await runArchify(['pr', 'preflight', '--repo-root', workspaceRoot, '--json']);
    res.json({
      ok: prRes.ok,
      durationMs: prRes.durationMs,
      preflight: parseJsonLoose(prRes.stdout) ?? parseJsonLoose(prRes.stderr),
      raw: (prRes.stdout || prRes.stderr).slice(0, 2000),
    });
  });

  // 12. GET /api/archify/artifacts/* — Securely serves compiled Archify HTML/SVG/JS/CSS artifacts
  router.get(/^\/artifacts\/(.+)$/, (req: Request, res: Response) => {
    const rel = String(req.params[0] ?? '').replace(/^\/+/, '');
    const resolved = safeArtifactPath(rel);
    if (!resolved || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
      res.status(404).send('Artifact not found');
      return;
    }
    res.sendFile(resolved);
  });

  return router;
}
