import React from 'react';
import type { AgentAvatarTone } from './chatRichBlocks';

interface AgentAvatarProps {
  tone: AgentAvatarTone;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_PX: Record<NonNullable<AgentAvatarProps['size']>, number> = {
  xs: 18,
  sm: 24,
  md: 34,
  lg: 40,
};

const SingleMascot: React.FC<{
  tone: Exclude<AgentAvatarTone, 'group'>;
  px: number;
  uid: string;
}> = ({ tone, px, uid }) => {
  const fromVar = `var(--avatar-${tone}-from)`;
  const toVar = `var(--avatar-${tone}-to)`;
  const gradId = `av-${tone}-${uid}`;

  if (tone === 'atlas') {
    // Expressive rounded orange diamond mascot (matching reference_ui/01 Atlas)
    return (
      <svg width={px} height={px} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id={gradId} x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={fromVar} />
            <stop offset="100%" stopColor={toVar} />
          </linearGradient>
        </defs>
        <rect
          x="7"
          y="7"
          width="26"
          height="26"
          rx="8"
          transform="rotate(45 20 20)"
          fill={`url(#${gradId})`}
        />
        <ellipse cx="16.5" cy="18.5" rx="1.7" ry="2.7" fill="var(--avatar-eye-ink)" />
        <ellipse cx="23.5" cy="18.5" rx="1.7" ry="2.7" fill="var(--avatar-eye-ink)" />
      </svg>
    );
  }

  if (tone === 'bin') {
    // Expressive emerald shield-squircle mascot for Thủ vệ Bin
    return (
      <svg width={px} height={px} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id={gradId} x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={fromVar} />
            <stop offset="100%" stopColor={toVar} />
          </linearGradient>
        </defs>
        <path
          d="M20 4L33 9.5V20.5C33 28.1 27.6 33.9 20 36C12.4 33.9 7 28.1 7 20.5V9.5L20 4Z"
          fill={`url(#${gradId})`}
        />
        <ellipse cx="16.5" cy="19" rx="1.7" ry="2.6" fill="var(--avatar-eye-ink)" />
        <ellipse cx="23.5" cy="19" rx="1.7" ry="2.6" fill="var(--avatar-eye-ink)" />
      </svg>
    );
  }

  if (tone === 'forge') {
    // Expressive green rounded-square mascot (matching reference_ui/01 Forge)
    return (
      <svg width={px} height={px} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id={gradId} x1="6" y1="5" x2="34" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={fromVar} />
            <stop offset="100%" stopColor={toVar} />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="28" height="28" rx="9" fill={`url(#${gradId})`} />
        <ellipse cx="16" cy="18.5" rx="1.8" ry="2.8" fill="var(--avatar-eye-ink)" />
        <ellipse cx="24" cy="18.5" rx="1.8" ry="2.8" fill="var(--avatar-eye-ink)" />
      </svg>
    );
  }

  if (tone === 'pulse') {
    // Expressive violet cloud/blob mascot (matching reference_ui/01 Pulse)
    return (
      <svg width={px} height={px} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id={gradId} x1="6" y1="8" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={fromVar} />
            <stop offset="100%" stopColor={toVar} />
          </linearGradient>
        </defs>
        <path
          d="M12.5 31C8.4 31 5 27.9 5 23.8C5 20.5 7.2 17.7 10.3 16.9C11.4 11.7 15.8 8 21.1 8C27.2 8 32.1 12.8 32.3 18.8C34.5 19.9 36 22.1 36 24.7C36 28.2 33.1 31 29.5 31H12.5Z"
          fill={`url(#${gradId})`}
        />
        <ellipse cx="16.5" cy="21" rx="1.7" ry="2.5" fill="var(--avatar-eye-ink)" />
        <ellipse cx="23.5" cy="21" rx="1.7" ry="2.5" fill="var(--avatar-eye-ink)" />
      </svg>
    );
  }

  // Scout: cyan/blue diamond mascot (matching reference_ui/01 Scout)
  return (
    <svg width={px} height={px} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={gradId} x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={fromVar} />
          <stop offset="100%" stopColor={toVar} />
        </linearGradient>
      </defs>
      <rect
        x="7"
        y="7"
        width="26"
        height="26"
        rx="8"
        transform="rotate(45 20 20)"
        fill={`url(#${gradId})`}
      />
      <ellipse cx="16.5" cy="19" rx="1.7" ry="2.6" fill="var(--avatar-eye-ink)" />
      <ellipse cx="23.5" cy="19" rx="1.7" ry="2.6" fill="var(--avatar-eye-ink)" />
    </svg>
  );
};

export const AgentAvatar: React.FC<AgentAvatarProps> = ({ tone, size = 'md', className = '' }) => {
  const px = SIZE_PX[size];
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');

  if (tone === 'group') {
    const mini = Math.max(12, Math.round(px * 0.52));
    return (
      <span
        className={`relative inline-grid grid-cols-2 gap-0.5 items-center justify-items-center shrink-0 ${className}`}
        style={{ width: px, height: px }}
        aria-hidden="true"
      >
        <SingleMascot tone="atlas" px={mini} uid={`${uid}1`} />
        <SingleMascot tone="scout" px={mini} uid={`${uid}2`} />
        <SingleMascot tone="forge" px={mini} uid={`${uid}3`} />
        <SingleMascot tone="pulse" px={mini} uid={`${uid}4`} />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
      <SingleMascot tone={tone} px={px} uid={uid} />
    </span>
  );
};
