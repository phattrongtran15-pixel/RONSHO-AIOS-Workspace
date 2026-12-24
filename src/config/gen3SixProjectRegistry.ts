/**
 * RON-SHO Gen-3 Unified 6-Project × 20-Sheet Registry (Wave 2 SSOT, Bilingual VI/EN)
 * Mirrors: RON-AIOS/governance/GEN3_6PROJECT_UNIFIED_MANIFEST.json
 * Mode: RON-SHO Standard (SELF_GOVERNING_APPLY_AND_ENFORCE across 100% AI)
 */

import type { ModuleId } from '../types/controlCenter';

export type Gen3ProjectFolderId =
  | 'p1-ai-command'
  | 'p2-work-projects'
  | 'p3-a2a-automation'
  | 'p4-truth-governance'
  | 'p5-system-control'
  | 'p6-arsenal-assets';

export interface Gen3SheetSpec {
  sheetId: string;
  moduleId: ModuleId;
  labelVi: string;
  labelEn: string;
  aiEntryContract: string;
  aiEntryContractEn: string;
  legacySources: string[];
}

export interface Gen3ProjectSpec {
  folderId: Gen3ProjectFolderId;
  projectId: string;
  code: 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6';
  titleVi: string;
  titleEn: string;
  commitmentVi: string;
  commitmentEn: string;
  coreBlocks: string[];
  sheets: Gen3SheetSpec[];
}

export interface Gen3DualTrackStage {
  stage: number;
  nameVi: string;
  nameEn: string;
  ronSheetId: string;
  ronModuleId: ModuleId;
  aiBlocks: string[];
  sharedTable: string;
}

export interface CanonicalRootZone {
  folder: string;
  kind: 'PRODUCTION' | 'SANDBOX';
  layerGroup:
    | 'GOVERNANCE_AUDIT'
    | 'CORE_ENGINE'
    | 'RUNTIME_OPS'
    | 'DOMAINS_PRODUCTS'
    | 'SANDBOX_EXTERNAL';
  roleVi: string;
  roleEn: string;
}

export const RONSHO_COVERED_AI_SCOPES = [
  { id: 'WORKSPACE_AI', label: 'Workspace AI', family: 'INTERNAL' },
  { id: 'ANTIGRAVITY', label: 'Antigravity (Cloud + Local)', family: 'DIRECT_AI' },
  { id: 'KILO', label: 'Kilo CLI', family: 'DIRECT_AI' },
  { id: 'GOOSE', label: 'Goose CLI', family: 'DIRECT_AI' },
  { id: 'CODEX', label: 'Codex CLI', family: 'DIRECT_AI' },
  { id: 'OPENCODE', label: 'OpenCode CLI', family: 'DIRECT_AI' },
  { id: 'CLAUDE_CODE', label: 'Claude Code', family: 'DIRECT_AI' },
  { id: 'GEMINI_WEB', label: 'Gemini Web', family: 'DIRECT_AI' },
  { id: 'CHATGPT_WEB', label: 'ChatGPT Web', family: 'DIRECT_AI' },
  { id: 'CHATGPT_DESKTOP', label: 'ChatGPT Desktop', family: 'DIRECT_AI' },
] as const;

