import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LEGACY_SIDEBAR_STORAGE_KEY_V1,
  applyFolderOrder,
  cloneDefaultSidebarConfig,
  createCustomFolder,
  deleteCustomFolder,
  hasSidebarCustomizations,
  loadSidebarCustomConfig,
  moveItemInGroup,
  moveItemToFolder,
  moveMainFolder,
  pinItemAtPosition,
  renameSidebarFolder,
  renameSidebarItem,
  reorderItemInGroup,
  reorderMainFolder,
  saveSidebarCustomConfig,
  togglePinItem,
} from './sidebarCustomConfig';
import type { ModuleId } from '../../types/controlCenter';

test('pin and unpin toggles item cleanly and opens pinned folder', () => {
  let cfg = { ...cloneDefaultSidebarConfig(), pinnedOpen: false };
  cfg = togglePinItem(cfg, 'M01_EXECUTIVE');
  assert.deepEqual(cfg.pinnedIds, ['M01_EXECUTIVE']);
  assert.equal(cfg.pinnedOpen, true);
  assert.equal(hasSidebarCustomizations(cfg), true);
  cfg = togglePinItem(cfg, 'M03_WORK');
  assert.deepEqual(cfg.pinnedIds, ['M01_EXECUTIVE', 'M03_WORK']);
  cfg = togglePinItem(cfg, 'M01_EXECUTIVE');
  assert.deepEqual(cfg.pinnedIds, ['M03_WORK']);
});

test('rename sets trimmed override and clears override when empty', () => {
  let cfg = cloneDefaultSidebarConfig();
  cfg = renameSidebarItem(cfg, 'M01_EXECUTIVE', '  Bảng Điều hành Chính  ');
  assert.equal(cfg.customLabels.M01_EXECUTIVE, 'Bảng Điều hành Chính');
  cfg = renameSidebarItem(cfg, 'M01_EXECUTIVE', '   ');
  assert.equal(cfg.customLabels.M01_EXECUTIVE, undefined);
  assert.equal(hasSidebarCustomizations(cfg), false);
});

test('move up/down and drag reorder work for folders and pinned list', () => {
  const baseIds: ModuleId[] = ['M01_EXECUTIVE', 'M03_WORK', 'CMD_WORK'];
  let cfg = cloneDefaultSidebarConfig();
  cfg = moveItemInGroup(cfg, 'p5-system-control', baseIds, 'CMD_WORK', 'up');
  assert.deepEqual(cfg.folderOrders['p5-system-control'], ['M01_EXECUTIVE', 'CMD_WORK', 'M03_WORK']);
  cfg = moveItemInGroup(cfg, 'p5-system-control', baseIds, 'M01_EXECUTIVE', 'up');
  assert.deepEqual(cfg.folderOrders['p5-system-control'], ['M01_EXECUTIVE', 'M03_WORK', 'CMD_WORK']);
  cfg = reorderItemInGroup(cfg, 'p5-system-control', baseIds, 'CMD_WORK', 'M01_EXECUTIVE', 'before');
  assert.deepEqual(cfg.folderOrders['p5-system-control'], ['CMD_WORK', 'M01_EXECUTIVE', 'M03_WORK']);
  cfg = togglePinItem(cfg, 'M01_EXECUTIVE');
  cfg = togglePinItem(cfg, 'M03_WORK');
  cfg = reorderItemInGroup(cfg, 'pinned', cfg.pinnedIds, 'M03_WORK', 'M01_EXECUTIVE', 'before');
  assert.deepEqual(cfg.pinnedIds, ['M03_WORK', 'M01_EXECUTIVE']);
});

test('applyFolderOrder keeps new items appended and drops removed ids', () => {
  const items = [
    { id: 'M01_EXECUTIVE' as ModuleId },
    { id: 'M03_WORK' as ModuleId },
    { id: 'M09_ASSETS' as ModuleId },
  ];
  const ordered = applyFolderOrder(items, ['M09_ASSETS', 'NON_EXISTENT' as ModuleId, 'M01_EXECUTIVE']);
  assert.deepEqual(ordered.map((x) => x.id), ['M09_ASSETS', 'M01_EXECUTIVE', 'M03_WORK']);
});

test('load and save round-trip via storage adapter including new custom fields', () => {
  const map = new Map<string, string>();
  const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); } };
  let cfg = cloneDefaultSidebarConfig();
  cfg = togglePinItem(cfg, 'M14_AGENT_LIVE_TRACE');
  cfg = renameSidebarItem(cfg, 'M14_AGENT_LIVE_TRACE', 'Live Trace Pro');
  cfg = renameSidebarFolder(cfg, 'p5-system-control', 'Điều hành Lõi');
  cfg = createCustomFolder(cfg, 'Nhóm Ưu Tiên', 'custom-vip');
  cfg = moveItemToFolder(
    cfg,
    'M01_EXECUTIVE',
    'p5-system-control',
    'custom-vip',
    ['M01_EXECUTIVE', 'M03_WORK'],
    []
  );
  saveSidebarCustomConfig(cfg, storage);
  const loaded = loadSidebarCustomConfig(storage);
  assert.deepEqual(loaded.pinnedIds, ['M14_AGENT_LIVE_TRACE']);
  assert.equal(loaded.customLabels.M14_AGENT_LIVE_TRACE, 'Live Trace Pro');
  assert.equal(loaded.customFolderLabels['p5-system-control'], 'Điều hành Lõi');
  assert.deepEqual(loaded.customFolders, [{ id: 'custom-vip', title: 'Nhóm Ưu Tiên' }]);
  assert.equal(loaded.itemFolderOverrides.M01_EXECUTIVE, 'custom-vip');
});

