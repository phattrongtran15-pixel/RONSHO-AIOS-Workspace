import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIGNAL_SPECS,
  evaluateSystemSignal,
  enrichSnapshotModels43,
  filterModels43,
  buildProviderPoolStats,
  buildRoutingChain,
  WAVE_4_5_MILESTONES,
  buildUnifiedPaletteItems,
  filterUnifiedPaletteItems,
} from './unifiedShellLogic';
import { DEMO_SNAPSHOT } from '../data/demoSnapshot';

test('evaluateSystemSignal distinguishes nominal, warning, and critical accurately', () => {
  const nominal = evaluateSystemSignal({
    degradedServices: 0,
    sickDiagnostics: 0,
    a2aDlqCount: 0,
    blockedWorks: 0,
    openP0Decisions: 0,
    misplacedAssets: 0,
  });
  assert.equal(nominal.severity, 'nominal');
  assert.equal(nominal.score, 100);
  assert.equal(SIGNAL_SPECS[nominal.severity].hex, '#10B981');

  const warning = evaluateSystemSignal({
    degradedServices: 0,
    sickDiagnostics: 0,
    a2aDlqCount: 0,
    blockedWorks: 2,
    openP0Decisions: 1,
    misplacedAssets: 0,
  });
  assert.equal(warning.severity, 'warning');
  assert.equal(warning.bottleneckCount, 3);
  assert.equal(SIGNAL_SPECS[warning.severity].hex, '#F59E0B');

  const critical = evaluateSystemSignal({
    degradedServices: 1,
    sickDiagnostics: 1,
    a2aDlqCount: 0,
    blockedWorks: 0,
    openP0Decisions: 0,
    misplacedAssets: 0,
  });
  assert.equal(critical.severity, 'critical');
  assert.equal(SIGNAL_SPECS[critical.severity].hex, '#EF4444');
});

test('43-model enrichment, filtering, pool stats, and cross-provider routing chain work deterministically', () => {
  const models = enrichSnapshotModels43();
  assert.equal(models.length, 43);

  const tierS = filterModels43(models, {
    provider: 'ALL',
    tier: 'S',
    capability: 'ALL',
    status: 'ALL',
    search: '',
  });
  assert.equal(tierS.length, 8);

  const geminiOnly = filterModels43(models, {
    provider: 'Gemini Free Pool',
    tier: 'ALL',
    capability: 'ALL',
    status: 'ALL',
    search: '',
  });
  assert.ok(geminiOnly.length >= 10);
  assert.ok(geminiOnly.every((m) => m.provider === 'Gemini Free Pool'));

  const pools = buildProviderPoolStats(models);
  assert.equal(pools.length, 4);
  assert.equal(
    pools.reduce((acc, p) => acc + p.total, 0),
    43
  );

  const chain = buildRoutingChain(models, 'Reasoning');
  assert.ok(chain.primary !== null);
  assert.equal(chain.backups.length, 3);
  const providersInChain = new Set([
    chain.primary!.provider,
    ...chain.backups.map((b) => b.provider),
  ]);
  assert.ok(providersInChain.size >= 3, 'Should prefer cross-provider failover chain');
});

test('Unified Command Palette indexes modules, Wave 4/5 milestones, 43 models, and docs', () => {
  const items = buildUnifiedPaletteItems(DEMO_SNAPSHOT);
  assert.ok(items.some((i) => i.category === 'waves' && i.title.includes('Wave 5')));
  assert.ok(items.some((i) => i.category === 'models' && i.modelId === 'ronsho-model-01'));
  assert.equal(WAVE_4_5_MILESTONES.length, 4);

  const modelHits = filterUnifiedPaletteItems(items, 'Model #01', 'models');
  assert.equal(modelHits.length, 1);
  assert.equal(modelHits[0].targetModule, 'WS_ROUTING_43');

  const waveHits = filterUnifiedPaletteItems(items, 'Wave 5', 'waves');
  assert.equal(waveHits.length, 2);
});
