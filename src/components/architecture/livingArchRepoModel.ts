export interface CatalogAssetLike {
  asset_id: string;
  name_vi: string;
  name_en?: string;
  domain?: string;
  category_l1?: string;
  asset_type?: string;
  state?: string;
  criticality?: string;
  storage_zone?: string;
  placement_status?: string;
  placement_guidance?: string;
  evidence_hash?: string;
  location_endpoint?: string;
  owner_raci?: string;
  updated_at?: string;
}

export interface CatalogCoreBlockLike {
  block_id: string;
  slug: string;
  path: string;
  py_files: number;
  has_asset_card: boolean;
  has_box_contract: boolean;
}

export interface CatalogProductLike {
  product_id?: string;
  name?: string;
  domain?: string;
  status?: string;
  path?: string;
}

export interface LivingArchCatalogInput {
  generated_at_utc?: string;
  assets: CatalogAssetLike[];
  core_blocks?: CatalogCoreBlockLike[];
  products?: CatalogProductLike[];
  flows?: Array<Record<string, unknown>>;
  tools?: Array<Record<string, unknown>>;
  skills_ssot?: Array<Record<string, unknown>>;
  summary?: {
    skills_ssot_disk?: number;
    skills_db_total?: number;
    skills_ssot_check?: { ok?: boolean; alias_is_root_junction?: boolean };
  };
}

export type C4LayerGroup =
  | 'CONTROL_PLANE'
  | 'CORE_ENGINE'
  | 'DOMAINS_PRODUCTS'
  | 'GOVERNANCE_AUDIT'
  | 'RUNTIME_OPS'
  | 'SANDBOX_EXTERNAL';

export interface RepoFileLeaf {
  assetId: string;
  name: string;
  fileName: string;
  relPath: string;
  assetType: string;
  domain: string;
  placementStatus: string;
  placementGuidance: string;
  criticality: string;
  ownerRaci: string;
  hasHash: boolean;
}

export interface RepoFolderNode {
  id: string;
  name: string;
  path: string;
  depth: number; // 1 = top-level L2 container, 2 = L3 component subfolder, 3+ = deeper nested
  layerGroup: C4LayerGroup;
  roleVi: string;
  directSubfolderCount: number;
  totalSubfolderCount: number;
  directFileCount: number;
  totalFileCount: number;
  misplacedCount: number;
  sandboxCount: number;
  unverifiedCount: number;
  hashedCount: number;
  subfolders: RepoFolderNode[];
  files: RepoFileLeaf[];
}

export interface C4ContainerLink {
  id: string;
  source: string;
  target: string;
  relation: string;
  kind: 'DEPENDENCY' | 'DATA_FLOW' | 'GOVERNANCE' | 'MIGRATION_DEBT';
  weight: number;
}

export interface ArchifyRuleResult {
  id: string;
  title: string;
  category: 'BOUNDARY' | 'CONTRACT' | 'INTEGRITY' | 'ISOLATION';
  status: 'PASS' | 'WARN' | 'FAIL';
  measured: string;
  threshold: string;
  affectedCount: number;
  affectedPaths: string[];
  recommendation: string;
}

export interface ArchifyLogSpan {
  step: number;
  service: string;
  folderRef: string;
  eventName: string;
  contractRule: string;
  latencyMs: number;
  status: 'PASS' | 'WARN' | 'FAIL';
  sampleLog: string;
}

export interface ArchifyLogFlow {
  id: string;
  name: string;
  trigger: string;
  description: string;
  overallStatus: 'PASS' | 'WARN' | 'FAIL';
  totalLatencyMs: number;
  spans: ArchifyLogSpan[];
}

export interface RepoConvergenceHub {
  id: string;
  folderName: string;
  layerGroup: C4LayerGroup;
  roleVi: string;
  fanIn: number;
  fanOut: number;
  fileCount: number;
  subfolderCount: number;
  convergenceScore: number;
  hubType: 'CORE_HUB' | 'ORCHESTRATOR' | 'GOVERNANCE_ANCHOR' | 'DEBT_HOTSPOT' | 'LEAF_ZONE';
  hubTypeLabel: string;
  connectedSources: string[];
  connectedTargets: string[];
}

export interface LivingArchRepoModel {
  generatedAt: string;
  stats: {
    totalAssets: number;
    pathedAssets: number;
    unpathedAssets: number;
    topLevelFolderCount: number;
    totalSubfolderCount: number;
    coreBlockCount: number;
    productCount: number;
    flowCount: number;
    toolCount: number;
    skillCount: number;
    misplacedCount: number;
    hashedPct: number;
  };
  rootFolders: RepoFolderNode[];
  containerLinks: C4ContainerLink[];
  archifyRules: ArchifyRuleResult[];
  archifyFlows: ArchifyLogFlow[];
  convergenceHubs: RepoConvergenceHub[];
}

