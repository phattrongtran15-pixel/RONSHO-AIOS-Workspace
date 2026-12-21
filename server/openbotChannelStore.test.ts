import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OpenBotChannelStore, resolveChannelRecipients } from './openbotChannelStore.ts';

function withTempChannelStore(
  fn: (store: OpenBotChannelStore, root: string) => Promise<void> | void
): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ronsho-channel-vault-'));
  const store = new OpenBotChannelStore(root);
  return Promise.resolve(fn(store, root)).finally(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });
}

test('createChannel assigns leadAgentId and distinct threadId per member context', async () => {
  await withTempChannelStore(async (store) => {
    const res = await store.createChannel({
      name: 'Launch Squad',
      members: [
        { agentId: 'atlas', name: 'Atlas', role: 'Team lead' },
        { agentId: 'forge', name: 'Forge', role: 'Builder' },
        { agentId: 'scout', name: 'Scout', role: 'Research' },
      ],
      leadAgentId: 'atlas',
    });
    assert.equal(res.ok, true);
    assert.ok(res.channel);
    assert.equal(res.channel.leadAgentId, 'atlas');
    const threadIds = Object.values(res.channel.contexts).map((c) => c.threadId);
    assert.equal(new Set(threadIds).size, 3);
  });
});

test('resolveChannelRecipients enforces precedence & keeps non-selected members idle', () => {
  const channel = {
    leadAgentId: 'atlas',
    members: [
      { agentId: 'atlas', name: 'Atlas' },
      { agentId: 'forge', name: 'Forge' },
      { agentId: 'scout', name: 'Scout' },
    ],
  };

  const tagged = resolveChannelRecipients(channel, 'Hey @[Forge](agent:forge) check PR');
  assert.equal(tagged.mode, 'mention');
  assert.deepEqual(tagged.recipientIds, ['forge']);
  assert.deepEqual(tagged.idleIds, ['atlas', 'scout']);

  const everyone = resolveChannelRecipients(channel, '@everyone sync up');
  assert.equal(everyone.mode, 'everyone');
  assert.equal(everyone.recipientIds.length, 3);
  assert.deepEqual(everyone.idleIds, []);

  const typed = resolveChannelRecipients(channel, 'ask @Scout to verify');
  assert.equal(typed.mode, 'mention');
  assert.deepEqual(typed.recipientIds, ['scout']);

  const lead = resolveChannelRecipients(channel, 'general status update');
  assert.equal(lead.mode, 'lead');
  assert.deepEqual(lead.recipientIds, ['atlas']);
  assert.deepEqual(lead.idleIds, ['forge', 'scout']);
});

test('postChannelMessage enforces max 2 agent replies per request', async () => {
  await withTempChannelStore(async (store) => {
    const chRes = await store.createChannel({
      name: 'Loop Guard Room',
      members: [
        { agentId: 'atlas', name: 'Atlas' },
        { agentId: 'forge', name: 'Forge' },
      ],
    });
    assert.ok(chRes.channel);
    const id = chRes.channel.id;
    const r1 = await store.postChannelMessage(id, {
      text: 'Reply 1',
      senderType: 'agent',
      senderId: 'atlas',
      requestId: 'req-42',
    });
    const r2 = await store.postChannelMessage(id, {
      text: 'Reply 2',
      senderType: 'agent',
      senderId: 'forge',
      requestId: 'req-42',
    });
    const r3 = await store.postChannelMessage(id, {
      text: 'Reply 3 should block',
      senderType: 'agent',
      senderId: 'atlas',
      requestId: 'req-42',
    });
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    assert.equal(r3.ok, false);
    assert.equal(r3.error, 'MAX_CHANNEL_REPLIES_EXCEEDED');
  });
});

test('registerAgentWait sleeps 0-token until wakeAgentWait stamps wokenAtUtc & wakeDeliveryId', async () => {
  await withTempChannelStore(async (store) => {
    const reg = await store.registerAgentWait({
      fromAgentId: 'atlas',
      toAgentId: 'scout',
      reason: 'Need competitor scan',
    });
    assert.equal(reg.ok, true);
    assert.ok(reg.wait);
    assert.equal(reg.wait.wokenAtUtc, null);
    assert.equal(reg.wait.wakeDeliveryId, null);

    const woke = await store.wakeAgentWait(reg.wait.waitId, 'dlv-custom-99');
    assert.equal(woke.ok, true);
    assert.ok(woke.wait?.wokenAtUtc);
    assert.equal(woke.wait?.wakeDeliveryId, 'dlv-custom-99');
  });
});

test('commitMessageTransfer writes atomically to Shared/Transfers with 0 .tmp residue & blocks traversal', async () => {
  await withTempChannelStore(async (store) => {
    const bad = await store.commitMessageTransfer({
      fromAgentId: 'atlas',
      toAgentId: 'forge',
      fileName: '../escape.txt',
      content: 'nope',
    });
    assert.equal(bad.ok, false);

    const ok = await store.commitMessageTransfer({
      fromAgentId: 'atlas',
      toAgentId: 'forge',
      fileName: 'handoff-brief.md',
      content: '# Handoff Brief',
    });
    assert.equal(ok.ok, true);
    assert.ok(ok.transferPath);
    assert.equal(fs.existsSync(ok.transferPath), true);
    const leftTmp = fs.readdirSync(store.transfersDir).filter((d) => d.startsWith('.tmp-'));
    assert.equal(leftTmp.length, 0);
  });
});

test('saveSidebarLayout persists openbot-sidebar-layout-v1.json and enforces NAME_LIMIT = 40', async () => {
  await withTempChannelStore(async (store) => {
    const invalid = await store.saveSidebarLayout({
      version: 1,
      sections: [{ id: 'sec-1', name: 'N'.repeat(41), chatIds: ['atlas'] }],
    });
    assert.equal(invalid.ok, false);

    const saved = await store.saveSidebarLayout({
      version: 1,
      sections: [{ id: 'sec-1', name: 'Core Team', chatIds: ['atlas', 'forge'] }],
    });
    assert.equal(saved.ok, true);
    assert.equal(fs.existsSync(store.sidebarLayoutFile), true);
    assert.equal(store.getSidebarLayout().sections[0].name, 'Core Team');
  });
});
