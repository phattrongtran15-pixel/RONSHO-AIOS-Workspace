import React, { useEffect } from "react";

interface MobileBottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Native-feeling slide-up bottom sheet for mobile viewports (< sm / < lg).
 * Features a subtle drag handle, clean title + "Done" pill header, and generous
 * scrollable touch rows over a calm dark scrim.
 */
export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  open,
  title,
  subtitle,
  onClose,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Scrim */}
      <div
        className="fixed inset-0 bg-black/75"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet Panel */}
      <div className="relative z-10 w-full max-w-lg mx-auto rounded-t-[24px] border-t border-x border-[#2E322C] bg-[#141715] text-[#F3EEDF] shadow-2xl max-h-[82dvh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]">
        {/* Grab Handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#3A3E38]" aria-hidden="true" />
        </div>

        {/* Sheet Header */}
        <div className="px-5 pt-1.5 pb-3 border-b border-[#252824] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-semibold tracking-tight text-[#F3EEDF] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[11.5px] text-[#82877D] truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3.5 rounded-full bg-[#222622] hover:bg-[#2B302B] text-xs font-medium text-[#F3EEDF] shrink-0 transition-colors"
          >
            Done
          </button>
        </div>

        {/* Scrollable Sheet Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>
      </div>
    </div>
  );
};