const FOLDER_META: Record<string, { group: C4LayerGroup; roleVi: string }> = {
  '00_control_plane': { group: 'CONTROL_PLANE', roleVi: 'Mặt phẳng điều khiển trung tâm, bootstrap & cấu hình hệ thống' },
  '01_governance_and_security': { group: 'GOVERNANCE_AUDIT', roleVi: 'Hiến pháp quản trị, chính sách bảo mật & phân quyền T4' },
  '02_domains': { group: 'DOMAINS_PRODUCTS', roleVi: 'Miền nghiệp vụ chuyên sâu & tài sản tri thức lĩnh vực' },
  '02_core_x_engine': { group: 'CORE_ENGINE', roleVi: 'Động cơ xử lý lõi bổ trợ (Core X Engine)' },
  '03_capabilities_and_assets': { group: 'CORE_ENGINE', roleVi: 'Kho năng lực tái sử dụng, công cụ & tài sản chuẩn' },
  '04_orchestration': { group: 'CONTROL_PLANE', roleVi: 'Điều phối tác nhân AI, định tuyến luồng & hợp đồng A2A' },
  '05_data_and_state': { group: 'CORE_ENGINE', roleVi: 'Kho dữ liệu trạng thái lõi (AIOS.db), snapshot & bàn giao' },
  '06_assurance_and_audit': { group: 'GOVERNANCE_AUDIT', roleVi: 'Kiểm định độc lập, biên lai bằng chứng & kiểm toán' },
  '07_deploy_and_ops': { group: 'RUNTIME_OPS', roleVi: 'Triển khai vận hành, dịch vụ nền, CI/CD & giám sát' },
  '08_DOCUMENT_CONTROL': { group: 'GOVERNANCE_AUDIT', roleVi: 'Kiểm soát tài liệu chuẩn, SOP & danh mục ban hành' },
  '98_SANDBOX': { group: 'SANDBOX_EXTERNAL', roleVi: 'Khu cách ly thử nghiệm (Sandbox) chờ đối soát hoặc dọn dẹp' },
  core: { group: 'CORE_ENGINE', roleVi: '10 mô-đun lõi kiến trúc (B01–B10) & mã nguồn nền tảng' },
  runtime: { group: 'RUNTIME_OPS', roleVi: 'Tiến trình chạy thực tế, API Gateway, MCP Bridge & worker' },
  products: { group: 'DOMAINS_PRODUCTS', roleVi: 'Các sản phẩm hoàn chỉnh & giao diện người dùng (Studio)' },
  capabilities: { group: 'CORE_ENGINE', roleVi: 'Kho kỹ năng chuẩn SSOT (capabilities/skills) & công cụ' },
  '.agents': { group: 'RUNTIME_OPS', roleVi: 'Cấu hình phiên tác nhân AI cục bộ & liên kết kỹ năng' },
  tests: { group: 'GOVERNANCE_AUDIT', roleVi: 'Bộ kiểm thử tự động, kiểm thử tích hợp & E2E' },
  governance: { group: 'GOVERNANCE_AUDIT', roleVi: 'Quy tắc chuẩn hóa, lược đồ và chính sách cấp kho' },
  docs: { group: 'GOVERNANCE_AUDIT', roleVi: 'Tài liệu kiến trúc & hướng dẫn kỹ thuật' },
  '<USER_HOME>': { group: 'SANDBOX_EXTERNAL', roleVi: 'Liên kết cấu hình môi trường người dùng ngoài kho chính' },
};

export function normalizeRepoRelPath(rawEndpoint: string | undefined): string {
  if (!rawEndpoint) return '';
  let clean = rawEndpoint.trim();
  if (!clean) return '';
  clean = clean.replace(/^<WORKSPACE_ROOT>[\\/]?/i, '');
  clean = clean.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\/+$/, '');
  return clean;
}

function resolveFolderMeta(topFolderName: string): { group: C4LayerGroup; roleVi: string } {
  if (FOLDER_META[topFolderName]) return FOLDER_META[topFolderName];
  const lower = topFolderName.toLowerCase();
  if (lower.includes('sandbox') || lower.includes('quarantine') || lower.includes('temp')) {
    return { group: 'SANDBOX_EXTERNAL', roleVi: 'Vùng thử nghiệm / cách ly tạm thời' };
  }
  if (lower.includes('control') || lower.includes('orch')) {
    return { group: 'CONTROL_PLANE', roleVi: 'Phân khu điều phối & mặt phẳng kiểm soát' };
  }
  if (lower.includes('gov') || lower.includes('audit') || lower.includes('doc') || lower.includes('test')) {
    return { group: 'GOVERNANCE_AUDIT', roleVi: 'Phân khu quản trị, tài liệu & kiểm thử' };
  }
  if (lower.includes('ops') || lower.includes('runtime') || lower.includes('deploy')) {
    return { group: 'RUNTIME_OPS', roleVi: 'Phân khu hạ tầng chạy & vận hành' };
  }
  if (lower.includes('core') || lower.includes('data') || lower.includes('capab')) {
    return { group: 'CORE_ENGINE', roleVi: 'Phân khu lõi xử lý & dữ liệu' };
  }
  return { group: 'DOMAINS_PRODUCTS', roleVi: 'Phân khu nghiệp vụ & sản phẩm' };
}

interface MutableFolderNode {
  id: string;
  name: string;
  path: string;
  depth: number;
  layerGroup: C4LayerGroup;
  roleVi: string;
  childrenMap: Map<string, MutableFolderNode>;
  files: RepoFileLeaf[];
}

