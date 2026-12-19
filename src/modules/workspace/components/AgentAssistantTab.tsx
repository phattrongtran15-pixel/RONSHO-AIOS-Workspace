import React from "react";
import { AgentAvatarStage } from "./AgentAvatarStage";
import {
  EXPLORE_PLACES,
  LIVE_CITIES,
  type AgentBuilderState,
  type AgentVisualConfig,
} from "../utils/agentBuilderStore";

interface AgentAssistantTabProps {
  state: AgentBuilderState;
  onCommit: (updater: (prev: AgentBuilderState) => AgentBuilderState) => void;
}

const FORMS: Array<{ id: AgentVisualConfig["form"]; label: string }> = [
  { id: "chibi", label: "Chibi" },
  { id: "modern", label: "Hiện đại" },
  { id: "fox_spirit", label: "Linh thú AI" },
  { id: "cyber_holo", label: "Hình khối 3D" },
];

const HAIR_STYLES: Array<{ id: AgentVisualConfig["hairStyle"]; label: string }> = [
  { id: "short", label: "Tóc ngắn" },
  { id: "long", label: "Tóc dài" },
  { id: "wavy", label: "Uốn sóng" },
  { id: "bun", label: "Búi cao" },
  { id: "spiky", label: "Cá tính" },
];

const ACCESSORIES: Array<{ id: AgentVisualConfig["accessory"]; label: string }> = [
  { id: "none", label: "Không" },
  { id: "glasses", label: "Kính" },
  { id: "headphones", label: "Tai nghe" },
  { id: "star_pin", label: "Cài tóc" },
];

const EXPRESSIONS: Array<{ id: AgentVisualConfig["expression"]; label: string }> = [
  { id: "auto", label: "Khớp DISC" },
  { id: "happy", label: "Vui vẻ" },
  { id: "warm", label: "Ấm áp" },
  { id: "focused", label: "Tập trung" },
  { id: "wink", label: "Nháy mắt" },
  { id: "excited", label: "Hào hứng" },
];

const OUTFITS: Array<{ id: AgentVisualConfig["outfit"]; label: string }> = [
  { id: "vest", label: "Vest" },
  { id: "hoodie", label: "Hoodie" },
  { id: "sweater", label: "Áo len" },
  { id: "techwear", label: "Techwear" },
  { id: "shirt", label: "Sơ mi" },
];

const FIXED_SCENES: Array<{ id: AgentVisualConfig["fixedScene"]; label: string }> = [
  { id: "glass_office", label: "Văn phòng kính" },
  { id: "sunset_cafe", label: "Quán cà phê nắng chiều" },
  { id: "neon_space", label: "Vũ trụ Neon" },
  { id: "minimal_library", label: "Thư viện tối giản" },
  { id: "sakura_garden", label: "Vườn hoa anh đào" },
];

