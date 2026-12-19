import React from "react";
import {
  FileText,
  ShieldCheck,
  LayoutGrid,
} from "lucide-react";
import { PINNABLE_HUB_MAP, type PinnableHubId } from "./MoreHubView";

export type MobileTabId = "home" | "arsenal" | "more" | PinnableHubId;

interface MobileBottomNavProps {
  activeTab: MobileTabId;
  pinnedHubs: PinnableHubId[];
  pendingAlertsCount: number;
  onSelectTab: (tab: MobileTabId) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  pinnedHubs,
  pendingAlertsCount,
  onSelectTab,
}) => {
  const tabs: Array<{
    id: MobileTabId;
    label: string;
    icon: React.FC<{ className?: string }>;
    badgeCount: number;
  }> = [
    {
      id: "home",
      label: "Workspace",
      icon: FileText,
      badgeCount: 0,
    },
    {
      id: "arsenal",
      label: "Arsenal",
      icon: ShieldCheck,
      badgeCount: 0,
    },
    ...pinnedHubs.slice(0, 2).map((hubId) => {
      const meta = PINNABLE_HUB_MAP[hubId];
      return {
        id: hubId as MobileTabId,
        label: meta.shortLabel,
        icon: meta.icon,
        badgeCount: hubId === "automations" ? pendingAlertsCount : 0,
      };
    }),
    {
      id: "more",
      label: "More",
      icon: LayoutGrid,
      badgeCount: pinnedHubs.includes("automations") ? 0 : pendingAlertsCount,
    },
  ];

  const gridColsClass =
    tabs.length === 3
      ? "grid-cols-3"
      : tabs.length === 4
      ? "grid-cols-4"
      : "grid-cols-5";

  return (
    <nav
      aria-label="Mobile navigation"
      data-testid="mobile-bottom-nav"
      className={`lg:hidden shrink-0 h-16 border-t border-[#1F221F] bg-[#0B0D0C]/98 px-3 grid ${gridColsClass} items-center gap-1.5 pb-[env(safe-area-inset-bottom)] z-30`}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            data-testid={`mobile-tab-${tab.id}`}
            onClick={() => onSelectTab(tab.id)}
            aria-current={active ? "page" : undefined}
            className={`relative h-11 mx-auto w-full max-w-[116px] flex flex-col items-center justify-center gap-0.5 rounded-full transition-colors ${
              active
                ? "bg-[#1A1E1B] text-[#FF790F] border border-[#2A2F2B]"
                : "text-[#82877D] hover:text-[#DFDCD0]"
            }`}
          >
            <span className="relative inline-flex items-center justify-center">
              <Icon className="w-[18px] h-[18px]" />
              {tab.badgeCount > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute -top-1 -right-2.5 min-w-[14px] h-[14px] px-1 rounded-full text-[9px] font-mono font-bold tabular-nums inline-flex items-center justify-center ${
                    active
                      ? "bg-[#FF790F] text-[#080A09]"
                      : "bg-[#164E3F] text-[#87C9AB]"
                  }`}
                >
                  {tab.badgeCount}
                </span>
              )}
            </span>
            <span
              className={`text-[10px] tracking-wide font-medium leading-none ${
                active ? "text-[#F3EEDF]" : "text-[#82877D]"
              }`}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
