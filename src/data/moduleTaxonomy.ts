import type { ModuleId } from '../types/controlCenter';
import type { WorkspaceDomainId } from './backendArchitectureSpec';

export type { WorkspaceDomainId };

export type ModuleClusterId =
  | 'SYS_CORE'
  | 'SYS_CMD5'
  | 'AI_CHAT'
  | 'PRJ_CORE'
  | 'PUB';

export interface WorkspaceDomainMeta {
  id: WorkspaceDomainId;
  shortCode: string;
  labelVi: string;
  labelEn: string;
  taglineVi: string;
  taglineEn: string;
  defaultModuleId: ModuleId;
}

export interface ModuleClusterMeta {
  id: ModuleClusterId;
  domainId: WorkspaceDomainId;
  groupKey: string;
  labelVi: string;
  labelEn: string;
  taglineVi: string;
  taglineEn: string;
}

export interface ModuleTaxonomyEntry {
  id: ModuleId;
  code: string;
  domainId: string;
  workspaceDomain: WorkspaceDomainId;
  reportCode: string;
  clusterId: ModuleClusterId;
  groupKey: string;
  group: string;
  label: string;
  shortLabel: string;
  description: string;
}

/**
 * RONSHO-CENTER CONTROL — Standardized 3-Folder Report Architecture (v4.0):
 * 1. System Control (REPORTS · SYS): 8 Core Operational Control Reports (SYS-01..SYS-08):
 *    - SYS-01: Tổng quan Điều hành (M01_EXECUTIVE)
 *    - SYS-02: Công việc & Phê duyệt (M03_WORK)
 *    - SYS-03: Điều độ & Biểu đồ Đa chiều (CMD_WORK)
 *    - SYS-04: Quản trị Tài sản (M09_ASSETS)
 *    - SYS-05: Giám sát Hệ thống (5-Trụ) (M16_SELF_HEALTH)
 *    - SYS-06: Nhật ký Thực thi (M14_AGENT_LIVE_TRACE)
 *    - SYS-07: Kiến trúc Hệ thống (M08_ARCHITECTURE)
 *    - SYS-08: Automation & Worker (M20_AUTOMATION_CONTROL)
 * 2. Workspace AI (AI_WORKSPACE · AI): 5 AI Workspace Reports (including M21_SYSTEM_ARSENAL)
 * 3. More (PROJECTS · MORE): 15 Reports (4 remaining reports + 11 extracted sub-reports)
 */
export const SYSTEM_CONTROL_MODULE_IDS: readonly ModuleId[] = [
  'M01_EXECUTIVE',
  'M03_WORK',
  'CMD_WORK',
  'M09_ASSETS',
  'M16_SELF_HEALTH',
  'M14_AGENT_LIVE_TRACE',
  'M08_ARCHITECTURE',
  'M20_AUTOMATION_CONTROL',
] as const;

export const WORKSPACE_DOMAINS: readonly WorkspaceDomainMeta[] = [
  {
    id: 'REPORTS',
    shortCode: 'SYS',
    labelVi: 'System Control',
    labelEn: 'System Control',
    taglineVi: '8 báo cáo điều hành hệ thống cốt lõi (SYS-01 → SYS-08)',
    taglineEn: '8 core system control reports (SYS-01 → SYS-08)',
    defaultModuleId: 'M01_EXECUTIVE',
  },
  {
    id: 'AI_WORKSPACE',
    shortCode: 'AI',
    labelVi: 'Workspace AI',
    labelEn: 'Workspace AI',
    taglineVi: 'AI Chat · Routing 43 · BlockNote · 3D Topology · System Arsenal',
    taglineEn: 'AI Chat · Routing 43 · BlockNote · 3D Topology · System Arsenal',
    defaultModuleId: 'M17_AI_STEWARD',
  },
  {
    id: 'PROJECTS',
    shortCode: 'MORE',
    labelVi: 'More',
    labelEn: 'More',
    taglineVi: 'Toàn bộ báo cáo mở rộng & báo cáo con tách độc lập',
    taglineEn: 'All remaining & extracted sub-reports',
    defaultModuleId: 'M15_PROJECT_HUB',
  },
] as const;

