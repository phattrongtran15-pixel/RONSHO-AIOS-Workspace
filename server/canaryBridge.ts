import express from 'express';
interface BridgeHealth { status?: string; runtime_version?: string; bridge_file_sha256_16?: string; core_blocks_wired?: string[]; fastmcp_bridge?: string; shadow_db?: string; access_broker?: string; total_canonical_tools?: number; actual_mcp_tool_count?: number; timestamp_utc?: string; }
interface KillSwitchState { enabled?: boolean; status?: string; fail_closed?: boolean; }
interface GateState { mode?: string; pending_count?: number; }
const BLOCK_META: ReadonlyArray<{ step_no: number; block_id: string; block_name: string; group: string }> = [
  { step_no: 1, block_id: 'B01', block_name: 'Loi Dieu phoi & Cau noi Bridge', group: 'CORE' },
  { step_no: 2, block_id: 'B02', block_name: 'Kho Du lieu & SQLite SSOT', group: 'CORE' },
  { step_no: 3, block_id: 'B03', block_name: 'Cong Kiem soat Truy cap (Broker)', group: 'CORE' },
  { step_no: 4, block_id: 'B04', block_name: 'Nhat ky Truy vet & SSE Live', group: 'OBSERVABILITY' },
  { step_no: 5, block_id: 'B05', block_name: 'Bo loc Chinh sach & Kill Switch', group: 'GOVERNANCE' },
  { step_no: 6, block_id: 'B06', block_name: 'Cong Phe duyet (Approval Gate)', group: 'GOVERNANCE' },
  { step_no: 7, block_id: 'B07', block_name: 'Giao thuc A2A & Khoa Tep', group: 'EXECUTION' },
  { step_no: 8, block_id: 'B08', block_name: 'Kiem dinh Doc lap (GP-07)', group: 'GOVERNANCE' },
  { step_no: 9, block_id: 'B09', block_name: 'Ve sinh & Cach ly He thong', group: 'HYGIENE' },
  { step_no: 10, block_id: 'B10', block_name: 'Bao cao & Dong bo 18 Cong cu MCP', group: 'OBSERVABILITY' },
];
async function fetchJson<T>(url: string, timeoutMs = 4000): Promise<T | null> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const r = await fetch(url, { cache: 'no-store', signal: ac.signal });
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch { return null; } finally { clearTimeout(timer); }
}
async function buildLiveCanary(bridgeUrl: string, trigger: 'read' | 'run') {
  const t0 = Date.now();
  const [health, ks, gate] = await Promise.all([
    fetchJson<BridgeHealth>(bridgeUrl + '/health'),
    fetchJson<KillSwitchState>(bridgeUrl + '/health/kill-switch'),
    fetchJson<GateState>(bridgeUrl + '/traces/gate'),
  ]);
  if (!health || health.status !== 'ONLINE') return null;
  const dur = Math.max(1, Date.now() - t0);
  const wired = new Set(Array.isArray(health.core_blocks_wired) ? health.core_blocks_wired : []);
  const steps = BLOCK_META.map((m) => {
    const isWired = wired.has(m.block_id);
    let ok = isWired;
    let summary = 'Online tren :8001';
    let issue = '';
    if (m.block_id === 'B01') { ok = isWired && health.fastmcp_bridge === 'ONLINE'; summary = 'Bridge ' + (health.runtime_version || 'ONLINE') + ' | FastMCP: ' + (health.fastmcp_bridge || 'N/A'); }
    else if (m.block_id === 'B02') { ok = isWired && health.shadow_db === 'ONLINE'; summary = 'Shadow/AIOS DB: ' + (health.shadow_db || 'UNKNOWN'); }
    else if (m.block_id === 'B03') { ok = isWired && health.access_broker === 'ACTIVE'; summary = 'Access Broker: ' + (health.access_broker || 'UNKNOWN'); }
    else if (m.block_id === 'B05') { const ksOk = ks != null; ok = isWired && ksOk; summary = ksOk ? ('Kill Switch: ' + (ks.status || (ks.enabled ? 'ON' : 'OFF'))) : 'Khong doc duoc /health/kill-switch'; }
    else if (m.block_id === 'B06') { const gOk = gate != null; ok = isWired && gOk; summary = gOk ? ('Gate mode: ' + (gate.mode || 'OFF') + ' | Pending: ' + String(gate.pending_count ?? 0)) : 'Khong doc duoc /traces/gate'; }
    else if (m.block_id === 'B10') { summary = 'MCP Tools: ' + String(health.actual_mcp_tool_count ?? 0) + ' | Canonical: ' + String(health.total_canonical_tools ?? 0); }
    else { summary = isWired ? ('Wired tren :8001 (' + (health.runtime_version || 'LIVE') + ')') : 'Chua khai bao trong core_blocks_wired'; }
    if (!ok) issue = m.block_id + ' chua san sang tren :8001';
    return { step_no: m.step_no, block_id: m.block_id, block_name: m.block_name, group: m.group, ok, status: ok ? 'DAT' : 'LOI', duration_ms: dur, summary_vi: summary, issue_vi: issue };
  });
  const passed = steps.filter((s) => s.ok).length;
  const failed = steps.length - passed;
  const issues = steps.filter((s) => !s.ok).map((s) => ({ step_no: s.step_no, block_id: s.block_id, issue_vi: s.issue_vi }));
  return { job_id: 'CANARY-LIVE-' + trigger.toUpperCase() + '-' + Date.now(), title: 'Kiem tra Suc khoe 10 Mo-dun Loi (B01-B10 LIVE :8001)', passed, failed, total: steps.length, clean_pct: Math.round((passed / steps.length) * 100), finished_at_utc: health.timestamp_utc || new Date().toISOString(), artifact_sha256_16: health.bridge_file_sha256_16 || '', steps, issues };
}
export function createCanary10CoreRouter(bridgeUrl: string) {
  const router = express.Router();
  router.get('/', async (_req, res) => { const data = await buildLiveCanary(bridgeUrl, 'read'); if (!data) return res.status(502).json({ ok: false, error: 'BRIDGE_UNREACHABLE', upstream: bridgeUrl }); res.json(data); });
  router.post('/run', async (_req, res) => { const data = await buildLiveCanary(bridgeUrl, 'run'); if (!data) return res.status(502).json({ ok: false, error: 'BRIDGE_UNREACHABLE', upstream: bridgeUrl }); res.json(data); });
  return router;
}
