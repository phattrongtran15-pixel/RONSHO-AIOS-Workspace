import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSystemHealthModel } from './systemHealthModel';
import type { ButtonHealthProbeResult } from '../../adapters/aiosAdapter';
import type { AISession, FileLockRecord, ProvenanceInfo, RuntimeIncident, RuntimeService } from '../../types/controlCenter';
import type { A2ADlqItem, A2ATaskRecord } from '../../types/a2a';

const PROV: ProvenanceInfo = {
  sourceLabel: 'test',
  sourceUrlOrPath: 'test://unit',
  capturedAt: '2026-12-19T00:00:00Z',
  mode: 'DEMO',
};

const makeService = (id: string, semanticStatus: RuntimeService['semanticStatus']): RuntimeService => ({
  id,
  name: `Service ${id}`,
  port: 8000,
  role: 'API',
  url: 'http://localhost:8000',
  listening: semanticStatus === 'ONLINE',
  httpStatus: semanticStatus === 'ONLINE' ? 200 : 404,
  semanticStatus,
  localProbe: '/health',
  tailscaleProbe: '/health',
  responseSha256: null,
  runtimeVersion: '1.0',
  notes: '',
});

const makeProbe = (
  id: string,
  health: ButtonHealthProbeResult['health'],
  truth_state: ButtonHealthProbeResult['truth_state']
): ButtonHealthProbeResult => ({
  action_id: id,
  button_label: `Action ${id}`,
  screen_location: 'M03',
  authority_level: 'READ_ONLY',
  method: 'GET',
  endpoint: `/api/${id}`,
  health,
  truth_state,
  latency_ms: truth_state === 'MOCK' ? null : 24,
  writable_now: health !== 'SICK',
  detail_vi: 'test',
  checked_at_utc: '2026-12-19T00:00:00Z',
});

const makeSession = (id: string, actorId: string, status: AISession['status'] = 'ONLINE', bindingVerified = true): AISession => ({
  id,
  aiHome: 'CLAUDE',
  platform: 'CLI',
  chatId: 'chat-1',
  actorId,
  workId: null,
  turn: 1,
  contextWindow: 128000,
  contextPercent: 18,
  checkpoint: 'CP-1',
  lastTool: 'read',
  status,
  systemEpoch: 'E1',
  hopCount: 1,
  bindingVerified,
  handoffTarget: null,
  provenance: PROV,
});

const makeLock = (id: string, actorId: string, status: FileLockRecord['status'] = 'ACTIVE'): FileLockRecord => ({
  id,
  scopePath: 'src/App.tsx',
  workOwnerId: 'WRK-1',
  actorId,
  fencingToken: 'FT-1',
  fcfsOrder: 1,
  ttlSeconds: 300,
  acquiredAt: '2026-12-19T00:00:00Z',
  status,
});

