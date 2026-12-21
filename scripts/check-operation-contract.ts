import fs from 'node:fs';
import path from 'node:path';

interface OpsViolation {
  ruleId: string;
  file: string;
  message: string;
}

const root = process.cwd();

const REQUIRED_DOCS = [
  'OPERATION_CONTRACT.md',
  'docs/OPERATIONS_HANDBOOK.md',
  'docs/PLAYBOOK_E2E_6_SHEET.md',
  'docs/contracts/OPERATION_CONTRACT_V1.json',
  'DESIGN_CONTRACT.md',
  'docs/UI_DESIGN_CONTRACT.schema.json',
];

const EXPECTED_NODE_KINDS = [
  'prompt',
  'asset',
  'llm',
  'agent',
  'image',
  'trigger',
  'condition',
  'approval',
  'output',
];

const EXPECTED_FSM_STATES = ['running', 'approval', 'stopping', 'done', 'failed', 'stopped'];

const EXPECTED_PALETTE_SLOTS = [
  'canvas',
  'frame',
  'sidebar',
  'surface',
  'text',
  'textMuted',
  'border',
  'accent',
  'accentForeground',
  'success',
  'warning',
  'danger',
];

function checkRequiredFiles(violations: OpsViolation[]): void {
  for (const rel of REQUIRED_DOCS) {
    if (!fs.existsSync(path.join(root, rel))) {
      violations.push({
        ruleId: 'OPS-00-MISSING-SSOT',
        file: rel,
        message: 'Required Operation Contract or Handbook file is missing',
      });
    }
  }
}

function checkOperationContractSchema(violations: OpsViolation[]): void {
  const rel = 'docs/contracts/OPERATION_CONTRACT_V1.json';
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) return;

  try {
    const data = JSON.parse(fs.readFileSync(full, 'utf8'));
    if (data.status !== 'ACTIVE_ENFORCED') {
      violations.push({
        ruleId: 'OPS-01-STATUS',
        file: rel,
        message: 'OPERATION_CONTRACT_V1.json must have status="ACTIVE_ENFORCED"',
      });
    }
    if (!data.bot_provisioning_contract?.atomic_rollback_on_persist_fail) {
      violations.push({
        ruleId: 'OPS-02-BOT-ROLLBACK',
        file: rel,
        message: 'bot_provisioning_contract must require atomic workspace rollback',
      });
    }
    if (data.bot_provisioning_contract?.default_auto_approve_with_computer_use !== false) {
      violations.push({
        ruleId: 'OPS-02-FAIL-CLOSED-COMPUTER-USE',
        file: rel,
        message: 'default_auto_approve_with_computer_use must be explicitly false',
      });
    }
    const spawnModes = data.agent_multi_agent_contract?.distinct_spawn_modes || {};
    for (const mode of ['CHILD_CHAT', 'NEW_AGENT', 'DUPLICATE_AGENT']) {
      if (!spawnModes[mode]) {
        violations.push({
          ruleId: 'OPS-03-SPAWN-MODE',
          file: rel,
          message: `Missing required agent spawn mode "${mode}"`,
        });
      }
    }
    const nodeKinds: string[] = data.addition_extension_contract?.add_routine_and_workflow?.workflow_node_kinds || [];
    for (const k of EXPECTED_NODE_KINDS) {
      if (!nodeKinds.includes(k)) {
        violations.push({
          ruleId: 'OPS-04-WORKFLOW-NODES',
          file: rel,
          message: `Missing canonical workflow node kind "${k}"`,
        });
      }
    }
    const fsmStates: string[] = data.addition_extension_contract?.add_routine_and_workflow?.workflow_fsm_states || [];
    for (const s of EXPECTED_FSM_STATES) {
      if (!fsmStates.includes(s)) {
        violations.push({
          ruleId: 'OPS-05-WORKFLOW-FSM',
          file: rel,
          message: `Missing canonical workflow FSM state "${s}"`,
        });
      }
    }
    const slots: string[] = data.wardrobe_skin_contract?.openbot_semantic_palette_slots || [];
    for (const sl of EXPECTED_PALETTE_SLOTS) {
      if (!slots.includes(sl)) {
        violations.push({
          ruleId: 'OPS-06-WARDROBE-SLOTS',
          file: rel,
          message: `Missing OpenBot semantic palette slot "${sl}"`,
        });
      }
    }
    if (!data.cli_mcp_gateway_contract?.opt_in_by_default || !data.runtime_lifecycle_and_telemetry_contract?.clean_shutdown_marker) {
      violations.push({
        ruleId: 'OPS-08-CLI-RUNTIME-CONTRACT',
        file: rel,
        message: 'Missing OPS-CLI-MCP-05 or OPS-RUNTIME-06 contract fields',
      });
    }
  } catch (err) {
    violations.push({
      ruleId: 'OPS-01-INVALID-JSON',
      file: rel,
      message: `Invalid JSON: ${(err as Error).message}`,
    });
  }
}