export const MODULE_CLUSTERS: readonly ModuleClusterMeta[] = [
  // FOLDER 1 · SYSTEM CONTROL (8 Core Operational Control Reports · Zero Overlap)
  {
    id: 'SYS_CORE',
    domainId: 'REPORTS',
    groupKey: 'group.sys_core',
    labelVi: 'System Control',
    labelEn: 'System Control',
    taglineVi: '8 báo cáo điều hành hệ thống cốt lõi (SYS-01 → SYS-08)',
    taglineEn: '8 core system control reports (SYS-01 → SYS-08)',
  },

  // DOMAIN 2 · AI (Untouched)
  {
    id: 'AI_CHAT',
    domainId: 'AI_WORKSPACE',
    groupKey: 'group.ai_chat',
    labelVi: 'AI Chat',
    labelEn: 'AI Chat',
    taglineVi: 'Khung Chat AI tinh gọn kiểu Kilo',
    taglineEn: 'Streamlined Kilo-style AI Chat',
  },

  // DOMAIN 3 · PROJECT (Untouched)
  {
    id: 'PRJ_CORE',
    domainId: 'PROJECTS',
    groupKey: 'group.prj',
    labelVi: 'Không gian Dự án Sống',
    labelEn: 'Live Project Space',
    taglineVi: 'Khởi tạo, nạp JSON & điều phối dự án sống qua A2A',
    taglineEn: 'Create, import JSON & run live projects via A2A',
  },
  {
    id: 'PUB',
    domainId: 'PROJECTS',
    groupKey: 'group.pub',
    labelVi: 'Tri thức & Xuất bản Dự án',
    labelEn: 'Knowledge & Project Publishing',
    taglineVi: '24 Quy trình OW/SOP & Studio Xuất bản HTML / CSV / JSON / PDF',
    taglineEn: '24 OWs/SOPs & Domain-Scoped Studio · HTML / CSV / JSON / PDF',
  },
] as const;

