import type {
  ControlCenterSnapshot,
  InspectorSelection,
  ModuleId,
  SearchResultItem,
} from '../types/controlCenter';

const pad2 = (n: number) => String(n).padStart(2, '0');

function formatVnTimestamp(raw: string | null | undefined): string {
  if (!raw || raw.trim() === '') return 'UNKNOWN';
  const trimmed = raw.trim();
  if (trimmed.includes('(+07)')) return trimmed;
  const isoMatch = trimmed.match(/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2}))/);
  if (!isoMatch) return trimmed;
  const parsed = new Date(isoMatch[1]);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  const vn = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
  return `${pad2(vn.getUTCDate())}/${pad2(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()} · ${pad2(vn.getUTCHours())}:${pad2(vn.getUTCMinutes())} (+07)`;
}

function formatMetric(value: number | null | undefined, suffix = ''): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'UNKNOWN';
  return `${value.toLocaleString('vi-VN')}${suffix}`;
}

function formatBytesHelper(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return 'UNKNOWN';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function shortHashHelper(hash: string | null | undefined, len = 12): string {
  if (!hash) return 'UNKNOWN';
  return hash.length > len ? `${hash.slice(0, len)}…` : hash;
}

export function searchSnapshot(snapshot: ControlCenterSnapshot, rawQuery: string): SearchResultItem[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return [
      ...snapshot.decisions.slice(0, 3).map((d) => ({
        id: d.id,
        type: 'DECISION' as const,
        title: `${d.id} · ${d.mission}`,
        subtitle: `${d.workId} · ${d.priority}`,
        moduleId: 'M03_WORK' as ModuleId,
        badge: d.priority,
      })),
      ...snapshot.gaps.slice(0, 3).map((g) => ({
        id: g.id,
        type: 'GAP' as const,
        title: `${g.id} · ${g.title}`,
        subtitle: g.affectedBlocks.join(', '),
        moduleId: 'M16_SELF_HEALTH' as ModuleId,
        badge: g.severity,
      })),
      ...snapshot.blocks.slice(0, 4).map((b) => ({
        id: b.id,
        type: 'BLOCK' as const,
        title: `${b.id} · ${b.name}`,
        subtitle: `${b.comparison} · ${b.pythonFiles} files`,
        moduleId: 'M08_ARCHITECTURE' as ModuleId,
        badge: b.layer,
      })),
    ];
  }

  const results: SearchResultItem[] = [];
  for (const w of snapshot.works) {
    if (`${w.id} ${w.title} ${w.mission} ${w.domain} ${w.state} ${w.workflowId}`.toLowerCase().includes(q)) {
      results.push({ id: w.id, type: 'WORK', title: `${w.id} · ${w.title}`, subtitle: `${w.state} · ${w.ownerActorId}`, moduleId: 'M03_WORK', badge: w.state });
    }
  }
  for (const d of snapshot.decisions) {
    if (`${d.id} ${d.workId} ${d.mission} ${d.problem}`.toLowerCase().includes(q)) {
      results.push({ id: d.id, type: 'DECISION', title: `${d.id} · ${d.mission}`, subtitle: `Work ${d.workId} · ${d.authorityRequired}`, moduleId: 'M03_WORK', badge: d.priority });
    }
  }
  for (const s of snapshot.sessions) {
    if (`${s.id} ${s.aiHome} ${s.actorId} ${s.chatId} ${s.workId || ''}`.toLowerCase().includes(q)) {
      results.push({ id: s.id, type: 'SESSION', title: `${s.aiHome} (${s.platform}) · ${s.actorId}`, subtitle: `${s.chatId} · Work ${s.workId || 'UNKNOWN'}`, moduleId: 'M16_SELF_HEALTH', badge: s.status });
    }
  }
  for (const b of snapshot.blocks) {
    if (`${b.id} ${b.name} ${b.facade} ${b.comparison} ${b.methods.join(' ')}`.toLowerCase().includes(q)) {
      results.push({ id: b.id, type: 'BLOCK', title: `${b.id} · ${b.name}`, subtitle: `${b.facade} (${b.comparison})`, moduleId: 'M08_ARCHITECTURE', badge: b.comparison });
    }
  }
  for (const g of snapshot.gaps) {
    if (`${g.id} ${g.title} ${g.summary} ${g.affectedBlocks.join(' ')}`.toLowerCase().includes(q)) {
      results.push({ id: g.id, type: 'GAP', title: `${g.id} · ${g.title}`, subtitle: g.summary, moduleId: 'M16_SELF_HEALTH', badge: g.severity });
    }
  }
  for (const ow of snapshot.workflows) {
    if (`${ow.workflowId} ${ow.name} ${ow.macroCycle} ${ow.physicalReuse}`.toLowerCase().includes(q)) {
      results.push({ id: ow.workflowId, type: 'WORKFLOW', title: `${ow.workflowId} · ${ow.name}`, subtitle: `${ow.macroCycle} · ${ow.phase} · ${ow.auditLevel}`, moduleId: 'M23_LIBRARY', badge: ow.priority });
    }
  }
  for (const a of snapshot.assets) {
    if (`${a.id} ${a.name} ${a.path} ${a.fileSha256}`.toLowerCase().includes(q)) {
      results.push({ id: a.id, type: 'ASSET', title: `${a.id} · ${a.name}`, subtitle: a.path, moduleId: 'M09_ASSETS', badge: a.category });
    }
  }
  for (const v of snapshot.verifications) {
    if (`${v.id} ${v.workId} ${v.title} ${v.verdict}`.toLowerCase().includes(q)) {
      results.push({ id: v.id, type: 'VERIFICATION', title: `${v.id} · ${v.title}`, subtitle: `Work ${v.workId} · ${v.verdict}`, moduleId: 'M07_VERIFICATION', badge: v.verdict });
    }
  }
  for (const svc of snapshot.services) {
    if (`${svc.id} ${svc.name} ${svc.port} ${svc.semanticStatus}`.toLowerCase().includes(q)) {
      results.push({ id: svc.id, type: 'SERVICE', title: `:${svc.port} · ${svc.name}`, subtitle: svc.localProbe, moduleId: 'M16_SELF_HEALTH', badge: svc.semanticStatus });
    }
  }
  return results.slice(0, 24);
}

