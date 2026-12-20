import type {
  ArchifyLogFlow,
  C4ContainerLink,
  C4LayerGroup,
  LivingArchRepoModel,
  RepoFileLeaf,
  RepoFolderNode,
} from './livingArchRepoModel';

export type C4LevelId =
  | 'L1_CONTEXT'
  | 'L2_CONTAINERS'
  | 'L3_COMPONENTS'
  | 'L4_CODE'
  | 'L5_DYNAMIC';

export type C4NodeKind =
  | 'actor'
  | 'system'
  | 'external'
  | 'zone'
  | 'container'
  | 'component'
  | 'file_group'
  | 'flow_step_node';

export type C4EdgeKind = C4ContainerLink['kind'] | 'DYNAMIC_STEP' | 'INTERNAL_FLOW';

export interface C4DiagramNodeData extends Record<string, unknown> {
  label: string;
  subtitle: string;
  techTag: string;
  kind: C4NodeKind;
  layerGroup?: C4LayerGroup;
  accentColor: string;
  folderPath?: string;
  canDrillDown: boolean;
  drillTargetLevel?: C4LevelId;
  drillTargetPath?: string | null;
  statusTone: 'nominal' | 'warn' | 'critical' | 'neutral';
  metrics?: {
    subfolders?: number;
    files?: number;
    misplaced?: number;
    sandbox?: number;
    fanIn?: number;
    fanOut?: number;
  };
  sampleItems?: string[];
  fileCategoryKey?: string;
  stepBadges?: number[];
  isActiveStep?: boolean;
  isCompound?: boolean;
}

export interface C4DiagramNode {
  id: string;
  type: 'c4Compound' | 'c4Element' | 'c4Actor';
  position: { x: number; y: number };
  parentId?: string;
  extent?: 'parent';
  style?: { width: number; height: number; zIndex?: number };
  data: C4DiagramNodeData;
}

export interface C4DiagramEdgeData extends Record<string, unknown> {
  relation: string;
  kind: C4EdgeKind;
  weight?: number;
  stepNumber?: number;
  latencyMs?: number;
  spanStatus?: 'PASS' | 'WARN' | 'FAIL';
  contractRule?: string;
  sampleLog?: string;
}

export interface C4DiagramEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  animated?: boolean;
  data: C4DiagramEdgeData;
}

export interface C4BreadcrumbItem {
  label: string;
  level: C4LevelId;
  path: string | null;
}

export interface C4DiagramSpec {
  level: C4LevelId;
  viewId: string;
  viewTitle: string;
  viewSubtitle: string;
  focusPath: string | null;
  activeFlowId?: string;
  nodes: C4DiagramNode[];
  edges: C4DiagramEdge[];
  breadcrumbs: C4BreadcrumbItem[];
  allFilesInScope?: RepoFileLeaf[];
}

export interface C4BuildOptions {
  level: C4LevelId;
  focusPath?: string | null;
  showAllRootFolders?: boolean;
  edgeFilter?: 'ALL' | C4ContainerLink['kind'];
  flowId?: string;
  activeStep?: number | null;
}

export const ZONE_META: Record<
  C4LayerGroup,
  { label: string; shortLabel: string; accent: string; order: number }
> = {
  CONTROL_PLANE: {
    label: 'Mặt phẳng Điều khiển & Điều phối',
    shortLabel: 'Control Plane',
    accent: '#FF790F',
    order: 0,
  },
  CORE_ENGINE: {
    label: 'Lõi Hệ thống, Dữ liệu & Năng lực',
    shortLabel: 'Core Engine & State',
    accent: '#38BDF8',
    order: 1,
  },
  RUNTIME_OPS: {
    label: 'Hạ tầng Chạy & Vận hành',
    shortLabel: 'Runtime & Ops',
    accent: '#00E5FF',
    order: 2,
  },
  GOVERNANCE_AUDIT: {
    label: 'Quản trị, Chính sách & Kiểm định',
    shortLabel: 'Governance & Audit',
    accent: '#A78BFA',
    order: 3,
  },
  DOMAINS_PRODUCTS: {
    label: 'Sản phẩm, Ứng dụng & Nghiệp vụ',
    shortLabel: 'Products & Domains',
    accent: '#34D399',
    order: 4,
  },
  SANDBOX_EXTERNAL: {
    label: 'Cách ly Sandbox & Kho Mở rộng',
    shortLabel: 'Sandbox & Archive',
    accent: '#FBBF24',
    order: 5,
  },
};

export function findFolderNodeByPath(
  roots: RepoFolderNode[],
  targetPath: string | null | undefined
): RepoFolderNode | null {
  if (!targetPath) return null;
  for (const node of roots) {
    if (node.path === targetPath) return node;
    if (targetPath.startsWith(`${node.path}/`)) {
      const found = findFolderNodeByPath(node.subfolders, targetPath);
      if (found) return found;
    }
  }
  return null;
}

export function collectAllFilesRecursive(node: RepoFolderNode): RepoFileLeaf[] {
  const out: RepoFileLeaf[] = [...node.files];
  for (const sub of node.subfolders) {
    out.push(...collectAllFilesRecursive(sub));
  }
  return out;
}

function resolveStatusTone(folder: RepoFolderNode): 'nominal' | 'warn' | 'critical' {
  if (folder.misplacedCount >= 20) return 'critical';
  if (folder.misplacedCount > 0 || folder.sandboxCount > 0) return 'warn';
  return 'nominal';
}

function buildBreadcrumbsForPath(level: C4LevelId, focusPath: string | null): C4BreadcrumbItem[] {
  const crumbs: C4BreadcrumbItem[] = [
    { label: 'L1 · Landscape', level: 'L1_CONTEXT', path: null },
  ];
  if (level === 'L1_CONTEXT') return crumbs;
  if (level === 'L5_DYNAMIC') {
    crumbs.push({ label: 'L2 · Containers', level: 'L2_CONTAINERS', path: null });
    crumbs.push({ label: 'L5 · Dynamic Flows', level: 'L5_DYNAMIC', path: null });
    return crumbs;
  }

  crumbs.push({ label: 'L2 · Containers', level: 'L2_CONTAINERS', path: null });
  if (!focusPath || level === 'L2_CONTAINERS') return crumbs;

  const segments = focusPath.split('/').filter(Boolean);
  let acc = '';
  for (const seg of segments) {
    acc = acc ? `${acc}/${seg}` : seg;
    crumbs.push({ label: `${seg}/`, level: 'L3_COMPONENTS', path: acc });
  }
  if (level === 'L4_CODE') {
    crumbs.push({ label: 'L4 · Code Graph', level: 'L4_CODE', path: focusPath });
  }
  return crumbs;
}