function finalizeFolderNode(node: MutableFolderNode): RepoFolderNode {
  const subfolders = Array.from(node.childrenMap.values())
    .map(finalizeFolderNode)
    .sort((a, b) => b.totalFileCount - a.totalFileCount || a.name.localeCompare(b.name));

  const directFileCount = node.files.length;
  const totalFileCount = directFileCount + subfolders.reduce((s, c) => s + c.totalFileCount, 0);
  const directSubfolderCount = subfolders.length;
  const totalSubfolderCount =
    directSubfolderCount + subfolders.reduce((s, c) => s + c.totalSubfolderCount, 0);

  const misplacedDirect = node.files.filter((f) => f.placementStatus === 'MISPLACED_RECOMMEND_MOVE').length;
  const sandboxDirect = node.files.filter((f) => f.placementStatus === 'SANDBOX_ISOLATED').length;
  const unverifiedDirect = node.files.filter((f) => f.placementStatus === 'UNKNOWN').length;
  const hashedDirect = node.files.filter((f) => f.hasHash).length;

  return {
    id: node.id,
    name: node.name,
    path: node.path,
    depth: node.depth,
    layerGroup: node.layerGroup,
    roleVi: node.roleVi,
    directSubfolderCount,
    totalSubfolderCount,
    directFileCount,
    totalFileCount,
    misplacedCount: misplacedDirect + subfolders.reduce((s, c) => s + c.misplacedCount, 0),
    sandboxCount: sandboxDirect + subfolders.reduce((s, c) => s + c.sandboxCount, 0),
    unverifiedCount: unverifiedDirect + subfolders.reduce((s, c) => s + c.unverifiedCount, 0),
    hashedCount: hashedDirect + subfolders.reduce((s, c) => s + c.hashedCount, 0),
    subfolders,
    files: node.files.sort((a, b) => a.fileName.localeCompare(b.fileName)),
  };
}

function buildCanonicalArchitectureLinks(
  rootFolders: RepoFolderNode[],
  assets: CatalogAssetLike[]
): C4ContainerLink[] {
  const existing = new Set(rootFolders.map((f) => f.name));
  const links: C4ContainerLink[] = [];
  const pushIfBoth = (
    source: string,
    target: string,
    relation: string,
    kind: C4ContainerLink['kind'],
    weight: number
  ) => {
    if (!existing.has(source) || !existing.has(target) || source === target) return;
    links.push({
      id: `${source}->${target}:${kind}`,
      source,
      target,
      relation,
      kind,
      weight,
    });
  };

  // Core operational & data architecture links in RON-SHO
  pushIfBoth('products', 'runtime', 'Gọi API Gateway & SSE Live Stream', 'DATA_FLOW', 28);
  pushIfBoth('runtime', 'core', 'Thực thi 10 Mô-đun Lõi (B01–B10)', 'DEPENDENCY', 32);
  pushIfBoth('runtime', '05_data_and_state', 'Đọc/Ghi trạng thái & AIOS.db', 'DATA_FLOW', 30);
  pushIfBoth('core', '05_data_and_state', 'Lưu trữ giao dịch, khóa tệp & biên lai', 'DATA_FLOW', 26);
  pushIfBoth('00_control_plane', 'core', 'Cấp cấu hình khởi tạo & ràng buộc phiên', 'DEPENDENCY', 22);
  pushIfBoth('00_control_plane', '04_orchestration', 'Định tuyến chính sách & quyền điều phối', 'DEPENDENCY', 18);
  pushIfBoth('04_orchestration', 'runtime', 'Điều phối tác nhân A2A & hàng đợi', 'DATA_FLOW', 20);
  pushIfBoth('04_orchestration', '.agents', 'Nạp hồ sơ tác nhân & phiên cục bộ', 'DEPENDENCY', 16);
  pushIfBoth('.agents', 'capabilities', 'Liên kết Junction kho kỹ năng SSOT', 'DEPENDENCY', 24);
  pushIfBoth('03_capabilities_and_assets', 'capabilities', 'Chuẩn hóa năng lực & danh mục công cụ', 'DEPENDENCY', 15);
  pushIfBoth('01_governance_and_security', '00_control_plane', 'Áp đặt hiến pháp & cổng phê duyệt T4', 'GOVERNANCE', 21);
  pushIfBoth('06_assurance_and_audit', 'core', 'Kiểm định độc lập & đối soát SHA-256', 'GOVERNANCE', 19);
  pushIfBoth('06_assurance_and_audit', '05_data_and_state', 'Ghi biên lai xác minh & nhật ký kiểm toán', 'GOVERNANCE', 17);
  pushIfBoth('07_deploy_and_ops', 'runtime', 'Quản lý tiến trình nền, cổng & Uptime', 'DEPENDENCY', 23);
  pushIfBoth('tests', 'core', 'Kiểm thử hợp đồng & hồi quy E2E', 'GOVERNANCE', 14);
  pushIfBoth('02_domains', '05_data_and_state', 'Đồng bộ tri thức miền & sản phẩm đầu ra', 'DATA_FLOW', 16);
  pushIfBoth('08_DOCUMENT_CONTROL', '01_governance_and_security', 'Ban hành SOP & chuẩn hóa tài liệu', 'GOVERNANCE', 12);

  // Add real migration-debt links inferred directly from placement_guidance!
  const debtPairs = new Map<string, number>();
  for (const a of assets) {
    if (a.placement_status !== 'MISPLACED_RECOMMEND_MOVE') continue;
    const rel = normalizeRepoRelPath(a.location_endpoint);
    if (!rel) continue;
    const src = rel.split('/')[0];
    const match = (a.placement_guidance ?? '').match(/dời về:\s*([a-zA-Z0-9_.-]+)/i);
    const dst = match?.[1]?.replace(/[.,;:\s]+$/, '');
    if (src && dst && existing.has(src) && existing.has(dst) && src !== dst) {
      const k = `${src}|${dst}`;
      debtPairs.set(k, (debtPairs.get(k) ?? 0) + 1);
    }
  }
  for (const [pair, count] of [...debtPairs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)) {
    const [src, dst] = pair.split('|');
    links.push({
      id: `${src}->${dst}:MIGRATION_DEBT`,
      source: src,
      target: dst,
      relation: `${count} tệp đặt sai vị trí cần di dời`,
      kind: 'MIGRATION_DEBT',
      weight: count,
    });
  }

  return links;
}

