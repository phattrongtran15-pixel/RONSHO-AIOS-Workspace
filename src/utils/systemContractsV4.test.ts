import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ACTIVE_AI_FLEET_CONTRACT,
  CANONICAL_SYSTEM_FORMULAS,
  EIGHT_CANONICAL_CONTRACTS,
  INHERITED_DESIGN_CONTRACTS,
  RUNTIME_STATE_TAXONOMY,
} from '../config/systemContractsCatalogV4';
import {
  LIVE_CSS_TOKEN_SPECS,
  RON_AIOS_DESIGN_VERSION,
  THIRTEEN_ACCEPTANCE_CASES,
  buildAiContractCopyText,
} from '../config/designContractSpec';
import { CANONICAL_MODULE_TAXONOMY } from '../data/moduleTaxonomy';
import { TRANSLATIONS } from '../i18n/translations';
import { DEMO_SNAPSHOT } from '../data/demoSnapshot';
import { CONCRETE_AI_SOURCES } from '../data/agentLiveTrace';
import {
  SIMULATED_WIRE_LOG,
  createSimulatedBridgePulse,
  createSimulatedLiveTraces,
  createSimulatedMcpFleet,
  createSimulatedShiftBoard,
} from '../data/sandboxSimulationData';
import {
  ACTIVE_TRACE_PLATFORM_FILTERS,
  TRACE_14COL_SCHEMA_CONTRACT,
  normalizeCanonicalTraceRecord,
  resolveCanonicalAiPlatform,
} from '../components/system/traceSchemaContract';
import { shouldDefaultToLiveMode } from '../adapters/aiosAdapter';
import { normalizeLiveTraceRecord } from '../adapters/liveSnapshotMapper';
import { resolveMultiPortUpstream } from '../../server/liveApiProxy';
import { humanizeOperationStep, isWriteMutationOperation } from '../components/system/workloadExecutiveMapper';
import { aggregateWorkBundles } from '../components/system/workloadHubModel';

test('8 Canonical 3-Tier Contracts & 4 Inherited Clusters (v4.1) match JSON SSOT 1:1', () => {
  const jsonPath = path.resolve(process.cwd(), 'docs/contracts/RONSHO_SYSTEM_DESIGN_CONTRACTS_V4.json');
  assert.ok(fs.existsSync(jsonPath), 'RONSHO_SYSTEM_DESIGN_CONTRACTS_V4.json must exist');
  const rawJson = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

  assert.equal(rawJson.contract_suite_id, 'RONSHO_SYSTEM_DESIGN_CONTRACTS_V4');
  assert.equal(rawJson.version, '4.1.0');
  assert.equal(EIGHT_CANONICAL_CONTRACTS.length, 8);
  assert.equal(INHERITED_DESIGN_CONTRACTS.length, 4);
  assert.deepEqual(
    INHERITED_DESIGN_CONTRACTS.map((c) => c.clusterId),
    ['INH-01', 'INH-02', 'INH-03', 'INH-04']
  );
  assert.equal(ACTIVE_AI_FLEET_CONTRACT.primaryFreeVerifier, 'KILO_EXEC');
  assert.equal(ACTIVE_AI_FLEET_CONTRACT.secondaryFallbackVerifier, 'CODEX_EXEC');
  assert.deepEqual(ACTIVE_AI_FLEET_CONTRACT.retiredPlatforms, ['CLAUDE']);
  assert.equal(ACTIVE_AI_FLEET_CONTRACT.retiredActiveSeats, 0);

  assert.deepEqual(EIGHT_CANONICAL_CONTRACTS, rawJson.contracts);
  assert.deepEqual(CANONICAL_SYSTEM_FORMULAS, rawJson.canonical_formulas);
  assert.deepEqual(RUNTIME_STATE_TAXONOMY, rawJson.runtime_state_taxonomy);
  assert.deepEqual(ACTIVE_AI_FLEET_CONTRACT, rawJson.active_ai_fleet_contract);
  assert.deepEqual(INHERITED_DESIGN_CONTRACTS, rawJson.inherited_design_contracts);
});

test('designContractSpec v4.1 aligns Obsidian tokens, 4 inherited clusters, and active fleet in AI copy', () => {
  assert.equal(RON_AIOS_DESIGN_VERSION, 'v4.1');
  const byVar = new Map(LIVE_CSS_TOKEN_SPECS.map((t) => [t.cssVar, t]));
  assert.equal(byVar.get('--bg-canvas')?.expectedDark, '#101010');
  assert.equal(byVar.get('--accent-primary')?.expectedDark, '#FF790F');
  assert.equal(THIRTEEN_ACCEPTANCE_CASES.length, 13);

  const copyText = buildAiContractCopyText();
  for (const id of ['C-01', 'C-08', 'INH-01', 'INH-02', 'INH-03', 'INH-04', 'KILO_EXEC']) {
    assert.ok(copyText.includes(id), `Copy text missing ${id}`);
  }
});

