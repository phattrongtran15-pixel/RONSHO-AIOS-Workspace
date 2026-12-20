/**
 * Single Source of Truth for RON AIOS Design System v4.1, 8-Contract 3-Tier Suite & 4 Inherited Clusters.
 * Synchronized with src/styles/ronshoTokens.css and docs/contracts/RONSHO_SYSTEM_DESIGN_CONTRACTS_V4.json.
 */
import {
  ACTIVE_AI_FLEET_CONTRACT,
  CANONICAL_SYSTEM_FORMULAS,
  EIGHT_CANONICAL_CONTRACTS,
  INHERITED_DESIGN_CONTRACTS,
  RUNTIME_STATE_TAXONOMY,
} from './systemContractsCatalogV4';

export const RON_AIOS_BRAND_TITLE =
  'RON AIOS · MISSION-GOVERNED CAPABILITY OPERATING SYSTEM';
export const RON_AIOS_DESIGN_VERSION = 'v4.1';
export const SETTINGS_SCOPE_PRECEDENCE = [
  'Policy',
  'Session',
  'Project',
  'User',
  'Default',
] as const;

export interface LiveTokenProbeSpec {
  cssVar: string;
  roleVi: string;
  expectedDark: string;
  expectedLight: string;
}

export const LIVE_CSS_TOKEN_SPECS: readonly LiveTokenProbeSpec[] = [
  { cssVar: '--bg-canvas', roleVi: 'Nền trang chính (Obsidian / Work Command)', expectedDark: '#101010', expectedLight: '#F4F2EC' },
  { cssVar: '--bg-surface', roleVi: 'Nền bề mặt / Thẻ', expectedDark: '#151515', expectedLight: '#FFFFFF' },
  { cssVar: '--bg-elevated', roleVi: 'Bề mặt nổi / Khung phụ', expectedDark: '#1E1E1E', expectedLight: '#ECEAE2' },
  { cssVar: '--text-primary', roleVi: 'Chữ chính tương phản cao', expectedDark: '#E8E8E8', expectedLight: '#111312' },
  { cssVar: '--text-secondary', roleVi: 'Chữ phụ', expectedDark: '#B4B4B8', expectedLight: '#4B4F4A' },
  { cssVar: '--border-hairline', roleVi: 'Viền mảnh 1px', expectedDark: 'rgba(255, 255, 255, 0.08)', expectedLight: 'rgba(17, 19, 18, 0.11)' },
  { cssVar: '--accent-primary', roleVi: 'Cam Tín hiệu RON-SHO (chỉ CTA & chỉ báo active)', expectedDark: '#FF790F', expectedLight: '#C2410C' },
  { cssVar: '--accent-kicker', roleVi: 'Nhãn nhấn Kicker', expectedDark: '#FB923C', expectedLight: '#9A3412' },
  { cssVar: '--status-ok', roleVi: 'Trạng thái Khỏe / Đạt chuẩn', expectedDark: '#34D399', expectedLight: '#059669' },
  { cssVar: '--status-warn', roleVi: 'Cảnh báo / Bản chụp Stale', expectedDark: '#FBBF24', expectedLight: '#D97706' },
  { cssVar: '--status-danger', roleVi: 'Lỗi / Đóng băng HTTP 423', expectedDark: '#F87171', expectedLight: '#DC2626' },
] as const;

export const THREE_DOMAIN_CONCEPT_MAP = [
  {
    code: 'MIỀN 1 · SYS',
    name: 'System Control (:3001/:3000 -> :8001 / :8791)',
    summary: '8 trang điều hành cốt lõi (SYS-01..08), mặc định LIVE trên localhost, tích hợp Kiến trúc Sống C4 · Graph và Bộ Hợp đồng v4.1.',
  },
  {
    code: 'MIỀN 2 · AI',
    name: 'Workspace AI (1_Chat Canonical · 43 Models · Tài liệu · Kho Vũ khí)',
    summary: '1_Chat làm trang chuẩn 5 trục Appearance, Điều phối 43 Model, BlockNote, và Kho Công cụ & Kỹ năng AI (LIVE / STALE / QUERY_ERROR).',
  },
  {
    code: 'MIỀN 3 · MORE',
    name: 'Dự án, Quy trình SOP, Xuất Báo cáo & Hồ sơ Tham chiếu',
    summary: 'Quản lý dự án sống (KILO_EXEC Primary Verifier), thư viện SOP, Chat-to-Truth, Trung tâm xuất báo cáo và Hồ sơ 4 Tầng tham chiếu.',
  },
] as const;

