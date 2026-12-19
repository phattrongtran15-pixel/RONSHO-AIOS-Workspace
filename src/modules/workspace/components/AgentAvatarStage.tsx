import React, { useEffect, useState } from "react";
import { MapPin, Clock, Sparkles } from "lucide-react";
import {
  AGENT_PORTRAIT_URLS,
  getDiscArchetype,
  type AgentBuilderState,
} from "../utils/agentBuilderStore";

interface AgentAvatarStageProps {
  state: AgentBuilderState;
  compact?: boolean;
  fullScreen?: boolean;
  hideOverlays?: boolean;
}

function getTimeOfDay(hour: number): {
  label: string;
  skyTop: string;
  skyBottom: string;
  sunColor: string;
  isNight: boolean;
} {
  if (hour >= 5 && hour < 8) {
    return { label: "Bình minh", skyTop: "#2B3560", skyBottom: "#F4976C", sunColor: "#FFD166", isNight: false };
  }
  if (hour >= 8 && hour < 16) {
    return { label: "Ban ngày", skyTop: "#2563EB", skyBottom: "#93C5FD", sunColor: "#FEF08A", isNight: false };
  }
  if (hour >= 16 && hour < 19) {
    return { label: "Hoàng hôn", skyTop: "#3B1D5A", skyBottom: "#F97316", sunColor: "#FDBA74", isNight: false };
  }
  return { label: "Đêm khuya", skyTop: "#060918", skyBottom: "#172554", sunColor: "#E2E8F0", isNight: true };
}

const FIXED_SCENE_PALETTE: Record<string, { label: string; top: string; bottom: string; glow: string }> = {
  glass_office: { label: "Văn phòng kính", top: "#0F172A", bottom: "#334155", glow: "#38BDF8" },
  sunset_cafe: { label: "Quán cà phê nắng chiều", top: "#451A03", bottom: "#D97706", glow: "#FDE68A" },
  neon_space: { label: "Vũ trụ Neon", top: "#090418", bottom: "#31105E", glow: "#00D4FF" },
  minimal_library: { label: "Thư viện tối giản", top: "#1C1917", bottom: "#44403C", glow: "#F59E0B" },
  sakura_garden: { label: "Vườn hoa anh đào", top: "#4A154B", bottom: "#F472B6", glow: "#FBCFE8" },
};

const OUTFIT_COLORS: Record<string, { main: string; trim: string }> = {
  vest: { main: "#1E293B", trim: "#F8FAFC" },
  hoodie: { main: "#FF790F", trim: "#FFF7ED" },
  sweater: { main: "#166534", trim: "#BBF7D0" },
  techwear: { main: "#0F172A", trim: "#06B6D4" },
  aodai: { main: "#BE123C", trim: "#FDE047" },
  shirt: { main: "#F1F5F9", trim: "#334155" },
};

