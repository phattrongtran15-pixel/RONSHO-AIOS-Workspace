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
 * Namespace 3: governance/* (10 SF-compatible RON-SHO Governance & Health Glyphs)
 */
export const GOVERNANCE_GLYPHS: Partial<Record<RSCustomIconName, GlyphRenderer>> = {
  // 21. GP-07 Shield — Solid Apple SF Shield Checkmark
  'governance/gp07-shield': (active) =>
    active ? (
      <>
        <path
          d="M12 2.6l7.5 3.1v5.6c0 4.9-3.2 8.4-7.5 10.1-4.3-1.7-7.5-5.2-7.5-10.1V5.7L12 2.6z"
          fill="currentColor"
        />
        <path
          d="M8.9 12.1l2.2 2.2 4.3-4.6"
          fill="none"
          stroke="var(--bg-canvas)"
          strokeWidth={2.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ) : (
      <>
        <path
          d="M12 2.8l7.3 3v5.4c0 4.7-3.1 8.1-7.3 9.8-4.2-1.7-7.3-5.1-7.3-9.8V5.8L12 2.8z"
          {...STROKE}
        />
        <path d="M9 12.1l2.1 2.1 4.1-4.4" {...STROKE} />
      </>
    ),

  // 22. Box Contract — Isometric Contract Cube with right-face contract lines
  'governance/box-contract': (active) =>
    active ? (
      <>
        <path d="M12 2.8l7.6 4.4L12 11.6 4.4 7.2 12 2.8z" fill="currentColor" opacity={0.38} />
        <path d="M4.4 7.2L12 11.6v9.4l-7.6-4.4V7.2z" fill="currentColor" />
        <path d="M19.6 7.2L12 11.6v9.4l7.6-4.4V7.2z" fill="currentColor" opacity={0.22} />
        <path d="M12 2.8l7.6 4.4v9.4L12 21l-7.6-4.4V7.2L12 2.8z" {...STROKE} strokeWidth={1.4} />
        <path d="M14.4 13l3-1.7M14.4 15.8l3-1.7" {...STROKE} strokeWidth={1.4} />
      </>
    ) : (
      <>
        <path d="M12 3l7.4 4.2v9.6L12 21l-7.4-4.2V7.2L12 3z" {...STROKE} />
        <path d="M4.6 7.2L12 11.5l7.4-4.3M12 11.5V21" {...STROKE} />
        <path d="M14.5 13.1l2.6-1.5M14.5 15.8l2.6-1.5" {...STROKE} opacity={0.7} />
      </>
    ),

  // 23. Eight Gate — Constitutional 8-Gate Octagonal Portal
  'governance/eight-gate': (active) =>
    active ? (
      <>
        <path d="M8.5 3h7l5.5 5.5v7L15.5 21h-7L3 15.5v-7L8.5 3z" fill="currentColor" opacity={0.26} />
        <path d="M8.5 3h7l5.5 5.5v7L15.5 21h-7L3 15.5v-7L8.5 3z" {...STROKE} strokeWidth={1.7} />
        <rect x="9" y="8.5" width="6" height="7" rx="1.6" fill="currentColor" />
      </>
    ) : (
      <>
        <path d="M8.5 3.2h7l5.3 5.3v7l-5.3 5.3h-7l-5.3-5.3v-7l5.3-5.3z" {...STROKE} />
        <rect x="9.2" y="8.6" width="5.6" height="6.8" rx="1.4" {...STROKE} />
      </>
    ),

  // 24. Heartbeat — Crisp Pulse Waveform
  'governance/heartbeat': (active) => (
    <path
      d="M2.6 12h3.4l1.9-4.2 2.4 9.4 2.8-12 2.4 9.2 1.8-2.4h4.1"
      {...STROKE}
      strokeWidth={active ? 2 : 1.65}
    />
  ),

  // 25. Drift Alert — Split baseline & offset SHA delta
  'governance/drift-alert': (active) =>
    active ? (
      <>
        <rect x="3.5" y="5" width="11" height="11" rx="2.6" fill="currentColor" opacity={0.35} />
        <rect x="9.5" y="8" width="11" height="11" rx="2.6" fill="currentColor" />
      </>
    ) : (
      <>
        <rect x="3.8" y="5.2" width="10.6" height="10.6" rx="2.4" {...STROKE} opacity={0.6} />
        <rect x="9.6" y="8.2" width="10.6" height="10.6" rx="2.4" {...STROKE} />
      </>
    ),

  // 26. Incident — Calm geometric exclamation ring
  'governance/incident': (active) =>
    active ? (
      <>
        <circle cx="12" cy="12" r="9" fill="currentColor" />
        <path d="M12 7.6v5.2" stroke="var(--bg-canvas)" strokeWidth={2.1} strokeLinecap="round" />
        <circle cx="12" cy="16.1" r="1.2" fill="var(--bg-canvas)" />
      </>
    ) : (
      <>
        <circle cx="12" cy="12" r="8.8" {...STROKE} />
        <path d="M12 7.8v5" {...STROKE} />
        <circle cx="12" cy="16" r="0.9" fill="currentColor" />
      </>
    ),

  // 27. Evidence Receipt — Verified audit slip with seal
  'governance/evidence-receipt': (active) =>
    active ? (
      <>
        <path
          d="M5.5 3.4h13a1.5 1.5 0 0 1 1.5 1.5v15.4l-2.6-1.6-2.7 1.6-2.7-1.6-2.7 1.6-2.6-1.6-1.2.7V4.9a1.5 1.5 0 0 1 1.5-1.5z"
          fill="currentColor"
          opacity={0.3}
        />
        <path
          d="M5.5 3.4h13a1.5 1.5 0 0 1 1.5 1.5v15.4l-2.6-1.6-2.7 1.6-2.7-1.6-2.7 1.6-2.6-1.6-1.2.7V4.9a1.5 1.5 0 0 1 1.5-1.5z"
          {...STROKE}
        />
        <path d="M9 10.6l2 2 4.2-4.2" {...STROKE} strokeWidth={1.9} />
        <path d="M8.8 15.2h6.4" {...STROKE} opacity={0.65} />
      </>
    ) : (
      <>
        <path
          d="M5.5 3.5h13a1.4 1.4 0 0 1 1.4 1.4v15.2l-2.6-1.5-2.6 1.5-2.7-1.5-2.7 1.5-2.6-1.5-1.2.7V4.9a1.4 1.4 0 0 1 1.4-1.4z"
          {...STROKE}
        />
        <path d="M9.1 10.5l1.9 1.9 3.9-4" {...STROKE} />
        <path d="M8.8 15h6.4" {...STROKE} opacity={0.7} />
      </>
    ),

  // 28. Quarantine — 7-day SOP-07 containment frame
  'governance/quarantine': (active) =>
    active ? (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.2" fill="currentColor" opacity={0.22} />
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.2" {...STROKE} strokeDasharray="3.2 2.4" />
        <rect x="8.2" y="8.2" width="7.6" height="7.6" rx="2" fill="currentColor" />
      </>
    ) : (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.2" {...STROKE} strokeDasharray="3.2 2.4" />
        <rect x="8.4" y="8.4" width="7.2" height="7.2" rx="1.8" {...STROKE} />
      </>
    ),

  // 29. Rollback — Safe state rewind arc
  'governance/rollback': (active) =>
    active ? (
      <>
        <path d="M4.8 9.2H9.6M4.8 9.2V4.4" {...STROKE} strokeWidth={1.9} />
        <path d="M5.4 9.2A7.8 7.8 0 1 1 5.6 15.8" {...STROKE} strokeWidth={1.9} />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" opacity={0.45} />
      </>
    ) : (
      <>
        <path d="M5 9.2h4.4M5 9.2V4.8" {...STROKE} />
        <path d="M5.6 9.2A7.6 7.6 0 1 1 5.8 15.6" {...STROKE} />
      </>
    ),

  // 30. Fail-Closed — Hard safety breaker gate
  'governance/fail-closed': (active) =>
    active ? (
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="3.8" fill="currentColor" opacity={0.32} />
        <rect x="3.5" y="4.5" width="17" height="15" rx="3.8" {...STROKE} strokeWidth={1.7} />
        <path d="M8.6 12h6.8" {...STROKE} strokeWidth={2.2} />
      </>
    ) : (
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="3.6" {...STROKE} />
        <path d="M8.8 12h6.4" {...STROKE} strokeWidth={1.9} />
      </>
    ),
};