function buildL1ContextView(model: LivingArchRepoModel): C4DiagramSpec {
  const controlFolder = model.rootFolders.find((f) => f.name === '00_control_plane');
  const runtimeFolder = model.rootFolders.find((f) => f.name === 'runtime');
  const coreFolder = model.rootFolders.find((f) => f.name === 'core');
  const dataFolder = model.rootFolders.find((f) => f.name === '05_data_and_state');

  const nodes: C4DiagramNode[] = [
    {
      id: 'actor-ron',
      type: 'c4Actor',
      position: { x: 24, y: 76 },
      style: { width: 226, height: 112 },
      data: {
        label: 'Ron · Chủ quyền (T4)',
        subtitle: 'Phê duyệt cuối cùng, kiểm toán kiến trúc và ban hành quyết định vận hành.',
        techTag: 'HUMAN ACTOR · T4',
        kind: 'actor',
        accentColor: '#FF790F',
        canDrillDown: false,
        statusTone: 'nominal',
      },
    },
    {
      id: 'actor-ai-fleet',
      type: 'c4Actor',
      position: { x: 24, y: 266 },
      style: { width: 226, height: 116 },
      data: {
        label: 'Đội ngũ Tác nhân AI',
        subtitle: 'Kilo · Gemini · Antigravity · Codex đọc Repo Graph, thực thi mã và kiểm định GP-07.',
        techTag: 'MULTI-AGENT FLEET',
        kind: 'actor',
        accentColor: '#00E5FF',
        canDrillDown: true,
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: model.rootFolders.some((f) => f.name === '.agents') ? '.agents' : null,
        statusTone: 'nominal',
      },
    },
    // Center Compound System Box
    {
      id: 'sys-ronsho',
      type: 'c4Compound',
      position: { x: 340, y: 20 },
      style: { width: 510, height: 420 },
      data: {
        label: 'RON-SHO AIOS · Hệ Điều Hành Tác Nhân AI',
        subtitle: `${model.stats.topLevelFolderCount} thư mục gốc · ${model.stats.totalSubfolderCount} thư mục con · ${model.stats.pathedAssets.toLocaleString()} tệp có đường dẫn`,
        techTag: 'C4 SYSTEM BOUNDARY · Bấm ↗ mở L2',
        kind: 'system',
        accentColor: '#34D399',
        canDrillDown: true,
        drillTargetLevel: 'L2_CONTAINERS',
        drillTargetPath: null,
        statusTone: model.stats.misplacedCount > 0 ? 'warn' : 'nominal',
        isCompound: true,
        metrics: {
          subfolders: model.stats.totalSubfolderCount,
          files: model.stats.pathedAssets,
          misplaced: model.stats.misplacedCount,
        },
      },
    },
    // 4 Preview Core Containers nested inside System Box (clickable straight to L3!)
    {
      id: 'l1-sub-control',
      type: 'c4Element',
      parentId: 'sys-ronsho',
      extent: 'parent',
      position: { x: 22, y: 92 },
      style: { width: 222, height: 122 },
      data: {
        label: '00_control_plane/',
        subtitle: 'Mặt phẳng điều khiển, bootstrap & phân quyền T4',
        techTag: 'CONTROL PLANE',
        kind: 'container',
        layerGroup: 'CONTROL_PLANE',
        accentColor: '#FF790F',
        folderPath: '00_control_plane',
        canDrillDown: Boolean(controlFolder),
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: controlFolder ? '00_control_plane' : null,
        statusTone: controlFolder ? resolveStatusTone(controlFolder) : 'nominal',
        metrics: {
          subfolders: controlFolder?.totalSubfolderCount ?? 0,
          files: controlFolder?.totalFileCount ?? 0,
          misplaced: controlFolder?.misplacedCount ?? 0,
        },
      },
    },
    {
      id: 'l1-sub-runtime',
      type: 'c4Element',
      parentId: 'sys-ronsho',
      extent: 'parent',
      position: { x: 266, y: 92 },
      style: { width: 222, height: 122 },
      data: {
        label: 'runtime/',
        subtitle: 'API Gateway, MCP Bridge & tiến trình nền',
        techTag: 'RUNTIME ENGINE',
        kind: 'container',
        layerGroup: 'RUNTIME_OPS',
        accentColor: '#00E5FF',
        folderPath: 'runtime',
        canDrillDown: Boolean(runtimeFolder),
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: runtimeFolder ? 'runtime' : null,
        statusTone: runtimeFolder ? resolveStatusTone(runtimeFolder) : 'nominal',
        metrics: {
          subfolders: runtimeFolder?.totalSubfolderCount ?? 0,
          files: runtimeFolder?.totalFileCount ?? 0,
          misplaced: runtimeFolder?.misplacedCount ?? 0,
        },
      },
    },
    {
      id: 'l1-sub-core',
      type: 'c4Element',
      parentId: 'sys-ronsho',
      extent: 'parent',
      position: { x: 22, y: 248 },
      style: { width: 222, height: 122 },
      data: {
        label: 'core/ (B01–B10)',
        subtitle: `${model.stats.coreBlockCount} mô-đun lõi Gen-2 thực thi vòng đời & khóa tệp`,
        techTag: 'CORE KERNEL',
        kind: 'container',
        layerGroup: 'CONTROL_PLANE',
        accentColor: '#34D399',
        folderPath: 'core',
        canDrillDown: Boolean(coreFolder),
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: coreFolder ? 'core' : null,
        statusTone: coreFolder ? resolveStatusTone(coreFolder) : 'nominal',
        metrics: {
          subfolders: coreFolder?.totalSubfolderCount ?? 0,
          files: coreFolder?.totalFileCount ?? 0,
          misplaced: coreFolder?.misplacedCount ?? 0,
        },
      },
    },
    {
      id: 'l1-sub-data',
      type: 'c4Element',
      parentId: 'sys-ronsho',
      extent: 'parent',
      position: { x: 266, y: 248 },
      style: { width: 222, height: 122 },
      data: {
        label: '05_data_and_state/',
        subtitle: 'AIOS.db SQLite, biên lai kiểm chứng & snapshot',
        techTag: 'DATA & STATE',
        kind: 'container',
        layerGroup: 'CORE_ENGINE',
        accentColor: '#38BDF8',
        folderPath: '05_data_and_state',
        canDrillDown: Boolean(dataFolder),
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: dataFolder ? '05_data_and_state' : null,
        statusTone: dataFolder ? resolveStatusTone(dataFolder) : 'nominal',
        metrics: {
          subfolders: dataFolder?.totalSubfolderCount ?? 0,
          files: dataFolder?.totalFileCount ?? 0,
          misplaced: dataFolder?.misplacedCount ?? 0,
        },
      },
    },
    // External Systems (Right)
    {
      id: 'ext-mcp',
      type: 'c4Element',
      position: { x: 945, y: 36 },
      style: { width: 248, height: 112 },
      data: {
        label: 'MCP Gateway & Công cụ',
        subtitle: `${model.stats.toolCount} công cụ thực thi · ${model.stats.skillCount} kỹ năng SSOT`,
        techTag: 'MCP PROTOCOL :8001',
        kind: 'external',
        accentColor: '#A78BFA',
        canDrillDown: true,
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: model.rootFolders.some((f) => f.name === 'capabilities') ? 'capabilities' : null,
        statusTone: 'nominal',
      },
    },
    {
      id: 'ext-evidence',
      type: 'c4Element',
      position: { x: 945, y: 178 },
      style: { width: 248, height: 112 },
      data: {
        label: 'Kho Bằng chứng & AIOS.db',
        subtitle: `${model.stats.totalAssets.toLocaleString()} tài sản · ${model.stats.hashedPct}% SHA-256`,
        techTag: 'SQLITE · SHA-256 SSOT',
        kind: 'external',
        accentColor: '#38BDF8',
        canDrillDown: true,
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: model.rootFolders.some((f) => f.name === '06_assurance_and_audit')
          ? '06_assurance_and_audit'
          : null,
        statusTone: model.stats.hashedPct >= 95 ? 'nominal' : 'warn',
      },
    },
    {
      id: 'ext-products',
      type: 'c4Element',
      position: { x: 945, y: 320 },
      style: { width: 248, height: 112 },
      data: {
        label: '9 Sản phẩm & Giao diện',
        subtitle: `${model.stats.productCount} sản phẩm · ${model.stats.flowCount} quy trình vận hành`,
        techTag: 'REACT STUDIO · CLI · OPS',
        kind: 'external',
        accentColor: '#34D399',
        canDrillDown: true,
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: model.rootFolders.some((f) => f.name === 'products') ? 'products' : null,
        statusTone: 'nominal',
      },
    },
  ];

  const edges: C4DiagramEdge[] = [
    {
      id: 'e-ron-ctrl',
      source: 'actor-ron',
      target: 'l1-sub-control',
      label: 'Phê duyệt T4 & Chính sách',
      animated: true,
      data: { relation: 'Phê duyệt T4 & Chính sách', kind: 'GOVERNANCE' },
    },
    {
      id: 'e-ai-run',
      source: 'actor-ai-fleet',
      target: 'l1-sub-runtime',
      label: 'Đọc Repo Graph & Thực thi',
      animated: true,
      data: { relation: 'Đọc Repo Graph & Thực thi', kind: 'DATA_FLOW' },
    },
    {
      id: 'e-ctrl-core',
      source: 'l1-sub-control',
      target: 'l1-sub-core',
      label: 'Ràng buộc cấu hình',
      data: { relation: 'Ràng buộc cấu hình', kind: 'DEPENDENCY' },
    },
    {
      id: 'e-run-core',
      source: 'l1-sub-runtime',
      target: 'l1-sub-core',
      label: 'Thực thi B01–B10',
      data: { relation: 'Thực thi B01–B10', kind: 'DEPENDENCY' },
    },
    {
      id: 'e-core-data',
      source: 'l1-sub-core',
      target: 'l1-sub-data',
      label: 'Lưu giao dịch & khóa',
      data: { relation: 'Lưu giao dịch & khóa', kind: 'DATA_FLOW' },
    },
    {
      id: 'e-run-mcp',
      source: 'l1-sub-runtime',
      target: 'ext-mcp',
      label: 'Gọi công cụ MCP',
      animated: true,
      data: { relation: 'Gọi công cụ MCP', kind: 'DATA_FLOW' },
    },
    {
      id: 'e-data-ev',
      source: 'l1-sub-data',
      target: 'ext-evidence',
      label: 'Đối soát SHA-256',
      data: { relation: 'Đối soát SHA-256', kind: 'GOVERNANCE' },
    },
    {
      id: 'e-run-prod',
      source: 'l1-sub-runtime',
      target: 'ext-products',
      label: 'SSE Live Stream & API',
      data: { relation: 'SSE Live Stream & API', kind: 'DATA_FLOW' },
    },
  ];

  return {
    level: 'L1_CONTEXT',
    viewId: 'view:l1-landscape',
    viewTitle: 'C4 Cấp 1 · System Landscape & Context View',
    viewSubtitle:
      'Bối cảnh tương tác toàn hệ thống. Bấm đúp vào khối trung tâm RON-SHO AIOS để mở L2 Containers, hoặc bấm thẳng vào 1 trong 4 lõi bên trong để đi sâu L3.',
    focusPath: null,
    nodes,
    edges,
    breadcrumbs: buildBreadcrumbsForPath('L1_CONTEXT', null),
  };
}

