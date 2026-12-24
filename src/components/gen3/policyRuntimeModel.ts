export type PolicyDotColor = 'GREEN' | 'YELLOW' | 'RED' | 'GRAY';

export interface PolicyLinePointSpec {
  id: 'D1' | 'D2' | 'D3' | 'D4' | 'D5' | 'D6' | 'D7' | 'D8' | 'D9';
  num: number;
  nameVi: string;
  nameEn: string;
  descVi: string;
  descEn: string;
}

export interface PolicyPointCell {
  color: PolicyDotColor;
  mech: string;
  file: string;
  quota: string;
}

export interface PolicyAiRecord {
  id: string;
  idAi: string;
  shortPlatform: string;
  home: 'ANTIGRAVITY' | 'GEMINI_WEB' | 'CODEX_CLI' | 'GOOSE_CLI' | 'KILO_CLI' | 'CLAUDE_CODE' | 'CHATGPT_WEB';
  lane: 'E1_LIGHT' | 'E3_WORK';
  quotaPct: number;
  tokens: number;
  bytes: number;
  points: Record<PolicyLinePointSpec['id'], PolicyPointCell>;
}

export const POLICY_LINE_POINTS: readonly PolicyLinePointSpec[] = [
  { id: 'D1', num: 1, nameVi: 'Khởi động', nameEn: 'Session Boot', descVi: 'Mở phiên & cấp định danh AI_ID', descEn: 'Open session & mint AI actor ID' },
  { id: 'D2', num: 2, nameVi: 'Nạp bộ nhớ', nameEn: 'Load Memory', descVi: 'Nạp luật gốc & 4 ngăn bộ nhớ', descEn: 'Load root rules & 4-layer memory' },
  { id: 'D3', num: 3, nameVi: 'Nạp kinh nghiệm', nameEn: 'Load Experience', descVi: 'Nạp bài học thắng/thua & lỗi cấm lặp', descEn: 'Inject win/loss & never-repeat lessons' },
  { id: 'D4', num: 4, nameVi: 'Nạp công cụ', nameEn: 'Load Tools', descVi: 'Gắp Skill, Tool, MCP cho nhiệm vụ', descEn: 'Attach Skills, Tools & MCP adapters' },
  { id: 'D5', num: 5, nameVi: 'Kiểm soát trước', nameEn: 'Pre-Tool Guard', descVi: 'Kiểm soát lệnh trước khi thực thi', descEn: 'Validate command & lane before run' },
  { id: 'D6', num: 6, nameVi: 'Kiểm tra sau', nameEn: 'Post-Tool Check', descVi: 'Kiểm tra kết quả sau khi chạy', descEn: 'Verify output & capture trace after run' },
  { id: 'D7', num: 7, nameVi: 'Bàn giao phiên', nameEn: 'Turn Handoff', descVi: 'Đóng gói handoff material lượt chat', descEn: 'Persist structured turn handoff' },
  { id: 'D8', num: 8, nameVi: 'Review Case-Loop', nameEn: 'Case-Loop Review', descVi: 'Rút kinh nghiệm & đối chiếu Case-Loop', descEn: 'Distill post-session win/loss review' },
  { id: 'D9', num: 9, nameVi: 'Chống Stop non', nameEn: 'Completion Gate', descVi: 'Chặn dừng non khi chưa xong nhiệm vụ', descEn: 'Block premature stop until verified' },
] as const;

function pt(color: PolicyDotColor, mech: string, file: string, quota: string): PolicyPointCell {
  return { color, mech, file, quota };
}

