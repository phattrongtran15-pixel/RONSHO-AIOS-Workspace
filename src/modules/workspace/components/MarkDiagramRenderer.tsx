import React, { useMemo, useState } from "react";
import { Copy, Check, GitFork, Code2 } from "lucide-react";

interface ParsedNode {
  id: string;
  label: string;
}

interface ParsedEdge {
  from: string;
  to: string;
  label?: string;
}

function parseMermaidFlow(code: string): { nodes: ParsedNode[]; edges: ParsedEdge[] } {
  const nodeMap = new Map<string, string>();
  const edges: ParsedEdge[] = [];
  const lines = code.replace(/\r\n/g, "\n").split("\n");

  const registerNode = (rawToken: string): string => {
    const token = rawToken.trim();
    const m = token.match(/^([A-Za-z0-9_-]+)\s*(?:\["([^"]+)"\]|\[([^\]]+)\]|\("([^"]+)"\)|\(([^)]+)\))?$/);
    if (!m) {
      const id = token.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16) || `N${nodeMap.size}`;
      if (!nodeMap.has(id)) nodeMap.set(id, token);
      return id;
    }
    const id = m[1];
    const label = m[2] || m[3] || m[4] || m[5];
    if (label) nodeMap.set(id, label);
    else if (!nodeMap.has(id)) nodeMap.set(id, id);
    return id;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || /^(graph|flowchart|subgraph|end|%%)/i.test(line)) continue;
    const edgeMatch = line.match(/^(.+?)\s*-->\s*(?:\|([^|]+)\|\s*)?(.+)$/);
    if (edgeMatch) {
      const fromId = registerNode(edgeMatch[1]);
      const toId = registerNode(edgeMatch[3]);
      edges.push({ from: fromId, to: toId, label: edgeMatch[2]?.trim() });
    } else {
      registerNode(line);
    }
  }
  return {
    nodes: Array.from(nodeMap.entries()).map(([id, label]) => ({ id, label })),
    edges,
  };
}

export const MarkDiagramRenderer: React.FC<{ code: string; compact?: boolean }> = ({ code, compact = false }) => {
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  const { nodes, edges } = useMemo(() => parseMermaidFlow(code), [code]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const nodeW = compact ? 220 : 280;
  const nodeH = 44;
  const gapY = 34;
  const svgW = Math.max(320, nodeW + 80);
  const svgH = Math.max(120, nodes.length * (nodeH + gapY) + 32);

  const posMap = new Map<string, { x: number; y: number }>();
  nodes.forEach((n, idx) => {
    posMap.set(n.id, { x: svgW / 2, y: 24 + idx * (nodeH + gapY) + nodeH / 2 });
  });

  return (
    <div className="my-3 rounded-xl border border-cyan-500/30 bg-[#0b1220]/90 overflow-hidden shadow-lg">
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/10 bg-cyan-950/30 text-xs">
        <div className="flex items-center gap-2 text-cyan-300 font-medium">
          <GitFork className="w-3.5 h-3.5" />
          <span>Sơ đồ trực quan Mark ({nodes.length} nút)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowRaw((v) => !v)}
            className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 flex items-center gap-1 cursor-pointer"
          >
            <Code2 className="w-3 h-3" />
            <span>{showRaw ? "Xem sơ đồ" : "Mã Mermaid"}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? "Đã chép" : "Chép"}</span>
          </button>
        </div>
      </div>

      {showRaw || nodes.length === 0 ? (
        <pre className="p-3 text-xs text-cyan-100/90 overflow-x-auto font-mono whitespace-pre-wrap">{code}</pre>
      ) : (
        <div className="p-3 overflow-x-auto flex justify-center">
          <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="max-w-full h-auto">
            <defs>
              <marker id="markArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
              </marker>
            </defs>
            {edges.map((e, i) => {
              const p1 = posMap.get(e.from);
              const p2 = posMap.get(e.to);
              if (!p1 || !p2) return null;
              const y1 = p1.y + nodeH / 2;
              const y2 = p2.y - nodeH / 2 - 4;
              return (
                <g key={`${e.from}-${e.to}-${i}`}>
                  <line x1={p1.x} y1={y1} x2={p2.x} y2={y2} stroke="#22d3ee" strokeWidth="1.8" strokeOpacity="0.85" markerEnd="url(#markArrow)" />
                  {e.label && (
                    <text x={(p1.x + p2.x) / 2 + 8} y={(y1 + y2) / 2} fill="#94a3b8" fontSize="10">
                      {e.label}
                    </text>
                  )}
                </g>
              );
            })}
            {nodes.map((n, idx) => {
              const p = posMap.get(n.id)!;
              const isStart = idx === 0;
              const isEnd = idx === nodes.length - 1;
              const fill = isStart ? "#164e63" : isEnd ? "#064e3b" : "#1e293b";
              const stroke = isStart ? "#22d3ee" : isEnd ? "#34d399" : "#64748b";
              return (
                <g key={n.id}>
                  <rect
                    x={p.x - nodeW / 2}
                    y={p.y - nodeH / 2}
                    width={nodeW}
                    height={nodeH}
                    rx="10"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="1.5"
                  />
                  <text
                    x={p.x}
                    y={p.y + 4}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="12"
                    fontWeight={isStart || isEnd ? "600" : "500"}
                  >
                    {n.label.length > 36 ? `${n.label.slice(0, 35)}…` : n.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
};
