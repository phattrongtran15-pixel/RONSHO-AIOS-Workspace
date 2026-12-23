/**
 * Multi-Agent Control Channel Client Model (Gen-3 Gold Feature)
 * Mirrors: RON-AIOS/runtime/bridge/multi_agent_control_channel.py
 * Supports #0 RON Sovereign seat + 2..20 autonomous AI agents with Turn-Order routing.
 */

export type ChannelState =
  | 'DIRECTIVE'
  | 'IN_PROCESS'
  | 'DONE'
  | 'REVIEW_PASS'
  | 'REVIEW_REJECT'
  | 'DEADLOCK_HANDOFF'
  | 'BLOCKED'
  | 'GOLD_READY';

export interface ParsedTurnHeader {
  valid: boolean;
  turn?: number;
  cycle?: number;
  sender?: string;
  state?: ChannelState;
  nextActor?: string;
  error?: string;
}

export interface NextRouteResult {
  routeReason: string;
  nextTurn: number;
  nextCycle: number;
  nextActor: string;
  header: string;
  rosterSize: number;
}

export const DEFAULT_MULTI_AGENT_ROSTER = ['RON', 'CLOUD', 'LOCAL', 'KILO', 'GOOSE', 'CODEX'] as const;

const HEADER_RE =
  /^\s*\[TURN\s+#(\d+)\s*\|\s*CYCLE:\s*(\d+)\s*\|\s*FROM:\s*([A-Z0-9_-]+)\s*\|\s*STATE:\s*([A-Z0-9_-]+)\s*\|\s*NEXT:\s*([A-Z0-9_-]+)\s*\]/m;

export function formatTurnHeader(
  turn: number,
  cycle: number,
  sender: string,
  state: ChannelState,
  nextActor: string
): string {
  return `[TURN #${turn} | CYCLE: ${cycle} | FROM: ${sender.toUpperCase()} | STATE: ${state} | NEXT: ${nextActor.toUpperCase()}]`;
}

export function parseTurnHeader(body: string): ParsedTurnHeader {
  const m = HEADER_RE.exec(body || '');
  if (!m) {
    return { valid: false, error: 'MISSING_OR_INVALID_TURN_HEADER' };
  }
  return {
    valid: true,
    turn: Number(m[1]),
    cycle: Number(m[2]),
    sender: m[3].toUpperCase(),
    state: m[4].toUpperCase() as ChannelState,
    nextActor: m[5].toUpperCase(),
  };
}

export function normalizeRoster(raw: string[]): string[] {
  const unique: string[] = [];
  for (const item of raw) {
    const clean = item.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (clean && !unique.includes(clean)) unique.push(clean);
  }
  const withoutRon = unique.filter((x) => x !== 'RON').slice(0, 20);
  if (withoutRon.length === 0) withoutRon.push('CLOUD', 'LOCAL');
  return ['RON', ...withoutRon];
}

export function computeLocalNextRoute(params: {
  roster: string[];
  sender: string;
  state: ChannelState;
  currentTurn: number;
  currentCycle: number;
  e2eAutonomousMandate: boolean;
}): NextRouteResult {
  const members = normalizeRoster(params.roster);
  const agents = members.slice(1);
  const sender = params.sender.trim().toUpperCase();
  const nextTurn = Math.max(1, params.currentTurn + 1);

  if (sender === 'RON') {
    const nextCycle = Math.max(1, params.currentCycle + 1);
    return {
      routeReason: 'SOVEREIGN_OVERRIDE_RESET',
      nextTurn,
      nextCycle,
      nextActor: agents[0],
      rosterSize: members.length,
      header: formatTurnHeader(nextTurn, nextCycle, 'RON', params.state, agents[0]),
    };
  }

  if (params.state === 'GOLD_READY' || params.state === 'BLOCKED') {
    return {
      routeReason: `ESCALATE_TO_SOVEREIGN:${params.state}`,
      nextTurn,
      nextCycle: params.currentCycle,
      nextActor: 'RON',
      rosterSize: members.length,
      header: formatTurnHeader(nextTurn, params.currentCycle, sender, params.state, 'RON'),
    };
  }

  const idx = agents.indexOf(sender);
  const nextIdx = (idx + 1) % agents.length;
  const wrapped = idx >= 0 && nextIdx === 0;
  const nextCycle = wrapped ? params.currentCycle + 1 : params.currentCycle;
  const nextActor = agents[nextIdx];
  const routeReason =
    params.state === 'DEADLOCK_HANDOFF'
      ? 'DEADLOCK_PEER_HANDOFF'
      : params.e2eAutonomousMandate
        ? 'E2E_AUTONOMOUS_TURN'
        : 'ROUND_ROBIN_AGENT_TURN';

  return {
    routeReason,
    nextTurn,
    nextCycle,
    nextActor,
    rosterSize: members.length,
    header: formatTurnHeader(nextTurn, nextCycle, sender, params.state, nextActor),
  };
}
