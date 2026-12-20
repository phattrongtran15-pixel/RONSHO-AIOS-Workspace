import type {
  BridgePulseResponse,
  BridgeSyncStatusResponse,
  McpFleetRadarResponse,
  ShiftBoardResponse,
  WireLogEntry,
} from '../adapters/bridgeOpsClient';
import type { TraceRecord } from '../components/system/LiveTraceDetailDrawer';
import type { CodeTopologyPayload } from '../modules/codeTopologyTypes';
import type { TenCoreCanaryData } from '../modules/TenCoreCanaryPanel';

export interface SimulatedUptimeEndpoint {
  name: string;
  ok: boolean;
  latency: string;
  httpStatus: number;
}

export interface SimulatedCircuitProbePayload {
  ok: boolean;
  probed_at_ict: string;
  probe_ms: number;
  automation: {
    total: number;
    counts: Record<string, number>;
    ports_live: Record<string, boolean>;
    windows_tasks_ready: number;
    windows_tasks_disabled: number;
    items: Array<{
      route_code: string;
      name_vi: string;
      owner_block: string;
      trigger_code: string;
      lifecycle_state: string;
      block_chain: string[];
      entrypoint: string;
      verdict: string;
      reason: string;
    }>;
  };
  core_chain: {
    chain_verdict: string;
    b07_db_ok: boolean;
    b07_db_error: string;
    links_total: number;
    links_pass: number;
    links_broken: number;
    links: Array<{ src: string; dst: string; verdict: string; reason: string }>;
  };
  core_files: {
    cores_total: number;
    cores_pass: number;
    cores_fail: number;
    cores_drift: number;
    files_checked: number;
    file_counts: Record<string, number>;
    orphans_total: number;
    cores: Array<{
      block_id: string;
      dir: string;
      verdict: string;
      facade_entry?: string;
      facade_ok: boolean;
      facade_error: string;
      files_total: number;
      files_fail: number;
      files_drift: number;
      orphans: string[];
      files: Array<{ file: string; loc: number; verdict: string; reason: string }>;
    }>;
  };
}

export interface SimulatedHygieneStatusPayload {
  ok: boolean;
  bin: { name: string; title_vi: string; title_en: string };
  pipeline: Array<{ step_id: string; order: number; title_vi: string; enabled: boolean }>;
  ld_patterns: Array<{
    pattern_id: string;
    intent_label: string;
    action_route: string;
    repeat_count: number;
    status: string;
  }>;
  docs: { total_registered: number; total_actual: number; orphan_docs: string[] };
  graph: {
    nodes: Array<{ node_id: string; node_type: string; title: string; status: string }>;
    edges: Array<{ edge_id: string; source_id: string; target_id: string; relation_type: string }>;
    rounds: Array<{
      round_code: string;
      round_label_vi: string;
      scope: string;
      summary: Record<string, unknown>;
    }>;
  };
  proposals: Array<{
    proposal_id: string;
    asset_path: string;
    risk_color: 'GREEN' | 'YELLOW' | 'RED';
    issue_code: string;
    quality_score: number;
    status: string;
    reason_vi: string;
  }>;
  eyes: { eyes_closed: boolean; reason: string; interval_sec: number };
  pulses: Array<{ pulse_id: string; status: string; summary_vi: string; created_at_utc: string }>;
}

export interface SimulatedHygieneGuidePayload {
  ok: boolean;
  route: { mod: string; code: string; title_vi: string; next_vi: string };
  ld_pattern: { pattern_id: string; repeat_count: number; status: string };
}

export interface SimulatedKnowledgeBoardPayload {
  ok: boolean;
  cores: Array<{
    square_id: string;
    title: string;
    group_kind: string;
    status: string;
    mentions_count: number;
    open_issues_count: number;
    blocked_count: number;
    decisions_count: number;
    builds_count: number;
    latest_build: string;
    latest_decision: string;
    latest_issue: string;
    last_seen_ict: string;
    connected: Array<{ id: string; title: string; weight: number }>;
    timeline: Array<{
      event_id: string;
      kind: string;
      lifecycle: string;
      entity: string;
      summary: string;
      valid_at: string;
      session: string;
    }>;
  }>;
  edges: Array<{
    src: string;
    dst: string;
    weight: number;
    samples: Array<{ conv_id: string; title: string; domain: string; time: string }>;
  }>;
  ideas: Array<{
    canonical_key: string;
    display_name: string;
    kind: string;
    domain: string;
    bucket: string;
    mention_count: number;
    builds_count: number;
    decisions_count: number;
    open_issues_count: number;
    first_seen_ict: string;
    last_seen_ict: string;
    summary: string;
  }>;
  idea_counts: Record<string, number>;
  statements: Array<{
    event_id: string;
    canonical_key: string;
    entity_name: string;
    domain: string;
    statement_status: string;
    summary: string;
    valid_at_ict: string;
    session_title: string;
    superseded_by_summary: string;
    superseded_at_ict: string;
  }>;
  statement_counts: Record<string, number>;
}

export interface SimulatedLlmAnalysisPayload {
  ok: boolean;
  view: 'issues' | 'entities' | 'sessions';
  page: number;
  total_matched: number;
  total_pages: number;
  progress: {
    interpreted: number;
    total_available: number;
    pct: number;
    running: boolean;
    state: string;
    pid: number | null;
    waves_done: number;
    errors_total: number;
    updated_utc: string;
  };
  stats: {
    unique_entities: number;
    raw_entities: number;
    merged_aliases: number;
    total_events: number;
    open_issues: number;
    raw_open_issues: number;
    auto_closed_issues: number;
    decisions: number;
    builds: number;
    by_domain: Record<string, number>;
    by_kind: Record<string, number>;
    by_event_kind: Record<string, number>;
  };
  items: Record<string, unknown>[];
}

function nowVietnamTimestamp(): string {
  const now = new Date();
  try {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 19).replace('T', ' ');
  }
}

export function createSimulatedBridgePulse(): BridgePulseResponse {
  return {
    status: 'OK',
    kill_switch: {
      enabled: false,
      status: 'OPEN',
      reason: 'NORMAL_OPERATION',
      updated_at: '2026-12-19T07:15:00Z',
    },
    bridge_pid: 14820,
    uptime_sec: 172480,
    in_flight_count: 2,
    stuck_count: 0,
    browser_tabs_active: 3,
    browser_stuck_count: 0,
    latest_dual_probe: {
      probed_at: new Date().toISOString(),
      local_ok: 1,
      local_ms: 14,
      tailscale_ok: 1,
      tailscale_ms: 48,
      diagnosis: 'HEALTHY (LOCAL + TUNNEL)',
      error_detail: null,
    },
    multi_ai_oee_24h: [
      { platform: 'Gemini Web (MCP)', total_calls: 184, ok_calls: 182, err_calls: 2, in_flight: 1, success_rate_pct: 98.9, avg_ms: 312 },
      { platform: 'Gemini CLI', total_calls: 146, ok_calls: 143, err_calls: 3, in_flight: 1, success_rate_pct: 97.9, avg_ms: 245 },
      { platform: 'Codex Verifier', total_calls: 92, ok_calls: 91, err_calls: 1, in_flight: 0, success_rate_pct: 98.9, avg_ms: 418 },
      { platform: 'Antigravity Studio', total_calls: 64, ok_calls: 61, err_calls: 3, in_flight: 0, success_rate_pct: 95.3, avg_ms: 520 },
      { platform: 'Kilo Orchestrator', total_calls: 39, ok_calls: 37, err_calls: 2, in_flight: 0, success_rate_pct: 94.9, avg_ms: 386 },
    ],
    recent_incidents: [
      {
        incident_id: 'INC-SIM-20261219-01',
        captured_at: '2026-12-19T06:42:10Z',
        reason: 'API Rate-Limit Spike (HTTP 429)',
        filename: 'sim_rate_limit_429_trace.json',
        size_kb: 42,
        detail: 'Tự động chuyển luồng dự phòng sang Pool #2 sau 1.2 giây, 0 tác vụ thất bại.',
      },
      {
        incident_id: 'INC-SIM-20261218-04',
        captured_at: '2026-12-18T21:18:04Z',
        reason: 'File Lock Timeout Warning',
        filename: 'sim_lock_timeout_guard.json',
        size_kb: 28,
        detail: 'Phiên Codex Verifier giữ khóa schema.sql quá 90s; hệ thống đã tự thu hồi lease.',
      },
      {
        incident_id: 'INC-SIM-20261218-02',
        captured_at: '2026-12-18T14:05:33Z',
        reason: 'Webhook Tunnel Reconnect',
        filename: 'sim_tunnel_reconnect.json',
        size_kb: 19,
        detail: 'Mạng Tailscale gián đoạn 4.5s; hàng đợi retry tự đồng bộ lại hoàn tất.',
      },
    ],
    timestamp_utc: new Date().toISOString(),
  };
}

export const SIMULATED_UPTIME_ENDPOINTS: readonly SimulatedUptimeEndpoint[] = [
  { name: 'API Gateway (:8001)', ok: true, latency: '14ms', httpStatus: 200 },
  { name: 'Control Center (:3000)', ok: true, latency: '9ms', httpStatus: 200 },
  { name: 'Workspace Agent (:8791)', ok: true, latency: '21ms', httpStatus: 200 },
  { name: 'SQLite Core DB (WAL)', ok: true, latency: '4ms', httpStatus: 200 },
  { name: 'MCP Tool Router', ok: true, latency: '18ms', httpStatus: 200 },
  { name: 'Webhook Relay (Cloud)', ok: false, latency: '842ms', httpStatus: 503 },
] as const;

export const SIMULATED_WIRE_LOG: readonly WireLogEntry[] = [
  { ts_vn: '14:42:18', client_platform: 'Kilo', method: 'POST', path: '/mcp/tools/call', tool_name: 'record_verification', stage: 'COMPLETED', http_status: 200, latency_ms: 42, action_summary: 'KILO_EXEC ký biên lai GP-07 WRK-Q0-AUTH-001 → VERIFIED' },
  { ts_vn: '14:41:55', client_platform: 'Gemini', method: 'GET', path: '/api/v1/assets/catalog', tool_name: 'asset_audit_read', stage: 'COMPLETED', http_status: 200, latency_ms: 28, action_summary: 'Đối soát 2.115 tài sản cấu hình (chỉ đọc)' },
  { ts_vn: '14:41:12', client_platform: 'Codex', method: 'POST', path: '/mcp/tools/call', tool_name: 'qa_verify_receipt', stage: 'COMPLETED', http_status: 200, latency_ms: 118, action_summary: 'Ký biên lai kiểm định độc lập cho WRK-B09-SYNC' },
  { ts_vn: '14:40:47', client_platform: 'Antigravity', method: 'POST', path: '/health/file-lock/acquire', tool_name: 'file_lock_acquire', stage: 'COMPLETED', http_status: 200, latency_ms: 11, action_summary: 'Cấp khóa độc quyền cho src/modules/M16SelfHealthContract.tsx' },
  { ts_vn: '14:39:21', client_platform: 'Kilo', method: 'POST', path: '/api/v1/router/dispatch', tool_name: 'model_route_select', stage: 'FALLBACK', http_status: 429, latency_ms: 614, action_summary: 'Chạm hạn mức Pool #1 → tự chuyển sang Pool #2 (Gemini Flash)' },
  { ts_vn: '14:38:09', client_platform: 'GPT', method: 'GET', path: '/traces/recent', tool_name: 'trace_stream_query', stage: 'COMPLETED', http_status: 200, latency_ms: 19, action_summary: 'Đọc 50 bản ghi truy vết thực thi gần nhất' },
  { ts_vn: '14:36:54', client_platform: 'Gemini', method: 'POST', path: '/api/hygiene/scan', tool_name: 'quarantine_hygiene_scan', stage: 'COMPLETED', http_status: 200, latency_ms: 204, action_summary: 'Quét 45 tài liệu vận hành · phát hiện 3 tệp chưa đăng ký' },
  { ts_vn: '14:35:30', client_platform: 'Codex', method: 'POST', path: '/mcp/tools/call', tool_name: 'ast_dependency_check', stage: 'COMPLETED', http_status: 200, latency_ms: 165, action_summary: 'Kiểm tra phụ thuộc vòng trên 10 mô-đun lõi (0 vòng lặp mới)' },
  { ts_vn: '14:33:14', client_platform: 'OpenClaw', method: 'POST', path: '/a2a/tasks/dispatch', tool_name: 'agent_task_handoff', stage: 'COMPLETED', http_status: 200, latency_ms: 74, action_summary: 'Chuyển giao tác vụ kiểm thử tự động sang QA Verifier' },
  { ts_vn: '14:31:02', client_platform: 'Antigravity', method: 'POST', path: '/health/file-lock/release', tool_name: 'file_lock_release', stage: 'COMPLETED', http_status: 200, latency_ms: 9, action_summary: 'Giải phóng khóa tệp config/routing_pools.yaml sau khi lưu xong' },
] as const;

