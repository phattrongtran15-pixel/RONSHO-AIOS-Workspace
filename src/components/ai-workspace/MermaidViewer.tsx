import React, { useMemo, useState } from 'react';
import { Check, Code2, Copy, Eye, Maximize2, X } from 'lucide-react';
import { parseSimpleMermaidFlowchart } from './chatRichBlocks';

interface MermaidViewerProps {
  code: string;
}

const MermaidSvgCanvas: React.FC<{ code: string; expanded?: boolean }> = ({
  code,
  expanded = false,
}) => {
  const graph = useMemo(() => parseSimpleMermaidFlowchart(code), [code]);
  const nodeCount = graph.nodes.length;

  if (nodeCount === 0) {
    return (
      <div className="p-4 text-[12px] text-[var(--text-muted)] font-mono-tech">
        Không thể phân tích sơ đồ Mermaid — chuyển sang chế độ Code để xem chi tiết.
      </div>
    );
  }

  const isHorizontal = graph.direction === 'LR';
  const nodeW = expanded ? 210 : 148;
  const nodeH = expanded ? 52 : 42;
  const gapX = expanded ? 62 : 28;
  const gapY = expanded ? 56 : 38;
  const pad = 16;

  const positions = new Map<string, { x: number; y: number }>();
  graph.nodes.forEach((n, idx) => {
    if (isHorizontal) {
      positions.set(n.id, { x: pad + idx * (nodeW + gapX), y: pad + 18 });
    } else {
      positions.set(n.id, { x: pad + 24, y: pad + idx * (nodeH + gapY) });
    }
  });

  const width = isHorizontal
    ? pad * 2 + nodeCount * nodeW + Math.max(0, nodeCount - 1) * gapX
    : pad * 2 + nodeW + 48;
  const height = isHorizontal
    ? pad * 2 + nodeH + 36
    : pad * 2 + nodeCount * nodeH + Math.max(0, nodeCount - 1) * gapY;

  return (
    <div className="overflow-x-auto p-3">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block max-w-none mx-auto"
        role="img"
        aria-label="Sơ đồ luồng Mermaid"
      >
        <defs>
          <marker
            id={`mermaid-arrow-${expanded ? 'exp' : 'inline'}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-primary)" />
          </marker>
        </defs>

        {graph.edges.map((edge, idx) => {
          const from = positions.get(edge.from);
          const to = positions.get(edge.to);
          if (!from || !to) return null;
          const x1 = isHorizontal ? from.x + nodeW : from.x + nodeW / 2;
          const y1 = isHorizontal ? from.y + nodeH / 2 : from.y + nodeH;
          const x2 = isHorizontal ? to.x : to.x + nodeW / 2;
          const y2 = isHorizontal ? to.y + nodeH / 2 : to.y;
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2;
          const d = isHorizontal
            ? `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`
            : `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;

          return (
            <g key={`${edge.from}-${edge.to}-${idx}`}>
              <path
                d={d}
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="1.75"
                markerEnd={`url(#mermaid-arrow-${expanded ? 'exp' : 'inline'})`}
              />
              {edge.label && (
                <text
                  x={midX}
                  y={midY - 6}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="10"
                  className="font-mono-tech"
                >
                  {edge.label}
                </text>
              )}
            </g>
          );
        })}

        {graph.nodes.map((node, idx) => {
          const pos = positions.get(node.id);
          if (!pos) return null;
          const isFirst = idx === 0;
          const isLast = idx === graph.nodes.length - 1;
          const label = node.label.length > 22 ? `${node.label.slice(0, 20)}…` : node.label;

          return (
            <g key={node.id} transform={`translate(${pos.x}, ${pos.y})`}>
              <rect
                width={nodeW}
                height={nodeH}
                rx="8"
                fill="var(--bg-elevated)"
                stroke={isFirst || isLast ? 'var(--accent-primary)' : 'var(--border-strong)'}
                strokeWidth="1.25"
              />
              <text
                x={nodeW / 2}
                y={nodeH / 2 + 4}
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize={expanded ? '12' : '11'}
                fontWeight="600"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const MermaidViewer: React.FC<MermaidViewerProps> = ({ code }) => {
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <>
      <div
        data-testid="mermaid-viewer"
        className="my-2.5 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden"
      >
        <div className="px-2.5 py-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-1.5">
          <div className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] bg-[var(--bg-canvas)] p-0.5 border border-[var(--border-hairline)] shrink-0">
            <button
              type="button"
              data-testid="mermaid-tab-preview"
              onClick={() => setViewMode('preview')}
              className={`h-6 px-2 rounded-[var(--radius-xs)] text-[11px] font-medium whitespace-nowrap inline-flex items-center gap-1 transition-colors cursor-pointer ${
                viewMode === 'preview'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Eye className="w-3 h-3 shrink-0" strokeWidth={1.75} />
              <span>Sơ đồ</span>
            </button>
            <button
              type="button"
              data-testid="mermaid-tab-code"
              onClick={() => setViewMode('code')}
              className={`h-6 px-2 rounded-[var(--radius-xs)] text-[11px] font-medium whitespace-nowrap inline-flex items-center gap-1 transition-colors cursor-pointer ${
                viewMode === 'code'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Code2 className="w-3 h-3 shrink-0" strokeWidth={1.75} />
              <span>Code</span>
            </button>
          </div>

          <div className="inline-flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Sao chép mã Mermaid"
              className="h-6 px-2 rounded-[var(--radius-xs)] text-[11px] whitespace-nowrap text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3 h-3 text-[var(--status-ok)] shrink-0" strokeWidth={1.75} />
              ) : (
                <Copy className="w-3 h-3 shrink-0" strokeWidth={1.75} />
              )}
              <span>{copied ? 'Đã chép' : 'Chép'}</span>
            </button>
            <button
              type="button"
              data-testid="mermaid-expand-btn"
              onClick={() => setExpanded(true)}
              aria-label="Mở rộng sơ đồ Mermaid"
              className="h-6 px-2 rounded-[var(--radius-xs)] text-[11px] whitespace-nowrap text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3 h-3 shrink-0" strokeWidth={1.75} />
              <span className="hidden sm:inline">Mở rộng</span>
            </button>
          </div>
        </div>

        {viewMode === 'preview' ? (
          <MermaidSvgCanvas code={code} />
        ) : (
          <pre className="p-3 overflow-x-auto font-mono-tech text-[11.5px] leading-relaxed text-[var(--text-primary)]">
            <code>{code}</code>
          </pre>
        )}
      </div>

      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem toàn màn hình sơ đồ Mermaid"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--bg-canvas)]/85 backdrop-blur-sm"
        >
          <div className="w-full max-w-5xl rounded-[var(--radius-card)] bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl overflow-hidden">
            <div className="px-4 h-11 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                Sơ đồ Mermaid · Xem phóng lớn
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Đóng cửa sổ phóng lớn"
                className="w-7 h-7 rounded-[var(--radius-xs)] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-[var(--bg-canvas)] max-h-[75vh] overflow-auto">
              <MermaidSvgCanvas code={code} expanded />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
