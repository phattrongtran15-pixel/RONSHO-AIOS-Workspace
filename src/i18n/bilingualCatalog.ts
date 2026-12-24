/**
 * Curated bilingual (VI -> EN) exact and phrase dictionary for seamless
 * runtime translation across legacy monolith views and feature copy without
 * touching sealed/monolith SLOC limits. Preserves technical tokens (WRK-*, B01..B10, ports, SHA-256).
 */

export const EXACT_VI_TO_EN: Record<string, string> = {
  'Tổng quan Hệ thống': 'System Overview',
  'Tổng quan Điều hành': 'Executive Overview',
  'Quản trị Tài sản Hệ thống': 'System Asset Governance',
  'Kiến trúc Sống & Hợp đồng Hệ thống': 'Living Architecture & Contracts',
  'Phòng họp Đa AI (#0 Anh Ron)': 'Multi-Agent Room (#0 Ron)',
  'Phòng họp Vòng tròn Đa AI (#0 Anh Ron)': 'Multi-Agent Roundtable (#0 Ron)',
  'Phòng họp Đa AI #0 Anh Ron': 'Multi-Agent Room #0 Ron',
  'Soạn thảo BlockNote': 'BlockNote Editor',
  'Trình soạn thảo Tài liệu': 'Document Editor',
  'Chat-to-Truth & Biên dịch Luật Máy Gen 3': 'Chat-to-Truth & Gen 3 Rules',
  'Điều phối Mô hình AI · 43 Models': 'AI Model Routing · 43 Models',
  'Visual Routing Studio — 43 Models': 'Visual Routing Studio — 43 Models',
  'Bảng Điều phối Công việc': 'Work Dispatch Board',
  'Bảng WRK-* & Cổng Duyệt': 'WRK-* Board & Gate',
  'Trạm Kiểm Định GP-07': 'GP-07 QA Station',
  'Tiến trình Nền & Cron': 'Background Jobs & Cron',
  'Live Trace 14 Cột & DLQ': '14-Col Live Trace & DLQ',
  'Kho Vũ Khí, MCP & Giác Quan': 'Tools & Integrations',
  'Công cụ & Tích hợp': 'Tools & Integrations',
  'Địa Chính & Cách Ly B09': 'Asset Inventory',
  'Quản trị Tài sản': 'Asset Inventory',
  'Cầu Dao 1-1': 'Health Checks',
  'Sổ Truyền Thừa & Bộ Nhớ 5 Tầng': 'Memory & Context',
  'Bộ nhớ & Ngữ cảnh': 'Memory & Context',
  'Ma trận Q1–Q4': 'Priority Matrix',
  'Ma trận Ưu tiên': 'Priority Matrix',
  'Trung tâm Xuất Báo cáo': 'Report Export Center',
  'Danh mục Dự án & Sản phẩm': 'Projects & Products',
  'Sức khỏe Hệ thống & Probes': 'System Health & Probes',
  'Kiến trúc Sống 7+1 & C4': 'Living Arch 7+1 & C4',
  'Báo cáo & Xuất tệp': 'Reports & Exports',
  'Máy Quét Tuân Thủ Rule': 'Governance Rule Scanner',
  'Thư viện Tệp & SOP Chuẩn': 'Files & SOP Library',
  'Trợ lý Hội thoại Đa Model': 'Multi-Model AI Chat',
  'Tất cả': 'All',
  'Đang xử lý': 'In Process',
  'Chờ duyệt': 'Needs Review',
  'Chờ Ron': 'Needs Ron',
  'Hoàn tất': 'Done',
  'Đã kiểm định': 'Verified',
  'Đã chốt': 'Accepted',
  'Bị chặn': 'Blocked',
  'Tạm giữ': 'Hold',
  'Đã hủy': 'Cancelled',
  'Ổn định': 'Healthy',
  'Cảnh báo': 'Warning',
  'Nghiêm trọng': 'Critical',
  'Không rõ': 'Unknown',
  'Làm mới': 'Refresh',
  'Tìm kiếm': 'Search',
  'Lọc': 'Filter',
  'Sắp xếp': 'Sort',
  'Mới nhất': 'Newest',
  'Cũ nhất': 'Oldest',
  'Chi tiết': 'Details',
  'Đóng': 'Close',
  'Lưu': 'Save',
  'Hủy': 'Cancel',
  'Xóa': 'Delete',
  'Thêm': 'Add',
  'Tạo mới': 'Create',
  'Cập nhật': 'Update',
  'Đặt lại': 'Reset',
  'Sao chép': 'Copy',
  'Đã chép': 'Copied',
  'In PDF': 'Print PDF',
  'Xuất JSON': 'Export JSON',
  'Xuất CSV': 'Export CSV',
  'Xuất HTML': 'Export HTML',
  'Mở AI Chat song song': 'Open Split AI Chat',
  'Workspace Chia đôi': 'Split Workspace',
  'Đóng Chia đôi': 'Close Split',
  'Cài đặt Hệ thống': 'System Settings',
  'Đang tải...': 'Loading...',
  'Không có dữ liệu': 'No data',
  'Khớp': 'Match',
  'Lệch': 'Drift',
  'Sạch': 'Clean',
  'Hoạt động': 'Active',
  'Ngoại tuyến': 'Offline',
  'Trực tuyến': 'Online',
  'Tắt': 'Off',
  'Bật': 'On',
  'Sáng': 'Light',
  'Tối': 'Dark',
};