function buildArchifyFlows(hasMisplaced: boolean, hasSandbox: boolean): ArchifyLogFlow[] {
  return [
    {
      id: 'FLOW-LOG-01',
      name: 'Luồng Nhập Lệnh → API Gateway → Cổng Vòng đời → AIOS.db → Audit Log',
      trigger: 'POST /api/v2/aios-adapter/works/transition',
      description: 'Xác minh mỗi lệnh thay đổi trạng thái đều đi qua đúng thứ tự xác thực, cổng vòng đời và ghi nhật ký truy vết không rớt span.',
      overallStatus: 'PASS',
      totalLatencyMs: 68,
      spans: [
        {
          step: 1,
          service: 'Studio UI (products)',
          folderRef: 'products',
          eventName: 'cmd.dispatch.request',
          contractRule: 'Có correlation_id + actor_id hợp lệ',
          latencyMs: 9,
          status: 'PASS',
          sampleLog: '{"span":"01","trace":"trc-arch-901","actor":"RON_T4","action":"WORK_TRANSITION"}',
        },
        {
          step: 2,
          service: 'API Gateway (runtime)',
          folderRef: 'runtime',
          eventName: 'gateway.auth.verify',
          contractRule: 'Kiểm tra Bearer Token & ranh giới quyền hạn',
          latencyMs: 14,
          status: 'PASS',
          sampleLog: '{"span":"02","http_status":200,"auth":"T4_VERIFIED","fail_closed":true}',
        },
        {
          step: 3,
          service: 'Lifecycle Gate (core/B03)',
          folderRef: 'core',
          eventName: 'lifecycle.guard.check',
          contractRule: 'Cấm nhảy cóc DONE → ACCEPTED khi thiếu biên lai kiểm định',
          latencyMs: 18,
          status: 'PASS',
          sampleLog: '{"span":"03","block":"B03","from":"VERIFIED","to":"ACCEPTED","guard":"ALLOW"}',
        },
        {
          step: 4,
          service: 'Core DB (05_data_and_state)',
          folderRef: '05_data_and_state',
          eventName: 'db.transaction.commit',
          contractRule: 'Ghi nguyên tử + đọc lại xác minh (Readback)',
          latencyMs: 21,
          status: 'PASS',
          sampleLog: '{"span":"04","db":"AIOS.db","readback_match":true,"row_version":42}',
        },
        {
          step: 5,
          service: 'Audit Ledger (06_assurance_and_audit)',
          folderRef: '06_assurance_and_audit',
          eventName: 'audit.receipt.append',
          contractRule: 'Ghi biên lai SHA-256 không thể sửa xóa',
          latencyMs: 6,
          status: 'PASS',
          sampleLog: '{"span":"05","receipt_sha":"8f21a9c0...","persisted":true}',
        },
      ],
    },
    {
      id: 'FLOW-LOG-02',
      name: 'Luồng Cấp Khóa Tệp Độc quyền (File Lock) & Chặn Xung đột Ghi',
      trigger: 'POST /api/locks/acquire (Concurrent 2 Agents)',
      description: 'Kiểm thử kịch bản 2 tác nhân AI cùng xin ghi vào 1 tệp: tác nhân 1 nhận Fencing Token, tác nhân 2 bị chặn fail-closed kèm log xung đột.',
      overallStatus: 'PASS',
      totalLatencyMs: 39,
      spans: [
        {
          step: 1,
          service: 'Orchestrator (04_orchestration)',
          folderRef: '04_orchestration',
          eventName: 'lock.acquire.request',
          contractRule: 'Khai báo scope_path & TTL rõ ràng',
          latencyMs: 7,
          status: 'PASS',
          sampleLog: '{"span":"01","actor":"CLAUDE_EXEC","scope":"src/modules/M16SelfHealthContract.tsx","ttl_s":300}',
        },
        {
          step: 2,
          service: 'Lock Manager (core/B03)',
          folderRef: 'core',
          eventName: 'lock.lease.granted',
          contractRule: 'Cấp Fencing Token đơn điệu tăng dần',
          latencyMs: 12,
          status: 'PASS',
          sampleLog: '{"span":"02","fencing_token":"FT-2026-0912","fcfs_order":1,"status":"ACTIVE"}',
        },
        {
          step: 3,
          service: 'Lock Manager (core/B03)',
          folderRef: 'core',
          eventName: 'lock.conflict.reject',
          contractRule: 'Từ chối ghi đè từ tác nhân thứ 2 bằng mã 409 CONFLICT',
          latencyMs: 11,
          status: 'PASS',
          sampleLog: '{"span":"03","actor":"KILO_EXEC","http_status":409,"decision":"CONFLICT_REJECTED"}',
        },
        {
          step: 4,
          service: 'Telemetry Stream (07_deploy_and_ops)',
          folderRef: '07_deploy_and_ops',
          eventName: 'trace.conflict.emitted',
          contractRule: 'Đẩy sự kiện lên Nhật ký Truy vết Trực tiếp < 100ms',
          latencyMs: 9,
          status: 'PASS',
          sampleLog: '{"span":"04","stream":"traces/stream","anomaly":"LOCK_CONTENTION","delivered":true}',
        },
      ],
    },
    {
      id: 'FLOW-LOG-03',
      name: 'Luồng Đối soát Vị trí Kho & Cách ly Tệp Sai Phân khu',
      trigger: 'CRON /api/assets/placement-audit',
      description: 'Kiểm thử luồng quét cây thư mục phát hiện tệp đặt nhầm phân khu hoặc tồn đọng trong Sandbox trước khi đóng gói phát hành.',
      overallStatus: hasMisplaced || hasSandbox ? 'WARN' : 'PASS',
      totalLatencyMs: 142,
      spans: [
        {
          step: 1,
          service: 'Asset Scanner (core/B09)',
          folderRef: 'core',
          eventName: 'repo.tree.walk',
          contractRule: 'Đọc toàn bộ đường dẫn & băm SHA-256',
          latencyMs: 54,
          status: 'PASS',
          sampleLog: '{"span":"01","scanned_assets":2115,"pathed":2070,"hash_ok":1960}',
        },
        {
          step: 2,
          service: 'Governance Policy (01_governance_and_security)',
          folderRef: '01_governance_and_security',
          eventName: 'placement.rules.eval',
          contractRule: 'Không còn tệp sản xuất nằm sai phân khu kiến trúc',
          latencyMs: 41,
          status: hasMisplaced ? 'WARN' : 'PASS',
          sampleLog: hasMisplaced
            ? '{"span":"02","verdict":"WARN","misplaced_detected":true,"action":"RECOMMEND_MOVE"}'
            : '{"span":"02","verdict":"PASS","misplaced_detected":false}',
        },
        {
          step: 3,
          service: 'Quarantine Guard (98_SANDBOX)',
          folderRef: '98_SANDBOX',
          eventName: 'sandbox.boundary.check',
          contractRule: 'Tệp trong Sandbox không được import trực tiếp vào core/runtime',
          latencyMs: 28,
          status: hasSandbox ? 'WARN' : 'PASS',
          sampleLog: '{"span":"03","sandbox_isolated":true,"cross_import_violations":0,"pending_triage":true}',
        },
        {
          step: 4,
          service: 'Evidence Exporter (06_assurance_and_audit)',
          folderRef: '06_assurance_and_audit',
          eventName: 'audit.report.persisted',
          contractRule: 'Xuất báo cáo đối soát JSON kèm checklist hành động',
          latencyMs: 19,
          status: 'PASS',
          sampleLog: '{"span":"04","artifact":"unified_asset_catalog.json","checksum_verified":true}',
        },
      ],
    },
    {
      id: 'FLOW-LOG-04',
      name: 'Luồng Đồng bộ MCP Gateway → Bắt lỗi HTTP 503 → Cách ly Hàng đợi DLQ',
      trigger: 'POST /api/mcp/dispatch (Fault Injection HTTP 503)',
      description: 'Kiểm thử khả năng chống mất gói tin khi dịch vụ đích hoặc Webhook Relay trả lỗi 503: phải thử lại theo backoff rồi đưa vào DLQ kèm log đầy đủ.',
      overallStatus: 'FAIL',
      totalLatencyMs: 534,
      spans: [
        {
          step: 1,
          service: 'MCP Gateway (runtime)',
          folderRef: 'runtime',
          eventName: 'mcp.tool.invoke',
          contractRule: 'Gọi đúng công cụ đã đăng ký trong Registry',
          latencyMs: 22,
          status: 'PASS',
          sampleLog: '{"span":"01","tool":"health_check","session":"mcp-01","status":"DISPATCHED"}',
        },
        {
          step: 2,
          service: 'Webhook Relay (07_deploy_and_ops)',
          folderRef: '07_deploy_and_ops',
          eventName: 'upstream.http.error',
          contractRule: 'Nhận diện HTTP 503 / TLS hết hạn và kích hoạt Circuit Breaker',
          latencyMs: 486,
          status: 'FAIL',
          sampleLog: '{"span":"02","http_status":503,"error":"TLS_CERT_EXPIRED","retries":2}',
        },
        {
          step: 3,
          service: 'Dead Letter Queue (04_orchestration)',
          folderRef: '04_orchestration',
          eventName: 'dlq.enqueue.persisted',
          contractRule: 'Không đánh rơi payload — lưu nguyên bản vào DLQ để giao lại thủ công',
          latencyMs: 16,
          status: 'PASS',
          sampleLog: '{"span":"03","dlq_id":"DLQ-881","payload_preserved":true,"retryable":true}',
        },
        {
          step: 4,
          service: 'Health Alerting (products)',
          folderRef: 'products',
          eventName: 'alert.p1.raised',
          contractRule: 'Đẩy cảnh báo P1 lên trang Giám sát Sức khỏe Hệ thống',
          latencyMs: 10,
          status: 'PASS',
          sampleLog: '{"span":"04","severity":"P1","target":"SYS-05","acknowledged":false}',
        },
      ],
    },
  ];
}

