export type RSIconNamespace =
  | 'agent'
  | 'orchestration'
  | 'governance'
  | 'knowledge'
  | 'system';

export type RSIconState = 'idle' | 'active';
export type RSIconTone = 'neutral' | 'critical' | 'warning' | 'live';
export type RSIconSize = 14 | 16 | 18 | 20 | 24 | number;

export type RSCustomIconName =
  // 1. agent/ (10)
  | 'agent/atlas'
  | 'agent/bin-guardian'
  | 'agent/forge'
  | 'agent/pulse'
  | 'agent/scout'
  | 'agent/verifier'
  | 'agent/squad'
  | 'agent/specialist-slot'
  | 'agent/handover'
  | 'agent/presence-live'
  // 2. orchestration/ (10)
  | 'orchestration/smart-route'
  | 'orchestration/council-3'
  | 'orchestration/council-5'
  | 'orchestration/pipeline'
  | 'orchestration/a2a-envelope'
  | 'orchestration/subagent-fork'
  | 'orchestration/rolling-wave'
  | 'orchestration/dag-graph'
  | 'orchestration/dlq-queue'
  | 'orchestration/fcfs-lock'
  // 3. governance/ (10)
  | 'governance/gp07-shield'
  | 'governance/box-contract'
  | 'governance/eight-gate'
  | 'governance/heartbeat'
  | 'governance/drift-alert'
  | 'governance/incident'
  | 'governance/evidence-receipt'
  | 'governance/quarantine'
  | 'governance/rollback'
  | 'governance/fail-closed'
  // 4. knowledge/ (10)
  | 'knowledge/memory-vault'
  | 'knowledge/chat-truth'
  | 'knowledge/notebook'
  | 'knowledge/living-graph'
  | 'knowledge/asset-registry'
  | 'knowledge/report-studio'
  | 'knowledge/citation-source'
  | 'knowledge/decision-log'
  | 'knowledge/archive-cold'
  | 'knowledge/search-deep'
  // 5. system/ (10)
  | 'system/ronsho-mark'
  | 'system/control-center'
  | 'system/workspace'
  | 'system/arsenal'
  | 'system/mcp-bridge'
  | 'system/skill-gateway'
  | 'system/sse-stream'
  | 'system/db-wal'
  | 'system/quota-saver'
  | 'system/appearance';

export interface RSIconSpec {
  name: RSCustomIconName;
  namespace: RSIconNamespace;
  labelVi: string;
  descriptionVi: string;
  keyline: 'circle-20' | 'squircle-18' | 'portrait-16x20' | 'landscape-20x16';
  signature?: boolean;
  defaultAccentDot?: boolean;
}

/** 12 Signature aliases supported directly (e.g. rs-smart-route -> orchestration/smart-route) */
export const RS_SIGNATURE_ALIASES: Record<string, RSCustomIconName> = {
  'rs-smart-route': 'orchestration/smart-route',
  'rs-council': 'orchestration/council-3',
  'rs-gp07-shield': 'governance/gp07-shield',
  'rs-pipeline': 'orchestration/pipeline',
  'rs-pulse': 'governance/heartbeat',
  'rs-box-contract': 'governance/box-contract',
  'rs-memory': 'knowledge/memory-vault',
  'rs-atlas': 'agent/atlas',
  'rs-bin': 'agent/bin-guardian',
  'rs-forge': 'agent/forge',
  'rs-pulse-agent': 'agent/pulse',
  'rs-scout': 'agent/scout',
};

