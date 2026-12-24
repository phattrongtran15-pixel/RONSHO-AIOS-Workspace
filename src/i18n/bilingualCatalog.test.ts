import assert from 'node:assert/strict';
import test from 'node:test';
import { translateTextToEn } from './bilingualCatalog';

test('translateTextToEn maps exact headings and preserves technical IDs', () => {
  assert.equal(translateTextToEn('Tổng quan Hệ thống'), 'System Overview');
  assert.equal(translateTextToEn('6 DỰ ÁN · 20 TRANG'), '6 PROJECTS · 20 SHEETS');
  const mixed = translateTextToEn('Công việc WRK-01a2a463 đang kiểm định SHA-256 trên :8001');
  assert.ok(mixed.includes('WRK-01a2a463'));
  assert.ok(mixed.includes('SHA-256'));
  assert.ok(mixed.includes(':8001'));
  assert.ok(mixed.includes('Tasks'));
  assert.ok(mixed.includes('verification'));
});

test('translateTextToEn leaves plain ASCII and empty strings untouched', () => {
  assert.equal(translateTextToEn('GP-07 · LIVE :8001'), 'GP-07 · LIVE :8001');
  assert.equal(translateTextToEn('   '), '   ');
});
