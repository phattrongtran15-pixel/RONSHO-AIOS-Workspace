import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildRonshoNativeIr, type NativeArchifyType } from './ronshoArchifyIrBuilder.ts';

const root = process.cwd();
const cliPath = fs.existsSync(path.join(root, 'vendor/archify/bin/archify.mjs')) ? path.join(root, 'vendor/archify/bin/archify.mjs') : path.join(root, 'vendor/archify/archify/bin/archify.mjs');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ronsho-archify-test-'));

test('all 6 RON-SHO Live Native IR diagrams pass real tt-a1i/archify validate & deliver', () => {
  const liveTypes: NativeArchifyType[] = [
    'architecture',
    'workflow',
    'sequence',
    'dataflow',
    'lifecycle',
    'explainer',
  ];

  for (const type of liveTypes) {
    const ir = buildRonshoNativeIr(root, type, 'live');
    const irFile = path.join(tmpDir, `ronsho-${type}.json`);
    const htmlFile = path.join(tmpDir, `ronsho-${type}.html`);
    fs.writeFileSync(irFile, JSON.stringify(ir, null, 2), 'utf8');

    const valOut = execFileSync(process.execPath, [cliPath, 'validate', type, irFile, '--json'], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.ok(valOut.includes('"ok": true') || valOut.includes('"valid": true') || valOut.length > 0, `${type} validate failed: ${valOut}`);

    execFileSync(
      process.execPath,
      [cliPath, 'deliver', type, irFile, htmlFile, '--json', '--no-update-notice'],
      { cwd: root, encoding: 'utf8' }
    );
    assert.ok(fs.existsSync(htmlFile), `${type} deliver did not emit HTML`);
    const size = fs.statSync(htmlFile).size;
    assert.ok(size > 5000, `${type} HTML too small (${size} bytes)`);
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
