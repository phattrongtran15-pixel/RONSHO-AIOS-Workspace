import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Brain,
  History,
  KanbanSquare,
  Layers,
  LayoutDashboard,
  Pin,
  PinOff,
  Plug,
  Search,
  Settings,
  SlidersHorizontal,
  Users,
  Workflow,
  X,
  Command,
} from "lucide-react";
import type { PrimaryNavView } from "./Sidebar";

export type PinnableHubId =
  | "pipeline-chat"
  | "spaces"
  | "plan"
  | "automations"
  | "cockpit"
  | "plugins";

export interface PinnableHubMeta {
  id: PinnableHubId;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  isMock?: boolean;
}

export const PINNABLE_HUBS: PinnableHubMeta[] = [
  {
    id: "pipeline-chat",
    label: "Pipeline Chat",
    shortLabel: "Pipeline",
    subtitle: "Dây chuyền chuyên gia 1 → N · Kèm Runbook",
    icon: Workflow,
    iconBg: "bg-orange-500/15",
    iconColor: "text-orange-400",
  },
  {
    id: "spaces",
    label: "Spaces",
    shortLabel: "Spaces",
    subtitle: "Tài liệu & tri thức dự án",
    icon: BookOpen,
    iconBg: "bg-amber-500/15",
    iconColor: "text-amber-400",
  },
  {
    id: "plan",
    label: "Plan",
    shortLabel: "Plan",
    subtitle: "Issues, Cycles & tiến độ",
    icon: KanbanSquare,
    iconBg: "bg-sky-500/15",
    iconColor: "text-sky-400",
  },
  {
    id: "automations",
    label: "Auto 24/7",
    shortLabel: "Auto",
    subtitle: "Lịch chạy tự động & cảnh báo",
    icon: Workflow,
    iconBg: "bg-violet-500/15",
    iconColor: "text-violet-400",
  },
  {
    id: "cockpit",
    label: "Fleet",
    shortLabel: "Fleet",
    subtitle: "Tổng quan Cockpit & Quota",
    icon: LayoutDashboard,
    iconBg: "bg-emerald-500/15",
    iconColor: "text-emerald-400",
  },
  {
    id: "plugins",
    label: "Plugins",
    shortLabel: "Plugins",
    subtitle: "Kết nối công cụ & MCP",
    icon: Plug,
    iconBg: "bg-teal-500/15",
    iconColor: "text-teal-400",
  },
];

export const PINNABLE_HUB_MAP: Record<PinnableHubId, PinnableHubMeta> =
  PINNABLE_HUBS.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {} as Record<PinnableHubId, PinnableHubMeta>);

interface AiBrainShortcut {
  section: "five-layers" | "memory" | "agent-behavior";
  label: string;
  subtitle: string;
  tag: string;
  keywords: string;
  icon: React.FC<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  isMock?: boolean;
}

const AI_BRAIN_SHORTCUTS: AiBrainShortcut[] = [
  {
    section: "five-layers",
    label: "Định tuyến & Model Card",
    subtitle: "Quét sống 6h (4 hãng/8 Key), AI Model Card, Khóa phiên, L&D & Máy 0-Token",
    tag: "8 KEY · L&D",
    keywords: "5 tang 5 lop five layer prompt context harness loop graph ao giap model",
    icon: Layers,
    iconBg: "bg-[#FF790F]/15",
    iconColor: "text-[#FF790F]",
  },
  {
    section: "memory",
    label: "Bản sắc & Trí nhớ",
    subtitle: "Soul, Hồ sơ tự học & Nguồn tài liệu liên kết",
    tag: "3 LỚP NHỚ",
    keywords: "memory instructions tri nho soul profile user auto learn drive",
    icon: Brain,
    iconBg: "bg-rose-500/15",
    iconColor: "text-rose-400",
  },
  {
    section: "agent-behavior",
    label: "8 Mode & Khung Tư duy",
    subtitle: "8 Mode chuẩn + Custom, Action-First TP.HCM & Thoát bẫy Web 2 bước",
    tag: "8 MODE+",
    keywords: "agent behavior hanh vi mode thinking budget compact approval",
    icon: SlidersHorizontal,
    iconBg: "bg-sky-500/15",
    iconColor: "text-sky-400",
  },
];

interface MoreHubViewProps {
  pinnedHubs: PinnableHubId[];
  onTogglePinHub: (hubId: PinnableHubId) => void;
  onOpenSection: (section: PrimaryNavView) => void;
  onOpenChangelog: () => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
  pendingAlertsCount: number;
  connectedPluginsCount: number;
  totalPluginsCount: number;
}