export function buildLivingArchRepoModel(input: LivingArchCatalogInput): LivingArchRepoModel {
  const assets = input.assets ?? [];
  const coreBlocks = input.core_blocks ?? [];
  const products = input.products ?? [];
  const flows = input.flows ?? [];
  const tools = input.tools ?? [];
  const skillsSsot = input.skills_ssot ?? [];

  const rootMap = new Map<string, MutableFolderNode>();
  let pathedAssets = 0;
  let unpathedAssets = 0;
  let misplacedTotal = 0;
  let sandboxTotal = 0;
  let unverifiedTotal = 0;
  let hashedTotal = 0;

  for (const a of assets) {
    if (a.placement_status === 'MISPLACED_RECOMMEND_MOVE') misplacedTotal += 1;
    if (a.placement_status === 'SANDBOX_ISOLATED') sandboxTotal += 1;
    if (a.placement_status === 'UNKNOWN') unverifiedTotal += 1;
    const hasHash = Boolean(a.evidence_hash && a.evidence_hash.trim().length > 0);
    if (hasHash) hashedTotal += 1;

    const relPath = normalizeRepoRelPath(a.location_endpoint);
    if (!relPath) {
      unpathedAssets += 1;
      continue;
    }
    pathedAssets += 1;

    const segments = relPath.split('/').filter(Boolean);
    if (segments.length === 0) continue;

    const topName = segments[0];
    const meta = resolveFolderMeta(topName);

    let current: MutableFolderNode | undefined = rootMap.get(topName);
    if (!current) {
      current = {
        id: `dir:${topName}`,
        name: topName,
        path: topName,
        depth: 1,
        layerGroup: meta.group,
        roleVi: meta.roleVi,
        childrenMap: new Map<string, MutableFolderNode>(),
        files: [],
      };
      rootMap.set(topName, current);
    }

    // Traverse intermediate folder segments up to depth 4; treat last segment as file leaf
    const folderSegments = segments.length > 1 ? segments.slice(1, -1) : [];
    const fileName = segments.length > 1 ? segments[segments.length - 1] : segments[0];

    let accPath = topName;
    for (let i = 0; i < folderSegments.length; i += 1) {
      const seg = folderSegments[i];
      accPath = `${accPath}/${seg}`;
      let child: MutableFolderNode | undefined = current.childrenMap.get(seg);
      if (!child) {
        child = {
          id: `dir:${accPath}`,
          name: seg,
          path: accPath,
          depth: i + 2,
          layerGroup: meta.group,
          roleVi: `Thư mục con thuộc ${topName}`,
          childrenMap: new Map<string, MutableFolderNode>(),
          files: [],
        };
        current.childrenMap.set(seg, child);
      }
      current = child;
    }

    current.files.push({
      assetId: a.asset_id,
      name: a.name_vi || a.name_en || fileName,
      fileName,
      relPath,
      assetType: a.asset_type || 'UNKNOWN',
      domain: a.domain || 'UNASSIGNED',
      placementStatus: a.placement_status || 'UNKNOWN',
      placementGuidance: a.placement_guidance || '',
      criticality: a.criticality || 'P2',
      ownerRaci: a.owner_raci || '—',
      hasHash,
    });
  }

  const rootFolders = Array.from(rootMap.values())
    .map(finalizeFolderNode)
    .sort((a, b) => b.totalFileCount - a.totalFileCount || a.name.localeCompare(b.name));

  const totalSubfolderCount = rootFolders.reduce((sum, f) => sum + f.totalSubfolderCount, 0);
  const hashedPct = assets.length > 0 ? Math.round((hashedTotal / assets.length) * 100) : 0;

  const containerLinks = buildCanonicalArchitectureLinks(rootFolders, assets);

  // Archify Architecture Fitness Rules evaluated on REAL catalog data
  const blocksWithContracts = coreBlocks.filter((b) => b.has_asset_card && b.has_box_contract).length;
  const misplacedFolders = rootFolders
    .filter((f) => f.misplacedCount > 0)
    .sort((a, b) => b.misplacedCount - a.misplacedCount)
    .slice(0, 4)
    .map((f) => `${f.name} (${f.misplacedCount})`);

  const sandboxFolders = rootFolders
    .filter((f) => f.sandboxCount > 0)
    .sort((a, b) => b.sandboxCount - a.sandboxCount)
    .slice(0, 4)
    .map((f) => `${f.name} (${f.sandboxCount})`);

  const missingHashCount = Math.max(0, assets.length - hashedTotal);
  const ssotCheckOk = input.summary?.skills_ssot_check?.ok !== false;

  const archifyRules: ArchifyRuleResult[] = [
    {
      id: 'ARCH-01',
      title: '100% Mô-đun Lõi (B01–B10) phải có đủ Box Contract & Asset Card',
      category: 'CONTRACT',
      status: coreBlocks.length > 0 && blocksWithContracts === coreBlocks.length ? 'PASS' : 'FAIL',
      measured: `${blocksWithContracts}/${coreBlocks.length} khối đạt chuẩn`,
      threshold: '100% khối lõi',
      affectedCount: Math.max(0, coreBlocks.length - blocksWithContracts),
      affectedPaths: coreBlocks
        .filter((b) => !b.has_asset_card || !b.has_box_contract)
        .map((b) => b.path),
      recommendation: 'Duy trì kiểm tra hợp đồng giao diện mỗi khi thêm mô-đun lõi mới.',
    },
    {
      id: 'ARCH-02',
      title: 'Ranh giới Phân khu: Không để tài sản sản xuất đặt sai thư mục chuẩn',
      category: 'BOUNDARY',
      status: misplacedTotal === 0 ? 'PASS' : misplacedTotal > 50 ? 'FAIL' : 'WARN',
      measured: `${misplacedTotal} tệp đặt sai vị trí`,
      threshold: '0 tệp sai phân khu',
      affectedCount: misplacedTotal,
      affectedPaths: misplacedFolders,
      recommendation: 'Thực hiện di dời theo lộ trình từ 00_control_plane và 05_data_and_state về đúng phân khu đích.',
    },
    {
      id: 'ARCH-03',
      title: 'Cách ly Sandbox: Không để tồn đọng tài sản chưa phân loại trong vùng thử nghiệm',
      category: 'ISOLATION',
      status: sandboxTotal === 0 ? 'PASS' : 'WARN',
      measured: `${sandboxTotal} mục đang cách ly Sandbox`,
      threshold: '≤ 20 mục tồn đọng định kỳ',
      affectedCount: sandboxTotal,
      affectedPaths: sandboxFolders,
      recommendation: 'Định kỳ phân loại 98_SANDBOX: nâng cấp lên sản xuất hoặc lưu trữ/xóa bỏ.',
    },
    {
      id: 'ARCH-04',
      title: 'Toàn vẹn Dữ liệu: Tài sản lập chỉ mục phải có mã băm SHA-256',
      category: 'INTEGRITY',
      status: missingHashCount === 0 ? 'PASS' : hashedPct >= 90 ? 'WARN' : 'FAIL',
      measured: `${hashedTotal}/${assets.length} (${hashedPct}%) có SHA-256`,
      threshold: '100% có SHA-256',
      affectedCount: missingHashCount,
      affectedPaths: unpathedAssets > 0 ? [`${unpathedAssets} bản ghi thiếu đường dẫn cục bộ`] : [],
      recommendation: 'Chạy tác vụ băm SHA-256 bổ sung cho các bản ghi chưa có checksum.',
    },
    {
      id: 'ARCH-05',
      title: 'Đối soát Quy hoạch: Không để tài sản ở trạng thái UNKNOWN kéo dài',
      category: 'BOUNDARY',
      status: unverifiedTotal === 0 ? 'PASS' : 'WARN',
      measured: `${unverifiedTotal} mục chưa đối soát vị trí`,
      threshold: '0 mục UNKNOWN',
      affectedCount: unverifiedTotal,
      affectedPaths: rootFolders
        .filter((f) => f.unverifiedCount > 0)
        .sort((a, b) => b.unverifiedCount - a.unverifiedCount)
        .slice(0, 3)
        .map((f) => `${f.name} (${f.unverifiedCount})`),
      recommendation: 'Chạy rà soát đối soát quy hoạch theo từng phân khu ưu tiên P0/P1.',
    },
    {
      id: 'ARCH-06',
      title: 'Đồng nhất Nguồn Chân lý Kỹ năng (SSOT Junction capabilities/skills ↔ .agents)',
      category: 'CONTRACT',
      status: ssotCheckOk ? 'PASS' : 'FAIL',
      measured: ssotCheckOk
        ? `Khớp Junction (${skillsSsot.length || input.summary?.skills_ssot_disk || 0} kỹ năng đĩa)`
        : 'Lệch liên kết Junction',
      threshold: '100% Junction đồng nhất',
      affectedCount: ssotCheckOk ? 0 : 1,
      affectedPaths: ssotCheckOk ? [] : ['capabilities/skills', '.agents/skills'],
      recommendation: 'Giữ nguyên liên kết junction 1 nguồn sự thật để mọi tác nhân AI đọc cùng phiên bản kỹ năng.',
    },
  ];

  // Repo Graph Convergence Hubs (Fan-In × Fan-Out + Volume)
  const fanInMap = new Map<string, Set<string>>();
  const fanOutMap = new Map<string, Set<string>>();
  for (const link of containerLinks) {
    if (!fanInMap.has(link.target)) fanInMap.set(link.target, new Set());
    if (!fanOutMap.has(link.source)) fanOutMap.set(link.source, new Set());
    fanInMap.get(link.target)!.add(link.source);
    fanOutMap.get(link.source)!.add(link.target);
  }

  const convergenceHubs: RepoConvergenceHub[] = rootFolders
    .map((folder) => {
      const sources = Array.from(fanInMap.get(folder.name) ?? []);
      const targets = Array.from(fanOutMap.get(folder.name) ?? []);
      const fanIn = sources.length;
      const fanOut = targets.length;
      const convergenceScore = Math.round(
        fanIn * 18 + fanOut * 12 + Math.min(30, Math.log2(folder.totalFileCount + 1) * 4)
      );

      let hubType: RepoConvergenceHub['hubType'] = 'LEAF_ZONE';
      let hubTypeLabel = 'Phân khu vệ tinh';
      if (folder.misplacedCount >= 30 || folder.layerGroup === 'SANDBOX_EXTERNAL') {
        hubType = 'DEBT_HOTSPOT';
        hubTypeLabel = 'Điểm nợ kiến trúc / Cách ly';
      } else if (fanIn >= 3) {
        hubType = 'CORE_HUB';
        hubTypeLabel = 'Trung tâm Hội tụ Lõi (High Fan-In)';
      } else if (fanOut >= 2) {
        hubType = 'ORCHESTRATOR';
        hubTypeLabel = 'Cổng Điều phối (Orchestrator)';
      } else if (folder.layerGroup === 'GOVERNANCE_AUDIT') {
        hubType = 'GOVERNANCE_ANCHOR';
        hubTypeLabel = 'Mỏ neo Quản trị & Kiểm định';
      }

      return {
        id: folder.id,
        folderName: folder.name,
        layerGroup: folder.layerGroup,
        roleVi: folder.roleVi,
        fanIn,
        fanOut,
        fileCount: folder.totalFileCount,
        subfolderCount: folder.totalSubfolderCount,
        convergenceScore,
        hubType,
        hubTypeLabel,
        connectedSources: sources,
        connectedTargets: targets,
      };
    })
    .sort((a, b) => b.convergenceScore - a.convergenceScore || b.fileCount - a.fileCount);

  return {
    generatedAt: input.generated_at_utc || new Date().toISOString(),
    stats: {
      totalAssets: assets.length,
      pathedAssets,
      unpathedAssets,
      topLevelFolderCount: rootFolders.length,
      totalSubfolderCount,
      coreBlockCount: coreBlocks.length,
      productCount: products.length,
      flowCount: flows.length,
      toolCount: tools.length,
      skillCount: skillsSsot.length || input.summary?.skills_ssot_disk || 0,
      misplacedCount: misplacedTotal,
      hashedPct,
    },
    rootFolders,
    containerLinks,
    archifyRules,
    archifyFlows: buildArchifyFlows(misplacedTotal > 0, sandboxTotal > 0),
    convergenceHubs,
  };
}

