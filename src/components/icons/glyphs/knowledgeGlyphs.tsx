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
 * Namespace 4: knowledge/* (10 SF-compatible RON-SHO Knowledge & Memory Glyphs)
 */
export const KNOWLEDGE_GLYPHS: Partial<Record<RSCustomIconName, GlyphRenderer>> = {
  // 31. Memory Vault — Stacked duotone cylinder vault
  'knowledge/memory-vault': (active) =>
    active ? (
      <>
        <ellipse cx="12" cy="6.2" rx="7.2" ry="2.8" fill="currentColor" />
        <ellipse cx="12" cy="6.2" rx="2.6" ry="0.9" fill="var(--bg-canvas)" />
        <path d="M4.8 9.2c0 1.6 3.2 2.8 7.2 2.8s7.2-1.2 7.2-2.8v2.7c0 1.6-3.2 2.8-7.2 2.8s-7.2-1.2-7.2-2.8V9.2z" fill="currentColor" opacity={0.48} />
        <path d="M4.8 14.3c0 1.6 3.2 2.8 7.2 2.8s7.2-1.2 7.2-2.8V17c0 1.6-3.2 2.8-7.2 2.8S4.8 18.6 4.8 17v-2.7z" fill="currentColor" opacity={0.32} />
      </>
    ) : (
      <>
        <ellipse cx="12" cy="6.2" rx="7" ry="2.7" {...STROKE} />
        <path d="M5 6.2v11.6c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7V6.2" {...STROKE} />
        <path d="M5 10.2c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7M5 14.2c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7" {...STROKE} opacity={0.7} />
      </>
    ),

  // 32. Chat Truth — Verified conversation bubble with check
  'knowledge/chat-truth': (active) =>
    active ? (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8.8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.3a.6.6 0 0 1-1-.48V16.8A2.5 2.5 0 0 1 4 14.3V5.5z" fill="currentColor" opacity={0.34} />
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8.8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.3a.6.6 0 0 1-1-.48V16.8A2.5 2.5 0 0 1 4 14.3V5.5z" {...STROKE} />
        <path d="M8.8 10.1l2.1 2.1 4.4-4.4" {...STROKE} strokeWidth={1.9} />
      </>
    ) : (
      <>
        <path d="M4.2 5.6A2.4 2.4 0 0 1 6.6 3.2h10.8a2.4 2.4 0 0 1 2.4 2.4v8.4a2.4 2.4 0 0 1-2.4 2.4H10l-4 3.1v-3.1a2.4 2.4 0 0 1-1.8-2.3V5.6z" {...STROKE} />
        <path d="M9 10l2 2 4-4" {...STROKE} />
      </>
    ),

  // 33. Notebook — 5-Layer Note & Soul spine book
  'knowledge/notebook': (active) =>
    active ? (
      <>
        <rect x="4.5" y="3" width="15" height="18" rx="3" fill="currentColor" opacity={0.3} />
        <path d="M7.5 3h9A3 3 0 0 1 19.5 6v12a3 3 0 0 1-3 3h-9V3z" fill="currentColor" opacity={0.2} />
        <rect x="4.5" y="3" width="15" height="18" rx="3" {...STROKE} />
        <path d="M8.2 3.4v17.2M11.2 8.2h5.2M11.2 12h4" {...STROKE} strokeWidth={1.7} />
      </>
    ) : (
      <>
        <rect x="4.6" y="3.2" width="14.8" height="17.6" rx="2.8" {...STROKE} />
        <path d="M8.2 3.4v17.2M11.2 8.4h5M11.2 12.2h3.8" {...STROKE} />
      </>
    ),

  // 34. Living Graph — C4 Living Architecture hub & satellites
  'knowledge/living-graph': (active) =>
    active ? (
      <>
        <path d="M12 12L6.5 6.8M12 12l5.8-4.5M12 12l5.2 5.8M12 12l-5.5 5.2" {...STROKE} opacity={0.42} />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
        <circle cx="6.2" cy="6.5" r="2" fill="currentColor" opacity={0.55} />
        <circle cx="18" cy="7.2" r="2" fill="currentColor" opacity={0.55} />
        <circle cx="17.4" cy="18" r="2" fill="currentColor" opacity={0.55} />
        <circle cx="6.4" cy="17.4" r="2" fill="currentColor" opacity={0.55} />
      </>
    ) : (
      <>
        <path d="M9.8 9.8L7.4 7.6M14.2 10.2l2.4-2M14 14.2l2.2 2.4M9.8 14.1l-2.2 2.2" {...STROKE} opacity={0.7} />
        <circle cx="12" cy="12" r="2.7" {...STROKE} />
        <circle cx="6.2" cy="6.5" r="1.7" {...STROKE} />
        <circle cx="18" cy="7.2" r="1.7" {...STROKE} />
        <circle cx="17.4" cy="18" r="1.7" {...STROKE} />
        <circle cx="6.4" cy="17.4" r="1.7" {...STROKE} />
      </>
    ),

  // 35. Asset Registry — Stacked AssetOS drawers
  'knowledge/asset-registry': (active) =>
    active ? (
      <>
        <rect x="3.5" y="3.5" width="17" height="7.5" rx="2.2" fill="currentColor" />
        <rect x="3.5" y="13" width="17" height="7.5" rx="2.2" fill="currentColor" opacity={0.4} />
        <path d="M9.5 7.2h5" stroke="var(--bg-canvas)" strokeWidth={1.8} strokeLinecap="round" />
        <path d="M9.5 16.8h5" {...STROKE} strokeWidth={1.8} />
      </>
    ) : (
      <>
        <rect x="3.6" y="3.6" width="16.8" height="7.4" rx="2" {...STROKE} />
        <rect x="3.6" y="13" width="16.8" height="7.4" rx="2" {...STROKE} />
        <path d="M9.6 7.3h4.8M9.6 16.7h4.8" {...STROKE} />
      </>
    ),

  // 36. Report Studio — Executive publishing sheet with mini bars
  'knowledge/report-studio': (active) =>
    active ? (
      <>
        <rect x="4.5" y="3" width="15" height="18" rx="3" fill="currentColor" opacity={0.28} />
        <rect x="4.5" y="3" width="15" height="18" rx="3" {...STROKE} />
        <path d="M8.5 16v-3.5M12 16v-6M15.5 16v-4.5M8.5 7.2h7" {...STROKE} strokeWidth={1.85} />
      </>
    ) : (
      <>
        <rect x="4.6" y="3.2" width="14.8" height="17.6" rx="2.8" {...STROKE} />
        <path d="M8.5 16v-3.2M12 16v-5.6M15.5 16v-4.2M8.5 7.4h7" {...STROKE} />
      </>
    ),

  // 37. Citation Source — Verified SSOT quote badge
  'knowledge/citation-source': (active) =>
    active ? (
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="3.4" fill="currentColor" opacity={0.28} />
        <rect x="3.5" y="4.5" width="17" height="15" rx="3.4" {...STROKE} />
        <path d="M7.8 9.2h8.4M7.8 12.6h5.6M7.8 16h3.8" {...STROKE} strokeWidth={1.8} />
      </>
    ) : (
      <>
        <rect x="3.6" y="4.6" width="16.8" height="14.8" rx="3.2" {...STROKE} />
        <path d="M7.8 9.2h8.4M7.8 12.6h5.6M7.8 16h3.8" {...STROKE} />
      </>
    ),

  // 38. Decision Log — Sovereign decision stamp book
  'knowledge/decision-log': (active) =>
    active ? (
      <>
        <rect x="4.5" y="3.2" width="15" height="17.6" rx="3" fill="currentColor" opacity={0.28} />
        <rect x="4.5" y="3.2" width="15" height="17.6" rx="3" {...STROKE} />
        <circle cx="12" cy="10.2" r="2.8" fill="currentColor" />
        <path d="M8.5 16.4h7" {...STROKE} strokeWidth={1.8} />
      </>
    ) : (
      <>
        <rect x="4.6" y="3.2" width="14.8" height="17.6" rx="2.8" {...STROKE} />
        <circle cx="12" cy="10.2" r="2.6" {...STROKE} />
        <path d="M8.6 16.4h6.8" {...STROKE} />
      </>
    ),

  // 39. Archive Cold — Immutable cold-storage box
  'knowledge/archive-cold': (active) =>
    active ? (
      <>
        <rect x="3" y="4.5" width="18" height="4.2" rx="1.6" fill="currentColor" />
        <path d="M4.5 9.2h15v8.3a2.5 2.5 0 0 1-2.5 2.5H7a2.5 2.5 0 0 1-2.5-2.5V9.2z" fill="currentColor" opacity={0.35} />
        <path d="M9.6 13.8h4.8" {...STROKE} strokeWidth={1.9} />
      </>
    ) : (
      <>
        <rect x="3.2" y="4.5" width="17.6" height="4.2" rx="1.5" {...STROKE} />
        <path d="M4.8 8.7v8.8a2.3 2.3 0 0 0 2.3 2.3h9.8a2.3 2.3 0 0 0 2.3-2.3V8.7M9.6 13.8h4.8" {...STROKE} />
      </>
    ),

  // 40. Search Deep — Deep semantic magnifying lens with focal core
  'knowledge/search-deep': (active) =>
    active ? (
      <>
        <circle cx="10.8" cy="10.8" r="6.8" fill="currentColor" opacity={0.28} />
        <circle cx="10.8" cy="10.8" r="6.8" {...STROKE} strokeWidth={1.8} />
        <circle cx="10.8" cy="10.8" r="2.2" fill="currentColor" />
        <path d="M16 16l4.2 4.2" {...STROKE} strokeWidth={2.1} />
      </>
    ) : (
      <>
        <circle cx="10.8" cy="10.8" r="6.6" {...STROKE} />
        <circle cx="10.8" cy="10.8" r="2" {...STROKE} opacity={0.65} />
        <path d="M15.8 15.8L20 20" {...STROKE} />
      </>
    ),
};