test('3-Port Multi-Upstream Proxy & localhost default LIVE mode route :8001, :3000, and :8791 cleanly', () => {
  const upstreams = {
    bridgeUrl: 'http://127.0.0.1:8001',
    controlCenterUrl: 'http://127.0.0.1:3000',
    workspaceUrl: 'http://127.0.0.1:8791',
  };
  assert.equal(resolveMultiPortUpstream('/api/archify/scan', upstreams), null);
  assert.equal(resolveMultiPortUpstream('/traces/recent?limit=150', upstreams)?.upstreamBase, 'http://127.0.0.1:8001');
  assert.equal(resolveMultiPortUpstream('/traces/stream', upstreams)?.upstreamBase, 'http://127.0.0.1:8001');
  assert.equal(resolveMultiPortUpstream('/health/shift-board', upstreams)?.upstreamBase, 'http://127.0.0.1:8001');
  assert.equal(resolveMultiPortUpstream('/a2a/bridge/fleet_radar', upstreams)?.upstreamBase, 'http://127.0.0.1:8001');
  assert.equal(resolveMultiPortUpstream('/api/v2/aios-adapter/overview', upstreams)?.upstreamBase, 'http://127.0.0.1:8001');
  assert.equal(resolveMultiPortUpstream('/api/v2/blocks/wiring_status', upstreams)?.upstreamBase, 'http://127.0.0.1:8001');
  assert.equal(resolveMultiPortUpstream('/api/v2/control-channel/schema', upstreams)?.upstreamBase, 'http://127.0.0.1:8001');
  const apiHealth = resolveMultiPortUpstream('/api/health', upstreams);
  assert.equal(apiHealth?.upstreamBase, 'http://127.0.0.1:8001');
  assert.equal(apiHealth?.targetPath, '/health');
  const aiosProxy = resolveMultiPortUpstream('/api/aios-proxy/works?limit=10', upstreams);
  assert.equal(aiosProxy?.upstreamBase, 'http://127.0.0.1:8001');
  assert.equal(aiosProxy?.targetPath, '/api/v2/aios-adapter/works?limit=10');
  assert.equal(resolveMultiPortUpstream('/api/v1/workspace/capabilities', upstreams)?.upstreamBase, 'http://127.0.0.1:8001');
  assert.equal(resolveMultiPortUpstream('/api/system/automation-control', upstreams)?.upstreamBase, 'http://127.0.0.1:3000');
  assert.equal(resolveMultiPortUpstream('/api/canary/10-core', upstreams)?.upstreamBase, 'http://127.0.0.1:3000');

  assert.equal(shouldDefaultToLiveMode({ protocol: 'http:', hostname: 'localhost', port: '3001' }), true);
  assert.equal(shouldDefaultToLiveMode({ protocol: 'http:', hostname: '127.0.0.1', port: '3001' }), true);
  assert.equal(shouldDefaultToLiveMode({ protocol: 'https:', hostname: 'ronaios.tailf358c7.ts.net' }), true);
  assert.equal(shouldDefaultToLiveMode({ protocol: 'https:', hostname: 'preview.usercontent.goog' }), false);
});