export const FIVE_V01_AUDIT_POINTS = [
  { id: 'AUD-01', title: 'M16 Self-Health', rule: 'Tách probe thật vs MOCK_SIMULATED; 0 mẫu thật -> NO_DATA & tỷ lệ trống (—); tách kết nối / quyền / kết quả.' },
  { id: 'AUD-02', title: 'System Arsenal', rule: 'Bỏ LIVE cứng; lỗi/mất nguồn -> STALE (kèm mốc đọc tốt cuối) hoặc QUERY_ERROR & khóa nút chạy thử.' },
  { id: 'AUD-03', title: 'Quyền nghiệm thu & Đội AI', rule: 'AI <= DONE; KILO_EXEC (Primary Free) / CODEX_EXEC (Fallback) -> VERIFIED; chỉ anh Ron chốt ACCEPTED; Claude = 0 ghế (OFF).' },
  { id: 'AUD-04', title: 'Khóa Schema Trace & Sheet', rule: '14 cột 3 vùng SYS-06 tách rõ platform_chat_id vs session_id + ronsho_actor (chặn trc_*); Sheet INDEX/MATCH + GATE-S1..S4.' },
  { id: 'AUD-05', title: '3-Port Proxy & Settings 22', rule: 'Proxy đủ 3 cổng (:8001 + :3000 + :8791), mặc định LIVE trên localhost; đủ 5 trục Appearance & 22 mục Settings.' },
] as const;

export const THIRTEEN_ACCEPTANCE_CASES = [
  { id: 'TC-01', name: 'Nguồn mô phỏng', expected: 'MOCK_SIMULATED tách riêng; healthy thật = 0 -> NO_DATA (—).' },
  { id: 'TC-02', name: 'Mất nguồn Arsenal', expected: 'Đổi sang STALE (mốc đọc tốt cuối) hoặc QUERY_ERROR + khóa chạy thử.' },
  { id: 'TC-03', name: 'Bridge còn công cụ lỗi', expected: 'Cô lập TOOL_EXEC_ERROR tại thẻ công cụ, không sập toàn trang.' },
  { id: 'TC-04', name: 'Đội hình AI thật', expected: '0 nhãn/bản ghi Claude ảo; KILO_EXEC là GP-07 Primary Free Verifier.' },
  { id: 'TC-05', name: 'Cô lập lỗi', expected: 'ErrorBoundary theo miền; lỗi cục bộ không ảnh hưởng 3 Miền & Settings.' },
  { id: 'TC-06', name: 'Khóa ghi', expected: 'Kill-Switch 423 & READ_ONLY_FALLBACK chặn ghi tuyệt đối (Fail-Closed).' },
  { id: 'TC-07', name: 'Giao lại', expected: 'Hủy run_id/client_run_id và giao lại trên Chat, DLQ & Parallel Branch.' },
  { id: 'TC-08', name: 'Hàng đợi', expected: 'Tách riêng Verifier Queue, Deferred Queue và DLQ khỏi tổng Work.' },
  { id: 'TC-09', name: 'Khóa 14 cột Live Trace', expected: 'Thread/Msg ID (Nhà AI) tách bạch Phiên AI-CHAT-*/UNBOUND & Vai trò *_EXEC (Nhà RON-SHO).' },
  { id: 'TC-10', name: 'Thêm và gỡ module', expected: 'Ghim/Bỏ ghim từ More lên Sidebar Miền 2, bền vững sau reload.' },
  { id: 'TC-11', name: 'Settings 5 trục & phục hồi', expected: 'Ưu tiên Policy > Session > Project > User > Default trên đủ 22 mục & 5 trục Appearance.' },
  { id: 'TC-12', name: 'Quyền nghiệm thu', expected: 'AI <= DONE; KILO_EXEC / CODEX_EXEC -> VERIFIED; chỉ anh Ron chốt ACCEPTED.' },
  { id: 'TC-13', name: 'Proxy 3 cổng & Dấu vết', expected: 'Localhost mặc định LIVE nối :8001/:3000/:8791; liên thông WRK-*, session_id, VRF-*.' },
] as const;

