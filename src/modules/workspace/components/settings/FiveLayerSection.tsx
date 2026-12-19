import React, { useEffect, useState } from "react";
import {
  Brain,
  Cpu,
  GitBranch,
  Layers,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Shield,
  Sparkles,
} from "lucide-react";
import {
  DEFAULT_FIVE_LAYERS,
  type FiveLayerEngineeringConfig,
  type WorkspacePreferences,
} from "./types";
import { PanoramaFourRingCard } from "./PanoramaFourRingCard";

interface FiveLayerSectionProps {
  preferences: WorkspacePreferences;
  onUpdatePreferences: (patch: Partial<WorkspacePreferences>) => void;
}

interface SelfManifestSummary {
  frontend?: { components_count?: number };
  backend?: { modules_count?: number };
  short_term_memory?: { default_history_window_messages?: number };
}

type LayerKey = "prompt" | "context" | "harness" | "loop" | "graph";

interface LayerMeta {
  key: LayerKey;
  level: number;
  humanTitle: string;
  techName: string;
  shortTag: string;
  analogy: string;
  whereItActs: string;
  realFeel: string;
  icon: React.FC<{ className?: string }>;
  ringBorder: string;
  ringBg: string;
  activeRing: string;
  badgeClass: string;
  textAccent: string;
}