export function createSimulatedShiftBoard(): ShiftBoardResponse {
  return {
    status: 'OK',
    source_of_truth: 'SIMULATED_CLOUD_PREVIEW',
    counts: {
      open_verifier_queue: 3,
      hold_pending: 2,
      done: 48,
      verified: 41,
      accepted: 36,
    },
    active_locks_count: 3,
    active_locks: [
      {
        file_path: 'src/modules/M16SelfHealthContract.tsx',
        owner_actor_id: 'ANTIGRAVITY_EXEC',
        owner_chat_id: 'AI-CHAT-785',
        work_id: 'WRK-Q0-AUTH-001',
        locked_at: '2026-12-19T07:38:00Z',
      },
      {
        file_path: '07_deploy_and_ops/gateway_router.py',
        owner_actor_id: 'GEMINI_EXEC',
        owner_chat_id: 'session-ops-net-04',
        work_id: 'WRK-OPS-ROUTE-014',
        locked_at: '2026-12-19T07:41:20Z',
      },
      {
        file_path: '03_capabilities_and_assets/asset_manifest.json',
        owner_actor_id: 'CODEX_VERIFIER',
        owner_chat_id: 'session-qa-audit-02',
        work_id: 'WRK-B09-MANIFEST-08',
        locked_at: '2026-12-19T07:43:05Z',
      },
    ],
    work_items_count: 4,
    work_items: [
      {
        work_id: 'WRK-Q0-AUTH-001',
        title: 'Chuẩn hóa nhãn quốc tế & dữ liệu mô phỏng Giám sát Sức khỏe',
        agent_id: 'ANTIGRAVITY_EXEC',
        chat_binding: 'agy-studio-ws01',
        status: 'IN_PROGRESS',
        verifier_status: 'PENDING',
        progress_pct: 82,
        fault_flag: false,
        fault_reason: '',
        blocker: '',
        next_action: 'Hoàn tất kiểm thử giao diện và gửi QA độc lập',
        blocker_or_next: 'Hoàn tất kiểm thử giao diện',
        updated_at_utc: '2026-12-19T07:44:00Z',
        canonical_state: 'IN_PROCESS',
        acceptance_state: null,
        decision_bucket: 'ACTIVE',
        age_seconds: 240,
        age_label: '4m',
        is_stale: false,
        needs_ron: false,
        owner_health: 'HEALTHY',
        has_owner: true,
        has_chat_binding: true,
        checkpoint_label: 'UI-POLISH',
        active_locks: [{ file_path: 'src/modules/M16SelfHealthContract.tsx', owner_chat_id: 'session-ui-sre-01' }],
        updated_vn: '14:44',
      },
      {
        work_id: 'WRK-OPS-ROUTE-014',
        title: 'Tối ưu cân bằng tải 43 mô hình AI khi chạm giới hạn quota',
        agent_id: 'GEMINI_EXEC',
        chat_binding: 'gemini-cli-pool02',
        status: 'IN_PROGRESS',
        verifier_status: 'PENDING',
        progress_pct: 64,
        fault_flag: false,
        fault_reason: '',
        blocker: '',
        next_action: 'Đo độ trễ P95 trên Pool dự phòng',
        blocker_or_next: 'Đo độ trễ P95',
        updated_at_utc: '2026-12-19T07:42:00Z',
        canonical_state: 'IN_PROCESS',
        acceptance_state: null,
        decision_bucket: 'ACTIVE',
        age_seconds: 360,
        age_label: '6m',
        is_stale: false,
        needs_ron: false,
        owner_health: 'HEALTHY',
        has_owner: true,
        has_chat_binding: true,
        checkpoint_label: 'LOAD-TEST',
        active_locks: [{ file_path: '07_deploy_and_ops/gateway_router.py', owner_chat_id: 'session-ops-net-04' }],
        updated_vn: '14:42',
      },
      {
        work_id: 'WRK-B09-MANIFEST-08',
        title: 'Kiểm định toàn vẹn SHA-256 cho danh mục tài sản hệ thống',
        agent_id: 'CODEX_VERIFIER',
        chat_binding: 'codex-qa-02',
        status: 'VERIFIED',
        verifier_status: 'PASS',
        progress_pct: 100,
        fault_flag: false,
        fault_reason: '',
        blocker: '',
        next_action: 'Chờ nghiệm thu cuối cùng',
        blocker_or_next: 'Chờ nghiệm thu',
        updated_at_utc: '2026-12-19T07:40:00Z',
        canonical_state: 'VERIFIED',
        acceptance_state: 'PENDING_RON',
        decision_bucket: 'VERIFY',
        age_seconds: 480,
        age_label: '8m',
        is_stale: false,
        needs_ron: true,
        owner_health: 'HEALTHY',
        has_owner: true,
        has_chat_binding: true,
        checkpoint_label: 'QA-PASSED',
        active_locks: [{ file_path: '03_capabilities_and_assets/asset_manifest.json', owner_chat_id: 'session-qa-audit-02' }],
        updated_vn: '14:40',
      },
      {
        work_id: 'WRK-SEC-RELAY-003',
        title: 'Khắc phục lỗi 503 trên Webhook Relay dự phòng',
        agent_id: 'KILO_ORCHESTRATOR',
        chat_binding: 'kilo-ops-03',
        status: 'BLOCKED',
        verifier_status: 'WAITING',
        progress_pct: 35,
        fault_flag: true,
        fault_reason: 'Upstream timeout 842ms',
        blocker: 'Đang chờ cấp lại chứng chỉ TLS cho relay cloud',
        next_action: 'Gia hạn chứng chỉ và chạy lại kiểm thử chủ động',
        blocker_or_next: 'Gia hạn TLS relay',
        updated_at_utc: '2026-12-19T07:15:00Z',
        canonical_state: 'BLOCKED',
        acceptance_state: null,
        decision_bucket: 'BLOCKED',
        age_seconds: 1980,
        age_label: '33m',
        is_stale: true,
        needs_ron: true,
        owner_health: 'DEGRADED',
        has_owner: true,
        has_chat_binding: true,
        checkpoint_label: 'WAITING-TLS',
        active_locks: [],
        updated_vn: '14:15',
      },
    ],
    timestamp_utc: new Date().toISOString(),
  };
}

export function createSimulatedMcpFleet(): {
  fleet: McpFleetRadarResponse;
  sync: BridgeSyncStatusResponse;
} {
  return {
    fleet: {
      ok: true,
      schema: 'MCP_GATEWAY_V1 (SIMULATED)',
      generated_at_utc: new Date().toISOString(),
      host_workspace: {
        git_branch: 'main',
        git_head: 'a4f8c21e',
        workspace_id: 'WS-RONSHO-CORE',
      },
      active_sessions_count: 4,
      active_sessions: [
        {
          session_key: 'mcp-agy-01',
          actor_id: 'ANTIGRAVITY_EXEC',
          platform: 'Antigravity Studio',
          chat_instance_id: 'ws-ui-01',
          chat_name: 'Chuẩn hóa giao diện Giám sát Sức khỏe & SRE',
          git_branch: 'main',
          git_head: 'a4f8c21e',
          work_id: 'WRK-Q0-AUTH-001',
          scope_paths: ['src/modules/M16SelfHealthContract.tsx', 'src/data/moduleTaxonomy.ts'],
          heartbeat_at_utc: new Date(Date.now() - 18_000).toISOString(),
        },
        {
          session_key: 'mcp-gemini-02',
          actor_id: 'GEMINI_EXEC',
          platform: 'Gemini CLI',
          chat_instance_id: 'ws-ops-04',
          chat_name: 'Tối ưu cân bằng tải 43 mô hình AI',
          git_branch: 'feat/router-pool',
          git_head: '9c12d07b',
          work_id: 'WRK-OPS-ROUTE-014',
          scope_paths: ['07_deploy_and_ops/gateway_router.py'],
          heartbeat_at_utc: new Date(Date.now() - 42_000).toISOString(),
        },
        {
          session_key: 'mcp-codex-03',
          actor_id: 'CODEX_VERIFIER',
          platform: 'Codex QA',
          chat_instance_id: 'ws-qa-02',
          chat_name: 'Kiểm định độc lập danh mục tài sản & chữ ký SHA-256',
          git_branch: 'main',
          git_head: 'a4f8c21e',
          work_id: 'WRK-B09-MANIFEST-08',
          scope_paths: ['03_capabilities_and_assets/asset_manifest.json'],
          heartbeat_at_utc: new Date(Date.now() - 65_000).toISOString(),
        },
        {
          session_key: 'mcp-kilo-04',
          actor_id: 'KILO_ORCHESTRATOR',
          platform: 'Kilo CLI',
          chat_instance_id: 'ws-ops-03',
          chat_name: 'Chẩn đoán lỗi 503 Webhook Relay',
          git_branch: 'fix/relay-tls',
          git_head: '7e09b13a',
          work_id: 'WRK-SEC-RELAY-003',
          scope_paths: ['07_deploy_and_ops/relay_health.py'],
          heartbeat_at_utc: new Date(Date.now() - 95_000).toISOString(),
        },
      ],
      inflight_count: 2,
      active_locks_count: 3,
      blocking_items: [
        {
          kind: 'FILE_LOCK',
          actor: 'ANTIGRAVITY_EXEC',
          path: 'src/modules/M16SelfHealthContract.tsx',
          work_id: 'WRK-Q0-AUTH-001',
        },
      ],
      worktree_pool: [
        { slot_id: 'WT-01', status: 'ACTIVE · main', branch_name: 'main', owner_work_id: 'WRK-Q0-AUTH-001' },
        { slot_id: 'WT-02', status: 'ACTIVE · router-pool', branch_name: 'feat/router-pool', owner_work_id: 'WRK-OPS-ROUTE-014' },
        { slot_id: 'WT-03', status: 'FREE' },
        { slot_id: 'WT-04', status: 'FREE' },
      ],
      capacity: {
        pressure_level: 'LOW',
        safe_concurrent_read_sessions: 25,
        safe_concurrent_isolated_write_sessions: 6,
        sqlite_writer_model: 'SQLite WAL Serialized',
        safe_to_reload_bridge: false,
      },
    },
    sync: {
      status: 'SYNCED',
      gate: 'QA_FAIL_CLOSED',
      service: 'RON-MCP-Gateway-8001',
      last_receipt: {
        status: 'VERIFIED',
        deployed_at_utc: new Date(Date.now() - 25 * 60_000).toISOString(),
        requested_by: 'GEMINI_EXEC',
        files_count: 7,
        gp07_proofs: [{ work_id: 'WRK-B09-MANIFEST-08', verification_id: 'QA-REC-20261219-08' }],
      },
    },
  };
}

