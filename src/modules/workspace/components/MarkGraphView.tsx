import React, { useMemo, useState } from "react";
import { Network, Focus, Compass } from "lucide-react";
import type { LibrarianGraphEdge, LibrarianGraphNode } from "../utils/librarianApi";

interface MarkGraphViewProps {
  nodes: LibrarianGraphNode[];
  edges: LibrarianGraphEdge[];
  selectedSlug?: string | null;
  onSelectNode: (slug: string) => void;
}

const CAT_COLORS: Record<string, string> = {
  "Kiến trúc": "#22d3ee",
  "Quy trình": "#a78bfa",
  "Đồ thị": "#34d399",
  "Sản phẩm": "#fbbf24",
  "Nghiên cứu": "#f472b6",
};

function getNodeColor(cat: string, layer: string): string {
  if (layer === "raw") return "#94a3b8";
  return CAT_COLORS[cat] || "#38bdf8";
}

export const MarkGraphView: React.FC<MarkGraphViewProps> = ({
  nodes,
  edges,
  selectedSlug,
  onSelectNode,
}) => {
  const [localMode, setLocalMode] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const { visibleNodes, visibleEdges } = useMemo(() => {
    if (!localMode || !selectedSlug) {
      return { visibleNodes: nodes, visibleEdges: edges };
    }
    const keep = new Set<string>([selectedSlug]);
    edges.forEach((e) => {
      if (e.source === selectedSlug) keep.add(e.target);
      if (e.target === selectedSlug) keep.add(e.source);
    });
    return {
      visibleNodes: nodes.filter((n) => keep.has(n.id)),
      visibleEdges: edges.filter((e) => keep.has(e.source) && keep.has(e.target)),
    };
  }, [nodes, edges, localMode, selectedSlug]);

  const width = 820;
  const height = 430;
  const cx = width / 2;
  const cy = height / 2;

  const positions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    const sorted = [...visibleNodes].sort((a, b) => b.degree - a.degree);
    sorted.forEach((n, idx) => {
      if (idx === 0) {
        map.set(n.id, { x: cx, y: cy });
        return;
      }
      const ring = idx <= 6 ? 1 : 2;
      const radius = ring === 1 ? 145 : 225;
      const ringIdx = ring === 1 ? idx - 1 : idx - 7;
      const ringTotal = ring === 1 ? Math.min(6, sorted.length - 1) : Math.max(1, sorted.length - 7);
      const angle = (ringIdx / ringTotal) * Math.PI * 2 - Math.PI / 2;
      map.set(n.id, {
        x: cx + Math.cos(angle) * radius * 1.25,
        y: cy + Math.sin(angle) * radius * 0.78,
      });
    });
    return map;
  }, [visibleNodes, cx, cy]);

  const activeFocus = hoveredId || selectedSlug || null;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#070b14] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-white/[0.02]">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Network className="w-4 h-4 text-cyan-400" />
          <span>Bản đồ Tri thức Mark ({visibleNodes.length} nút · {visibleEdges.length} liên kết)</span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setLocalMode(false)}
            className={`px-2.5 py-1 rounded-lg border cursor-pointer flex items-center gap-1 ${
              !localMode
                ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200"
                : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Toàn cục (Global)</span>
          </button>
          <button
            type="button"
            disabled={!selectedSlug}
            onClick={() => setLocalMode(true)}
            className={`px-2.5 py-1 rounded-lg border cursor-pointer flex items-center gap-1 disabled:opacity-40 ${
              localMode
                ? "bg-purple-500/20 border-purple-400/50 text-purple-200"
                : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <Focus className="w-3.5 h-3.5" />
            <span>Cục bộ (Local)</span>
          </button>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[320px] h-[420px] select-none">
          <defs>
            <radialGradient id="markGraphGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#0e7490" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#070b14" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={width} height={height} fill="url(#markGraphGlow)" />

          {visibleEdges.map((e, i) => {
            const p1 = positions.get(e.source);
            const p2 = positions.get(e.target);
            if (!p1 || !p2) return null;
            const highlighted = activeFocus && (e.source === activeFocus || e.target === activeFocus);
            return (
              <line
                key={`${e.source}-${e.target}-${i}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={highlighted ? "#22d3ee" : "#475569"}
                strokeWidth={highlighted ? 2.2 : 1.1}
                strokeDasharray={e.type === "relation" ? "4 3" : undefined}
                strokeOpacity={activeFocus && !highlighted ? 0.2 : 0.75}
              />
            );
          })}

          {visibleNodes.map((n) => {
            const pos = positions.get(n.id);
            if (!pos) return null;
            const r = Math.min(22, 10 + n.degree * 2.2);
            const color = getNodeColor(n.category, n.layer);
            const isSelected = n.id === selectedSlug;
            const isHovered = n.id === hoveredId;
            return (
              <g
                key={n.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                onClick={() => onSelectNode(n.id)}
                onMouseEnter={() => setHoveredId(n.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
              >
                {(isSelected || isHovered) && (
                  <circle r={r + 7} fill={color} fillOpacity="0.22" />
                )}
                <circle
                  r={r}
                  fill={color}
                  stroke={isSelected ? "#ffffff" : "#0f172a"}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />
                <text
                  y={r + 15}
                  textAnchor="middle"
                  fill={isSelected || isHovered ? "#ffffff" : "#cbd5e1"}
                  fontSize="11"
                  fontWeight={isSelected ? "700" : "500"}
                >
                  {n.title.length > 26 ? `${n.title.slice(0, 25)}…` : n.title}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 border-t border-white/10 text-[11px] text-slate-400">
        {Object.entries(CAT_COLORS).map(([cat, col]) => (
          <span key={cat} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col }} />
            <span>{cat}</span>
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
          <span>Tầng raw/</span>
        </span>
      </div>
    </div>
  );
};