export interface InspectorDetailModel {
  id: string;
  entityType: InspectorSelection['type'];
  title: string;
  subtitle: string;
  statusLabel: string;
  statusLevel: 'nominal' | 'warning' | 'critical' | 'unknown' | 'accent';
  summary: string;
  expected: string;
  actual: string;
  owner: string;
  authority: string;
  blocker: string;
  dependencies: string[];
  evidence: string[];
  history: string;
  nextAction: string;
  provenance: string;
  crossLinks: {
    label: string;
    moduleId: ModuleId;
    selection?: InspectorSelection;
    externalUrl?: string;
  }[];
}

export function resolveInspectorDetail(
  snapshot: ControlCenterSnapshot,
  selection: InspectorSelection | null
): InspectorDetailModel | null {
  if (!selection) return null;

  switch (selection.type) {
    case 'WORK': {
      const w = snapshot.works.find((item) => item.id === selection.id);
      if (!w) return null;
      const decision = snapshot.decisions.find((d) => d.workId === w.id);
      const session = w.sessionId ? snapshot.sessions.find((s) => s.id === w.sessionId) : null;
      const ver = w.verifierId ? snapshot.verifications.find((v) => v.id === w.verifierId) : null;
      const crossLinks: InspectorDetailModel['crossLinks'] = [
        { label: 'Open Task Board', moduleId: 'M03_WORK' },
      ];
      if (decision) crossLinks.push({ label: `Approval ${decision.id}`, moduleId: 'M03_WORK' });
      if (session) crossLinks.push({ label: `AI Session ${session.aiHome}`, moduleId: 'M14_AGENT_LIVE_TRACE' });
      if (ver) crossLinks.push({ label: `QA Verification (${ver.id})`, moduleId: 'M07_VERIFICATION' });
      if (w.blockIds[0]) crossLinks.push({ label: `Architecture ${w.blockIds[0]}`, moduleId: 'M08_ARCHITECTURE' });
      const br = w.executiveBrief;
      return {
        id: w.id,
        entityType: 'WORK',
        title: br?.problemTitle || w.title,
        subtitle: br ? `${br.categoryLabel} · ${br.quadrantLabel} (${br.quadrantDesc})` : `${w.domain} · ${w.evidenceLevel}`,
        statusLabel: br?.statusHuman || (w.needsRon ? `${w.state} · Needs Review` : w.state),
        statusLevel: w.state === 'ACCEPTED' ? 'nominal' : w.state === 'VERIFIED' ? 'accent' : w.needsRon ? 'warning' : 'unknown',
        summary: br?.phenomenon || w.mission,
        expected: br?.phenomenon || w.expected,
        actual: br?.deliveredSummary || w.actual,
        owner: w.ownerActorId,
        authority: w.authorityCeiling,
        blocker: br?.keyPoint || w.blocker || 'No open blocker',
        dependencies: w.dependencies.length ? w.dependencies : ['No direct dependencies'],
        evidence: br?.evidenceFiles?.length ? [...br.evidenceFiles, ...w.evidenceRefs] : w.evidenceRefs,
        history: `Updated: ${formatVnTimestamp(w.updatedAt)} · Raw state: ${w.rawState || w.state}`,
        nextAction: br?.recommendedAction || w.nextAction,
        provenance: `${w.provenance.sourceLabel} · ${formatVnTimestamp(w.provenance.capturedAt)}`,
        crossLinks,
      };
    }

    case 'DECISION': {
      const d = snapshot.decisions.find((item) => item.id === selection.id);
      if (!d) return null;
      const work = snapshot.works.find((w) => w.id === d.workId);
      const session = d.relatedSessionId ? snapshot.sessions.find((s) => s.id === d.relatedSessionId) : null;
      const crossLinks: InspectorDetailModel['crossLinks'] = [{ label: 'Open Task Board', moduleId: 'M03_WORK' }];
      if (work) crossLinks.push({ label: `Inspect Task ${work.id}`, moduleId: 'M03_WORK' });
      if (session) crossLinks.push({ label: `AI Session ${session.aiHome}`, moduleId: 'M14_AGENT_LIVE_TRACE' });
      if (d.relatedGapId) crossLinks.push({ label: `System Health (${d.relatedGapId})`, moduleId: 'M16_SELF_HEALTH' });
      return {
        id: d.id,
        entityType: 'DECISION',
        title: d.mission,
        subtitle: `Work ${d.workId} · ${d.priority} · ${d.group}`,
        statusLabel: d.authorityVerified ? 'AUTHORITY_VERIFIED' : 'READ_ONLY / PENDING_RON',
        statusLevel: d.priority === 'P0' ? 'critical' : 'warning',
        summary: d.problem,
        expected: d.expected,
        actual: d.actual,
        owner: d.authorityRequired,
        authority: `${d.authorityRequired} (Verified: ${d.authorityVerified ? 'YES' : 'NO · Fail-Closed'})`,
        blocker: d.impactSummary,
        dependencies: d.relatedGapId ? [d.relatedGapId, d.workId] : [d.workId],
        evidence: d.evidenceRefs,
        history: 'No prior approval ledger entries in read-only snapshot.',
        nextAction: d.nextAction,
        provenance: `${d.sourceRef} · ${formatVnTimestamp(d.capturedAt)}`,
        crossLinks,
      };
    }

    case 'SESSION': {
      const s = snapshot.sessions.find((item) => item.id === selection.id);
      if (!s) return null;
      const work = s.workId ? snapshot.works.find((w) => w.id === s.workId) : null;
      const crossLinks: InspectorDetailModel['crossLinks'] = [
        { label: 'Open Execution Trace', moduleId: 'M14_AGENT_LIVE_TRACE' },
        { label: 'Open System Health', moduleId: 'M16_SELF_HEALTH' },
      ];
      if (work) crossLinks.push({ label: `Linked Task ${work.id}`, moduleId: 'M03_WORK' });
      return {
        id: s.id,
        entityType: 'SESSION',
        title: `${s.aiHome} (${s.platform})`,
        subtitle: `Actor ${s.actorId} · Chat ${s.chatId}`,
        statusLabel: s.status,
        statusLevel: s.status === 'ONLINE' ? 'nominal' : s.status === 'DEGRADED' ? 'critical' : s.status === 'IDLE' ? 'warning' : 'unknown',
        summary: `Session checkpoint: ${s.checkpoint}. Last tool: ${s.lastTool}.`,
        expected: 'Valid Work ID binding, current epoch, and hop count <= 3.',
        actual: `Binding verified: ${s.bindingVerified ? 'YES' : 'UNKNOWN'} · Turn: ${formatMetric(s.turn)} · Context: ${formatMetric(s.contextPercent, '%')}`,
        owner: s.actorId,
        authority: `Epoch ${s.systemEpoch} · Hop ${formatMetric(s.hopCount)}`,
        blocker: s.status === 'DEGRADED' ? 'Attached runtime reports DEGRADED state' : 'Awaiting live allocator receipt',
        dependencies: s.workId ? [s.workId] : ['Unbound session'],
        evidence: [s.provenance.sourceUrlOrPath],
        history: `Current checkpoint: ${s.checkpoint}`,
        nextAction: s.handoffTarget ? `Prepare handoff to ${s.handoffTarget}` : 'Monitor active session',
        provenance: `${s.provenance.sourceLabel} · ${s.provenance.capturedAt}`,
        crossLinks,
      };
    }

    case 'BLOCK': {
      const b = snapshot.blocks.find((item) => item.id === selection.id);
      if (!b) return null;
      const relatedWorks = snapshot.works.filter((w) => w.blockIds.includes(b.id));
      const crossLinks: InspectorDetailModel['crossLinks'] = [
        { label: 'Open System Architecture', moduleId: 'M08_ARCHITECTURE' },
        ...relatedWorks.slice(0, 2).map((w) => ({ label: `Task ${w.id}`, moduleId: 'M03_WORK' as ModuleId })),
      ];
      return {
        id: b.id,
        entityType: 'BLOCK',
        title: `${b.id} · ${b.name}`,
        subtitle: `Layer ${b.layer} · ${b.pythonFiles} Python files · AST ${b.astParse ? 'PASS' : 'FAIL'}`,
        statusLabel: b.comparison,
        statusLevel: b.comparison === 'MATCH_PREFIX' ? 'nominal' : b.comparison === 'DRIFT' ? 'critical' : 'warning',
        summary: b.responsibility,
        expected: b.expectedPrefix ? `Master SHA-256 prefix: ${b.expectedPrefix}` : 'No published prefix in Master table',
        actual: `Physical SHA-256: ${b.sha256} · Audit test: ${b.testThisAudit}`,
        owner: `Core Engine (${b.layer})`,
        authority: 'Read-only inspection via Control Center',
        blocker: b.comparison === 'DRIFT' ? 'Hash drift detected against Master baseline' : 'No critical blocker',
        dependencies: b.dependsOn.length ? b.dependsOn : ['Base layer T1'],
        evidence: [b.facade, `BOX_CONTRACT: ${b.boxContractPresent ? 'PRESENT' : 'MISSING'}`, `Dossier: ${b.dossierFiles.length}/7 files`],
        history: `Methods (${b.methods.length}): ${b.methods.join(', ')}`,
        nextAction: b.comparison === 'DRIFT' ? 'Inspect diff and reconciliation baseline' : 'Maintain current verified baseline',
        provenance: `PHYSICAL_AUDIT.json · Git HEAD ${shortHashHelper(snapshot.meta.gitHead, 10)}`,
        crossLinks,
      };
    }

    case 'GAP': {
      const g = snapshot.gaps.find((item) => item.id === selection.id);
      if (!g) return null;
      const relatedDecision = snapshot.decisions.find((d) => d.relatedGapId === g.id);
      const crossLinks: InspectorDetailModel['crossLinks'] = [];
      if (relatedDecision) crossLinks.push({ label: `Approval ${relatedDecision.id}`, moduleId: 'M03_WORK' });
      if (g.affectedBlocks[0]) crossLinks.push({ label: `Inspect ${g.affectedBlocks[0]}`, moduleId: 'M08_ARCHITECTURE' });
      if (g.affectedWorkflows[0]) crossLinks.push({ label: `SOP ${g.affectedWorkflows[0]}`, moduleId: 'M23_LIBRARY' });
      return {
        id: g.id,
        entityType: 'GAP',
        title: g.title,
        subtitle: `Severity ${g.severity} · Impacted: ${g.affectedBlocks.join(', ')}`,
        statusLabel: `${g.severity} OPEN`,
        statusLevel: g.severity === 'P0' ? 'critical' : 'warning',
        summary: g.summary,
        expected: 'Complete reconciliation prior to E2E sign-off.',
        actual: g.summary,
        owner: 'Architecture & QA Owners',
        authority: 'Requires Change Control or Sovereign Approval',
        blocker: `Impacts: ${g.affectedWorkflows.join(', ')}`,
        dependencies: [...g.affectedBlocks, ...g.affectedWorkflows],
        evidence: [g.sourceRef],
        history: `Captured in window ${formatVnTimestamp(snapshot.meta.auditWindowUtc)}`,
        nextAction: g.requiredAction,
        provenance: 'PHYSICAL_AUDIT.json → gaps[]',
        crossLinks,
      };
    }

    case 'VERIFICATION': {
      const v = snapshot.verifications.find((item) => item.id === selection.id);
      if (!v) return null;
      return {
        id: v.id,
        entityType: 'VERIFICATION',
        title: v.title,
        subtitle: `Work ${v.workId} · Builder (${v.builderFamily}) vs Verifier (${v.verifierFamily})`,
        statusLabel: `${v.verdict} · Acceptance ${v.humanAcceptance}`,
        statusLevel: v.verdict === 'VERIFIED' ? 'nominal' : v.verdict === 'BLOCKED' ? 'critical' : 'warning',
        summary: `Cross-family check: ${v.independentFamilyCheck}. Rework count: ${v.reworkCount}.`,
        expected: v.expected,
        actual: v.actual,
        owner: v.verifierActor,
        authority: 'Independent Verifier (GP-07)',
        blocker: v.verdict === 'BLOCKED' || v.verdict === 'HOLD_REWORK' ? v.actual : 'None',
        dependencies: [v.workId],
        evidence: [...v.evidenceRefs, `Artifact SHA-256: ${v.artifactSha256 || 'UNKNOWN'}`],
        history: `Test result: ${v.testResult} · Updated: ${v.updatedAt}`,
        nextAction: v.humanAcceptance === 'REQUIRED' ? 'Present to Sovereign for ACCEPTED sign-off' : 'Monitor QA queue',
        provenance: `QA Queue · ${snapshot.meta.captureAt}`,
        crossLinks: [
          { label: `Open Task ${v.workId}`, moduleId: 'M03_WORK' },
          { label: 'Open Quality Assurance', moduleId: 'M07_VERIFICATION' },
        ],
      };
    }

    case 'ASSET': {
      const a = snapshot.assets.find((item) => item.id === selection.id);
      if (!a) return null;
      return {
        id: a.id,
        entityType: 'ASSET',
        title: a.name,
        subtitle: `${a.category} · ${formatBytesHelper(a.bytes)} · ${a.version}`,
        statusLabel: a.matchPrefix ? 'PREFIX_MATCH' : a.verification,
        statusLevel: a.matchPrefix ? 'accent' : 'unknown',
        summary: a.previewExcerpt,
        expected: 'Full 64-hex SHA-256 match with independent baseline seal.',
        actual: `File SHA-256: ${a.fileSha256}`,
        owner: a.owner,
        authority: `Verification: ${a.verification} · Acceptance: ${a.acceptance}`,
        blocker: a.fullReferenceHashMatch === 'UNKNOWN' ? 'Pending full 64-hex baseline comparison' : 'None',
        dependencies: a.dependencies,
        evidence: [a.path, `HTTP SHA-256: ${a.httpResponseSha256 || 'N/A'}`],
        history: `Maturity: ${a.maturity}`,
        nextAction: 'Verify full 64-hex digest before archival freeze.',
        provenance: `${a.source} · ${snapshot.meta.captureAt}`,
        crossLinks: [
          { label: 'Open Asset Inventory', moduleId: 'M09_ASSETS' },
          { label: `Task ${a.workId}`, moduleId: 'M03_WORK' },
        ],
      };
    }

    case 'WORKFLOW': {
      const ow = snapshot.workflows.find((item) => item.workflowId === selection.id);
      if (!ow) return null;
      return {
        id: ow.workflowId,
        entityType: 'WORKFLOW',
        title: ow.name,
        subtitle: `${ow.macroCycle} · ${ow.phase} · ${ow.priority} · ${ow.auditLevel}`,
        statusLabel: `${ow.auditLevel} · E2E ${ow.e2eThisAudit}`,
        statusLevel: ow.inFirstSlice ? 'accent' : 'unknown',
        summary: `Process: ${ow.process}. Reuse: ${ow.physicalReuse}.`,
        expected: `Happy path: ${ow.happyTest}`,
        actual: `Interface: ${ow.interfaceEvidence} · Gap: ${ow.gap} · State: ${ow.workflowState}`,
        owner: ow.responsibleRole,
        authority: ow.authority,
        blocker: ow.gap,
        dependencies: ow.dependencies.length ? ow.dependencies : ['No workflow dependencies'],
        evidence: [ow.requiredEvidence, `Negative test: ${ow.negativeTest}`, `Recovery: ${ow.recovery}`],
        history: `E2E status: ${ow.e2eThisAudit} · Acceptance: ${ow.acceptance}`,
        nextAction: ow.inFirstSlice ? 'Ready for isolated execution' : 'Queued in workflow catalog',
        provenance: `WORKFLOW_CONTRACTS.json · v${snapshot.meta.version}`,
        crossLinks: [
          { label: 'Open Documents & SOPs', moduleId: 'M23_LIBRARY' },
          { label: 'Open Task Board', moduleId: 'M03_WORK' },
        ],
      };
    }

    case 'SERVICE': {
      const svc = snapshot.services.find((item) => item.id === selection.id);
      if (!svc) return null;
      return {
        id: svc.id,
        entityType: 'SERVICE',
        title: `:${svc.port} · ${svc.name}`,
        subtitle: `${svc.role} · HTTP ${svc.httpStatus ?? 'N/A'}`,
        statusLabel: svc.semanticStatus,
        statusLevel: svc.semanticStatus === 'ONLINE' || svc.semanticStatus === 'SANDBOX_READ_ONLY' ? 'nominal' : svc.semanticStatus === 'DEGRADED' || svc.semanticStatus === 'ERROR_404' ? 'critical' : 'unknown',
        summary: svc.notes,
        expected: 'HTTP 200 and NOMINAL semantic health across Local & Tailscale.',
        actual: `Local: ${svc.localProbe} · Tailscale: ${svc.tailscaleProbe}`,
        owner: 'Runtime Operations',
        authority: 'Read-Only Observation',
        blocker: svc.semanticStatus === 'DEGRADED' || svc.semanticStatus === 'ERROR_404' ? svc.notes : 'None',
        dependencies: [svc.url],
        evidence: [`Response SHA-256: ${svc.responseSha256 || 'UNKNOWN'}`, `Version: ${svc.runtimeVersion || 'UNKNOWN'}`],
        history: `Observed at ${formatVnTimestamp(snapshot.meta.auditWindowUtc)}`,
        nextAction: svc.semanticStatus === 'DEGRADED' ? 'Inspect local wire-log diagnostics' : 'Continue periodic /health probes',
        provenance: 'PHYSICAL_AUDIT.json → runtime',
        crossLinks: [{ label: 'Open System Health', moduleId: 'M16_SELF_HEALTH' }],
      };
    }

    case 'INCIDENT': {
      const inc = snapshot.incidents.find((item) => item.id === selection.id);
      if (!inc) return null;
      return {
        id: inc.id,
        entityType: 'INCIDENT',
        title: inc.title,
        subtitle: `${inc.severity} · Port ${inc.servicePort ?? 'N/A'} · ${inc.status}`,
        statusLabel: `${inc.severity} ${inc.status}`,
        statusLevel: inc.severity === 'P0' ? 'critical' : 'warning',
        summary: inc.semanticImpact,
        expected: 'Healthy service reachability and semantic status.',
        actual: inc.rootCause,
        owner: inc.owner,
        authority: 'Runtime Operator',
        blocker: inc.rootCause,
        dependencies: inc.gapId ? [inc.gapId] : [],
        evidence: [`Timestamp: ${inc.timestamp}`],
        history: `Current status: ${inc.status}`,
        nextAction: 'Maintain read-only fallback and verify root cause remediation.',
        provenance: `Runtime Ops · ${inc.timestamp}`,
        crossLinks: [{ label: 'Open System Health', moduleId: 'M16_SELF_HEALTH' }],
      };
    }

    case 'LOCK': {
      const lock = snapshot.locks.find((item) => item.id === selection.id);
      if (!lock) return null;
      return {
        id: lock.id,
        entityType: 'LOCK',
        title: lock.scopePath,
        subtitle: `Work ${lock.workOwnerId} · FCFS #${lock.fcfsOrder}`,
        statusLabel: lock.status,
        statusLevel: lock.status === 'ACTIVE' ? 'accent' : 'warning',
        summary: `Exclusive file lock held by ${lock.actorId}.`,
        expected: 'Single valid lock owner with current fencing token.',
        actual: `TTL: ${formatMetric(lock.ttlSeconds, 's')} · Acquired: ${lock.acquiredAt}`,
        owner: lock.actorId,
        authority: 'Read-only display on UI',
        blocker: 'None',
        dependencies: [lock.workOwnerId],
        evidence: [`Scope: ${lock.scopePath}`],
        history: `Acquired at ${lock.acquiredAt}`,
        nextAction: 'Await actor release or TTL expiry.',
        provenance: 'File Lock Registry (B06)',
        crossLinks: [{ label: 'Open System Health', moduleId: 'M16_SELF_HEALTH' }],
      };
    }
  }
}
