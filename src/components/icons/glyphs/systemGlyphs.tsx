import React from 'react';
import type { RSCustomIconName } from '../rsIconTypes';
import type { GlyphRenderer } from './agentGlyphs';

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

/**
 * Namespace 5: system/* (10 SF-compatible RON-SHO Infrastructure & Core Glyphs)
 */
export const SYSTEM_GLYPHS: Partial<Record<RSCustomIconName, GlyphRenderer>> = {
  // 41. RON-SHO Mark — Precision geometric squircle emblem
  'system/ronsho-mark': (active) =>
    active ? (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5.2" fill="currentColor" opacity={0.25} />
        <rect x="3" y="3" width="18" height="18" rx="5.2" {...STROKE} strokeWidth={1.7} />
        <path d="M8 15.5V8.5h3.2a2.1 2.1 0 0 1 0 4.2H8m2.6 0l2.2 2.8M16.6 8.8c-1.8-.6-3.2.5-2.6 1.9.5 1.1 2.6 1 2.7 2.5.1 1.4-1.3 2.4-3.1 2" {...STROKE} strokeWidth={1.75} />
      </>
    ) : (
      <>
        <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" {...STROKE} />
        <path d="M8 15.5V8.5h3a2 2 0 0 1 0 4H8m2.5 0l2 3M16.5 8.9c-1.7-.5-3 .4-2.5 1.8.4 1 2.5 1 2.6 2.4.1 1.4-1.2 2.3-3 1.9" {...STROKE} />
      </>
    ),

  // 42. Control Center — 4-quadrant precision command tiles
  'system/control-center': (active) =>
    active ? (
      <>
        <rect x="3.5" y="3.5" width="7.4" height="7.4" rx="2.2" fill="currentColor" />
        <rect x="13.1" y="3.5" width="7.4" height="7.4" rx="2.2" fill="currentColor" opacity={0.42} />
        <rect x="3.5" y="13.1" width="7.4" height="7.4" rx="2.2" fill="currentColor" opacity={0.42} />
        <rect x="13.1" y="13.1" width="7.4" height="7.4" rx="2.2" fill="currentColor" />
      </>
    ) : (
      <>
        <rect x="3.6" y="3.6" width="7.2" height="7.2" rx="2" {...STROKE} />
        <rect x="13.2" y="3.6" width="7.2" height="7.2" rx="2" {...STROKE} />
        <rect x="3.6" y="13.2" width="7.2" height="7.2" rx="2" {...STROKE} />
        <rect x="13.2" y="13.2" width="7.2" height="7.2" rx="2" {...STROKE} />
      </>
    ),

  // 43. Workspace — Unified split window canvas
  'system/workspace': (active) =>
    active ? (
      <>
        <rect x="3" y="4.2" width="18" height="15.6" rx="3.2" fill="currentColor" opacity={0.28} />
        <path d="M3 7.4A3.2 3.2 0 0 1 6.2 4.2H9v15.6H6.2A3.2 3.2 0 0 1 3 16.6V7.4z" fill="currentColor" />
        <rect x="3" y="4.2" width="18" height="15.6" rx="3.2" {...STROKE} />
      </>
    ) : (
      <>
        <rect x="3.2" y="4.4" width="17.6" height="15.2" rx="3" {...STROKE} />
        <path d="M9 4.6v14.8" {...STROKE} />
      </>
    ),

  // 44. System Arsenal — Modular precision toolkit box
  'system/arsenal': (active) =>
    active ? (
      <>
        <path d="M8.5 6.8V5.2A1.7 1.7 0 0 1 10.2 3.5h3.6a1.7 1.7 0 0 1 1.7 1.7v1.6" {...STROKE} strokeWidth={1.7} />
        <rect x="3.2" y="6.8" width="17.6" height="13.2" rx="3" fill="currentColor" opacity={0.35} />
        <path d="M3.2 12.2h17.6v4.8a3 3 0 0 1-3 3H6.2a3 3 0 0 1-3-3v-4.8z" fill="currentColor" />
        <path d="M10.2 12.2h3.6" stroke="var(--bg-canvas)" strokeWidth={2} strokeLinecap="round" />
      </>
    ) : (
      <>
        <path d="M8.6 7V5.4A1.6 1.6 0 0 1 10.2 3.8h3.6a1.6 1.6 0 0 1 1.6 1.6V7" {...STROKE} />
        <rect x="3.4" y="7" width="17.2" height="12.8" rx="2.8" {...STROKE} />
        <path d="M3.6 12.2h16.8M10.4 12.2v1.6h3.2v-1.6" {...STROKE} />
      </>
    ),

  // 45. MCP Bridge — Bidirectional local bridge link (:8001)
  'system/mcp-bridge': (active) =>
    active ? (
      <>
        <rect x="3" y="7.5" width="6.2" height="9" rx="2.2" fill="currentColor" />
        <rect x="14.8" y="7.5" width="6.2" height="9" rx="2.2" fill="currentColor" opacity={0.42} />
        <path d="M9.4 10.2h5.2M9.4 13.8h5.2" {...STROKE} strokeWidth={1.9} />
      </>
    ) : (
      <>
        <rect x="3.2" y="7.6" width="6" height="8.8" rx="2" {...STROKE} />
        <rect x="14.8" y="7.6" width="6" height="8.8" rx="2" {...STROKE} />
        <path d="M9.2 10.2h5.6M9.2 13.8h5.6" {...STROKE} />
      </>
    ),

  // 46. Skill Gateway — Precision gate with active channel
  'system/skill-gateway': (active) =>
    active ? (
      <>
        <path d="M5 19.5V8.5a7 7 0 0 1 14 0v11" {...STROKE} strokeWidth={1.9} opacity={0.45} />
        <path d="M8.8 19.5V11a3.2 3.2 0 0 1 6.4 0v8.5H8.8z" fill="currentColor" />
      </>
    ) : (
      <>
        <path d="M5 19.5V8.8a7 7 0 0 1 14 0v10.7" {...STROKE} />
        <path d="M9 19.5v-8.2a3 3 0 0 1 6 0v8.2M3.6 19.5h16.8" {...STROKE} />
      </>
    ),

  // 47. SSE Stream — Live real-time event lines
  'system/sse-stream': (active) =>
    active ? (
      <>
        <circle cx="5.2" cy="7.2" r="2" fill="currentColor" />
        <circle cx="5.2" cy="12" r="2" fill="currentColor" opacity={0.65} />
        <circle cx="5.2" cy="16.8" r="2" fill="currentColor" opacity={0.35} />
        <path d="M9.8 7.2h10.8M9.8 12h8.2M9.8 16.8h6" {...STROKE} strokeWidth={1.9} />
      </>
    ) : (
      <>
        <circle cx="5.2" cy="7.2" r="1.6" {...STROKE} />
        <circle cx="5.2" cy="12" r="1.6" {...STROKE} opacity={0.75} />
        <circle cx="5.2" cy="16.8" r="1.6" {...STROKE} opacity={0.55} />
        <path d="M9.6 7.2h10.8M9.6 12h8.2M9.6 16.8h5.8" {...STROKE} />
      </>
    ),

  // 48. DB & WAL — Persistent cylinder with write-ahead tick
  'system/db-wal': (active) =>
    active ? (
      <>
        <ellipse cx="10.5" cy="6.4" rx="6.4" ry="2.6" fill="currentColor" />
        <path d="M4.1 6.4v10.6c0 1.5 2.9 2.6 6.4 2.6 1 0 2-.1 2.9-.3" fill="currentColor" opacity={0.35} />
        <path d="M4.1 6.4v10.6c0 1.5 2.9 2.6 6.4 2.6" {...STROKE} />
        <path d="M16.9 6.4v5.2" {...STROKE} />
        <circle cx="17.2" cy="16.4" r="3.4" fill="currentColor" />
        <path d="M15.8 16.4l1 1 2-2" stroke="var(--bg-canvas)" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      </>
    ) : (
      <>
        <ellipse cx="10.5" cy="6.4" rx="6.3" ry="2.5" {...STROKE} />
        <path d="M4.2 6.4v10.6c0 1.4 2.8 2.5 6.3 2.5.8 0 1.6-.1 2.3-.2M16.8 6.4v5.4" {...STROKE} />
        <path d="M4.2 11.4c0 1.4 2.8 2.5 6.3 2.5" {...STROKE} opacity={0.65} />
        <path d="M15.5 16.5l1.3 1.3 2.6-2.7" {...STROKE} />
      </>
    ),

  // 49. Quota Saver — Calibrated circular budget gauge
  'system/quota-saver': (active) =>
    active ? (
      <>
        <path d="M5.2 17.2a8.4 8.4 0 1 1 13.6 0" {...STROKE} strokeWidth={1.9} opacity={0.35} />
        <path d="M5.2 17.2A8.4 8.4 0 0 1 15 4.4" {...STROKE} strokeWidth={2.2} />
        <path d="M12 13.4l3.6-4.2" {...STROKE} strokeWidth={2} />
        <circle cx="12" cy="13.4" r="2" fill="currentColor" />
      </>
    ) : (
      <>
        <path d="M5.4 17.2a8.2 8.2 0 1 1 13.2 0" {...STROKE} />
        <path d="M12 13.4l3.5-4.1" {...STROKE} />
        <circle cx="12" cy="13.4" r="1.6" {...STROKE} />
      </>
    ),

  // 50. Appearance — 5-Axis visual balance half-moon dial
  'system/appearance': (active) =>
    active ? (
      <>
        <circle cx="12" cy="12" r="8.8" fill="currentColor" opacity={0.22} />
        <path d="M12 3.2a8.8 8.8 0 0 1 0 17.6V3.2z" fill="currentColor" />
        <circle cx="12" cy="12" r="8.8" {...STROKE} strokeWidth={1.7} />
      </>
    ) : (
      <>
        <circle cx="12" cy="12" r="8.6" {...STROKE} />
        <path d="M12 3.6v16.8M12 7.2a4.8 4.8 0 0 1 0 9.6" {...STROKE} opacity={0.7} />
      </>
    ),
};