export function createSimulatedCircuitProbe(runDeltaMs = 0): SimulatedCircuitProbePayload {
  const probeMs = 148 + runDeltaMs;
  return {
    ok: true,
    probed_at_ict: nowVietnamTimestamp(),
    probe_ms: probeMs,
    automation: {
      total: 8,
      counts: { PASS_LIVE: 6, WARN_PARTIAL: 1, THEATER_DEAD: 1 },
      ports_live: { '3000': true, '8001': true, '8791': true },
      windows_tasks_ready: 5,
      windows_tasks_disabled: 1,
      items: [
        {
          route_code: 'AUTO-01',
          name_vi: 'Đồng bộ Trạng thái Công việc → Cơ sở dữ liệu Lõi',
          owner_block: 'B07',
          trigger_code: 'EVENT',
          lifecycle_state: 'ACTIVE',
          block_chain: ['B02', 'B03', 'B07'],
          entrypoint: 'gateway/work_sync.py',
          verdict: 'PASS_LIVE',
          reason: 'Phản hồi 24ms · ghi nhận bản ghi hợp lệ',
        },
        {
          route_code: 'AUTO-02',
          name_vi: 'Kiểm định Chất lượng Độc lập sau khi Hoàn tất tác vụ',
          owner_block: 'B08',
          trigger_code: 'HOOK',
          lifecycle_state: 'ACTIVE',
          block_chain: ['B06', 'B08', 'B07'],
          entrypoint: 'verifier/independent_qa.py',
          verdict: 'PASS_LIVE',
          reason: 'Đã phát hành 41 biên lai kiểm định chéo',
        },
        {
          route_code: 'AUTO-03',
          name_vi: 'Cấp & Thu hồi Khóa Tệp Độc quyền (File Lock Lease)',
          owner_block: 'B03',
          trigger_code: 'API',
          lifecycle_state: 'ACTIVE',
          block_chain: ['B02', 'B03', 'B07'],
          entrypoint: 'firewall/file_lock_guard.py',
          verdict: 'PASS_LIVE',
          reason: '3 khóa đang hoạt động · 0 xung đột ghi đè',
        },
        {
          route_code: 'AUTO-04',
          name_vi: 'Quét Dọn dẹp & Cách ly Tài sản Định kỳ',
          owner_block: 'B09',
          trigger_code: 'CRON',
          lifecycle_state: 'ACTIVE',
          block_chain: ['B09', 'B07', 'B10'],
          entrypoint: 'hygiene/asset_auditor.py',
          verdict: 'PASS_LIVE',
          reason: 'Quét 2.115 tài sản trong 1.8 giây',
        },
        {
          route_code: 'AUTO-05',
          name_vi: 'Khởi tạo Ngữ cảnh & Hồ sơ Phiên AI mới',
          owner_block: 'B01',
          trigger_code: 'HOOK',
          lifecycle_state: 'ACTIVE',
          block_chain: ['B01', 'B04', 'B07'],
          entrypoint: 'bootstrap/session_loader.py',
          verdict: 'PASS_LIVE',
          reason: 'Nạp ngữ cảnh thành công < 120ms',
        },
        {
          route_code: 'AUTO-06',
          name_vi: 'Giám sát Luồng Thực thi & Cảnh báo Bất thường',
          owner_block: 'B10',
          trigger_code: 'STREAM',
          lifecycle_state: 'ACTIVE',
          block_chain: ['B04', 'B10', 'B07'],
          entrypoint: 'supervisor/trace_monitor.py',
          verdict: 'PASS_LIVE',
          reason: 'Stream SSE ổn định · 0 tác vụ bị treo',
        },
        {
          route_code: 'AUTO-07',
          name_vi: 'Điều phối Dự phòng 43 Mô hình AI (Model Failover)',
          owner_block: 'B05',
          trigger_code: 'API',
          lifecycle_state: 'DEGRADED',
          block_chain: ['B02', 'B05', 'B06'],
          entrypoint: 'router/pool_failover.py',
          verdict: 'WARN_PARTIAL',
          reason: 'Pool #1 gần chạm hạn mức · đang chạy dự phòng trên Pool #2',
        },
        {
          route_code: 'AUTO-08',
          name_vi: 'Đẩy Báo cáo Tự động qua Webhook Relay Cloud',
          owner_block: 'B10',
          trigger_code: 'CRON',
          lifecycle_state: 'DISABLED',
          block_chain: ['B10', 'B02'],
          entrypoint: 'ops/webhook_relay_job.py',
          verdict: 'THEATER_DEAD',
          reason: 'Endpoint trả về HTTP 503 · tác vụ lịch đang tắt',
        },
      ],
    },
    core_chain: {
      chain_verdict: 'PASS_LIVE',
      b07_db_ok: true,
      b07_db_error: '',
      links_total: 9,
      links_pass: 8,
      links_broken: 1,
      links: [
        { src: 'B01', dst: 'B02', verdict: 'PASS_LIVE', reason: 'Nạp ngữ cảnh sang Cổng API thông suốt (12ms)' },
        { src: 'B02', dst: 'B03', verdict: 'PASS_LIVE', reason: 'Kiểm tra khóa tệp & tường lửa quy trình đạt' },
        { src: 'B03', dst: 'B04', verdict: 'PASS_LIVE', reason: 'Bộ đệm phiên hoạt động đồng bộ' },
        { src: 'B04', dst: 'B05', verdict: 'PASS_LIVE', reason: 'Điều phối thực thi công cụ ổn định' },
        { src: 'B05', dst: 'B06', verdict: 'WARN_PARTIAL', reason: 'Độ trễ chuyển giao tác vụ tăng nhẹ (390ms)' },
        { src: 'B06', dst: 'B07', verdict: 'PASS_LIVE', reason: 'Ghi nhật ký trạng thái vào SQLite WAL đạt' },
        { src: 'B07', dst: 'B08', verdict: 'PASS_LIVE', reason: 'Luồng đối soát kiểm định QA đọc dữ liệu sạch' },
        { src: 'B08', dst: 'B09', verdict: 'PASS_LIVE', reason: 'Cập nhật chứng chỉ tài sản vào kho quản trị đạt' },
        { src: 'B09', dst: 'B10', verdict: 'PASS_LIVE', reason: 'Giám sát đầu-cuối xác nhận đồng bộ hoàn tất' },
      ],
    },
    core_files: {
      cores_total: 10,
      cores_pass: 8,
      cores_fail: 0,
      cores_drift: 2,
      files_checked: 34,
      file_counts: { PASS_LIVE: 31, DRIFT_WARN: 3, FAIL_BROKEN: 0 },
      orphans_total: 2,
      cores: [
        {
          block_id: 'B07',
          dir: '05_data_and_state/b07_db_backplane',
          verdict: 'PASS_LIVE',
          facade_entry: 'facade.py',
          facade_ok: true,
          facade_error: '',
          files_total: 5,
          files_fail: 0,
          files_drift: 0,
          orphans: [],
          files: [
            { file: 'facade.py', loc: 184, verdict: 'PASS_LIVE', reason: 'Cổng truy vấn SQLite WAL chuẩn hóa' },
            { file: 'schema_migrations.py', loc: 212, verdict: 'PASS_LIVE', reason: 'Khớp phiên bản lược đồ dữ liệu mới nhất' },
            { file: 'transaction_guard.py', loc: 146, verdict: 'PASS_LIVE', reason: 'Đảm bảo ghi tuần tự an toàn đa phiên' },
            { file: 'snapshot_exporter.py', loc: 198, verdict: 'PASS_LIVE', reason: 'Xuất bản chụp kiểm toán hợp lệ' },
            { file: 'integrity_hash.py', loc: 112, verdict: 'PASS_LIVE', reason: 'Kiểm tra SHA-256 thông qua 100%' },
          ],
        },
        {
          block_id: 'B01',
          dir: '00_control_plane/b01_bootstrap',
          verdict: 'PASS_LIVE',
          facade_ok: true,
          facade_error: '',
          files_total: 3,
          files_fail: 0,
          files_drift: 0,
          orphans: [],
          files: [
            { file: 'session_loader.py', loc: 162, verdict: 'PASS_LIVE', reason: 'Khởi tạo hồ sơ phiên chuẩn' },
            { file: 'persona_registry.py', loc: 140, verdict: 'PASS_LIVE', reason: 'Nạp cấu hình vai trò hợp lệ' },
            { file: 'context_packer.py', loc: 190, verdict: 'PASS_LIVE', reason: 'Đóng gói ngữ cảnh dưới ngưỡng token' },
          ],
        },
        {
          block_id: 'B02',
          dir: '07_deploy_and_ops/b02_gateway',
          verdict: 'PASS_LIVE',
          facade_ok: true,
          facade_error: '',
          files_total: 4,
          files_fail: 0,
          files_drift: 0,
          orphans: [],
          files: [
            { file: 'mcp_router.py', loc: 245, verdict: 'PASS_LIVE', reason: 'Định tuyến cổng MCP ổn định' },
            { file: 'auth_middleware.py', loc: 138, verdict: 'PASS_LIVE', reason: 'Kiểm tra phân quyền đọc/ghi đạt' },
            { file: 'rate_limiter.py', loc: 154, verdict: 'PASS_LIVE', reason: 'Bảo vệ hạn mức yêu cầu hợp lệ' },
            { file: 'wire_logger.py', loc: 121, verdict: 'PASS_LIVE', reason: 'Ghi nhật ký API đầy đủ' },
          ],
        },
        {
          block_id: 'B03',
          dir: '01_governance_and_security/b03_firewall',
          verdict: 'PASS_LIVE',
          facade_ok: true,
          facade_error: '',
          files_total: 3,
          files_fail: 0,
          files_drift: 0,
          orphans: [],
          files: [
            { file: 'file_lock_guard.py', loc: 204, verdict: 'PASS_LIVE', reason: 'Cơ chế khóa tệp độc quyền hoạt động đúng' },
            { file: 'kill_switch.py', loc: 118, verdict: 'PASS_LIVE', reason: 'Chốt ngắt khẩn cấp sẵn sàng' },
            { file: 'authority_gate.py', loc: 175, verdict: 'PASS_LIVE', reason: 'Áp dụng ranh giới phê duyệt chính xác' },
          ],
        },
        {
          block_id: 'B04',
          dir: '04_orchestration/b04_cache',
          verdict: 'PASS_LIVE',
          facade_ok: true,
          facade_error: '',
          files_total: 3,
          files_fail: 0,
          files_drift: 0,
          orphans: [],
          files: [
            { file: 'memory_cache.py', loc: 168, verdict: 'PASS_LIVE', reason: 'Tỷ lệ trúng bộ đệm 91%' },
            { file: 'checkpoint_store.py', loc: 142, verdict: 'PASS_LIVE', reason: 'Khôi phục trạng thái không lỗi' },
            { file: 'ttl_sweeper.py', loc: 96, verdict: 'PASS_LIVE', reason: 'Dọn phiên hết hạn đúng chu kỳ' },
          ],
        },
        {
          block_id: 'B05',
          dir: '03_capabilities_and_assets/b05_execution',
          verdict: 'DRIFT_WARN',
          facade_ok: true,
          facade_error: '',
          files_total: 4,
          files_fail: 0,
          files_drift: 1,
          orphans: ['experimental_pool_probe.py'],
          files: [
            { file: 'tool_sandbox.py', loc: 264, verdict: 'PASS_LIVE', reason: 'Cô lập thực thi công cụ an toàn' },
            { file: 'pool_failover.py', loc: 378, verdict: 'DRIFT_WARN', reason: 'Vượt chuẩn 350 dòng · cần tách bộ chọn pool' },
            { file: 'schema_validator.py', loc: 132, verdict: 'PASS_LIVE', reason: 'Kiểm tra tham số JSON hợp lệ' },
            { file: 'execution_meter.py', loc: 118, verdict: 'PASS_LIVE', reason: 'Đo thời gian thực thi chính xác' },
          ],
        },
        {
          block_id: 'B06',
          dir: '06_ai_agents_and_homes/b06_delegation',
          verdict: 'PASS_LIVE',
          facade_ok: true,
          facade_error: '',
          files_total: 3,
          files_fail: 0,
          files_drift: 0,
          orphans: [],
          files: [
            { file: 'agent_mesh.py', loc: 224, verdict: 'PASS_LIVE', reason: 'Điều phối tác nhân liên kết đạt' },
            { file: 'worktree_pool.py', loc: 186, verdict: 'PASS_LIVE', reason: 'Cấp phát 4 vùng làm việc Git độc lập' },
            { file: 'dlq_handler.py', loc: 135, verdict: 'PASS_LIVE', reason: 'Hàng đợi tác vụ lỗi sẵn sàng thử lại' },
          ],
        },
        {
          block_id: 'B08',
          dir: '06_assurance_and_audit/b08_verifier',
          verdict: 'PASS_LIVE',
          facade_ok: true,
          facade_error: '',
          files_total: 3,
          files_fail: 0,
          files_drift: 0,
          orphans: [],
          files: [
            { file: 'independent_qa.py', loc: 230, verdict: 'PASS_LIVE', reason: 'Kiểm định chéo khác họ mô hình đạt' },
            { file: 'receipt_signer.py', loc: 148, verdict: 'PASS_LIVE', reason: 'Ký biên lai chứng cứ hợp lệ' },
            { file: 'regression_suite.py', loc: 192, verdict: 'PASS_LIVE', reason: 'Tất cả kiểm tra hồi quy đạt chuẩn' },
          ],
        },
        {
          block_id: 'B09',
          dir: '02_digital_and_file_assets/b09_hygiene',
          verdict: 'PASS_LIVE',
          facade_ok: true,
          facade_error: '',
          files_total: 3,
          files_fail: 0,
          files_drift: 0,
          orphans: [],
          files: [
            { file: 'asset_auditor.py', loc: 215, verdict: 'PASS_LIVE', reason: 'Đối soát vị trí & chuẩn hóa miền đạt' },
            { file: 'quarantine_queue.py', loc: 164, verdict: 'PASS_LIVE', reason: 'Phân loại rủi ro dọn dẹp 3 cấp đạt' },
            { file: 'dedup_scanner.py', loc: 141, verdict: 'PASS_LIVE', reason: 'Phát hiện tệp trùng mã băm đạt' },
          ],
        },
        {
          block_id: 'B10',
          dir: '07_deploy_and_ops/b10_supervisor',
          verdict: 'DRIFT_WARN',
          facade_ok: true,
          facade_error: '',
          files_total: 3,
          files_fail: 0,
          files_drift: 2,
          orphans: ['legacy_relay_patch.py'],
          files: [
            { file: 'trace_monitor.py', loc: 210, verdict: 'PASS_LIVE', reason: 'Thu thập truy vết thời gian thực ổn định' },
            { file: 'webhook_relay_job.py', loc: 362, verdict: 'DRIFT_WARN', reason: 'Cần cập nhật cấu hình TLS relay mới' },
            { file: 'alert_dispatcher.py', loc: 155, verdict: 'DRIFT_WARN', reason: 'Thiếu khai báo tuyến dự phòng email' },
          ],
        },
      ],
    },
  };
}