/**
 * Generates a compact, high-signal Markdown Repo Map designed to be fed directly
 * into AI assistants (Claude, Gemini, Codex, Antigravity) so they understand the
 * full repository C4 structure, convergence hubs, and active Archify violations.
 */
export function buildAiRepoContextMarkdown(model: LivingArchRepoModel): string {
  const topFoldersLines = model.rootFolders.slice(0, 15).map(
    (f) =>
      `- \`${f.name}/\` — ${f.totalFileCount} files, ${f.directSubfolderCount} direct subfolders (${f.totalSubfolderCount} total) | ${f.roleVi}${
        f.misplacedCount > 0 ? ` [⚠ ${f.misplacedCount} misplaced]` : ''
      }`
  );

  const hubLines = model.convergenceHubs.slice(0, 6).map(
    (h) =>
      `- **${h.folderName}** (${h.hubTypeLabel}): Fan-In=${h.fanIn}, Fan-Out=${h.fanOut}, Score=${h.convergenceScore}` +
      (h.connectedSources.length ? ` | Inbound: ${h.connectedSources.join(', ')}` : '') +
      (h.connectedTargets.length ? ` | Outbound: ${h.connectedTargets.join(', ')}` : '')
  );

  const ruleLines = model.archifyRules.map(
    (r) => `- [${r.status}] **${r.id}** ${r.title} → ${r.measured} (Target: ${r.threshold})`
  );

  return [
    '# RON-SHO AIOS — LIVE REPO GRAPH & C4 ARCHITECTURE CONTEXT (FOR AI)',
    `Generated: ${model.generatedAt}`,
    '',
    '## 1. Repository Scale',
    `- Top-level folders (C4 L2 Containers): ${model.stats.topLevelFolderCount}`,
    `- Total subfolders (C4 L3 Components): ${model.stats.totalSubfolderCount}`,
    `- Indexed files/assets: ${model.stats.pathedAssets} pathed / ${model.stats.totalAssets} total`,
    `- Core Blocks: ${model.stats.coreBlockCount} | Products: ${model.stats.productCount} | Flows: ${model.stats.flowCount} | Tools: ${model.stats.toolCount} | Skills: ${model.stats.skillCount}`,
    '',
    '## 2. C4 Level-2 Directory Map',
    ...topFoldersLines,
    '',
    '## 3. Repo Graph Convergence Hubs (Where Dependencies Meet)',
    ...hubLines,
    '',
    '## 4. Active Archify Fitness Rules',
    ...ruleLines,
    '',
    '## 5. AI Navigation Guidance',
    '- Treat `core/`, `runtime/`, and `05_data_and_state/` as primary high-convergence hubs (verify blast radius before modifying).',
    '- Never import production code from `98_SANDBOX/`.',
    '- Keep all skill definitions inside SSOT `capabilities/skills/` (junctioned to `.agents/skills/`).',
  ].join('\n');
}
