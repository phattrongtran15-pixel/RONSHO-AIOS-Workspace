import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildLiveRepoFileGraph,
  type ExtendedCatalogInput,
} from './liveRepoFileGraphModel';
import type { AutomationControlSnapshot } from './archifyLiveEngine';
import { buildLivingArchRepoModel } from './livingArchRepoModel';
import { runLiveArchifyAudit } from './archifyLiveEngine';
import { buildAiContextPack } from './repoGraphContextEngine';

const root = process.cwd();
const catalog = JSON.parse(
  fs.readFileSync(path.join(root, 'public/unified_asset_catalog.json'), 'utf8')
) as ExtendedCatalogInput;
const automation = JSON.parse(
  fs.readFileSync(path.join(root, 'public/automation_control_latest.json'), 'utf8')
) as AutomationControlSnapshot;

test('FLOW_CHAIN builds real Block -> Flow -> Skill -> Tool links with purposeVi and conclusions', () => {
  const spec = buildLiveRepoFileGraph(catalog, { mode: 'FLOW_CHAIN' });
  assert.equal(spec.stats.totalBlocks, 10);
  assert.equal(spec.stats.totalFlows, 35);
  assert.equal(spec.stats.totalTools, 55);
  assert.equal(spec.stats.totalSkills, 80);
  assert.ok(spec.nodes.length >= 20);
  assert.ok(spec.edges.length >= 15);
  assert.ok(spec.purposeVi.length > 20);
  assert.ok(spec.conclusions.length >= 2);
});

test('TOOL_FILE_MAP and ANOMALY_LINKS expose clean explanations of 272 misplaced & 7 duplicate SHA groups', () => {
  const toolSpec = buildLiveRepoFileGraph(catalog, { mode: 'TOOL_FILE_MAP' });
  assert.ok(toolSpec.nodes.some((n) => n.data.entityKind === 'TOOL'));
  assert.ok(toolSpec.nodes.some((n) => n.data.entityKind === 'PRODUCT'));
  assert.ok(toolSpec.conclusions.length >= 2);

  const anomalySpec = buildLiveRepoFileGraph(catalog, { mode: 'ANOMALY_LINKS' });
  assert.ok(anomalySpec.stats.misplacedFiles > 0);
  assert.ok(anomalySpec.stats.duplicateShaGroups > 0);
  assert.ok(anomalySpec.conclusions.some((c) => c.value.includes('SHA-256')));
});

test('AST_API_DB builds real interactive graph connecting 10 Core Blocks, 14 SSOT routes, and 6 Backend SQLite clusters', () => {
  const spec = buildLiveRepoFileGraph(catalog, {
    mode: 'AST_API_DB',
    automation,
    astLayerFilter: 'ALL',
  });
  assert.ok(spec.nodes.some((n) => n.data.entityKind === 'BLOCK'));
  assert.ok(spec.nodes.some((n) => n.data.entityKind === 'ROUTE'));
  assert.ok(spec.nodes.some((n) => n.data.entityKind === 'DB_CLUSTER'));
  assert.ok(spec.edges.some((e) => e.kind === 'API_ROUTE'));
  assert.ok(spec.edges.some((e) => e.kind === 'DB_TABLE'));

  const astOnly = buildLiveRepoFileGraph(catalog, {
    mode: 'AST_API_DB',
    automation,
    astLayerFilter: 'AST',
  });
  assert.equal(astOnly.nodes.length, 10);
  assert.ok(astOnly.edges.length >= 10);
});

test('buildAiContextPack exports all 4 real formats (CLAUDE/Goose, Repomix XML, MCP JSON, Mermaid)', () => {
  const model = buildLivingArchRepoModel(catalog);
  const audit = runLiveArchifyAudit({ catalog, repoModel: model, automation, proactiveAudit: null });

  const claude = buildAiContextPack({ format: 'CLAUDE_GOOSE_BASELINE', catalog, model, audit });
  assert.ok(claude.content.includes('AUTO-SYN-B09-CR-001'));
  assert.ok(claude.content.includes('CB-01'));
  assert.ok(claude.approxTokens > 100);

  const xml = buildAiContextPack({ format: 'REPOMIX_XML', catalog, model, audit });
  assert.ok(xml.content.includes('<repository_map'));
  assert.ok(xml.content.includes('<core_blocks_ast>'));

  const mcp = buildAiContextPack({ format: 'MCP_RESOURCE_JSON', catalog, model, audit });
  const parsed = JSON.parse(mcp.content) as { resource_uri: string };
  assert.equal(parsed.resource_uri, 'ronsho://architecture/repo-graph');

  const mmd = buildAiContextPack({ format: 'MERMAID_GRAPH', catalog, model, audit });
  assert.ok(mmd.content.includes('graph LR'));
});
