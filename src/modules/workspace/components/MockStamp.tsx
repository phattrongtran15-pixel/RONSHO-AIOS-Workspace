import React from "react";

interface MockStampProps {
  /** Inline pill stamp (used in Settings nav items or next to toggle switches). */
  inline?: boolean;
  /** Tooltip explaining why this feature is marked mock/unavailable. */
  title?: string;
  className?: string;
}

/**
 * Small red rubber-stamp badge marking UI controls that are still mock / not wired to a real backend.
 */
export const MockStamp: React.FC<MockStampProps> = ({
  inline = false,
  title = "Tính năng Mock — chưa khả dụng / chưa nối backend thật",
  className = "",
}) => {
  if (inline) {
    return (
      <span
        title={title}
        aria-label="Mock - chưa khả dụng"
        className={`inline-flex items-center px-1 py-[1px] rounded-[3px] bg-[#DC2626] text-white text-[8px] font-mono font-bold tracking-wider uppercase leading-none border border-[#FCA5A5]/60 shadow-xs select-none shrink-0 ${className}`}
      >
        MOCK
      </span>
    );
  }

  return (
    <span
      title={title}
      aria-label="Mock - chưa khả dụng"
      className={`pointer-events-none absolute -top-1.5 -right-1.5 z-20 -rotate-6 inline-flex items-center px-1 py-[1px] rounded-[3px] bg-[#DC2626] text-white text-[7px] font-mono font-bold tracking-wider uppercase leading-none border border-[#FCA5A5]/70 shadow-sm select-none ${className}`}
    >
      MOCK
    </span>
  );
};
