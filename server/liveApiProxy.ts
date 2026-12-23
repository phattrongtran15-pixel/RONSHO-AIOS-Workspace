import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import type { NextFunction, Request, Response } from 'express';

const BRIDGE_TOKEN_PATH = 'C:\\Users\\phatt\\AppData\\Local\\RONAIOS\\ronaios_api_token.txt';
const DEFAULT_GEN3_WORK_ID =
  process.env.RON_DEFAULT_WORK_ID || 'WRK-01a29862-17c8-72cb-8958-01f7b18750e6';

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

export interface MultiPortProxyUpstreams {
  bridgeUrl: string;
  controlCenterUrl: string;
  workspaceUrl: string;
}

export interface ResolvedProxyRoute {
  upstreamBase: string;
  targetPath: string;
  errorCode:
    | 'BRIDGE_UPSTREAM_UNREACHABLE'
    | 'WORKSPACE_UPSTREAM_UNREACHABLE'
    | 'CONTROL_CENTER_UNREACHABLE';
}

const BRIDGE_ROOT_PREFIXES = ['/traces', '/health', '/control-tower', '/a2a', '/.well-known'] as const;

export function matchesPathPrefix(urlPath: string, prefix: string): boolean {
  return urlPath === prefix || urlPath.startsWith(`${prefix}/`) || urlPath.startsWith(`${prefix}?`);
}

function tryServeStandaloneStewardFallback(req: Request, res: Response): boolean {
  const u = req.originalUrl.split('?')[0];
  if (req.method === 'GET' && u === '/api/ai/steward/capabilities') {
    const now = new Date().toISOString();
    res.status(200).json({
      discoveredAtUtc: now,
      provider: {
        name: 'RON-SHO Bridge (:8001) + Space Chat M17 (Mounted :8001)',
        status: 'LIVE',
        activeModel: 'auto',
        availableModels: [{ id: 'auto', purpose: 'Multi-Provider Quota Saver', status: 'LIVE' }],
      },
      gateways: [
        { id: 'bridge-8001', label: 'RON-SHO MCP Bridge :8001', status: 'LIVE' },
        { id: 'm17-8001', label: 'Space Chat M17 (Mounted :8001)', status: 'LIVE' },
      ],
      mirror: { lastSyncUtc: now, activeModule: 'M01_EXECUTIVE', dataMode: 'LIVE', memoryCount: 0, noteCount: 0 },
    });
    return true;
  }
  if (req.method === 'GET' && (u === '/api/ai/platform/config' || u === '/api/system/proactive-audit')) {
    res.status(200).json({ ok: false, standalone: true });
    return true;
  }
  if (req.method === 'POST' && u === '/api/ai/steward/sync') {
    res.status(200).json({ ok: true, standalone: true });
    return true;
  }
  return false;
}

export function resolveMultiPortUpstream(
  originalUrl: string,
  upstreams: MultiPortProxyUpstreams
): ResolvedProxyRoute | null {
  if (matchesPathPrefix(originalUrl, '/api/archify')) return null;
  if (matchesPathPrefix(originalUrl, '/api/aios-proxy')) {
    const suffix = originalUrl.slice('/api/aios-proxy'.length) || '/health';
    return {
      upstreamBase: upstreams.bridgeUrl,
      targetPath: `/api/v2/aios-adapter${suffix.startsWith('/') ? suffix : `/${suffix}`}`,
      errorCode: 'BRIDGE_UPSTREAM_UNREACHABLE',
    };
  }
  if (matchesPathPrefix(originalUrl, '/api/health')) {
    const qIdx = originalUrl.indexOf('?');
    const query = qIdx >= 0 ? originalUrl.slice(qIdx) : '';
    return {
      upstreamBase: upstreams.bridgeUrl,
      targetPath: `/health${query}`,
      errorCode: 'BRIDGE_UPSTREAM_UNREACHABLE',
    };
  }
  if (
    matchesPathPrefix(originalUrl, '/api/v2') ||
    matchesPathPrefix(originalUrl, '/api/v1/workspace') ||
    matchesPathPrefix(originalUrl, '/api/hindsight') ||
    BRIDGE_ROOT_PREFIXES.some((pfx) => matchesPathPrefix(originalUrl, pfx))
  ) {
    return {
      upstreamBase: upstreams.bridgeUrl,
      targetPath: originalUrl,
      errorCode: 'BRIDGE_UPSTREAM_UNREACHABLE',
    };
  }
  if (matchesPathPrefix(originalUrl, '/api')) {
    return {
      upstreamBase: upstreams.controlCenterUrl,
      targetPath: originalUrl,
      errorCode: 'CONTROL_CENTER_UNREACHABLE',
    };
  }
  return null;
}

