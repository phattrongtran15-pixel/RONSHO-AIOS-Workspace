import React, { useState } from "react";
import { ArrowLeft, Brain, Check, Layers, SlidersHorizontal } from "lucide-react";
import type { WorkspacePreferences } from "./settings/types";
import { ThinkingBrainRouterPanel } from "./settings/ThinkingBrainRouterPanel";
import { ThinkingBrainModesPanel } from "./settings/ThinkingBrainModesPanel";
import { HindsightMemoryPanel } from "./HindsightMemoryPanel";
import { HybridMemoryStatePanel } from "./HybridMemoryStatePanel";
import {
  PersonalMemorySection,
} from "./settings/AiHarnessSections";

export type AiBrainTabId = "five-layers" | "memory" | "agent-behavior";

interface AiBrainPageViewProps {
  activeTab: AiBrainTabId;
  onSelectTab: (tab: AiBrainTabId) => void;
  onBackToMore: () => void;
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

const TAB_META: Record<
  AiBrainTabId,
  {
    label: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  "five-layers": {
    label: "Định tuyến & Model Card",
    eyebrow: "Trụ cột 3 → Định tuyến, 8 Key, Model Card & L&D",
    title: "Định tuyến, 8 Key & AI Model Card",
    subtitle:
      "Quét sống 4 hãng 6h/lần, quản lý 8 Key, Thẻ Model Card sống, Khóa phiên, L&D Win/Loss và đóng gói Máy 0-Token.",
    icon: Layers,
  },
  memory: {
    label: "Bản sắc & Trí nhớ",
    eyebrow: "Trụ cột 1 → Bản sắc Duy Nhất & Trí Nhớ",
    title: "Bản sắc & Trí nhớ",
    subtitle:
      "Hợp nhất 3 lớp trí nhớ: Soul & Hồ sơ users.md · Tóm tắt 2 Tầng Lai & Con trỏ · Hindsight 4 tầng tự tích lũy.",
    icon: Brain,
  },
  "agent-behavior": {
    label: "8 Mode & Khung Tư duy",
    eyebrow: "Trụ cột 2 → 8 Mode Chuẩn + Custom & Action-First",
    title: "8 Mode & Khung Tư duy",
    subtitle:
      "Tùy chỉnh 8 Mode chuẩn & Mode Custom, khung tư duy từng Mode, luật Action-First TP.HCM và thoát bẫy Web 2 bước.",
    icon: SlidersHorizontal,
  },
};

const TAB_ORDER: AiBrainTabId[] = ["memory", "agent-behavior", "five-layers"];

export const AiBrainPageView: React.FC<AiBrainPageViewProps> = ({
  activeTab,
  onSelectTab,
  onBackToMore,
  preferences,
  onUpdatePreferences,
}) => {
  const [savedTick, setSavedTick] = useState(false);
  const meta = TAB_META[activeTab];
  const ActiveIcon = meta.icon;

  const handlePatch = (patch: Partial<WorkspacePreferences>) => {
    onUpdatePreferences(patch);
    setSavedTick(true);
    window.setTimeout(() => setSavedTick(false), 1800);
  };

  return (
    <div
      data-testid={`ai-brain-page-${activeTab}`}
      className="flex-1 min-h-0 flex flex-col bg-[#F4F2EC] dark:bg-[#080A09] text-[#111312] dark:text-[#F3EEDF]"
    >
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-5 pb-10">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Page Header — matches Plan & Issues full-page style */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end justify-between border-b border-[#D4D1C7] dark:border-[#1E201E] pb-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#D96200] dark:text-[#FF790F]">
                <button
                  type="button"
                  onClick={onBackToMore}
                  className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E8E4D9] dark:bg-[#141715] border border-[#D4D1C7] dark:border-[#282B27] text-[#4A4E48] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF] transition-colors"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>More</span>
                </button>
                <span className="inline-flex items-center gap-1.5 truncate">
                  <ActiveIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{meta.eyebrow}</span>
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#111312] dark:text-[#F3EEDF]">
                {meta.title}
              </h1>
              <p className="text-xs text-[#5B6059] dark:text-[#8E938A] leading-relaxed">
                {meta.subtitle}
              </p>
            </div>

            {/* Right: Instant 3-tab switcher + auto-save badge */}
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {savedTick && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#164E3F]/15 dark:bg-[#164E3F]/50 text-[#164E3F] dark:text-[#87C9AB]">
                  <Check className="w-3 h-3" />
                  <span>Đã lưu</span>
                </span>
              )}
              <div className="inline-flex items-center max-w-full overflow-x-auto rounded-xl border border-[#D4D1C7] dark:border-[#242623] bg-[#ECE9E0] dark:bg-[#111312] p-1 gap-1">
                {TAB_ORDER.map((tabId) => {
                  const t = TAB_META[tabId];
                  const TIcon = t.icon;
                  const isActive = tabId === activeTab;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      data-testid={`ai-brain-tab-${tabId}`}
                      onClick={() => onSelectTab(tabId)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                        isActive
                          ? "bg-[#FF790F] text-[#080A09] font-semibold shadow-sm"
                          : "text-[#4A4E48] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF]"
                      }`}
                    >
                      <TIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="whitespace-nowrap">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Full-page section body */}
          {activeTab === "five-layers" && (
            <ThinkingBrainRouterPanel
              preferences={preferences}
              onUpdatePreferences={handlePatch}
            />
          )}
          {activeTab === "memory" && (
            <>
              <PersonalMemorySection
                preferences={preferences}
                onUpdatePreferences={handlePatch}
              />
              <HybridMemoryStatePanel />
              <HindsightMemoryPanel />
            </>
          )}
          {activeTab === "agent-behavior" && (
            <ThinkingBrainModesPanel
              preferences={preferences}
              onUpdatePreferences={handlePatch}
            />
          )}
        </div>
      </div>
    </div>
  );
};
