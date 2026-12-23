import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { EIGHT_KEY_POOL, dispatchLiveChatCompletion } from './s1ChatHelpers';

test('EIGHT_KEY_POOL configures 8 real slots across 4 live providers without fake vendors', () => {
  assert.equal(EIGHT_KEY_POOL.length, 8);
  const providers = new Set(EIGHT_KEY_POOL.map((s) => s.apiProvider));
  assert.deepEqual([...providers].sort(), ['cloudflare', 'gemini', 'groq', 'openrouter']);
  for (const slot of EIGHT_KEY_POOL) {
    assert.ok(!/openai|anthropic|ollama/i.test(slot.provider), `Unexpected legacy provider ${slot.provider}`);
  }
});

test('S11 and S12 Gen3 source files contain zero legacy echo/hardcoded templates', () => {
  const s1Src = fs.readFileSync(path.join(process.cwd(), 'src/components/gen3/s1ChatHelpers.ts'), 'utf8');
  const s12Src = fs.readFileSync(path.join(process.cwd(), 'src/components/gen3/S12MultiAgentRoomPanel.tsx'), 'utf8');
  assert.ok(!s1Src.includes('Đã tiếp nhận lượt trao đổi'), 's1ChatHelpers.ts must not keep echo fallback');
  assert.ok(!s12Src.includes('Hoàn tất lượt #'), 'S12MultiAgentRoomPanel.tsx must not keep hardcoded turn template');
});

test('dispatchLiveChatCompletion sends {role, text} and Stores.sessions sync payload', async () => {
  const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
  const origFetch = globalThis.fetch;
  const origWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = { setTimeout, clearTimeout };

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    calls.push({ url, body });
    if (url.includes('/api/v2/chatbot/completions')) {
      return new Response(
        JSON.stringify({
          status: 'SUCCESS',
          provider: 'gemini',
          model: 'gemini-3.5-flash-lite',
          reply: 'Phan hoi that tu Gemini',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ status: 'SUCCESS', upserted: 1, skipped: 0 }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const result = await dispatchLiveChatCompletion({
      sessionId: 'S11-UNIT-1',
      history: [],
      userText: 'Kiem tra payload',
      mode: 'AUTO',
      systemPrompt: 'System',
      slot: EIGHT_KEY_POOL[0],
      fallbackSlot: EIGHT_KEY_POOL[1],
      simulatePinFault: false,
      attachments: [],
    });

    assert.equal(result.reply, 'Phan hoi that tu Gemini');
    assert.equal(result.dbSynced, true);
    assert.equal(calls.length, 2);

    const compBody = calls[0].body as { provider: string; messages: Array<{ role: string; text?: string }> };
    assert.equal(compBody.provider, 'gemini');
    assert.equal(compBody.messages[0].text, 'Kiem tra payload');

    const syncBody = calls[1].body as {
      device_id: string;
      stores: { sessions: Array<{ id: string; messages: Array<{ role: string; text: string }> }> };
    };
    assert.equal(syncBody.device_id, 'ronsho-workspace-s11');
    assert.equal(syncBody.stores.sessions[0].id, 'S11-UNIT-1');
    assert.equal(syncBody.stores.sessions[0].messages.length, 2);
  } finally {
    globalThis.fetch = origFetch;
    if (origWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = origWindow;
    }
  }
});