export function createSimulatedCodeTopology(): CodeTopologyPayload {
  return {
    ok: true,
    generated_at_ict: nowVietnamTimestamp(),
    scan_ms: 214,
    summary: {
      nodes_total: 16,
      files_scanned: 142,
      edges_total: 19,
      import_links: 64,
      api_links: 28,
      db_links: 22,
      over_sloc_total: 6,
      cyclic_edges: 1,
    },
    nodes: [
      {
        node_id: 'B07',
        title: 'Core Data & SQLite Backplane',
        group_kind: 'CORE',
        path_hint: '05_data_and_state/',
        status: 'WARNING',
        files_count: 18,
        total_loc: 3820,
        over_sloc_count: 2,
        fan_in: 11,
        fan_out: 2,
        cycles_count: 0,
        api_defs: ['/api/v1/snapshot', '/api/v1/assets/catalog', '/traces/recent'],
        api_calls: [],
        dbs: ['AIOS.db', 'traces.db'],
        tables: ['work_items', 'asset_registry', 'file_locks', 'execution_traces', 'qa_receipts'],
        top_files: [
          { path: '05_data_and_state/aios_store.py', loc: 448, over_sloc: true, fan_in: 9 },
          { path: '05_data_and_state/snapshot_builder.py', loc: 392, over_sloc: true, fan_in: 5 },
          { path: '05_data_and_state/wal_transaction.py', loc: 245, over_sloc: false, fan_in: 7 },
        ],
      },
      {
        node_id: 'B02',
        title: 'API & MCP Gateway',
        group_kind: 'CORE',
        path_hint: '07_deploy_and_ops/gateway/',
        status: 'CRITICAL',
        files_count: 14,
        total_loc: 3290,
        over_sloc_count: 2,
        fan_in: 8,
        fan_out: 6,
        cycles_count: 1,
        api_defs: ['/health/pulse', '/health/shift-board', '/a2a/bridge/fleet_radar', '/mcp/tools/call'],
        api_calls: ['/api/v1/router/dispatch'],
        dbs: ['AIOS.db'],
        tables: ['sessions', 'wire_access_log'],
        top_files: [
          { path: '07_deploy_and_ops/gateway/server_router.py', loc: 486, over_sloc: true, fan_in: 6 },
          { path: '07_deploy_and_ops/gateway/mcp_bridge.py', loc: 412, over_sloc: true, fan_in: 5 },
          { path: '07_deploy_and_ops/gateway/rate_guard.py', loc: 210, over_sloc: false, fan_in: 4 },
        ],
      },
      {
        node_id: 'B03',
        title: 'Security & File Lock Guard',
        group_kind: 'CORE',
        path_hint: '01_governance_and_security/',
        status: 'HEALTHY',
        files_count: 9,
        total_loc: 1740,
        over_sloc_count: 0,
        fan_in: 6,
        fan_out: 3,
        cycles_count: 0,
        api_defs: ['/health/kill-switch', '/health/file-lock/release'],
        api_calls: [],
        dbs: ['AIOS.db'],
        tables: ['file_locks', 'authority_policies'],
        top_files: [
          { path: '01_governance_and_security/file_lock_guard.py', loc: 284, over_sloc: false, fan_in: 5 },
          { path: '01_governance_and_security/kill_switch.py', loc: 162, over_sloc: false, fan_in: 4 },
        ],
      },
      {
        node_id: 'B01',
        title: 'Session Bootstrap & Context',
        group_kind: 'CORE',
        path_hint: '00_control_plane/',
        status: 'HEALTHY',
        files_count: 8,
        total_loc: 1410,
        over_sloc_count: 0,
        fan_in: 3,
        fan_out: 4,
        cycles_count: 0,
        api_defs: ['/control-tower/bootstrap-packet'],
        api_calls: [],
        dbs: ['AIOS.db'],
        tables: ['agent_profiles'],
        top_files: [{ path: '00_control_plane/bootstrap_loader.py', loc: 235, over_sloc: false, fan_in: 3 }],
      },
      {
        node_id: 'B04',
        title: 'Runtime Cache & State Loop',
        group_kind: 'FUNCTIONAL',
        path_hint: '04_orchestration/cache/',
        status: 'HEALTHY',
        files_count: 7,
        total_loc: 1180,
        over_sloc_count: 0,
        fan_in: 4,
        fan_out: 3,
        cycles_count: 0,
        api_defs: [],
        api_calls: [],
        dbs: [],
        tables: [],
        top_files: [{ path: '04_orchestration/cache/session_cache.py', loc: 218, over_sloc: false, fan_in: 4 }],
      },
      {
        node_id: 'B05',
        title: 'Tool Execution & Model Router',
        group_kind: 'FUNCTIONAL',
        path_hint: '03_capabilities_and_assets/',
        status: 'WARNING',
        files_count: 11,
        total_loc: 2420,
        over_sloc_count: 1,
        fan_in: 5,
        fan_out: 5,
        cycles_count: 1,
        api_defs: ['/api/v1/workspace/capabilities', '/api/v1/workspace/tools/test'],
        api_calls: ['/mcp/tools/call'],
        dbs: ['AIOS.db'],
        tables: ['tool_registry', 'skill_registry'],
        top_files: [
          { path: '03_capabilities_and_assets/pool_failover.py', loc: 378, over_sloc: true, fan_in: 4 },
          { path: '03_capabilities_and_assets/tool_sandbox.py', loc: 264, over_sloc: false, fan_in: 5 },
        ],
      },
      {
        node_id: 'B06',
        title: 'Agent Mesh & Task Delegation',
        group_kind: 'FUNCTIONAL',
        path_hint: '06_ai_agents_and_homes/',
        status: 'HEALTHY',
        files_count: 10,
        total_loc: 1960,
        over_sloc_count: 0,
        fan_in: 4,
        fan_out: 4,
        cycles_count: 0,
        api_defs: ['/a2a/tasks/dispatch', '/a2a/dlq/retry'],
        api_calls: ['/health/shift-board'],
        dbs: ['AIOS.db'],
        tables: ['agent_cards', 'a2a_dlq'],
        top_files: [{ path: '06_ai_agents_and_homes/agent_mesh.py', loc: 276, over_sloc: false, fan_in: 4 }],
      },
      {
        node_id: 'B08',
        title: 'Independent QA & Verification',
        group_kind: 'SUPERVISOR',
        path_hint: '06_assurance_and_audit/',
        status: 'HEALTHY',
        files_count: 8,
        total_loc: 1590,
        over_sloc_count: 0,
        fan_in: 3,
        fan_out: 3,
        cycles_count: 0,
        api_defs: ['/api/canary/10-core'],
        api_calls: [],
        dbs: ['AIOS.db'],
        tables: ['qa_receipts'],
        top_files: [{ path: '06_assurance_and_audit/independent_qa.py', loc: 254, over_sloc: false, fan_in: 3 }],
      },
      {
        node_id: 'B09',
        title: 'Asset Governance & Hygiene',
        group_kind: 'FUNCTIONAL',
        path_hint: '02_digital_and_file_assets/',
        status: 'HEALTHY',
        files_count: 9,
        total_loc: 1850,
        over_sloc_count: 0,
        fan_in: 3,
        fan_out: 3,
        cycles_count: 0,
        api_defs: ['/api/bin/status', '/api/bin/hygiene/scan'],
        api_calls: [],
        dbs: ['AIOS.db'],
        tables: ['asset_registry', 'quarantine_proposals'],
        top_files: [{ path: '02_digital_and_file_assets/asset_auditor.py', loc: 268, over_sloc: false, fan_in: 3 }],
      },
      {
        node_id: 'B10',
        title: 'Live Trace & E2E Supervisor',
        group_kind: 'SUPERVISOR',
        path_hint: '07_deploy_and_ops/supervisor/',
        status: 'WARNING',
        files_count: 9,
        total_loc: 2040,
        over_sloc_count: 1,
        fan_in: 4,
        fan_out: 4,
        cycles_count: 0,
        api_defs: ['/traces/stream', '/api/system/automation-control'],
        api_calls: ['/health/pulse'],
        dbs: ['traces.db'],
        tables: ['execution_traces', 'incident_snapshots'],
        top_files: [
          { path: '07_deploy_and_ops/supervisor/webhook_relay_job.py', loc: 362, over_sloc: true, fan_in: 2 },
          { path: '07_deploy_and_ops/supervisor/trace_monitor.py', loc: 242, over_sloc: false, fan_in: 4 },
        ],
      },
      {
        node_id: 'P01',
        title: 'MCP Cloud Bridge',
        group_kind: 'SURFACE',
        path_hint: 'services/mcp_cloud/',
        status: 'HEALTHY',
        files_count: 6,
        total_loc: 940,
        over_sloc_count: 0,
        fan_in: 1,
        fan_out: 3,
        cycles_count: 0,
        api_defs: ['/mcp/sse'],
        api_calls: ['/mcp/tools/call'],
        dbs: [],
        tables: [],
        top_files: [{ path: 'services/mcp_cloud/sse_gateway.py', loc: 215, over_sloc: false, fan_in: 1 }],
      },
      {
        node_id: 'P02',
        title: 'Control Center Web UI',
        group_kind: 'SURFACE',
        path_hint: 'src/modules/',
        status: 'HEALTHY',
        files_count: 15,
        total_loc: 4120,
        over_sloc_count: 0,
        fan_in: 1,
        fan_out: 6,
        cycles_count: 0,
        api_defs: [],
        api_calls: ['/health/pulse', '/api/v1/assets/catalog', '/traces/recent'],
        dbs: [],
        tables: [],
        top_files: [
          { path: 'src/modules/M09AssetControl.tsx', loc: 340, over_sloc: false, fan_in: 2 },
          { path: 'src/modules/M16SelfHealthContract.tsx', loc: 250, over_sloc: false, fan_in: 2 },
        ],
      },
      {
        node_id: 'P03',
        title: 'AI Workspace Studio',
        group_kind: 'SURFACE',
        path_hint: 'src/components/studio/',
        status: 'HEALTHY',
        files_count: 7,
        total_loc: 1620,
        over_sloc_count: 0,
        fan_in: 1,
        fan_out: 3,
        cycles_count: 0,
        api_defs: [],
        api_calls: ['/api/v1/workspace/capabilities'],
        dbs: [],
        tables: [],
        top_files: [{ path: 'src/components/studio/VisualRoutingStudio43.tsx', loc: 288, over_sloc: false, fan_in: 1 }],
      },
      {
        node_id: 'P04',
        title: 'Knowledge Mining Service',
        group_kind: 'SURFACE',
        path_hint: 'services/knowledge_mining/',
        status: 'HEALTHY',
        files_count: 5,
        total_loc: 980,
        over_sloc_count: 0,
        fan_in: 1,
        fan_out: 2,
        cycles_count: 0,
        api_defs: ['/api/chat-truth/chessboard'],
        api_calls: [],
        dbs: ['gpt_search.db'],
        tables: ['semantic_entities', 'knowledge_events'],
        top_files: [{ path: 'services/knowledge_mining/indexer.py', loc: 264, over_sloc: false, fan_in: 1 }],
      },
      {
        node_id: 'P05',
        title: 'Runtime & Cron Workers',
        group_kind: 'SURFACE',
        path_hint: 'services/workers/',
        status: 'HEALTHY',
        files_count: 4,
        total_loc: 710,
        over_sloc_count: 0,
        fan_in: 1,
        fan_out: 2,
        cycles_count: 0,
        api_defs: [],
        api_calls: ['/api/system/automation-control'],
        dbs: [],
        tables: [],
        top_files: [{ path: 'services/workers/scheduler.py', loc: 194, over_sloc: false, fan_in: 1 }],
      },
      {
        node_id: 'P06',
        title: 'Tools & Skills Registry',
        group_kind: 'SURFACE',
        path_hint: 'capabilities/skills/',
        status: 'HEALTHY',
        files_count: 5,
        total_loc: 820,
        over_sloc_count: 0,
        fan_in: 2,
        fan_out: 2,
        cycles_count: 0,
        api_defs: [],
        api_calls: [],
        dbs: [],
        tables: [],
        top_files: [{ path: 'capabilities/skills/registry_loader.py', loc: 188, over_sloc: false, fan_in: 2 }],
      },
    ],
    edges: [
      {
        src: 'B02',
        dst: 'B07',
        weight: 12,
        kinds: { IMPORT: 5, API: 2, DB: 5 },
        is_cyclic: false,
        links: [
          { from: 'B02', to: 'B07', src_file: 'gateway/server_router.py', dst_file: 'aios_store.py', symbol: 'get_shift_board()', kind: 'DB' },
          { from: 'B02', to: 'B07', src_file: 'gateway/wire_logger.py', dst_file: 'wal_transaction.py', symbol: 'append_wire_log()', kind: 'IMPORT' },
        ],
      },
      {
        src: 'B03',
        dst: 'B07',
        weight: 8,
        kinds: { IMPORT: 4, API: 0, DB: 4 },
        is_cyclic: false,
        links: [
          { from: 'B03', to: 'B07', src_file: 'file_lock_guard.py', dst_file: 'aios_store.py', symbol: 'acquire_exclusive_lock()', kind: 'DB' },
        ],
      },
      {
        src: 'B05',
        dst: 'B02',
        weight: 7,
        kinds: { IMPORT: 4, API: 3, DB: 0 },
        is_cyclic: true,
        links: [
          { from: 'B05', to: 'B02', src_file: 'pool_failover.py', dst_file: 'mcp_bridge.py', symbol: 'dispatch_fallback_route()', kind: 'API' },
          { from: 'B02', to: 'B05', src_file: 'mcp_bridge.py', dst_file: 'tool_sandbox.py', symbol: 'invoke_registered_tool()', kind: 'IMPORT' },
        ],
      },
      {
        src: 'B06',
        dst: 'B07',
        weight: 9,
        kinds: { IMPORT: 5, API: 1, DB: 3 },
        is_cyclic: false,
        links: [
          { from: 'B06', to: 'B07', src_file: 'agent_mesh.py', dst_file: 'aios_store.py', symbol: 'enqueue_dlq_task()', kind: 'DB' },
        ],
      },
      {
        src: 'B08',
        dst: 'B07',
        weight: 6,
        kinds: { IMPORT: 3, API: 0, DB: 3 },
        is_cyclic: false,
        links: [
          { from: 'B08', to: 'B07', src_file: 'independent_qa.py', dst_file: 'aios_store.py', symbol: 'record_qa_receipt()', kind: 'DB' },
        ],
      },
      {
        src: 'B09',
        dst: 'B07',
        weight: 7,
        kinds: { IMPORT: 4, API: 0, DB: 3 },
        is_cyclic: false,
        links: [
          { from: 'B09', to: 'B07', src_file: 'asset_auditor.py', dst_file: 'aios_store.py', symbol: 'sync_asset_manifest()', kind: 'DB' },
        ],
      },
      {
        src: 'B10',
        dst: 'B07',
        weight: 8,
        kinds: { IMPORT: 4, API: 1, DB: 3 },
        is_cyclic: false,
        links: [
          { from: 'B10', to: 'B07', src_file: 'trace_monitor.py', dst_file: 'aios_store.py', symbol: 'stream_execution_traces()', kind: 'DB' },
        ],
      },
      {
        src: 'B01',
        dst: 'B04',
        weight: 5,
        kinds: { IMPORT: 5, API: 0, DB: 0 },
        is_cyclic: false,
        links: [
          { from: 'B01', to: 'B04', src_file: 'bootstrap_loader.py', dst_file: 'session_cache.py', symbol: 'warm_context_cache()', kind: 'IMPORT' },
        ],
      },
      {
        src: 'B02',
        dst: 'B03',
        weight: 6,
        kinds: { IMPORT: 6, API: 0, DB: 0 },
        is_cyclic: false,
        links: [
          { from: 'B02', to: 'B03', src_file: 'server_router.py', dst_file: 'kill_switch.py', symbol: 'assert_not_locked()', kind: 'IMPORT' },
        ],
      },
      {
        src: 'B06',
        dst: 'B08',
        weight: 4,
        kinds: { IMPORT: 3, API: 1, DB: 0 },
        is_cyclic: false,
        links: [
          { from: 'B06', to: 'B08', src_file: 'agent_mesh.py', dst_file: 'independent_qa.py', symbol: 'request_cross_verification()', kind: 'API' },
        ],
      },
      {
        src: 'P01',
        dst: 'B02',
        weight: 6,
        kinds: { IMPORT: 1, API: 5, DB: 0 },
        is_cyclic: false,
        links: [
          { from: 'P01', to: 'B02', src_file: 'sse_gateway.py', dst_file: 'mcp_bridge.py', symbol: 'POST /mcp/tools/call', kind: 'API' },
        ],
      },
      {
        src: 'P02',
        dst: 'B02',
        weight: 9,
        kinds: { IMPORT: 0, API: 9, DB: 0 },
        is_cyclic: false,
        links: [
          { from: 'P02', to: 'B02', src_file: 'M16SelfHealthContract.tsx', dst_file: 'server_router.py', symbol: 'GET /health/pulse', kind: 'API' },
          { from: 'P02', to: 'B02', src_file: 'M09AssetControl.tsx', dst_file: 'server_router.py', symbol: 'GET /api/v1/assets/catalog', kind: 'API' },
        ],
      },
      {
        src: 'P02',
        dst: 'B10',
        weight: 5,
        kinds: { IMPORT: 0, API: 5, DB: 0 },
        is_cyclic: false,
        links: [
          { from: 'P02', to: 'B10', src_file: 'M14NativeLiveTrace.tsx', dst_file: 'trace_monitor.py', symbol: 'SSE /traces/stream', kind: 'API' },
        ],
      },
      {
        src: 'P03',
        dst: 'B05',
        weight: 5,
        kinds: { IMPORT: 2, API: 3, DB: 0 },
        is_cyclic: false,
        links: [
          { from: 'P03', to: 'B05', src_file: 'VisualRoutingStudio43.tsx', dst_file: 'pool_failover.py', symbol: 'GET /api/v1/workspace/capabilities', kind: 'API' },
        ],
      },
      {
        src: 'P04',
        dst: 'B07',
        weight: 4,
        kinds: { IMPORT: 1, API: 0, DB: 3 },
        is_cyclic: false,
        links: [
          { from: 'P04', to: 'B07', src_file: 'indexer.py', dst_file: 'aios_store.py', symbol: 'upsert_semantic_event()', kind: 'DB' },
        ],
      },
      {
        src: 'P05',
        dst: 'B10',
        weight: 4,
        kinds: { IMPORT: 2, API: 2, DB: 0 },
        is_cyclic: false,
        links: [
          { from: 'P05', to: 'B10', src_file: 'scheduler.py', dst_file: 'trace_monitor.py', symbol: 'report_worker_heartbeat()', kind: 'API' },
        ],
      },
      {
        src: 'P06',
        dst: 'B05',
        weight: 6,
        kinds: { IMPORT: 6, API: 0, DB: 0 },
        is_cyclic: false,
        links: [
          { from: 'P06', to: 'B05', src_file: 'registry_loader.py', dst_file: 'tool_sandbox.py', symbol: 'load_skill_manifest()', kind: 'IMPORT' },
        ],
      },
      {
        src: 'B09',
        dst: 'B03',
        weight: 3,
        kinds: { IMPORT: 3, API: 0, DB: 0 },
        is_cyclic: false,
        links: [
          { from: 'B09', to: 'B03', src_file: 'quarantine_queue.py', dst_file: 'authority_gate.py', symbol: 'require_human_approval()', kind: 'IMPORT' },
        ],
      },
      {
        src: 'B04',
        dst: 'B07',
        weight: 4,
        kinds: { IMPORT: 3, API: 0, DB: 1 },
        is_cyclic: false,
        links: [
          { from: 'B04', to: 'B07', src_file: 'checkpoint_store.py', dst_file: 'aios_store.py', symbol: 'persist_checkpoint()', kind: 'DB' },
        ],
      },
    ],
  };
}

