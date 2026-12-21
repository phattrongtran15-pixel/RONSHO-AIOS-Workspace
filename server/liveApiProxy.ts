import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import type { NextFunction, Request, Response } from 'express';

const BRIDGE_TOKEN_PATH = 'C:\\Users\\phatt\\AppData\\Local\\RONAIOS\\ronaios_api_token.txt';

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
  errorCode: 'BRIDGE_UPSTREAM_UNREACHABLE' | 'WORKSPACE_UPSTREAM_UNREACHABLE' | 'CONTROL_CENTER_UNREACHABLE';
}

const BRIDGE_ROOT_PREFIXES = ['/traces', '/health', '/control-tower', '/a2a', '/.well-known'] as const;

export function matchesPathPrefix(urlPath: string, prefix: string): boolean {
  return urlPath === prefix || urlPath.startsWith(`${prefix}/`) || urlPath.startsWith(`${prefix}?`);
}

export function resolveMultiPortUpstream(
  originalUrl: string,
  upstreams: MultiPortProxyUpstreams
): ResolvedProxyRoute | null {
  if (matchesPathPrefix(originalUrl, '/api/archify')) {
    return null;
  }
  if (matchesPathPrefix(originalUrl, '/api/aios-proxy')) {
    const suffix = originalUrl.slice('/api/aios-proxy'.length) || '/health';
    return {
      upstreamBase: upstreams.bridgeUrl,
      targetPath: `/api/v2/aios-adapter${suffix.startsWith('/') ? suffix : `/${suffix}`}`,
      errorCode: 'BRIDGE_UPSTREAM_UNREACHABLE',
    };
  }
  if (
    matchesPathPrefix(originalUrl, '/api/v2/aios-adapter') ||
    BRIDGE_ROOT_PREFIXES.some((pfx) => matchesPathPrefix(originalUrl, pfx))
  ) {
    return {
      upstreamBase: upstreams.bridgeUrl,
      targetPath: originalUrl,
      errorCode: 'BRIDGE_UPSTREAM_UNREACHABLE',
    };
  }
  if (matchesPathPrefix(originalUrl, '/api/v1/workspace')) {
    return {
      upstreamBase: upstreams.workspaceUrl,
      targetPath: originalUrl,
      errorCode: 'WORKSPACE_UPSTREAM_UNREACHABLE',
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
    if (!resolved) {
      return next();
    }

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
    if (matchesPathPrefix(req.originalUrl, '/a2a') && req.method !== 'GET' && !headers['x-ron-bridge-token']) {
      const token = readBridgeToken();
      if (token) headers['x-ron-bridge-token'] = token;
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
      if (!res.writableEnded) {
        proxyReq.destroy();
      }
    });

    req.pipe(proxyReq);
  };
}

export function createLiveApiProxy(controlCenterUrl: string, localPort: number) {
  return createMultiPortLiveProxy(
    {
      bridgeUrl: process.env.RONSHO_BRIDGE_URL || 'http://127.0.0.1:8001',
      controlCenterUrl,
      workspaceUrl: process.env.RONSHO_WORKSPACE_URL || 'http://127.0.0.1:8791',
    },
    localPort
  );
}