test('keeps service health, incident count, and button probes strictly separated without double-counting', () => {
  const services: RuntimeService[] = [
    makeService('s1', 'ONLINE'),
    makeService('s2', 'ONLINE'),
    makeService('s3', 'DEGRADED'),
    makeService('s4', 'ERROR_404'),
  ];
  const incidents: RuntimeIncident[] = [
    {
      id: 'INC-1',
      timestamp: '2026-12-19T00:00:00Z',
      severity: 'P0',
      servicePort: 8001,
      title: 'Bridge degraded',
      rootCause: 'Timeout',
      semanticImpact: 'High',
      owner: 'SRE',
      status: 'OPEN',
    },
    {
      id: 'INC-2',
      timestamp: '2026-12-19T00:00:00Z',
      severity: 'P1',
      servicePort: 8788,
      title: 'Old issue',
      rootCause: 'Resolved',
      semanticImpact: 'Low',
      owner: 'SRE',
      status: 'MITIGATED',
    },
  ];
  const probes = Array.from({ length: 21 }, (_, idx) => makeProbe(`ACT_${idx}`, 'MOCK_SIMULATED', 'MOCK'));
  const sessions: AISession[] = [makeSession('ses-1', 'CLAUDE_1', 'ONLINE', true)];
  const locks: FileLockRecord[] = [];
  const tasks: A2ATaskRecord[] = [
    {
      task_id: 't1',
      work_id: 'W1',
      title: 'Task 1',
      from_actor: 'A',
      to_actor: 'B',
      state: 'VERIFIED',
      hop: 1,
      created_at: '',
      updated_at: '',
      duration_ms: 100,
      return_immediately: false,
      push_webhook_url: null,
      artifact_id: null,
    },
  ];
  const dlq: A2ADlqItem[] = [
    {
      dlq_id: 'DLQ-1',
      work_id: 'W2',
      task_id: 't2',
      actor_id: 'B',
      error_code: '503',
      reason: 'Upstream 503',
      retry_count: 2,
      failed_at: '',
      payload: {},
    },
  ];

  const model = buildSystemHealthModel({
    services,
    incidents,
    sessions,
    locks,
    buttonProbes: probes,
    tasks,
    dlq,
    isBridgeReachable: false,
  });

  // Services: 2/4 online = 50%
  assert.equal(model.kpis.onlineServices, 2);
  assert.equal(model.kpis.totalServices, 4);
  assert.equal(model.kpis.serviceUptimePct, 50);

  // Open incidents strictly exclude mitigated incidents and are NOT summed with services
  assert.equal(model.kpis.openIncidents, 1);
  assert.equal(model.kpis.p0Incidents, 1);

  // API Probes match exact 21 button contracts and stay null stabilityPct when purely simulated (no fake green)
  assert.equal(model.kpis.apiTotal, 21);
  assert.equal(model.kpis.apiSimulated, 21);
  const apiLayer = model.layers.find((l) => l.id === 'API_PROBES');
  assert.ok(apiLayer);
  assert.equal(apiLayer.totalCount, 21);
  assert.equal(apiLayer.stabilityPct, null);
  assert.equal(apiLayer.statusTone, 'simulated');

  // Diagnosis is CRITICAL due to P0 incident + ERROR_404 service + DLQ item
  assert.equal(model.diagnosis.verdict, 'CRITICAL');
  assert.equal(model.diagnosis.hasSimulatedApiProbes, true);
  assert.ok(model.diagnosis.actions.length >= 3);

  // Alerts sorted P0 -> P1 -> WARN
  assert.equal(model.alerts[0].severity, 'P0');
  assert.equal(model.alertCounts.p0, 1);
  assert.equal(model.alertCounts.p1, 2); // 1 ERROR_404 service + 1 DLQ
  assert.equal(model.alertCounts.warn, 1); // 1 DEGRADED service
});

test('computes 100% nominal health when all 4 layers are live and healthy', () => {
  const model = buildSystemHealthModel({
    services: [makeService('s1', 'ONLINE'), makeService('s2', 'ONLINE')],
    incidents: [],
    sessions: [makeSession('ses-1', 'GEM_1', 'ONLINE', true)],
    locks: [makeLock('l1', 'GEM_1', 'ACTIVE')],
    buttonProbes: [makeProbe('ACT_1', 'HEALTHY', 'VERIFIED'), makeProbe('ACT_2', 'HEALTHY', 'VERIFIED')],
    tasks: [
      {
        task_id: 't1',
        work_id: 'W1',
        title: 'Task 1',
        from_actor: 'A',
        to_actor: 'B',
        state: 'ACCEPTED',
        hop: 1,
        created_at: '',
        updated_at: '',
        duration_ms: 80,
        return_immediately: false,
        push_webhook_url: null,
        artifact_id: null,
      },
    ],
    dlq: [],
    isBridgeReachable: true,
  });

  assert.equal(model.diagnosis.verdict, 'NOMINAL');
  assert.equal(model.diagnosis.overallLivePct, 100);
  assert.equal(model.diagnosis.hasSimulatedApiProbes, false);
  assert.equal(model.alertCounts.all, 0);
  assert.equal(model.layers.every((l) => l.stabilityPct === 100), true);
});