export function createSimulatedHygieneStatus(): SimulatedHygieneStatusPayload {
  return {
    ok: true,
    bin: {
      name: 'Quarantine & Hygiene',
      title_vi: 'Trung tâm Cách ly & Dọn dẹp Hệ thống',
      title_en: 'Quarantine & System Hygiene Center',
    },
    pipeline: [
      { step_id: 'step_1', order: 1, title_vi: 'Quét tệp ngoài danh mục & thư mục tạm (Sandbox)', enabled: true },
      { step_id: 'step_2', order: 2, title_vi: 'Kiểm tra mã băm SHA-256 & phát hiện bản sao trùng lặp', enabled: true },
      { step_id: 'step_3', order: 3, title_vi: 'Phân loại rủi ro 3 cấp (Thấp / Trung bình / Cao)', enabled: true },
      { step_id: 'step_4', order: 4, title_vi: 'Đưa vào hàng đợi cách ly an toàn (Không xóa tự động)', enabled: true },
      { step_id: 'step_5', order: 5, title_vi: 'Đồng bộ chỉ mục tài liệu & báo cáo kiểm toán', enabled: true },
    ],
    ld_patterns: [
      { pattern_id: 'PAT-01', intent_label: 'Kiểm tra tài sản sai vị trí', action_route: 'M09_ASSETS', repeat_count: 6, status: 'LEARNED' },
      { pattern_id: 'PAT-02', intent_label: 'Xem trạng thái sức khỏe API & Uptime', action_route: 'M16_SELF_HEALTH', repeat_count: 5, status: 'LEARNED' },
      { pattern_id: 'PAT-03', intent_label: 'Tra cứu nhật ký thực thi tác nhân AI', action_route: 'M14_AGENT_LIVE_TRACE', repeat_count: 4, status: 'LEARNED' },
    ],
    docs: {
      total_registered: 42,
      total_actual: 45,
      orphan_docs: [
        '10_sandbox/draft_migration_notes.md',
        '10_sandbox/old_webhook_test.json',
        '08_document_control/unindexed_checklist_v1.md',
      ],
    },
    graph: {
      nodes: [
        { node_id: 'N-01', node_type: 'CORE', title: 'Asset Registry', status: 'ACTIVE' },
        { node_id: 'N-02', node_type: 'POLICY', title: 'Quarantine Policy', status: 'ACTIVE' },
        { node_id: 'N-03', node_type: 'INDEX', title: 'Knowledge Index', status: 'ACTIVE' },
        { node_id: 'N-04', node_type: 'AUDIT', title: 'QA Receipts', status: 'ACTIVE' },
      ],
      edges: [
        { edge_id: 'E-01', source_id: 'N-01', target_id: 'N-02', relation_type: 'AUDITS' },
        { edge_id: 'E-02', source_id: 'N-02', target_id: 'N-04', relation_type: 'LOGS_TO' },
        { edge_id: 'E-03', source_id: 'N-03', target_id: 'N-01', relation_type: 'INDEXES' },
      ],
      rounds: [
        { round_code: 'SYNC-R1', round_label_vi: 'Vòng 1 · Đối soát Tài liệu & Chỉ mục', scope: '45 tệp tài liệu', summary: { registered: 42, orphan: 3 } },
        { round_code: 'SYNC-R2', round_label_vi: 'Vòng 2 · Kiểm tra Trùng lặp Mã băm', scope: '2.115 tài sản', summary: { duplicates: 4, saved_kb: 612 } },
        { round_code: 'SYNC-R3', round_label_vi: 'Vòng 3 · Kiểm tra Tệp tạm Sandbox', scope: '10_sandbox/', summary: { queued: 5, protected: 12 } },
        { round_code: 'SYNC-R4', round_label_vi: 'Vòng 4 · Xác nhận An toàn trước Cách ly', scope: 'Hàng đợi duyệt', summary: { auto_delete: 0, pending_review: 8 } },
      ],
    },
    proposals: [
      { proposal_id: 'CLN-001', asset_path: '10_sandbox/tmp_build_cache_20261210.log', risk_color: 'GREEN', issue_code: 'STALE_TEMP_FILE', quality_score: 96, status: 'READY_TO_ARCHIVE', reason_vi: 'Tệp log tạm quá 9 ngày, không có liên kết tham chiếu' },
      { proposal_id: 'CLN-002', asset_path: '10_sandbox/old_webhook_test.json', risk_color: 'GREEN', issue_code: 'ORPHAN_SANDBOX_FILE', quality_score: 94, status: 'READY_TO_ARCHIVE', reason_vi: 'Tệp thử nghiệm cũ không còn sử dụng trong kiểm thử' },
      { proposal_id: 'CLN-003', asset_path: '02_domains/legacy_export_copy.csv', risk_color: 'GREEN', issue_code: 'DUPLICATE_HASH', quality_score: 92, status: 'READY_TO_ARCHIVE', reason_vi: 'Trùng SHA-256 với bản gốc tại 08_document_control/' },
      { proposal_id: 'CLN-004', asset_path: '10_sandbox/draft_migration_notes.md', risk_color: 'YELLOW', issue_code: 'UNREGISTERED_DOC', quality_score: 78, status: 'NEEDS_REVIEW', reason_vi: 'Tài liệu nháp chưa đăng ký vào sổ quản trị tài sản' },
      { proposal_id: 'CLN-005', asset_path: '08_document_control/unindexed_checklist_v1.md', risk_color: 'YELLOW', issue_code: 'MISSING_INDEX_ENTRY', quality_score: 74, status: 'NEEDS_REVIEW', reason_vi: 'Thiếu siêu dữ liệu phân loại miền' },
      { proposal_id: 'CLN-006', asset_path: '03_capabilities_and_assets/experimental_pool_probe.py', risk_color: 'YELLOW', issue_code: 'UNREGISTERED_SCRIPT', quality_score: 71, status: 'NEEDS_REVIEW', reason_vi: 'Tệp mã nguồn chưa khai báo trong hợp đồng mô-đun' },
      { proposal_id: 'CLN-007', asset_path: '00_control_plane/STAGE_00_CLEARED.json', risk_color: 'RED', issue_code: 'MISPLACED_PROTECTED_ASSET', quality_score: 42, status: 'APPROVAL_REQUIRED', reason_vi: 'Tài sản cấu hình nhạy cảm cần di dời có phê duyệt' },
      { proposal_id: 'CLN-008', asset_path: '07_deploy_and_ops/legacy_relay_patch.py', risk_color: 'RED', issue_code: 'DRIFT_IN_RUNTIME_PATH', quality_score: 38, status: 'APPROVAL_REQUIRED', reason_vi: 'Nằm trong thư mục vận hành lõi, cần kiểm định trước khi tách' },
    ],
    eyes: {
      eyes_closed: false,
      reason: 'SCHEDULED_MONITORING_ACTIVE',
      interval_sec: 20,
    },
    pulses: [
      {
        pulse_id: 'PLS-01',
        status: 'OK',
        summary_vi: 'Chu kỳ kiểm tra vệ sinh hệ thống hoàn tất · 8 đề xuất chờ rà soát',
        created_at_utc: new Date().toISOString(),
      },
    ],
  };
}