export const INITIAL_POLICY_AI_RECORDS: readonly PolicyAiRecord[] = [
  {
    id: 'AI-1',
    idAi: 'AI-AGY-9ab6',
    shortPlatform: 'Antigravity IDE',
    home: 'ANTIGRAVITY',
    lane: 'E3_WORK',
    quotaPct: 36,
    tokens: 480,
    bytes: 2880,
    points: {
      D1: pt('GREEN', 'Hook IDE (1x)', 'aios_lifecycle_hook.py', '0.5% Q · 1 UUID'),
      D2: pt('GREEN', 'Hook IDE (1x)', 'GEMINI.md + B04_drawer', '4% Q · 1,620 B'),
      D3: pt('GREEN', 'Hook IDE (1x)', 'case_loop_v4_brief.py', '2% Q · 540 B'),
      D4: pt('GREEN', 'IDE Junction', '.gemini/config/skills', '3% Q · 88 skills'),
      D5: pt('GREEN', 'PreTool Hook (6x)', 'aios_lifecycle_hook.py', '3% Q · 310 B'),
      D6: pt('GREEN', 'PostTool Hook (5x)', 'aios_lifecycle_hook.py', '18% Q · 480 tok'),
      D7: pt('GREEN', 'Stop Hook (1x)', 'aios_lifecycle_hook.py', '3% Q · 410 B'),
      D8: pt('YELLOW', 'End-shift Prompt', 'ingest_skill_tests.py', '0.5% Q · Pending'),
      D9: pt('YELLOW', 'Dual Stop Hook (2x)', 'aios_lifecycle_hook.py', '2% Q · Repeated'),
    },
  },
  {
    id: 'AI-2',
    idAi: 'AI-CHAT-916',
    shortPlatform: 'Gemini Web (PC)',
    home: 'GEMINI_WEB',
    lane: 'E3_WORK',
    quotaPct: 31,
    tokens: 410,
    bytes: 2360,
    points: {
      D1: pt('RED', 'MCP :8001 (2x)', 'mcp_web_bootstrap_gate.py', '1% Q · Duplicate ID'),
      D2: pt('GREEN', 'MCP :8001 (1x)', 'WAKEUP_BOOT_PACK.md', '4% Q · 1,780 B'),
      D3: pt('YELLOW', 'MCP :8001 (1x)', 'case_loop_v4_brief.py', '2% Q · Empty query'),
      D4: pt('GREEN', 'MCP + Web UI', 'bridge_skill_catalog.py', '4% Q · 18 tools'),
      D5: pt('GREEN', 'MCP :8001 (4x)', 'mcp_orchestrator_adapter.py', '2% Q · 260 B'),
      D6: pt('GREEN', 'MCP :8001 (4x)', 'mcp_web_bootstrap_gate.py', '17% Q · 410 tok'),
      D7: pt('RED', 'Manual Prompt (0x)', 'bridge_mission_router.py', '0% Q · Skipped'),
      D8: pt('RED', 'Not triggered (0x)', 'ingest_skill_tests.py', '0% Q · 0 B'),
      D9: pt('YELLOW', 'MCP Gate (1x)', 'mcp_web_bootstrap_gate.py', '1% Q · Repeated'),
    },
  },
  {
    id: 'AI-3',
    idAi: 'AI-GPT-WEB',
    shortPlatform: 'ChatGPT Web',
    home: 'CHATGPT_WEB',
    lane: 'E3_WORK',
    quotaPct: 24,
    tokens: 340,
    bytes: 1920,
    points: {
      D1: pt('GREEN', 'MCP Convergence (1x)', 'bridge_convergence_router.py', '1% Q · Tailscale'),
      D2: pt('GREEN', 'Custom GPT Action', 'WAKEUP_BOOT_PACK.md', '4% Q · 1,780 B'),
      D3: pt('YELLOW', 'Boot Pack Brief', 'case_loop_v4_brief.py', '2% Q · Default'),
      D4: pt('GREEN', 'OpenAPI Actions', 'openapi.json (:8001)', '3% Q · 24 ops'),
      D5: pt('GREEN', 'Action Guard (2x)', 'mcp_orchestrator_adapter.py', '2% Q · 210 B'),
      D6: pt('GREEN', 'Readback Gate (2x)', 'bridge_convergence_router.py', '10% Q · 340 tok'),
      D7: pt('YELLOW', 'Handoff Action', 'bootstrap_service.py', '2% Q · Semi-auto'),
      D8: pt('GRAY', 'End of session', '—', '0% Q'),
      D9: pt('YELLOW', 'Schema Gate (1x)', 'bridge_convergence_router.py', '0% Q · Soft'),
    },
  },
  {
    id: 'AI-4',
    idAi: 'AI-CLAUDE-04',
    shortPlatform: 'Claude Code',
    home: 'CLAUDE_CODE',
    lane: 'E3_WORK',
    quotaPct: 21,
    tokens: 305,
    bytes: 1850,
    points: {
      D1: pt('GREEN', 'CLI Bootstrap (1x)', 'bootstrap_service.py', '0.5% Q · 1 ID'),
      D2: pt('GREEN', 'CLAUDE.md + Rules', 'CLAUDE.md', '3% Q · 1,420 B'),
      D3: pt('GREEN', 'CLI Hook (1x)', 'case_loop_v4_brief.py', '2% Q · 480 B'),
      D4: pt('GREEN', 'MCP :8001 SSE', '.claude/mcp.json', '2.5% Q · Live'),
      D5: pt('GREEN', 'PreTool Hook (3x)', 'prefix_firewall.py', '2% Q · Guarded'),
      D6: pt('GREEN', 'PostTool Hook (3x)', 'pytest_runner.py', '9% Q · 305 tok'),
      D7: pt('GREEN', 'SessionEnd Hook', 'bootstrap_service.py', '2% Q · DB WAL'),
      D8: pt('YELLOW', 'Shift Review', 'ingest_skill_tests.py', '0% Q · Pending'),
      D9: pt('GREEN', 'Stop Hook (1x)', 'continuity_guard.py', '0% Q · Hard lock'),
    },
  },
  {
    id: 'AI-5',
    idAi: 'AI-CDX-031',
    shortPlatform: 'Codex CLI · QA',
    home: 'CODEX_CLI',
    lane: 'E3_WORK',
    quotaPct: 19,
    tokens: 320,
    bytes: 2010,
    points: {
      D1: pt('GREEN', 'CLI Wrapper (1x)', 'a2a_cli_executors.py', '0.5% Q · 1 ID'),
      D2: pt('GREEN', 'CLI Wrapper (1x)', 'AGENTS.md', '3% Q · 1,310 B'),
      D3: pt('GREEN', 'CLI Wrapper (1x)', 'case_loop_v4_brief.py', '1.5% Q · 380 B'),
      D4: pt('GREEN', 'CLI Skills', '.codex/skills', '2% Q · ReadOnly'),
      D5: pt('GREEN', 'Sandbox Lock (2x)', 'codex_sandbox_policy', '1% Q · Temp DB'),
      D6: pt('GREEN', 'Pytest Capture (2x)', 'pytest_runner.py', '8% Q · 320 tok'),
      D7: pt('GREEN', 'CLI Exit Hook (1x)', 'record_verification.py', '1.5% Q · VRF-*'),
      D8: pt('GREEN', 'Auto Test (1x)', 'ingest_skill_tests.py', '1% Q · 4-layer'),
      D9: pt('GREEN', 'Exit Code Gate', 'a2a_cli_executors.py', '0.5% Q · rc==0'),
    },
  },
  {
    id: 'AI-6',
    idAi: 'KILO-01',
    shortPlatform: 'Kilo CLI · QA',
    home: 'KILO_CLI',
    lane: 'E3_WORK',
    quotaPct: 17,
    tokens: 280,
    bytes: 1740,
    points: {
      D1: pt('GREEN', 'Kilo Wrapper (1x)', 'a2a_cli_executors.py', '0.5% Q · 1 ID'),
      D2: pt('GREEN', 'AGENTS.md (1x)', 'AGENTS.md', '2.5% Q · 1,280 B'),
      D3: pt('GREEN', 'Boot Brief (1x)', 'case_loop_v4_brief.py', '1.5% Q · 410 B'),
      D4: pt('GREEN', 'Free Model Pool', 'kilo/kilo-auto/free', '2% Q · $0'),
      D5: pt('GREEN', 'Prefix Guard (2x)', 'prefix_firewall.py', '1.5% Q · Clean'),
      D6: pt('GREEN', 'JSON Readback (2x)', 'record_verification.py', '7% Q · 280 tok'),
      D7: pt('GREEN', 'Receipt Push (1x)', 'record_verification.py', '1.5% Q · VRF-*'),
      D8: pt('GREEN', 'Auto Audit', 'ingest_skill_tests.py', '0.5% Q · PASS'),
      D9: pt('GREEN', 'Exit Code Gate', 'a2a_cli_executors.py', '0% Q · Hard lock'),
    },
  },
  {
    id: 'AI-7',
    idAi: 'GOOSE-REC-12',
    shortPlatform: 'Goose CLI',
    home: 'GOOSE_CLI',
    lane: 'E3_WORK',
    quotaPct: 29,
    tokens: 390,
    bytes: 2320,
    points: {
      D1: pt('GREEN', 'Goose CLI (1x)', 'goose_checkin.py', '0.5% Q · 1 ID'),
      D2: pt('YELLOW', 'Static Hints (1x)', '.goosehints', '3.5% Q · 1,480 B'),
      D3: pt('GREEN', 'Memory Brief (1x)', 'case_loop_v4_brief.py', '2% Q · 490 B'),
      D4: pt('GREEN', 'MCP :8001', 'bridge_skill_catalog.py', '3% Q · 18 tools'),
      D5: pt('GREEN', 'PreTool Hook (4x)', 'prefix_firewall.py', '2% Q · 290 B'),
      D6: pt('GREEN', 'PostTool Hook (4x)', 'durable_runner.py', '14% Q · 390 tok'),
      D7: pt('GREEN', 'Recipe Done (1x)', 'release_lease.py', '2% Q · 360 B'),
      D8: pt('YELLOW', 'Manual End-shift', 'ingest_skill_tests.py', '1% Q · Pending'),
      D9: pt('GREEN', 'DAG Node Gate', 'durable_runner.py', '1% Q · Step lock'),
    },
  },
];

export interface RepeatedFileHit {
  file: string;
  pointIds: PolicyLinePointSpec['id'][];
}

export function findNonAdjacentRepeatedFiles(rec: PolicyAiRecord): RepeatedFileHit[] {
  const byFile = new Map<string, Array<{ id: PolicyLinePointSpec['id']; idx: number }>>();
  POLICY_LINE_POINTS.forEach((lp, idx) => {
    const fname = rec.points[lp.id]?.file?.trim();
    if (!fname || fname === '—') return;
    const arr = byFile.get(fname) ?? [];
    arr.push({ id: lp.id, idx });
    byFile.set(fname, arr);
  });
  const hits: RepeatedFileHit[] = [];
  for (const [file, positions] of byFile.entries()) {
    if (positions.length >= 2) {
      const hasGap = positions.some((p, i) => i > 0 && p.idx - positions[i - 1].idx > 1);
      if (hasGap) hits.push({ file, pointIds: positions.map((p) => p.id) });
    }
  }
  return hits;
}