test('migrates legacy v1 storage pins and labels cleanly into 6 Gen-3 Projects', () => {
  const map = new Map<string, string>();
  map.set(
    LEGACY_SIDEBAR_STORAGE_KEY_V1,
    JSON.stringify({
      version: 1,
      pinnedIds: ['M19_CHAT_TRUTH'],
      customLabels: { M19_CHAT_TRUTH: 'Tri thức Gen 3' },
      customFolders: [{ id: 'custom-keep', title: 'Giữ lại' }],
      itemFolderOverrides: { M19_CHAT_TRUTH: 'more', M01_EXECUTIVE: 'custom-keep' },
      mainFolderOrder: ['system-control', 'workspace-ai', 'more'],
    })
  );
  const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); } };
  const loaded = loadSidebarCustomConfig(storage);
  assert.equal(loaded.version, 2);
  assert.deepEqual(loaded.pinnedIds, ['M19_CHAT_TRUTH']);
  assert.equal(loaded.customLabels.M19_CHAT_TRUTH, 'Tri thức Gen 3');
  assert.equal(loaded.itemFolderOverrides.M19_CHAT_TRUTH, undefined);
  assert.equal(loaded.itemFolderOverrides.M01_EXECUTIVE, 'custom-keep');
  assert.equal(loaded.mainFolderOrder.slice(0, 6).length, 6);
  assert.ok(loaded.mainFolderOrder.includes('p4-truth-governance'));
  assert.ok(loaded.mainFolderOrder.includes('custom-keep'));
});

test('moveMainFolder and reorderMainFolder reorder 6 Gen-3 main folders cleanly', () => {
  let cfg = cloneDefaultSidebarConfig();
  assert.deepEqual(cfg.mainFolderOrder, [
    'p1-ai-command',
    'p2-work-projects',
    'p3-a2a-automation',
    'p4-truth-governance',
    'p5-system-control',
    'p6-arsenal-assets',
  ]);
  assert.equal(hasSidebarCustomizations(cfg), false);

  cfg = moveMainFolder(cfg, 'p1-ai-command', 'up');
  assert.equal(cfg.mainFolderOrder[0], 'p1-ai-command');

  cfg = moveMainFolder(cfg, 'p4-truth-governance', 'up');
  assert.equal(cfg.mainFolderOrder[2], 'p4-truth-governance');
  assert.equal(hasSidebarCustomizations(cfg), true);

  cfg = reorderMainFolder(cfg, 'p5-system-control', 'p1-ai-command', 'before');
  assert.equal(cfg.mainFolderOrder[0], 'p5-system-control');
});

test('createCustomFolder, renameSidebarFolder, moveItemToFolder, pinItemAtPosition, and deleteCustomFolder preserve all sheets', () => {
  let cfg = cloneDefaultSidebarConfig();
  cfg = createCustomFolder(cfg, '  Trực Chiến  ', 'custom-ops');
  assert.equal(cfg.customFolders.length, 1);
  assert.ok(cfg.mainFolderOrder.includes('custom-ops'));

  cfg = renameSidebarFolder(cfg, 'custom-ops', 'Trực Chiến P0');
  assert.equal(cfg.customFolders[0].title, 'Trực Chiến P0');

  cfg = moveItemToFolder(
    cfg,
    'M03_WORK',
    'p2-work-projects',
    'custom-ops',
    ['M15_PROJECT_HUB', 'M03_WORK', 'CMD_WORK'],
    [],
    null,
    'after'
  );
  assert.equal(cfg.itemFolderOverrides.M03_WORK, 'custom-ops');
  assert.deepEqual(cfg.folderOrders['p2-work-projects'], ['M15_PROJECT_HUB', 'CMD_WORK']);
  assert.deepEqual(cfg.folderOrders['custom-ops'], ['M03_WORK']);

  cfg = pinItemAtPosition(cfg, 'M01_EXECUTIVE');
  cfg = pinItemAtPosition(cfg, 'M03_WORK', 'M01_EXECUTIVE', 'before');
  assert.deepEqual(cfg.pinnedIds, ['M03_WORK', 'M01_EXECUTIVE']);

  cfg = deleteCustomFolder(cfg, 'custom-ops');
  assert.equal(cfg.customFolders.length, 0);
  assert.equal(cfg.itemFolderOverrides.M03_WORK, undefined);
  assert.equal(cfg.folderOrders['custom-ops'], undefined);
  assert.ok(!cfg.mainFolderOrder.includes('custom-ops'));
});
