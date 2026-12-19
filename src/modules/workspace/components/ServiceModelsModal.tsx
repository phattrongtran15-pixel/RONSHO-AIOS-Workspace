import React, { useEffect, useState } from "react";
import { Cpu, X, Check, BrainCircuit } from "lucide-react";
import type { ModelDescriptor } from "../contracts/harness";

interface ServiceModelsModalProps {
  open: boolean;
  models: ModelDescriptor[];
  onClose: () => void;
}

export const ServiceModelsModal: React.FC<ServiceModelsModalProps> = ({
  open,
  models,
  onClose,
}) => {
  const [mainModel, setMainModel] = useState("auto");
  const [flashModel, setFlashModel] = useState("gemini-3.8-flash");
  const [visionModel, setVisionModel] = useState("gemini-3.8-flash");
  const [memoryAgg, setMemoryAgg] = useState<"low" | "medium" | "high">("medium");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/v1/workspace/service-models")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const sm = data?.service_models;
        if (!sm) return;
        setMainModel(sm.main_model || "auto");
        setFlashModel(sm.flash_model || "gemini-3.8-flash");
        setVisionModel(sm.vision_model || "gemini-3.8-flash");
        if (sm.memory_aggressiveness === "low" || sm.memory_aggressiveness === "high") {
          setMemoryAgg(sm.memory_aggressiveness);
        } else {
          setMemoryAgg("medium");
        }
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

  const handleSave = async () => {
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await fetch("/api/v1/workspace/service-models", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          main_model: mainModel,
          flash_model: flashModel,
          vision_model: visionModel,
          memory_aggressiveness: memoryAgg,
        }),
      });
      if (res.ok) {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 1800);
      }
    } finally {
      setSaving(false);
    }
  };

  const renderSelect = (
    label: string,
    hint: string,
    value: string,
    onChange: (v: string) => void
  ) => (
    <div>
      <label className="block text-xs font-semibold text-[#F3EEDF]">{label}</label>
      <p className="mb-1.5 text-[11px] text-[#9EA49B]">{hint}</p>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[#30332E] bg-[#080A09] px-3 py-2 text-xs text-[#F3EEDF] outline-none focus:border-[#FF790F]"
      >
        <option value="auto">Auto (Quota Saver)</option>
        {models.map((m) => (
          <option key={m.model_id} value={m.model_id}>
            {m.label || m.model_id} ({m.provider})
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-xl border border-[#30332E] bg-[#101211] text-[#F3EEDF] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#30332E] bg-[#080A09] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF790F]/15 text-[#FF790F]">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Phân Vai Mô Hình Dịch Vụ & Bộ Nhớ</h2>
              <p className="text-[11px] text-[#9EA49B]">
                Tách riêng Model Chính · Flash (Dịch/Đặt tên) · Vision Nghiệm thu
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

        <div className="space-y-4 p-5">
          {renderSelect(
            "Mô hình Chính (Main Model)",
            "Dùng cho lập luận sâu, viết code, tổng hợp đa AI.",
            mainModel,
            setMainModel
          )}
          {renderSelect(
            "Mô hình Flash (Dịch / Tóm tắt / Đặt tên)",
            "Chạy siêu nhanh 0đ cho nút Dịch tin nhắn, tóm tắt phiên và trích xuất trí nhớ.",
            flashModel,
            setFlashModel
          )}
          {renderSelect(
            "Mô hình Nghiệm thu & Ảnh (Vision / Verifier)",
            "Dùng đọc ảnh chụp màn hình và kiểm tra thành phẩm trực quan.",
            visionModel,
            setVisionModel
          )}

          <div className="rounded-lg border border-[#30332E] bg-[#080A09] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#87C9AB]">
              <BrainCircuit className="h-3.5 w-3.5" />
              Độ chủ động ghi nhớ (Memory Aggressiveness)
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "low", label: "Thấp", desc: "Chỉ nhớ khi yêu cầu" },
                  { id: "medium", label: "Trung bình", desc: "Cân bằng (Khuyên dùng)" },
                  { id: "high", label: "Cao", desc: "Tự ghi mọi gu & ngữ cảnh" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMemoryAgg(opt.id)}
                  className={`rounded-lg border p-2 text-left transition ${
                    memoryAgg === opt.id
                      ? "border-[#87C9AB] bg-[#164E3F]/30"
                      : "border-[#30332E] bg-[#101211] hover:border-[#4A4F47]"
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="mt-0.5 text-[10px] text-[#9EA49B]">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#30332E] bg-[#080A09] px-5 py-3.5">
          <span className="text-[11px] text-[#87C9AB]">
            {savedNotice ? "✓ Đã lưu vào AIOS.db" : ""}
          </span>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="flex items-center gap-1.5 rounded-lg bg-[#FF790F] px-4 py-1.5 text-xs font-semibold text-[#080A09] hover:bg-[#ff8c33] disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            {saving ? "Đang lưu..." : "Lưu cấu hình"}
          </button>
        </div>
      </div>
    </div>
  );
};