function buildL2ContainersView(
  model: LivingArchRepoModel,
  showAllRootFolders: boolean,
  edgeFilter: 'ALL' | C4ContainerLink['kind']
): C4DiagramSpec {
  // Prioritize architectural folders with active links or highest file counts
  const linkedNames = new Set<string>();
  for (const l of model.containerLinks) {
    linkedNames.add(l.source);
    linkedNames.add(l.target);
  }

  const visibleFolders = showAllRootFolders
    ? model.rootFolders
    : model.rootFolders.filter((f, idx) => linkedNames.has(f.name) || idx < 16);

  const hubMap = new Map(model.convergenceHubs.map((h) => [h.folderName, h]));

  const groups: C4LayerGroup[] = [
    'CONTROL_PLANE',
    'CORE_ENGINE',
    'RUNTIME_OPS',
    'GOVERNANCE_AUDIT',
    'DOMAINS_PRODUCTS',
    'SANDBOX_EXTERNAL',
  ];

  const byGroup = new Map<C4LayerGroup, RepoFolderNode[]>();
  for (const g of groups) byGroup.set(g, []);
  for (const f of visibleFolders) {
    const arr = byGroup.get(f.layerGroup) ?? [];
    arr.push(f);
    byGroup.set(f.layerGroup, arr);
  }

  const NODE_W = 228;
  const NODE_H = 88;
  const PAD_X = 20;
  const PAD_TOP = 64;
  const PAD_BOTTOM = 20;
  const GAP_X = 16;
  const GAP_Y = 14;
  const ZONE_GAP_X = 48;
  const ZONE_GAP_Y = 56;

  // Compute each zone's dimensions dynamically so zero nodes ever overlap or overflow
  const zoneSpecs = groups.map((g) => {
    const items = byGroup.get(g) ?? [];
    const cols = items.length >= 4 ? 2 : 1;
    const rows = Math.max(1, Math.ceil(items.length / cols));
    const width = PAD_X * 2 + cols * NODE_W + (cols - 1) * GAP_X;
    const height = PAD_TOP + rows * NODE_H + (rows - 1) * GAP_Y + PAD_BOTTOM;
    return { group: g, items, cols, rows, width, height };
  });

  const row1Zones = zoneSpecs.slice(0, 3);
  const row2Zones = zoneSpecs.slice(3, 6);
  const row1MaxH = Math.max(...row1Zones.map((z) => z.height), 180);

  const nodes: C4DiagramNode[] = [];
  const visibleNodeIdByFolder = new Map<string, string>();

  const placeRow = (rowZones: typeof zoneSpecs, startY: number) => {
    let cursorX = 20;
    for (const z of rowZones) {
      if (z.items.length === 0) continue;
      const zMeta = ZONE_META[z.group];
      const zoneId = `zone:${z.group}`;
      const totalFilesInZone = z.items.reduce((s, f) => s + f.totalFileCount, 0);
      const totalSubsInZone = z.items.reduce((s, f) => s + f.totalSubfolderCount, 0);

      nodes.push({
        id: zoneId,
        type: 'c4Compound',
        position: { x: cursorX, y: startY },
        style: { width: z.width, height: z.height },
        data: {
          label: zMeta.label,
          subtitle: `${z.items.length} thư mục gốc · ${totalSubsInZone} con · ${totalFilesInZone.toLocaleString()} tệp`,
          techTag: zMeta.shortLabel.toUpperCase(),
          kind: 'zone',
          layerGroup: z.group,
          accentColor: zMeta.accent,
          canDrillDown: false,
          statusTone: z.items.some((f) => f.misplacedCount > 0) ? 'warn' : 'nominal',
          isCompound: true,
        },
      });

      z.items.forEach((folder, idx) => {
        const col = idx % z.cols;
        const row = Math.floor(idx / z.cols);
        const nodeId = `dir:${folder.name}`;
        visibleNodeIdByFolder.set(folder.name, nodeId);
        const hub = hubMap.get(folder.name);

        nodes.push({
          id: nodeId,
          type: 'c4Element',
          parentId: zoneId,
          extent: 'parent',
          position: {
            x: PAD_X + col * (NODE_W + GAP_X),
            y: PAD_TOP + row * (NODE_H + GAP_Y),
          },
          style: { width: NODE_W, height: NODE_H },
          data: {
            label: `${folder.name}/`,
            subtitle: folder.roleVi,
            techTag: `${folder.totalSubfolderCount} con · ${folder.totalFileCount} tệp`,
            kind: 'container',
            layerGroup: folder.layerGroup,
            accentColor: zMeta.accent,
            folderPath: folder.path,
            canDrillDown: true,
            drillTargetLevel: folder.subfolders.length > 0 ? 'L3_COMPONENTS' : 'L4_CODE',
            drillTargetPath: folder.path,
            statusTone: resolveStatusTone(folder),
            metrics: {
              subfolders: folder.totalSubfolderCount,
              files: folder.totalFileCount,
              misplaced: folder.misplacedCount,
              sandbox: folder.sandboxCount,
              fanIn: hub?.fanIn ?? 0,
              fanOut: hub?.fanOut ?? 0,
            },
          },
        });
      });

      cursorX += z.width + ZONE_GAP_X;
    }
  };

  placeRow(row1Zones, 20);
  placeRow(row2Zones, 20 + row1MaxH + ZONE_GAP_Y);

  const edges: C4DiagramEdge[] = model.containerLinks
    .filter((lnk) => edgeFilter === 'ALL' || lnk.kind === edgeFilter)
    .filter((lnk) => visibleNodeIdByFolder.has(lnk.source) && visibleNodeIdByFolder.has(lnk.target))
    .map((lnk) => ({
      id: `edge:${lnk.id}`,
      source: visibleNodeIdByFolder.get(lnk.source)!,
      target: visibleNodeIdByFolder.get(lnk.target)!,
      label: lnk.kind === 'MIGRATION_DEBT' ? `Di dời ${lnk.weight} tệp` : lnk.relation,
      animated: lnk.kind === 'DATA_FLOW' || lnk.kind === 'MIGRATION_DEBT',
      data: {
        relation: lnk.relation,
        kind: lnk.kind,
        weight: lnk.weight,
      },
    }));

  return {
    level: 'L2_CONTAINERS',
    viewId: 'view:l2-containers',
    viewTitle: `C4 Cấp 2 · Containers & Architectural Zones (${visibleFolders.length}/${model.rootFolders.length} thư mục gốc)`,
    viewSubtitle:
      'Bản đồ phân khu lồng nhau (Compound Diagram) kèm các tuyến quan hệ phụ thuộc & nợ di dời thực. Bấm 1 lần để soi quan hệ, bấm đúp hoặc nút ↗ để mở sâu L3.',
    focusPath: null,
    nodes,
    edges,
    breadcrumbs: buildBreadcrumbsForPath('L2_CONTAINERS', null),
  };
}

