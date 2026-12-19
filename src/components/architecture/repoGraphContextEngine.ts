import { BACKEND_CLUSTERS } from '../../data/backendArchitectureSpec';
import { DEMO_SNAPSHOT } from '../../data/demoSnapshot';
import { GEN2_SSOT_FILES } from './archSpecData';
import type { LiveArchifyAuditReport } from './archifyLiveEngine';
import type { LivingArchCatalogInput, LivingArchRepoModel } from './livingArchRepoModel';

export type AiContextPackFormat =
  | 'CLAUDE_GOOSE_BASELINE'
  | 'REPOMIX_XML'
  | 'MCP_RESOURCE_JSON'
  | 'MERMAID_GRAPH';

export interface AiContextPackOutput {
  format: AiContextPackFormat;
  title: string;
  filename: string;
  mimeType: string;
  targetTools: string[];
  descriptionVi: string;
  content: string;
  approxTokens: number;
  fingerprint: string;
}

function fnv1aHex(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function escapeXml(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildAiContextPack(params: {
  format: AiContextPackFormat;
  catalog: LivingArchCatalogInput;
  model: LivingArchRepoModel;
  audit: LiveArchifyAuditReport;
}): AiContextPackOutput {
  const { format, catalog, model, audit } = params;
  const products = (catalog.products ?? []) as Array<{
    slug?: string;
    path?: string;
    top_entries?: number;
    has_readme?: boolean;
    has_asset_card?: boolean;
    has_box_contract?: boolean;
  }>;

  if (format === 'CLAUDE_GOOSE_BASELINE') {
    const content = [
      '# RON-SHO AIOS — CONTEXT BASELINE (1-WAY PUBLISH · AUTO-SYN-B09-CR-001)',
      `> Generated: ${audit.generatedAt} | Sources: ${audit.dataSources.join(', ')}`,
      '> Compatible targets: CLAUDE.md, .goosehints, GEMINI.md, AGENTS.md, .cursorrules',
      '',
      '## 1. SSOT Authoritative Law Files (Read First)',
      ...GEN2_SSOT_FILES.map((f) => `- \`${f}\``),
      '',
      '## 2. Live Repository Topology (C4 L2 Scale)',
      `- Top-level folders: ${model.stats.topLevelFolderCount} | Total subfolders: ${model.stats.totalSubfolderCount}`,
      `- Indexed assets: ${model.stats.pathedAssets} pathed / ${model.stats.totalAssets} total (SHA-256 coverage: ${model.stats.hashedPct}%)`,
      `- Core Modules: ${model.stats.coreBlockCount} (B01–B10) | Products: ${model.stats.productCount} | Flows: ${model.stats.flowCount} | Tools: ${model.stats.toolCount} | Skills SSOT: ${model.stats.skillCount}`,
      '',
      '## 3. High-Convergence Hubs (Check Blast Radius Before Editing)',
      ...model.convergenceHubs.slice(0, 8).map(
        (h) =>
          `- **${h.folderName}/** [${h.hubTypeLabel}] — Score ${h.convergenceScore} | Fan-In=${h.fanIn}, Fan-Out=${h.fanOut} | Files=${h.fileCount}`
      ),
      '',
      '## 4. Contract Baselines Status (CB-01..CB-11 & Policies)',
      ...audit.baselineCompliance.map(
        (b) => `- [${b.status}] **${b.code}** (\`${b.scope}\`): ${b.evidenceVi}`
      ),
      '',
      '## 5. Active Archify Violations & Runtime Incidents',
      ...audit.rules
        .filter((r) => r.status !== 'PASS')
        .map((r) => `- [${r.status}] **${r.id}** ${r.title}: ${r.measured} → ${r.recommendation}`),
      ...audit.failingTasks.map(
        (t) => `- [TASK_ERR] \`${t.TaskName}\` returned LastResult=${t.LastResult} (LastRun: ${t.LastRun})`
      ),
      '',
      '## 6. Active Blocking Hooks (Mandatory Fail-Closed Guards)',
      ...audit.blockingHooks.map((h) => `- **${h.pattern_id}** (${h.match_target}): ${h.right_way_rule}`),
      '',
      '## 7. Products Readiness Baseline (9 Products)',
      ...products.map(
        (p) =>
          `- \`${p.path ?? p.slug}\`: Card=${p.has_asset_card ? 'OK' : 'MISSING'}, Contract=${p.has_box_contract ? 'OK' : 'MISSING'}, README=${p.has_readme ? 'OK' : 'MISSING'}`
      ),
    ].join('\n');

    return {
      format,
      title: 'CLAUDE.md / .goosehints (Context Baseline 8 Nhà AI)',
      filename: 'RONSHO_CONTEXT_BASELINE.md',
      mimeType: 'text/markdown;charset=utf-8',
      targetTools: ['Claude Code', 'Goose', 'Gemini CLI', 'Codex', 'Antigravity', 'Cursor'],
      descriptionVi:
        'Chuẩn Context Baseline 1 chiều của RON-SHO (tuyến AUTO-SYN-B09-CR-001): chứa luật CB-01..11, điểm hội tụ Blast Radius, 5 Blocking Hooks và lỗi đang mở.',
      content,
      approxTokens: Math.ceil(content.length / 4),
      fingerprint: fnv1aHex(content),
    };
  }

  if (format === 'REPOMIX_XML') {
    const content = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<repository_map project="RON-SHO-AIOS" generated_at="${escapeXml(audit.generatedAt)}" sources="${escapeXml(audit.dataSources.join(','))}">`,
      '  <scale>',
      `    <folders top_level="${model.stats.topLevelFolderCount}" subfolders="${model.stats.totalSubfolderCount}" />`,
      `    <assets total="${model.stats.totalAssets}" pathed="${model.stats.pathedAssets}" misplaced="${model.stats.misplacedCount}" />`,
      `    <capabilities blocks="${model.stats.coreBlockCount}" products="${model.stats.productCount}" flows="${model.stats.flowCount}" tools="${model.stats.toolCount}" skills="${model.stats.skillCount}" />`,
      '  </scale>',
      '  <convergence_hubs>',
      ...model.convergenceHubs.slice(0, 10).map(
        (h) =>
          `    <hub folder="${escapeXml(h.folderName)}" type="${h.hubType}" score="${h.convergenceScore}" fan_in="${h.fanIn}" fan_out="${h.fanOut}" files="${h.fileCount}" />`
      ),
      '  </convergence_hubs>',
      '  <core_blocks_ast>',
      ...DEMO_SNAPSHOT.blocks.map(
        (b) =>
          `    <block id="${b.id}" facade="${escapeXml(b.facade)}" py_files="${b.pythonFiles}" depends_on="${b.dependsOn.join(',')}" sha_status="${b.comparison}" />`
      ),
      '  </core_blocks_ast>',
      '  <backend_clusters_5pillar>',
      ...BACKEND_CLUSTERS.map(
        (c) =>
          `    <cluster id="${c.id}" code="${c.code}" port="${escapeXml(c.servicePort)}" isolation="${c.isolationStatus}" tables="${escapeXml(c.ownedTables.join(','))}" />`
      ),
      '  </backend_clusters_5pillar>',
      '  <ssot_routes>',
      ...audit.routeAudits.map(
        (r) =>
          `    <route code="${escapeXml(r.routeCode)}" owner="${r.ownerBlock}" trigger="${r.triggerType}" status="${r.overallStatus}" chain="${r.hops.map((h) => h.blockId).join('->')}" />`
      ),
      '  </ssot_routes>',
      '  <blocking_hooks>',
      ...audit.blockingHooks.map(
        (h) =>
          `    <hook id="${escapeXml(h.pattern_id)}" target="${h.match_target}">${escapeXml(h.right_way_rule)}</hook>`
      ),
      '  </blocking_hooks>',
      '</repository_map>',
    ].join('\n');

    return {
      format,
      title: 'Repomix / RepoMap XML (Code-Context Chuẩn Quốc tế)',
      filename: 'ronsho_repomap_context.xml',
      mimeType: 'application/xml;charset=utf-8',
      targetTools: ['Repomix', 'Aider', 'Cursor', 'Windsurf', 'Claude Code', 'Gemini'],
      descriptionVi:
        'Định dạng XML phân cấp tối ưu cho mô hình LLM đọc cấu trúc kho, AST khối lõi, cụm 5-Trụ SQLite và 14 tuyến vận hành mà tốn ít token nhất.',
      content,
      approxTokens: Math.ceil(content.length / 4),
      fingerprint: fnv1aHex(content),
    };
  }

  if (format === 'MCP_RESOURCE_JSON') {
    const payload = {
      jsonrpc: '2.0',
      resource_uri: 'ronsho://architecture/repo-graph',
      bridge_endpoint: 'http://127.0.0.1:8001/a2a/architecture/repo-graph',
      policy_ref: 'POL-MCP-FLEET-01',
      generated_at_utc: audit.generatedAt,
      provenance_sources: audit.dataSources,
      scale: model.stats,
      convergence_hubs: model.convergenceHubs.slice(0, 12).map((h) => ({
        folder: h.folderName,
        type: h.hubType,
        score: h.convergenceScore,
        fan_in: h.fanIn,
        fan_out: h.fanOut,
        inbound: h.connectedSources,
        outbound: h.connectedTargets,
      })),
      contract_baselines: audit.baselineCompliance.map((b) => ({
        code: b.code,
        scope: b.scope,
        status: b.status,
        evidence: b.evidenceVi,
      })),
      archify_summary: audit.summary,
      active_incidents: {
        failing_windows_tasks: audit.failingTasks.map((t) => ({
          name: t.TaskName,
          exit_code: t.LastResult,
          last_run: t.LastRun,
        })),
        degraded_workers_count: audit.degradedWorkers.length,
        proactive_findings: audit.proactiveFindings.map((f) => ({
          id: f.id,
          severity: f.severity,
          title: f.titleVi,
        })),
      },
    };
    const content = JSON.stringify(payload, null, 2);

    return {
      format,
      title: 'MCP Bridge Resource JSON (Cổng :8001 · POL-MCP-FLEET-01)',
      filename: 'ronsho_mcp_repo_graph.json',
      mimeType: 'application/json;charset=utf-8',
      targetTools: ['RON-SHO MCP Bridge :8001', 'MCP Clients', 'Kilo', 'OpenClaw', 'Codex'],
      descriptionVi:
        'Payload JSON chuẩn tài nguyên MCP để các tác nhân AI truy vấn trực tiếp qua RON-SHO MCP Bridge :8001 thay vì quét lại đĩa thủ công.',
      content,
      approxTokens: Math.ceil(content.length / 4),
      fingerprint: fnv1aHex(content),
    };
  }

  // MERMAID_GRAPH
  const safeId = (s: string) => s.replace(/[^a-zA-Z0-9_]/g, '_');
  const topHubNames = new Set(model.convergenceHubs.slice(0, 12).map((h) => h.folderName));
  const links = model.containerLinks.filter(
    (l) => topHubNames.has(l.source) && topHubNames.has(l.target)
  );
  const content = [
    '%% RON-SHO AIOS — Live Repo Convergence Graph (Mermaid)',
    `%% Generated: ${audit.generatedAt}`,
    'graph LR',
    ...model.convergenceHubs.slice(0, 12).map(
      (h) => `  ${safeId(h.folderName)}["${h.folderName}/<br/>Score: ${h.convergenceScore} · ${h.fileCount} tệp"]`
    ),
    ...links.map((l) => {
      const arrow = l.kind === 'MIGRATION_DEBT' ? '-.->' : '-->';
      const cleanRel = l.relation.replace(/"/g, "'");
      return `  ${safeId(l.source)} ${arrow}|"${cleanRel}"| ${safeId(l.target)}`;
    }),
  ].join('\n');

  return {
    format,
    title: 'Mermaid Graph (Tài liệu GitHub · Notion · Obsidian)',
    filename: 'ronsho_repo_graph.mmd',
    mimeType: 'text/plain;charset=utf-8',
    targetTools: ['GitHub Markdown', 'Notion', 'Obsidian', 'Confluence', 'LikeC4 Docs'],
    descriptionVi:
      'Mã sơ đồ Mermaid dựng trực tiếp từ tâm hội tụ kho thực, dán thẳng vào README.md, Notion hoặc hệ thống tài liệu nội bộ.',
    content,
    approxTokens: Math.ceil(content.length / 4),
    fingerprint: fnv1aHex(content),
  };
}
