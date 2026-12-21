import assert from 'node:assert/strict';
import test from 'node:test';
import {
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
  cfg = moveItemInGroup(cfg, 'system-control', baseIds, 'CMD_WORK', 'up');
  assert.deepEqual(cfg.folderOrders['system-control'], ['M01_EXECUTIVE', 'CMD_WORK', 'M03_WORK']);
  cfg = moveItemInGroup(cfg, 'system-control', baseIds, 'M01_EXECUTIVE', 'up');
  assert.deepEqual(cfg.folderOrders['system-control'], ['M01_EXECUTIVE', 'M03_WORK', 'CMD_WORK']);
  cfg = reorderItemInGroup(cfg, 'system-control', baseIds, 'CMD_WORK', 'M01_EXECUTIVE', 'before');
  assert.deepEqual(cfg.folderOrders['system-control'], ['CMD_WORK', 'M01_EXECUTIVE', 'M03_WORK']);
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
  cfg = renameSidebarFolder(cfg, 'system-control', 'Điều hành Lõi');
  cfg = createCustomFolder(cfg, 'Nhóm Ưu Tiên', 'custom-vip');
  cfg = moveItemToFolder(
    cfg,
    'M01_EXECUTIVE',
    'system-control',
    'custom-vip',
    ['M01_EXECUTIVE', 'M03_WORK'],
    []
  );
  saveSidebarCustomConfig(cfg, storage);
  const loaded = loadSidebarCustomConfig(storage);
  assert.deepEqual(loaded.pinnedIds, ['M14_AGENT_LIVE_TRACE']);
  assert.equal(loaded.customLabels.M14_AGENT_LIVE_TRACE, 'Live Trace Pro');
  assert.equal(loaded.customFolderLabels['system-control'], 'Điều hành Lõi');
  assert.deepEqual(loaded.customFolders, [{ id: 'custom-vip', title: 'Nhóm Ưu Tiên' }]);
  assert.equal(loaded.itemFolderOverrides.M01_EXECUTIVE, 'custom-vip');
});

test('moveMainFolder and reorderMainFolder reorder main folders cleanly', () => {
  let cfg = cloneDefaultSidebarConfig();
  assert.deepEqual(cfg.mainFolderOrder, ['system-control', 'workspace-ai', 'more']);
  assert.equal(hasSidebarCustomizations(cfg), false);

  cfg = moveMainFolder(cfg, 'system-control', 'up');
  assert.deepEqual(cfg.mainFolderOrder, ['system-control', 'workspace-ai', 'more']);

  cfg = moveMainFolder(cfg, 'more', 'up');
  assert.deepEqual(cfg.mainFolderOrder, ['system-control', 'more', 'workspace-ai']);
  assert.equal(hasSidebarCustomizations(cfg), true);

  cfg = reorderMainFolder(cfg, 'workspace-ai', 'system-control', 'before');
  assert.deepEqual(cfg.mainFolderOrder, ['workspace-ai', 'system-control', 'more']);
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
    'system-control',
    'custom-ops',
    ['M01_EXECUTIVE', 'M03_WORK', 'CMD_WORK'],
    [],
    null,
    'after'
  );
  assert.equal(cfg.itemFolderOverrides.M03_WORK, 'custom-ops');
  assert.deepEqual(cfg.folderOrders['system-control'], ['M01_EXECUTIVE', 'CMD_WORK']);
  assert.deepEqual(cfg.folderOrders['custom-ops'], ['M03_WORK']);

  cfg = pinItemAtPosition(cfg, 'M01_EXECUTIVE');
  cfg = pinItemAtPosition(cfg, 'M03_WORK', 'M01_EXECUTIVE', 'before');
  assert.deepEqual(cfg.pinnedIds, ['M03_WORK', 'M01_EXECUTIVE']);

  // Deleting custom folder safely restores sheets back to their default folder
  cfg = deleteCustomFolder(cfg, 'custom-ops');
  assert.equal(cfg.customFolders.length, 0);
  assert.equal(cfg.itemFolderOverrides.M03_WORK, undefined);
  assert.equal(cfg.folderOrders['custom-ops'], undefined);
  assert.ok(!cfg.mainFolderOrder.includes('custom-ops'));
});
