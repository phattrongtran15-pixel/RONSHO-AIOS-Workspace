import React from 'react';
import * as PhosphorIcons from '@phosphor-icons/react';
import type { IconProps as PhosphorIconProps } from '@phosphor-icons/react';
import {
  PHOSPHOR_UTILITY_MAP,
  RS_SIGNATURE_ALIASES,
  type RSCustomIconName,
  type RSIconSize,
  type RSIconState,
  type RSIconTone,
} from './rsIconTypes';
import { AGENT_GLYPHS, type GlyphRenderer } from './glyphs/agentGlyphs';
import { ORCHESTRATION_GLYPHS } from './glyphs/orchestrationGlyphs';
import { GOVERNANCE_GLYPHS } from './glyphs/governanceGlyphs';
import { KNOWLEDGE_GLYPHS } from './glyphs/knowledgeGlyphs';
import { SYSTEM_GLYPHS } from './glyphs/systemGlyphs';

export const RS_CUSTOM_GLYPH_MAP: Record<RSCustomIconName, GlyphRenderer> = {
  ...(AGENT_GLYPHS as Record<RSCustomIconName, GlyphRenderer>),
  ...(ORCHESTRATION_GLYPHS as Record<RSCustomIconName, GlyphRenderer>),
  ...(GOVERNANCE_GLYPHS as Record<RSCustomIconName, GlyphRenderer>),
  ...(KNOWLEDGE_GLYPHS as Record<RSCustomIconName, GlyphRenderer>),
  ...(SYSTEM_GLYPHS as Record<RSCustomIconName, GlyphRenderer>),
};

export interface RSIconProps {
  /** Custom RON-SHO glyph (`namespace/kebab-name` or `rs-*` alias), `ui/*` mapped alias, or any Phosphor icon name */
  name: RSCustomIconName | keyof typeof PHOSPHOR_UTILITY_MAP | string;
  size?: RSIconSize;
  /** idle = 1.6px regular stroke; active = Apple SF Symbols solid/duotone fill */
  state?: RSIconState;
  tone?: RSIconTone;
  /** Optional 2.5px #FF790F indicator dot at top-right (strictly replaces orange hollow icons) */
  accentDot?: boolean;
  className?: string;
  title?: string;
  ariaHidden?: boolean;
}

const TONE_CLASS: Record<RSIconTone, Record<RSIconState, string>> = {
  neutral: {
    idle: 'text-[var(--text-secondary)]',
    active: 'text-[var(--text-primary)]',
  },
  live: {
    idle: 'text-[var(--status-ok)]',
    active: 'text-[var(--status-ok)]',
  },
  warning: {
    idle: 'text-[var(--status-warn)]',
    active: 'text-[var(--status-warn)]',
  },
  critical: {
    idle: 'text-[var(--status-danger)]',
    active: 'text-[var(--status-danger)]',
  },
};

function toPascalCase(raw: string): string {
  return raw
    .replace(/^phosphor\//, '')
    .replace(/^ui\//, '')
    .split(/[-_\s/]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function resolvePhosphorComponent(
  name: string
): React.ComponentType<PhosphorIconProps> | null {
  const mappedName = PHOSPHOR_UTILITY_MAP[name] ?? toPascalCase(name);
  const registry = PhosphorIcons as unknown as Record<
    string,
    React.ComponentType<PhosphorIconProps> | undefined
  >;
  return registry[mappedName] ?? registry[`${mappedName}Icon`] ?? null;
}

export function resolveRSIconKind(name: string): {
  kind: 'custom' | 'phosphor' | 'fallback';
  resolvedName: string;
} {
  const aliased = RS_SIGNATURE_ALIASES[name] ?? name;
  if (aliased in RS_CUSTOM_GLYPH_MAP) {
    return { kind: 'custom', resolvedName: aliased };
  }
  if (name in PHOSPHOR_UTILITY_MAP) {
    return { kind: 'phosphor', resolvedName: PHOSPHOR_UTILITY_MAP[name] };
  }
  const pascal = toPascalCase(name);
  const registry = PhosphorIcons as unknown as Record<string, unknown>;
  if (pascal && (registry[pascal] || registry[`${pascal}Icon`])) {
    return { kind: 'phosphor', resolvedName: pascal };
  }
  return { kind: 'fallback', resolvedName: 'Circle' };
}

/**
 * Unified RON-SHO Icon Primitive (<RSIcon />):
 * - Tier 1: 50 Custom Apple SF Symbols-grade RON-SHO glyphs (`agent/*`, `orchestration/*`, `governance/*`, `knowledge/*`, `system/*`)
 * - Tier 2: Seamless automatic fallback across ~1,500 Phosphor Icons (`weight="regular"` idle -> `weight="fill"` active)
 * - Zero hardcoded hex colors, zero hollow orange icon slop.
 */
export const RSIcon: React.FC<RSIconProps> = ({
  name,
  size = 16,
  state = 'idle',
  tone = 'neutral',
  accentDot = false,
  className = '',
  title,
  ariaHidden = true,
}) => {
  const aliased = RS_SIGNATURE_ALIASES[name] ?? name;
  const customRenderer = RS_CUSTOM_GLYPH_MAP[aliased as RSCustomIconName];
  const colorClass = TONE_CLASS[tone][state];

  if (customRenderer) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden={ariaHidden}
        role={ariaHidden ? undefined : 'img'}
        aria-label={ariaHidden ? undefined : title || name}
        data-rs-icon={aliased}
        data-rs-state={state}
        className={`inline-block shrink-0 align-middle transition-colors duration-150 ${colorClass} ${className}`}
      >
        {title && <title>{title}</title>}
        {customRenderer(state === 'active')}
        {accentDot && (
          <circle
            cx="19.6"
            cy="4.4"
            r="2.2"
            fill="var(--accent-primary)"
            stroke="var(--bg-canvas)"
            strokeWidth="0.9"
          />
        )}
      </svg>
    );
  }

  const PhosphorIcon = resolvePhosphorComponent(name) ?? PhosphorIcons.SquaresFour;
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${colorClass} ${className}`}
      style={{ width: size, height: size }}
      title={title}
      aria-hidden={ariaHidden}
    >
      <PhosphorIcon
        size={size}
        weight={state === 'active' ? 'fill' : 'regular'}
        aria-hidden={ariaHidden}
      />
      {accentDot && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] ring-1 ring-[var(--bg-canvas)]"
        />
      )}
    </span>
  );
};