export const MoreHubView: React.FC<MoreHubViewProps> = ({
  pinnedHubs,
  onTogglePinHub,
  onOpenSection,
  onOpenChangelog,
  onOpenSettings,
  onOpenCommandPalette,
  pendingAlertsCount,
  connectedPluginsCount,
  totalPluginsCount,
}) => {
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();

  const visibleAiBrain = useMemo(() => {
    if (!q) return AI_BRAIN_SHORTCUTS;
    return AI_BRAIN_SHORTCUTS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    );
  }, [q]);

  const visibleHubs = useMemo(() => {
    if (!q) return PINNABLE_HUBS;
    return PINNABLE_HUBS.filter(
      (h) =>
        h.label.toLowerCase().includes(q) ||
        h.subtitle.toLowerCase().includes(q) ||
        h.id.toLowerCase().includes(q)
    );
  }, [q]);

  const showUpdatesCard =
    !q ||
    "cập nhật app changelog updates git tiến độ".includes(q);
  const showSettingsCard =
    !q || "settings cài đặt cấu hình giao diện harness".includes(q);

  return (
    <div
      data-testid="more-bento-hub"
      className="flex-1 min-h-0 flex flex-col bg-[#080A09] text-[#F3EEDF]"
    >
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-5 pb-4">
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#F3EEDF]">
                Khám phá &amp; Công cụ
              </h1>
              <p className="text-xs text-[#82877D] mt-0.5">
                Các khu vực mở rộng của RON-SHO Workspace. Ghim tối đa 2 mục lên thanh điều hướng.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Mở cài đặt"
              title="Cài đặt Workspace"
              className="h-9 w-9 rounded-full bg-[#141414] hover:bg-[#1E1E1E] border border-[#242424] inline-flex items-center justify-center text-[#A8ACA3] hover:text-[#F3EEDF] transition-colors shrink-0"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          {/* Bộ não AI — 3 mục vận hành thường xuyên (đưa ra từ Settings theo Hướng 1) */}
          {visibleAiBrain.length > 0 && (
            <div className="space-y-2.5" data-testid="more-ai-brain-group">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#FF790F]">
                  Bộ não AI · Tùy chỉnh nhanh
                </span>
                <span className="text-[10.5px] text-[#82877D]">
                  Providers &amp; Local Server giữ trong Cài đặt
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {visibleAiBrain.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.section}
                      type="button"
                      data-testid={`more-ai-${item.section}`}
                      onClick={() => onOpenSection(item.section)}
                      className="group relative rounded-2xl bg-[#141414] hover:bg-[#1A1C1A] border border-[#242424] hover:border-[#FF790F]/50 transition-all flex flex-col justify-between min-h-[118px] p-4 text-left focus-visible:outline-2 focus-visible:outline-[#FF790F]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-[#F3EEDF] leading-tight">
                            {item.label}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-semibold bg-[#222522] text-[#A8ACA3]">
                            {item.tag}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#82877D] mt-1.5 line-clamp-2 leading-snug">
                          {item.subtitle}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span
                          className={`w-8 h-8 rounded-xl ${item.iconBg} inline-flex items-center justify-center`}
                        >
                          <Icon className={`w-4 h-4 ${item.iconColor}`} />
                        </span>
                        <span className="text-[10.5px] text-[#82877D] group-hover:text-[#FF790F] transition-colors">
                          Mở ngay →
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bento Card Grid: 2 columns mobile, 3 columns desktop */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-3.5">
            {visibleHubs.map((hub) => {
              const Icon = hub.icon;
              const isPinned = pinnedHubs.includes(hub.id);
              const badge =
                hub.id === "automations" && pendingAlertsCount > 0
                  ? `${pendingAlertsCount}`
                  : hub.id === "plugins" && totalPluginsCount > 0
                  ? `${connectedPluginsCount}/${totalPluginsCount}`
                  : null;

              return (
                <div
                  key={hub.id}
                  data-testid={`more-card-${hub.id}`}
                  className="group relative rounded-2xl bg-[#141414] hover:bg-[#1A1C1A] border border-[#242424] hover:border-[#363A35] transition-all flex flex-col justify-between min-h-[124px] p-4"
                >
                  <button
                    type="button"
                    onClick={() => onOpenSection(hub.id)}
                    className="flex-1 flex flex-col justify-between text-left focus-visible:outline-2 focus-visible:outline-[#FF790F] rounded-xl"
                  >
                    <div className="pr-8">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14px] font-semibold text-[#F3EEDF] leading-tight">
                          {hub.label}
                        </span>
                        {badge && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#FF790F]/20 text-[#FF790F]">
                            {badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#82877D] mt-1 line-clamp-2 leading-snug">
                        {hub.subtitle}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <span
                        className={`w-9 h-9 rounded-xl ${hub.iconBg} inline-flex items-center justify-center`}
                      >
                        <Icon className={`w-[18px] h-[18px] ${hub.iconColor}`} />
                      </span>
                      {isPinned && (
                        <span className="text-[10px] font-medium text-[#FF790F] bg-[#FF790F]/10 border border-[#FF790F]/30 px-2 py-0.5 rounded-full">
                          Đã ghim
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Pin to tab bar button */}
                  <button
                    type="button"
                    data-testid={`pin-hub-${hub.id}`}
                    aria-pressed={isPinned}
                    aria-label={
                      isPinned
                        ? `Bỏ ghim ${hub.label} khỏi thanh điều hướng`
                        : `Ghim ${hub.label} lên thanh điều hướng`
                    }
                    title={
                      isPinned
                        ? "Bỏ ghim khỏi thanh điều hướng"
                        : "Ghim lên thanh điều hướng"
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePinHub(hub.id);
                    }}
                    className={`absolute top-3 right-3 h-7 w-7 rounded-full inline-flex items-center justify-center transition-colors ${
                      isPinned
                        ? "bg-[#FF790F]/15 text-[#FF790F] hover:bg-[#FF790F]/25"
                        : "text-[#6A6E65] hover:text-[#F3EEDF] hover:bg-[#242424] opacity-80 group-hover:opacity-100"
                    }`}
                  >
                    {isPinned ? (
                      <PinOff className="w-3.5 h-3.5" />
                    ) : (
                      <Pin className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              );
            })}

            {/* Cập nhật App card */}
            {showUpdatesCard && (
              <button
                type="button"
                data-testid="more-card-updates"
                onClick={onOpenChangelog}
                className="group relative rounded-2xl bg-[#141414] hover:bg-[#1A1C1A] border border-[#242424] hover:border-[#363A35] transition-all flex flex-col justify-between min-h-[124px] p-4 text-left focus-visible:outline-2 focus-visible:outline-[#FF790F]"
              >
                <div>
                  <span className="text-[14px] font-semibold text-[#F3EEDF] leading-tight block">
                    Cập nhật App
                  </span>
                  <p className="text-[11px] text-[#82877D] mt-1 line-clamp-2 leading-snug">
                    Nhật ký tiến độ &amp; commit live
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="w-9 h-9 rounded-xl bg-[#FF790F]/15 inline-flex items-center justify-center">
                    <History className="w-[18px] h-[18px] text-[#FF790F]" />
                  </span>
                  <span className="text-[10px] font-mono text-[#87C9AB] bg-[#164E3F]/50 px-2 py-0.5 rounded-full">
                    LIVE
                  </span>
                </div>
              </button>
            )}

            {/* Settings card */}
            {showSettingsCard && (
              <button
                type="button"
                data-testid="more-card-settings"
                onClick={onOpenSettings}
                className="group relative rounded-2xl bg-[#141414] hover:bg-[#1A1C1A] border border-[#242424] hover:border-[#363A35] transition-all flex flex-col justify-between min-h-[124px] p-4 text-left focus-visible:outline-2 focus-visible:outline-[#FF790F]"
              >
                <div>
                  <span className="text-[14px] font-semibold text-[#F3EEDF] leading-tight block">
                    Cài đặt
                  </span>
                  <p className="text-[11px] text-[#82877D] mt-1 line-clamp-2 leading-snug">
                    Giao diện, Harness &amp; Remote
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="w-9 h-9 rounded-xl bg-zinc-500/15 inline-flex items-center justify-center">
                    <Settings className="w-[18px] h-[18px] text-zinc-300" />
                  </span>
                </div>
              </button>
            )}
          </div>

          {visibleAiBrain.length === 0 && visibleHubs.length === 0 && !showUpdatesCard && !showSettingsCard && (
            <div className="rounded-2xl border border-[#242424] bg-[#141414] p-6 text-center text-xs text-[#82877D]">
              Không tìm thấy mục nào khớp với “{filter}”.
            </div>
          )}

          {/* Subtle GPT-style pin hint */}
          <p className="text-center text-[11px] text-[#767676] pt-1">
            Bấm biểu tượng <Pin className="w-3 h-3 inline-block mx-0.5 -mt-0.5" /> trên từng thẻ để ghim nhanh lên thanh điều hướng
          </p>
        </div>
      </div>

      {/* Bottom GPT-style Search Pill */}
      <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-[#1E201E] bg-[#080A09]/95">
        <div className="max-w-3xl mx-auto flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#767676] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Tìm công cụ trong More..."
              aria-label="Tìm công cụ trong More"
              className="w-full h-10 pl-10 pr-9 rounded-full bg-[#141414] border border-[#262626] text-xs sm:text-sm text-[#F3EEDF] placeholder:text-[#767676] focus:outline-none focus:border-[#FF790F]/70 transition-colors"
            />
            {filter && (
              <button
                type="button"
                onClick={() => setFilter("")}
                aria-label="Xóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full inline-flex items-center justify-center text-[#767676] hover:text-[#F3EEDF]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Tìm toàn hệ thống (Ctrl+K)"
            aria-label="Tìm toàn hệ thống"
            className="h-10 px-3.5 rounded-full bg-[#141414] hover:bg-[#1E1E1E] border border-[#262626] text-xs font-mono text-[#A8ACA3] hover:text-[#F3EEDF] inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <Command className="w-3.5 h-3.5" />
            <span>K</span>
          </button>
        </div>
      </div>
    </div>
  );
};
