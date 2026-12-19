import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIMULATED_UPTIME_ENDPOINTS,
  SIMULATED_WIRE_LOG,
  createSimulatedBridgePulse,
  createSimulatedCanary10Core,
  createSimulatedCircuitProbe,
  createSimulatedCodeTopology,
  createSimulatedHygieneStatus,
  createSimulatedKnowledgeBoard,
  createSimulatedLiveTraces,
  createSimulatedLlmAnalysis,
  createSimulatedMcpFleet,
  createSimulatedShiftBoard,
  resolveSimulatedHygieneGuide,
} from './sandboxSimulationData';

test('simulated bridge telemetry and uptime datasets are complete and self-consistent', () => {
  const pulse = createSimulatedBridgePulse();
  assert.equal(pulse.status, 'OK');
  assert.equal(pulse.kill_switch.enabled, false);
  assert.ok(pulse.multi_ai_oee_24h.length >= 4);
  assert.ok(pulse.recent_incidents.length >= 2);
  assert.ok(SIMULATED_UPTIME_ENDPOINTS.length >= 5);
  assert.ok(SIMULATED_WIRE_LOG.length >= 8);
});

test('simulated shift board and MCP fleet counts match array lengths', () => {
  const board = createSimulatedShiftBoard();
  assert.equal(board.active_locks_count, board.active_locks.length);
  assert.equal(board.work_items_count, board.work_items.length);

  const { fleet, sync } = createSimulatedMcpFleet();
  assert.equal(fleet.active_sessions_count, fleet.active_sessions.length);
  assert.equal(sync.status, 'SYNCED');
  assert.ok(fleet.worktree_pool.length >= 4);
});

test('simulated circuit probe covers all 3 probe modes and 10 core modules', () => {
  const probe = createSimulatedCircuitProbe(12);
  assert.equal(probe.automation.total, probe.automation.items.length);
  assert.equal(probe.core_chain.links_total, probe.core_chain.links.length);
  assert.equal(probe.core_files.cores_total, probe.core_files.cores.length);
  assert.equal(probe.core_files.cores_total, 10);
  const actualFiles = probe.core_files.cores.reduce((acc, c) => acc + c.files.length, 0);
  assert.equal(probe.core_files.files_checked, actualFiles);
});

test('simulated code topology edges reference existing nodes only', () => {
  const topo = createSimulatedCodeTopology();
  const nodeIds = new Set(topo.nodes.map((n) => n.node_id));
  assert.equal(topo.summary.nodes_total, topo.nodes.length);
  assert.equal(topo.summary.edges_total, topo.edges.length);
  for (const edge of topo.edges) {
    assert.ok(nodeIds.has(edge.src), `missing src node ${edge.src}`);
    assert.ok(nodeIds.has(edge.dst), `missing dst node ${edge.dst}`);
  }
});

test('simulated hygiene guide routes Vietnamese and English queries accurately', () => {
  const hygiene = createSimulatedHygieneStatus();
  assert.equal(hygiene.docs.total_actual - hygiene.docs.total_registered, hygiene.docs.orphan_docs.length);
  assert.equal(resolveSimulatedHygieneGuide('kiểm tra khóa file').route.mod, 'M16_SELF_HEALTH');
  assert.equal(resolveSimulatedHygieneGuide('quản trị tài sản sha-256').route.mod, 'M09_ASSETS');
  assert.equal(resolveSimulatedHygieneGuide('nhật ký trace').route.mod, 'M14_AGENT_LIVE_TRACE');
  assert.equal(resolveSimulatedHygieneGuide('phê duyệt công việc').route.mod, 'M03_WORK');
});

test('simulated live traces, 10-core canary, and knowledge board are richly populated', () => {
  const traces = createSimulatedLiveTraces();
  assert.ok(traces.length >= 10);
  assert.ok(traces.some((t) => t.status === 'RUNNING'));
  assert.ok(traces.some((t) => t.status === 'ERROR'));
  assert.ok(traces.some((t) => t.status === 'BLOCKED'));

  const canary = createSimulatedCanary10Core(1);
  assert.equal(canary.total, 10);
  assert.equal(canary.passed + canary.failed, canary.total);

  const board = createSimulatedKnowledgeBoard();
  assert.ok(board.cores.length >= 8);
  assert.ok(board.ideas.length >= 5);
  assert.ok(board.statements.length >= 3);

  const llm = createSimulatedLlmAnalysis('issues');
  assert.ok(llm.items.length >= 3);
});