export const GEN3_SIX_PROJECTS: readonly Gen3ProjectSpec[] = [
  {
    folderId: 'p1-ai-command',
    projectId: 'P1_AI_COMMAND',
    code: 'P1',
    titleVi: 'P1 · Lệnh AI & Workspace',
    titleEn: 'P1 · AI Command & Workspace',
    commitmentVi: '1 cửa duy nhất để ra lệnh, soạn thảo và tra cứu SOP chuẩn SSOT.',
    commitmentEn: 'Single entry for AI commands, docs, and SSOT SOPs.',
    coreBlocks: ['B01', 'B02', 'B04'],
    sheets: [
      {
        sheetId: 'S1.1',
        moduleId: 'M17_AI_STEWARD',
        labelVi: 'Trợ lý Hội thoại Đa Model',
        labelEn: 'Multi-Model AI Chat',
        aiEntryContract: 'Cấp WRK-UUID khi có ý định thực thi; ghi nhận phiên B01/B04',
        aiEntryContractEn: 'Mint WRK-UUID on execution intent; persist B01/B04 sessions',
        legacySources: ['M17_AI_STEWARD'],
      },
      {
        sheetId: 'S1.2',
        moduleId: 'WS_BLOCKNOTE',
        labelVi: 'Phòng họp Đa AI & Tài liệu',
        labelEn: 'Multi-AI Room & Docs',
        aiEntryContract: 'Lưu phiên họp đa AI và bản thảo có bằng chứng :8001',
        aiEntryContractEn: 'Persist multi-AI room rounds and BlockNote drafts via :8001',
        legacySources: ['WS_BLOCKNOTE', 'M18_AI_NOTES'],
      },
      {
        sheetId: 'S1.3',
        moduleId: 'M23_LIBRARY',
        labelVi: 'Thư viện Tệp & SOP Chuẩn',
        labelEn: 'Files & SOP Library',
        aiEntryContract: 'Hiển thị tệp và SOP 1 chiều từ SSOT YAML (GP-09)',
        aiEntryContractEn: 'One-way files and SOP catalog synced from SSOT YAML (GP-09)',
        legacySources: ['M23_LIBRARY', 'M10_KNOWLEDGE'],
      },
    ],
  },
  {
    folderId: 'p2-work-projects',
    projectId: 'P2_WORK_PROJECTS',
    code: 'P2',
    titleVi: 'P2 · Work & Cổng Duyệt',
    titleEn: 'P2 · Work & Sovereign Gate',
    commitmentVi: '100% công việc có WRK-UUID, qua GP-07 và chốt Chủ quyền.',
    commitmentEn: '100% tracked WRK-UUID tasks with GP-07 and Sovereign sign-off.',
    coreBlocks: ['B02', 'B07', 'B08'],
    sheets: [
      {
        sheetId: 'S2.1',
        moduleId: 'M15_PROJECT_HUB',
        labelVi: 'Danh mục Dự án & Sản phẩm',
        labelEn: 'Projects & Products',
        aiEntryContract: 'Mọi sản phẩm có PROJECT_MANIFEST.json (EXT_SOCKET_PROJECT_V1)',
        aiEntryContractEn: 'Every product registers PROJECT_MANIFEST.json (EXT_SOCKET_PROJECT_V1)',
        legacySources: ['M15_PROJECT_HUB'],
      },
      {
        sheetId: 'S2.2',
        moduleId: 'M03_WORK',
        labelVi: 'Bảng WRK-* & Cổng Duyệt',
        labelEn: 'WRK-* Board & Gate',
        aiEntryContract: '1 trục 1.LÀM -> 2.XONG -> 3.GP-07 -> 4.CHỐT',
        aiEntryContractEn: 'Single pipeline: IN_PROCESS -> DONE -> GP-07 -> ACCEPTED',
        legacySources: ['M03_WORK', 'M02_DECISIONS'],
      },
      {
        sheetId: 'S2.3',
        moduleId: 'CMD_WORK',
        labelVi: 'Bảng Điều phối Công việc',
        labelEn: 'Work Dispatch Board',
        aiEntryContract: 'Chia luồng việc cho đội quân AI theo mức ưu tiên P0-P2',
        aiEntryContractEn: 'Dispatch priority P0-P2 tasks across AI agents',
        legacySources: ['CMD_WORK'],
      },
      {
        sheetId: 'S2.4',
        moduleId: 'M07_VERIFICATION',
        labelVi: 'Trạm Kiểm Định GP-07',
        labelEn: 'GP-07 QA Station',
        aiEntryContract: 'Builder != Verifier khác họ AI; bắt buộc SHA-256 read-back',
        aiEntryContractEn: 'Cross-family Builder != Verifier with SHA-256 read-back',
        legacySources: ['M07_VERIFICATION'],
      },
    ],
  },
  {
    folderId: 'p3-a2a-automation',
    projectId: 'P3_A2A_AUTOMATION',
    code: 'P3',
    titleVi: 'P3 · A2A & Tự động hóa',
    titleEn: 'P3 · A2A & Automation',
    commitmentVi: 'Điều phối đội AI, chuyển làn $0, khóa tệp và bắt lỗi DLQ.',
    commitmentEn: 'Orchestrate AI fleet, $0 failover, file locks, and DLQ capture.',
    coreBlocks: ['B03', 'B06', 'B10'],
    sheets: [
      {
        sheetId: 'S3.1',
        moduleId: 'WS_ROUTING_43',
        labelVi: '43 Models & Khiên Quota',
        labelEn: '43 Models & Quota Shield',
        aiEntryContract: 'Đọc 1 nguồn Khiên Quota chuẩn từ core/b03 s09 & 4-nhà Free',
        aiEntryContractEn: 'Read quota shield from core/b03 s09 & 4 free cloud vendors',
        legacySources: ['WS_ROUTING_43', 'M12_A2A_INSPECTOR', 'M05_SAFETY_LOCKS'],
      },
      {
        sheetId: 'S3.2',
        moduleId: 'M22_WORKFLOWS',
        labelVi: 'Xưởng Quy trình & Auto-Flow',
        labelEn: 'Workflows & Auto-Flow',
        aiEntryContract: 'Nói tự nhiên sinh sơ đồ 9-Node, Cổng Duyệt và JSON n8n',
        aiEntryContractEn: 'Generate 9-Node DAGs, approval gates, and n8n JSON',
        legacySources: ['M22_WORKFLOWS'],
      },
      {
        sheetId: 'S3.3',
        moduleId: 'M20_AUTOMATION_CONTROL',
        labelVi: 'Tiến trình Nền & Cron',
        labelEn: 'Background Jobs & Cron',
        aiEntryContract: 'Đăng bạ qua AUTOMATION_REGISTRY.yaml có Circuit Breaker',
        aiEntryContractEn: 'Registered in AUTOMATION_REGISTRY.yaml with circuit breaker',
        legacySources: ['M20_AUTOMATION_CONTROL'],
      },
      {
        sheetId: 'S3.4',
        moduleId: 'M14_AGENT_LIVE_TRACE',
        labelVi: 'Live Trace 14 Cột & DLQ',
        labelEn: '14-Col Live Trace & DLQ',
        aiEntryContract: 'Truy vết Job/A2A/Gantt thời gian thực và cách ly DLQ',
        aiEntryContractEn: 'Real-time Job/A2A/Gantt telemetry and DLQ isolation',
        legacySources: ['M14_AGENT_LIVE_TRACE'],
      },
    ],
  },
  {
    folderId: 'p4-truth-governance',
    projectId: 'P4_TRUTH_GOVERNANCE_GEN3',
    code: 'P4',
    titleVi: 'P4 · Chân lý & Luật Gen 3',
    titleEn: 'P4 · Truth & Gen 3 Laws',
    commitmentVi: 'Biên dịch lịch sử chat thành Luật Máy thực thi tự động.',
    commitmentEn: 'Compile chat history into executable Gen 3 machine rules.',
    coreBlocks: ['B03', 'B04', 'B07', 'B08'],
    sheets: [
      {
        sheetId: 'S4.1',
        moduleId: 'M19_CHAT_TRUTH',
        labelVi: 'Chat-to-Truth & Luật Máy Gen 3',
        labelEn: 'Chat-to-Truth & Gen 3 Rules',
        aiEntryContract: 'Khai khoáng 8 AI Homes + Biên dịch Tuyên ngôn -> Luật Thực Thi',
        aiEntryContractEn: 'Mine 8 AI Homes & compile declarations into executable rules',
        legacySources: ['M19_CHAT_TRUTH'],
      },
      {
        sheetId: 'S4.2',
        moduleId: 'SUB_AI_NOTE_SOUL',
        labelVi: 'Sổ Truyền Thừa & Bộ Nhớ 5 Tầng',
        labelEn: 'Soul Ledger & 5-Layer Memory',
        aiEntryContract: 'Lưu giữ nhân cách, tri thức truyền thừa & chỉ số Zero-Memory',
        aiEntryContractEn: 'Retain persona, lineage knowledge, and Zero-Memory metrics',
        legacySources: ['SUB_AI_NOTE_SOUL'],
      },
      {
        sheetId: 'S4.3',
        moduleId: 'SUB_GOVERNANCE_RULES',
        labelVi: 'Máy Quét Tuân Thủ Rule',
        labelEn: 'Governance Rule Scanner',
        aiEntryContract: 'Quét đèn Xanh-Vàng-Đỏ thực thi trên 100% AI theo RON-SHO Standard',
        aiEntryContractEn: 'Live Green-Yellow-Red compliance scan across all AI actors',
        legacySources: ['SUB_GOVERNANCE_RULES'],
      },
    ],
  },
  {
    folderId: 'p5-system-control',
    projectId: 'P5_SYSTEM_CONTROL_COMPLIANCE',
    code: 'P5',
    titleVi: 'P5 · Điều hành Hệ thống & C4',
    titleEn: 'P5 · System Control & C4',
    commitmentVi: 'Sơ đồ 7+1, 10 Core Blocks và Mạch Sống 9 Điểm khớp mã nguồn.',
    commitmentEn: '7+1 topology, 10 Core Blocks, and 9-point health verified in code.',
    coreBlocks: ['B03', 'B07', 'B08', 'B09'],
    sheets: [
      {
        sheetId: 'S5.1',
        moduleId: 'M01_EXECUTIVE',
        labelVi: 'Tổng quan Điều hành',
        labelEn: 'Executive Overview',
        aiEntryContract: 'Chỉ số lãnh đạo tập trung từ Single Vault AIOS.db',
        aiEntryContractEn: 'Central executive metrics sourced from Single Vault AIOS.db',
        legacySources: ['M01_EXECUTIVE'],
      },
      {
        sheetId: 'S5.2',
        moduleId: 'M16_SELF_HEALTH',
        labelVi: 'Sức khỏe Hệ thống & Probes',
        labelEn: 'System Health & Probes',
        aiEntryContract: 'Hợp nhất SRE, Mạng, Uptime và Kiểm thử Chủ động (Probes)',
        aiEntryContractEn: 'Unified SRE telemetry, uptime, and active synthetic probes',
        legacySources: ['M16_SELF_HEALTH', 'M04_AI_FLEET', 'M06_RUNTIME_OPS', 'SUB_CIRCUIT_PROBE'],
      },
      {
        sheetId: 'S5.3',
        moduleId: 'M08_ARCHITECTURE',
        labelVi: 'Kiến trúc Sống 7+1 & C4',
        labelEn: 'Living Arch 7+1 & C4',
        aiEntryContract: 'Vẽ chuẩn 7+1 Topology thật & 10 Core Blocks (B01-B10)',
        aiEntryContractEn: 'Render live 7+1 Topology and 10 Core Blocks (B01-B10)',
        legacySources: ['M08_ARCHITECTURE', 'SUB_LIVING_ARCH_V2', 'SUB_CODE_TOPOLOGY'],
      },
    ],
  },
  {
    folderId: 'p6-arsenal-assets',
    projectId: 'P6_ARSENAL_ASSETS_SETTINGS',
    code: 'P6',
    titleVi: 'P6 · Vũ khí, Giác quan & B09',
    titleEn: 'P6 · Arsenal, Recon & B09',
    commitmentVi: 'Hợp nhất Skills/MCP, Giác quan Vision/Recon và Địa chính 7+1.',
    commitmentEn: 'Unify Skills/MCP, Vision/Recon sensing, and 7+1 territory hygiene.',
    coreBlocks: ['B02', 'B05', 'B09'],
    sheets: [
      {
        sheetId: 'S6.1',
        moduleId: 'M21_SYSTEM_ARSENAL',
        labelVi: 'Kho Vũ Khí, MCP & Giác Quan',
        labelEn: 'Arsenal, MCP & Sensors',
        aiEntryContract: 'Hợp nhất Skills, MCP Bridge và Giác quan Vision + Recon Map B02',
        aiEntryContractEn: 'Unified Skills, MCP Bridge, Vision, and B02 Recon sensors',
        legacySources: ['M21_SYSTEM_ARSENAL', 'SUB_MCP_BRIDGE', 'SUB_AI_MORE_TOOLS'],
      },
      {
        sheetId: 'S6.2',
        moduleId: 'M09_ASSETS',
        labelVi: 'Địa Chính & Cách Ly B09',
        labelEn: 'Assets & B09 Quarantine',
        aiEntryContract: 'Kiểm kê 7+1 và 100% dọn rác qua Cách ly 7 ngày (Quarantine)',
        aiEntryContractEn: '7+1 territory inventory and 7-day quarantine cleanup',
        legacySources: ['M09_ASSETS', 'SUB_BIN_GUARDIAN'],
      },
      {
        sheetId: 'S6.3',
        moduleId: 'M11_REPORTS',
        labelVi: 'Trung tâm Xuất Báo cáo',
        labelEn: 'Report Export Center',
        aiEntryContract: 'Xuất hồ sơ kiểm định HTML/PDF/CSV/JSON kèm mã băm SHA-256',
        aiEntryContractEn: 'Export verified HTML/PDF/CSV/JSON bundles with SHA-256',
        legacySources: ['M11_REPORTS'],
      },
    ],
  },
];

