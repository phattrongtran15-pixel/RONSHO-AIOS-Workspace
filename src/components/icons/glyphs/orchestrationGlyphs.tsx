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
 * Namespace 2: orchestration/* (10 SF-compatible RON-SHO Orchestration Glyphs)
 */
export const ORCHESTRATION_GLYPHS: Partial<Record<RSCustomIconName, GlyphRenderer>> = {
  // 11. Smart Route — Intersecting dual-lane routing arrows (replaces cheesy Sparkles)
  'orchestration/smart-route': (active) =>
    active ? (
      <>
        <path d="M4 16.5h2.6c1.9 0 3.2-1.1 4.4-3.3l1.8-3.4c1.2-2.2 2.5-3.3 4.4-3.3H20" {...STROKE} strokeWidth={2} />
        <path d="M17.4 4.2L20 6.5l-2.6 2.3" {...STROKE} strokeWidth={2} />
        <path d="M4 7.5h2.6c1.5 0 2.6.7 3.6 2.2M13.6 14.3c1 1.5 2.1 2.2 3.6 2.2H20" {...STROKE} strokeWidth={1.9} opacity={0.45} />
        <path d="M17.4 14.2L20 16.5l-2.6 2.3" {...STROKE} strokeWidth={1.9} opacity={0.45} />
      </>
    ) : (
      <>
        <path d="M4 16.5h2.5c1.9 0 3.2-1.1 4.4-3.3l1.9-3.4c1.2-2.2 2.5-3.3 4.4-3.3H20" {...STROKE} />
        <path d="M17.6 4.3L20 6.5l-2.4 2.2" {...STROKE} />
        <path d="M4 7.5h2.5c1.5 0 2.6.7 3.6 2.2M13.8 14.3c1 1.5 2.1 2.2 3.6 2.2H20" {...STROKE} opacity={0.75} />
        <path d="M17.6 14.3L20 16.5l-2.4 2.2" {...STROKE} opacity={0.75} />
      </>
    ),

  // 12. Council 3 — 3 solid nodes connected by continuous consensus ring
  'orchestration/council-3': (active) =>
    active ? (
      <>
        <circle cx="12" cy="12.5" r="6.2" {...STROKE} strokeWidth={1.7} opacity={0.38} />
        <circle cx="12" cy="6.2" r="2.5" fill="currentColor" />
        <circle cx="6.7" cy="16.2" r="2.5" fill="currentColor" />
        <circle cx="17.3" cy="16.2" r="2.5" fill="currentColor" />
      </>
    ) : (
      <>
        <path d="M9.6 7.4A6.2 6.2 0 0 0 6.4 13.7M14.4 7.4a6.2 6.2 0 0 1 3.2 6.3M9.3 17.8a6.2 6.2 0 0 0 5.4 0" {...STROKE} opacity={0.65} />
        <circle cx="12" cy="6.2" r="2.2" {...STROKE} />
        <circle cx="6.8" cy="16.2" r="2.2" {...STROKE} />
        <circle cx="17.2" cy="16.2" r="2.2" {...STROKE} />
      </>
    ),

  // 13. Council 5 — Pentagonal 5-agent strategic ring
  'orchestration/council-5': (active) =>
    active ? (
      <>
        <circle cx="12" cy="12" r="7.2" {...STROKE} strokeWidth={1.5} opacity={0.35} />
        <circle cx="12" cy="4.8" r="2" fill="currentColor" />
        <circle cx="18.8" cy="9.8" r="2" fill="currentColor" />
        <circle cx="16.2" cy="17.8" r="2" fill="currentColor" />
        <circle cx="7.8" cy="17.8" r="2" fill="currentColor" />
        <circle cx="5.2" cy="9.8" r="2" fill="currentColor" />
      </>
    ) : (
      <>
        <circle cx="12" cy="12" r="7.2" {...STROKE} opacity={0.45} />
        <circle cx="12" cy="4.8" r="1.7" {...STROKE} />
        <circle cx="18.8" cy="9.8" r="1.7" {...STROKE} />
        <circle cx="16.2" cy="17.8" r="1.7" {...STROKE} />
        <circle cx="7.8" cy="17.8" r="1.7" {...STROKE} />
        <circle cx="5.2" cy="9.8" r="1.7" {...STROKE} />
      </>
    ),

  // 14. Pipeline — S-curve connecting 3 squircle nodes
  'orchestration/pipeline': (active) =>
    active ? (
      <>
        <path
          d="M9.5 6.5h6.3a2.7 2.7 0 0 1 0 5.4H8.2a2.7 2.7 0 0 0 0 5.4h6.3"
          {...STROKE}
          strokeWidth={1.7}
          opacity={0.45}
        />
        <rect x="4" y="4.5" width="5.5" height="4" rx="1.3" fill="currentColor" />
        <rect x="9.3" y="10" width="5.4" height="4" rx="1.3" fill="currentColor" />
        <rect x="14.5" y="15.5" width="5.5" height="4" rx="1.3" fill="currentColor" />
      </>
    ) : (
      <>
        <path
          d="M9.5 6.5h6.3a2.7 2.7 0 0 1 0 5.4H8.2a2.7 2.7 0 0 0 0 5.4h6.3"
          {...STROKE}
          opacity={0.7}
        />
        <rect x="4" y="4.7" width="5.2" height="3.6" rx="1.2" {...STROKE} />
        <rect x="9.4" y="10.2" width="5.2" height="3.6" rx="1.2" {...STROKE} />
        <rect x="14.8" y="15.7" width="5.2" height="3.6" rx="1.2" {...STROKE} />
      </>
    ),

  // 15. A2A Envelope — Agent-to-Agent protocol envelope
  'orchestration/a2a-envelope': (active) =>
    active ? (
      <>
        <rect x="3" y="5.5" width="18" height="13" rx="3" fill="currentColor" opacity={0.32} />
        <rect x="3" y="5.5" width="18" height="13" rx="3" {...STROKE} strokeWidth={1.7} />
        <path d="M4.5 7.2L12 12.6l7.5-5.4" {...STROKE} strokeWidth={1.8} />
      </>
    ) : (
      <>
        <rect x="3" y="5.5" width="18" height="13" rx="3" {...STROKE} />
        <path d="M4.5 7.4L12 12.5l7.5-5.1" {...STROKE} />
      </>
    ),

  // 16. Subagent Fork — Parallel branch execution
  'orchestration/subagent-fork': (active) =>
    active ? (
      <>
        <path d="M7.5 8v8M7.5 12h4.2c2.5 0 4.3-1.6 4.8-4" {...STROKE} strokeWidth={1.8} opacity={0.5} />
        <circle cx="7.5" cy="5.8" r="2.2" fill="currentColor" />
        <circle cx="16.5" cy="5.8" r="2.2" fill="currentColor" />
        <circle cx="7.5" cy="18.2" r="2.2" fill="currentColor" />
      </>
    ) : (
      <>
        <path d="M7.5 8v8M7.5 12h4c2.4 0 4.3-1.6 4.9-4" {...STROKE} />
        <circle cx="7.5" cy="5.8" r="2" {...STROKE} />
        <circle cx="16.5" cy="5.8" r="2" {...STROKE} />
        <circle cx="7.5" cy="18.2" r="2" {...STROKE} />
      </>
    ),

  // 17. Rolling Wave — Continuous rolling stream waves
  'orchestration/rolling-wave': (active) =>
    active ? (
      <>
        <path d="M3.2 9.2c2-2 4.2-2 6.2 0s4.2 2 6.2 0c1.4-1.4 3-1.8 5.2-.7" {...STROKE} strokeWidth={2} />
        <path d="M3.2 14.8c2-2 4.2-2 6.2 0s4.2 2 6.2 0c1.4-1.4 3-1.8 5.2-.7" {...STROKE} strokeWidth={2} opacity={0.45} />
      </>
    ) : (
      <>
        <path d="M3.4 9.2c1.9-1.9 4.1-1.9 6 0s4.1 1.9 6 0c1.4-1.4 3.1-1.7 5.2-.6" {...STROKE} />
        <path d="M3.4 14.8c1.9-1.9 4.1-1.9 6 0s4.1 1.9 6 0c1.4-1.4 3.1-1.7 5.2-.6" {...STROKE} opacity={0.65} />
      </>
    ),

  // 18. DAG Graph — Acyclic dependency topology
  'orchestration/dag-graph': (active) =>
    active ? (
      <>
        <path d="M7.5 7.5l9 4.5-9 4.5M7.5 7.5v9" {...STROKE} strokeWidth={1.6} opacity={0.42} />
        <rect x="4" y="4.5" width="4.8" height="4.8" rx="1.4" fill="currentColor" />
        <rect x="4" y="14.7" width="4.8" height="4.8" rx="1.4" fill="currentColor" />
        <rect x="15.2" y="9.6" width="4.8" height="4.8" rx="1.4" fill="currentColor" />
      </>
    ) : (
      <>
        <path d="M8.8 7.5l6.4 3.7M8.8 16.5l6.4-3.7M6.4 9.3v5.4" {...STROKE} opacity={0.7} />
        <rect x="4" y="4.7" width="4.8" height="4.6" rx="1.3" {...STROKE} />
        <rect x="4" y="14.7" width="4.8" height="4.6" rx="1.3" {...STROKE} />
        <rect x="15.2" y="9.7" width="4.8" height="4.6" rx="1.3" {...STROKE} />
      </>
    ),

  // 19. DLQ Queue — Stacked message queue with deferred slot
  'orchestration/dlq-queue': (active) =>
    active ? (
      <>
        <rect x="3.5" y="5" width="17" height="3.6" rx="1.4" fill="currentColor" opacity={0.35} />
        <rect x="3.5" y="10.2" width="17" height="3.6" rx="1.4" fill="currentColor" opacity={0.65} />
        <rect x="3.5" y="15.4" width="17" height="3.6" rx="1.4" fill="currentColor" />
      </>
    ) : (
      <>
        <rect x="3.5" y="5.2" width="17" height="3.4" rx="1.3" {...STROKE} opacity={0.6} />
        <rect x="3.5" y="10.3" width="17" height="3.4" rx="1.3" {...STROKE} />
        <rect x="3.5" y="15.4" width="17" height="3.4" rx="1.3" {...STROKE} />
      </>
    ),

  // 20. FCFS Lock — Session RLock padlock
  'orchestration/fcfs-lock': (active) =>
    active ? (
      <>
        <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" {...STROKE} strokeWidth={1.8} />
        <rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor" />
        <circle cx="12" cy="15.4" r="1.3" fill="var(--bg-canvas)" />
      </>
    ) : (
      <>
        <path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7" {...STROKE} />
        <rect x="5.2" y="10.5" width="13.6" height="9.8" rx="2.8" {...STROKE} />
        <path d="M12 14.3v2.2" {...STROKE} />
      </>
    ),
};