export const AgentAssistantTab: React.FC<AgentAssistantTabProps> = ({ state, onCommit }) => {
  const { visual } = state;

  const setVisual = (patch: Partial<AgentVisualConfig>) => {
    onCommit((p) => ({ ...p, visual: { ...p.visual, ...patch } }));
  };

  const pillClass = (active: boolean) =>
    `px-2.5 py-1.5 rounded-xl border text-[11.5px] font-medium transition-all cursor-pointer truncate ${
      active
        ? "border-[#FF790F] bg-[#1E1712] text-[#FFB870]"
        : "border-[#282C28] bg-[#0B0D0C] text-[#C5C8C0] hover:border-[#3E443E]"
    }`;

  return (
    <div className="space-y-4">
      {/* Real Character Preview Stage */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <input
              type="text"
              value={visual.name}
              onChange={(e) => setVisual({ name: e.target.value })}
              aria-label="Tên trợ lý"
              placeholder="Tên trợ lý"
              className="w-36 px-2.5 py-1 rounded-xl border border-[#2D322D] bg-[#121513] text-[13px] font-semibold text-[#F3EEDF] focus:outline-none focus:border-[#FF790F]"
            />
          </div>
          <div className="inline-flex rounded-xl border border-[#282C28] bg-[#121513] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setVisual({ renderStyle: "2.5d" })}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                visual.renderStyle === "2.5d"
                  ? "bg-[#1E1712] text-[#FFB870] font-semibold"
                  : "text-[#9EA49B]"
              }`}
            >
              Chân dung
            </button>
            <button
              type="button"
              onClick={() => setVisual({ renderStyle: "3d" })}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                visual.renderStyle !== "2.5d"
                  ? "bg-[#1E1712] text-[#FFB870] font-semibold"
                  : "text-[#9EA49B]"
              }`}
            >
              Tùy biến Live
            </button>
          </div>
        </div>
        <AgentAvatarStage state={state} />
      </section>

      {/* 1. Form / Shape */}
      <section className="rounded-2xl border border-[#282C28] bg-[#121513] p-3.5 space-y-2">
        <h2 className="text-[12.5px] font-semibold text-[#F3EEDF]">Hình dáng</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {FORMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setVisual({ form: item.id })}
              className={pillClass(visual.form === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* 2. Face & Hair */}
      <section className="rounded-2xl border border-[#282C28] bg-[#121513] p-3.5 space-y-3">
        <h2 className="text-[12.5px] font-semibold text-[#F3EEDF]">Gương mặt & Kiểu tóc</h2>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
          {HAIR_STYLES.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => setVisual({ hairStyle: h.id })}
              className={pillClass(visual.hairStyle === h.id)}
            >
              {h.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center justify-between gap-2 p-2 rounded-xl border border-[#282C28] bg-[#0B0D0C] text-[11.5px] text-[#D4D1C5]">
            <span>Màu tóc</span>
            <input
              type="color"
              value={visual.hairColor}
              onChange={(e) => setVisual({ hairColor: e.target.value })}
              className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
            />
          </label>
          <label className="flex items-center justify-between gap-2 p-2 rounded-xl border border-[#282C28] bg-[#0B0D0C] text-[11.5px] text-[#D4D1C5]">
            <span>Màu mắt</span>
            <input
              type="color"
              value={visual.eyeColor}
              onChange={(e) => setVisual({ eyeColor: e.target.value })}
              className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
            />
          </label>
        </div>
        <div className="space-y-1.5">
          <div className="text-[11.5px] text-[#9EA49B]">Phụ kiện</div>
          <div className="grid grid-cols-4 gap-1.5">
            {ACCESSORIES.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => setVisual({ accessory: acc.id })}
                className={pillClass(visual.accessory === acc.id)}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Expression */}
      <section className="rounded-2xl border border-[#282C28] bg-[#121513] p-3.5 space-y-2">
        <h2 className="text-[12.5px] font-semibold text-[#F3EEDF]">Biểu cảm</h2>
        <div className="grid grid-cols-3 gap-1.5">
          {EXPRESSIONS.map((expr) => (
            <button
              key={expr.id}
              type="button"
              onClick={() => setVisual({ expression: expr.id })}
              className={pillClass(visual.expression === expr.id)}
            >
              {expr.label}
            </button>
          ))}
        </div>
      </section>

      {/* 4. Outfit */}
      <section className="rounded-2xl border border-[#282C28] bg-[#121513] p-3.5 space-y-2">
        <h2 className="text-[12.5px] font-semibold text-[#F3EEDF]">Quần áo</h2>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
          {OUTFITS.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setVisual({ outfit: o.id })}
              className={pillClass(visual.outfit === o.id)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </section>

      {/* 5. Scene */}
      <section className="rounded-2xl border border-[#282C28] bg-[#121513] p-3.5 space-y-2.5">
        <h2 className="text-[12.5px] font-semibold text-[#F3EEDF]">Khung cảnh</h2>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: "live", label: "Live theo giờ" },
              { id: "fixed", label: "5 Space cố định" },
              { id: "explore", label: "Explore" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setVisual({ sceneMode: mode.id })}
              className={pillClass(visual.sceneMode === mode.id)}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {visual.sceneMode === "live" && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {LIVE_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setVisual({ city })}
                className={pillClass(visual.city === city)}
              >
                {city}
              </button>
            ))}
          </div>
        )}

        {visual.sceneMode === "fixed" && (
          <div className="grid grid-cols-2 gap-1.5">
            {FIXED_SCENES.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setVisual({ fixedScene: sc.id })}
                className={pillClass(visual.fixedScene === sc.id)}
              >
                {sc.label}
              </button>
            ))}
          </div>
        )}

        {visual.sceneMode === "explore" && (
          <div className="grid grid-cols-2 gap-1.5">
            {EXPLORE_PLACES.map((pl) => (
              <button
                key={pl}
                type="button"
                onClick={() => setVisual({ explorePlace: pl })}
                className={pillClass(visual.explorePlace === pl)}
              >
                {pl}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