export const GEN3_DUAL_TRACK_JOURNEY: readonly Gen3DualTrackStage[] = [
  { stage: 1, nameVi: 'Vào ca & Nạp luật', nameEn: 'Check-In & Boot Laws', ronSheetId: 'S5.3', ronModuleId: 'M08_ARCHITECTURE', aiBlocks: ['B01', 'B04', 'B03'], sharedTable: 'sessions' },
  { stage: 2, nameVi: 'Phát lệnh & Cấp WRK-*', nameEn: 'Command & Mint WRK-*', ronSheetId: 'S1.1', ronModuleId: 'M17_AI_STEWARD', aiBlocks: ['B02', 'B07'], sharedTable: 'work_queue' },
  { stage: 3, nameVi: 'Điều phối A2A & Khóa tệp', nameEn: 'A2A Routing & File Locks', ronSheetId: 'S3.4', ronModuleId: 'M14_AGENT_LIVE_TRACE', aiBlocks: ['B10', 'B06', 'B05', 'B03'], sharedTable: 'hook_events' },
  { stage: 4, nameVi: 'Kiểm định chéo GP-07', nameEn: 'GP-07 Cross-Verify', ronSheetId: 'S2.4', ronModuleId: 'M07_VERIFICATION', aiBlocks: ['B08', 'B07'], sharedTable: 'work_verifications' },
  { stage: 5, nameVi: 'Chốt Chủ quyền ACCEPTED', nameEn: 'Sovereign ACCEPTED', ronSheetId: 'S2.2', ronModuleId: 'M03_WORK', aiBlocks: ['B02', 'B06', 'B07'], sharedTable: 'work_queue' },
  { stage: 6, nameVi: 'Biên dịch Luật Máy Gen 3', nameEn: 'Compile Gen 3 Rules', ronSheetId: 'S4.1', ronModuleId: 'M19_CHAT_TRUTH', aiBlocks: ['B07', 'B03', 'B08', 'B04'], sharedTable: 'compiled_rules' },
];