export const CANONICAL_MODULE_TAXONOMY: readonly ModuleTaxonomyEntry[] = [
  // ── SYSTEM CONTROL · 8 CORE OPERATIONAL CONTROL REPORTS (SYS-01 → SYS-08) ──
  {
    id: 'M01_EXECUTIVE',
    code: 'S1',
    domainId: 'SYS-01',
    workspaceDomain: 'REPORTS',
    reportCode: 'SYS-01',
    clusterId: 'SYS_CORE',
    groupKey: 'group.sys_core',
    group: 'System Control',
    label: 'Tổng quan Điều hành',
    shortLabel: 'Tổng quan Điều hành',
    description: 'Toàn cảnh 3 thư mục vận hành, chỉ số sức khỏe 3 giây, tiến độ Wave 4/5, vòng đời 7 chặng công việc và lưới nhịp đập phân khu.',
  },
  {
    id: 'M03_WORK',
    code: 'S2',
    domainId: 'SYS-02',
    workspaceDomain: 'REPORTS',
    reportCode: 'SYS-02',
    clusterId: 'SYS_CORE',
    groupKey: 'group.sys_core',
    group: 'System Control',
    label: 'Công việc & Phê duyệt',
    shortLabel: 'Công việc & Phê duyệt',
    description: 'Biểu đồ Recharts đa chiều 4 góc nhìn (Vòng đời, Ưu tiên P0–P2, Tải AI, Xu hướng SLA), hàng đợi phê duyệt T4 và sổ kiểm định GP-07.',
  },
  {
    id: 'CMD_WORK',
    code: 'S3',
    domainId: 'SYS-03',
    workspaceDomain: 'REPORTS',
    reportCode: 'SYS-03',
    clusterId: 'SYS_CORE',
    groupKey: 'group.sys_core',
    group: 'System Control',
    label: 'Điều độ & Biểu đồ Đa chiều',
    shortLabel: 'Điều độ & Biểu đồ Đa chiều',
    description: 'Bảng điều độ 8 trạm và 9 góc nhìn đa chiều: Kanban, Bảng tiến độ, Ma trận Q1–Q4, Gantt, Lĩnh vực, Sự cố, Checklist, RACI và Biểu đồ KPI.',
  },
  {
    id: 'M09_ASSETS',
    code: 'S4',
    domainId: 'SYS-04',
    workspaceDomain: 'REPORTS',
    reportCode: 'SYS-04',
    clusterId: 'SYS_CORE',
    groupKey: 'group.sys_core',
    group: 'System Control',
    label: 'Quản trị Tài sản',
    shortLabel: 'Quản trị Tài sản',
    description: 'Sổ tài sản thống nhất chuẩn B09: 2,115 tài sản AIOS.db, 55 công cụ MCP, 80 kỹ năng SSOT, 35 quy trình, 20 thẻ Registry, Sản phẩm và Khối lõi.',
  },
  {
    id: 'M16_SELF_HEALTH',
    code: 'S5',
    domainId: 'SYS-05',
    workspaceDomain: 'REPORTS',
    reportCode: 'SYS-05',
    clusterId: 'SYS_CORE',
    groupKey: 'group.sys_core',
    group: 'System Control',
    label: 'Giám sát Hệ thống (5-Trụ)',
    shortLabel: 'Giám sát Hệ thống (5-Trụ)',
    description: 'Giám sát sức khỏe 5 trụ, Bơm xung Mạch sống 3 chế độ, phiên AI, khóa file FCFS, hạ tầng 4-Hop, OEE 24h và A2A DLQ.',
  },
  {
    id: 'M14_AGENT_LIVE_TRACE',
    code: 'S6',
    domainId: 'SYS-06',
    workspaceDomain: 'REPORTS',
    reportCode: 'SYS-06',
    clusterId: 'SYS_CORE',
    groupKey: 'group.sys_core',
    group: 'System Control',
    label: 'Nhật ký Thực thi',
    shortLabel: 'Nhật ký Thực thi',
    description: 'Theo dõi luồng thực thi thời gian thực SSE của toàn bộ tác nhân AI theo 3 phân khu, Đăng kiểm 10 Khối Canary và xuất CSV.',
  },
  {
    id: 'M08_ARCHITECTURE',
    code: 'S7',
    domainId: 'SYS-07',
    workspaceDomain: 'REPORTS',
    reportCode: 'SYS-07',
    clusterId: 'SYS_CORE',
    groupKey: 'group.sys_core',
    group: 'System Control',
    label: 'Kiến trúc Hệ thống',
    shortLabel: 'Kiến trúc Hệ thống',
    description: 'Bản đồ Hệ Điều Hành AI 4 Tầng + 2 Ray Dọc, Mạch Source Code (AST · API · DB · Blast Radius), Xuất C4/Archify, 13 hợp đồng và Cầu nối MCP.',
  },
  {
    id: 'M20_AUTOMATION_CONTROL',
    code: 'S8',
    domainId: 'SYS-08',
    workspaceDomain: 'REPORTS',
    reportCode: 'SYS-08',
    clusterId: 'SYS_CORE',
    groupKey: 'group.sys_core',
    group: 'System Control',
    label: 'Automation & Worker',
    shortLabel: 'Automation & Worker',
    description: 'Giám sát 6 lớp kích hoạt tự động: Trung tâm Worker, Hook 5 trạm, Lịch Windows, Dịch vụ thường trực, A2A GP-07 và 14 tuyến định tuyến sống.',
  },
  {
    id: 'M21_SYSTEM_ARSENAL',
    code: 'AI5',
    domainId: 'AI-05',
    workspaceDomain: 'AI_WORKSPACE',
    reportCode: 'AI-05',
    clusterId: 'AI_CHAT',
    groupKey: 'group.ai_chat',
    group: 'Workspace AI',
    label: 'System Arsenal',
    shortLabel: 'System Arsenal',
    description: 'Kho vũ khí công cụ AI (Tier-1/Core/Lazy MCP), 80 kỹ năng SSOT, Vault SQLite và trạng thái nguồn trung thực (LIVE / STALE / QUERY_ERROR).',
  },

  // ── AI · UNIFIED WORKSPACE AI MODULES ──
  {
    id: 'M17_AI_STEWARD',
    code: 'AI1',
    domainId: 'AI-01',
    workspaceDomain: 'AI_WORKSPACE',
    reportCode: 'AI-01',
    clusterId: 'AI_CHAT',
    groupKey: 'group.ai_chat',
    group: 'Workspace AI',
    label: 'Khung Chat AI & Steward',
    shortLabel: 'AI Chat & Steward',
    description: 'Khung Chat AI hợp nhất kết nối đa Provider & Model, hỗ trợ chế độ Cloud Preview không cần Paid API Key.',
  },
  {
    id: 'WS_ROUTING_43',
    code: 'AI2',
    domainId: 'AI-02',
    workspaceDomain: 'AI_WORKSPACE',
    reportCode: 'AI-02',
    clusterId: 'AI_CHAT',
    groupKey: 'group.ai_chat',
    group: 'Workspace AI',
    label: 'Visual Routing Studio (43 Models)',
    shortLabel: 'Routing Studio 43',
    description: 'Bản đồ định tuyến trực quan 43 Model trên 4 Cloud Free Pools, sơ đồ chuỗi dự phòng và lọc nhanh theo năng lực.',
  },
  {
    id: 'WS_BLOCKNOTE',
    code: 'AI3',
    domainId: 'AI-03',
    workspaceDomain: 'AI_WORKSPACE',
    reportCode: 'AI-03',
    clusterId: 'AI_CHAT',
    groupKey: 'group.ai_chat',
    group: 'Workspace AI',
    label: 'BlockNote Studio',
    shortLabel: 'BlockNote Studio',
    description: 'Trình soạn thảo tài liệu khối BlockNote (Mantine 9) tách sạch CSS Tailwind 4, tích hợp trợ lý AI viết trực tiếp.',
  },
  {
    id: 'WS_TOPOLOGY_3D',
    code: 'AI4',
    domainId: 'AI-04',
    workspaceDomain: 'AI_WORKSPACE',
    reportCode: 'AI-04',
    clusterId: 'AI_CHAT',
    groupKey: 'group.ai_chat',
    group: 'Workspace AI',
    label: 'Đồ họa 3D Topology',
    shortLabel: '3D Topology',
    description: 'Không gian trực quan hóa cấu trúc mạng lưới 3 Miền & nút vận hành bằng Three.js (lazy-loaded).',
  },

  // ── PROJECT · UNTOUCHED ──
  {
    id: 'M19_CHAT_TRUTH',
    code: 'P4',
    domainId: 'PRJ-04',
    workspaceDomain: 'PROJECTS',
    reportCode: 'PRJ-04',
    clusterId: 'PRJ_CORE',
    groupKey: 'group.prj',
    group: 'Không gian Dự án Sống',
    label: 'Chat-to-Truth & Domino',
    shortLabel: 'Chat-to-Truth',
    description: 'Khai khoáng Tri thức Ngữ nghĩa từ kho chat: Diễn giải LLM, Bàn cờ Domino, Kho Ý tưởng sạch và Sổ Phát ngôn / Mâu thuẫn.',
  },
  {
    id: 'M15_PROJECT_HUB',
    code: 'P1',
    domainId: 'PRJ-01',
    workspaceDomain: 'PROJECTS',
    reportCode: 'PRJ-01',
    clusterId: 'PRJ_CORE',
    groupKey: 'group.prj',
    group: 'Không gian Dự án Sống',
    label: 'Không gian Dự án Sống',
    shortLabel: 'Dự án Sống',
    description: 'Khu vực trống sẵn sàng tiếp nhận, nạp JSON và vận hành các dự án sống qua A2A.',
  },
  {
    id: 'M10_KNOWLEDGE',
    code: 'P2',
    domainId: 'PRJ-02',
    workspaceDomain: 'PROJECTS',
    reportCode: 'PRJ-02',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'Tri thức & Xuất bản Dự án',
    label: 'Quy trình & Tri thức',
    shortLabel: 'Quy trình & SOP',
    description: 'Kho quy trình hoạt động thực tế (ẩn stub cũ), 288 Hiến chương & SOP và hồ sơ bàn giao Gen-2.',
  },
  {
    id: 'M11_REPORTS',
    code: 'P3',
    domainId: 'PRJ-03',
    workspaceDomain: 'PROJECTS',
    reportCode: 'PRJ-03',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Xuất bản Báo cáo',
    shortLabel: 'Xuất bản Báo cáo',
    description: 'Studio xuất báo cáo dạng HTML, CSV, JSON, PDF.',
  },

  // ── MORE · TÁCH RIÊNG TOÀN BỘ BÁO CÁO CON / BÁO CÁO ẨN ──
  {
    id: 'M18_AI_NOTES',
    code: 'MR-05',
    domainId: 'MORE-05',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-05',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Note AI & Bảng vẽ Canvas',
    shortLabel: 'Note AI & Canvas',
    description: 'Trình ghi chú AI, biểu đồ và bảng vẽ Canvas độc lập (tách khỏi trang AI Chat).',
  },
  {
    id: 'M07_VERIFICATION',
    code: 'MR-06',
    domainId: 'MORE-06',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-06',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Kiểm định Độc lập GP-07',
    shortLabel: 'Kiểm định GP-07',
    description: 'Sổ biên lai xác minh độc lập GP-07 và công việc VERIFIED chờ xác nhận chéo (tách từ M03).',
  },
  {
    id: 'M05_SAFETY_LOCKS',
    code: 'MR-07',
    domainId: 'MORE-07',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-07',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Phiên AI & Khóa File FCFS',
    shortLabel: 'Phiên AI & Khóa File',
    description: 'Báo cáo phiên AI trực tuyến, khóa tệp FCFS và xung đột khóa (tách từ Giám sát 5-Trụ).',
  },
  {
    id: 'M06_RUNTIME_OPS',
    code: 'MR-08',
    domainId: 'MORE-08',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-08',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Hạ tầng 4-Hop · Gatus · OEE',
    shortLabel: 'Hạ tầng 4-Hop · OEE',
    description: 'Báo cáo độ trễ 4-Hop, trạng thái Gatus và hiệu suất OEE 24h (tách từ Giám sát 5-Trụ).',
  },
  {
    id: 'M12_A2A_INSPECTOR',
    code: 'MR-09',
    domainId: 'MORE-09',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-09',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'A2A Protocol & Sự cố',
    shortLabel: 'A2A & Sự cố',
    description: 'Kiểm định đội tác nhân A2A, hàng đợi DLQ và sự cố hạ tầng (tách từ Giám sát 5-Trụ).',
  },
  {
    id: 'SUB_CIRCUIT_PROBE',
    code: 'MR-10',
    domainId: 'MORE-10',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-10',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Bơm xung Mạch sống (Circuit Probe)',
    shortLabel: 'Bơm xung Mạch sống',
    description: 'Báo cáo kiểm thử 3 chế độ mạch sống Automation, 10 Core và BOX_CONTRACT (tách từ M16).',
  },
  {
    id: 'SUB_CODE_TOPOLOGY',
    code: 'MR-11',
    domainId: 'MORE-11',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-11',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Mạch Source Code (AST · API · DB)',
    shortLabel: 'Mạch Source Code',
    description: 'Bản đồ phụ thuộc mã nguồn AST, API, DB và Blast Radius (tách từ Kiến trúc Hệ thống).',
  },
  {
    id: 'SUB_MCP_BRIDGE',
    code: 'MR-12',
    domainId: 'MORE-12',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-12',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Cầu nối MCP & Công cụ AI',
    shortLabel: 'Cầu nối MCP',
    description: 'Hồ sơ cầu nối MCP đa phiên :8001 và góc nhìn 6 công cụ kỹ thuật AI (tách từ Kiến trúc Hệ thống).',
  },
  {
    id: 'SUB_BIN_GUARDIAN',
    code: 'MR-13',
    domainId: 'MORE-13',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-13',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Thủ vệ BIN (Bin Guardian)',
    shortLabel: 'Thủ vệ BIN',
    description: 'Báo cáo giám sát khu vực cách ly tệp BIN và nhật ký an toàn (tách từ Kiến trúc Hệ thống).',
  },
  {
    id: 'SUB_AI_NOTE_SOUL',
    code: 'MR-14',
    domainId: 'MORE-14',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-14',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Note & Soul 5-Tầng (AI)',
    shortLabel: 'Note & Soul 5-Tầng',
    description: 'Sổ tay tri thức và cấu hình Soul 5 tầng cho trợ lý AI (tách từ AI Chat & Steward).',
  },
  {
    id: 'SUB_AI_MORE_TOOLS',
    code: 'MR-15',
    domainId: 'MORE-15',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-15',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Kho 9 Công cụ AI Mở rộng',
    shortLabel: 'Kho 9 Công cụ AI',
    description: '8 Key L&D, Pipeline Chat, Spaces, Plan, Auto 24/7, Fleet, Plugins, Changelog, Design Contract (tách từ M17).',
  },
] as const;

