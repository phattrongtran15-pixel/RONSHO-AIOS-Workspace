import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { OPENBOT_CANONICAL_NODE_KINDS, OpenBotWorkflowMemoryStore } from './openbotWorkflowMemoryStore';

async function withTempStore(run: (store: OpenBotWorkflowMemoryStore, dir: string) => Promise<void>) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'openbot-ops-test-'));
  try {
    await run(new OpenBotWorkflowMemoryStore(dir), dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

test('1. Validates all 9 canonical OpenBot node kinds and rejects unknown kind', async () => {
  await withTempStore(async (store) => {
    const nodes = OPENBOT_CANONICAL_NODE_KINDS.map((kind, i) => ({ id: `n-${i}`, kind, title: `Node ${kind}` }));
    const saved = await store.saveWorkflow({ id: 'wf-9node', name: '9-Node OpenBot Flow', nodes });
    assert.equal(saved.workflow.nodes.length, 9);
    assert.equal(saved.version.reason, 'auto');
    await assert.rejects(
      () => store.saveWorkflow({ name: 'Bad Node', nodes: [{ id: 'bad', kind: 'unknown_kind' as never, title: 'Bad' }] }),
      /Unsupported OpenBot node kind/
    );
  });
});

test('2. Enforces workflow concurrency skip, queue, and parallel 2..10 bounds', async () => {
  await withTempStore(async (store) => {
    const okParallel = await store.saveWorkflow({
      name: 'Parallel 4',
      concurrency: { mode: 'parallel', maxParallel: 4 },
      nodes: [{ id: 't1', kind: 'trigger', title: 'Start' }],
    });
    assert.equal(okParallel.workflow.concurrency.mode, 'parallel');
    assert.equal(okParallel.workflow.concurrency.maxParallel, 4);
    await assert.rejects(
      () => store.saveWorkflow({ name: 'Too Low', concurrency: { mode: 'parallel', maxParallel: 1 }, nodes: [] }),
      /between 2 and 10/
    );
    await assert.rejects(
      () => store.saveWorkflow({ name: 'Too High', concurrency: { mode: 'parallel', maxParallel: 11 }, nodes: [] }),
      /between 2 and 10/
    );
  });
});

test('3. Persists workflow_versions auto, run, and restore snapshots cleanly', async () => {
  await withTempStore(async (store) => {
    const v1 = await store.saveWorkflow({ id: 'wf-ver', name: 'Flow V1', nodes: [{ id: 'n1', kind: 'prompt', title: 'Prompt 1' }] });
    await store.saveWorkflow({ id: 'wf-ver', name: 'Flow V2', nodes: [{ id: 'n2', kind: 'approval', title: 'Gate' }] });
    const runRes = await store.transitionFsm('wf-ver', 'running', 'Execute check');
    assert.equal(runRes.runVersion?.reason, 'run');
    const restored = await store.restoreVersion('wf-ver', v1.version.id);
    assert.equal(restored.workflow.name, 'Flow V1');
    assert.equal(restored.workflow.nodes[0].id, 'n1');
    assert.equal(restored.version.reason, 'restore');
  });
});

test('4. Enforces 6-state OpenBot FSM transitions and rejects invalid jumps', async () => {
  await withTempStore(async (store) => {
    await store.saveWorkflow({ id: 'wf-fsm', name: 'FSM Check', nodes: [{ id: 'n1', kind: 'trigger', title: 'Go' }] });
    const s1 = await store.transitionFsm('wf-fsm', 'running');
    assert.equal(s1.workflow.fsmState, 'running');
    const s2 = await store.transitionFsm('wf-fsm', 'approval');
    assert.equal(s2.workflow.fsmState, 'approval');
    await assert.rejects(() => store.transitionFsm('wf-fsm', 'done'), /Invalid FSM transition: approval -> done/);
    const s3 = await store.transitionFsm('wf-fsm', 'stopping');
    assert.equal(s3.workflow.fsmState, 'stopping');
    const s4 = await store.transitionFsm('wf-fsm', 'done');
    assert.equal(s4.workflow.fsmState, 'done');
  });
});

test('5. Evaluates routine limitPolicy and missedPolicy across chat and thread targets', async () => {
  await withTempStore(async (store) => {
    const rWait = await store.saveRoutine({
      workflowId: 'wf-1',
      name: 'Hourly Audit',
      limitPolicy: 'wait',
      missedPolicy: 'run-once',
      runIn: 'thread',
    });
    const resMissed = await store.triggerRoutine(rWait.id, { missedTrigger: true });
    assert.equal(resMissed.action, 'started');
    assert.equal(resMissed.routine.lastStatus, 'STARTED_THREAD');
    const resQueue = await store.triggerRoutine(rWait.id, { concurrentRunning: true });
    assert.equal(resQueue.action, 'queued');

    const rSkip = await store.saveRoutine({
      workflowId: 'wf-1',
      name: 'Strict Routine',
      limitPolicy: 'skip',
      missedPolicy: 'skip',
      runIn: 'chat',
    });
    assert.equal((await store.triggerRoutine(rSkip.id, { missedTrigger: true })).action, 'skipped');
    assert.equal((await store.triggerRoutine(rSkip.id, { concurrentRunning: true })).action, 'skipped');
  });
});

test('6. Deduplicates agent_memories by normalizedText, toggles selected, and deletes safely', async () => {
  await withTempStore(async (store) => {
    const first = await store.upsertMemory({ agentId: 'bot-bin', text: '  Luôn khóa GP-07   trước deploy ', origin: 'manual', site: 'ops' });
    assert.equal(first.deduplicated, false);
    const dup = await store.upsertMemory({ agentId: 'bot-bin', text: 'luôn khóa gp-07 trước deploy', origin: 'automatic', site: 'vault' });
    assert.equal(dup.deduplicated, true);
    assert.equal(dup.memory.id, first.memory.id);
    assert.equal((await store.listMemories('bot-bin')).length, 1);

    const toggled = await store.toggleMemorySelected(first.memory.id, false);
    assert.equal(toggled.selected, false);
    assert.equal(await store.deleteMemory(first.memory.id), true);
    assert.equal((await store.listMemories('bot-bin')).length, 0);
  });
});
