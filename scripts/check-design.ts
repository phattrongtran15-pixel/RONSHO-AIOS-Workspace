import fs from 'node:fs';
import path from 'node:path';

interface Violation {
  ruleId: string;
  file: string;
  line: number;
  message: string;
}

// G14–G16 copy minimalism applies across 100% of src/modules/*.tsx.

const SCHEMA_REQUIRED_FILES = [
  'DESIGN_CONTRACT.md',
  'docs/UI_DESIGN_CONTRACT.schema.json',
  'docs/DESIGN_TOKENS.json',
  'docs/COMPONENT_REGISTRY.json',
  'docs/DATA_CONTRACT.json',
  'docs/RESPONSIVE_SPEC.json',
];

const root = process.cwd();

function normalizeRel(filePath: string): string {
  return filePath.trim().replace(/\\/g, '/').replace(/^\.\//, '');
}

function isModuleCandidate(relPath: string): boolean {
  return (
    relPath.startsWith('src/') &&
    relPath.endsWith('.tsx') &&
    !relPath.startsWith('src/components/icons/') &&
    !/\.(test|spec)\.tsx$/.test(relPath)
  );
}

function discoverAllModuleFiles(): string[] {
  const results: string[] = [];
  const modulesDir = path.join(root, 'src/modules');
  if (fs.existsSync(modulesDir)) {
    for (const name of fs.readdirSync(modulesDir).sort()) {
      if (name.endsWith('.tsx') && !/\.(test|spec)\.tsx$/.test(name)) {
        results.push(`src/modules/${name}`);
      }
    }
  }
  const gen3Dir = path.join(root, 'src/components/gen3');
  if (fs.existsSync(gen3Dir)) {
    for (const name of fs.readdirSync(gen3Dir).sort()) {
      if (name.endsWith('.tsx') && !/\.(test|spec)\.tsx$/.test(name)) {
        results.push(`src/components/gen3/${name}`);
      }
    }
  }
  const guardedComponents = [
    'src/components/ai-workspace/AiCommTab.tsx',
    'src/components/ai-workspace/AiCommMessageStream.tsx',
    'src/components/ai-workspace/AiCommTopBar.tsx',
    'src/components/ai-workspace/ChatAgentsSidebar.tsx',
    'src/components/ai-workspace/ChatSidebarBotAndSessions.tsx',
    'src/components/ai-workspace/AiNoteSoulTab.tsx',
    'src/components/ai-workspace/AiCommToolbar.tsx',
    'src/components/ai-workspace/ChatRoutingDrawer.tsx',
    'src/components/shell/CommandBar.tsx',
    'src/components/shell/RonDynamicIsland.tsx',
    'src/components/shell/RuntimeModeBadge.tsx',
    'src/components/projects/UncategorizedInboxCard.tsx',
  ];
  for (const rel of guardedComponents) {
    if (fs.existsSync(path.join(root, rel))) {
      results.push(rel);
    }
  }
  return Array.from(new Set(results));
}

function parseExplicitFiles(argv: string[]): string[] {
  const result: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--files=')) {
      result.push(...arg.slice('--files='.length).split(','));
    } else if (arg === '--files' && argv[i + 1]) {
      result.push(...argv[i + 1].split(','));
      i += 1;
    }
  }
  return result.map(normalizeRel).filter(Boolean);
}

function collectTargets(argv: string[]): string[] {
  const explicit = parseExplicitFiles(argv).filter(isModuleCandidate);
  if (explicit.length > 0) {
    return Array.from(new Set(explicit));
  }
  return discoverAllModuleFiles();
}

function verifyContractSchema(violations: Violation[]): void {
  for (const rel of SCHEMA_REQUIRED_FILES) {
    const full = path.join(root, rel);
    if (!fs.existsSync(full)) {
      violations.push({
        ruleId: 'G00-CONTRACT-SCHEMA',
        file: rel,
        line: 1,
        message: 'Required SSOT design contract or linked JSON subcontract is missing',
      });
      continue;
    }
    if (rel.endsWith('.json')) {
      try {
        const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
        if (rel === 'docs/UI_DESIGN_CONTRACT.schema.json' && parsed.status !== 'ACTIVE_ENFORCED') {
          violations.push({
            ruleId: 'G00-CONTRACT-SCHEMA',
            file: rel,
            line: 1,
            message: 'UI_DESIGN_CONTRACT.schema.json must have status="ACTIVE_ENFORCED"',
          });
        }
      } catch (err) {
        violations.push({
          ruleId: 'G00-CONTRACT-SCHEMA',
          file: rel,
          line: 1,
          message: `Invalid JSON in design subcontract: ${(err as Error).message}`,
        });
      }
    }
  }
}

