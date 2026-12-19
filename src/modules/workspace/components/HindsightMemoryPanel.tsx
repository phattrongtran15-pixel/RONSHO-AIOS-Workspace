import React, { useCallback, useEffect, useState } from "react";
import { Brain, GitBranch, Layers, Plus, RefreshCw, Search, Sparkles } from "lucide-react";

type HindsightLayer = "fact" | "experience" | "insight" | "mental_model";

interface HindsightMemoryItem {
  id: string;
  layer: HindsightLayer;
  content: string;
  entities: string[];
  git_branch: string;
  evidence_ref: string;
  created_at_utc: string;
  recall_score?: number;
}

interface HindsightSummary {
  layers: Record<HindsightLayer, { active: number; superseded: number }>;
  total_active: number;
  total_superseded: number;
  latest_mental_model: HindsightMemoryItem | null;
  recent: HindsightMemoryItem[];
}

const LAYER_META: { id: HindsightLayer; label: string; badge: string }[] = [
  { id: "fact", label: "Sự thật", badge: "bg-sky-500/15 text-sky-600 dark:text-sky-300" },
  { id: "experience", label: "Trải nghiệm", badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  { id: "insight", label: "Nhận định", badge: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
  { id: "mental_model", label: "Mental Model", badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
];

export const HindsightMemoryPanel: React.FC = () => {
  const [summary, setSummary] = useState<HindsightSummary | null>(null);
  const [items, setItems] = useState<HindsightMemoryItem[]>([]);
  const [query, setQuery] = useState("");
  const [filterLayer, setFilterLayer] = useState<HindsightLayer | "all">("all");
  const [newLayer, setNewLayer] = useState<HindsightLayer>("fact");
  const [newContent, setNewContent] = useState("");
  const [newEntities, setNewEntities] = useState("");
  const [newBranch, setNewBranch] = useState("master");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async (qVal = query, lVal = filterLayer) => {
    try {
      const sumRes = await fetch("/api/hindsight/summary");
      if (sumRes.ok) {
        const sumData = (await sumRes.json()) as HindsightSummary;
        setSummary(sumData);
      }
      const params = new URLSearchParams();
      if (qVal.trim()) params.set("q", qVal.trim());
      if (lVal !== "all") params.set("layer", lVal);
      params.set("limit", "15");
      const recRes = await fetch(`/api/hindsight/recall?${params.toString()}`);
      if (recRes.ok) {
        const recData = (await recRes.json()) as { items?: HindsightMemoryItem[] };
        setItems(Array.isArray(recData.items) ? recData.items : []);
      }
    } catch {
      setNotice("Không tải được dữ liệu Hindsight Memory.");
    }
  }, [query, filterLayer]);

  useEffect(() => {
    void loadData("", "all");
  }, []);

  const handleRetain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/hindsight/retain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          layer: newLayer,
          content: newContent.trim(),
          entities: newEntities.split(",").map((s) => s.trim()).filter(Boolean),
          git_branch: newBranch.trim(),
          evidence_ref: "ui:more-memory",
        }),
      });
      if (res.ok) {
        setNewContent("");
        setNewEntities("");
        setNotice("Đã lưu ký ức mới (append-only, không ghi đè bằng chứng cũ).");
        await loadData();
      } else {
        setNotice("Lưu thất bại.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReflect = async () => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/hindsight/reflect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ git_branch: "" }),
      });
      if (res.ok) {
        setNotice("Đã tổng hợp Mental Model mới (0đ LLM) từ các tầng ký ức.");
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      data-testid="hindsight-memory-panel"
      className="mt-6 rounded-2xl border border-[#D4D1C7] dark:border-[#242623] bg-[#ECE9E0]/60 dark:bg-[#101210] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-[#D96200] dark:text-[#FF790F]" />
          <div>
            <h2 className="text-sm font-semibold text-[#111312] dark:text-[#F3EEDF]">
              Trí nhớ 4 tầng chuẩn Hindsight (Retain · Recall · Reflect)
            </h2>
            <p className="text-[11px] text-[#5B6059] dark:text-[#8E938A]">
              Lưu theo thời gian & nhánh git · không ghi đè bằng chứng cũ · đọc Mental Model 0đ.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="hindsight-reflect-btn"
            onClick={() => void handleReflect()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#164E3F] text-[#F3EEDF] hover:opacity-90 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Reflect Mental Model</span>
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            className="p-1.5 rounded-lg border border-[#D4D1C7] dark:border-[#282B27] text-[#4A4E48] dark:text-[#A8ACA3]"
            title="Làm mới"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {LAYER_META.map((m) => {
          const cnt = summary?.layers?.[m.id]?.active ?? 0;
          const active = filterLayer === m.id;
          return (
            <button
              key={m.id}
              type="button"
              data-testid={`hindsight-layer-${m.id}`}
              onClick={() => {
                const next = active ? "all" : m.id;
                setFilterLayer(next);
                void loadData(query, next);
              }}
              className={`text-left rounded-xl p-2.5 border transition-colors ${
                active
                  ? "border-[#FF790F] bg-[#FF790F]/10"
                  : "border-[#D4D1C7] dark:border-[#242623] bg-[#F4F2EC] dark:bg-[#141715]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${m.badge}`}>{m.label}</span>
                <Layers className="w-3 h-3 text-[#8E938A]" />
              </div>
              <div className="mt-1.5 text-lg font-semibold font-mono">{cnt}</div>
            </button>
          );
        })}
      </div>

      <form onSubmit={(e) => void handleRetain(e)} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <select
          value={newLayer}
          onChange={(e) => setNewLayer(e.target.value as HindsightLayer)}
          data-testid="hindsight-retain-layer"
          className="sm:col-span-3 rounded-lg border border-[#D4D1C7] dark:border-[#282B27] bg-[#F4F2EC] dark:bg-[#0B0D0C] px-2.5 py-1.5 text-xs"
        >
          {LAYER_META.map((m) => (
            <option key={m.id} value={m.id}>{m.label}</option>
          ))}
        </select>
        <input
          type="text"
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          data-testid="hindsight-retain-input"
          placeholder="Ghi nhận Sự thật / Trải nghiệm / Nhận định mới..."
          className="sm:col-span-5 rounded-lg border border-[#D4D1C7] dark:border-[#282B27] bg-[#F4F2EC] dark:bg-[#0B0D0C] px-2.5 py-1.5 text-xs"
        />
        <input
          type="text"
          value={newEntities}
          onChange={(e) => setNewEntities(e.target.value)}
          placeholder="Thực thể (vd: ron, workspace)"
          className="sm:col-span-2 rounded-lg border border-[#D4D1C7] dark:border-[#282B27] bg-[#F4F2EC] dark:bg-[#0B0D0C] px-2.5 py-1.5 text-xs"
        />
        <button
          type="submit"
          data-testid="hindsight-retain-submit"
          disabled={busy || !newContent.trim()}
          className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[#FF790F] text-[#080A09] font-semibold text-xs px-3 py-1.5 disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Retain</span>
        </button>
      </form>

      {notice && (
        <div className="text-[11px] font-mono text-[#164E3F] dark:text-[#87C9AB]">{notice}</div>
      )}

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-[#8E938A]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void loadData(e.currentTarget.value, filterLayer);
            }}
            placeholder="Recall 4 chiều (từ khóa, thực thể, nhánh git)..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#D4D1C7] dark:border-[#282B27] bg-[#F4F2EC] dark:bg-[#0B0D0C] text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => void loadData(query, filterLayer)}
          className="px-3 py-1.5 rounded-lg border border-[#D4D1C7] dark:border-[#282B27] text-xs font-medium"
        >
          Recall
        </button>
      </div>

      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
        {items.length === 0 ? (
          <div className="text-xs text-[#5B6059] dark:text-[#8E938A] py-2">
            Chưa có ký ức nào khớp bộ lọc. Anh có thể thêm mới ở trên hoặc bấm Reflect Mental Model.
          </div>
        ) : (
          items.map((it) => {
            const meta = LAYER_META.find((m) => m.id === it.layer) || LAYER_META[0];
            return (
              <div
                key={it.id}
                className="rounded-xl border border-[#D4D1C7] dark:border-[#242623] bg-[#F4F2EC] dark:bg-[#141715] p-2.5 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${meta.badge}`}>{meta.label}</span>
                  <div className="flex items-center gap-2 text-[10px] font-mono text-[#8E938A]">
                    {it.git_branch && (
                      <span className="inline-flex items-center gap-0.5">
                        <GitBranch className="w-2.5 h-2.5" />
                        {it.git_branch}
                      </span>
                    )}
                    <span>{it.id}</span>
                  </div>
                </div>
                <p className="whitespace-pre-wrap text-[#111312] dark:text-[#F3EEDF] leading-relaxed">{it.content}</p>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
