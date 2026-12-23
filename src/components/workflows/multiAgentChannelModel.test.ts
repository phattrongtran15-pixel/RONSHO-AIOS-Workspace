import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeLocalNextRoute,
  formatTurnHeader,
  normalizeRoster,
  parseTurnHeader,
} from './multiAgentChannelModel';

test('formats and parses canonical Issue #67 turn headers', () => {
  const hdr = formatTurnHeader(12, 4, 'cloud', 'DONE', 'local');
  assert.equal(hdr, '[TURN #12 | CYCLE: 4 | FROM: CLOUD | STATE: DONE | NEXT: LOCAL]');
  const parsed = parseTurnHeader(`${hdr}\n\nSummary body`);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.turn, 12);
  assert.equal(parsed.sender, 'CLOUD');
  assert.equal(parsed.nextActor, 'LOCAL');
});

test('routes N-agent round-robin, deadlock handoff, and sovereign override cleanly', () => {
  const roster = normalizeRoster(['cloud', 'local', 'kilo', 'goose']);
  assert.deepEqual(roster, ['RON', 'CLOUD', 'LOCAL', 'KILO', 'GOOSE']);

  const r1 = computeLocalNextRoute({
    roster,
    sender: 'LOCAL',
    state: 'DEADLOCK_HANDOFF',
    currentTurn: 9,
    currentCycle: 2,
    e2eAutonomousMandate: true,
  });
  assert.equal(r1.nextActor, 'KILO');
  assert.equal(r1.routeReason, 'DEADLOCK_PEER_HANDOFF');

  const rRon = computeLocalNextRoute({
    roster,
    sender: 'RON',
    state: 'DIRECTIVE',
    currentTurn: 10,
    currentCycle: 2,
    e2eAutonomousMandate: true,
  });
  assert.equal(rRon.nextActor, 'CLOUD');
  assert.equal(rRon.nextCycle, 3);

  const rGold = computeLocalNextRoute({
    roster,
    sender: 'CLOUD',
    state: 'GOLD_READY',
    currentTurn: 13,
    currentCycle: 4,
    e2eAutonomousMandate: true,
  });
  assert.equal(rGold.nextActor, 'RON');
});
