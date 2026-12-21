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
    taglineVi: '8 báo cáo vận hành hệ thống cốt lõi (SYS-01 → SYS-08)',
    taglineEn: '8 core system control reports (SYS-01 → SYS-08)',
    defaultModuleId: 'M01_EXECUTIVE',
  },
  {
    id: 'AI_WORKSPACE',
    shortCode: 'AI',
    labelVi: 'Workspace AI',
    labelEn: 'Workspace AI',
    taglineVi: 'Trợ lý AI · Điều phối 43 Mô hình · Tài liệu · 3D · Kho Công cụ AI',
    taglineEn: 'AI Assistant · 43-Model Routing · Docs · 3D Topology · AI Tool Hub',
    defaultModuleId: 'M17_AI_STEWARD',
  },
  {
    id: 'PROJECTS',
    shortCode: 'MORE',
    labelVi: 'More',
    labelEn: 'More',
    taglineVi: 'Báo cáo chuyên sâu & phân hệ kiểm định mở rộng',
    taglineEn: 'Extended operational & diagnostic reports',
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
    taglineVi: '8 báo cáo vận hành hệ thống cốt lõi (SYS-01 → SYS-08)',
    taglineEn: '8 core system control reports (SYS-01 → SYS-08)',
  },

  // DOMAIN 2 · AI
  {
    id: 'AI_CHAT',
    domainId: 'AI_WORKSPACE',
    groupKey: 'group.ai_chat',
    labelVi: 'Workspace AI',
    labelEn: 'Workspace AI',
    taglineVi: 'Trợ lý AI, Điều phối Mô hình & Kho Công cụ',
    taglineEn: 'AI Assistant, Model Routing & Tool Hub',
  },

  // DOMAIN 3 · MORE
  {
    id: 'PRJ_CORE',
    domainId: 'PROJECTS',
    groupKey: 'group.prj',
    labelVi: 'Quản lý Dự án',
    labelEn: 'Project Management',
    taglineVi: 'Khởi tạo, nạp JSON & điều phối dự án vận hành',
    taglineEn: 'Create, import JSON & coordinate active projects',
  },
  {
    id: 'PUB',
    domainId: 'PROJECTS',
    groupKey: 'group.pub',
    labelVi: 'Quy trình & Xuất Báo cáo',
    labelEn: 'SOPs & Report Center',
    taglineVi: 'Quy trình vận hành chuẩn (SOP) & Xuất báo cáo HTML / CSV / JSON / PDF',
    taglineEn: 'Standard Operating Procedures & Report Export · HTML / CSV / JSON / PDF',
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
    label: 'Tổng quan Hệ thống',
    shortLabel: 'Tổng quan Hệ thống',
    description: 'Toàn cảnh 3 phân khu vận hành, chỉ số sức khỏe hệ thống, tiến độ triển khai và nhịp độ hoạt động theo phân khu.',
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
    label: 'Quản lý Công việc & Phê duyệt',
    shortLabel: 'Quản lý Công việc & Phê duyệt',
    description: 'Biểu đồ phân tích công việc đa chiều (Vòng đời, Ưu tiên P0–P2, Tải tác nhân, SLA), hàng đợi phê duyệt và kiểm định chất lượng.',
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
    label: 'Bảng Điều phối Công việc',
    shortLabel: 'Bảng Điều phối Công việc',
    description: 'Điều phối tác vụ đa góc nhìn: Kanban, Bảng tiến độ, Ma trận ưu tiên, Gantt, Lĩnh vực, Sự cố, Checklist, RACI và KPI.',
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
    label: 'Quản trị Tài sản Hệ thống',
    shortLabel: 'Quản trị Tài sản Hệ thống',
    description: 'Kiểm kê tài sản AIOS.db, kiểm toán quy hoạch vị trí, toàn vẹn SHA-256, danh mục Registry và tính trọn vẹn sản phẩm.',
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
    label: 'Giám sát Sức khỏe Hệ thống',
    shortLabel: 'Giám sát Sức khỏe Hệ thống',
    description: 'Giám sát Health Checks API, Uptime dịch vụ, độ trễ mạng, phiên AI & khóa tệp độc quyền, hàng đợi lỗi (DLQ) và kiểm thử chủ động.',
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
    label: 'Nhật ký Truy vết Trực tiếp',
    shortLabel: 'Nhật ký Truy vết Trực tiếp',
    description: 'Theo dõi luồng thực thi thời gian thực (Live Trace SSE) của các tác nhân AI, kiểm tra 10 mô-đun lõi và xuất nhật ký CSV.',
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
    label: 'Kiến trúc Sống & Hợp đồng',
    shortLabel: 'Kiến trúc Sống & Hợp đồng',
    description: 'Bản đồ Kiến trúc Sống (C4 · File Graph · Archify · Repo Graph), Đăng kiểm 10 Khối B01–B10 và Bộ 8 Hợp đồng 3 Tầng (C-01..C-08).',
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
    label: 'Tự động hóa & Tiến trình nền',
    shortLabel: 'Tự động hóa & Tiến trình nền',
    description: 'Giám sát các lớp tự động hóa: Worker xử lý nền, Event Hooks, Tác vụ định kỳ (Scheduler), Dịch vụ nền (Daemon) và tuyến định tuyến.',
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
    label: 'Kho Công cụ & Kỹ năng AI',
    shortLabel: 'Kho Công cụ & Kỹ năng AI',
    description: 'Danh mục công cụ MCP, kỹ năng chuẩn hóa, cơ sở dữ liệu Vault SQLite và công cụ chạy thử chỉ đọc (Tool Playground).',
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
    label: 'Trợ lý AI & Hội thoại',
    shortLabel: 'Trợ lý AI & Hội thoại',
    description: 'Không gian hội thoại AI đa mô hình, hỗ trợ điều phối tác vụ và chế độ Cloud Preview không cần Paid API Key.',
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
    label: 'Điều phối Mô hình AI (43)',
    shortLabel: 'Điều phối Mô hình AI (43)',
    description: 'Bản đồ điều phối trực quan 43 mô hình AI trên 4 nhóm hạn mức, cấu hình chuỗi dự phòng (Failover) và lọc theo năng lực.',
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
    label: 'Trình soạn thảo Tài liệu',
    shortLabel: 'Trình soạn thảo Tài liệu',
    description: 'Trình soạn thảo tài liệu khối BlockNote tích hợp trợ lý AI biên tập trực tiếp.',
  },

  // ── MORE · EXTENDED & DIAGNOSTIC REPORTS ──
  {
    id: 'M19_CHAT_TRUTH',
    code: 'P4',
    domainId: 'PRJ-04',
    workspaceDomain: 'PROJECTS',
    reportCode: 'PRJ-04',
    clusterId: 'PRJ_CORE',
    groupKey: 'group.prj',
    group: 'More',
    label: 'Phân tích Tri thức Hội thoại',
    shortLabel: 'Phân tích Tri thức Hội thoại',
    description: 'Trích xuất tri thức ngữ nghĩa từ lịch sử hội thoại: Bản đồ chủ đề, Kho ý tưởng 4 trạng thái, Quy tắc & Mâu thuẫn.',
  },
  {
    id: 'M15_PROJECT_HUB',
    code: 'P1',
    domainId: 'PRJ-01',
    workspaceDomain: 'PROJECTS',
    reportCode: 'PRJ-01',
    clusterId: 'PRJ_CORE',
    groupKey: 'group.prj',
    group: 'More',
    label: 'Quản lý Dự án',
    shortLabel: 'Quản lý Dự án',
    description: 'Không gian khởi tạo, nạp cấu hình JSON và theo dõi tiến độ các dự án vận hành.',
  },
  {
    id: 'M10_KNOWLEDGE',
    code: 'P2',
    domainId: 'PRJ-02',
    workspaceDomain: 'PROJECTS',
    reportCode: 'PRJ-02',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Quy trình Vận hành (SOP)',
    shortLabel: 'Quy trình Vận hành (SOP)',
    description: 'Thư viện quy trình vận hành chuẩn (SOP), tài liệu đặc tả và hướng dẫn bàn giao hệ thống.',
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
    label: 'Trung tâm Xuất Báo cáo',
    shortLabel: 'Trung tâm Xuất Báo cáo',
    description: 'Đóng gói và xuất báo cáo vận hành định dạng HTML, CSV, JSON và PDF.',
  },
  {
    id: 'M18_AI_NOTES',
    code: 'MR-05',
    domainId: 'MORE-05',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-05',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Ghi chú AI & Bảng vẽ',
    shortLabel: 'Ghi chú AI & Bảng vẽ',
    description: 'Không gian ghi chú có hỗ trợ AI, vẽ sơ đồ và bảng vẽ trực quan (Canvas).',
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
    label: 'Kiểm định Chất lượng Độc lập',
    shortLabel: 'Kiểm định Độc lập',
    description: 'Sổ biên lai kiểm định độc lập (Independent QA) và các hạng mục đã xác minh chờ nghiệm thu chéo.',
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
    label: 'Phiên AI & Khóa Tệp Độc quyền',
    shortLabel: 'Phiên AI & Khóa Tệp',
    description: 'Giám sát các phiên tác nhân AI đang kết nối, cơ chế khóa tệp chống ghi đè (File Locks) và giải phóng khóa.',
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
    label: 'Hạ tầng Mạng, Uptime & Hiệu suất',
    shortLabel: 'Hạ tầng, Uptime & Hiệu suất',
    description: 'Theo dõi độ trễ API đa chặng, trạng thái Uptime các cổng dịch vụ, hiệu suất 24h và chốt ngắt khẩn cấp (Kill Switch).',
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
    label: 'Liên kết Tác nhân & Sự cố',
    shortLabel: 'Liên kết Tác nhân & Sự cố',
    description: 'Giám sát giao tiếp giữa các tác nhân AI (Agent-to-Agent), hàng đợi lỗi (DLQ) và sự cố hạ tầng.',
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
    label: 'Kiểm thử Chủ động (Probes)',
    shortLabel: 'Kiểm thử Chủ động',
    description: 'Chạy bộ kiểm thử chủ động (Synthetic Probes) cho 3 lớp: Tự động hóa, Chuỗi kết nối lõi và Toàn vẹn tệp cấu hình.',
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
    label: 'Bản đồ Phụ thuộc Mã nguồn',
    shortLabel: 'Phụ thuộc Mã nguồn',
    description: 'Phân tích cây phụ thuộc mã nguồn (AST), tuyến API, bảng cơ sở dữ liệu và bán kính ảnh hưởng (Blast Radius).',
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
    label: 'Cổng Kết nối MCP & Tích hợp',
    shortLabel: 'Cổng Kết nối MCP',
    description: 'Hồ sơ cổng kết nối MCP đa phiên (MCP Gateway) và góc nhìn tích hợp 6 nhóm công cụ kỹ thuật.',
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
    label: 'Cách ly & Dọn dẹp Hệ thống',
    shortLabel: 'Cách ly & Dọn dẹp',
    description: 'Giám sát khu vực cách ly tệp (Quarantine), rà soát tài liệu chưa đăng ký và đề xuất dọn dẹp theo mức rủi ro.',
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
    label: 'Bộ nhớ & Nhân cách AI',
    shortLabel: 'Bộ nhớ & Nhân cách AI',
    description: 'Quản lý sổ tay ngữ cảnh 5 tầng và cấu hình nguyên tắc hành vi cho trợ lý AI.',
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
    label: 'Tiện ích AI Mở rộng',
    shortLabel: 'Tiện ích AI Mở rộng',
    description: 'Bộ 9 tiện ích mở rộng cho Workspace AI: Quản lý Key, Pipeline, Không gian, Kế hoạch, Tự động 24/7, Fleet, Plugins và Changelog.',
  },
  {
    id: 'SUB_LIVING_ARCH_V2',
    code: 'MR-16',
    domainId: 'MORE-16',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-16',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Hồ sơ Kiến trúc 4 Tầng & MCP',
    shortLabel: 'Hồ sơ 4 Tầng & MCP',
    description: 'Sơ đồ tham chiếu Hệ Điều Hành AI 4 Tầng + 2 Ray Dọc, hồ sơ Cổng kết nối MCP đa phiên (:8001) và tích hợp 6 nhóm công cụ kỹ thuật.',
  },
  {
    id: 'SUB_GOVERNANCE_RULES',
    code: 'MR-17',
    domainId: 'MORE-17',
    workspaceDomain: 'PROJECTS',
    reportCode: 'MORE-17',
    clusterId: 'PUB',
    groupKey: 'group.pub',
    group: 'More',
    label: 'Máy Quét Rule Governance Runtime',
    shortLabel: 'Máy Quét Rule (Xanh-Đỏ-Vàng)',
    description: 'Cơ chế máy Xanh-Vàng-Đỏ quét thời gian thực 8 Hợp đồng C-01..C-08, Niêm phong Gen 3, 9 Điểm SYS-08 và Cầu Dao 1-1 toàn hệ thống.',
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
    moduleId === 'M21_SYSTEM_ARSENAL' ||
    moduleId === 'M22_WORKFLOWS' ||
    moduleId === 'M23_LIBRARY'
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
    moduleId === 'SUB_AI_MORE_TOOLS' ||
    moduleId === 'SUB_LIVING_ARCH_V2' ||
    moduleId === 'SUB_GOVERNANCE_RULES'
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
