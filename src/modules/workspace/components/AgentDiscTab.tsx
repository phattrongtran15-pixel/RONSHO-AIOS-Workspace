import React from "react";
import {
  DISC_PRESETS,
  getDiscArchetype,
  type AgentBuilderState,
  type DiscKey,
  type DiscProfile,
} from "../utils/agentBuilderStore";

interface AgentDiscTabProps {
  state: AgentBuilderState;
  onCommit: (updater: (prev: AgentBuilderState) => AgentBuilderState) => void;
}

const AXES: Array<{ key: DiscKey; title: string; hint: string }> = [
  { key: "D", title: "D · Quyết đoán", hint: "Trực diện, tốc độ, hướng kết quả" },
  { key: "I", title: "I · Truyền cảm hứng", hint: "Nhiệt huyết, cởi mở, kết nối" },
  { key: "S", title: "S · Điềm tĩnh", hint: "Kiên nhẫn, lắng nghe, ổn định" },
  { key: "C", title: "C · Phân tích", hint: "Chính xác, logic, dựa trên dữ liệu" },
];

const ADDRESS_CHIPS = ["Em – Anh Ron", "Mình – Bạn", "Tôi – Anh", "Trợ lý – Anh Ron"];

const VERBOSITY_OPTIONS: Array<{ id: AgentBuilderState["verbosity"]; label: string }> = [
  { id: "concise", label: "Ngắn gọn" },
  { id: "balanced", label: "Cân bằng" },
  { id: "detailed", label: "Chi tiết" },
];

function enforceDiscMin10Max2Low(draft: DiscProfile, changedKey?: DiscKey): DiscProfile {
  const keys: DiscKey[] = ["D", "I", "S", "C"];
  const next: DiscProfile = {
    D: Math.max(10, Math.min(100, Math.round(draft.D))),
    I: Math.max(10, Math.min(100, Math.round(draft.I))),
    S: Math.max(10, Math.min(100, Math.round(draft.S))),
    C: Math.max(10, Math.min(100, Math.round(draft.C))),
  };
  let below = keys.filter((k) => next[k] < 50);
  while (below.length > 2) {
    const candidates = below
      .filter((k) => k !== changedKey)
      .sort((a, b) => next[b] - next[a]);
    const liftKey = candidates[0] ?? below.sort((a, b) => next[b] - next[a])[0];
    next[liftKey] = 50;
    below = keys.filter((k) => next[k] < 50);
  }
  return next;
}

function getLeadingPair(disc: DiscProfile): DiscKey[] {
  const keys: DiscKey[] = ["D", "I", "S", "C"];
  return keys
    .filter((k) => disc[k] >= 50)
    .sort((a, b) => disc[b] - disc[a])
    .slice(0, 2);
}