const LAYER_META: Record<LayerKey, LayerMeta> = {
  graph: {
    key: "graph",
    level: 5,
    humanTitle: "Dây chuyền & Lưu mốc",
    techName: "Graph Engineering",
    shortTag: "Chia chặng · Hỏng đâu chạy lại đó",
    analogy:
      "Giống dây chuyền có trạm lưu mốc: việc lớn được chia thành từng chặng rõ ràng, trục trặc chặng nào chỉ chạy lại đúng chặng đó.",
    whereItActs:
      "Ăn vào: Sổ lưu mốc checkpoint theo từng phiên chạy và chuỗi công đoạn Plan → Build → Verify → Report.",
    realFeel:
      "Khi giao tác vụ nhiều bước, hệ thống giữ nguyên nhịp từng chặng và ghi dấu lại trạng thái sau mỗi bước.",
    icon: GitBranch,
    ringBorder: "border-rose-400/50 dark:border-rose-500/40",
    ringBg: "bg-rose-50/70 dark:bg-rose-950/20",
    activeRing: "ring-2 ring-rose-500 border-rose-500 dark:border-rose-400 bg-rose-100/75 dark:bg-rose-950/45",
    badgeClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
    textAccent: "text-rose-600 dark:text-rose-400",
  },
  loop: {
    key: "loop",
    level: 4,
    humanTitle: "Tự kiểm & Sửa sai",
    techName: "Loop Engineering",
    shortTag: "Làm → Đo lại → Sửa tới khi đạt",
    analogy:
      "Giống người thợ biết tự đo lại thước: làm xong tự kiểm tra kết quả, chưa đạt thì tự sửa tiếp trong giới hạn số vòng an toàn.",
    whereItActs:
      "Ăn vào: Vòng lặp gọi công cụ tự động ở backend, đầu dò lỗi 0-Token trên cả 4 Vòng (App · System_AIOS · 8 Nhà AI · Khiên Virus) cùng trần số vòng an toàn.",
    realFeel:
      "AI không dừng sau 1 lần gọi thử mà biết tự đọc kết quả công cụ, xử lý tiếp rồi mới chốt câu trả lời cho anh.",
    icon: RefreshCw,
    ringBorder: "border-violet-400/50 dark:border-violet-500/40",
    ringBg: "bg-violet-50/70 dark:bg-violet-950/20",
    activeRing: "ring-2 ring-violet-500 border-violet-500 dark:border-violet-400 bg-violet-100/75 dark:bg-violet-950/45",
    badgeClass: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
    textAccent: "text-violet-600 dark:text-violet-400",
  },
  harness: {
    key: "harness",
    level: 3,
    humanTitle: "Tay chân & Áo giáp",
    techName: "Harness Engineering",
    shortTag: "Công cụ, phân quyền & tường lửa",
    analogy:
      "Giống hộp đồ nghề kèm áo giáp bảo vệ: cấp tay chân (đọc/sửa file, chạy lệnh) và dựng tường lửa chặn thao tác nguy hiểm.",
    whereItActs:
      "Ăn vào: Bộ công cụ Tier-1/MCP, chế độ quyền Turbo/Review, tường lửa B03 và luật GP-07 (không tự chấm đậu).",
    realFeel:
      "Cùng 1 model AI nhưng nhờ lớp này mới có thể thao tác thật trên máy anh mà vẫn bị khóa cứng trước lệnh phá hủy.",
    icon: Shield,
    ringBorder: "border-emerald-400/50 dark:border-emerald-500/40",
    ringBg: "bg-emerald-50/70 dark:bg-emerald-950/20",
    activeRing: "ring-2 ring-emerald-500 border-emerald-500 dark:border-emerald-400 bg-emerald-100/75 dark:bg-emerald-950/45",
    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    textAccent: "text-emerald-600 dark:text-emerald-400",
  },
  context: {
    key: "context",
    level: 2,
    humanTitle: "Trí nhớ & Bàn làm việc",
    techName: "Context Engineering",
    shortTag: "Bày đúng hồ sơ, dọn sạch nhiễu",
    analogy:
      "Giống cái bàn làm việc gọn gàng: chỉ bày đúng hồ sơ đang cần, tự tóm tắt chuyện cũ để đầu óc model không bị loãng.",
    whereItActs:
      "Ăn vào: Tuyên ngôn Nhiệm vụ & Bản đồ Radar 4 Vòng Đồng Tâm, cửa sổ nhớ (6–40 tin), tóm tắt phiên chat SQLite và tự quét kiến trúc (Self-Manifest).",
    realFeel:
      "Chat dài mấy chục lượt AI vẫn nhớ mạch đầu và khi anh hỏi về chính app thì AI biết rõ cấu trúc của mình.",
    icon: Brain,
    ringBorder: "border-sky-400/50 dark:border-sky-500/40",
    ringBg: "bg-sky-50/70 dark:bg-sky-950/20",
    activeRing: "ring-2 ring-sky-500 border-sky-500 dark:border-sky-400 bg-sky-100/75 dark:bg-sky-950/45",
    badgeClass: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    textAccent: "text-sky-600 dark:text-sky-400",
  },
  prompt: {
    key: "prompt",
    level: 1,
    humanTitle: "Cách nói & Vai trò",
    techName: "Prompt Engineering",
    shortTag: "Dặn rõ việc, giọng điệu & khuôn",
    analogy:
      "Giống tờ giấy giao việc đặt sát tai model: dặn rõ đóng vai gì, xưng hô ra sao, trả lời gọn hay chi tiết.",
    whereItActs:
      "Ăn vào: Giọng điệu, cách xưng hô (em – anh), định dạng câu trả lời và các ràng buộc không bịa số liệu.",
    realFeel:
      "Thay đổi ở lớp này tác động ngay tức thì lên cách AI nói chuyện với anh ở lượt chat kế tiếp.",
    icon: MessageSquareText,
    ringBorder: "border-[#FF790F]/55 dark:border-[#FF790F]/45",
    ringBg: "bg-orange-50/75 dark:bg-orange-950/25",
    activeRing: "ring-2 ring-[#FF790F] border-[#FF790F] bg-orange-100/80 dark:bg-orange-950/45",
    badgeClass: "bg-[#FF790F]/15 text-[#C85A00] dark:text-[#FF9A44]",
    textAccent: "text-[#D96200] dark:text-[#FF8C2B]",
  },
};

const LAYER_ORDER_OUTSIDE_IN: LayerKey[] = ["graph", "loop", "harness", "context", "prompt"];
const LAYER_ORDER_INSIDE_OUT: LayerKey[] = ["prompt", "context", "harness", "loop", "graph"];

