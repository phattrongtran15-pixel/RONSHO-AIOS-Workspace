import test from 'node:test';
import assert from 'node:assert/strict';
import type {
  UnifiedAssetCatalogPayload,
  UnifiedDbAsset,
  UnifiedProductItem,
} from './unifiedAssetTypes';
import {
  ALL_HEALTH_BUCKETS,
  EMPTY_EXCLUSION_FILTER,
  buildAssetsCsv,
  buildB09ChecklistMarkdown,
  buildGovernanceIssues,
  classifyAssetHealth,
  classifyCanonicalPlacement,
  classifyFileFormat,
  classifyFunctionalRole,
  countActiveExclusionGroups,
  countAssetHealth,
  detectDomainNamingDrift,
  evaluateProductIntegrity,
  extractB09Target,
  filterDbAssets,
  formatSnapshotAgeVi,
  isolateOrRestore,
  toggleExclusion,
} from './assetGovernanceUtils';

function makeAsset(overrides: Partial<UnifiedDbAsset> = {}): UnifiedDbAsset {
  return {
    asset_id: 'AST-TEST-001',
    name_vi: 'Tài sản mẫu',
    name_en: 'Sample Asset',
    domain: 'D00_CONTROL_PLANE',
    category_l1: 'SOURCE_CODE',
    asset_type: 'SYSTEM',
    state: 'ACTIVE',
    criticality: 'P1_OPERATIONAL',
    storage_zone: '00_control_plane',
    placement_status: 'CORRECTLY_PLACED',
    placement_guidance: 'Đúng vị trí chuẩn.',
    evidence_hash: 'abcdef1234567890abcdef1234567890',
    location_endpoint: '<WORKSPACE_ROOT>\\00_control_plane\\sample.py',
    owner_raci: 'RON',
    updated_at: '2026-12-16T07:03:34Z',
    ...overrides,
  };
}

test('MECE classifiers merge canonical placement and accurately extract file formats & functional roles', () => {
  // Placement merges CORRECTLY_PLACED + CANONICAL_PLACED -> PLACED_VALID
  assert.equal(classifyCanonicalPlacement('CORRECTLY_PLACED'), 'PLACED_VALID');
  assert.equal(classifyCanonicalPlacement('CANONICAL_PLACED'), 'PLACED_VALID');
  assert.equal(classifyCanonicalPlacement('SANDBOX_ISOLATED'), 'SANDBOX_ISOLATED');
  assert.equal(classifyCanonicalPlacement('UNKNOWN'), 'UNKNOWN');
  assert.equal(classifyCanonicalPlacement('MISPLACED_RECOMMEND_MOVE'), 'MISPLACED');

  // File format classifier handles real extensions and treats dot-folders as FOLDER_BUNDLE
  assert.equal(classifyFileFormat(makeAsset({ location_endpoint: 'a/b/app.py' })), 'PYTHON');
  assert.equal(classifyFileFormat(makeAsset({ location_endpoint: 'docs/README.md' })), 'MARKDOWN');
  assert.equal(classifyFileFormat(makeAsset({ location_endpoint: 'cfg/root.yaml' })), 'YAML');
  assert.equal(classifyFileFormat(makeAsset({ location_endpoint: 'cfg/root.yml' })), 'YAML');
  assert.equal(classifyFileFormat(makeAsset({ location_endpoint: 'a/state.json' })), 'JSON');
  assert.equal(classifyFileFormat(makeAsset({ location_endpoint: 'ui/App.tsx' })), 'TS_JS');
  assert.equal(classifyFileFormat(makeAsset({ location_endpoint: 'db/aios.db' })), 'DATABASE');
  assert.equal(classifyFileFormat(makeAsset({ location_endpoint: 'repo/.git' })), 'FOLDER_BUNDLE');
  assert.equal(classifyFileFormat(makeAsset({ location_endpoint: 'repo/.github' })), 'FOLDER_BUNDLE');
  assert.equal(classifyFileFormat(makeAsset({ location_endpoint: 'repo/v2.6' })), 'FOLDER_BUNDLE');

  // Functional role normalizes overlapping raw asset_type + category_l1 cleanly
  assert.equal(
    classifyFunctionalRole(makeAsset({ asset_type: 'SYSTEM', category_l1: 'SOURCE_CODE' })),
    'SOURCE_CODE'
  );
  assert.equal(
    classifyFunctionalRole(makeAsset({ asset_type: 'CODE', category_l1: 'CODE_MODULE' })),
    'SOURCE_CODE'
  );
  assert.equal(
    classifyFunctionalRole(makeAsset({ asset_type: 'METADATA', category_l1: 'CONFIGURATION' })),
    'CONFIGURATION'
  );
  assert.equal(
    classifyFunctionalRole(makeAsset({ asset_type: 'METADATA', category_l1: 'BUNDLE_PROJECT' })),
    'BUNDLE_REPO'
  );
  assert.equal(
    classifyFunctionalRole(makeAsset({ asset_type: 'SYSTEM', category_l1: 'DOSSIER_README' })),
    'DOCUMENTATION'
  );
});