export function getWorkspaceDomainMeta(domainId: WorkspaceDomainId): WorkspaceDomainMeta {
  return WORKSPACE_DOMAINS.find((d) => d.id === domainId) ?? WORKSPACE_DOMAINS[0];
}

export function getClustersByDomain(domainId: WorkspaceDomainId): ModuleClusterMeta[] {
  return MODULE_CLUSTERS.filter((c) => c.domainId === domainId);
}

export function getModulesByDomain(domainId: WorkspaceDomainId): ModuleTaxonomyEntry[] {
  return CANONICAL_MODULE_TAXONOMY.filter((m) => m.workspaceDomain === domainId);
}

export function getModuleWorkspaceDomain(moduleId: ModuleId): WorkspaceDomainId {
  if (
    moduleId === 'M17_AI_STEWARD' ||
    moduleId === 'WS_ROUTING_43' ||
    moduleId === 'WS_BLOCKNOTE' ||
    moduleId === 'WS_TOPOLOGY_3D' ||
    moduleId === 'M21_SYSTEM_ARSENAL'
  ) {
    return 'AI_WORKSPACE';
  }
  if (
    moduleId === 'M15_PROJECT_HUB' ||
    moduleId === 'M19_CHAT_TRUTH' ||
    moduleId === 'M10_KNOWLEDGE' ||
    moduleId === 'M11_REPORTS' ||
    moduleId === 'M18_AI_NOTES' ||
    moduleId === 'M07_VERIFICATION' ||
    moduleId === 'M05_SAFETY_LOCKS' ||
    moduleId === 'M06_RUNTIME_OPS' ||
    moduleId === 'M12_A2A_INSPECTOR' ||
    moduleId === 'SUB_CIRCUIT_PROBE' ||
    moduleId === 'SUB_CODE_TOPOLOGY' ||
    moduleId === 'SUB_MCP_BRIDGE' ||
    moduleId === 'SUB_BIN_GUARDIAN' ||
    moduleId === 'SUB_AI_NOTE_SOUL' ||
    moduleId === 'SUB_AI_MORE_TOOLS'
  ) {
    return 'PROJECTS';
  }
  return 'REPORTS';
}

export function getClusterMeta(clusterId: ModuleClusterId): ModuleClusterMeta {
  return MODULE_CLUSTERS.find((c) => c.id === clusterId) ?? MODULE_CLUSTERS[0];
}

export function getModulesByCluster(clusterId: ModuleClusterId): ModuleTaxonomyEntry[] {
  return CANONICAL_MODULE_TAXONOMY.filter((m) => m.clusterId === clusterId);
}

export function getCanonicalModuleIndex(moduleId: ModuleId): number {
  const directIdx = CANONICAL_MODULE_TAXONOMY.findIndex((m) => m.id === moduleId);
  if (directIdx !== -1) return directIdx;
  const legacyAlias: ModuleId =
    moduleId === 'M02_DECISIONS'
      ? 'M03_WORK'
      : moduleId === 'M04_AI_FLEET' || moduleId === 'M13_A2A_FLEET_COMMAND'
        ? 'M16_SELF_HEALTH'
        : moduleId;
  const idx = CANONICAL_MODULE_TAXONOMY.findIndex((m) => m.id === legacyAlias);
  return idx === -1 ? 0 : idx;
}