export function resolveSimulatedHygieneGuide(rawQuery: string): SimulatedHygieneGuidePayload {
  const q = rawQuery.trim().toLowerCase();
  if (q.includes('khóa') || q.includes('lock') || q.includes('health') || q.includes('sức khỏe') || q.includes('uptime')) {
    return {
      ok: true,
      route: {
        mod: 'M16_SELF_HEALTH',
        code: 'SYS-05',
        title_vi: 'Giám sát Sức khỏe Hệ thống',
        next_vi: 'Mở tab Phiên AI & Khóa Tệp hoặc Độ trễ, Uptime & Hiệu suất',
      },
      ld_pattern: { pattern_id: 'PAT-HEALTH', repeat_count: 5, status: 'MATCHED' },
    };
  }
  if (q.includes('tài sản') || q.includes('asset') || q.includes('sha') || q.includes('vị trí')) {
    return {
      ok: true,
      route: {
        mod: 'M09_ASSETS',
        code: 'SYS-04',
        title_vi: 'Quản trị Tài sản Hệ thống',
        next_vi: 'Kiểm tra biểu đồ quy hoạch vị trí và xuất danh mục hành động',
      },
      ld_pattern: { pattern_id: 'PAT-ASSET', repeat_count: 6, status: 'MATCHED' },
    };
  }
  if (q.includes('trace') || q.includes('nhật ký') || q.includes('log')) {
    return {
      ok: true,
      route: {
        mod: 'M14_AGENT_LIVE_TRACE',
        code: 'SYS-06',
        title_vi: 'Nhật ký Truy vết Trực tiếp',
        next_vi: 'Xem luồng thực thi theo Job, Gantt hoặc bảng chi tiết 14 cột',
      },
      ld_pattern: { pattern_id: 'PAT-TRACE', repeat_count: 4, status: 'MATCHED' },
    };
  }
  if (q.includes('duyệt') || q.includes('công việc') || q.includes('approval')) {
    return {
      ok: true,
      route: {
        mod: 'M03_WORK',
        code: 'SYS-02',
        title_vi: 'Quản lý Công việc & Phê duyệt',
        next_vi: 'Rà soát hàng đợi phê duyệt ưu tiên P0 và biên lai kiểm định',
      },
      ld_pattern: { pattern_id: 'PAT-WORK', repeat_count: 3, status: 'MATCHED' },
    };
  }
  return {
    ok: true,
    route: {
      mod: 'M19_CHAT_TRUTH',
      code: 'PRJ-04',
      title_vi: 'Phân tích Tri thức Hội thoại',
      next_vi: 'Đối chiếu bản đồ chủ đề, kho ý tưởng và phát hiện mâu thuẫn',
    },
    ld_pattern: { pattern_id: 'PAT-KNOWLEDGE', repeat_count: 3, status: 'MATCHED' },
  };
}

export function createSimulatedCanary10Core(runCount = 0): TenCoreCanaryData {
  const jitter = (runCount % 3) * 4;
  return {
    job_id: `CANARY-SIM-${100 + runCount}`,
    title: 'Kiểm tra Sức khỏe 10 Mô-đun Lõi (B01–B10 · Mô phỏng)',
    passed: 9,
    failed: 1,
    total: 10,
    clean_pct: 90,
    finished_at_utc: new Date().toISOString(),
    artifact_sha256_16: 'sim9a4f8c21e07b3',
    steps: [
      { step_no: 1, block_id: 'B01', block_name: 'Session Bootstrap', group: 'CORE', ok: true, status: 'ĐẠT', duration_ms: 42 + jitter, summary_vi: 'Nạp ngữ cảnh phiên và cấu hình vai trò thành công', issue_vi: '' },
      { step_no: 2, block_id: 'B02', block_name: 'API & MCP Gateway', group: 'CORE', ok: true, status: 'ĐẠT', duration_ms: 36 + jitter, summary_vi: 'Định tuyến cổng MCP phản hồi 200 OK', issue_vi: '' },
      { step_no: 3, block_id: 'B03', block_name: 'Security & File Locks', group: 'CORE', ok: true, status: 'ĐẠT', duration_ms: 28 + jitter, summary_vi: 'Cơ chế khóa tệp độc quyền và chốt ngắt sẵn sàng', issue_vi: '' },
      { step_no: 4, block_id: 'B04', block_name: 'Runtime Cache', group: 'FUNCTIONAL', ok: true, status: 'ĐẠT', duration_ms: 19 + jitter, summary_vi: 'Tỷ lệ trúng bộ đệm 91%, không rò rỉ phiên', issue_vi: '' },
      { step_no: 5, block_id: 'B05', block_name: 'Tool Sandbox & Router', group: 'FUNCTIONAL', ok: true, status: 'ĐẠT', duration_ms: 88 + jitter, summary_vi: 'Cô lập công cụ đạt chuẩn, tự chuyển Pool dự phòng', issue_vi: '' },
      { step_no: 6, block_id: 'B06', block_name: 'Agent Mesh & Delegation', group: 'FUNCTIONAL', ok: true, status: 'ĐẠT', duration_ms: 64 + jitter, summary_vi: '4 vùng làm việc Git độc lập hoạt động bình thường', issue_vi: '' },
      { step_no: 7, block_id: 'B07', block_name: 'SQLite Core Backplane', group: 'DATA', ok: true, status: 'ĐẠT', duration_ms: 14 + jitter, summary_vi: 'Chế độ WAL ổn định, 0 khóa chết cơ sở dữ liệu', issue_vi: '' },
      { step_no: 8, block_id: 'B08', block_name: 'Independent QA Verifier', group: 'SUPERVISOR', ok: true, status: 'ĐẠT', duration_ms: 73 + jitter, summary_vi: 'Kiểm định chéo khác họ mô hình xác thực đầy đủ', issue_vi: '' },
      { step_no: 9, block_id: 'B09', block_name: 'Asset Governance', group: 'FUNCTIONAL', ok: true, status: 'ĐẠT', duration_ms: 51 + jitter, summary_vi: 'Đối soát 2.115 tài sản và mã băm SHA-256 hoàn tất', issue_vi: '' },
      { step_no: 10, block_id: 'B10', block_name: 'E2E Supervisor & Relay', group: 'SUPERVISOR', ok: false, status: 'CẢNH BÁO', duration_ms: 842, summary_vi: 'Webhook Relay Cloud trả mã 503 khi gửi cảnh báo', issue_vi: 'Cần gia hạn chứng chỉ TLS cho Webhook Relay Cloud (AUTO-08)' },
    ],
    issues: [
      {
        step_no: 10,
        block_id: 'B10',
        issue_vi: 'Webhook Relay Cloud đang trả HTTP 503 (842ms) — cần gia hạn chứng chỉ TLS và chạy lại kiểm thử.',
      },
    ],
  };
}

export function createSimulatedLiveTraces(): TraceRecord[] {
  const baseMs = Date.now();
  const isoAgo = (sec: number) => new Date(baseMs - sec * 1000).toISOString();
  return [
    {
      trace_id: 'trc-sim-9001',
      started_at: isoAgo(25),
      ai_platform: 'GPT',
      env: 'WEB',
      actor_id: '6717146421499d24',
      platform_chat_id: '6717146421499d24',
      ronsho_actor: 'CHATGPT_WEB',
      chat_name: 'Chuẩn hóa giao diện Giám sát Sức khỏe',
      id_ai: 'AI-CHAT-788',
      session_id: 'AI-CHAT-788',
      authority: 'READ_WRITE_GUARDED',
      status: 'RUNNING',
      action_type: 'WRITE',
      tool_name: 'edit_component',
      target_path: 'src/modules/M16SelfHealthContract.tsx',
      work_id: 'WRK-Q0-AUTH-001',
      duration_ms: 184,
      rationale: 'Cập nhật nhãn chuẩn quốc tế cho bảng điều khiển giám sát sức khỏe hệ thống',
    },
    {
      trace_id: 'trc-sim-9002',
      started_at: isoAgo(48),
      ai_platform: 'GEMINI',
      env: 'CLI',
      actor_id: 'GEMINI_EXEC',
      chat_name: 'Tối ưu cân bằng tải 43 mô hình',
      id_ai: 'gem-route-04',
      authority: 'T2_BUILD',
      status: 'SUCCESS',
      action_type: 'TEST',
      tool_name: 'benchmark_model_pool',
      target_path: '07_deploy_and_ops/gateway_router.py',
      work_id: 'WRK-OPS-ROUTE-014',
      duration_ms: 246,
      rationale: 'Đo độ trễ P95 trên Pool #2 đạt 245ms (< ngưỡng 350ms)',
    },
    {
      trace_id: 'trc-sim-9003',
      started_at: isoAgo(95),
      ai_platform: 'CODEX',
      env: 'CLI',
      actor_id: 'CODEX_VERIFIER',
      chat_name: 'Kiểm định độc lập danh mục tài sản',
      id_ai: 'cdx-qa-02',
      authority: 'T3_VERIFY',
      status: 'SUCCESS',
      action_type: 'VERIFY',
      tool_name: 'qa_verify_receipt',
      target_path: '03_capabilities_and_assets/asset_manifest.json',
      work_id: 'WRK-B09-MANIFEST-08',
      duration_ms: 412,
      rationale: 'Xác thực độc lập 4/4 bài kiểm thử đơn vị và mã băm SHA-256',
    },
    {
      trace_id: 'trc-sim-9004',
      started_at: isoAgo(160),
      ai_platform: 'KILO',
      env: 'CLI',
      actor_id: 'KILO_ORCHESTRATOR',
      chat_name: 'Chẩn đoán lỗi 503 Webhook Relay',
      id_ai: 'klo-ops-03',
      authority: 'T2_OPS',
      status: 'ERROR',
      action_type: 'PROBE',
      tool_name: 'http_health_probe',
      target_path: 'https://relay.internal/health',
      work_id: 'WRK-SEC-RELAY-003',
      duration_ms: 842,
      rationale: 'Endpoint trả về HTTP 503 · chứng chỉ TLS hết hạn',
      anomalies: [{ code: 'HTTP_503_UPSTREAM', severity: 'ERR', detail: 'Webhook Relay không phản hồi hợp lệ' }],
    },
    {
      trace_id: 'trc-sim-9005',
      started_at: isoAgo(220),
      ai_platform: 'ANTIGRAVITY',
      env: 'STUDIO',
      actor_id: 'ANTIGRAVITY_EXEC',
      chat_name: 'Kiểm tra quyền ghi trực tiếp kho cấu hình',
      id_ai: 'agy-gov-01',
      authority: 'T1_READ',
      status: 'BLOCKED',
      action_type: 'WRITE',
      tool_name: 'write_protected_config',
      target_path: '00_control_plane/STAGE_00_CLEARED.json',
      work_id: 'WRK-Q0-AUTH-001',
      duration_ms: 14,
      rationale: 'Bị chặn bởi ranh giới thẩm quyền: cần phê duyệt cấp quản trị cao nhất',
      anomalies: [{ code: 'AUTHORITY_GATE_BLOCKED', severity: 'WARN', detail: 'Cố gắng ghi vào tệp bảo vệ ở quyền chỉ đọc' }],
    },
    {
      trace_id: 'trc-sim-9006',
      started_at: isoAgo(310),
      ai_platform: 'GPT',
      env: 'WEB',
      actor_id: '6717146421499d24',
      platform_chat_id: '6717146421499d24',
      ronsho_actor: 'CHATGPT_WEB',
      chat_name: 'Chuẩn hóa giao diện Giám sát Sức khỏe',
      id_ai: 'AI-CHAT-788',
      session_id: 'AI-CHAT-788',
      authority: 'READ_WRITE_GUARDED',
      status: 'SUCCESS',
      action_type: 'READ',
      tool_name: 'ast_dependency_scan',
      target_path: 'src/data/moduleTaxonomy.ts',
      work_id: 'WRK-Q0-AUTH-001',
      duration_ms: 68,
      rationale: 'Kiểm tra toàn bộ tham chiếu ModuleId trước khi đổi nhãn hiển thị',
    },
    {
      trace_id: 'trc-sim-9007',
      started_at: isoAgo(420),
      ai_platform: 'GEMINI',
      env: 'CLI',
      actor_id: 'GEMINI_EXEC',
      chat_name: 'Tối ưu cân bằng tải 43 mô hình',
      id_ai: 'gem-route-04',
      authority: 'T2_BUILD',
      status: 'SUCCESS',
      action_type: 'OPS',
      tool_name: 'quota_group_discover',
      target_path: 'config/routing_pools.yaml',
      work_id: 'WRK-OPS-ROUTE-014',
      duration_ms: 132,
      rationale: 'Phát hiện 2 khóa dùng chung hạn mức trên cùng dự án Cloud',
    },
    {
      trace_id: 'trc-sim-9008',
      started_at: isoAgo(540),
      ai_platform: 'OPENCLAW',
      env: 'WORKER',
      actor_id: 'OPENCLAW_EXEC',
      chat_name: 'Quét vệ sinh thư mục Sandbox định kỳ',
      id_ai: 'ocl-hyg-01',
      authority: 'T1_READ',
      status: 'SUCCESS',
      action_type: 'AUDIT',
      tool_name: 'quarantine_hygiene_scan',
      target_path: '10_sandbox/',
      work_id: 'WRK-B09-MANIFEST-08',
      duration_ms: 218,
      rationale: 'Tạo 8 đề xuất dọn dẹp phân loại theo 3 mức rủi ro',
    },
    {
      trace_id: 'trc-sim-9009',
      started_at: isoAgo(690),
      ai_platform: 'CODEX',
      env: 'CLI',
      actor_id: 'CODEX_VERIFIER',
      chat_name: 'Kiểm định độc lập danh mục tài sản',
      id_ai: 'cdx-qa-02',
      authority: 'T3_VERIFY',
      status: 'SUCCESS',
      action_type: 'TEST',
      tool_name: 'run_unit_tests',
      target_path: 'src/components/assets/assetGovernanceUtils.test.ts',
      work_id: 'WRK-B09-MANIFEST-08',
      duration_ms: 310,
      rationale: 'Chạy 4/4 bài kiểm thử đơn vị thành công không lỗi',
    },
    {
      trace_id: 'trc-sim-9010',
      started_at: isoAgo(840),
      ai_platform: 'GPT',
      env: 'WEB',
      actor_id: 'GPT_ANALYST',
      chat_name: 'Phân tích tri thức hội thoại tuần 51',
      id_ai: 'gpt-km-05',
      authority: 'T1_READ',
      status: 'SUCCESS',
      action_type: 'ANALYZE',
      tool_name: 'semantic_entity_merge',
      target_path: 'services/knowledge_mining/indexer.py',
      work_id: 'WRK-KM-DIGEST-09',
      duration_ms: 485,
      rationale: 'Gộp 18 tên thực thể trùng lặp và khép 4 vấn đề đã giải quyết',
    },
    {
      trace_id: 'trc-sim-9011',
      started_at: isoAgo(1020),
      ai_platform: 'HERMES',
      env: 'WORKER',
      actor_id: 'HERMES_AUDITOR',
      chat_name: 'Đối soát chi phí & hạn mức API hàng ngày',
      id_ai: 'hrm-fin-01',
      authority: 'T1_READ',
      status: 'SUCCESS',
      action_type: 'AUDIT',
      tool_name: 'budget_guard_check',
      target_path: '05_data_and_state/AIOS.db',
      work_id: 'WRK-OPS-ROUTE-014',
      duration_ms: 94,
      rationale: 'Ngân sách dự phòng trong ngưỡng an toàn (18% giới hạn ngày)',
    },
    {
      trace_id: 'trc-sim-9012',
      started_at: isoAgo(1260),
      ai_platform: 'KILO',
      env: 'CLI',
      actor_id: 'MSG-A95AB223306D',
      platform_chat_id: 'MSG-A95AB223306D',
      ronsho_actor: 'KILO_EXEC',
      chat_name: 'A2A GEMINI_EXEC -> KILO_EXEC (GP-07 Primary Verify)',
      id_ai: 'KIL-A2A',
      session_id: 'KIL-A2A',
      authority: 'READ_VERIFY',
      status: 'SUCCESS',
      action_type: 'VERIFY',
      tool_name: 'vite_production_build',
      target_path: 'dist/index.html',
      work_id: 'WRK-Q0-AUTH-001',
      duration_ms: 2140,
      rationale: 'KILO_EXEC kiểm định độc lập biên dịch TypeScript và đóng gói Vite sạch lỗi',
    },
  ];
}