export const CANONICAL_7_PLUS_1_TOPOLOGY: readonly CanonicalRootZone[] = [
  { folder: 'governance', kind: 'PRODUCTION', layerGroup: 'GOVERNANCE_AUDIT', roleVi: 'Hiến pháp SYSTEM_LAW, danh bạ dịch vụ, chính sách & manifest', roleEn: 'SYSTEM_LAW constitution, service registry, policies & manifests' },
  { folder: 'core', kind: 'PRODUCTION', layerGroup: 'CORE_ENGINE', roleVi: '10 Mô-đun Lõi (B01–B10) & rào chắn vòng đời', roleEn: '10 Core Blocks (B01–B10) & lifecycle firewall' },
  { folder: 'runtime', kind: 'PRODUCTION', layerGroup: 'RUNTIME_OPS', roleVi: 'Bootstrap, Hooks, MCP Bridge :8001 & Ops', roleEn: 'Bootstrap, Hooks, MCP Bridge :8001 & Ops' },
  { folder: 'capabilities', kind: 'PRODUCTION', layerGroup: 'CORE_ENGINE', roleVi: 'Kho kỹ năng SSOT, Chat Truth & Vision Recon', roleEn: 'SSOT skills, Chat Truth & Vision Recon tools' },
  { folder: 'products', kind: 'PRODUCTION', layerGroup: 'DOMAINS_PRODUCTS', roleVi: 'Sản phẩm ứng dụng & giao diện RON-SHO Workspace', roleEn: 'Application products & RON-SHO Workspace UI' },
  { folder: 'docs', kind: 'PRODUCTION', layerGroup: 'GOVERNANCE_AUDIT', roleVi: 'Bách khoa 10 Blocks, Hiến chương & Runbook', roleEn: '10 Blocks encyclopedia, Charter & Runbooks' },
  { folder: 'tests', kind: 'PRODUCTION', layerGroup: 'GOVERNANCE_AUDIT', roleVi: 'Kiểm thử hợp đồng, hồi quy & cổng kiến trúc', roleEn: 'Contract tests, regressions & architecture gates' },
  { folder: 'sandbox', kind: 'SANDBOX', layerGroup: 'SANDBOX_EXTERNAL', roleVi: 'Vùng thử nghiệm cách ly (+1) — cấm import ngược', roleEn: 'Isolated sandbox (+1) — reverse imports blocked' },
];

export const GEN3_UNIFIED_METRICS = {
  projectsCount: GEN3_SIX_PROJECTS.length,
  sheetsCount: GEN3_SIX_PROJECTS.reduce((acc, p) => acc + p.sheets.length, 0),
  moreDrawerEliminated: true,
  coveredAiCount: RONSHO_COVERED_AI_SCOPES.length,
  topologyZones: CANONICAL_7_PLUS_1_TOPOLOGY.length,
} as const;