test('Excel-style default-all-checked exclusion filter excludes unchecked items cleanly', () => {
  const list = [
    makeAsset({
      asset_id: 'AST-1',
      location_endpoint: 'a/root.yaml',
      criticality: 'P0_CRITICAL',
      placement_status: 'MISPLACED_RECOMMEND_MOVE',
    }),
    makeAsset({
      asset_id: 'AST-2',
      location_endpoint: 'a/state.db',
      placement_status: 'UNKNOWN',
      evidence_hash: '',
    }),
    makeAsset({
      asset_id: 'AST-3',
      location_endpoint: 'a/core.py',
      placement_status: 'CORRECTLY_PLACED',
    }),
  ];

  // Default (all checked -> empty exclusions) returns all 3
  assert.equal(filterDbAssets(list, EMPTY_EXCLUSION_FILTER).length, 3);
  assert.equal(countActiveExclusionGroups(EMPTY_EXCLUSION_FILTER), 0);

  // Uncheck OPERATIONAL -> leaves ERROR + REVIEW (2 items)
  const excludeHealthy = {
    ...EMPTY_EXCLUSION_FILTER,
    excludedHealth: toggleExclusion([], 'OPERATIONAL' as const),
  };
  assert.equal(filterDbAssets(list, excludeHealthy).length, 2);
  assert.equal(countActiveExclusionGroups(excludeHealthy), 1);

  // Isolate ONLY ERROR -> leaves 1 item; isolating again restores all
  const onlyErrExcluded = isolateOrRestore(ALL_HEALTH_BUCKETS, [], 'ERROR');
  assert.deepEqual(onlyErrExcluded, ['OPERATIONAL', 'REVIEW']);
  assert.equal(
    filterDbAssets(list, { ...EMPTY_EXCLUSION_FILTER, excludedHealth: onlyErrExcluded }).length,
    1
  );
  assert.deepEqual(isolateOrRestore(ALL_HEALTH_BUCKETS, onlyErrExcluded, 'ERROR'), []);

  // Exclude YAML file format
  const withoutYaml = filterDbAssets(list, {
    ...EMPTY_EXCLUSION_FILTER,
    excludedFileFormats: ['YAML'],
  });
  assert.equal(withoutYaml.length, 2);
});

test('governance issues, drift detection, and exports remain consistent', () => {
  const drifts = detectDomainNamingDrift({
    '00_CONTROL_PLANE': 627,
    D00_CONTROL_PLANE: 64,
  });
  assert.equal(drifts.length, 1);

  const products: UnifiedProductItem[] = [
    { slug: 'p1', path: 'products/p1', top_entries: 10, has_readme: false, has_asset_card: true, has_box_contract: true },
    { slug: 'p2', path: 'products/p2', top_entries: 0, has_readme: false, has_asset_card: false, has_box_contract: false },
  ];
  assert.equal(evaluateProductIntegrity(products).missingCardOrContract, 1);

  const health = countAssetHealth([
    makeAsset({ placement_status: 'MISPLACED_RECOMMEND_MOVE', criticality: 'P0_CRITICAL' }),
    makeAsset({ placement_status: 'UNKNOWN', evidence_hash: '' }),
  ]);
  const dummySummary = {
    registry_total: 20,
    registry_valid: 20,
    registry_invalid: 0,
  } as UnifiedAssetCatalogPayload['summary'];
  assert.equal(buildGovernanceIssues(dummySummary, health, products, drifts).length, 5);

  const sample = makeAsset({
    asset_id: 'AST-CSV-1',
    name_vi: 'File, "quoted"',
    placement_status: 'MISPLACED_RECOMMEND_MOVE',
    placement_guidance: 'Đề xuất dời về: 01_governance_and_security.',
  });
  assert.ok(buildAssetsCsv([sample]).includes('Mã nguồn'));
  assert.ok(buildB09ChecklistMarkdown([sample]).includes('AST-CSV-1'));
  assert.equal(
    extractB09Target('Đề xuất dời về: 01_governance_and_security.'),
    '01_governance_and_security'
  );
  assert.equal(
    formatSnapshotAgeVi('2026-12-16T07:03:34Z', Date.parse('2026-12-19T07:03:34Z')).relativeText,
    '3 ngày trước'
  );
});

