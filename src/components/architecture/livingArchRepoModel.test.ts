import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAiRepoContextMarkdown,
  buildLivingArchRepoModel,
  normalizeRepoRelPath,
  type LivingArchCatalogInput,
} from './livingArchRepoModel';

test('normalizeRepoRelPath strips workspace root token and normalizes slashes', () => {
  assert.equal(
    normalizeRepoRelPath('<WORKSPACE_ROOT>\\00_control_plane\\00_bootstrap\\GLOBAL_BOOTSTRAP_ROOT.yaml'),
    '00_control_plane/00_bootstrap/GLOBAL_BOOTSTRAP_ROOT.yaml'
  );
  assert.equal(normalizeRepoRelPath(''), '');
  assert.equal(normalizeRepoRelPath('   '), '');
});

test('buildLivingArchRepoModel constructs accurate multi-level C4 tree, Archify rules, and Repo Graph hubs', () => {
  const sampleCatalog: LivingArchCatalogInput = {
    generated_at_utc: '2026-12-19T10:00:00Z',
    assets: [
      {
        asset_id: 'A1',
        name_vi: 'Bootstrap Root',
        asset_type: 'SYSTEM',
        domain: 'D00',
        placement_status: 'MISPLACED_RECOMMEND_MOVE',
        placement_guidance: 'Đề xuất dời về: 01_governance_and_security.',
        evidence_hash: 'abc123',
        location_endpoint: '<WORKSPACE_ROOT>\\00_control_plane\\00_bootstrap\\GLOBAL.yaml',
      },
      {
        asset_id: 'A2',
        name_vi: 'Core Engine Main',
        asset_type: 'CODE',
        domain: 'CORE',
        placement_status: 'CORRECTLY_PLACED',
        evidence_hash: 'def456',
        location_endpoint: '<WORKSPACE_ROOT>\\core\\b01_bootstrap\\main.py',
      },
      {
        asset_id: 'A3',
        name_vi: 'Governance Constitution',
        asset_type: 'DATA',
        domain: 'DATA',
        placement_status: 'CORRECTLY_PLACED',
        evidence_hash: 'ghi789',
        location_endpoint: '<WORKSPACE_ROOT>\\governance\\policy\\aios.yaml',
      },
      {
        asset_id: 'A4',
        name_vi: 'Runtime Gateway',
        asset_type: 'CODE',
        domain: 'RUNTIME',
        placement_status: 'CORRECTLY_PLACED',
        evidence_hash: 'jkl000',
        location_endpoint: '<WORKSPACE_ROOT>\\runtime\\gateway\\server.py',
      },
      {
        asset_id: 'A5',
        name_vi: 'Governance Policy',
        asset_type: 'DOC',
        domain: 'GOV',
        placement_status: 'CORRECTLY_PLACED',
        evidence_hash: 'mno111',
        location_endpoint: '<WORKSPACE_ROOT>\\01_governance_and_security\\policy.md',
      },
      {
        asset_id: 'A6',
        name_vi: 'Unpathed Record',
        asset_type: 'METADATA',
        domain: 'UNKNOWN',
        placement_status: 'UNKNOWN',
        evidence_hash: '',
        location_endpoint: '',
      },
    ],
    core_blocks: [
      { block_id: 'B01', slug: 'b01', path: 'core/b01', py_files: 8, has_asset_card: true, has_box_contract: true },
      { block_id: 'B02', slug: 'b02', path: 'core/b02', py_files: 6, has_asset_card: true, has_box_contract: true },
    ],
    products: [{ product_id: 'P1', name: 'Studio' }],
    summary: { skills_ssot_disk: 80, skills_ssot_check: { ok: true, alias_is_root_junction: true } },
  };

  const model = buildLivingArchRepoModel(sampleCatalog);

  assert.equal(model.stats.totalAssets, 6);
  assert.equal(model.stats.pathedAssets, 5);
  assert.equal(model.stats.unpathedAssets, 1);
  assert.equal(model.stats.topLevelFolderCount, 5);
  assert.equal(model.stats.totalSubfolderCount, 4); // 00_bootstrap, b01_bootstrap, policy, gateway
  assert.equal(model.stats.misplacedCount, 1);

  // Migration debt link should be inferred from placement_guidance
  const debtLink = model.containerLinks.find(
    (l) => l.kind === 'MIGRATION_DEBT' && l.source === '00_control_plane' && l.target === '01_governance_and_security'
  );
  assert.ok(debtLink);
  assert.equal(debtLink.weight, 1);

  // Archify rules should report exact status
  const coreRule = model.archifyRules.find((r) => r.id === 'ARCH-01');
  assert.equal(coreRule?.status, 'PASS');
  const misplacedRule = model.archifyRules.find((r) => r.id === 'ARCH-02');
  assert.equal(misplacedRule?.status, 'WARN');
  assert.equal(misplacedRule?.affectedCount, 1);

  // Convergence hubs include core / 05_data_and_state with inbound connections
  const coreHub = model.convergenceHubs.find((h) => h.folderName === 'core');
  assert.ok(coreHub);
  assert.ok(coreHub.fanIn >= 2);

  // AI context pack contains key sections & folder summary
  const md = buildAiRepoContextMarkdown(model);
  assert.ok(md.includes('LIVE REPO GRAPH & C4 ARCHITECTURE CONTEXT'));
  assert.ok(md.includes('00_control_plane/'));
  assert.ok(md.includes('ARCH-01'));
});