function buildL3ComponentsView(
  model: LivingArchRepoModel,
  requestedPath: string | null | undefined,
  edgeFilter: 'ALL' | C4ContainerLink['kind']
): C4DiagramSpec {
  const defaultFolder =
    model.rootFolders.find((f) => f.name === '00_control_plane') ?? model.rootFolders[0];
  const targetFolder =
    findFolderNodeByPath(model.rootFolders, requestedPath) ?? defaultFolder;

  if (!targetFolder) {
    return buildL2ContainersView(model, false, edgeFilter);
  }

  const zMeta = ZONE_META[targetFolder.layerGroup];
  const topRootName = targetFolder.path.split('/')[0];
  const isTopLevel = targetFolder.depth === 1;

  // Compute upstream & downstream links for the focused scope
  const upstreamLinks = isTopLevel
    ? model.containerLinks.filter(
        (l) => l.target === topRootName && (edgeFilter === 'ALL' || l.kind === edgeFilter)
      )
    : [];
  const downstreamLinks = isTopLevel
    ? model.containerLinks.filter(
        (l) => l.source === topRootName && (edgeFilter === 'ALL' || l.kind === edgeFilter)
      )
    : [];

  const nodes: C4DiagramNode[] = [];
  const edges: C4DiagramEdge[] = [];

  // Layout center compound box dynamically around direct subfolders + direct leaf files cluster
  const visibleSubs = targetFolder.subfolders.slice(0, 18);
  const hasDirectFiles = targetFolder.directFileCount > 0;
  const totalInnerCards = visibleSubs.length + (hasDirectFiles ? 1 : 0);
  const cols = totalInnerCards >= 9 ? 3 : totalInnerCards >= 2 ? 2 : 1;
  const rows = Math.max(1, Math.ceil(totalInnerCards / cols));

  const CHILD_W = 224;
  const CHILD_H = 88;
  const INNER_PAD_X = 22;
  const INNER_PAD_TOP = 72;
  const INNER_PAD_BOTTOM = 22;
  const INNER_GAP_X = 16;
  const INNER_GAP_Y = 14;

  const centerW = Math.max(320, INNER_PAD_X * 2 + cols * CHILD_W + (cols - 1) * INNER_GAP_X);
  const centerH = Math.max(
    220,
    INNER_PAD_TOP + rows * CHILD_H + (rows - 1) * INNER_GAP_Y + INNER_PAD_BOTTOM
  );

  const hasLeftCol = upstreamLinks.length > 0 || !isTopLevel;
  const centerX = hasLeftCol ? 320 : 40;
  const centerY = 30;
  const centerId = `scope:${targetFolder.path}`;

  // Center Compound Container Box
  nodes.push({
    id: centerId,
    type: 'c4Compound',
    position: { x: centerX, y: centerY },
    style: { width: centerW, height: centerH },
    data: {
      label: `${targetFolder.path}/`,
      subtitle: `${targetFolder.directSubfolderCount} thư mục con trực tiếp (${targetFolder.totalSubfolderCount} tổng) · ${targetFolder.totalFileCount} tệp`,
      techTag: `C4 CẤP 3 · ${zMeta.shortLabel.toUpperCase()}`,
      kind: 'container',
      layerGroup: targetFolder.layerGroup,
      accentColor: zMeta.accent,
      folderPath: targetFolder.path,
      canDrillDown: true,
      drillTargetLevel: 'L4_CODE',
      drillTargetPath: targetFolder.path,
      statusTone: resolveStatusTone(targetFolder),
      isCompound: true,
      metrics: {
        subfolders: targetFolder.totalSubfolderCount,
        files: targetFolder.totalFileCount,
        misplaced: targetFolder.misplacedCount,
        sandbox: targetFolder.sandboxCount,
      },
    },
  });

  // Render child subfolder nodes inside the compound box
  visibleSubs.forEach((sub, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const hasNestedSubs = sub.subfolders.length > 0;
    nodes.push({
      id: `sub:${sub.path}`,
      type: 'c4Element',
      parentId: centerId,
      extent: 'parent',
      position: {
        x: INNER_PAD_X + col * (CHILD_W + INNER_GAP_X),
        y: INNER_PAD_TOP + row * (CHILD_H + INNER_GAP_Y),
      },
      style: { width: CHILD_W, height: CHILD_H },
      data: {
        label: `${sub.name}/`,
        subtitle: hasNestedSubs
          ? `${sub.directSubfolderCount} nhánh con trực tiếp · bấm ↗ đi sâu`
          : 'Nhánh lá chứa mã nguồn & tệp cấu hình',
        techTag: `${sub.totalFileCount} tệp${sub.totalSubfolderCount > 0 ? ` · ${sub.totalSubfolderCount} con` : ''}`,
        kind: 'component',
        layerGroup: sub.layerGroup,
        accentColor: zMeta.accent,
        folderPath: sub.path,
        canDrillDown: true,
        drillTargetLevel: hasNestedSubs ? 'L3_COMPONENTS' : 'L4_CODE',
        drillTargetPath: sub.path,
        statusTone: resolveStatusTone(sub),
        metrics: {
          subfolders: sub.totalSubfolderCount,
          files: sub.totalFileCount,
          misplaced: sub.misplacedCount,
          sandbox: sub.sandboxCount,
        },
      },
    });
  });

  if (hasDirectFiles) {
    const idx = visibleSubs.length;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    nodes.push({
      id: `direct-files:${targetFolder.path}`,
      type: 'c4Element',
      parentId: centerId,
      extent: 'parent',
      position: {
        x: INNER_PAD_X + col * (CHILD_W + INNER_GAP_X),
        y: INNER_PAD_TOP + row * (CHILD_H + INNER_GAP_Y),
      },
      style: { width: CHILD_W, height: CHILD_H },
      data: {
        label: `Tệp tại gốc (${targetFolder.directFileCount})`,
        subtitle: targetFolder.files
          .slice(0, 2)
          .map((f) => f.fileName)
          .join(', '),
        techTag: 'L4 · CODE / FILES',
        kind: 'file_group',
        layerGroup: targetFolder.layerGroup,
        accentColor: '#38BDF8',
        folderPath: targetFolder.path,
        canDrillDown: true,
        drillTargetLevel: 'L4_CODE',
        drillTargetPath: targetFolder.path,
        statusTone: targetFolder.files.some((f) => f.placementStatus === 'MISPLACED_RECOMMEND_MOVE')
          ? 'warn'
          : 'nominal',
        metrics: { files: targetFolder.directFileCount },
      },
    });
  }

  // Left Column: Upstream Callers (or Parent Folder when inside nested subfolder)
  if (!isTopLevel) {
    const parentPath = targetFolder.path.split('/').slice(0, -1).join('/');
    nodes.push({
      id: `up-parent:${parentPath}`,
      type: 'c4Element',
      position: { x: 24, y: centerY + Math.max(0, centerH / 2 - 46) },
      style: { width: 224, height: 92 },
      data: {
        label: `↑ ${parentPath}/`,
        subtitle: 'Thư mục cha chứa thành phần hiện tại',
        techTag: 'PARENT CONTAINER',
        kind: 'container',
        layerGroup: targetFolder.layerGroup,
        accentColor: '#94A3B8',
        folderPath: parentPath,
        canDrillDown: true,
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: parentPath,
        statusTone: 'neutral',
      },
    });
    edges.push({
      id: `e-parent-in:${parentPath}`,
      source: `up-parent:${parentPath}`,
      target: centerId,
      label: 'Chứa phân nhánh con',
      data: { relation: 'Chứa phân nhánh con', kind: 'DEPENDENCY' },
    });
  } else {
    const uniqueUpstream = Array.from(new Map(upstreamLinks.map((l) => [l.source, l])).values());
    const startY = centerY + Math.max(0, (centerH - uniqueUpstream.length * 108) / 2);
    uniqueUpstream.forEach((lnk, idx) => {
      const f = model.rootFolders.find((r) => r.name === lnk.source);
      const uMeta = ZONE_META[f?.layerGroup ?? 'CONTROL_PLANE'];
      const upId = `up:${lnk.source}`;
      nodes.push({
        id: upId,
        type: 'c4Element',
        position: { x: 24, y: startY + idx * 112 },
        style: { width: 228, height: 90 },
        data: {
          label: `${lnk.source}/`,
          subtitle: f?.roleVi ?? 'Phân khu gọi vào',
          techTag: f ? `${f.totalFileCount} tệp · Gọi vào` : 'UPSTREAM',
          kind: 'container',
          layerGroup: f?.layerGroup,
          accentColor: uMeta.accent,
          folderPath: lnk.source,
          canDrillDown: Boolean(f),
          drillTargetLevel: 'L3_COMPONENTS',
          drillTargetPath: f ? lnk.source : null,
          statusTone: f ? resolveStatusTone(f) : 'neutral',
        },
      });
      edges.push({
        id: `e-in:${lnk.id}`,
        source: upId,
        target: centerId,
        label: lnk.kind === 'MIGRATION_DEBT' ? `Di dời ${lnk.weight} tệp` : lnk.relation,
        animated: lnk.kind === 'DATA_FLOW' || lnk.kind === 'MIGRATION_DEBT',
        data: { relation: lnk.relation, kind: lnk.kind, weight: lnk.weight },
      });
    });
  }

  // Right Column: Downstream Targets
  const uniqueDownstream = Array.from(
    new Map(downstreamLinks.map((l) => [`${l.target}:${l.kind}`, l])).values()
  );
  const rightX = centerX + centerW + 90;
  const downStartY = centerY + Math.max(0, (centerH - uniqueDownstream.length * 108) / 2);
  uniqueDownstream.forEach((lnk, idx) => {
    const f = model.rootFolders.find((r) => r.name === lnk.target);
    const dMeta = ZONE_META[f?.layerGroup ?? 'CORE_ENGINE'];
    const downId = `down:${lnk.target}:${idx}`;
    nodes.push({
      id: downId,
      type: 'c4Element',
      position: { x: rightX, y: downStartY + idx * 112 },
      style: { width: 232, height: 90 },
      data: {
        label: `${lnk.target}/`,
        subtitle: lnk.kind === 'MIGRATION_DEBT' ? `Đích di dời ${lnk.weight} tệp` : (f?.roleVi ?? 'Phân khu đích'),
        techTag: lnk.kind === 'MIGRATION_DEBT' ? 'MIGRATION TARGET' : `${f?.totalFileCount ?? 0} tệp · Đích`,
        kind: 'container',
        layerGroup: f?.layerGroup,
        accentColor: lnk.kind === 'MIGRATION_DEBT' ? '#F87171' : dMeta.accent,
        folderPath: lnk.target,
        canDrillDown: Boolean(f),
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: f ? lnk.target : null,
        statusTone: lnk.kind === 'MIGRATION_DEBT' ? 'critical' : f ? resolveStatusTone(f) : 'neutral',
      },
    });
    edges.push({
      id: `e-out:${lnk.id}`,
      source: centerId,
      target: downId,
      label: lnk.kind === 'MIGRATION_DEBT' ? `Cần di dời ${lnk.weight} tệp` : lnk.relation,
      animated: lnk.kind === 'DATA_FLOW' || lnk.kind === 'MIGRATION_DEBT',
      data: { relation: lnk.relation, kind: lnk.kind, weight: lnk.weight },
    });
  });

  return {
    level: 'L3_COMPONENTS',
    viewId: `view:l3:${targetFolder.path}`,
    viewTitle: `C4 Cấp 3 · Thành phần & Thư mục con trong ${targetFolder.path}/`,
    viewSubtitle:
      targetFolder.subfolders.length > 18
        ? `Đang hiển thị 18/${targetFolder.subfolders.length} nhánh lớn nhất kèm toàn bộ quan hệ gọi vào / gọi ra. Bấm đúp vào bất kỳ nhánh con nào để đi sâu tiếp hoặc mở L4.`
        : 'Hiển thị đầy đủ cấu trúc thành phần bên trong kèm các phân khu gọi vào (trái) và gọi ra (phải). Bấm ↗ trên từng khối để đi sâu tiếp.',
    focusPath: targetFolder.path,
    nodes,
    edges,
    breadcrumbs: buildBreadcrumbsForPath('L3_COMPONENTS', targetFolder.path),
    allFilesInScope: collectAllFilesRecursive(targetFolder),
  };
}