export const FiveLayerSection: React.FC<FiveLayerSectionProps> = ({
  preferences,
  onUpdatePreferences,
}) => {
  const cfg: FiveLayerEngineeringConfig = preferences.fiveLayers ?? DEFAULT_FIVE_LAYERS;
  const [manifest, setManifest] = useState<SelfManifestSummary | null>(null);
  const [selectedLayer, setSelectedLayer] = useState<LayerKey>("prompt");
  const [showAllEditor, setShowAllEditor] = useState(false);

  useEffect(() => {
    fetch("/api/v1/workspace/self-manifest")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok) setManifest(d);
      })
      .catch(() => {});
  }, []);

  const update = (next: FiveLayerEngineeringConfig) => {
    onUpdatePreferences({ fiveLayers: next });
  };

  const getStatusPill = (key: LayerKey): { label: string; active: boolean } => {
    if (!cfg.enabled) return { label: "Tạm tắt", active: false };
    switch (key) {
      case "prompt":
        return { label: "Đang bật", active: true };
      case "context":
        return {
          label: `${cfg.context.historyWindow} tin${cfg.context.autoSummarize ? " · Tóm tắt" : ""}`,
          active: true,
        };
      case "harness":
        return {
          label: cfg.harness.enforceGp07 ? "GP-07 Bật" : "Cơ bản",
          active: true,
        };
      case "loop":
        return cfg.loop.enabled
          ? { label: `Tối đa ${cfg.loop.maxIterations} vòng`, active: true }
          : { label: "Đang tắt", active: false };
      case "graph":
        return cfg.graph.enabled
          ? {
              label: cfg.graph.checkpointEachStage ? "Lưu mốc" : "Bật dây chuyền",
              active: true,
            }
          : { label: "Đang tắt", active: false };
    }
  };

  const renderLayerEditor = (key: LayerKey) => {
    const meta = LAYER_META[key];
    const Icon = meta.icon;
    const pill = getStatusPill(key);

    return (
      <div
        key={key}
        className="rounded-xl border border-[#D4D1C7] dark:border-[#2A2D28] bg-white dark:bg-[#141715] p-4 space-y-3.5"
      >
        {/* Human-friendly header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className={`w-8 h-8 rounded-lg ${meta.badgeClass} inline-flex items-center justify-center shrink-0 mt-0.5`}>
              <Icon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`text-xs font-semibold ${meta.textAccent}`}>
                  Lớp {meta.level}: {meta.humanTitle}
                </span>
                <span className="text-[10.5px] font-mono text-[#6E736B] dark:text-[#82877D]">
                  ({meta.techName})
                </span>
              </div>
              <p className="text-[11.5px] text-[#3F443E] dark:text-[#C5C8BF] italic mt-1 leading-relaxed">
                “{meta.analogy}”
              </p>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold shrink-0 ${
              pill.active
                ? meta.badgeClass
                : "bg-[#E5E2D9] dark:bg-[#1E211E] text-[#6E736B] dark:text-[#82877D]"
            }`}
          >
            {pill.label}
          </span>
        </div>

        {/* Where it acts + Real feel */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] leading-relaxed">
          <div className="rounded-lg bg-[#F4F2EC] dark:bg-[#0E100F] border border-[#E2DFD6] dark:border-[#232622] px-3 py-2 text-[#2E322D] dark:text-[#D5D8CF]">
            {meta.whereItActs}
          </div>
          <div className="rounded-lg bg-[#F4F2EC] dark:bg-[#0E100F] border border-[#E2DFD6] dark:border-[#232622] px-3 py-2 text-[#4A4E48] dark:text-[#A8ACA3]">
            <span className="font-semibold text-[#111312] dark:text-[#F3EEDF]">Cảm nhận khi chat: </span>
            {meta.realFeel}
          </div>
        </div>

        {/* Layer-specific controls */}
        {key === "prompt" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-[#4A4E48] dark:text-[#A8ACA3]">
                Đóng vai gì (Role)
              </span>
              <input
                type="text"
                value={cfg.prompt.role}
                onChange={(e) => update({ ...cfg, prompt: { ...cfg.prompt, role: e.target.value } })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F4F2EC] dark:bg-[#0E100F] border border-[#D4D1C7] dark:border-[#2E312C] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-[#4A4E48] dark:text-[#A8ACA3]">
                Giọng điệu &amp; xưng hô
              </span>
              <input
                type="text"
                value={cfg.prompt.tone}
                onChange={(e) => update({ ...cfg, prompt: { ...cfg.prompt, tone: e.target.value } })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F4F2EC] dark:bg-[#0E100F] border border-[#D4D1C7] dark:border-[#2E312C] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-[#4A4E48] dark:text-[#A8ACA3]">
                Cách trình bày câu trả lời
              </span>
              <input
                type="text"
                value={cfg.prompt.outputFormat}
                onChange={(e) => update({ ...cfg, prompt: { ...cfg.prompt, outputFormat: e.target.value } })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F4F2EC] dark:bg-[#0E100F] border border-[#D4D1C7] dark:border-[#2E312C] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-[#4A4E48] dark:text-[#A8ACA3]">
                Nguyên tắc không được vượt
              </span>
              <input
                type="text"
                value={cfg.prompt.constraints}
                onChange={(e) => update({ ...cfg, prompt: { ...cfg.prompt, constraints: e.target.value } })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F4F2EC] dark:bg-[#0E100F] border border-[#D4D1C7] dark:border-[#2E312C] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              />
            </label>
          </div>
        )}

        {key === "context" && (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <label className="space-y-1 block">
                <span className="text-[11px] font-medium text-[#4A4E48] dark:text-[#A8ACA3]">
                  Nhớ gần nhất: <strong className="text-[#111312] dark:text-[#F3EEDF]">{cfg.context.historyWindow} tin</strong>
                </span>
                <input
                  type="range"
                  min={6}
                  max={40}
                  step={2}
                  value={cfg.context.historyWindow}
                  onChange={(e) =>
                    update({
                      ...cfg,
                      context: { ...cfg.context, historyWindow: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#FF790F]"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-[#111312] dark:text-[#F3EEDF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.context.autoSummarize}
                  onChange={(e) =>
                    update({ ...cfg, context: { ...cfg.context, autoSummarize: e.target.checked } })
                  }
                  className="accent-[#FF790F]"
                />
                <span>Tự tóm tắt phiên chat</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#111312] dark:text-[#F3EEDF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.context.selfManifestEnabled}
                  onChange={(e) =>
                    update({
                      ...cfg,
                      context: { ...cfg.context, selfManifestEnabled: e.target.checked },
                    })
                  }
                  className="accent-[#FF790F]"
                />
                <span>Tự biết kiến trúc app</span>
              </label>
            </div>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-[#4A4E48] dark:text-[#A8ACA3]">
                Quy tắc chọn lọc thông tin đưa lên bàn
              </span>
              <input
                type="text"
                value={cfg.context.pinnedContextRules}
                onChange={(e) =>
                  update({ ...cfg, context: { ...cfg.context, pinnedContextRules: e.target.value } })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F4F2EC] dark:bg-[#0E100F] border border-[#D4D1C7] dark:border-[#2E312C] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              />
            </label>
          </div>
        )}

        {key === "harness" && (
          <div className="space-y-3 pt-1">
            <label className="flex items-center gap-2 text-xs text-[#111312] dark:text-[#F3EEDF] cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.harness.enforceGp07}
                onChange={(e) =>
                  update({ ...cfg, harness: { ...cfg.harness, enforceGp07: e.target.checked } })
                }
                className="accent-[#FF790F]"
              />
              <span>Khóa luật GP-07 (Người làm không được tự chấm đậu)</span>
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-[#4A4E48] dark:text-[#A8ACA3]">
                Luật vận hành &amp; rào chắn an toàn
              </span>
              <input
                type="text"
                value={cfg.harness.policyRules}
                onChange={(e) =>
                  update({ ...cfg, harness: { ...cfg.harness, policyRules: e.target.value } })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F4F2EC] dark:bg-[#0E100F] border border-[#D4D1C7] dark:border-[#2E312C] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              />
            </label>
          </div>
        )}

        {key === "loop" && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-[#111312] dark:text-[#F3EEDF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.loop.enabled}
                  onChange={(e) =>
                    update({ ...cfg, loop: { ...cfg.loop, enabled: e.target.checked } })
                  }
                  className="accent-[#FF790F]"
                />
                <span>Cho phép AI tự lặp để kiểm tra &amp; sửa sai</span>
              </label>
              <span className="text-[11px] font-mono text-[#4A4E48] dark:text-[#A8ACA3]">
                Trần tối đa: <strong className="text-[#111312] dark:text-[#F3EEDF]">{cfg.loop.maxIterations} vòng</strong>
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={cfg.loop.maxIterations}
              onChange={(e) =>
                update({ ...cfg, loop: { ...cfg.loop, maxIterations: Number(e.target.value) } })
              }
              className="w-full accent-[#FF790F]"
            />
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-[#4A4E48] dark:text-[#A8ACA3]">
                Khi nào thì dừng vòng lặp?
              </span>
              <input
                type="text"
                value={cfg.loop.stopCriteria}
                onChange={(e) =>
                  update({ ...cfg, loop: { ...cfg.loop, stopCriteria: e.target.value } })
                }
                placeholder="Tiêu chuẩn dừng vòng lặp"
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F4F2EC] dark:bg-[#0E100F] border border-[#D4D1C7] dark:border-[#2E312C] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              />
            </label>
          </div>
        )}

        {key === "graph" && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs text-[#111312] dark:text-[#F3EEDF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.graph.enabled}
                  onChange={(e) =>
                    update({ ...cfg, graph: { ...cfg.graph, enabled: e.target.checked } })
                  }
                  className="accent-[#FF790F]"
                />
                <span>Bật dây chuyền nhiều chặng</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#111312] dark:text-[#F3EEDF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.graph.checkpointEachStage}
                  onChange={(e) =>
                    update({
                      ...cfg,
                      graph: { ...cfg.graph, checkpointEachStage: e.target.checked },
                    })
                  }
                  className="accent-[#FF790F]"
                />
                <span>Lưu mốc sau mỗi chặng</span>
              </label>
            </div>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-[#4A4E48] dark:text-[#A8ACA3]">
                Thứ tự các chặng trên dây chuyền
              </span>
              <input
                type="text"
                value={cfg.graph.pipelineStages}
                onChange={(e) =>
                  update({ ...cfg, graph: { ...cfg.graph, pipelineStages: e.target.value } })
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F4F2EC] dark:bg-[#0E100F] border border-[#D4D1C7] dark:border-[#2E312C] text-xs text-[#111312] dark:text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
              />
            </label>
          </div>
        )}
      </div>
    );
  };

  // Recursive nested-shell visual (5 concentric frames wrapping the AI Model core)
  const renderNestedShells = (index: number): React.ReactNode => {
    if (index >= LAYER_ORDER_OUTSIDE_IN.length) {
      return (
        <div
          data-testid="five-layer-model-core"
          className="rounded-xl border-2 border-dashed border-[#FF790F]/70 bg-[#141715] text-[#F3EEDF] px-3 py-3 text-center shadow-inner"
        >
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF9A44]">
            <Cpu className="w-4 h-4" />
            <span>LÕI MODEL AI</span>
          </div>
          <p className="text-[10.5px] text-[#B8BCB3] mt-0.5 leading-snug">
            Gemini · Groq · OpenRouter · Ollama — chỉ mạnh thật sự khi có đủ 5 lớp vỏ bao quanh
          </p>
        </div>
      );
    }

    const key = LAYER_ORDER_OUTSIDE_IN[index];
    const meta = LAYER_META[key];
    const Icon = meta.icon;
    const isSelected = selectedLayer === key;
    const pill = getStatusPill(key);

    return (
      <div
        key={key}
        data-testid={`five-layer-ring-${key}`}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedLayer(key);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            setSelectedLayer(key);
          }
        }}
        className={`rounded-2xl border p-2 sm:p-2.5 transition-all cursor-pointer select-none ${
          isSelected ? meta.activeRing : `${meta.ringBorder} ${meta.ringBg} hover:brightness-95 dark:hover:brightness-110`
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-1 pb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Icon className={`w-3.5 h-3.5 shrink-0 ${meta.textAccent}`} />
            <span className={`text-[11.5px] font-semibold truncate ${meta.textAccent}`}>
              Lớp {meta.level} · {meta.humanTitle}
            </span>
            <span className="hidden sm:inline text-[10px] text-[#5B6059] dark:text-[#9A9E96] truncate">
              — {meta.shortTag}
            </span>
          </div>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-semibold shrink-0 ${
              pill.active
                ? meta.badgeClass
                : "bg-[#E5E2D9] dark:bg-[#1E211E] text-[#6E736B] dark:text-[#82877D]"
            }`}
          >
            {pill.label}
          </span>
        </div>
        {renderNestedShells(index + 1)}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header + Master Switch */}
      <div className="rounded-xl border border-[#D4D1C7] dark:border-[#2A2D28] bg-white dark:bg-[#141715] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#FF790F] shrink-0" />
            <h4 className="text-sm font-semibold text-[#111312] dark:text-[#F3EEDF]">
              5 Lớp Bao Quanh Lõi Model
            </h4>
          </div>
          <p className="text-[11.5px] text-[#5B6059] dark:text-[#8E938A] leading-relaxed">
            Bấm trực tiếp vào từng vòng lồng nhau bên dưới để thấy rõ lớp đó đóng vai gì, ăn vào chỗ nào trong app và tinh chỉnh ngay.
          </p>
          {manifest && (
            <div className="pt-0.5 flex flex-wrap items-center gap-2 text-[10.5px] font-mono text-[#164E3F] dark:text-[#87C9AB]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#164E3F]/10 dark:bg-[#87C9AB]/10">
                <Sparkles className="w-3 h-3" />
                App tự quét: {manifest.frontend?.components_count ?? "?"} giao diện · {manifest.backend?.modules_count ?? "?"} module lõi
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => update({ ...cfg, enabled: !cfg.enabled })}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors ${
              cfg.enabled
                ? "bg-[#FF790F] text-[#080A09]"
                : "bg-[#E5E2D9] dark:bg-[#1E211E] text-[#555A53] dark:text-[#9A9E96]"
            }`}
          >
            {cfg.enabled ? "ĐANG BẬT" : "TẠM TẮT"}
          </button>
          <button
            type="button"
            onClick={() => setShowAllEditor((prev) => !prev)}
            className="px-2.5 py-1.5 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#4A4E48] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF] hover:bg-[#ECE9E0] dark:hover:bg-[#1A1C1A] transition-colors"
          >
            {showAllEditor ? "Xem theo vòng chọn" : "Mở cả 5 lớp"}
          </button>
          <button
            type="button"
            onClick={() => update(DEFAULT_FIVE_LAYERS)}
            title="Khôi phục cấu hình 5 lớp mặc định"
            className="px-2.5 py-1.5 rounded-lg border border-[#D4D1C7] dark:border-[#30332E] text-xs text-[#4A4E48] dark:text-[#A8ACA3] hover:text-[#111312] dark:hover:text-[#F3EEDF] hover:bg-[#ECE9E0] dark:hover:bg-[#1A1C1A] inline-flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Mặc định</span>
          </button>
        </div>
      </div>

      {/* 4-Ring Concentric Mission & Situational Radar (Layer 2 Context x Layer 4 Loop) */}
      <PanoramaFourRingCard highlightedLayer={selectedLayer} />

      {/* Interactive Nested Shell Map */}
      <div
        data-testid="five-layer-nested-map"
        className="rounded-xl border border-[#D4D1C7] dark:border-[#2A2D28] bg-white dark:bg-[#141715] p-3.5 sm:p-4 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6059] dark:text-[#9A9E96]">
            Bản đồ 5 lớp lồng nhau (bấm vòng nào, chỉnh lớp đó)
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {LAYER_ORDER_INSIDE_OUT.map((k) => {
              const m = LAYER_META[k];
              const active = selectedLayer === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setSelectedLayer(k);
                    setShowAllEditor(false);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium transition-colors ${
                    active
                      ? `${m.badgeClass} font-semibold`
                      : "text-[#5B6059] dark:text-[#8E938A] hover:bg-[#ECE9E0] dark:hover:bg-[#1D201D]"
                  }`}
                >
                  L{m.level}
                </button>
              );
            })}
          </div>
        </div>
        {renderNestedShells(0)}
      </div>

      {/* Focused Layer Card or All 5 Layers */}
      {showAllEditor ? (
        <div className="space-y-3">
          {LAYER_ORDER_INSIDE_OUT.map((k) => renderLayerEditor(k))}
        </div>
      ) : (
        renderLayerEditor(selectedLayer)
      )}
    </div>
  );
};
