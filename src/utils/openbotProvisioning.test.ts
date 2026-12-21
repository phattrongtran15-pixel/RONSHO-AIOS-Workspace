import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ACTIVE_BOTS,
  OperationGuard,
  buildDuplicatedAgentProfile,
  buildNewBotAgentProfile,
  enforceBotSafetyInvariants,
  validateFolderSandbox,
  validateSkillAddition,
} from './openbotProvisioning';
import type { AgentProfileConfig } from '../data/aiPlatform';

function makeDummyAgent(idx: number): AgentProfileConfig {
  return {
    id: `bot-dummy-${idx}`,
    name: `Bot ${idx}`,
    role: 'Operator',
    personality: 'concise_operator',
    instructions: 'Test',
    primaryModelId: null,
    fallbackModelId: null,
    providerId: null,
    runtimeType: 'server_steward',
    availableTools: [],
    availableSkills: [],
    knowledgeSources: [],
    contextScope: 'Workspace',
    memoryPolicy: 'read_only',
    authorityScope: 'T1_READ',
    automationTriggers: [],
    maxRequestsPerHour: 60,
    enabled: true,
  };
}

test('buildNewBotAgentProfile enforces OpenBot safety & decoupled identity invariants', () => {
  const wsRes = buildNewBotAgentProfile(
    {
      name: 'Research Bot',
      workspaceAccess: 'workspace',
      computerUse: true,
      backupModels: ['gemini-3.5-flash', 'gemini-3.5-flash', 'gpt-4o-mini'],
    },
    []
  );
  assert.equal(wsRes.ok, true);
  if (!wsRes.ok) return;

  assert.match(wsRes.agent.id, /^bot-research-bot-/);
  assert.match(wsRes.agent.avatarSeed || '', /^seed-/);
  assert.match(wsRes.agent.rootThreadId || '', /^ron-thread-/);
  assert.equal(wsRes.agent.workspacePath, `Agents/${wsRes.agent.id}/`);
  assert.equal(wsRes.agent.computerUse, false);
  assert.equal(wsRes.agent.defaultAutoApprove, false);
  assert.equal(wsRes.agent.mcpOptIn, false);
  assert.deepEqual(wsRes.agent.backupModels, ['gemini-3.5-flash', 'gpt-4o-mini']);

  const fullRes = enforceBotSafetyInvariants({
    ...wsRes.agent,
    workspaceAccess: 'full',
    computerUse: true,
    defaultAutoApprove: true,
  });
  assert.equal(fullRes.computerUse, true);
  assert.equal(fullRes.defaultAutoApprove, false);
});

test('buildNewBotAgentProfile enforces 100-bot ceiling and 100-char name limit', () => {
  const longName = 'A'.repeat(101);
  const longRes = buildNewBotAgentProfile({ name: longName }, []);
  assert.equal(longRes.ok, false);

  const fullRoster = Array.from({ length: MAX_ACTIVE_BOTS }, (_, i) => makeDummyAgent(i));
  const limitRes = buildNewBotAgentProfile({ name: 'Overflow Bot' }, fullRoster);
  assert.equal(limitRes.ok, false);
});

test('OperationGuard prevents duplicate dispatches and supports atomic rollback', () => {
  const guard = new OperationGuard();
  assert.equal(guard.begin('op-1'), true);
  assert.equal(guard.begin('op-1'), false);

  guard.rollback('op-1');
  assert.equal(guard.begin('op-1'), true);

  guard.complete('op-1');
  assert.equal(guard.begin('op-1'), false);
});

test('buildDuplicatedAgentProfile preserves avatarSeed + backupModels and remaps excludedFolders', () => {
  const created = buildNewBotAgentProfile(
    {
      name: 'Alpha Lead',
      backupModels: ['gemini-3.5-flash'],
      workspaceAccess: 'full',
      computerUse: true,
    },
    []
  );
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const source: AgentProfileConfig = {
    ...created.agent,
    excludedFolders: [`${created.agent.workspacePath}secrets`, 'C:/Private/Vault'],
  };

  const dup = buildDuplicatedAgentProfile(source, [source]);
  assert.equal(dup.ok, true);
  if (!dup.ok) return;

  assert.notEqual(dup.agent.id, source.id);
  assert.notEqual(dup.agent.rootThreadId, source.rootThreadId);
  assert.equal(dup.agent.avatarSeed, source.avatarSeed);
  assert.deepEqual(dup.agent.backupModels, ['gemini-3.5-flash']);
  assert.deepEqual(dup.agent.excludedFolders, [
    `${dup.agent.workspacePath}secrets`,
    'C:/Private/Vault',
  ]);
  assert.equal(dup.agent.defaultAutoApprove, false);
});

test('validateFolderSandbox blocks traversal and gives excludedFolders strict precedence', () => {
  const traversal = validateFolderSandbox('Agents/../etc', [], []);
  assert.equal(traversal.ok, false);

  const sandbox = validateFolderSandbox(
    'Agents/bot-1',
    ['Shared/Transfers', 'Shared/Transfers/Locked'],
    ['Shared/Transfers/Locked']
  );
  assert.equal(sandbox.ok, true);
  assert.deepEqual(sandbox.allowed, ['Agents/bot-1', 'Shared/Transfers']);
  assert.deepEqual(sandbox.excluded, ['Shared/Transfers/Locked']);
});

test('validateSkillAddition preserves user-owned skills lacking managed marker', () => {
  const blocked = validateSkillAddition('my-custom-skill', [
    { name: 'My-Custom-Skill', managedMarker: false },
  ]);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.preserved, true);
  assert.equal(blocked.reason, 'USER_OWNED_SKILL_PRESERVED');

  const allowed = validateSkillAddition('managed-skill', [
    { name: 'managed-skill', managedMarker: true },
  ]);
  assert.equal(allowed.ok, true);
  assert.equal(allowed.preserved, false);
});