export function createSimulatedKnowledgeBoard(): SimulatedKnowledgeBoardPayload {
  return {
    ok: true,
    cores: [
      {
        square_id: 'B01',
        title: 'Khởi tạo Phiên & Ngữ cảnh',
        group_kind: 'CORE',
        status: 'ACTIVE',
        mentions_count: 68,
        open_issues_count: 0,
        blocked_count: 0,
        decisions_count: 9,
        builds_count: 14,
        latest_build: 'Chuẩn hóa gói ngữ cảnh khởi tạo dưới 4K token',
        latest_decision: 'Tách cấu hình nhân cách và bộ nhớ phiên thành 2 lớp độc lập',
        latest_issue: '',
        last_seen_ict: '2026-12-19 14:20',
        connected: [{ id: 'B02', title: 'Cổng API & MCP', weight: 18 }, { id: 'B07', title: 'Kho Dữ liệu Lõi', weight: 14 }],
        timeline: [
          { event_id: 'EV-01', kind: 'BUILD', lifecycle: 'ACTIVE', entity: 'B01 Bootstrap', summary: 'Hoàn tất bộ nạp hồ sơ phiên khởi tạo nhanh < 120ms', valid_at: '2026-12-19 11:30', session: 'Tối ưu khởi tạo tác nhân AI' },
        ],
      },
      {
        square_id: 'B02',
        title: 'Cổng API & MCP Gateway',
        group_kind: 'CORE',
        status: 'ACTIVE',
        mentions_count: 124,
        open_issues_count: 1,
        blocked_count: 0,
        decisions_count: 16,
        builds_count: 27,
        latest_build: 'Bổ sung nhật ký truy cập Gateway & kiểm soát tốc độ',
        latest_decision: 'Mọi lời gọi công cụ phải đi qua cổng xác thực tập trung :8001',
        latest_issue: 'Cần tách file server_router.py vượt ngưỡng 350 dòng',
        last_seen_ict: '2026-12-19 14:40',
        connected: [{ id: 'B03', title: 'Bảo mật & Khóa tệp', weight: 24 }, { id: 'B05', title: 'Điều phối Mô hình', weight: 19 }],
        timeline: [
          { event_id: 'EV-02', kind: 'DECISION', lifecycle: 'ACTIVE', entity: 'MCP Gateway', summary: 'Chuẩn hóa nhãn hiển thị SRE quốc tế cho toàn bộ trang Giám sát', valid_at: '2026-12-19 14:15', session: 'Chuẩn hóa ngôn ngữ hệ thống' },
        ],
      },
      {
        square_id: 'B03',
        title: 'Bảo mật & Khóa Tệp Độc quyền',
        group_kind: 'CORE',
        status: 'ACTIVE',
        mentions_count: 82,
        open_issues_count: 0,
        blocked_count: 0,
        decisions_count: 12,
        builds_count: 19,
        latest_build: 'Chốt ngắt khẩn cấp (Kill Switch) & tự thu hồi lease hết hạn',
        latest_decision: 'Áp dụng khóa độc quyền theo thứ tự đến trước để chống ghi đè đa tác nhân',
        latest_issue: '',
        last_seen_ict: '2026-12-19 13:55',
        connected: [{ id: 'B02', title: 'Cổng API & MCP', weight: 24 }, { id: 'B07', title: 'Kho Dữ liệu Lõi', weight: 16 }],
        timeline: [],
      },
      {
        square_id: 'B05',
        title: 'Điều phối Mô hình & Công cụ',
        group_kind: 'CORE',
        status: 'ISSUE_OPEN',
        mentions_count: 95,
        open_issues_count: 1,
        blocked_count: 0,
        decisions_count: 11,
        builds_count: 21,
        latest_build: 'Tự động chuyển sang Pool #2 khi chạm HTTP 429',
        latest_decision: 'Phát hiện nhóm dùng chung hạn mức thay vì giả định 8 khóa = 8 quota riêng',
        latest_issue: 'Pool #1 thường chạm hạn mức vào khung giờ cao điểm chiều',
        last_seen_ict: '2026-12-19 14:35',
        connected: [{ id: 'B02', title: 'Cổng API & MCP', weight: 19 }, { id: 'B06', title: 'Liên kết Tác nhân', weight: 15 }],
        timeline: [],
      },
      {
        square_id: 'B07',
        title: 'Kho Dữ liệu Lõi (SQLite WAL)',
        group_kind: 'CORE',
        status: 'ACTIVE',
        mentions_count: 158,
        open_issues_count: 0,
        blocked_count: 0,
        decisions_count: 22,
        builds_count: 34,
        latest_build: 'Xuất bản chụp tài sản 2.115 bản ghi kèm mã băm SHA-256',
        latest_decision: 'Duy trì nguồn chân lý duy nhất cho công việc, tài sản và biên lai QA',
        latest_issue: '',
        last_seen_ict: '2026-12-19 14:42',
        connected: [{ id: 'B02', title: 'Cổng API & MCP', weight: 28 }, { id: 'B09', title: 'Quản trị Tài sản', weight: 21 }],
        timeline: [],
      },
      {
        square_id: 'B08',
        title: 'Kiểm định Chất lượng Độc lập',
        group_kind: 'CORE',
        status: 'ACTIVE',
        mentions_count: 76,
        open_issues_count: 0,
        blocked_count: 0,
        decisions_count: 10,
        builds_count: 18,
        latest_build: 'Tự động tạo biên lai kiểm định chéo khác họ AI',
        latest_decision: 'Thực thi xong chưa phải Đã kiểm định; Đã kiểm định chưa phải Đã nghiệm thu',
        latest_issue: '',
        last_seen_ict: '2026-12-19 14:10',
        connected: [{ id: 'B07', title: 'Kho Dữ liệu Lõi', weight: 15 }],
        timeline: [],
      },
      {
        square_id: 'B09',
        title: 'Quản trị Tài sản & Vệ sinh',
        group_kind: 'CORE',
        status: 'ACTIVE',
        mentions_count: 112,
        open_issues_count: 1,
        blocked_count: 0,
        decisions_count: 14,
        builds_count: 25,
        latest_build: 'Biểu đồ tròn quy hoạch vị trí & chẩn đoán tỷ lệ định dạng tệp',
        latest_decision: 'Tách thư mục khỏi tỷ lệ tệp dữ liệu và sinh danh sách hành động tự động',
        latest_issue: 'Còn 5 nhóm miền đặt tên trùng cần gộp nhất quán',
        last_seen_ict: '2026-12-19 14:30',
        connected: [{ id: 'B07', title: 'Kho Dữ liệu Lõi', weight: 21 }],
        timeline: [],
      },
      {
        square_id: 'B10',
        title: 'Giám sát Đầu-Cuối & Cảnh báo',
        group_kind: 'CORE',
        status: 'BLOCKED',
        mentions_count: 64,
        open_issues_count: 1,
        blocked_count: 1,
        decisions_count: 7,
        builds_count: 12,
        latest_build: 'Stream truy vết trực tiếp 4 góc nhìn (Job, Gantt, 3 Lớp, Log)',
        latest_decision: 'Tất cả màn hình chưa nối máy chủ cục bộ phải hiển thị mô phỏng minh bạch',
        latest_issue: 'Webhook Relay Cloud trả mã 503 do chứng chỉ TLS hết hạn',
        last_seen_ict: '2026-12-19 14:18',
        connected: [{ id: 'B02', title: 'Cổng API & MCP', weight: 14 }, { id: 'B07', title: 'Kho Dữ liệu Lõi', weight: 17 }],
        timeline: [],
      },
      {
        square_id: 'P02',
        title: 'Giao diện Điều hành (Control Center)',
        group_kind: 'PILLAR',
        status: 'ACTIVE',
        mentions_count: 145,
        open_issues_count: 0,
        blocked_count: 0,
        decisions_count: 19,
        builds_count: 38,
        latest_build: 'Chuẩn hóa thuật ngữ quốc tế trên toàn bộ 28 màn hình',
        latest_decision: 'Ưu tiên thuật ngữ SRE / DevOps quốc tế dễ hiểu thay cho mã nội bộ',
        latest_issue: '',
        last_seen_ict: '2026-12-19 14:44',
        connected: [{ id: 'B02', title: 'Cổng API & MCP', weight: 26 }, { id: 'B09', title: 'Quản trị Tài sản', weight: 22 }],
        timeline: [],
      },
      {
        square_id: 'P03',
        title: 'Không gian Làm việc AI (Workspace AI)',
        group_kind: 'PILLAR',
        status: 'ACTIVE',
        mentions_count: 89,
        open_issues_count: 0,
        blocked_count: 0,
        decisions_count: 11,
        builds_count: 20,
        latest_build: 'Hợp nhất Trợ lý AI, Điều phối 43 Mô hình, BlockNote & Sơ đồ 3D',
        latest_decision: 'Gộp Kho Công cụ & Kỹ năng AI về Workspace AI cho mạch lạc',
        latest_issue: '',
        last_seen_ict: '2026-12-19 12:40',
        connected: [{ id: 'B05', title: 'Điều phối Mô hình', weight: 16 }],
        timeline: [],
      },
    ],
    edges: [
      { src: 'B01', dst: 'B02', weight: 18, samples: [{ conv_id: 'CONV-SIM-01', title: 'Xác thực danh tính phiên API Gateway', domain: 'IDENTITY', time: '2026-12-19 14:20' }] },
      { src: 'B02', dst: 'B03', weight: 24, samples: [{ conv_id: 'CONV-SIM-02', title: 'Chuyển tiếp yêu cầu qua cổng kiểm soát vòng đời', domain: 'LIFECYCLE', time: '2026-12-19 14:15' }] },
      { src: 'B02', dst: 'B05', weight: 19, samples: [{ conv_id: 'CONV-SIM-03', title: 'Định tuyến gọi mô hình và thực thi mã', domain: 'ROUTING', time: '2026-12-19 13:50' }] },
      { src: 'B02', dst: 'B07', weight: 28, samples: [{ conv_id: 'CONV-SIM-04', title: 'Ghi nhận nhật ký giao dịch vào kho lõi', domain: 'STORAGE', time: '2026-12-19 14:25' }] },
      { src: 'B03', dst: 'B07', weight: 16, samples: [{ conv_id: 'CONV-SIM-05', title: 'Cập nhật trạng thái vòng đời công việc', domain: 'WORKFLOW', time: '2026-12-19 13:40' }] },
      { src: 'B07', dst: 'B08', weight: 15, samples: [{ conv_id: 'CONV-SIM-06', title: 'Xuất bằng chứng cho lớp kiểm định độc lập', domain: 'QA_AUDIT', time: '2026-12-19 13:10' }] },
      { src: 'B07', dst: 'B09', weight: 21, samples: [{ conv_id: 'CONV-SIM-07', title: 'Đối soát danh mục tài sản hệ thống', domain: 'ASSET_GOV', time: '2026-12-19 14:05' }] },
      { src: 'B07', dst: 'B10', weight: 17, samples: [{ conv_id: 'CONV-SIM-08', title: 'Tổng hợp chỉ số sức khỏe và cảnh báo', domain: 'OBSERVABILITY', time: '2026-12-19 14:28' }] },
      { src: 'P02', dst: 'B02', weight: 26, samples: [{ conv_id: 'CONV-SIM-09', title: 'Giao diện Studio truy vấn trạng thái qua API', domain: 'STUDIO_UI', time: '2026-12-19 14:22' }] },
      { src: 'P02', dst: 'B09', weight: 22, samples: [{ conv_id: 'CONV-SIM-10', title: 'Hiển thị biểu đồ quản trị tài sản', domain: 'ASSET_GOV', time: '2026-12-19 13:55' }] },
      { src: 'P03', dst: 'B05', weight: 16, samples: [{ conv_id: 'CONV-SIM-11', title: 'Cân bằng tải 43 mô hình theo ngưỡng độ trễ', domain: 'ROUTING', time: '2026-12-19 13:30' }] },
    ],
    ideas: [
      { canonical_key: 'IDEA-01', display_name: 'Chuẩn hóa Thuật ngữ SRE Quốc tế', kind: 'PROJECT', domain: 'UX_SYSTEM', bucket: 'SHIPPED', mention_count: 14, builds_count: 3, decisions_count: 2, open_issues_count: 0, first_seen_ict: '2026-12-16', last_seen_ict: '2026-12-19', summary: 'Thay thế toàn bộ mã/thuật ngữ nội bộ bằng tên gọi tiêu chuẩn quốc tế dễ hiểu.' },
      { canonical_key: 'IDEA-02', display_name: 'Báo cáo Kết luận & Hành động cho Biểu đồ Tài sản', kind: 'PROJECT', domain: 'ASSET_GOV', bucket: 'SHIPPED', mention_count: 11, builds_count: 2, decisions_count: 3, open_issues_count: 0, first_seen_ict: '2026-12-17', last_seen_ict: '2026-12-19', summary: 'Mọi biểu đồ tròn tự sinh kết luận chẩn đoán và danh sách hành động linh hoạt theo bộ lọc.' },
      { canonical_key: 'IDEA-03', display_name: 'Chế độ Mô phỏng Minh bạch cho Cloud Preview', kind: 'SYSTEM', domain: 'OBSERVABILITY', bucket: 'ACTIVE_BLOCKED', mention_count: 9, builds_count: 2, decisions_count: 2, open_issues_count: 1, first_seen_ict: '2026-12-18', last_seen_ict: '2026-12-19', summary: 'Hiển thị dữ liệu mô phỏng thực tế trên các trang giám sát khi chưa nối máy chủ cục bộ.' },
      { canonical_key: 'IDEA-04', display_name: 'Gia hạn TLS & Tự phục hồi Webhook Relay', kind: 'ISSUE', domain: 'INFRA', bucket: 'ACTIVE_BLOCKED', mention_count: 6, builds_count: 0, decisions_count: 1, open_issues_count: 1, first_seen_ict: '2026-12-18', last_seen_ict: '2026-12-19', summary: 'Khôi phục tuyến đẩy báo cáo tự động đang trả lỗi HTTP 503.' },
      { canonical_key: 'IDEA-05', display_name: 'Kho Regex Quét Hội thoại v2 (Cũ)', kind: 'SYSTEM', domain: 'KNOWLEDGE', bucket: 'RETIRED', mention_count: 8, builds_count: 1, decisions_count: 1, open_issues_count: 0, first_seen_ict: '2026-11-20', last_seen_ict: '2026-12-05', summary: 'Đã thay thế hoàn toàn bằng bộ phân tích ngữ nghĩa LLM thế hệ mới.' },
      { canonical_key: 'IDEA-06', display_name: 'Xuất Báo cáo Điều hành Tự động cuối tuần qua Email', kind: 'CONCEPT', domain: 'REPORTING', bucket: 'DORMANT', mention_count: 3, builds_count: 0, decisions_count: 0, open_issues_count: 0, first_seen_ict: '2026-11-12', last_seen_ict: '2026-11-18', summary: 'Tự tổng hợp KPI sức khỏe và tiến độ dự án gửi tóm tắt sáng Thứ Hai.' },
    ],
    idea_counts: { SHIPPED: 2, ACTIVE_BLOCKED: 2, RETIRED: 1, DORMANT: 1 },
    statements: [
      {
        event_id: 'STMT-01',
        canonical_key: 'RULE-NAMING',
        entity_name: 'Quy chuẩn Đặt tên Giao diện',
        domain: 'UX_SYSTEM',
        statement_status: 'ACTIVE_RULE',
        summary: 'Mọi mục điều hướng, KPI và tên cột phải dùng thuật ngữ quốc tế chuẩn ngành (SRE/DevOps) kết hợp tiếng Việt tự nhiên.',
        valid_at_ict: '2026-12-19T14:15:00',
        session_title: 'Rà soát kiến trúc đặt tên toàn ứng dụng',
        superseded_by_summary: '',
        superseded_at_ict: '',
      },
      {
        event_id: 'STMT-02',
        canonical_key: 'RULE-SIMULATION',
        entity_name: 'Chính sách Dữ liệu Mô phỏng',
        domain: 'OBSERVABILITY',
        statement_status: 'ACTIVE_RULE',
        summary: 'Các trang chưa có dữ liệu máy chủ cục bộ phải cung cấp dữ liệu mô phỏng có nhãn minh bạch để người dùng hình dung cách vận hành.',
        valid_at_ict: '2026-12-19T14:18:00',
        session_title: 'Rà soát kiến trúc đặt tên toàn ứng dụng',
        superseded_by_summary: '',
        superseded_at_ict: '',
      },
      {
        event_id: 'STMT-03',
        canonical_key: 'RULE-DOMAIN-MERGE',
        entity_name: 'Quy hoạch Miền Quản trị Tài sản',
        domain: 'ASSET_GOV',
        statement_status: 'CONTRADICTION',
        summary: 'Tồn tại song song 2 quy ước mã miền (00_CONTROL_PLANE và D00_CONTROL_PLANE) trong kho AIOS.db — cần thống nhất 1 chuẩn duy nhất.',
        valid_at_ict: '2026-12-18T17:40:00',
        session_title: 'Kiểm toán cấu thành tài sản hệ thống',
        superseded_by_summary: '',
        superseded_at_ict: '',
      },
      {
        event_id: 'STMT-04',
        canonical_key: 'RULE-CHART-TYPE',
        entity_name: 'Biểu đồ Cấu thành Tài sản',
        domain: 'ASSET_GOV',
        statement_status: 'SUPERSEDED',
        summary: 'Dùng biểu đồ cột so sánh cho phân bổ loại tài sản và gộp chung thư mục với tệp dữ liệu.',
        valid_at_ict: '2026-12-14T10:20:00',
        session_title: 'Thiết kế bản nháp trang Tài sản v1',
        superseded_by_summary: 'Chuyển sang biểu đồ tròn tỷ trọng (chỉ tính tệp thực, tách riêng thư mục) kèm báo cáo kết luận tự động.',
        superseded_at_ict: '2026-12-19T09:00:00',
      },
    ],
    statement_counts: { ACTIVE_RULE: 2, CONTRADICTION: 1, SUPERSEDED: 1 },
  };
}