function classifyCodeCluster(file: RepoFileLeaf): {
  key: string;
  label: string;
  techTag: string;
  accent: string;
  order: number;
} {
  const t = file.assetType.toUpperCase();
  const ext = file.fileName.split('.').pop()?.toLowerCase() ?? '';
  if (t === 'SYSTEM') {
    return { key: 'SYSTEM', label: 'Khởi tạo & Điều phối (SYSTEM)', techTag: 'SYSTEM ENTRY', accent: '#FF790F', order: 0 };
  }
  if (t === 'CODE' || ['py', 'ts', 'tsx', 'js', 'jsx', 'sh', 'bat', 'ps1'].includes(ext)) {
    return { key: 'CODE', label: 'Mã nguồn Thực thi (CODE)', techTag: 'PY / TS / SCRIPTS', accent: '#00E5FF', order: 1 };
  }
  if (t === 'CONFIG' || ['yaml', 'yml', 'toml', 'env', 'ini', 'cfg'].includes(ext)) {
    return { key: 'CONFIG', label: 'Cấu hình & Ràng buộc (CONFIG)', techTag: 'YAML / CONFIG', accent: '#A78BFA', order: 2 };
  }
  if (t === 'DOC' || ['md', 'txt', 'pdf', 'docx'].includes(ext)) {
    return { key: 'DOC', label: 'Tài liệu, SOP & Hiến pháp (DOC)', techTag: 'MARKDOWN / SOP', accent: '#34D399', order: 3 };
  }
  return { key: 'DATA', label: 'Dữ liệu, Lược đồ & Metadata', techTag: 'JSON / DB / META', accent: '#38BDF8', order: 4 };
}

