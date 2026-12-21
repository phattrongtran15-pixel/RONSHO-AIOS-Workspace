import React, { useMemo, useState } from 'react';
import type { SwarmBoardMsg, SwarmMember } from './swarmTypes';

interface Props {
  members: SwarmMember[];
  messages: SwarmBoardMsg[];
  activeSeq: number;
  graphMode: 'HIVE' | 'MENTIONS';
  onSelectActor?: (actorId: string) => void;
}

function parseJsonList(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function beeColor(role: string, isCoordinator: boolean): string {
  if (isCoordinator) return '#f59e0b';
  const r = role.toLowerCase();
  if (r.includes('critic') || r.includes('review')) return '#f97316';
  if (r.includes('lateral') || r.includes('debug')) return '#fb7185';
  if (r.includes('solver') || r.includes('coder')) return '#4ade80';
  if (r.includes('test')) return '#38bdf8';
  return '#a78bfa';
}

function hexPath(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

export const SwarmGraphCanvas: React.FC<Props> = ({
  members,
  messages,
  activeSeq,
  graphMode,
  onSelectActor,
}) => {
  const [hovered, setHovered] = useState<string | null>(null);
  const visibleMsgs = useMemo(
    () => messages.filter((m) => m.seq <= activeSeq),
    [messages, activeSeq]
  );
  const currentMsg = visibleMsgs[visibleMsgs.length - 1] ?? null;

  const nodes = useMemo(() => {
    const w = 680;
    const h = 330;
    const cx = w / 2;
    const cy = h / 2;
    const list = members.length
      ? members
      : Array.from(new Set(messages.map((m) => m.from_actor))).map((id, idx) => ({
          member_id: id,
          assigned_role: id,
          stage_order: idx,
          active_model: '',
        }));
    const n = Math.max(1, list.length);
    return list.map((m, idx) => {
      const isCoord =
        m.member_id.toLowerCase().includes('coordinator') ||
        m.assigned_role.toLowerCase().includes('coordinator') ||
        idx === 0;
      const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
      const rx = graphMode === 'HIVE' ? (isCoord ? 0 : 195) : 230;
      const ry = graphMode === 'HIVE' ? (isCoord ? 0 : 112) : 115;
      const x = isCoord && graphMode === 'HIVE' ? cx : cx + rx * Math.cos(angle);
      const y = isCoord && graphMode === 'HIVE' ? cy : cy + ry * Math.sin(angle);
      const msgCount = visibleMsgs.filter((v) => v.from_actor === m.member_id).length;
      return {
        id: m.member_id,
        role: m.assigned_role || m.member_id,
        isCoord,
        color: beeColor(m.assigned_role || m.member_id, isCoord),
        x,
        y,
        msgCount,
      };
    });
  }, [members, messages, graphMode, visibleMsgs]);

  const edges = useMemo(() => {
    const map = new Map<string, { from: string; to: string; count: number; lastSeq: number }>();
    const nodeIds = new Set(nodes.map((n) => n.id));
    for (const msg of visibleMsgs) {
      const targets = new Set<string>([
        ...parseJsonList(msg.header_recipients_json),
        ...parseJsonList(msg.body_mentions_json),
      ]);
      if (targets.size === 0 && nodes.length > 0) {
        targets.add(nodes[0].id);
      }
      for (const rawTarget of targets) {
        const clean = rawTarget.replace(/^@/, '');
        const match = Array.from(nodeIds).find(
          (id) => id.toLowerCase() === clean.toLowerCase() || id.toLowerCase().includes(clean.toLowerCase())
        );
        if (!match || match === msg.from_actor || !nodeIds.has(msg.from_actor)) continue;
        const key = `${msg.from_actor}->${match}`;
        const prev = map.get(key);
        map.set(key, {
          from: msg.from_actor,
          to: match,
          count: (prev?.count || 0) + 1,
          lastSeq: Math.max(prev?.lastSeq || 0, msg.seq),
        });
      }
    }
    return Array.from(map.values());
  }, [nodes, visibleMsgs]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  return (
    <div className="relative rounded-lg border border-[var(--border-hairline)] bg-[#0b0d12] overflow-hidden">
      <svg viewBox="0 0 680 330" className="w-full h-[310px] block select-none">
        <defs>
          <marker id="swarmArrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#64748b" />
          </marker>
          <marker id="swarmArrowHot" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#f59e0b" />
          </marker>
        </defs>

        {graphMode === 'HIVE' && (
          <g opacity="0.16">
            <path d={hexPath(340, 165, 130)} fill="none" stroke="#f59e0b" strokeWidth="1" />
            <path d={hexPath(340, 165, 68)} fill="none" stroke="#fbbf24" strokeWidth="1" strokeDasharray="4 4" />
          </g>
        )}

        {edges.map((e) => {
          const a = nodeMap.get(e.from);
          const b = nodeMap.get(e.to);
          if (!a || !b) return null;
          const isHot = currentMsg && currentMsg.from_actor === e.from && e.lastSeq === currentMsg.seq;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const curve = graphMode === 'MENTIONS' ? 28 : 12;
          const len = Math.hypot(dx, dy) || 1;
          const cx = mx - (dy / len) * curve;
          const cy = my + (dx / len) * curve;
          const dim = hovered && hovered !== e.from && hovered !== e.to;
          return (
            <g key={`${e.from}-${e.to}`} opacity={dim ? 0.18 : 1}>
              <path
                d={`M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`}
                fill="none"
                stroke={isHot ? '#f59e0b' : '#475569'}
                strokeWidth={isHot ? 2.4 : Math.min(2.2, 1 + e.count * 0.25)}
                strokeDasharray={isHot ? '6 4' : undefined}
                markerEnd={isHot ? 'url(#swarmArrowHot)' : 'url(#swarmArrow)'}
              />
              <circle cx={cx} cy={cy} r="9" fill="#0f172a" stroke={isHot ? '#f59e0b' : '#334155'} strokeWidth="1" />
              <text x={cx} y={cy + 3} textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="monospace">
                {e.count}
              </text>
            </g>
          );
        })}

        {nodes.map((n) => {
          const isCurrent = currentMsg?.from_actor === n.id;
          const dim = hovered && hovered !== n.id;
          const r = n.isCoord ? 34 : 26;
          return (
            <g
              key={n.id}
              transform={`translate(${n.x},${n.y})`}
              opacity={dim ? 0.45 : 1}
              className="cursor-pointer"
              onMouseEnter={() => setHovered(n.id)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelectActor?.(n.id)}
            >
              <path
                d={hexPath(0, 0, r)}
                fill="#111827"
                stroke={isCurrent ? '#f59e0b' : n.color}
                strokeWidth={isCurrent ? 2.8 : 1.6}
              />
              <rect x="-8" y="-7" width="16" height="11" rx="3" fill={n.color} />
              <rect x="-5" y="-5" width="3" height="7" fill="#0b0d12" />
              <rect x="2" y="-5" width="3" height="7" fill="#0b0d12" />
              <rect x="-6" y="-12" width="5" height="4" rx="2" fill="#e2e8f0" opacity="0.7" />
              <rect x="1" y="-12" width="5" height="4" rx="2" fill="#e2e8f0" opacity="0.7" />
              <text y={r + 14} textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="600">
                {n.id.length > 16 ? `${n.id.slice(0, 14)}…` : n.id}
              </text>
              <text y={r + 25} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                {n.msgCount} lượt
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex items-center justify-between px-3 py-1.5 text-[10px] border-t border-[var(--border-hairline)] text-[var(--text-muted)]">
        <span>Chế độ: {graphMode === 'HIVE' ? 'Hive (Tổ ong)' : 'Mentions (@luồng trao đổi)'}</span>
        <span>
          {currentMsg ? `Đang ở lượt #${currentMsg.seq} · ${currentMsg.from_actor}` : 'Chưa có lượt hiển thị'}
        </span>
      </div>
    </div>
  );
};