export const AgentDiscTab: React.FC<AgentDiscTabProps> = ({ state, onCommit }) => {
  const safeDisc = enforceDiscMin10Max2Low(state.disc);
  const leadingPair = getLeadingPair(safeDisc);
  const pairCode = leadingPair.join("") || "CD";
  const archetype = getDiscArchetype(safeDisc, state.discOrder);
  const lowCount = (["D", "I", "S", "C"] as DiscKey[]).filter((k) => safeDisc[k] < 50).length;

  const updateAxis = (key: DiscKey, value: number) => {
    const updated = enforceDiscMin10Max2Low({ ...safeDisc, [key]: value }, key);
    onCommit((p) => ({ ...p, disc: updated }));
  };

  const applyPreset = (presetDisc: DiscProfile) => {
    const updated = enforceDiscMin10Max2Low(presetDisc);
    onCommit((p) => ({ ...p, disc: updated }));
  };

  return (
    <div className="space-y-4">
      {/* Leading Pair Summary Card */}
      <section className="rounded-2xl border border-[#282C28] bg-[#121513] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              data-testid="badge-disc-code"
              className="rs-agent-badge px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold"
            >
              DISC · {pairCode}
            </span>
            <span
              data-testid="badge-leading-axis"
              className="rs-agent-badge px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
            >
              Trục dẫn dắt: {leadingPair.join(" + ")}
            </span>
          </div>
          <span className="text-[10.5px] font-mono text-[#9EA49B]">
            Min 10 · &lt;50: {lowCount}/2
          </span>
        </div>
        <div className="text-[13px] font-semibold text-[#F3EEDF]">{archetype.title}</div>
        <p className="text-[12px] text-[#B8BDB4] leading-relaxed">{archetype.summary}</p>
      </section>

      {/* 5 Quick Presets */}
      <section className="space-y-2">
        <div className="text-[12.5px] font-semibold text-[#F3EEDF]">5 Preset nhanh</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {DISC_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.disc)}
              className="p-2.5 rounded-xl border border-[#282C28] bg-[#121513] hover:border-[#FF790F] text-left transition-all cursor-pointer"
            >
              <div className="text-[12px] font-semibold text-[#F3EEDF] truncate">
                {preset.label}
              </div>
              <div className="text-[10.5px] text-[#9EA49B] line-clamp-1">{preset.desc}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 4 DISC Sliders */}
      <section className="rounded-2xl border border-[#282C28] bg-[#121513] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-[#F3EEDF]">
            4 thanh trượt D · I · S · C (10–100)
          </span>
          <span className="text-[10.5px] text-[#9EA49B]">Tối đa 2 cột &lt; 50</span>
        </div>
        {AXES.map((axis) => {
          const val = safeDisc[axis.key];
          const isLead = leadingPair.includes(axis.key);
          return (
            <div key={axis.key} className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[12px] font-semibold text-[#F3EEDF]">{axis.title}</span>
                  <span className="ml-1.5 text-[10.5px] text-[#9EA49B] hidden sm:inline">
                    {axis.hint}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                    isLead
                      ? "rs-agent-badge"
                      : "bg-[#1B1F1C] text-[#D4D1C5] border border-[#2D322D]"
                  }`}
                >
                  {val}
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={val}
                aria-label={axis.title}
                onChange={(e) => updateAxis(axis.key, Number(e.target.value))}
                className="w-full accent-[#FF790F] cursor-pointer"
              />
            </div>
          );
        })}
      </section>

      {/* Addressing, Response Length & Persona Notes */}
      <section className="rounded-2xl border border-[#282C28] bg-[#121513] p-3.5 space-y-3">
        <div className="space-y-1.5">
          <label className="text-[12px] font-semibold text-[#F3EEDF] block">Xưng hô</label>
          <input
            type="text"
            value={state.visual.addressing}
            onChange={(e) =>
              onCommit((p) => ({
                ...p,
                visual: { ...p.visual, addressing: e.target.value },
              }))
            }
            placeholder="Ví dụ: Em – Anh Ron"
            className="w-full px-3 py-2 rounded-xl border border-[#2D322D] bg-[#0B0D0C] text-[12.5px] text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
          />
          <div className="flex flex-wrap gap-1.5">
            {ADDRESS_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  onCommit((p) => ({ ...p, visual: { ...p.visual, addressing: chip } }))
                }
                className="px-2.5 py-1 rounded-lg border border-[#2D322D] bg-[#0B0D0C] text-[11px] text-[#C5C8C0] hover:border-[#FF790F] cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[12px] font-semibold text-[#F3EEDF]">Độ dài câu trả lời</div>
          <div className="grid grid-cols-3 gap-1.5">
            {VERBOSITY_OPTIONS.map((opt) => {
              const active = state.verbosity === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onCommit((p) => ({ ...p, verbosity: opt.id }))}
                  className={`py-2 px-2 rounded-xl border text-[12px] font-medium cursor-pointer ${
                    active
                      ? "border-[#FF790F] bg-[#1E1712] text-[#FFB870]"
                      : "border-[#2D322D] bg-[#0B0D0C] text-[#C5C8C0] hover:border-[#3E443E]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] font-semibold text-[#F3EEDF] block">
            Ghi chú tính cách
          </label>
          <textarea
            rows={3}
            value={state.customPersonaNote}
            onChange={(e) => onCommit((p) => ({ ...p, customPersonaNote: e.target.value }))}
            placeholder="Ví dụ: Luôn đi thẳng vào số liệu, tránh văn mẫu, nhắc việc nhẹ nhàng..."
            className="w-full px-3 py-2 rounded-xl border border-[#2D322D] bg-[#0B0D0C] text-[12.5px] text-[#F3EEDF] focus:outline-none focus:border-[#FF790F] resize-none"
          />
        </div>
      </section>
    </div>
  );
};
