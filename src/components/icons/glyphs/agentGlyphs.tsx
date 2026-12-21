import React from 'react';
import type { RSCustomIconName } from '../rsIconTypes';

export type GlyphRenderer = (active: boolean) => React.ReactNode;

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

/**
 * Namespace 1: agent/* (10 SF-compatible RON-SHO Agent Glyphs)
 * 24x24 grid, 2px optical padding, regular (1.6px round stroke) vs active (solid/duotone 0.38).
 */
export const AGENT_GLYPHS: Partial<Record<RSCustomIconName, GlyphRenderer>> = {
  // 01. Atlas — Team Lead (3-silhouette hierarchy with lead check emblem)
  'agent/atlas': (active) =>
    active ? (
      <>
        <circle cx="6.2" cy="9.2" r="2.1" fill="currentColor" opacity={0.38} />
        <path d="M2.6 16.5c.3-2 1.8-3.3 3.8-3.3.5 0 1 .1 1.4.3" fill="currentColor" opacity={0.38} />
        <circle cx="17.8" cy="9.2" r="2.1" fill="currentColor" opacity={0.38} />
        <path d="M21.4 16.5c-.3-2-1.8-3.3-3.8-3.3-.5 0-1 .1-1.4.3" fill="currentColor" opacity={0.38} />
        <circle cx="12" cy="7.8" r="2.7" fill="currentColor" />
        <path d="M7.4 16.2c.5-2.4 2.3-3.9 4.6-3.9s4.1 1.5 4.6 3.9" {...STROKE} strokeWidth={1.8} />
        <circle cx="12" cy="17.2" r="3.1" fill="currentColor" opacity={0.38} />
        <path d="M10.7 17.2l.9.9 1.8-1.9" {...STROKE} strokeWidth={1.6} />
      </>
    ) : (
      <>
        <circle cx="12" cy="7.8" r="2.5" {...STROKE} />
        <circle cx="6.2" cy="9.5" r="1.8" {...STROKE} opacity={0.7} />
        <circle cx="17.8" cy="9.5" r="1.8" {...STROKE} opacity={0.7} />
        <path d="M3 16.2c.4-1.7 1.6-2.7 3.2-2.7" {...STROKE} opacity={0.7} />
        <path d="M21 16.2c-.4-1.7-1.6-2.7-3.2-2.7" {...STROKE} opacity={0.7} />
        <path d="M7.6 15.8c.6-2.1 2.2-3.3 4.4-3.3s3.8 1.2 4.4 3.3" {...STROKE} />
        <path d="M10.5 17.5l1.1 1.1 2.1-2.2" {...STROKE} />
      </>
    ),

  // 02. Thủ vệ Bin — Guardian Hexagon (nested hexagonal shield duotone)
  'agent/bin-guardian': (active) =>
    active ? (
      <>
        <path
          d="M12 2.6l7.2 3.8v5.5c0 4.6-3 7.8-7.2 9.5-4.2-1.7-7.2-4.9-7.2-9.5V6.4L12 2.6z"
          fill="currentColor"
          opacity={0.38}
        />
        <path
          d="M12 2.6l7.2 3.8v5.5c0 4.6-3 7.8-7.2 9.5-4.2-1.7-7.2-4.9-7.2-9.5V6.4L12 2.6z"
          {...STROKE}
          strokeWidth={1.6}
        />
        <path
          d="M12 6.8l3.7 2v2.9c0 2.4-1.5 4.1-3.7 5-2.2-.9-3.7-2.6-3.7-5V8.8l3.7-2z"
          fill="currentColor"
        />
      </>
    ) : (
      <>
        <path
          d="M12 2.8l7 3.7v5.3c0 4.4-2.9 7.5-7 9.2-4.1-1.7-7-4.8-7-9.2V6.5l7-3.7z"
          {...STROKE}
        />
        <path
          d="M12 7l3.6 1.9v2.7c0 2.3-1.5 3.9-3.6 4.8-2.1-.9-3.6-2.5-3.6-4.8V8.9L12 7z"
          {...STROKE}
        />
      </>
    ),

  // 03. Forge — Builder Anvil (`</>` code chevron above craft anvil)
  'agent/forge': (active) =>
    active ? (
      <>
        <path d="M9 5.5L6.8 7.6 9 9.7M15 5.5l2.2 2.1L15 9.7M12.7 4.8l-1.4 5.6" {...STROKE} opacity={0.8} />
        <path
          d="M4.2 12.6h13.4c.7 0 1.4.4 1.8 1l.8 1.2h-2.8c-.7 0-1.3.5-1.5 1.2l-.4 1.6h2.2c.5 0 .9.4.9.9v.7H5.4v-.7c0-.5.4-.9.9-.9h2.2l-.4-1.6c-.2-.7-.8-1.2-1.5-1.2h-.3c-1.4 0-2.5-1-2.7-2.2h.6z"
          fill="currentColor"
        />
      </>
    ) : (
      <>
        <path d="M9 5.5L6.8 7.5 9 9.5M15 5.5l2.2 2-2.2 2M12.6 5l-1.2 5" {...STROKE} />
        <path
          d="M4.4 12.8h13.5l1.6 2h-3.1l-.6 3.2h2.2v1.4H6V18h2.2l-.6-3.2H6.4a2.4 2.4 0 0 1-2-2z"
          {...STROKE}
        />
      </>
    ),

  // 04. Pulse — Signal Waves (central beacon with symmetrical dual arcs)
  'agent/pulse': (active) =>
    active ? (
      <>
        <circle cx="12" cy="11.2" r="2.2" fill="currentColor" />
        <path d="M12 13.4v6.2" {...STROKE} strokeWidth={2} />
        <path d="M8.6 7.8a4.8 4.8 0 0 0 0 6.8M15.4 7.8a4.8 4.8 0 0 1 0 6.8" {...STROKE} strokeWidth={1.7} />
        <path d="M5.7 5.2a8.5 8.5 0 0 0 0 12M18.3 5.2a8.5 8.5 0 0 1 0 12" {...STROKE} strokeWidth={1.6} opacity={0.45} />
      </>
    ) : (
      <>
        <circle cx="12" cy="11.2" r="1.8" {...STROKE} />
        <path d="M12 13.1v6.3" {...STROKE} />
        <path d="M8.7 8a4.6 4.6 0 0 0 0 6.4M15.3 8a4.6 4.6 0 0 1 0 6.4" {...STROKE} />
        <path d="M5.9 5.5a8.2 8.2 0 0 0 0 11.4M18.1 5.5a8.2 8.2 0 0 1 0 11.4" {...STROKE} opacity={0.65} />
      </>
    ),

  // 05. Scout — Compass Lens (bezel circle with angled solid compass needle)
  'agent/scout': (active) =>
    active ? (
      <>
        <circle cx="12" cy="12" r="9" fill="currentColor" opacity={0.22} />
        <circle cx="12" cy="12" r="9" {...STROKE} strokeWidth={1.8} />
        <path d="M15.6 8.4l-1.9 5.3-5.3 1.9 1.9-5.3 5.3-1.9z" fill="currentColor" />
        <circle cx="12" cy="12" r="1.1" fill="var(--bg-canvas)" />
      </>
    ) : (
      <>
        <circle cx="12" cy="12" r="9" {...STROKE} />
        <path d="M15.4 8.6l-1.8 5-5 1.8 1.8-5 5-1.8z" {...STROKE} />
        <circle cx="12" cy="12" r="0.8" fill="currentColor" />
      </>
    ),

  // 06. Verifier — Independent Auditor (ocular ring with check lens)
  'agent/verifier': (active) =>
    active ? (
      <>
        <circle cx="12" cy="12" r="8.5" fill="currentColor" opacity={0.24} />
        <circle cx="12" cy="12" r="8.5" {...STROKE} strokeWidth={1.7} />
        <path d="M8.6 12.2l2.3 2.3 4.6-4.8" {...STROKE} strokeWidth={2} />
      </>
    ) : (
      <>
        <circle cx="12" cy="12" r="8.5" {...STROKE} />
        <path d="M8.8 12.2l2.2 2.2 4.3-4.6" {...STROKE} />
        <path d="M12 2.2v1.6M12 20.2v1.6M2.2 12h1.6M20.2 12h1.6" {...STROKE} opacity={0.55} />
      </>
    ),

  // 07. Squad — Multi-Agent Formation (paired rounded busts)
  'agent/squad': (active) =>
    active ? (
      <>
        <circle cx="9" cy="8.5" r="2.6" fill="currentColor" />
        <path d="M3.6 18.6c.4-2.8 2.4-4.6 5.4-4.6s5 1.8 5.4 4.6H3.6z" fill="currentColor" />
        <circle cx="16.4" cy="9.6" r="2.2" fill="currentColor" opacity={0.42} />
        <path d="M15 14.5c2.5.1 4.5 1.6 5.2 4.1h-4.3" fill="currentColor" opacity={0.42} />
      </>
    ) : (
      <>
        <circle cx="9" cy="8.5" r="2.5" {...STROKE} />
        <path d="M3.8 18.5c.5-2.6 2.4-4.2 5.2-4.2s4.7 1.6 5.2 4.2" {...STROKE} />
        <circle cx="16.2" cy="9.6" r="2" {...STROKE} opacity={0.7} />
        <path d="M15.8 14.4c2.1.3 3.7 1.7 4.4 4.1" {...STROKE} opacity={0.7} />
      </>
    ),

  // 08. Specialist Slot — Extensible Agent #06..#N template squircle
  'agent/specialist-slot': (active) =>
    active ? (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="currentColor" opacity={0.28} />
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" {...STROKE} strokeWidth={1.7} />
        <path d="M12 8.2v7.6M8.2 12h7.6" {...STROKE} strokeWidth={2} />
      </>
    ) : (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" {...STROKE} strokeDasharray="3.2 2.4" />
        <path d="M12 8.5v7M8.5 12h7" {...STROKE} />
      </>
    ),

  // 09. Handover — Context relay between two agents
  'agent/handover': (active) =>
    active ? (
      <>
        <circle cx="6.2" cy="8.2" r="2.5" fill="currentColor" />
        <circle cx="17.8" cy="15.8" r="2.5" fill="currentColor" opacity={0.45} />
        <path d="M10.2 8.2h6.3m0 0l-2-2m2 2l-2 2" {...STROKE} strokeWidth={1.8} />
        <path d="M13.8 15.8H7.5m0 0l2-2m-2 2l2 2" {...STROKE} strokeWidth={1.8} opacity={0.7} />
      </>
    ) : (
      <>
        <circle cx="6.2" cy="8.2" r="2.2" {...STROKE} />
        <circle cx="17.8" cy="15.8" r="2.2" {...STROKE} />
        <path d="M10.2 8.2h6.2m0 0l-2-2m2 2l-2 2" {...STROKE} />
        <path d="M13.8 15.8H7.6m0 0l2-2m-2 2l2 2" {...STROKE} />
      </>
    ),

  // 10. Presence Live — Active on-duty agent beacon
  'agent/presence-live': (active) =>
    active ? (
      <>
        <circle cx="12" cy="12" r="8.5" fill="currentColor" opacity={0.22} />
        <circle cx="12" cy="12" r="4.5" fill="currentColor" />
        <circle cx="12" cy="12" r="8.5" {...STROKE} strokeWidth={1.5} opacity={0.55} />
      </>
    ) : (
      <>
        <circle cx="12" cy="12" r="8.2" {...STROKE} opacity={0.55} />
        <circle cx="12" cy="12" r="4" {...STROKE} />
        <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      </>
    ),
};
