export type LibraryCategory =
  | 'all'
  | 'images'
  | 'documents'
  | 'code'
  | 'spreadsheets'
  | 'media'
  | 'other';

export type LibraryScopeFilter =
  | { type: 'all' }
  | { type: 'recent' }
  | { type: 'unfiled' }
  | { type: 'agent'; agentId: string }
  | { type: 'workflow'; workflowGroup: string }
  | { type: 'deleted' };

export type LibraryFileBadge = 'MD' | 'PDF' | 'XLSX' | 'CSV' | 'TS' | 'M4A' | 'IMG' | 'JSON';

export interface LibraryFileItem {
  id: string;
  name: string;
  badge: LibraryFileBadge;
  category: Exclude<LibraryCategory, 'all'>;
  description: string;
  agentId: string;
  agentName: string;
  workflowGroup: string | null;
  folderName: string | null;
  sizeLabel: string;
  updatedAt: string;
  recent: boolean;
  deleted?: boolean;
  visualTone?: 'ocean' | 'indigo' | 'emerald' | 'amber' | 'violet';
  sourceEndpoint: string;
  previewContent: string;
}

export const LIBRARY_SEED_FILES: readonly LibraryFileItem[] = [
  {
    id: 'lib-release-notes',
    name: 'release-notes-v4.md',
    badge: 'MD',
    category: 'documents',
    description: 'Kế hoạch ra mắt Thứ Sáu và ghi chú phát hành v4.0',
    agentId: 'atlas',
    agentName: 'Atlas',
    workflowGroup: 'Weekly posts',
    folderName: 'Launch',
    sizeLabel: '18 KB',
    updatedAt: '2026-12-20T09:42:00Z',
    recent: true,
    sourceEndpoint: '/api/v1/workspace/librarian/notes/release-notes-v4',
    previewContent: '# Kế hoạch ra mắt v4.0\n\n- Khung giờ: 10:00 Thứ Sáu (không trùng đối thủ)\n- Kênh phát hành: Blog & Changelog, X, Newsletter\n- Xác nhận: Đội ngũ Atlas, Forge, Pulse, Scout đã sẵn sàng.',
  },
  {
    id: 'lib-banner-hero',
    name: 'launch-banner-hero.png',
    badge: 'IMG',
    category: 'images',
    description: 'Ảnh bìa chiến dịch ra mắt RON-SHO Studio',
    agentId: 'forge',
    agentName: 'Forge',
    workflowGroup: 'Story covers',
    folderName: 'Social media',
    sizeLabel: '1.8 MB',
    updatedAt: '2026-12-20T09:35:00Z',
    recent: true,
    visualTone: 'indigo',
    sourceEndpoint: '/api/v1/workspace/exports/launch-banner-hero.png',
    previewContent: 'Khung hình 16:9 · Obsidian #121215 + điểm nhấn Cam tín hiệu · Sẵn sàng xuất bản.',
  },
  {
    id: 'lib-social-cover-2',
    name: 'story-cover-friday.png',
    badge: 'IMG',
    category: 'images',
    description: 'Ảnh vuông Story Cover cho kênh X & LinkedIn',
    agentId: 'pulse',
    agentName: 'Pulse',
    workflowGroup: 'Story covers',
    folderName: 'Social media',
    sizeLabel: '1.2 MB',
    updatedAt: '2026-12-20T09:20:00Z',
    recent: true,
    visualTone: 'ocean',
    sourceEndpoint: '/api/v1/workspace/exports/story-cover-friday.png',
    previewContent: 'Khung hình 1:1 · Tối ưu hiển thị di động & thẻ OpenGraph.',
  },
  {
    id: 'lib-product-shot-1',
    name: 'product-shot-studio-dark.png',
    badge: 'IMG',
    category: 'images',
    description: 'Ảnh chụp giao diện Studio Soft Dark cho trang chủ',
    agentId: 'forge',
    agentName: 'Forge',
    workflowGroup: 'Product shots',
    folderName: 'Product shots',
    sizeLabel: '2.1 MB',
    updatedAt: '2026-12-20T09:10:00Z',
    recent: true,
    visualTone: 'ocean',
    sourceEndpoint: '/api/v1/workspace/exports/product-shot-studio-dark.png',
    previewContent: 'Ảnh sản phẩm chất lượng cao cho bản phát hành đa giao diện (4 Skins).',
  },
  {
    id: 'lib-pricing-pdf',
    name: 'pricing-sources.pdf',
    badge: 'PDF',
    category: 'documents',
    description: 'Kiểm chứng nguồn dữ liệu bảng giá đối thủ Q4',
    agentId: 'scout',
    agentName: 'Scout',
    workflowGroup: null,
    folderName: null,
    sizeLabel: '420 KB',
    updatedAt: '2026-12-20T08:50:00Z',
    recent: true,
    sourceEndpoint: '/api/v1/workspace/librarian/notes/pricing-sources',
    previewContent: 'Báo cáo tổng hợp 5 đối thủ chính · 2 đơn vị vừa điều chỉnh gói Team trong tuần này.',
  },
  {
    id: 'lib-competitor-xlsx',
    name: 'competitor-prices.xlsx',
    badge: 'XLSX',
    category: 'spreadsheets',
    description: 'Bảng so sánh định giá & hạn mức gói doanh nghiệp',
    agentId: 'scout',
    agentName: 'Scout',
    workflowGroup: 'Weekly posts',
    folderName: 'Research',
    sizeLabel: '94 KB',
    updatedAt: '2026-12-20T08:40:00Z',
    recent: false,
    sourceEndpoint: '/api/v1/workspace/exports/competitor-prices.xlsx',
    previewContent: '4 sheet: Summary · Tier Matrix · Free Quota · Enterprise SLA.',
  },
  {
    id: 'lib-interview-m4a',
    name: 'interview-anna.m4a',
    badge: 'M4A',
    category: 'media',
    description: 'Bản ghi phỏng vấn khách hàng về trải nghiệm đa Agent',
    agentId: 'pulse',
    agentName: 'Pulse',
    workflowGroup: null,
    folderName: null,
    sizeLabel: '14.6 MB',
    updatedAt: '2026-12-19T16:15:00Z',
    recent: false,
    sourceEndpoint: '/api/v1/workspace/exports/interview-anna.m4a',
    previewContent: 'Thời lượng 18:42 · Điểm nhấn: thích nhất tính năng tóm tắt 1 dòng và kiểm chứng bảng giá.',
  },
  {
    id: 'lib-nordics-csv',
    name: 'nordics-prospects.csv',
    badge: 'CSV',
    category: 'spreadsheets',
    description: 'Danh sách khách hàng tiềm năng khu vực Bắc Âu',
    agentId: 'scout',
    agentName: 'Scout',
    workflowGroup: 'Weekly posts',
    folderName: 'Research',
    sizeLabel: '62 KB',
    updatedAt: '2026-12-19T14:30:00Z',
    recent: false,
    sourceEndpoint: '/api/v1/workspace/exports/nordics-prospects.csv',
    previewContent: '128 dòng · Cột: Company, Decision Maker, Stack, Priority Score.',
  },
  {
    id: 'lib-agent-keys-ts',
    name: 'agent-keys.ts',
    badge: 'TS',
    category: 'code',
    description: 'Hợp đồng định tuyến 8 Key đa hãng & 6-Slot auto-pick',
    agentId: 'forge',
    agentName: 'Forge',
    workflowGroup: 'Product shots',
    folderName: 'Launch',
    sizeLabel: '12 KB',
    updatedAt: '2026-12-20T07:55:00Z',
    recent: true,
    sourceEndpoint: '/api/v1/workspace/librarian/notes/agent-keys',
    previewContent: 'export interface KeySlotConfig {\n  slotId: string;\n  provider: "gemini" | "openai" | "anthropic" | "openrouter";\n  stabilityPct: number;\n}',
  },
  {
    id: 'lib-product-shot-2',
    name: 'workflow-canvas-preview.png',
    badge: 'IMG',
    category: 'images',
    description: 'Ảnh minh họa lưới nút Workflows cho tài liệu hướng dẫn',
    agentId: 'thu-ve-bin',
    agentName: 'Thủ vệ Bin',
    workflowGroup: 'Product shots',
    folderName: 'Product shots',
    sizeLabel: '1.4 MB',
    updatedAt: '2026-12-19T11:20:00Z',
    recent: false,
    visualTone: 'emerald',
    sourceEndpoint: '/api/v1/workspace/exports/workflow-canvas-preview.png',
    previewContent: 'Sơ đồ đường cong Bezier Trigger -> Agent -> LLM -> Output.',
  },
  {
    id: 'lib-hindsight-digest',
    name: 'hindsight-memory-digest.md',
    badge: 'MD',
    category: 'documents',
    description: 'Bản chưng cất trí nhớ vĩnh viễn 4 tầng của Thủ vệ Bin',
    agentId: 'thu-ve-bin',
    agentName: 'Thủ vệ Bin',
    workflowGroup: 'Story covers',
    folderName: 'Memory',
    sizeLabel: '24 KB',
    updatedAt: '2026-12-20T10:05:00Z',
    recent: true,
    sourceEndpoint: '/api/hindsight/summary',
    previewContent: 'Fact: 42 · Experience: 19 · Mental Model: 8 · Insight: 12 · Không ghi đè dữ kiện chưa kiểm chứng.',
  },
  {
    id: 'lib-openbot-schema',
    name: 'daily-brief-workflow.json',
    badge: 'JSON',
    category: 'other',
    description: 'Cấu hình quy trình OpenBot / n8n có thể nhập trực tiếp',
    agentId: 'atlas',
    agentName: 'Atlas',
    workflowGroup: 'Weekly posts',
    folderName: 'Launch',
    sizeLabel: '9 KB',
    updatedAt: '2026-12-18T17:10:00Z',
    recent: false,
    sourceEndpoint: '/api/v1/workspace/pipelines',
    previewContent: '{ "schema": "ronsho.openbot.workflow/v1", "name": "Daily Executive Brief", "nodes": 5 }',
  },
  {
    id: 'lib-deleted-draft',
    name: 'old-banner-draft-v1.png',
    badge: 'IMG',
    category: 'images',
    description: 'Bản nháp cũ đã chuyển vào thùng rác bởi Forge',
    agentId: 'forge',
    agentName: 'Forge',
    workflowGroup: null,
    folderName: null,
    sizeLabel: '890 KB',
    updatedAt: '2026-12-15T10:00:00Z',
    recent: false,
    deleted: true,
    visualTone: 'amber',
    sourceEndpoint: '/api/v1/workspace/exports/old-banner-draft-v1.png',
    previewContent: 'Đã xóa mềm · Có thể khôi phục về Library bất cứ lúc nào.',
  },
];

