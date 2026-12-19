import React, { useEffect, useState } from "react";
import {
  Sparkles,
  X,
  Check,
  ScanSearch,
  Users,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  Sliders,
} from "lucide-react";

export interface OnboardingState {
  completed: boolean;
  current_step: number;
  language: string;
  autonomy_mode: "manual" | "auto";
  user_md: string;
  soul_md: string;
  scanned_sources: string[];
  updated_at_utc?: string;
}

interface OnboardingWizardModalProps {
  open: boolean;
  onClose: () => void;
  onCompleted: (state: OnboardingState) => void;
  onRosterChanged: () => void;
}

export const OnboardingWizardModal: React.FC<OnboardingWizardModalProps> = ({
  open,
  onClose,
  onCompleted,
  onRosterChanged,
}) => {
  const [step, setStep] = useState(1);
  const [language, setLanguage] = useState("vi");
  const [autonomyMode, setAutonomyMode] = useState<"manual" | "auto">("manual");
  const [userMd, setUserMd] = useState("");
  const [soulMd, setSoulMd] = useState("");
  const [sources, setSources] = useState<string[]>([]);
  const [scanning, setScanning] = useState(false);
  const [adding4, setAdding4] = useState(false);
  const [added4Msg, setAdded4Msg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/v1/workspace/onboarding")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setLanguage(data.language || "vi");
        setAutonomyMode(data.autonomy_mode === "auto" ? "auto" : "manual");
        setUserMd(data.user_md || "");
        setSoulMd(data.soul_md || "");
        setSources(Array.isArray(data.scanned_sources) ? data.scanned_sources : []);
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleScanLocal = async () => {
    setScanning(true);
    try {
      const res = await fetch("/api/v1/workspace/onboarding/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (res.ok) {
        const data = await res.json();
        setUserMd(data.user_md || "");
        setSoulMd(data.soul_md || "");
        setSources(Array.isArray(data.scanned_sources) ? data.scanned_sources : []);
      }
    } finally {
      setScanning(false);
    }
  };

  const handleAddStarter4 = async () => {
    setAdding4(true);
    try {
      const res = await fetch("/api/v1/workspace/agents/add-starter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (res.ok) {
        const data = await res.json();
        setAdded4Msg(
          data.added_count > 0
            ? `Đã tuyển ngay ${data.added_count} nhân viên mẫu (Dario, Riot, Clodie, Hachimi)!`
            : "Đội 4 nhân viên mẫu đã sẵn sàng trong AI Team."
        );
        onRosterChanged();
      }
    } finally {
      setAdding4(false);
    }
  };

  const handleComplete = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/v1/workspace/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          completed: true,
          current_step: 3,
          language,
          autonomy_mode: autonomyMode,
          user_md: userMd,
          soul_md: soulMd,
          scanned_sources: sources,
        }),
      });
      if (res.ok) {
        const saved = await res.json();
        onCompleted(saved);
        onClose();
      }
    } finally {
      setSaving(false);
    }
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
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#30332E] bg-[#101211] text-[#F3EEDF] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#30332E] bg-[#080A09] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF790F]/15 text-[#FF790F]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">
                RON-SHO Workspace — Thiết Lập Nhanh 3 Bước
              </h2>
              <p className="text-[11px] text-[#9EA49B]">
                Bước {step}/3 · Hợp nhất LobeHub UX & Tổng Quản Grokbot
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-[#9EA49B] hover:bg-[#1A1C1A] hover:text-[#F3EEDF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-3 border-b border-[#30332E] bg-[#141715] text-[11px]">
          {[
            { id: 1, label: "1. Ngôn ngữ & Chế độ" },
            { id: 2, label: "2. Quét USER & SOUL" },
            { id: 3, label: "3. Tổng Quản & Add 4" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setStep(item.id)}
              className={`flex items-center justify-center gap-1.5 py-2.5 font-medium transition ${
                step === item.id
                  ? "border-b-2 border-[#FF790F] text-[#FF790F]"
                  : step > item.id
                  ? "text-[#87C9AB]"
                  : "text-[#82877D]"
              }`}
            >
              {step > item.id && <Check className="h-3.5 w-3.5" />}
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="max-h-[62vh] overflow-y-auto p-5">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#D6D9D2]">
                  Ngôn ngữ giao tiếp mặc định
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full rounded-lg border border-[#30332E] bg-[#080A09] px-3 py-2 text-xs text-[#F3EEDF] outline-none focus:border-[#FF790F]"
                >
                  <option value="vi">Tiếng Việt (Khuyên dùng)</option>
                  <option value="en">English</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#D6D9D2]">
                  <Sliders className="h-3.5 w-3.5 text-[#FF790F]" />
                  Chế độ vận hành Đội AI (Thủ công / Tự động)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAutonomyMode("manual")}
                    className={`rounded-lg border p-3 text-left transition ${
                      autonomyMode === "manual"
                        ? "border-[#FF790F] bg-[#FF790F]/10"
                        : "border-[#30332E] bg-[#080A09] hover:border-[#4A4F47]"
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#F3EEDF]">
                      Thủ công (Manual · An toàn)
                    </div>
                    <p className="mt-1 text-[11px] text-[#9EA49B]">
                      AI luôn xin duyệt trước khi sửa file, chạy lệnh hoặc tuyển nhân viên mới.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutonomyMode("auto")}
                    className={`rounded-lg border p-3 text-left transition ${
                      autonomyMode === "auto"
                        ? "border-[#87C9AB] bg-[#164E3F]/30"
                        : "border-[#30332E] bg-[#080A09] hover:border-[#4A4F47]"
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#87C9AB]">
                      Tự động (Auto · Tổng Quản)
                    </div>
                    <p className="mt-1 text-[11px] text-[#9EA49B]">
                      Tổng Quản tự chạy tool chỉ đọc, kiểm chứng & chỉ báo khi có thay đổi lớn.
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-[#30332E] bg-[#080A09] p-3">
                <div>
                  <div className="text-xs font-semibold text-[#F3EEDF]">
                    Tự động quét Workspace Local & Git
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#9EA49B]">
                    Đọc cấu trúc thư mục, AGENTS.md, git config & skills để sinh USER.md và SOUL.md thật.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleScanLocal}
                  disabled={scanning}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#FF790F] px-3 py-1.5 text-xs font-semibold text-[#080A09] hover:bg-[#ff8c33] disabled:opacity-50"
                >
                  <ScanSearch className="h-3.5 w-3.5" />
                  {scanning ? "Đang quét..." : "Quét ngay"}
                </button>
              </div>

              {sources.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {sources.map((s) => (
                    <span
                      key={s}
                      className="rounded-full border border-[#164E3F] bg-[#164E3F]/25 px-2.5 py-0.5 text-[10px] text-[#87C9AB]"
                    >
                      ✓ {s}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#87C9AB]">
                    USER.md (Hồ sơ chủ nhân)
                  </label>
                  <textarea
                    rows={6}
                    value={userMd}
                    onChange={(e) => setUserMd(e.target.value)}
                    placeholder="Bấm 'Quét ngay' hoặc tự nhập phong cách làm việc của anh..."
                    className="w-full rounded-lg border border-[#30332E] bg-[#080A09] p-2.5 font-mono text-[11px] text-[#F3EEDF] outline-none focus:border-[#87C9AB]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#FF790F]">
                    SOUL.md (Luật vận hành đội AI)
                  </label>
                  <textarea
                    rows={6}
                    value={soulMd}
                    onChange={(e) => setSoulMd(e.target.value)}
                    placeholder="Bấm 'Quét ngay' hoặc nhập nguyên tắc bất biến của đội AI..."
                    className="w-full rounded-lg border border-[#30332E] bg-[#080A09] p-2.5 font-mono text-[11px] text-[#F3EEDF] outline-none focus:border-[#FF790F]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-lg border border-[#164E3F] bg-[#164E3F]/15 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#87C9AB]">
                  <ShieldCheck className="h-4 w-4" />
                  Tổng Quản Grokbot (Chief of Staff · @chief) đã sẵn sàng
                </div>
                <p className="mt-1 text-[11px] text-[#D6D9D2]">
                  Mỗi nhân viên AI mới đều bị khóa bởi <b>Role Card 3 khóa</b>: 1 việc duy nhất ·
                  Danh sách việc CẤM LÀM (Anti-Jobs) · Cấp quyền duyệt (ADVISOR / OPERATOR / MANAGER).
                </p>
              </div>

              <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F3EEDF]">
                      <Users className="h-4 w-4 text-[#FF790F]" />
                      Tuyển nhanh đội mẫu 4 Nhân viên AI (Add 4)
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#9EA49B]">
                      @dario (Định lượng KPI) · @riot (Phản biện Kiến trúc) · @clodie (Kỹ sư Code) · @hachimi (Nghiên cứu Hồ sơ)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddStarter4}
                    disabled={adding4}
                    className="shrink-0 rounded-lg bg-[#F3EEDF] px-3.5 py-1.5 text-xs font-semibold text-[#080A09] hover:bg-white disabled:opacity-50"
                  >
                    {adding4 ? "Đang tuyển..." : "Add 4"}
                  </button>
                </div>
                {added4Msg && (
                  <div className="mt-2.5 rounded-md bg-[#164E3F]/30 px-2.5 py-1.5 text-[11px] text-[#87C9AB]">
                    ✓ {added4Msg}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#30332E] bg-[#080A09] px-5 py-3.5">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep(step - 1) : onClose())}
            className="flex items-center gap-1 rounded-lg border border-[#30332E] px-3 py-1.5 text-xs text-[#D6D9D2] hover:bg-[#1A1C1A]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {step > 1 ? "Quay lại" : "Bỏ qua"}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="flex items-center gap-1 rounded-lg bg-[#FF790F] px-4 py-1.5 text-xs font-semibold text-[#080A09] hover:bg-[#ff8c33]"
            >
              Tiếp tục
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleComplete}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-[#87C9AB] px-4 py-1.5 text-xs font-semibold text-[#080A09] hover:bg-[#9dd6bc] disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? "Đang lưu..." : "Hoàn tất & Vào làm việc"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
