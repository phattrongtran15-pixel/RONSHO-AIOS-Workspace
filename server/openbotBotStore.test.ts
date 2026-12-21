import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OpenBotBotStore } from './openbotBotStore.ts';

function withTempStore(fn: (store: OpenBotBotStore, root: string) => Promise<void> | void): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ronsho-openbot-vault-'));
  const store = new OpenBotBotStore(root);
  return Promise.resolve(fn(store, root)).finally(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });
}

test('createBot creates physical workspace Agents/<id>, registry.json & events.jsonl', async () => {
  await withTempStore(async (store, root) => {
    const res = await store.createBot(
      { name: 'Builder Prime', workspaceAccess: 'workspace', computerUse: true },
      'op-create-1'
    );
    assert.equal(res.ok, true);
    assert.equal(res.idempotent, false);
    assert.ok(res.bot);

    const botDir = path.join(root, 'Agents', res.bot.id);
    assert.equal(fs.existsSync(botDir), true);
    assert.equal(fs.existsSync(path.join(botDir, 'bot.json')), true);
    assert.equal(fs.existsSync(path.join(botDir, 'memory.json')), true);
    assert.equal(fs.existsSync(path.join(botDir, 'skills')), true);
    assert.equal(fs.existsSync(path.join(root, 'Shared', 'Transfers')), true);
    assert.equal(fs.existsSync(store.registryFile), true);
    assert.equal(store.listEvents(10).length, 1);
    assert.equal(store.listEvents(10)[0].type, 'BOT_CREATED');
  });
});

test('createBot performs atomic rollback leaving 0 orphan folders if registry write fails', async () => {
  await withTempStore(async (store, root) => {
    store.injectRegistryWriteFailure = () => true;
    const res = await store.createBot({ name: 'Should Rollback' }, 'op-rollback-1');
    assert.equal(res.ok, false);
    const createdDirs = fs.readdirSync(path.join(root, 'Agents'));
    assert.equal(createdDirs.length, 0);
  });
});

test('createBot operationId prevents duplicate creation on double dispatch', async () => {
  await withTempStore(async (store) => {
    const first = await store.createBot({ name: 'Singleton Bot' }, 'op-idem-1');
    const second = await store.createBot({ name: 'Singleton Bot' }, 'op-idem-1');
    assert.equal(first.ok, true);
    assert.equal(second.ok, true);
    assert.equal(second.idempotent, true);
    assert.equal(first.bot?.id, second.bot?.id);
    assert.equal(store.listBots().bots.length, 1);
  });
});

test('duplicateBot stages via .ron-stage, copies workspace files, preserves avatarSeed & remaps excludedFolders', async () => {
  await withTempStore(async (store, root) => {
    const created = await store.createBot(
      {
        name: 'Scout Source',
        workspaceAccess: 'full',
        computerUse: true,
        backupModels: ['gemini-3.5-flash'],
      },
      'op-src-1'
    );
    assert.equal(created.ok, true);
    assert.ok(created.bot);

    const srcMarkerFile = path.join(created.bot.physicalDir, 'notes.txt');
    fs.writeFileSync(srcMarkerFile, 'hello-clone', 'utf8');
    await store.updateBot(created.bot.id, {
      excludedFolders: [`${created.bot.workspacePath}private`, 'C:/Vault/Secret'],
    });

    const dup = await store.duplicateBot(created.bot.id, 'op-dup-1');
    assert.equal(dup.ok, true);
    assert.ok(dup.bot);
    assert.notEqual(dup.bot.id, created.bot.id);
    assert.equal(dup.bot.avatarSeed, created.bot.avatarSeed);
    assert.deepEqual(dup.bot.backupModels, ['gemini-3.5-flash']);
    assert.equal(fs.existsSync(path.join(dup.bot.physicalDir, 'notes.txt')), true);
    assert.deepEqual(dup.bot.excludedFolders, [
      `${dup.bot.workspacePath}private`,
      'C:/Vault/Secret',
    ]);
    assert.equal(fs.readdirSync(path.join(root, '.ron-stage')).length, 0);
  });
});

test('enforce OPS-BOT-01 invariants: workspace locks computerUse, computerUse locks defaultAutoApprove', async () => {
  await withTempStore(async (store) => {
    const wsBot = await store.createBot(
      { name: 'Safe Bot', workspaceAccess: 'workspace', computerUse: true },
      'op-safe-1'
    );
    assert.equal(wsBot.ok, true);
    assert.equal(wsBot.bot?.computerUse, false);
    assert.equal(wsBot.bot?.defaultAutoApprove, false);
    assert.equal(wsBot.bot?.mcpOptIn, false);

    const badName = await store.createBot({ name: 'X'.repeat(101) }, 'op-bad-name');
    assert.equal(badName.ok, false);
  });
});

test('installManagedSkill preserves user-owned skills without .ronsho-managed marker', async () => {
  await withTempStore(async (store) => {
    const created = await store.createBot({ name: 'Skill Host' }, 'op-skill-host');
    assert.equal(created.ok, true);
    assert.ok(created.bot);

    const userSkillDir = path.join(created.bot.physicalDir, 'skills', 'custom-user-skill');
    fs.mkdirSync(userSkillDir, { recursive: true });
    fs.writeFileSync(path.join(userSkillDir, 'SKILL.md'), '# User Custom Skill', 'utf8');

    const blocked = await store.installManagedSkill(
      created.bot.id,
      'custom-user-skill',
      '# Overwrite Attempt'
    );
    assert.equal(blocked.ok, false);
    assert.equal(blocked.preserved, true);
    assert.equal(blocked.reason, 'USER_OWNED_SKILL_PRESERVED');
    assert.equal(fs.readFileSync(path.join(userSkillDir, 'SKILL.md'), 'utf8'), '# User Custom Skill');

    const ok = await store.installManagedSkill(
      created.bot.id,
      'official-ronsho-skill',
      '# Managed Skill'
    );
    assert.equal(ok.ok, true);
  });
});