function buildL4CodeView(
  model: LivingArchRepoModel,
  requestedPath: string | null | undefined
): C4DiagramSpec {
  const defaultFolder =
    model.rootFolders.find((f) => f.name === '00_control_plane') ?? model.rootFolders[0];
  const targetFolder =
    findFolderNodeByPath(model.rootFolders, requestedPath) ?? defaultFolder;

  if (!targetFolder) {
    return buildL2ContainersView(model, false, 'ALL');
  }

  const allFiles = collectAllFilesRecursive(targetFolder);
  const clusterMap = new Map<
    string,
    { meta: ReturnType<typeof classifyCodeCluster>; files: RepoFileLeaf[] }
  >();

  for (const f of allFiles) {
    const c = classifyCodeCluster(f);
    const existing = clusterMap.get(c.key);
    if (existing) existing.files.push(f);
    else clusterMap.set(c.key, { meta: c, files: [f] });
  }

  const clusters = Array.from(clusterMap.values()).sort((a, b) => a.meta.order - b.meta.order);
  const cols = clusters.length >= 3 ? 2 : 1;
  const rows = Math.max(1, Math.ceil(clusters.length / cols));

  const BOX_W = 270;
  const BOX_H = 122;
  const PAD_X = 24;
  const PAD_TOP = 72;
  const GAP_X = 24;
  const GAP_Y = 20;

  const parentW = Math.max(360, PAD_X * 2 + cols * BOX_W + (cols - 1) * GAP_X);
  const parentH = Math.max(240, PAD_TOP + rows * BOX_H + (rows - 1) * GAP_Y + 24);
  const scopeId = `l4-scope:${targetFolder.path}`;

  const nodes: C4DiagramNode[] = [
    {
      id: scopeId,
      type: 'c4Compound',
      position: { x: 30, y: 24 },
      style: { width: parentW, height: parentH },
      data: {
        label: `C4 Cấp 4 · Kiến trúc Tệp trong ${targetFolder.path}/`,
        subtitle: `${allFiles.length} tệp được gom theo vai trò mã nguồn · Bấm vào từng cụm để lọc danh sách tệp chi tiết bên phải`,
        techTag: 'CODE & FILE TOPOLOGY',
        kind: 'component',
        layerGroup: targetFolder.layerGroup,
        accentColor: ZONE_META[targetFolder.layerGroup].accent,
        folderPath: targetFolder.path,
        canDrillDown: false,
        statusTone: resolveStatusTone(targetFolder),
        isCompound: true,
      },
    },
  ];

  const clusterNodeIds = new Map<string, string>();
  clusters.forEach((entry, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cid = `cluster:${entry.meta.key}`;
    clusterNodeIds.set(entry.meta.key, cid);
    const misplaced = entry.files.filter((f) => f.placementStatus === 'MISPLACED_RECOMMEND_MOVE').length;
    const hashed = entry.files.filter((f) => f.hasHash).length;

    nodes.push({
      id: cid,
      type: 'c4Element',
      parentId: scopeId,
      extent: 'parent',
      position: {
        x: PAD_X + col * (BOX_W + GAP_X),
        y: PAD_TOP + row * (BOX_H + GAP_Y),
      },
      style: { width: BOX_W, height: BOX_H },
      data: {
        label: entry.meta.label,
        subtitle: entry.files
          .slice(0, 3)
          .map((f) => f.fileName)
          .join(' · '),
        techTag: `${entry.files.length} tệp · ${hashed}/${entry.files.length} SHA-256`,
        kind: 'file_group',
        accentColor: entry.meta.accent,
        folderPath: targetFolder.path,
        fileCategoryKey: entry.meta.key,
        canDrillDown: false,
        statusTone: misplaced > 0 ? 'warn' : 'nominal',
        metrics: { files: entry.files.length, misplaced },
        sampleItems: entry.files.slice(0, 4).map((f) => f.fileName),
      },
    });
  });

  const edges: C4DiagramEdge[] = [];
  const connectClusters = (src: string, dst: string, label: string) => {
    const s = clusterNodeIds.get(src);
    const t = clusterNodeIds.get(dst);
    if (!s || !t) return;
    edges.push({
      id: `l4-edge:${src}->${dst}`,
      source: s,
      target: t,
      label,
      data: { relation: label, kind: 'INTERNAL_FLOW' },
    });
  };
  connectClusters('CONFIG', 'SYSTEM', 'Nạp cấu hình');
  connectClusters('SYSTEM', 'CODE', 'Khởi chạy mô-đun');
  connectClusters('CODE', 'DATA', 'Đọc/ghi trạng thái');
  connectClusters('DOC', 'SYSTEM', 'Quy định hợp đồng');

  // Add real migration-debt target nodes on the right for misplaced files inside this scope!
  const migTargets = new Map<string, number>();
  for (const f of allFiles) {
    if (f.placementStatus !== 'MISPLACED_RECOMMEND_MOVE') continue;
    const m = f.placementGuidance.match(/dời về:\s*([a-zA-Z0-9_.-]+)/i);
    const dst = m?.[1]?.replace(/[.,;:\s]+$/, '');
    if (dst) migTargets.set(dst, (migTargets.get(dst) ?? 0) + 1);
  }

  const migList = Array.from(migTargets.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
  migList.forEach(([dst, count], idx) => {
    const mid = `mig-dst:${dst}`;
    nodes.push({
      id: mid,
      type: 'c4Element',
      position: { x: 30 + parentW + 90, y: 50 + idx * 114 },
      style: { width: 240, height: 92 },
      data: {
        label: `${dst}/`,
        subtitle: `Đích di dời quy hoạch cho ${count} tệp trong nhánh này`,
        techTag: 'TARGET ZONE · MIGRATION',
        kind: 'container',
        accentColor: '#F87171',
        folderPath: dst,
        canDrillDown: model.rootFolders.some((r) => r.name === dst),
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: model.rootFolders.some((r) => r.name === dst) ? dst : null,
        statusTone: 'critical',
        metrics: { misplaced: count },
      },
    });
    edges.push({
      id: `l4-mig:${dst}`,
      source: scopeId,
      target: mid,
      label: `Cần di dời ${count} tệp`,
      animated: true,
      data: { relation: `Cần di dời ${count} tệp`, kind: 'MIGRATION_DEBT', weight: count },
    });
  });

  return {
    level: 'L4_CODE',
    viewId: `view:l4:${targetFolder.path}`,
    viewTitle: `C4 Cấp 4 · Đồ thị Tệp & Mã nguồn trong ${targetFolder.path}/`,
    viewSubtitle:
      'Gom nhóm toàn bộ tệp thực theo vai trò thực thi (SYSTEM · CODE · CONFIG · DOC · DATA) kèm luồng phụ thuộc nội bộ và mũi tên đích di dời.',
    focusPath: targetFolder.path,
    nodes,
    edges,
    breadcrumbs: buildBreadcrumbsForPath('L4_CODE', targetFolder.path),
    allFilesInScope: allFiles,
  };
}

function buildL5DynamicFlowView(
  model: LivingArchRepoModel,
  flowId?: string,
  activeStep?: number | null
): C4DiagramSpec {
  const flow: ArchifyLogFlow =
    model.archifyFlows.find((f) => f.id === flowId) ?? model.archifyFlows[0];

  if (!flow) {
    return buildL1ContextView(model);
  }

  // Deduplicate participating services/nodes in order of first appearance
  const participantOrder: Array<{
    key: string;
    service: string;
    folderRef: string;
    steps: number[];
    worstStatus: 'PASS' | 'WARN' | 'FAIL';
  }> = [];

  for (const span of flow.spans) {
    const existing = participantOrder.find((p) => p.service === span.service);
    if (existing) {
      existing.steps.push(span.step);
      if (span.status === 'FAIL' || (span.status === 'WARN' && existing.worstStatus === 'PASS')) {
        existing.worstStatus = span.status;
      }
    } else {
      participantOrder.push({
        key: `flow-node-${participantOrder.length + 1}`,
        service: span.service,
        folderRef: span.folderRef,
        steps: [span.step],
        worstStatus: span.status,
      });
    }
  }

  const NODE_W = 228;
  const NODE_H = 104;
  const GAP_X = 156;
  const STAGE_W = Math.max(760, 48 + participantOrder.length * (NODE_W + GAP_X) - GAP_X + 48);

  const nodes: C4DiagramNode[] = [
    {
      id: `dynamic-stage:${flow.id}`,
      type: 'c4Compound',
      position: { x: 20, y: 20 },
      style: { width: STAGE_W, height: 270 },
      data: {
        label: `${flow.id} · ${flow.name}`,
        subtitle: `Trigger: ${flow.trigger} · Tổng độ trễ: ${flow.totalLatencyMs}ms`,
        techTag: 'C4 CẤP 5 · DYNAMIC RUNTIME FLOW',
        kind: 'zone',
        accentColor:
          flow.overallStatus === 'FAIL'
            ? '#F87171'
            : flow.overallStatus === 'WARN'
              ? '#FBBF24'
              : '#34D399',
        canDrillDown: false,
        statusTone:
          flow.overallStatus === 'FAIL'
            ? 'critical'
            : flow.overallStatus === 'WARN'
              ? 'warn'
              : 'nominal',
        isCompound: true,
      },
    },
  ];

  const keyByService = new Map<string, string>();
  participantOrder.forEach((p, idx) => {
    keyByService.set(p.service, p.key);
    const hasFolder = model.rootFolders.some((r) => r.name === p.folderRef);
    const isActive = activeStep != null && p.steps.includes(activeStep);

    nodes.push({
      id: p.key,
      type: 'c4Element',
      parentId: `dynamic-stage:${flow.id}`,
      extent: 'parent',
      position: { x: 36 + idx * (NODE_W + GAP_X), y: 108 },
      style: { width: NODE_W, height: NODE_H },
      data: {
        label: p.service,
        subtitle: `Phân khu kho: ${p.folderRef}/`,
        techTag: `Bước ${p.steps.map((s) => `#${s}`).join(', ')}`,
        kind: 'flow_step_node',
        accentColor:
          p.worstStatus === 'FAIL'
            ? '#F87171'
            : p.worstStatus === 'WARN'
              ? '#FBBF24'
              : '#00E5FF',
        folderPath: p.folderRef,
        canDrillDown: hasFolder,
        drillTargetLevel: 'L3_COMPONENTS',
        drillTargetPath: hasFolder ? p.folderRef : null,
        statusTone:
          p.worstStatus === 'FAIL'
            ? 'critical'
            : p.worstStatus === 'WARN'
              ? 'warn'
              : 'nominal',
        stepBadges: p.steps,
        isActiveStep: isActive,
      },
    });
  });

  const edges: C4DiagramEdge[] = [];
  for (let i = 0; i < flow.spans.length - 1; i += 1) {
    const cur = flow.spans[i];
    const nxt = flow.spans[i + 1];
    const src = keyByService.get(cur.service);
    const tgt = keyByService.get(nxt.service);
    if (!src || !tgt) continue;
    const isHighlighted = activeStep == null || activeStep === nxt.step || activeStep === cur.step;
    edges.push({
      id: `dyn-edge:${flow.id}:${cur.step}->${nxt.step}`,
      source: src,
      target: tgt,
      label: `[${nxt.step}] ${nxt.eventName} · ${nxt.latencyMs}ms`,
      animated: isHighlighted,
      data: {
        relation: nxt.contractRule,
        kind: 'DYNAMIC_STEP',
        stepNumber: nxt.step,
        latencyMs: nxt.latencyMs,
        spanStatus: nxt.status,
        contractRule: nxt.contractRule,
        sampleLog: nxt.sampleLog,
      },
    });
  }

  return {
    level: 'L5_DYNAMIC',
    viewId: `view:l5:${flow.id}`,
    viewTitle: `C4 Cấp 5 · Dynamic Flow View (${flow.id})`,
    viewSubtitle: flow.description,
    focusPath: null,
    activeFlowId: flow.id,
    nodes,
    edges,
    breadcrumbs: buildBreadcrumbsForPath('L5_DYNAMIC', null),
  };
}

export function buildC4DiagramSpec(
  model: LivingArchRepoModel,
  options: C4BuildOptions
): C4DiagramSpec {
  const edgeFilter = options.edgeFilter ?? 'ALL';
  switch (options.level) {
    case 'L1_CONTEXT':
      return buildL1ContextView(model);
    case 'L2_CONTAINERS':
      return buildL2ContainersView(model, Boolean(options.showAllRootFolders), edgeFilter);
    case 'L3_COMPONENTS':
      return buildL3ComponentsView(model, options.focusPath, edgeFilter);
    case 'L4_CODE':
      return buildL4CodeView(model, options.focusPath);
    case 'L5_DYNAMIC':
      return buildL5DynamicFlowView(model, options.flowId, options.activeStep);
  }
}

function toSafeDslId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^_+/, '');
  if (!cleaned) return 'node_root';
  return /^[0-9]/.test(cleaned) ? `f_${cleaned}` : cleaned;
}

