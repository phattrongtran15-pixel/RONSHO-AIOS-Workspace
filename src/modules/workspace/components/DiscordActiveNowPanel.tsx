import React from "react";
import { Activity, Workflow, X } from "lucide-react";

interface BackgroundTaskLite {
  id: string;
  label?: string;
  title?: string;
  status: string;
}

interface DiscordActiveNowPanelProps {
  visible: boolean;
  backgroundTasks: BackgroundTaskLite[];
  pendingAlertsCount: number;
  onOpenAutomations: () => void;
  onClose?: () => void;
}

export const DiscordActiveNowPanel: React.FC<DiscordActiveNowPanelProps> = ({
  visible,
  backgroundTasks,
  pendingAlertsCount,
  onOpenAutomations,
  onClose,
}) => {
  if (!visible) return null;

  const runningTasks = backgroundTasks.filter(
    (t) =>
      t.status === "running" ||
      t.status === "pending" ||
      t.status === "RUNNING"
  );

  return (
    <aside
      aria-label="Active Now panel"
      className="hidden xl:flex flex-col w-[280px] shrink-0 h-full bg-[#101211] border-l border-[#222222] p-4 gap-4 overflow-y-auto"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold text-[#F3EEDF] tracking-tight">
          Active Now
        </h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Ẩn bảng Active Now"
            aria-label="Close Active Now panel"
            className="h-6 w-6 rounded-md inline-flex items-center justify-center text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1E221F] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Live Fleet / Auto Activity OR Discord Quiet Empty State */}
      {runningTasks.length > 0 || pendingAlertsCount > 0 ? (
        <div className="space-y-2">
          {runningTasks.map((task) => (
            <div
              key={task.id}
              className="rounded-xl border border-[#252824] bg-[#141615] p-3 flex items-start gap-2.5"
            >
              <Activity className="w-4 h-4 text-[#FF790F] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium text-[#F3EEDF] truncate">
                  {task.label ?? task.title ?? task.id}
                </div>
                <div className="text-[11px] font-mono text-[#87C9AB] uppercase">
                  {task.status}
                </div>
              </div>
            </div>
          ))}
          {pendingAlertsCount > 0 && (
            <button
              type="button"
              onClick={onOpenAutomations}
              className="w-full rounded-xl border border-[#252824] bg-[#141615] hover:border-[#FF790F]/50 p-3 flex items-center gap-2.5 text-left transition-colors"
            >
              <Workflow className="w-4 h-4 text-[#87C9AB] shrink-0" />
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium text-[#F3EEDF]">
                  Automations
                </div>
                <div className="text-[11px] text-[#82877D]">
                  {pendingAlertsCount} thông báo đang chờ
                </div>
              </div>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#252824] bg-[#141615] px-4 py-6 text-center space-y-1.5">
          <div className="text-[13.5px] font-semibold text-[#F3EEDF]">
            It&apos;s quiet for now...
          </div>
          <p className="text-[12px] text-[#82877D] leading-relaxed">
            Khi AI Agent chạy Fleet hoặc lịch Auto kích hoạt — trạng thái trực tiếp sẽ hiện tại đây!
          </p>
        </div>
      )}
    </aside>
  );
};