function checkHandbookLinksAndScreenshots(violations: OpsViolation[]): number {
  const rel = 'docs/OPERATIONS_HANDBOOK.md';
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) return 0;

  const text = fs.readFileSync(full, 'utf8');
  for (const token of ['OPS-BOT-01', 'OPS-AGT-02', 'OPS-ADD-03', 'OPS-SKIN-04', 'OPS-CLI-MCP-05', 'OPS-RUNTIME-06', 'GP-07', 'ACCEPTED']) {
    if (!text.includes(token)) {
      violations.push({
        ruleId: 'OPS-07-HANDBOOK-COVERAGE',
        file: rel,
        message: `OPERATIONS_HANDBOOK.md must document "${token}"`,
      });
    }
  }

  const imageRefs = Array.from(text.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)).map((m) => m[1].trim());
  if (imageRefs.length < 15) {
    violations.push({
      ruleId: 'OPS-09-HANDBOOK-SCREENSHOTS',
      file: rel,
      message: `OPERATIONS_HANDBOOK.md must embed >= 15 real screenshots per procedure (found ${imageRefs.length})`,
    });
  }
  const handbookDir = path.dirname(full);
  for (const ref of imageRefs) {
    const resolved = path.resolve(handbookDir, ref);
    if (!fs.existsSync(resolved)) {
      violations.push({
        ruleId: 'OPS-10-BROKEN-SCREENSHOT',
        file: rel,
        message: `Broken screenshot reference in handbook: ${ref}`,
      });
    }
  }
  return imageRefs.length;
}

function checkPlaybookLinksAndScreenshots(violations: OpsViolation[]): number {
  const rel = 'docs/PLAYBOOK_E2E_6_SHEET.md';
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) return 0;

  const text = fs.readFileSync(full, 'utf8');
  const imageRefs = Array.from(text.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)).map((m) => m[1].trim());
  const shotRefs = Array.from(text.matchAll(/g0\d[b]?_[a-z0-9_]+\.png/g)).map((m) => m[0]);
  const dir = path.dirname(full);

  if (imageRefs.length + shotRefs.length < 11) {
    violations.push({
      ruleId: 'OPS-11-PLAYBOOK-SCREENSHOTS',
      file: rel,
      message: `PLAYBOOK_E2E_6_SHEET.md must reference >= 11 group screenshots`,
    });
  }
  for (const ref of imageRefs) {
    const resolved = path.resolve(dir, ref);
    if (!fs.existsSync(resolved)) {
      violations.push({
        ruleId: 'OPS-12-BROKEN-PLAYBOOK-SHOT',
        file: rel,
        message: `Broken screenshot reference in playbook: ${ref}`,
      });
    }
  }
  for (const shot of new Set(shotRefs)) {
    if (!fs.existsSync(path.join(dir, 'assets', 'openbot_group_shots', shot))) {
      violations.push({
        ruleId: 'OPS-12-MISSING-PLAYBOOK-SHOT',
        file: rel,
        message: `Missing group shot file in docs/assets/openbot_group_shots/: ${shot}`,
      });
    }
  }
  return new Set([...imageRefs, ...shotRefs]).size;
}

function main(): void {
  const violations: OpsViolation[] = [];
  checkRequiredFiles(violations);
  checkOperationContractSchema(violations);
  const handbookShots = checkHandbookLinksAndScreenshots(violations);
  const playbookShots = checkPlaybookLinksAndScreenshots(violations);

  if (violations.length > 0) {
    console.error(`OPERATION CONTRACT GATE FAILED (${violations.length} violation(s)):`);
    for (const v of violations) {
      console.error(`  [${v.ruleId}] ${v.file} — ${v.message}`);
    }
    process.exit(1);
  }
  console.log(
    `OPERATION CONTRACT PASS — SSOT V1.1, Handbook (${handbookShots} imgs) & Playbook 6-Sheet (${playbookShots} group shots) verified.`
  );
}

main();