/** 50 Custom RON-SHO Domain Icons Metadata Catalog */
export const RS_CUSTOM_ICON_CATALOG: RSIconSpec[] = [
  // 1. agent/
  { name: 'agent/atlas', namespace: 'agent', labelVi: 'Atlas · Team Lead', descriptionVi: 'Điều phối trưởng & dẫn dắt đội hình', keyline: 'landscape-20x16', signature: true },
  { name: 'agent/bin-guardian', namespace: 'agent', labelVi: 'Thủ vệ Bin', descriptionVi: 'Vệ sĩ hệ thống & ký ức Hindsight', keyline: 'portrait-16x20', signature: true },
  { name: 'agent/forge', namespace: 'agent', labelVi: 'Forge · Builder', descriptionVi: 'Kỹ sư thi công & chế tác mã nguồn', keyline: 'squircle-18', signature: true },
  { name: 'agent/pulse', namespace: 'agent', labelVi: 'Pulse · Signals', descriptionVi: 'Thu bắt tín hiệu & nhịp biến động', keyline: 'circle-20', signature: true },
  { name: 'agent/scout', namespace: 'agent', labelVi: 'Scout · Research', descriptionVi: 'Trinh sát nghiên cứu & la bàn dữ liệu', keyline: 'circle-20', signature: true },
  { name: 'agent/verifier', namespace: 'agent', labelVi: 'Kiểm định viên', descriptionVi: 'Auditor kiểm tra độc lập không thiên vị', keyline: 'circle-20' },
  { name: 'agent/squad', namespace: 'agent', labelVi: 'Đội hình đa tác nhân', descriptionVi: 'Nhóm nhiều tác nhân phối hợp đồng thời', keyline: 'landscape-20x16' },
  { name: 'agent/specialist-slot', namespace: 'agent', labelVi: 'Khung mẫu Agent #N', descriptionVi: 'Khuôn hình học chuẩn cho tác nhân mở rộng', keyline: 'squircle-18' },
  { name: 'agent/handover', namespace: 'agent', labelVi: 'Bàn giao ca', descriptionVi: 'Chuyển tiếp ngữ cảnh liên tục giữa các AI', keyline: 'landscape-20x16' },
  { name: 'agent/presence-live', namespace: 'agent', labelVi: 'Đang trực chiến', descriptionVi: 'Trạng thái tác nhân sẵn sàng tiếp nhận', keyline: 'circle-20', defaultAccentDot: true },

  // 2. orchestration/
  { name: 'orchestration/smart-route', namespace: 'orchestration', labelVi: 'Smart Route', descriptionVi: 'Định tuyến thông minh thay thế Sparkles cũ', keyline: 'landscape-20x16', signature: true, defaultAccentDot: true },
  { name: 'orchestration/council-3', namespace: 'orchestration', labelVi: 'Hội đồng 3 AI', descriptionVi: '3 góc nhìn đồng thuận vòng tròn', keyline: 'circle-20', signature: true },
  { name: 'orchestration/council-5', namespace: 'orchestration', labelVi: 'Hội đồng 5 AI', descriptionVi: 'Ngũ giác phân tích chiến lược đa chiều', keyline: 'circle-20' },
  { name: 'orchestration/pipeline', namespace: 'orchestration', labelVi: 'Luồng Pipeline', descriptionVi: 'Chuỗi thực thi đa bước nối tiếp chữ S', keyline: 'squircle-18', signature: true },
  { name: 'orchestration/a2a-envelope', namespace: 'orchestration', labelVi: 'Phong bì A2A', descriptionVi: 'Gói thông điệp giao thức Agent-to-Agent', keyline: 'landscape-20x16' },
  { name: 'orchestration/subagent-fork', namespace: 'orchestration', labelVi: 'Rẽ nhánh Subagent', descriptionVi: 'Phân tách luồng con chạy song song', keyline: 'squircle-18' },
  { name: 'orchestration/rolling-wave', namespace: 'orchestration', labelVi: 'Chạy cuốn chiếu', descriptionVi: 'Cập nhật luồng liên tục theo nhịp Rolling', keyline: 'landscape-20x16' },
  { name: 'orchestration/dag-graph', namespace: 'orchestration', labelVi: 'Đồ thị AST / DAG', descriptionVi: 'Mạng nút phụ thuộc không vòng lặp', keyline: 'squircle-18' },
  { name: 'orchestration/dlq-queue', namespace: 'orchestration', labelVi: 'Hàng đợi DLQ', descriptionVi: 'Hàng đợi tác vụ lỗi cần xử lý lại', keyline: 'landscape-20x16' },
  { name: 'orchestration/fcfs-lock', namespace: 'orchestration', labelVi: 'Khóa phiên FCFS', descriptionVi: 'Chốt khóa độc quyền tệp & phiên RLock', keyline: 'portrait-16x20' },

  // 3. governance/
  { name: 'governance/gp07-shield', namespace: 'governance', labelVi: 'Khiên GP-07', descriptionVi: 'Xác minh độc lập chuẩn hiến pháp GP-07', keyline: 'portrait-16x20', signature: true, defaultAccentDot: true },
  { name: 'governance/box-contract', namespace: 'governance', labelVi: 'Hợp đồng Hộp', descriptionVi: 'Khối lập phương hợp đồng BOX_CONTRACT', keyline: 'squircle-18', signature: true },
  { name: 'governance/eight-gate', namespace: 'governance', labelVi: 'Cổng 8-Gate', descriptionVi: '8 trạm kiểm soát hiến pháp trước xuất bản', keyline: 'squircle-18' },
  { name: 'governance/heartbeat', namespace: 'governance', labelVi: 'Mạch sống', descriptionVi: 'Nhịp kiểm định sức khỏe thời gian thực', keyline: 'landscape-20x16', signature: true },
  { name: 'governance/drift-alert', namespace: 'governance', labelVi: 'Lệch chuẩn Drift', descriptionVi: 'Phát hiện sai khác mã băm SHA-256', keyline: 'squircle-18', defaultAccentDot: true },
  { name: 'governance/incident', namespace: 'governance', labelVi: 'Sự cố P0/P1', descriptionVi: 'Cảnh báo điểm nóng cần can thiệp ngay', keyline: 'circle-20' },
  { name: 'governance/evidence-receipt', namespace: 'governance', labelVi: 'Biên lai Bằng chứng', descriptionVi: 'Chứng từ xác thực VRF & truy vết đầu cuối', keyline: 'portrait-16x20' },
  { name: 'governance/quarantine', namespace: 'governance', labelVi: 'Cách ly SOP-07', descriptionVi: 'Vùng cô lập an toàn 7 ngày trước xóa', keyline: 'squircle-18' },
  { name: 'governance/rollback', namespace: 'governance', labelVi: 'Hoàn tác an toàn', descriptionVi: 'Khôi phục tức thì về mốc ổn định trước đó', keyline: 'circle-20' },
  { name: 'governance/fail-closed', namespace: 'governance', labelVi: 'Chốt Fail-Closed', descriptionVi: 'Đóng cứng tự động khi vi phạm an toàn', keyline: 'squircle-18' },

  // 4. knowledge/
  { name: 'knowledge/memory-vault', namespace: 'knowledge', labelVi: 'Kho Trí nhớ', descriptionVi: 'Trụ lưu trữ ký ức dài hạn nhiều tầng', keyline: 'portrait-16x20', signature: true },
  { name: 'knowledge/chat-truth', namespace: 'knowledge', labelVi: 'Hồ sơ Chat Truth', descriptionVi: 'Bản ghi sự thật đối thoại có xác thực', keyline: 'landscape-20x16' },
  { name: 'knowledge/notebook', namespace: 'knowledge', labelVi: 'Sổ tay Tri thức', descriptionVi: 'Note & Soul 5 tầng tổ chức tri thức', keyline: 'portrait-16x20' },
  { name: 'knowledge/living-graph', namespace: 'knowledge', labelVi: 'Kiến trúc sống C4', descriptionVi: 'Bản đồ liên kết tri thức & thành phần', keyline: 'circle-20' },
  { name: 'knowledge/asset-registry', namespace: 'knowledge', labelVi: 'Quản trị Tài sản', descriptionVi: 'Danh mục AssetOS phân loại theo ngăn', keyline: 'squircle-18' },
  { name: 'knowledge/report-studio', namespace: 'knowledge', labelVi: 'Xưởng Báo cáo', descriptionVi: 'Xuất bản tổng hợp & biểu mẫu điều hành', keyline: 'portrait-16x20' },
  { name: 'knowledge/citation-source', namespace: 'knowledge', labelVi: 'Nguồn Trích dẫn', descriptionVi: 'Liên kết đối chứng tài liệu gốc SSOT', keyline: 'squircle-18' },
  { name: 'knowledge/decision-log', namespace: 'knowledge', labelVi: 'Sổ Quyết định', descriptionVi: 'Lưu trữ phán quyết chủ quyền có dấu thời gian', keyline: 'portrait-16x20' },
  { name: 'knowledge/archive-cold', namespace: 'knowledge', labelVi: 'Lưu trữ lạnh', descriptionVi: 'Đóng băng phiên lịch sử không biến đổi', keyline: 'landscape-20x16' },
  { name: 'knowledge/search-deep', namespace: 'knowledge', labelVi: 'Truy vấn sâu', descriptionVi: 'Tìm kiếm ngữ nghĩa xuyên suốt toàn kho', keyline: 'circle-20' },

  // 5. system/
  { name: 'system/ronsho-mark', namespace: 'system', labelVi: 'Dấu ấn RON-SHO', descriptionVi: 'Biểu tượng hình học chuẩn của hệ điều hành', keyline: 'squircle-18' },
  { name: 'system/control-center', namespace: 'system', labelVi: 'Trung tâm Điều hành', descriptionVi: 'Bốn phân khu quản trị toàn hệ thống', keyline: 'squircle-18' },
  { name: 'system/workspace', namespace: 'system', labelVi: 'Không gian làm việc', descriptionVi: 'Cửa sổ hợp nhất hội thoại & công việc', keyline: 'landscape-20x16' },
  { name: 'system/arsenal', namespace: 'system', labelVi: 'System Arsenal', descriptionVi: 'Kho vũ khí kỹ năng, lệnh & công cụ', keyline: 'squircle-18' },
  { name: 'system/mcp-bridge', namespace: 'system', labelVi: 'Cầu nối MCP :8001', descriptionVi: 'Liên kết hai chiều giữa AI và công cụ cục bộ', keyline: 'landscape-20x16' },
  { name: 'system/skill-gateway', namespace: 'system', labelVi: 'Cổng Kỹ năng', descriptionVi: 'Ngõ định tuyến & kiểm tra các bộ kỹ năng', keyline: 'squircle-18' },
  { name: 'system/sse-stream', namespace: 'system', labelVi: 'Luồng SSE trực tiếp', descriptionVi: 'Nhật ký sự kiện thời gian thực liên tục', keyline: 'landscape-20x16' },
  { name: 'system/db-wal', namespace: 'system', labelVi: 'Cơ sở dữ liệu WAL', descriptionVi: 'Nhật ký ghi trước bảo toàn dữ liệu bền vững', keyline: 'portrait-16x20' },
  { name: 'system/quota-saver', namespace: 'system', labelVi: 'Tiết kiệm hạn mức', descriptionVi: 'Đồng hồ tối ưu ngân sách token & 8-key', keyline: 'circle-20' },
  { name: 'system/appearance', namespace: 'system', labelVi: '5 trục Appearance', descriptionVi: 'Tùy biến bề mặt, mật độ & ngôn ngữ thị giác', keyline: 'circle-20' },
];