export const DESIGN_BAN_RULES = [
  '0% iframe trên toàn bộ 3 Miền (:3001/:3000 gọi trực tiếp proxy 3 cổng :8001, :3000 & :8791; mặc định LIVE trên localhost).',
  '100% biến CSS (--bg-*, --text-*, --border-*, --accent-*, --status-*, --data-*); cấm mã hex cứng, cấm phông Georgia & màu rêu cũ @untitledstyle3.',
  'Cấm dùng Cam Tín hiệu #FF790F cho huy hiệu thẩm quyền/đã xác thực; cấm họa tiết Kinh Dịch/Bát Quái trong giao diện @ronsho_aios.',
  'Cấm gán nhãn/dữ liệu mẫu Claude ảo (0 ghế active); khóa 14 cột Live Trace & INDEX/MATCH GATE-S1..S4; tệp mới < 250 SLOC.',
] as const;

export function buildAiContractCopyText(): string {
  const lines = [
    `# ${RON_AIOS_BRAND_TITLE} (${RON_AIOS_DESIGN_VERSION})`,
    `Precedence MR-02: ${SETTINGS_SCOPE_PRECEDENCE.join(' > ')}`,
    `Active Fleet (${ACTIVE_AI_FLEET_CONTRACT.policyId}): Primary Verifier=${ACTIVE_AI_FLEET_CONTRACT.primaryFreeVerifier} | Fallback=${ACTIVE_AI_FLEET_CONTRACT.secondaryFallbackVerifier} | Retired=${ACTIVE_AI_FLEET_CONTRACT.retiredPlatforms.join(',')} (0 seats)`,
    'Viewports: Desktop 1440x900 | Mobile 390x844 (min-touch 44px, 0 horizontal overflow)',
    'Rules:',
    ...DESIGN_BAN_RULES.map((r) => `- ${r}`),
    '8 Canonical 3-Tier System & Design Contracts:',
    ...EIGHT_CANONICAL_CONTRACTS.map(
      (c) => `- ${c.id} [${c.tierLabelVi}] ${c.titleVi} (${c.ownerBlocks.join(',')}) -> ${c.transportMechanism}`
    ),
    '4 Inherited Contract Design Clusters:',
    ...INHERITED_DESIGN_CONTRACTS.map((ic) => `- ${ic.clusterId} [${ic.code}] ${ic.titleVi} (${ic.verificationGate})`),
    `Dual States: ${RUNTIME_STATE_TAXONOMY.operationalPipeStates.length} Operational x ${RUNTIME_STATE_TAXONOMY.semanticDomainStates.length} Semantic x ${RUNTIME_STATE_TAXONOMY.runtimeFormulaStates.length} Formula`,
    'Canonical Formulas:',
    ...CANONICAL_SYSTEM_FORMULAS.map(
      (f) => `- ${f.metricId} (${f.screenCode}): (${f.numerator}) / (${f.denominator}) | zero->${f.zeroDenominatorFallback}`
    ),
    '13 Test Contract Cases:',
    ...THIRTEEN_ACCEPTANCE_CASES.map((c) => `- ${c.id} (${c.name}): ${c.expected}`),
  ];
  return lines.join('\n');
}
