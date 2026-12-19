import React, { useEffect, useState } from "react";
import {
  Users,
  X,
  Plus,
  ShieldAlert,
  Crown,
  Trash2,
  AtSign,
  CheckCircle2,
} from "lucide-react";
import type { ModelDescriptor } from "../contracts/harness";

export interface AgentRosterItem {
  agent_id: string;
  slug: string;
  name: string;
  role_title: string;
  avatar: string;
  one_job: string;
  anti_jobs: string[];
  permission_tier: "ADVISOR" | "OPERATOR" | "MANAGER";
  model_id: string;
  provider: string;
  is_chief_of_staff: boolean;
  is_active: boolean;
}

interface AgentRosterModalProps {
  open: boolean;
  agents: AgentRosterItem[];
  availableStarterCount: number;
  models: ModelDescriptor[];
  onClose: () => void;
  onRefresh: () => void;
  onMentionAgent: (slug: string) => void;
}

const TIER_BADGE: Record<string, string> = {
  MANAGER: "border-[#FF790F]/50 bg-[#FF790F]/15 text-[#FF790F]",
  OPERATOR: "border-[#87C9AB]/50 bg-[#164E3F]/35 text-[#87C9AB]",
  ADVISOR: "border-[#5B6158] bg-[#1A1C1A] text-[#D6D9D2]",
};