export function filterLibraryFiles(
  files: readonly LibraryFileItem[],
  scope: LibraryScopeFilter,
  category: LibraryCategory,
  query: string
): LibraryFileItem[] {
  const q = query.trim().toLowerCase();
  return files.filter((f) => {
    const isDeleted = Boolean(f.deleted);
    if (scope.type === 'deleted') {
      if (!isDeleted) return false;
    } else {
      if (isDeleted) return false;
      if (scope.type === 'recent' && !f.recent) return false;
      if (scope.type === 'unfiled' && f.folderName !== null) return false;
      if (scope.type === 'agent' && f.agentId !== scope.agentId) return false;
      if (scope.type === 'workflow' && f.workflowGroup !== scope.workflowGroup) return false;
    }
    if (category !== 'all' && f.category !== category) return false;
    if (q) {
      const hay = `${f.name} ${f.description} ${f.agentName} ${f.badge} ${f.workflowGroup ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function countLibraryCategories(
  files: readonly LibraryFileItem[],
  scope: LibraryScopeFilter,
  query: string
): Record<LibraryCategory, number> {
  const scoped = filterLibraryFiles(files, scope, 'all', query);
  const counts: Record<LibraryCategory, number> = {
    all: scoped.length,
    images: 0,
    documents: 0,
    code: 0,
    spreadsheets: 0,
    media: 0,
    other: 0,
  };
  scoped.forEach((f) => {
    counts[f.category] += 1;
  });
  return counts;
}