test('buildFileOnlyFormatSlices strictly excludes folders from file extensions and sums to 100%', async () => {
  const {
    buildFileOnlyFormatSlices,
    analyzePlacementActions,
    analyzeCompositionDiagnostics,
  } = await import('./assetGovernanceUtils');

  const assets = [
    makeAsset({ location_endpoint: 'a/app.py', placement_status: 'CORRECTLY_PLACED' }),
    makeAsset({ location_endpoint: 'a/worker.py', placement_status: 'MISPLACED_RECOMMEND_MOVE', criticality: 'P0_CRITICAL' }),
    makeAsset({ location_endpoint: 'a/engine.py', placement_status: 'CORRECTLY_PLACED' }),
    makeAsset({ location_endpoint: 'a/core.py', placement_status: 'CORRECTLY_PLACED' }),
    makeAsset({ location_endpoint: 'a/README.md', placement_status: 'UNKNOWN' }),
    makeAsset({ location_endpoint: 'a/SPEC.md', placement_status: 'CORRECTLY_PLACED' }),
    makeAsset({ location_endpoint: 'a/GUIDE.md', placement_status: 'CORRECTLY_PLACED' }),
    makeAsset({ location_endpoint: 'a/cfg.json', placement_status: 'SANDBOX_ISOLATED' }),
    makeAsset({ location_endpoint: 'a/spec.yaml', placement_status: 'CORRECTLY_PLACED' }),
    makeAsset({ location_endpoint: 'a/App.tsx', placement_status: 'CORRECTLY_PLACED' }),
    makeAsset({ location_endpoint: 'a/aios.db', placement_status: 'CORRECTLY_PLACED' }),
    makeAsset({ location_endpoint: 'a/folder_bundle', placement_status: 'CORRECTLY_PLACED' }),
  ];

  const fileRes = buildFileOnlyFormatSlices(assets);
  assert.equal(fileRes.filesTotal, 11);
  assert.equal(fileRes.containersTotal, 1);
  assert.equal(fileRes.slices.some((s) => s.key === 'FOLDER_BUNDLE'), false);
  const sumPct = fileRes.slices.reduce((acc, s) => acc + s.pct, 0);
  assert.ok(Math.abs(sumPct - 100) < 0.001);

  // Placement diagnostic engine: 3 actions when misplaced + unknown + sandbox exist
  const fullActionReport = analyzePlacementActions(assets);
  assert.equal(fullActionReport.status, 'ACTION_REQUIRED');
  assert.equal(fullActionReport.actions.length, 3);
  assert.equal(fullActionReport.actions[0].key, 'RELOCATE');
  assert.equal(fullActionReport.actions[1].key, 'AUDIT_UNKNOWN');
  assert.equal(fullActionReport.actions[2].key, 'INVENTORY_SANDBOX');

  // Filtering to only green assets switches conclusion dynamically to STABLE_GREEN
  const greenOnly = assets.filter((a) => a.placement_status === 'CORRECTLY_PLACED');
  const greenReport = analyzePlacementActions(greenOnly);
  assert.equal(greenReport.status, 'STABLE_GREEN');
  assert.equal(greenReport.actions.length, 0);

  // Composition diagnostic engine recalculates dynamically when Python is excluded
  const fullComp = analyzeCompositionDiagnostics(assets);
  assert.equal(fullComp.filesTotal, 11);
  assert.equal(fullComp.containersTotal, 1);
  assert.ok(fullComp.profileTitle.includes('Python'));
  const fullDocRatio = fullComp.ratios.find((r) => r.key === 'DOC_TO_CODE');
  assert.equal(fullDocRatio?.status, 'BALANCED');

  const noPython = assets.filter((a) => !a.location_endpoint.endsWith('.py'));
  const noPyComp = analyzeCompositionDiagnostics(noPython);
  assert.equal(noPyComp.filesTotal, 7);
  assert.ok(noPyComp.profileTitle.includes('Tài liệu (.md)'));
  assert.notEqual(noPyComp.profileTitle, fullComp.profileTitle);
  const noPyDocRatio = noPyComp.ratios.find((r) => r.key === 'DOC_TO_CODE');
  assert.equal(noPyDocRatio?.status, 'HIGH');
});
