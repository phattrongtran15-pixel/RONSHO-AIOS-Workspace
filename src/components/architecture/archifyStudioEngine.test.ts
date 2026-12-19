import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildLivingArchRepoModel, type LivingArchCatalogInput } from './livingArchRepoModel';
import {
  runLiveArchifyAudit,
  type AutomationControlSnapshot,
  type ProactiveAuditSnapshot,
} from './archifyLiveEngine';
import {
  buildArchifyDiagnosisStarMap,
  buildArchifyStudioSpec,
  compileArchifyStandaloneHtml,
  computeUpstreamDownstream,
  probeShortestRoute,
  type ArchifyDiagramType,
  type ArchifyScenarioState,
} from './archifyStudioEngine';

const root = process.cwd();
const catalog = JSON.parse(
  fs.readFileSync(path.join(root, 'public/unified_asset_catalog.json'), 'utf8')
) as LivingArchCatalogInput;
const automation = JSON.parse(
  fs.readFileSync(path.join(root, 'public/automation_control_latest.json'), 'utf8')
) as AutomationControlSnapshot;
const proactive = JSON.parse(
  fs.readFileSync(path.join(root, 'public/proactive_audit_latest.json'), 'utf8')
) as ProactiveAuditSnapshot;

const repoModel = buildLivingArchRepoModel(catalog);
const audit = runLiveArchifyAudit({ catalog, repoModel, automation, proactiveAudit: proactive });

test('buildArchifyStudioSpec compiles zero-overlap valid IR, zones, explainer & 4 gates across all 5 diagram types and 4 state scenarios', () => {
  const types: ArchifyDiagramType[] = [
    'ARCHITECTURE',
    'WORKFLOW',
    'SEQUENCE',
    'DATAFLOW',
    'LIFECYCLE',
  ];
  const scenarios: ArchifyScenarioState[] = [
    'LIVE_TRUTH',
    'HAPPY_PATH',
    'FAULT_GATE_BLOCK',
    'DRIFT_AUDIT',
  ];

  for (const diagramType of types) {
    for (const scenario of scenarios) {
      const spec = buildArchifyStudioSpec({
        diagramType,
        scenario,
        catalog,
        repoModel,
        audit,
        automation,
      });
      assert.equal(spec.layoutReport.overlapCount, 0, `${diagramType}/${scenario} must have 0 overlaps`);
      assert.equal(spec.layoutReport.invalidEdgeRefs, 0);
      assert.equal(spec.layoutReport.orphanNodeIds.length, 0);
      assert.equal(spec.gates.length, 4);
      assert.equal(spec.gates[0].status, 'PASS');
      assert.ok(spec.stories.length >= 2);
      assert.ok(spec.zones.length >= 2, `${diagramType} must produce dashed zone boundaries`);
      assert.ok(spec.explainer.conclusionVi.length > 20);
      assert.equal(spec.explainer.reasons.length, 4);
    }
  }
});

test('probeShortestRoute, computeUpstreamDownstream, Star Map Diagnosis, and Standalone HTML work on real repo data', () => {
  const spec = buildArchifyStudioSpec({
    diagramType: 'ARCHITECTURE',
    scenario: 'LIVE_TRUTH',
    catalog,
    repoModel,
    audit,
    automation,
  });

  const route = probeShortestRoute(spec.edges, 'ui-studio', 'aios-vault');
  assert.equal(route.found, true);
  assert.ok(route.hops >= 2 && route.hops <= 4);
  assert.equal(route.nodeIds[0], 'ui-studio');
  assert.equal(route.nodeIds[route.nodeIds.length - 1], 'aios-vault');

  const reach = computeUpstreamDownstream(spec.edges, 'core-blocks');
  assert.ok(reach.upstreamNodeIds.includes('ui-studio'));
  assert.ok(reach.downstreamNodeIds.includes('aios-vault'));

  const starMap = buildArchifyDiagnosisStarMap(repoModel, audit);
  assert.equal(starMap.modules.length, 14);
  assert.ok(starMap.chords.length >= 10);
  assert.ok(starMap.findings.length >= 3);
  assert.equal(starMap.totals.files, repoModel.stats.pathedAssets);

  const html = compileArchifyStandaloneHtml(spec);
  assert.ok(html.includes('<!doctype html>'));
  assert.ok(html.includes(`IR-${spec.layoutReport.irFingerprint}`));
  assert.ok(html.includes('validate'));
});