export const AgentRosterModal: React.FC<AgentRosterModalProps> = ({
  open,
  agents,
  availableStarterCount,
  models,
  onClose,
  onRefresh,
  onMentionAgent,
}) => {
  const [tab, setTab] = useState<"roster" | "hire">("roster");
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [oneJob, setOneJob] = useState("");
  const [antiJobsText, setAntiJobsText] = useState(
    "Không tự ý sửa core/b01..b10 hay SYSTEM_LAW\nKhông tự ý gửi dữ liệu ra ngoài khi chưa duyệt"
  );
  const [tier, setTier] = useState<"ADVISOR" | "OPERATOR" | "MANAGER">("ADVISOR");
  const [modelId, setModelId] = useState("auto");
  const [errorMsg, setErrorMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleAddStarter4 = async () => {
    setBusy(true);
    try {
      await fetch("/api/v1/workspace/agents/add-starter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleHire = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const antiJobs = antiJobsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!name.trim() || !oneJob.trim() || antiJobs.length === 0) {
      setErrorMsg("Role Card 3 khóa bắt buộc có Tên, 1 Việc duy nhất và ít nhất 1 Việc CẤM LÀM.");
      return;
    }
    setBusy(true);
    try {
      const selectedModel = models.find((m) => m.model_id === modelId);
      const res = await fetch("/api/v1/workspace/agents/hire", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          role_title: roleTitle.trim() || "Specialist AI",
          one_job: oneJob.trim(),
          anti_jobs: antiJobs,
          permission_tier: tier,
          model_id: modelId,
          provider: selectedModel?.provider || "Auto (Quota Saver)",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.detail || data.error || "Không thể tuyển nhân sự.");
        return;
      }
      setName("");
      setRoleTitle("");
      setOneJob("");
      setTab("roster");
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleModelChange = async (agentId: string, nextModelId: string) => {
    const selectedModel = models.find((m) => m.model_id === nextModelId);
    await fetch(`/api/v1/workspace/agents/${agentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model_id: nextModelId,
        provider: selectedModel?.provider || "Auto (Quota Saver)",
      }),
    });
    onRefresh();
  };

  const handleDelete = async (agentId: string) => {
    await fetch(`/api/v1/workspace/agents/${agentId}`, { method: "DELETE" });
    onRefresh();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[84vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#30332E] bg-[#101211] text-[#F3EEDF] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#30332E] bg-[#080A09] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#164E3F]/40 text-[#87C9AB]">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">
                Kho Thuê Nhân Viên AI & Tổng Quản Grokbot ({agents.length})
              </h2>
              <p className="text-[11px] text-[#9EA49B]">
                Mỗi nhân viên gắn 1 Model từ kho 37+ model & khóa bởi Role Card 3 khóa
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {availableStarterCount > 0 && (
              <button
                type="button"
                onClick={handleAddStarter4}
                disabled={busy}
                className="rounded-lg bg-[#F3EEDF] px-3 py-1.5 text-xs font-semibold text-[#080A09] hover:bg-white disabled:opacity-50"
              >
                + Add {availableStarterCount}
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-md p-1.5 text-[#9EA49B] hover:bg-[#1A1C1A] hover:text-[#F3EEDF]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#30332E] bg-[#141715] px-5 text-xs">
          <button
            onClick={() => setTab("roster")}
            className={`mr-4 py-2.5 font-medium ${
              tab === "roster"
                ? "border-b-2 border-[#FF790F] text-[#FF790F]"
                : "text-[#9EA49B] hover:text-[#F3EEDF]"
            }`}
          >
            Đội ngũ hiện có ({agents.length})
          </button>
          <button
            onClick={() => setTab("hire")}
            className={`flex items-center gap-1 py-2.5 font-medium ${
              tab === "hire"
                ? "border-b-2 border-[#87C9AB] text-[#87C9AB]"
                : "text-[#9EA49B] hover:text-[#F3EEDF]"
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Tuyển nhân sự mới (Role Card 3 khóa)
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "roster" ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {agents.map((ag) => (
                <div
                  key={ag.agent_id}
                  className="flex flex-col justify-between rounded-xl border border-[#30332E] bg-[#080A09] p-3.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            ag.is_chief_of_staff
                              ? "bg-[#FF790F]/20 text-[#FF790F]"
                              : "bg-[#164E3F]/35 text-[#87C9AB]"
                          }`}
                        >
                          {ag.is_chief_of_staff ? <Crown className="h-4 w-4" /> : ag.avatar}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-semibold">
                            {ag.name}
                            <span className="font-mono text-[10px] text-[#87C9AB]">
                              @{ag.slug}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#9EA49B]">{ag.role_title}</div>
                        </div>
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          TIER_BADGE[ag.permission_tier] || TIER_BADGE.ADVISOR
                        }`}
                      >
                        {ag.permission_tier}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2 text-[11px]">
                      <div className="rounded-md bg-[#141715] p-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#87C9AB]">
                          1 Việc duy nhất
                        </div>
                        <div className="mt-0.5 text-[#E5E7EB]">{ag.one_job}</div>
                      </div>
                      <div className="rounded-md bg-[#141715] p-2">
                        <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#FF790F]">
                          <ShieldAlert className="h-3 w-3" />
                          Anti-Jobs (Cấm làm)
                        </div>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#B8BEB4]">
                          {ag.anti_jobs.map((aj, idx) => (
                            <li key={idx}>{aj}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#232622] pt-2.5">
                    <select
                      value={ag.model_id}
                      onChange={(e) => handleModelChange(ag.agent_id, e.target.value)}
                      className="max-w-[175px] truncate rounded-md border border-[#30332E] bg-[#141715] px-2 py-1 text-[11px] text-[#F3EEDF] outline-none"
                    >
                      <option value="auto">Auto (Quota Saver)</option>
                      {models.map((m) => (
                        <option key={m.model_id} value={m.model_id}>
                          {m.label || m.model_id}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onMentionAgent(ag.slug);
                          onClose();
                        }}
                        className="flex items-center gap-1 rounded-md bg-[#164E3F]/40 px-2.5 py-1 text-[11px] font-medium text-[#87C9AB] hover:bg-[#164E3F]/70"
                      >
                        <AtSign className="h-3 w-3" />
                        Gọi
                      </button>
                      {!ag.is_chief_of_staff && (
                        <button
                          type="button"
                          onClick={() => handleDelete(ag.agent_id)}
                          className="rounded-md p-1 text-[#82877D] hover:bg-[#2A1616] hover:text-[#EF4444]"
                          title="Cho nghỉ việc"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleHire} className="space-y-3.5">
              {errorMsg && (
                <div className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                  {errorMsg}
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#D6D9D2]">
                    Tên nhân viên AI *
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Minh Tài Chính, Lan QA..."
                    className="w-full rounded-lg border border-[#30332E] bg-[#080A09] px-3 py-2 text-xs text-[#F3EEDF] outline-none focus:border-[#FF790F]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#D6D9D2]">
                    Chức danh
                  </label>
                  <input
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="VD: Chuyên gia Kiểm thử & QA"
                    className="w-full rounded-lg border border-[#30332E] bg-[#080A09] px-3 py-2 text-xs text-[#F3EEDF] outline-none focus:border-[#FF790F]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#87C9AB]">
                  Khóa 1 — 1 Việc duy nhất (One Job) *
                </label>
                <input
                  value={oneJob}
                  onChange={(e) => setOneJob(e.target.value)}
                  placeholder="Mô tả gọn trong 1 câu đúng 1 nhiệm vụ chính..."
                  className="w-full rounded-lg border border-[#30332E] bg-[#080A09] px-3 py-2 text-xs text-[#F3EEDF] outline-none focus:border-[#87C9AB]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#FF790F]">
                  Khóa 2 — Danh sách việc CẤM LÀM (Anti-Jobs, mỗi dòng 1 điều) *
                </label>
                <textarea
                  rows={3}
                  value={antiJobsText}
                  onChange={(e) => setAntiJobsText(e.target.value)}
                  className="w-full rounded-lg border border-[#30332E] bg-[#080A09] p-2.5 text-xs text-[#F3EEDF] outline-none focus:border-[#FF790F]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#D6D9D2]">
                    Khóa 3 — Cấp quyền duyệt (Permission Tier)
                  </label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value as "ADVISOR" | "OPERATOR" | "MANAGER")}
                    className="w-full rounded-lg border border-[#30332E] bg-[#080A09] px-3 py-2 text-xs text-[#F3EEDF] outline-none"
                  >
                    <option value="ADVISOR">ADVISOR (Chỉ đọc, phân tích & tư vấn)</option>
                    <option value="OPERATOR">OPERATOR (Sửa file có kiểm soát + Rollback)</option>
                    <option value="MANAGER">MANAGER (Điều phối & đề xuất tuyển dụng)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#D6D9D2]">
                    Gắn Model từ kho 37+ model
                  </label>
                  <select
                    value={modelId}
                    onChange={(e) => setModelId(e.target.value)}
                    className="w-full rounded-lg border border-[#30332E] bg-[#080A09] px-3 py-2 text-xs text-[#F3EEDF] outline-none"
                  >
                    <option value="auto">Auto (Quota Saver)</option>
                    {models.map((m) => (
                      <option key={m.model_id} value={m.model_id}>
                        {m.label || m.model_id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex items-center gap-1.5 rounded-lg bg-[#87C9AB] px-4 py-2 text-xs font-semibold text-[#080A09] hover:bg-[#9dd6bc] disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {busy ? "Đang tuyển..." : "Xác nhận Tuyển Nhân Sự"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
