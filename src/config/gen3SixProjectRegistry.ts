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
    titleVi: 'P1 · Không gian & AI',
    titleEn: 'P1 · Workspace & AI',
    commitmentVi: 'Cổng chính ra lệnh AI, họp đa tác nhân và tra cứu tài liệu.',
    commitmentEn: 'Primary entry for AI chat, multi-agent rooms, and SOP docs.',
    coreBlocks: ['B01', 'B02', 'B04'],
    sheets: [
      {
        sheetId: 'S1.1',
        moduleId: 'M17_AI_STEWARD',
        labelVi: 'Hội thoại AI',
        labelEn: 'AI Chat',
        aiEntryContract: 'Gắn định danh công việc khi thực thi và tự đặt tên phiên 3-7 từ',
        aiEntryContractEn: 'Bind execution work IDs and auto-title sessions in 3-7 words',
        legacySources: ['M17_AI_STEWARD'],
      },
      {
        sheetId: 'S1.2',
        moduleId: 'WS_BLOCKNOTE',
        labelVi: 'Phòng họp Đa AI',
        labelEn: 'Multi-Agent Room',
        aiEntryContract: 'Lưu phiên họp đa AI theo vai trò và bản thảo tài liệu',
        aiEntryContractEn: 'Persist multi-agent role rounds and collaborative documents',
        legacySources: ['WS_BLOCKNOTE', 'M18_AI_NOTES'],
      },
      {
        sheetId: 'S1.3',
        moduleId: 'M23_LIBRARY',
        labelVi: 'Tài liệu & Quy trình',
        labelEn: 'Documents & SOPs',
        aiEntryContract: 'Kho tài liệu và quy trình vận hành đồng bộ chuẩn',
        aiEntryContractEn: 'Unified files and standard operating procedures library',
        legacySources: ['M23_LIBRARY', 'M10_KNOWLEDGE'],
      },
    ],
  },
  {
    folderId: 'p2-work-projects',
    projectId: 'P2_WORK_PROJECTS',
    code: 'P2',
    titleVi: 'P2 · Công việc & Duyệt',
    titleEn: 'P2 · Tasks & Approvals',
    commitmentVi: 'Theo dõi 100% đầu việc, kiểm định độc lập và chốt Chủ quyền.',
    commitmentEn: 'End-to-end task tracking, independent QA, and Sovereign sign-off.',
    coreBlocks: ['B02', 'B07', 'B08'],
    sheets: [
      {
        sheetId: 'S2.1',
        moduleId: 'M15_PROJECT_HUB',
        labelVi: 'Dự án & Sản phẩm',
        labelEn: 'Projects & Products',
        aiEntryContract: 'Quản lý danh mục dự án, sản phẩm và mục tiêu triển khai',
        aiEntryContractEn: 'Manage registered projects, products, and delivery goals',
        legacySources: ['M15_PROJECT_HUB'],
      },
      {
        sheetId: 'S2.2',
        moduleId: 'M03_WORK',
        labelVi: 'Bảng Công việc',
        labelEn: 'Task Board',
        aiEntryContract: 'Quy trình chuẩn: Đang làm -> Hoàn tất -> Kiểm định -> Chốt',
        aiEntryContractEn: 'Standard lifecycle: In Process -> Done -> Verified -> Accepted',
        legacySources: ['M03_WORK', 'M02_DECISIONS'],
      },
      {
        sheetId: 'S2.3',
        moduleId: 'CMD_WORK',
        labelVi: 'Điều phối Công việc',
        labelEn: 'Task Dispatch',
        aiEntryContract: 'Phân bổ đầu việc theo ma trận ưu tiên P0-P3 và tiến độ',
        aiEntryContractEn: 'Dispatch priority P0-P3 tasks across AI actors',
        legacySources: ['CMD_WORK'],
      },
      {
        sheetId: 'S2.4',
        moduleId: 'M07_VERIFICATION',
        labelVi: 'Kiểm định Chất lượng',
        labelEn: 'Quality Assurance',
        aiEntryContract: 'Người làm khác người kiểm định khác họ AI với mã băm SHA-256',
        aiEntryContractEn: 'Cross-family independent verification with SHA-256 read-back',
        legacySources: ['M07_VERIFICATION'],
      },
    ],
  },
  {
    folderId: 'p3-a2a-automation',
    projectId: 'P3_A2A_AUTOMATION',
    code: 'P3',
    titleVi: 'P3 · Mô hình & Tự động',
    titleEn: 'P3 · Models & Automation',
    commitmentVi: 'Định tuyến mô hình tối ưu, dựng tự động hóa và theo dõi thực thi.',
    commitmentEn: 'Optimize model routing, build automations, and trace execution.',
    coreBlocks: ['B03', 'B06', 'B10'],
    sheets: [
      {
        sheetId: 'S3.1',
        moduleId: 'WS_ROUTING_43',
        labelVi: 'Định tuyến Mô hình',
        labelEn: 'Model Routing',
        aiEntryContract: 'Quản lý bể khóa đa hãng, hạn mức và chuyển làn dự phòng',
        aiEntryContractEn: 'Manage multi-vendor API keys, quotas, and failover pools',
        legacySources: ['WS_ROUTING_43', 'M12_A2A_INSPECTOR', 'M05_SAFETY_LOCKS'],
      },
      {
        sheetId: 'S3.2',
        moduleId: 'M22_WORKFLOWS',
        labelVi: 'Tạo Tự động hóa',
        labelEn: 'Automation Builder',
        aiEntryContract: 'Thiết lập quy trình tự động 4 bước có lịch chạy và phanh quota',
        aiEntryContractEn: '4-step guided automation setup with schedules and quota guards',
        legacySources: ['M22_WORKFLOWS'],
      },
      {
        sheetId: 'S3.3',
        moduleId: 'M20_AUTOMATION_CONTROL',
        labelVi: 'Lịch chạy Tự động',
        labelEn: 'Scheduled Jobs',
        aiEntryContract: 'Runtime kép: Giám sát vận hành quy trình & Giám sát 9 điểm AI',
        aiEntryContractEn: 'Dual runtime: Operational job monitor & 9-point AI policy monitor',
        legacySources: ['M20_AUTOMATION_CONTROL'],
      },
      {
        sheetId: 'S3.4',
        moduleId: 'M14_AGENT_LIVE_TRACE',
        labelVi: 'Nhật ký Thực thi',
        labelEn: 'Execution Trace',
        aiEntryContract: 'Theo dõi luồng chạy tác nhân thời gian thực và hàng đợi lỗi',
        aiEntryContractEn: 'Real-time agent execution stream and error recovery queue',
        legacySources: ['M14_AGENT_LIVE_TRACE'],
      },
    ],
  },
  {
    folderId: 'p4-truth-governance',
    projectId: 'P4_TRUTH_GOVERNANCE_GEN3',
    code: 'P4',
    titleVi: 'P4 · Quản trị & Tri thức',
    titleEn: 'P4 · Governance & Memory',
    commitmentVi: 'Giám sát tuân thủ đa AI, chuẩn hóa quy tắc và lưu giữ ngữ cảnh.',
    commitmentEn: 'Monitor multi-AI compliance, compile rules, and persist context.',
    coreBlocks: ['B03', 'B04', 'B07', 'B08'],
    sheets: [
      {
        sheetId: 'S4.1',
        moduleId: 'M19_CHAT_TRUTH',
        labelVi: 'Biên dịch Quy tắc',
        labelEn: 'Rules Compiler',
        aiEntryContract: 'Khai thác lịch sử hội thoại và biên dịch thành quy tắc kiểm tra',
        aiEntryContractEn: 'Extract conversation decisions into executable compliance rules',
        legacySources: ['M19_CHAT_TRUTH'],
      },
      {
        sheetId: 'S4.2',
        moduleId: 'SUB_AI_NOTE_SOUL',
        labelVi: 'Bộ nhớ & Ngữ cảnh',
        labelEn: 'Memory & Context',
        aiEntryContract: 'Lưu giữ tri thức dài hạn và hồ sơ vận hành nhất quán',
        aiEntryContractEn: 'Retain long-term operational knowledge and consistent persona',
        legacySources: ['SUB_AI_NOTE_SOUL'],
      },
      {
        sheetId: 'S4.3',
        moduleId: 'SUB_GOVERNANCE_RULES',
        labelVi: 'Quét Tuân thủ',
        labelEn: 'Compliance Scanner',
        aiEntryContract: 'Giám sát đường thẳng 9 điểm áp cơ chế cho ChatGPT, Gemini, Claude',
        aiEntryContractEn: '9-point policy enforcement runtime across ChatGPT, Gemini, Claude',
        legacySources: ['SUB_GOVERNANCE_RULES'],
      },
    ],
  },
  {
    folderId: 'p5-system-control',
    projectId: 'P5_SYSTEM_CONTROL_COMPLIANCE',
    code: 'P5',
    titleVi: 'P5 · Vận hành Hệ thống',
    titleEn: 'P5 · System Operations',
    commitmentVi: 'Tổng quan chỉ số điều hành, sức khỏe dịch vụ và bản đồ kiến trúc.',
    commitmentEn: 'Executive KPIs, live service health, and system architecture maps.',
    coreBlocks: ['B03', 'B07', 'B08', 'B09'],
    sheets: [
      {
        sheetId: 'S5.1',
        moduleId: 'M01_EXECUTIVE',
        labelVi: 'Tổng quan Điều hành',
        labelEn: 'Executive Dashboard',
        aiEntryContract: 'Tổng hợp chỉ số lãnh đạo từ cơ sở dữ liệu hợp nhất',
        aiEntryContractEn: 'Consolidated executive KPIs from unified operational storage',
        legacySources: ['M01_EXECUTIVE'],
      },
      {
        sheetId: 'S5.2',
        moduleId: 'M16_SELF_HEALTH',
        labelVi: 'Sức khỏe Hệ thống',
        labelEn: 'System Health',
        aiEntryContract: 'Kiểm tra tình trạng dịch vụ, độ trễ mạng và cảnh báo chủ động',
        aiEntryContractEn: 'Live service health checks, network latency, and synthetic probes',
        legacySources: ['M16_SELF_HEALTH', 'M04_AI_FLEET', 'M06_RUNTIME_OPS', 'SUB_CIRCUIT_PROBE'],
      },
      {
        sheetId: 'S5.3',
        moduleId: 'M08_ARCHITECTURE',
        labelVi: 'Kiến trúc Hệ thống',
        labelEn: 'System Architecture',
        aiEntryContract: 'Bản đồ phân vùng kho mã nguồn và ranh giới mô-đun độc lập',
        aiEntryContractEn: 'Repository boundary map and independent module dependency graph',
        legacySources: ['M08_ARCHITECTURE', 'SUB_LIVING_ARCH_V2', 'SUB_CODE_TOPOLOGY'],
      },
    ],
  },
  {
    folderId: 'p6-arsenal-assets',
    projectId: 'P6_ARSENAL_ASSETS_SETTINGS',
    code: 'P6',
    titleVi: 'P6 · Tích hợp & Tài sản',
    titleEn: 'P6 · Integrations & Assets',
    commitmentVi: 'Quản lý công cụ tích hợp, danh mục tài sản và xuất báo cáo.',
    commitmentEn: 'Manage external integrations, asset inventory, and report exports.',
    coreBlocks: ['B02', 'B05', 'B09'],
    sheets: [
      {
        sheetId: 'S6.1',
        moduleId: 'M21_SYSTEM_ARSENAL',
        labelVi: 'Công cụ & Tích hợp',
        labelEn: 'Tools & Integrations',
        aiEntryContract: 'Danh mục kỹ năng, cổng kết nối MCP và tiện ích mở rộng',
        aiEntryContractEn: 'Skills registry, MCP integrations, and runtime diagnostic tools',
        legacySources: ['M21_SYSTEM_ARSENAL', 'SUB_MCP_BRIDGE', 'SUB_AI_MORE_TOOLS'],
      },
      {
        sheetId: 'S6.2',
        moduleId: 'M09_ASSETS',
        labelVi: 'Quản trị Tài sản',
        labelEn: 'Asset Inventory',
        aiEntryContract: 'Kiểm kê tài sản kho mã và dọn dẹp an toàn qua vùng cách ly 7 ngày',
        aiEntryContractEn: 'Repository inventory and safe 7-day quarantine cleanup',
        legacySources: ['M09_ASSETS', 'SUB_BIN_GUARDIAN'],
      },
      {
        sheetId: 'S6.3',
        moduleId: 'M11_REPORTS',
        labelVi: 'Báo cáo & Xuất tệp',
        labelEn: 'Reports & Exports',
        aiEntryContract: 'Xuất hồ sơ kiểm định HTML/PDF/CSV/JSON kèm chữ ký SHA-256',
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