export function createMultiPortLiveProxy(upstreams: MultiPortProxyUpstreams, localPort: number) {
  return function multiPortLiveProxy(req: Request, res: Response, next: NextFunction) {
    const resolved = resolveMultiPortUpstream(req.originalUrl, upstreams);
    if (!resolved) return next();

    let upstreamBase = resolved.upstreamBase;
    const headerOverride = req.headers['x-aios-target-url'];
    if (
      matchesPathPrefix(req.originalUrl, '/api/aios-proxy') &&
      typeof headerOverride === 'string' &&
      /^https?:\/\/(127\.0\.0\.1|localhost|[a-z0-9.-]+\.ts\.net)(:\d+)?$/i.test(headerOverride.trim())
    ) {
      upstreamBase = headerOverride.trim();
    }

    const target = new URL(upstreamBase);
    const isHttps = target.protocol === 'https:';
    const transport = isHttps ? https : http;
    const targetPort = Number(target.port || (isHttps ? 443 : 80));

    if ((target.hostname === '127.0.0.1' || target.hostname === 'localhost') && targetPort === localPort) {
      return res.status(503).json({
        ok: false,
        error: 'PROXY_LOOP_PREVENTED',
        detail: `Upstream ${upstreamBase} matches current server port ${localPort}. Run workspace on PORT=3001.`,
      });
    }

    const headers: http.OutgoingHttpHeaders = { ...req.headers, host: target.host };
    const isBridgeProtectedReadOrMutation =
      matchesPathPrefix(req.originalUrl, '/api/v2') ||
      ((matchesPathPrefix(req.originalUrl, '/a2a') || matchesPathPrefix(req.originalUrl, '/api/aios-proxy')) &&
        req.method !== 'GET');
    if (isBridgeProtectedReadOrMutation) {
      const token = !headers['x-ron-bridge-token'] || !headers.authorization ? readBridgeToken() : null;
      if (token) {
        if (!headers['x-ron-bridge-token']) headers['x-ron-bridge-token'] = token;
        if (!headers.authorization) headers.authorization = `Bearer ${token}`;
      }
      if (req.method !== 'GET' && !headers['x-ron-work-id']) {
        headers['x-ron-work-id'] = DEFAULT_GEN3_WORK_ID;
      }
    }
    const proxyReq = transport.request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: targetPort,
        method: req.method,
        path: resolved.targetPath,
        headers,
      },
      (proxyRes) => {
        res.status(proxyRes.statusCode || 502);
        for (const [k, v] of Object.entries(proxyRes.headers)) {
          if (v !== undefined) res.setHeader(k, v);
        }
        if (String(proxyRes.headers['content-type'] || '').includes('text/event-stream')) {
          res.flushHeaders?.();
        }
        proxyRes.pipe(res);
      }
    );

    proxyReq.on('error', (err) => {
      if (!res.headersSent) {
        if (
          resolved.errorCode === 'CONTROL_CENTER_UNREACHABLE' &&
          tryServeStandaloneStewardFallback(req, res)
        ) {
          return;
        }
        res.status(502).json({
          ok: false,
          error: resolved.errorCode,
          upstream: upstreamBase,
          detail: err.message,
        });
      } else {
        res.end();
      }
    });

    // Anti-recurrence UNT-ONEAPP-3DOMAIN-PROXY-001: attach close listener on res, NEVER req
    res.on('close', () => {
      if (!res.writableEnded) proxyReq.destroy();
    });

    req.pipe(proxyReq);
  };
}

export function createLiveApiProxy(controlCenterUrl: string, localPort: number) {
  const bridgeUrl = process.env.RONSHO_BRIDGE_URL || 'http://127.0.0.1:8001';
  return createMultiPortLiveProxy(
    {
      bridgeUrl,
      controlCenterUrl,
      workspaceUrl: process.env.RONSHO_WORKSPACE_URL || bridgeUrl,
    },
    localPort
  );
}