const PHRASE_REPLACEMENTS: ReadonlyArray<[RegExp, string]> = [
  [/6 DỰ ÁN\s*·\s*(?:17|20) TRANG/gi, '6 PROJECTS · 17 SHEETS'],
  [/Đang tải phân khu\.\.\./g, 'Loading module...'],
  [/Đang nạp ([^.\n]+)\.\.\./g, 'Loading $1...'],
  [/Chủ tọa/g, 'Chair'],
  [/Anh Ron/g, 'Ron'],
  [/Công việc/g, 'Tasks'],
  [/công việc/g, 'tasks'],
  [/Dự án/g, 'Projects'],
  [/dự án/g, 'projects'],
  [/Tài sản/g, 'Assets'],
  [/tài sản/g, 'assets'],
  [/Kiểm định/g, 'Verification'],
  [/kiểm định/g, 'verification'],
  [/Bằng chứng/g, 'Evidence'],
  [/bằng chứng/g, 'evidence'],
  [/Hợp đồng/g, 'Contracts'],
  [/hợp đồng/g, 'contracts'],
  [/Cổng duyệt/g, 'Approval Gate'],
  [/cổng duyệt/g, 'approval gate'],
  [/Khóa tệp/g, 'File Locks'],
  [/khóa tệp/g, 'file locks'],
  [/Quy trình/g, 'Workflows'],
  [/quy trình/g, 'workflows'],
  [/Thư viện/g, 'Library'],
  [/thư viện/g, 'library'],
  [/Cách ly/g, 'Quarantine'],
  [/cách ly/g, 'quarantine'],
  [/Báo cáo/g, 'Reports'],
  [/báo cáo/g, 'reports'],
  [/Trạng thái/g, 'Status'],
  [/trạng thái/g, 'status'],
  [/Sắp xếp theo/g, 'Sort by'],
  [/Bộ lọc/g, 'Filters'],
  [/Lọc theo/g, 'Filter by'],
  [/Tìm nhanh/g, 'Quick search'],
  [/Làm mới dữ liệu/g, 'Refresh data'],
  [/Xuất dữ liệu/g, 'Export data'],
  [/Xem chi tiết/g, 'View details'],
  [/Nhận định/g, 'Verdict'],
  [/Bước tiếp theo/g, 'Next Action'],
  [/Tóm tắt/g, 'Summary'],
  [/Cảnh báo/g, 'Alerts'],
  [/Sự cố/g, 'Incidents'],
  [/Hiệu suất/g, 'Efficiency'],
  [/Độ trễ/g, 'Latency'],
  [/Đang mở/g, 'Open'],
  [/Tất cả trạng thái/g, 'All statuses'],
  [/Ưu tiên/g, 'Priority'],
  [/Chủ sở hữu/g, 'Owner'],
  [/Cập nhật lúc/g, 'Updated'],
  [/bản ghi/g, 'records'],
  [/phát hiện/g, 'detected'],
  [/vi phạm/g, 'violations'],
  [/tệp tin/g, 'files'],
  [/tệp/g, 'files'],
  [/lỗi/g, 'errors'],
  [/việc/g, 'items'],
];

const HAS_VI_DIACRITIC_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

export function hasVietnameseDiacritics(input: string): boolean {
  return HAS_VI_DIACRITIC_RE.test(input);
}

/**
 * Translates common Vietnamese UI text fragments to concise English while
 * preserving leading/trailing whitespace and technical identifiers (WRK-*, B01..B10, ports).
 */
export function translateTextToEn(raw: string): string {
  if (!raw || !hasVietnameseDiacritics(raw)) return raw;
  const lead = raw.match(/^\s*/)?.[0] ?? '';
  const tail = raw.match(/\s*$/)?.[0] ?? '';
  const core = raw.trim();
  if (!core) return raw;

  const exact = EXACT_VI_TO_EN[core];
  if (exact) return `${lead}${exact}${tail}`;

  let out = core;
  for (const [key, enVal] of Object.entries(EXACT_VI_TO_EN)) {
    if (key.length >= 6 && out.includes(key)) {
      out = out.split(key).join(enVal);
    }
  }
  for (const [pattern, replacement] of PHRASE_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out === core ? raw : `${lead}${out}${tail}`;
}