function checkLinePattern(
  relPath: string,
  content: string,
  ruleId: string,
  regex: RegExp,
  message: string,
  violations: Violation[]
): void {
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (regex.test(line)) {
      violations.push({ ruleId, file: relPath, line: idx + 1, message });
    }
  });
}

function auditTargetFiles(targets: string[], violations: Violation[]): void {
  for (const relPath of targets) {
    const fullPath = path.join(root, relPath);
    if (!fs.existsSync(fullPath)) {
      violations.push({
        ruleId: 'G00-FILE-MISSING',
        file: relPath,
        line: 1,
        message: 'Target module file is missing',
      });
      continue;
    }
    const content = fs.readFileSync(fullPath, 'utf8');
    checkLinePattern(
      relPath,
      content,
      'G01-NO-HEX-IN-TSX',
      /(["'`])#[0-9a-fA-F]{3,8}\b\1|bg-\[#[0-9a-fA-F]|text-\[#[0-9a-fA-F]|border-\[#[0-9a-fA-F]/,
      'Hardcoded hex color detected; use semantic CSS tokens (--bg-*, --text-*, --status-*, --accent-*)',
      violations
    );
    checkLinePattern(
      relPath,
      content,
      'G02-NO-HEAVY-ALERT-FILL',
      /bg-red-500\/|border-red-500\/|border-amber-500\/|border-orange-500\//,
      'Raw Tailwind red/amber/orange fill or border detected; use tonal surface + semantic hairline',
      violations
    );
    checkLinePattern(
      relPath,
      content,
      'G03-NO-KPI-FILTER-NOISE',
      /Lọc ↗/,
      'Repetitive "Lọc ↗" KPI badge detected; KPI card itself should act as calm filter button',
      violations
    );
    checkLinePattern(
      relPath,
      content,
      'G04-NO-RAW-ENUM-KPI',
      /NO_DATA\s*·/,
      'Raw technical string "NO_DATA · —" detected; use natural Vietnamese copy ("Chưa có mẫu")',
      violations
    );
    checkLinePattern(
      relPath,
      content,
      'G05-NO-CRYPTIC-THE-CTA',
      />\s*Thẻ\s*</,
      'Cryptic button label "Thẻ" detected; use descriptive label ("Chi tiết →" or "Xem hồ sơ")',
      violations
    );
    checkLinePattern(
      relPath,
      content,
      'G06-NO-TABLIST-WRAP',
      /role="tablist"[^>]*flex-wrap|flex-wrap[^>]*role="tablist"/,
      'role="tablist" uses flex-wrap; use single-line horizontal scroll with whitespace-nowrap',
      violations
    );
    checkLinePattern(
      relPath,
      content,
      'G07-NO-INCIDENT-SPAM',
      /INCIDENT\s*·/,
      'Repetitive "INCIDENT ·" badge spam detected; use compact P0/P1 semantic pill',
      violations
    );
    if (/\bSparkles\b/.test(content)) {
      violations.push({
        ruleId: 'G13-NO-SPARKLES-SLOP',
        file: relPath,
        line: 1,
        message: 'Generic Sparkles icon detected; use SF-grade <RSIcon name="orchestration/smart-route" />',
      });
    }
    if (relPath.endsWith('AiCommTab.tsx')) {
      const bubbleMatch = /data-testid="chat-user-bubble"[\s\S]{0,220}?(rounded-\[var\(--radius-pill\)\]|rounded-full)/.exec(
        content
      );
      if (bubbleMatch) {
        violations.push({
          ruleId: 'G17-NO-PILL-MULTILINE-BUBBLE',
          file: relPath,
          line: 1,
          message: 'chat-user-bubble must not use pill/full border-radius on multi-line messages',
        });
      }
    }
    checkLinePattern(
      relPath,
      content,
      'G18-NO-STALE-8791-LABEL',
      /(?:Phiên\s*:8791|Local\s*:8791|Offline\s*:8791|OFFLINE\s*:8791|LIVE\s*:8791|Workspace\s*:8791)/,
      'Stale :8791 runtime label detected; unify status copy onto :8001',
      violations
    );
    checkLinePattern(
      relPath,
      content,
      'G19-NO-SYNTHETIC-CHAT-ECHO',
      /(?:Đã tiếp nhận lượt trao đổi|Hoàn tất lượt #)/,
      'Hardcoded synthetic chat echo fallback detected; wire real backend LLM completion',
      violations
    );
    if (relPath.startsWith('src/modules/')) {
      checkCopyMinimalism(relPath, content, violations);
    }
  }
}

function checkCopyMinimalism(relPath: string, content: string, violations: Violation[]): void {
  const lines = content.split(/\r?\n/);
  const helperPattern =
    /(Bấm vào cột|Nhấn cột để|Biểu đồ đa chiều phân tích|Điều phối luồng công việc qua|bấm cột để hỏi AI|mở ngay khung Split-View cùng ngữ cảnh)/i;

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('{/*')) {
      return;
    }

    if (!/^title\s*=/.test(trimmed) && helperPattern.test(line)) {
      violations.push({
        ruleId: 'G16-NO-HELPER-BANNER',
        file: relPath,
        line: idx + 1,
        message: 'Redundant helper instruction detected; keep UI self-evident or move hints to tooltip',
      });
    }

    // Check inline <p>...</p> literal prose budget (<= 75 chars)
    const pMatch = trimmed.match(/^<p(?:\s+[^>]*)?>([^<>{}]+)<\/p>$/);
    if (pMatch && pMatch[1].trim().length > 75) {
      violations.push({
        ruleId: 'G15-SUBTITLE-BUDGET',
        file: relPath,
        line: idx + 1,
        message: `Paragraph prose exceeds 75 chars (${pMatch[1].trim().length}); shorten or move to tooltip/drawer`,
      });
    }

    // Check standalone plain JSX text line & subtitle strings exceeding 95 chars (excluding pure TS code lines)
    if (
      !trimmed.includes('<') &&
      !trimmed.includes('>') &&
      !trimmed.includes('{') &&
      !trimmed.includes('}') &&
      !trimmed.includes('className=') &&
      !/^`/.test(trimmed) &&
      !/^(aiPrompt|prompt|title|aria-label|placeholder)\s*[:=]/.test(trimmed) &&
      !/^(const|let|type|interface|return|import|export|if|else|case|set[A-Z])\b/.test(trimmed) &&
      !/^(?:\?|:\s*['"`]|\[|\]|a\.)/.test(trimmed) &&
      !/^(?:[A-Z0-9_]+|tab|score|description|category|ext)\s*[:=?]/.test(trimmed) &&
      !/[;]|===|!==|\|\||&&|border-\[|bg-\[|text-\[|\)\s*:\s*['"]/.test(trimmed) &&
      trimmed.length > 95
    ) {
      violations.push({
        ruleId: 'G14-NO-PROSE-WALL',
        file: relPath,
        line: idx + 1,
        message: `Visible JSX prose exceeds 95 chars (${trimmed.length}); shorten or use progressive disclosure`,
      });
    }
  });
}

function main(): void {
  const violations: Violation[] = [];
  const targets = collectTargets(process.argv.slice(2));
  verifyContractSchema(violations);
  auditTargetFiles(targets, violations);
  if (violations.length > 0) {
    console.error(`DESIGN GUARDRAIL FAILED (${violations.length} violation(s)):`);
    for (const v of violations) {
      console.error(`  [${v.ruleId}] ${v.file}:${v.line} — ${v.message}`);
    }
    process.exit(1);
  }
  console.log(
    `DESIGN GUARDRAIL PASS — contract schema + all rules verified across ${targets.length} module files.`
  );
}

main();
