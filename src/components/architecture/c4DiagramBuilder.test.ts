import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLivingArchRepoModel, type LivingArchCatalogInput } from './livingArchRepoModel';
import { buildC4DiagramSpec, exportLikeC4Dsl } from './c4DiagramBuilder';

const SAMPLE_CATALOG: LivingArchCatalogInput = {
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
      name_vi: 'Control Plane Script',
      asset_type: 'CODE',
      domain: 'D00',
      placement_status: 'CORRECTLY_PLACED',
      evidence_hash: 'abc124',
      location_endpoint: '<WORKSPACE_ROOT>\\00_control_plane\\00_bootstrap\\nested\\init.py',
    },
    {
      asset_id: 'A3',
      name_vi: 'Core Engine Main',
      asset_type: 'CODE',
      domain: 'CORE',
      placement_status: 'CORRECTLY_PLACED',
      evidence_hash: 'def456',
      location_endpoint: '<WORKSPACE_ROOT>\\core\\b01_bootstrap\\main.py',
    },
    {
      asset_id: 'A4',
      name_vi: 'Core DB Hub',
      asset_type: 'DATA',
      domain: 'DATA',
      placement_status: 'CORRECTLY_PLACED',
      evidence_hash: 'ghi789',
      location_endpoint: '<WORKSPACE_ROOT>\\05_data_and_state\\db\\aios.db',
    },
    {
      asset_id: 'A5',
      name_vi: 'Runtime Gateway',
      asset_type: 'CODE',
      domain: 'RUNTIME',
      placement_status: 'CORRECTLY_PLACED',
      evidence_hash: 'jkl000',
      location_endpoint: '<WORKSPACE_ROOT>\\runtime\\gateway\\server.py',
    },
    {
      asset_id: 'A6',
      name_vi: 'Governance Policy',
      asset_type: 'DOC',
      domain: 'GOV',
      placement_status: 'CORRECTLY_PLACED',
      evidence_hash: 'mno111',
      location_endpoint: '<WORKSPACE_ROOT>\\01_governance_and_security\\policy.md',
    },
  ],
  core_blocks: [
    { block_id: 'B01', slug: 'b01', path: 'core/b01', py_files: 8, has_asset_card: true, has_box_contract: true },
  ],
  products: [{ product_id: 'P1', name: 'Studio' }],
};

test('buildC4DiagramSpec produces valid node-edge diagrams across all 5 C4 levels', () => {
  const model = buildLivingArchRepoModel(SAMPLE_CATALOG);

  // L1 Context
  const l1 = buildC4DiagramSpec(model, { level: 'L1_CONTEXT' });
  assert.equal(l1.level, 'L1_CONTEXT');
  assert.ok(l1.nodes.some((n) => n.id === 'sys-ronsho' && n.type === 'c4Compound'));
  assert.ok(l1.edges.length >= 6);

  // L2 Compound Containers
  const l2 = buildC4DiagramSpec(model, { level: 'L2_CONTAINERS', showAllRootFolders: true });
  assert.equal(l2.level, 'L2_CONTAINERS');
  const zoneNodes = l2.nodes.filter((n) => n.type === 'c4Compound');
  const containerNodes = l2.nodes.filter((n) => n.data.kind === 'container');
  assert.ok(zoneNodes.length >= 3);
  assert.equal(containerNodes.length, 5);
  assert.ok(l2.edges.some((e) => e.data.kind === 'MIGRATION_DEBT'));

  // L3 Scoped Components (depth 1 and recursive depth 2!)
  const l3Root = buildC4DiagramSpec(model, { level: 'L3_COMPONENTS', focusPath: '00_control_plane' });
  assert.equal(l3Root.focusPath, '00_control_plane');
  assert.ok(l3Root.nodes.some((n) => n.data.folderPath === '00_control_plane/00_bootstrap'));
  assert.ok(l3Root.edges.some((e) => e.data.kind === 'MIGRATION_DEBT'));

  const l3Nested = buildC4DiagramSpec(model, {
    level: 'L3_COMPONENTS',
    focusPath: '00_control_plane/00_bootstrap',
  });
  assert.equal(l3Nested.focusPath, '00_control_plane/00_bootstrap');
  assert.ok(l3Nested.nodes.some((n) => n.data.folderPath === '00_control_plane/00_bootstrap/nested'));
  assert.ok(l3Nested.breadcrumbs.length >= 4);

  // L4 Code & File Graph
  const l4 = buildC4DiagramSpec(model, { level: 'L4_CODE', focusPath: '00_control_plane' });
  assert.equal(l4.level, 'L4_CODE');
  assert.ok(l4.nodes.some((n) => n.data.fileCategoryKey === 'SYSTEM'));
  assert.ok(l4.nodes.some((n) => n.data.fileCategoryKey === 'CODE'));
  assert.ok(l4.edges.some((e) => e.data.kind === 'MIGRATION_DEBT'));

  // L5 Dynamic Flow View
  const l5 = buildC4DiagramSpec(model, { level: 'L5_DYNAMIC', flowId: 'FLOW-LOG-04', activeStep: 2 });
  assert.equal(l5.level, 'L5_DYNAMIC');
  assert.equal(l5.activeFlowId, 'FLOW-LOG-04');
  assert.ok(l5.edges.some((e) => e.data.spanStatus === 'FAIL'));
});

test('exportLikeC4Dsl produces syntactically structured LikeC4 DSL with specification, model, and views', () => {
  const model = buildLivingArchRepoModel(SAMPLE_CATALOG);
  const dsl = exportLikeC4Dsl(model);
  assert.ok(dsl.includes('specification {'));
  assert.ok(dsl.includes('model {'));
  assert.ok(dsl.includes('views {'));
  assert.ok(dsl.includes('f_00_control_plane'));
  assert.ok(dsl.includes('migration_debt'));
});