export function createSimulatedLlmAnalysis(view: 'issues' | 'entities' | 'sessions'): SimulatedLlmAnalysisPayload {
  const issuesItems: Record<string, unknown>[] = [
    {
      event_id: 'LLM-EV-01',
      event_kind: 'BLOCKED',
      lifecycle_status: 'OPEN',
      canonical_name: 'Webhook Relay Cloud (AUTO-08)',
      domain: 'INFRA',
      valid_at_ict: '2026-12-19T14:15:00',
      summary: 'Cổng đẩy báo cáo trả HTTP 503 do chứng chỉ TLS hết hạn; cần gia hạn và kiểm thử lại.',
      session_title: 'Giám sát Uptime & Độ trễ Dịch vụ',
    },
    {
      event_id: 'LLM-EV-02',
      event_kind: 'ISSUE_OPEN',
      lifecycle_status: 'OPEN',
      canonical_name: 'Nhóm miền đặt tên trùng mã (AIOS.db)',
      domain: 'ASSET_GOV',
      valid_at_ict: '2026-12-19T11:20:00',
      summary: 'Phát hiện 5 cặp miền trùng mã tiền tố (00_ vs D00_) cần chuẩn hóa đồng nhất.',
      session_title: 'Kiểm toán Quản trị Tài sản Hệ thống',
    },
    {
      event_id: 'LLM-EV-03',
      event_kind: 'DECISION',
      lifecycle_status: 'ACTIVE',
      canonical_name: 'Chuẩn hóa Thuật ngữ Quốc tế',
      domain: 'UX_SYSTEM',
      valid_at_ict: '2026-12-19T14:25:00',
      summary: 'Áp dụng danh pháp SRE/DevOps quốc tế cho toàn bộ Sidebar, KPI và bảng chi tiết.',
      session_title: 'Rà soát kiến trúc & tên gọi toàn hệ thống',
    },
    {
      event_id: 'LLM-EV-04',
      event_kind: 'ISSUE_FIXED',
      lifecycle_status: 'AUTO_CLOSED',
      canonical_name: 'Biểu đồ Cấu thành Định dạng Tệp',
      domain: 'ASSET_GOV',
      valid_at_ict: '2026-12-19T09:10:00',
      resolved_at_ict: '2026-12-19T10:45:00',
      resolved_by_summary: 'Đã tách lớp thư mục khỏi tỷ lệ tệp và bổ sung báo cáo chẩn đoán tự động.',
      summary: 'Thư mục trước đây bị trộn chung vào biểu đồ tỷ lệ tệp gây sai lệch 41.1%.',
      session_title: 'Hoàn thiện trang Quản trị Tài sản',
    },
  ];

  const entityItems: Record<string, unknown>[] = [
    { entity_key: 'ENT-HEALTH', display_name: 'Giám sát Sức khỏe Hệ thống', kind: 'SYSTEM', domain: 'OBSERVABILITY', alias_count: 3, open_issues_count: 1, mention_count: 92 },
    { entity_key: 'ENT-ASSETS', display_name: 'Quản trị Tài sản Hệ thống', kind: 'SYSTEM', domain: 'ASSET_GOV', alias_count: 2, open_issues_count: 1, mention_count: 118 },
    { entity_key: 'ENT-ROUTER', display_name: 'Điều phối Mô hình AI (43)', kind: 'SYSTEM', domain: 'AI_OPS', alias_count: 2, open_issues_count: 1, mention_count: 74 },
    { entity_key: 'ENT-HYGIENE', display_name: 'Cách ly & Dọn dẹp Hệ thống', kind: 'SYSTEM', domain: 'ASSET_GOV', alias_count: 3, open_issues_count: 0, mention_count: 46 },
    { entity_key: 'ENT-TRACE', display_name: 'Nhật ký Truy vết Trực tiếp', kind: 'SYSTEM', domain: 'OBSERVABILITY', alias_count: 2, open_issues_count: 0, mention_count: 63 },
    { entity_key: 'ENT-QA', display_name: 'Kiểm định Chất lượng Độc lập', kind: 'DOMAIN', domain: 'GOVERNANCE', alias_count: 2, open_issues_count: 0, mention_count: 58 },
  ];

  const sessionItems: Record<string, unknown>[] = [
    {
      conv_id: 'SIM-CONV-01',
      topic: 'Rà soát kiến trúc & chuẩn hóa thuật ngữ quốc tế toàn hệ thống',
      domain: 'UX_SYSTEM',
      platform: 'chatgpt',
      time_bucket_ict: '2026-12-19 14:20',
      entities: [{ name: 'Giám sát Sức khỏe', kind: 'SYSTEM' }, { name: 'Thuật ngữ Quốc tế', kind: 'CONCEPT' }],
      events: [{ kind: 'DECISION', summary: 'Loại bỏ toàn bộ thuật ngữ nội bộ khó hiểu và bổ sung dữ liệu mô phỏng minh bạch.' }],
    },
    {
      conv_id: 'SIM-CONV-02',
      topic: 'Kiểm toán quy hoạch vị trí & chẩn đoán tỷ lệ định dạng tệp',
      domain: 'ASSET_GOV',
      platform: 'gemini',
      time_bucket_ict: '2026-12-19 10:30',
      entities: [{ name: 'Quản trị Tài sản', kind: 'SYSTEM' }, { name: 'AIOS.db', kind: 'FILE' }],
      events: [{ kind: 'BUILD', summary: 'Hoàn thiện 2 biểu đồ tròn lớn kèm hộp kết luận hành động linh hoạt theo bộ lọc.' }],
    },
  ];

  const items = view === 'issues' ? issuesItems : view === 'entities' ? entityItems : sessionItems;
  return {
    ok: true,
    view,
    page: 1,
    total_matched: items.length,
    total_pages: 1,
    progress: {
      interpreted: 184,
      total_available: 184,
      pct: 100,
      running: false,
      state: 'SIMULATED_READY',
      pid: null,
      waves_done: 12,
      errors_total: 0,
      updated_utc: new Date().toISOString(),
    },
    stats: {
      unique_entities: 42,
      raw_entities: 61,
      merged_aliases: 19,
      total_events: 128,
      open_issues: 2,
      raw_open_issues: 9,
      auto_closed_issues: 7,
      decisions: 34,
      builds: 58,
      by_domain: { OBSERVABILITY: 38, ASSET_GOV: 34, UX_SYSTEM: 26, INFRA: 18, AI_OPS: 12 },
      by_kind: { SYSTEM: 18, PROJECT: 9, DOMAIN: 8, CONCEPT: 7 },
      by_event_kind: { BUILD: 58, DECISION: 34, ISSUE_FIXED: 24, ISSUE_OPEN: 9, BLOCKED: 3 },
    },
    items,
  };
}