export const AgentAvatarStage: React.FC<AgentAvatarStageProps> = ({
  state,
  compact = false,
  fullScreen = false,
  hideOverlays = false,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const { visual, disc } = state;
  const archetype = getDiscArchetype(disc, state.discOrder);
  const effectiveExpr =
    visual.expression === "auto" ? archetype.autoExpression : visual.expression;

  const hour = now.getHours();
  const timeStr = now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const liveTime = getTimeOfDay(hour);

  const isFixed = visual.sceneMode === "fixed";
  const fixedCfg = FIXED_SCENE_PALETTE[visual.fixedScene] ?? FIXED_SCENE_PALETTE.sunset_cafe;
  const skyTop = isFixed ? fixedCfg.top : liveTime.skyTop;
  const skyBottom = isFixed ? fixedCfg.bottom : liveTime.skyBottom;
  const locationLabel =
    visual.sceneMode === "live"
      ? `${visual.city} · ${liveTime.label}`
      : visual.sceneMode === "explore"
      ? `Explore: ${visual.explorePlace}`
      : fixedCfg.label;

  const outfit = OUTFIT_COLORS[visual.outfit] ?? OUTFIT_COLORS.hoodie;
  const is25d = visual.renderStyle === "2.5d";

  return (
    <div
      className={`relative w-full overflow-hidden select-none ${
        fullScreen
          ? "h-full rounded-none border-0"
          : `rounded-2xl border border-[#2A2E2B] ${compact ? "h-44" : "h-56 sm:h-64"}`
      }`}
      style={{
        background: `linear-gradient(180deg, ${skyTop} 0%, ${skyBottom} 100%)`,
      }}
    >
      {/* Real 3D Studio Portrait (default 2.5D) */}
      {is25d && (
        <>
          {fullScreen && (
            <img
              src={AGENT_PORTRAIT_URLS[visual.form] ?? AGENT_PORTRAIT_URLS.chibi}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-45 pointer-events-none"
            />
          )}
          <img
            src={AGENT_PORTRAIT_URLS[visual.form] ?? AGENT_PORTRAIT_URLS.chibi}
            alt={visual.name || "Soul Mate Agent"}
            className={`relative w-full h-full object-cover ${
              fullScreen ? "object-[50%_22%]" : "object-center"
            }`}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(180deg, ${skyTop}38 0%, transparent 42%, rgba(8,10,9,0.72) 100%)`,
            }}
          />
        </>
      )}

      {/* Minimal 2D SVG Stage (when renderStyle === "2d") */}
      <svg
        viewBox="0 0 400 220"
        className={is25d ? "hidden" : "w-full h-full object-cover"}
        aria-label={`${visual.name} live stage`}
      >
        <defs>
          <radialGradient id="stageGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={isFixed ? fixedCfg.glow : liveTime.sunColor} stopOpacity="0.38" />
            <stop offset="100%" stopColor={skyBottom} stopOpacity="0" />
          </radialGradient>
          <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.42" />
          </filter>
        </defs>

        {/* Sun / Moon + Ambient Glow */}
        <circle cx="315" cy="52" r="24" fill={isFixed ? fixedCfg.glow : liveTime.sunColor} opacity="0.88" />
        <rect x="0" y="0" width="400" height="220" fill="url(#stageGlow)" />

        {/* Stars at night or space */}
        {(liveTime.isNight || visual.fixedScene === "neon_space" || visual.particles === "stars") && (
          <g fill="#FFFFFF" opacity="0.75">
            <circle cx="42" cy="34" r="1.4" />
            <circle cx="95" cy="22" r="1.8" />
            <circle cx="155" cy="48" r="1.2" />
            <circle cx="240" cy="28" r="1.6" />
            <circle cx="362" cy="38" r="1.3" />
            <circle cx="72" cy="70" r="1.1" />
          </g>
        )}

        {/* Distant Skyline / Landscape Silhouette */}
        <path
          d="M0 175 L25 142 L48 158 L74 126 L102 150 L134 118 L158 148 L192 135 L224 152 L262 115 L290 144 L328 128 L365 150 L400 132 L400 220 L0 220 Z"
          fill="#090D16"
          opacity="0.45"
        />
        <ellipse cx="200" cy="202" rx="145" ry="22" fill="#000000" opacity="0.28" />

        {/* Environmental Particles */}
        {visual.particles !== "none" && (
          <g opacity="0.82">
            {[
              { x: 52, y: 65, r: 3 },
              { x: 118, y: 42, r: 2.5 },
              { x: 282, y: 84, r: 3.2 },
              { x: 344, y: 110, r: 2.4 },
              { x: 86, y: 128, r: 2.8 },
              { x: 312, y: 148, r: 2.6 },
            ].map((pt, idx) => (
              <circle
                key={idx}
                cx={pt.x}
                cy={pt.y}
                r={pt.r}
                fill={
                  visual.particles === "petals"
                    ? "#F9A8D4"
                    : visual.particles === "fireflies"
                    ? "#FDE047"
                    : visual.particles === "rain"
                    ? "#93C5FD"
                    : "#FFFFFF"
                }
              />
            ))}
          </g>
        )}

        {/* Character Group */}
        <g filter={is25d ? "url(#softShadow)" : undefined} transform="translate(200, 118)">
          {/* Floor Halo */}
          <ellipse cx="0" cy="74" rx="44" ry="9" fill="#000000" opacity="0.34" />

          {/* Fox/Cat Ears if fox_spirit */}
          {visual.form === "fox_spirit" && (
            <g>
              <polygon points="-32,-38 -42,-72 -12,-50" fill={visual.hairColor} />
              <polygon points="32,-38 42,-72 12,-50" fill={visual.hairColor} />
              <polygon points="-28,-44 -34,-62 -17,-50" fill="#FDA4AF" />
              <polygon points="28,-44 34,-62 17,-50" fill="#FDA4AF" />
            </g>
          )}

          {/* Cyber Halo Ring if cyber_holo */}
          {visual.form === "cyber_holo" && (
            <ellipse
              cx="0"
              cy="-64"
              rx="32"
              ry="7"
              fill="none"
              stroke="#00D4FF"
              strokeWidth="2.5"
              opacity="0.85"
            />
          )}

          {/* Back Hair */}
          {(visual.hairStyle === "long" || visual.hairStyle === "wavy") && (
            <rect x="-42" y="-36" width="84" height="76" rx="30" fill={visual.hairColor} />
          )}
          {visual.hairStyle === "bun" && (
            <circle cx="0" cy="-64" r="16" fill={visual.hairColor} />
          )}

          {/* Body / Outfit */}
          <path
            d="M-36 70 C-36 32, -24 22, 0 22 C24 22, 36 32, 36 70 Z"
            fill={outfit.main}
          />
          {/* Outfit Collar / Trim */}
          <path d="M-12 22 L0 38 L12 22 Z" fill={outfit.trim} />
          {visual.outfit === "techwear" && (
            <line x1="-22" y1="48" x2="22" y2="48" stroke="#06B6D4" strokeWidth="2.5" />
          )}

          {/* Head */}
          <circle
            cx="0"
            cy="-16"
            r={visual.form === "chibi" ? 38 : 34}
            fill="#FFE6D5"
          />

          {/* Front Hair Bangs */}
          <path
            d={
              visual.hairStyle === "spiky"
                ? "M-38,-22 L-24,-54 L-10,-36 L2,-58 L16,-36 L30,-52 L38,-22 C24,-34 -24,-34 -38,-22 Z"
                : "M-39,-18 C-38,-56 38,-56 39,-18 C24,-34 -24,-34 -39,-18 Z"
            }
            fill={visual.hairColor}
          />

          {/* Eyes */}
          {effectiveExpr === "wink" ? (
            <g>
              <circle cx="-14" cy="-14" r="5" fill={visual.eyeColor} />
              <circle cx="-12.5" cy="-15.5" r="1.6" fill="#FFFFFF" />
              <path d="M8 -14 Q14 -19 20 -14" fill="none" stroke="#2D232E" strokeWidth="2.8" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <circle cx="-14" cy="-14" r="5" fill={visual.eyeColor} />
              <circle cx="14" cy="-14" r="5" fill={visual.eyeColor} />
              <circle cx="-12.5" cy="-15.5" r="1.7" fill="#FFFFFF" />
              <circle cx="15.5" cy="-15.5" r="1.7" fill="#FFFFFF" />
            </g>
          )}

          {/* Blush */}
          {(effectiveExpr === "happy" || effectiveExpr === "warm" || effectiveExpr === "excited") && (
            <g opacity="0.38" fill="#FB7185">
              <ellipse cx="-22" cy="-5" rx="6" ry="3" />
              <ellipse cx="22" cy="-5" rx="6" ry="3" />
            </g>
          )}

          {/* Mouth */}
          {effectiveExpr === "focused" ? (
            <line x1="-6" y1="0" x2="6" y2="0" stroke="#4A3238" strokeWidth="2.2" strokeLinecap="round" />
          ) : effectiveExpr === "excited" ? (
            <path d="M-8 -2 Q0 9 8 -2 Z" fill="#FB7185" stroke="#4A3238" strokeWidth="1.6" />
          ) : (
            <path d="M-7 -2 Q0 5 7 -2" fill="none" stroke="#4A3238" strokeWidth="2.2" strokeLinecap="round" />
          )}

          {/* Accessories */}
          {visual.accessory === "glasses" && (
            <g fill="none" stroke="#1E293B" strokeWidth="2">
              <circle cx="-14" cy="-14" r="9.5" />
              <circle cx="14" cy="-14" r="9.5" />
              <line x1="-4.5" y1="-14" x2="4.5" y2="-14" />
            </g>
          )}
          {visual.accessory === "headphones" && (
            <g>
              <path d="M-38,-18 A38,38 0 0,1 38,-18" fill="none" stroke="#1E293B" strokeWidth="4.5" />
              <rect x="-43" y="-24" width="9" height="18" rx="4" fill="#FF790F" />
              <rect x="34" y="-24" width="9" height="18" rx="4" fill="#FF790F" />
            </g>
          )}
          {visual.accessory === "star_pin" && (
            <polygon points="22,-42 24,-36 30,-36 25,-32 27,-26 22,-30 17,-26 19,-32 14,-36 20,-36" fill="#FDE047" />
          )}
        </g>
      </svg>

      {/* Top & Bottom Overlays (hidden when parent renders full-screen HUD) */}
      {!hideOverlays && (
        <>
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-[10.5px] font-medium text-white border border-white/15 truncate">
              <MapPin className="w-3 h-3 text-[#FF790F] shrink-0" />
              <span className="truncate">{locationLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-black/50 backdrop-blur-md text-[10.5px] font-mono text-white/90 border border-white/15 shrink-0">
              <Clock className="w-3 h-3 text-[#87C9AB]" />
              <span>{timeStr}</span>
            </span>
          </div>

          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
            <div className="px-2.5 py-1 rounded-xl bg-black/55 backdrop-blur-md border border-white/15 flex items-center gap-2 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />
              <span className="text-xs font-semibold text-white truncate">{visual.name || "Nova"}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#FF790F]/25 text-[#FFD1A1] border border-[#FF790F]/40 shrink-0">
                DISC {archetype.code}
              </span>
            </div>
            <span className="px-2 py-1 rounded-lg bg-black/55 backdrop-blur-md text-[10px] font-mono uppercase text-white/85 border border-white/15 shrink-0">
              {visual.renderStyle.toUpperCase()}
            </span>
          </div>
        </>
      )}
    </div>
  );
};