/** 60 Curated Utility & Standard UI Icons mapped 1-to-1 to Phosphor Icons */
export const PHOSPHOR_UTILITY_MAP: Record<string, string> = {
  // Navigation & Layout (12)
  'ui/search': 'MagnifyingGlass',
  'ui/filter': 'FunnelSimple',
  'ui/close': 'X',
  'ui/plus': 'Plus',
  'ui/minus': 'Minus',
  'ui/chevron-down': 'CaretDown',
  'ui/chevron-right': 'CaretRight',
  'ui/chevron-left': 'CaretLeft',
  'ui/chevron-up': 'CaretUp',
  'ui/arrow-up': 'ArrowUp',
  'ui/arrow-down': 'ArrowDown',
  'ui/arrow-up-right': 'ArrowUpRight',
  // Panels & Shell (10)
  'ui/sidebar-left': 'SidebarSimple',
  'ui/sidebar-right': 'Layout',
  'ui/menu': 'List',
  'ui/dots-horizontal': 'DotsThree',
  'ui/dots-vertical': 'DotsThreeVertical',
  'ui/home': 'House',
  'ui/grid': 'SquaresFour',
  'ui/columns': 'Columns',
  'ui/command': 'Command',
  'ui/settings': 'GearSix',
  // Communication & Input (10)
  'ui/chat': 'ChatCircleText',
  'ui/send': 'PaperPlaneRight',
  'ui/mic': 'Microphone',
  'ui/waveform': 'Waveform',
  'ui/paperclip': 'Paperclip',
  'ui/pin': 'PushPin',
  'ui/bell': 'Bell',
  'ui/inbox': 'Tray',
  'ui/share': 'ShareNetwork',
  'ui/link': 'LinkSimple',
  // Files, Folders & Data (12)
  'ui/folder': 'Folder',
  'ui/folder-open': 'FolderOpen',
  'ui/file': 'FileText',
  'ui/code': 'Code',
  'ui/terminal': 'TerminalWindow',
  'ui/database': 'Database',
  'ui/table': 'Table',
  'ui/chart-bar': 'ChartBar',
  'ui/chart-line': 'ChartLineUp',
  'ui/upload': 'UploadSimple',
  'ui/download': 'DownloadSimple',
  'ui/cloud': 'Cloud',
  // CRUD, Status & Security (16)
  'ui/copy': 'Copy',
  'ui/check': 'Check',
  'ui/check-circle': 'CheckCircle',
  'ui/edit': 'PencilSimple',
  'ui/trash': 'Trash',
  'ui/refresh': 'ArrowsClockwise',
  'ui/play': 'Play',
  'ui/pause': 'Pause',
  'ui/stop': 'Stop',
  'ui/eye': 'Eye',
  'ui/lock': 'LockSimple',
  'ui/key': 'Key',
  'ui/shield': 'ShieldCheck',
  'ui/warning': 'Warning',
  'ui/clock': 'Clock',
  'ui/calendar': 'CalendarBlank',
};