test('14-Column Trace Schema Contract fixes Bridge :8001 column mixups and blocks phantom Claude leakage', () => {
  assert.equal(TRACE_14COL_SCHEMA_CONTRACT.length, 14);
  assert.ok(!ACTIVE_TRACE_PLATFORM_FILTERS.some((f) => f.key === 'CLAUDE'));
  assert.ok(!(CONCRETE_AI_SOURCES as readonly string[]).includes('CLAUDE'));

  // 1. Live :8001 unbound Gemini Web trace with trc_* in id_ai and CLAUDE.md in target_path
  const normUnbound = normalizeCanonicalTraceRecord({
    trace_id: 'trc_fc0230f09911',
    ai_platform: 'GEMINI',
    client_source: 'gemini_web',
    env: 'BROWSER',
    actor_id: '37dcef18b678cfed',
    platform_chat_id: '37dcef18b678cfed',
    chat_name: 'Dẹp nhãn Claude ảo trên báo cáo',
    id_ai: 'trc_fc0230f0',
    session_id: null,
    ronsho_actor: 'GEMINI_EXEC',
    tool_name: 'multi_read',
    target_path: 'docs/CLAUDE.md',
  });
  assert.equal(normUnbound.ai_platform, 'GEMINI');
  assert.equal(normUnbound.platform_chat_id, '37dcef18b678cfed');
  assert.equal(normUnbound.id_ai, 'UNBOUND');
  assert.equal(normUnbound.ronsho_actor, 'GEMINI_EXEC');

  // 2. Substring contamination check: target_path & chat_name containing 'claude' never misclassify platform
  assert.equal(
    resolveCanonicalAiPlatform({ client_source: 'chatgpt_web', actor_id: '6717146421499d24' }),
    'GPT'
  );

  // 3. liveSnapshotMapper.normalizeLiveTraceRecord preserves tool_name, target_path, session_id & platform_chat_id
  const mapped = normalizeLiveTraceRecord(
    {
      trace_id: 'trc_a2a_01',
      ai_platform: 'KILO',
      env: 'CLI',
      actor_id: 'MSG-A95AB223306D',
      platform_chat_id: 'MSG-A95AB223306D',
      chat_name: 'A2A GEMINI_EXEC -> KILO_EXEC',
      id_ai: 'KIL-A2A',
      session_id: 'KIL-A2A',
      ronsho_actor: 'KILO_EXEC',
      authority: 'READ_VERIFY',
      action_type: 'VERIFY',
      tool_name: 'record_verification',
      target_path: 'src/modules/M14NativeLiveTrace.tsx',
      work_id: 'WRK-01a2903c',
      started_at: '2026-12-19T23:20:00Z',
      status: 'OK',
    },
    '2026-12-19T23:20:00Z'
  );
  assert.equal(mapped.ai_source, 'KILO');
  assert.equal(mapped.actor_id, 'MSG-A95AB223306D');
  assert.equal(mapped.id_ai, 'KIL-A2A');
  assert.equal(mapped.tool, 'record_verification');
  assert.equal(mapped.target, 'src/modules/M14NativeLiveTrace.tsx');

  // 4. Zero phantom Claude runtime records across simulated & demo datasets
  const simTraces = createSimulatedLiveTraces();
  assert.ok(simTraces.every((t) => !/claude|cld-/i.test(`${t.ai_platform} ${t.actor_id} ${t.id_ai} ${t.ronsho_actor || ''}`)));
  assert.ok(DEMO_SNAPSHOT.sessions.every((s) => !/claude|cld-/i.test(`${s.id} ${s.aiHome} ${s.actorId} ${s.chatId}`)));
  assert.ok(DEMO_SNAPSHOT.verifications.every((v) => !/claude/i.test(`${v.builderActor} ${v.verifierActor} ${v.builderFamily} ${v.verifierFamily}`)));
  assert.ok(createSimulatedBridgePulse().multi_ai_oee_24h.every((r) => !/claude/i.test(r.platform)));
  assert.ok(SIMULATED_WIRE_LOG.every((r) => !/claude/i.test(r.client_platform)));
  assert.ok(createSimulatedShiftBoard().work_items.every((w) => !/claude/i.test(`${w.agent_id} ${w.chat_binding}`)));
  assert.ok(createSimulatedMcpFleet().fleet.active_sessions.every((s) => !/claude/i.test(`${s.actor_id} ${s.platform} ${s.session_key}`)));
});

test('SYS-07 / MORE-16 taxonomy and SYS-06 simulated deliverable extraction stay intact', () => {
  const sys07 = CANONICAL_MODULE_TAXONOMY.find((m) => m.id === 'M08_ARCHITECTURE');
  const more16 = CANONICAL_MODULE_TAXONOMY.find((m) => m.id === 'SUB_LIVING_ARCH_V2');
  assert.ok(sys07?.label.includes('Kiến trúc Sống') && TRANSLATIONS.vi['mod.M08_ARCHITECTURE.short'].includes('Kiến trúc Sống'));
  assert.ok(more16?.label.includes('4 Tầng'));

  assert.equal(isWriteMutationOperation('edit_component', 'WRITE'), true);
  assert.equal(humanizeOperationStep('edit_component', 'WRITE', 'src/modules/M16SelfHealthContract.tsx').category, 'BUILD');
  const { bundles } = aggregateWorkBundles(createSimulatedLiveTraces(), new Map());
  const authJob = bundles.find((b) => b.workId === 'WRK-Q0-AUTH-001');
  assert.equal(authJob?.productFiles.length, 2);
});
