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

test('runLiveArchifyAudit evaluates real catalog, 14 SSOT automation routes, hooks, failing tasks, and GP-07 receipts', () => {
  const repoModel = buildLivingArchRepoModel(catalog);
  const report = runLiveArchifyAudit({
    catalog,
    repoModel,
    automation,
    proactiveAudit: proactive,
  });

  assert.equal(report.dataSources.length, 3);
  assert.ok(report.rules.length >= 9, `Expected >=9 live rules, got ${report.rules.length}`);
  assert.equal(report.routeAudits.length, 14, 'Expected all 14 real SSOT routes audited');
  assert.equal(report.hooks.length, 6, 'Expected 6 real IDE lifecycle hooks');
  assert.equal(report.blockingHooks.length, 5, 'Expected 5 real blocking hooks');
  assert.equal(report.recentVerifications.length, 10, 'Expected 10 real GP-07 receipts');
  assert.equal(report.failingTasks.length, 2, 'Expected 2 real failing Windows tasks (LastResult=1)');
  assert.equal(report.degradedWorkers.length, 5, 'Expected 5 real degraded workers');
  assert.equal(report.proactiveFindings.length, 1, 'Expected 1 real proactive audit finding');
  assert.ok(
    report.routeAudits.some((r) => r.overallStatus === 'FAIL' && r.failingTaskCount > 0),
    'Expected failing route audits linked to real failing Windows tasks'
  );
  assert.equal(report.baselineCompliance.length, 13, 'Expected all 13 GEN2 contract baselines evaluated');
});