/** Tier 3 — 10-Line AI Icon-Minting Recipe for future RON-SHO features */
export const AI_ICON_MINTING_RECIPE: string[] = [
  '1. Canvas cố định viewBox="0 0 24 24", chừa đệm quang học 2px mọi cạnh (khung vẽ tối đa 20×20).',
  '2. Chọn đúng 1 trong 4 keyline chuẩn SF Symbols: tròn 20px, vuông bo góc 18×18, đứng 16×20, ngang 20×16.',
  '3. Bo góc liên tục (continuous curve / squircle), đầu nét strokeLinecap="round" và strokeLinejoin="round".',
  '4. Xuất đủ 2 biến thể: idle (strokeWidth=1.6, fill="none", currentColor) và active (solid + duotone opacity 0.38).',
  '5. Tối đa 3 hình học cơ bản trên mỗi icon — đảm bảo đọc sắc nét ở 14px không bị bết nét.',
  '6. Tuyệt đối không dùng màu cứng (#hex) bên trong path; mọi màu kế thừa currentColor từ token CSS.',
  '7. Cấm icon nét rỗng tô cam/đỏ sặc sỡ hoặc ngôi sao lấp lánh sáo rỗng (anti-AI-slop).',
  '8. Điểm nhấn #FF790F chỉ được phép hiện dưới dạng 1 chấm chỉ báo tròn r="2" ở góc trên phải khi active.',
  '9. Đặt tên theo quy chuẩn namespace/kebab-name (agent/, orchestration/, governance/, knowledge/, system/).',
  '10. Kiểm tra quang học trên nền #121212 và #1E1E1E ở 3 cỡ 14px, 16px, 24px trong Icon Gallery trước khi gộp.',
];
