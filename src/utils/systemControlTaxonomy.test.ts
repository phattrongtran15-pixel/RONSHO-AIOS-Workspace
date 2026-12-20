import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CANONICAL_MODULE_TAXONOMY,
  MODULE_CLUSTERS,
  SYSTEM_CONTROL_MODULE_IDS,
  WORKSPACE_DOMAINS,
  getCanonicalModuleIndex,
  getModulesByDomain,
} from '../data/moduleTaxonomy';
import {
  buildAutomationLayerChartData,
  buildDispatchQuadrantAgeSeries,
  buildFolderChartSeries,
} from './rechartsTheme';
import type { AutomationLayerItem } from '../components/automation/automationTypes';
import type { EnrichedWorkItem } from '../components/work/workBoardModel';

test('System Control folder contains exactly 8 canonical reports (SYS-01..SYS-08) without M21_SYSTEM_ARSENAL', () => {
  const sysModules = getModulesByDomain('REPORTS');
  assert.equal(sysModules.length, 8);
  assert.deepEqual(
    sysModules.map((m) => m.id),
    [...SYSTEM_CONTROL_MODULE_IDS]
  );
  assert.deepEqual(
    sysModules.map((m) => m.reportCode),
    ['SYS-01', 'SYS-02', 'SYS-03', 'SYS-04', 'SYS-05', 'SYS-06', 'SYS-07', 'SYS-08']
  );
  assert.ok(sysModules.every((m) => m.group === 'System Control'));
  assert.ok(!sysModules.some((m) => m.id === 'M21_SYSTEM_ARSENAL'));

  const aiModules = getModulesByDomain('AI_WORKSPACE');
  assert.equal(aiModules.length, 5);
  assert.ok(aiModules.some((m) => m.id === 'M21_SYSTEM_ARSENAL' && m.reportCode === 'AI-05'));

  const moreModules = getModulesByDomain('PROJECTS');
  assert.equal(moreModules.length, 16);
  assert.equal(CANONICAL_MODULE_TAXONOMY.length, 29);

  const sysDomain = WORKSPACE_DOMAINS.find((d) => d.id === 'REPORTS');
  assert.equal(sysDomain?.labelVi, 'System Control');
  const sysCluster = MODULE_CLUSTERS.find((c) => c.id === 'SYS_CORE');
  assert.equal(sysCluster?.labelVi, 'System Control');
});

test('getCanonicalModuleIndex resolves every standalone report to its unique index without stale parent aliasing', () => {
  const seenIndices = new Set<number>();
  for (const mod of CANONICAL_MODULE_TAXONOMY) {
    const idx = getCanonicalModuleIndex(mod.id);
    assert.ok(idx >= 0 && idx < CANONICAL_MODULE_TAXONOMY.length, `Invalid index for ${mod.id}: ${idx}`);
    assert.ok(!seenIndices.has(idx), `Duplicate canonical index ${idx} for ${mod.id}`);
    seenIndices.add(idx);
  }
  assert.equal(seenIndices.size, 29);
});

test('buildFolderChartSeries matches canonical 3-folder counts (8 / 5 / 16) and dims unselected folders', () => {
  const allSeries = buildFolderChartSeries('ALL');
  assert.equal(allSeries.length, 3);
  assert.deepEqual(
    allSeries.map((s) => ({ folderId: s.folderId, reports: s.reports, labelVi: s.labelVi })),
    [
      { folderId: 'REPORTS', reports: 8, labelVi: 'System Control' },
      { folderId: 'AI_WORKSPACE', reports: 5, labelVi: 'Workspace AI' },
      { folderId: 'PROJECTS', reports: 16, labelVi: 'More' },
    ]
  );

  const filtered = buildFolderChartSeries('SYSTEM_CONTROL');
  assert.notEqual(filtered[0].fill, 'rgba(148, 163, 184, 0.32)');
  assert.equal(filtered[1].fill, 'rgba(148, 163, 184, 0.32)');
  assert.equal(filtered[2].fill, 'rgba(148, 163, 184, 0.32)');
});

test('buildAutomationLayerChartData maps 6 layers into active/inactive stacked bar data safely', () => {
  const mockLayers: AutomationLayerItem[] = [
    { code: 'WK', name_vi: 'Worker', status: 'OK', active_count: 3, total_count: 4, summary_vi: 'ok' },
    { code: 'HK', name_vi: 'Hooks', status: 'DEGRADED', active_count: 4, total_count: 5, summary_vi: 'warn' },
    { code: 'CR', name_vi: 'Cron', status: 'QUERY_ERROR', active_count: null, total_count: null, summary_vi: 'err' },
  ];
  const points = buildAutomationLayerChartData(mockLayers);
  assert.equal(points.length, 3);
  assert.deepEqual(
    points.map((p) => ({ code: p.code, active: p.active, inactive: p.inactive, total: p.total })),
    [
      { code: 'WK', active: 3, inactive: 1, total: 4 },
      { code: 'HK', active: 4, inactive: 1, total: 5 },
      { code: 'CR', active: 0, inactive: 0, total: 0 },
    ]
  );
});

test('buildDispatchQuadrantAgeSeries buckets Q1-Q4 work items by SLA age and shipped state', () => {
  const makeItem = (
    quadrantCode: 'Q1' | 'Q2' | 'Q3' | 'Q4',
    station: 'in_process' | 'ship' | 'block',
    ageBucket: 'LT_24H' | 'D1_3' | 'GT_3D'
  ): EnrichedWorkItem =>
    ({
      quadrantCode,
      station,
      ageBucket,
    }) as unknown as EnrichedWorkItem;

  const series = buildDispatchQuadrantAgeSeries([
    makeItem('Q1', 'in_process', 'LT_24H'),
    makeItem('Q1', 'block', 'GT_3D'),
    makeItem('Q1', 'ship', 'GT_3D'),
    makeItem('Q2', 'in_process', 'D1_3'),
    makeItem('Q4', 'ship', 'LT_24H'),
  ]);

  assert.equal(series.length, 4);
  assert.deepEqual(series[0], {
    quadrant: 'Q1',
    label: 'Q1 · Làm ngay',
    lt24: 1,
    d13: 0,
    gt3: 1,
    shipped: 1,
    total: 3,
  });
  assert.deepEqual(series[1], {
    quadrant: 'Q2',
    label: 'Q2 · Lên lịch',
    lt24: 0,
    d13: 1,
    gt3: 0,
    shipped: 0,
    total: 1,
  });
  assert.deepEqual(series[2].total, 0);
  assert.deepEqual(series[3].shipped, 1);
});