export function exportLikeC4Dsl(model: LivingArchRepoModel): string {
  const lines: string[] = [
    '// RON-SHO AIOS — Auto-generated LikeC4 Living Architecture Specification',
    `// Generated: ${model.generatedAt} | ${model.stats.topLevelFolderCount} root folders | ${model.stats.totalSubfolderCount} subfolders | ${model.stats.pathedAssets} files`,
    '',
    'specification {',
    '  element actor { style { shape person; color amber } }',
    '  element system { style { shape rectangle; color green } }',
    '  element container { style { shape rectangle; color sky } }',
    '  element component { style { shape rectangle; color slate } }',
    '  relationship data_flow { color green }',
    '  relationship dependency { color sky }',
    '  relationship governance { color indigo }',
    '  relationship migration_debt { color red; line dashed }',
    '}',
    '',
    'model {',
    '  ron = actor "Ron · Chủ quyền T4" "Phê duyệt và kiểm toán toàn hệ thống"',
    '  ai_fleet = actor "Đội ngũ Tác nhân AI" "Kilo · Gemini · Antigravity · Codex"',
    '',
    '  ronsho = system "RON-SHO AIOS" {',
  ];

  for (const folder of model.rootFolders.slice(0, 18)) {
    const cid = toSafeDslId(folder.name);
    lines.push(
      `    ${cid} = container "${folder.name}/" "${folder.roleVi} (${folder.totalSubfolderCount} subfolders, ${folder.totalFileCount} files)" {`
    );
    for (const sub of folder.subfolders.slice(0, 6)) {
      const sid = toSafeDslId(sub.name);
      lines.push(`      ${sid} = component "${sub.name}/" "${sub.totalFileCount} files"`);
    }
    lines.push('    }');
  }

  lines.push('  }', '');
  lines.push('  ron -> ronsho.f_00_control_plane "Phê duyệt T4"');
  lines.push('  ai_fleet -> ronsho.runtime "Thực thi qua MCP & API"');

  for (const lnk of model.containerLinks) {
    const src = toSafeDslId(lnk.source);
    const dst = toSafeDslId(lnk.target);
    const relKind = lnk.kind.toLowerCase();
    lines.push(`  ronsho.${src} -[${relKind}]-> ronsho.${dst} "${lnk.relation}"`);
  }

  lines.push(
    '}',
    '',
    'views {',
    '  view index {',
    '    title "L1 · System Landscape"',
    '    include *',
    '  }',
    '  view containers of ronsho {',
    '    title "L2 · Containers & Folders"',
    '    include *',
    '  }'
  );

  for (const folder of model.rootFolders.slice(0, 6)) {
    const cid = toSafeDslId(folder.name);
    lines.push(
      `  view scoped_${cid} of ronsho.${cid} {`,
      `    title "L3 · ${folder.name}/ Components"`,
      '    include *',
      '  }'
    );
  }

  lines.push('}');
  return lines.join('\n');
}
