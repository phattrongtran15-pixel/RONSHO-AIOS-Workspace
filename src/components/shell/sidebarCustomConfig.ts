import type { ModuleId } from '../../types/controlCenter';
import type { Gen3ProjectFolderId } from '../../config/gen3SixProjectRegistry';

export type DefaultSidebarFolderId = Gen3ProjectFolderId;
export type CustomSidebarFolderId = `custom-${string}`;
export type SidebarFolderId = DefaultSidebarFolderId | CustomSidebarFolderId;
export type SidebarGroupId = 'pinned' | SidebarFolderId;

export interface CustomSidebarFolder {
  id: CustomSidebarFolderId;
  title: string;
}

export const DEFAULT_MAIN_FOLDER_ORDER: DefaultSidebarFolderId[] = [
  'p1-ai-command',
  'p2-work-projects',
  'p3-a2a-automation',
  'p4-truth-governance',
  'p5-system-control',
  'p6-arsenal-assets',
];

export interface SidebarCustomConfig {
  version: 2;
  pinnedIds: ModuleId[];
  customLabels: Partial<Record<ModuleId, string>>;
  customFolderLabels: Partial<Record<SidebarFolderId, string>>;
  customFolders: CustomSidebarFolder[];
  itemFolderOverrides: Partial<Record<ModuleId, SidebarFolderId>>;
  folderOrders: Partial<Record<SidebarFolderId, ModuleId[]>>;
  mainFolderOrder: SidebarFolderId[];
  pinnedOpen: boolean;
}

export const SIDEBAR_CUSTOM_STORAGE_KEY = 'ronsho.sidebar.custom.v2';
export const LEGACY_SIDEBAR_STORAGE_KEY_V1 = 'ronsho.sidebar.custom.v1';
export const SIDEBAR_LONG_PRESS_MS = 280;

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function getSafeStorage(explicit?: StorageLike): StorageLike | null {
  if (explicit) return explicit;
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    return null;
  }
  return null;
}

export function isCustomFolderId(id: string): id is CustomSidebarFolderId {
  return id.startsWith('custom-') && id.length > 'custom-'.length;
}

/** Normalize main folder order, preserving built-in defaults and custom folders. */
export function normalizeMainFolderOrder(
  order?: unknown,
  customFolders: CustomSidebarFolder[] = []
): SidebarFolderId[] {
  const valid = new Set<SidebarFolderId>([
    ...DEFAULT_MAIN_FOLDER_ORDER,
    ...customFolders.map((f) => f.id),
  ]);
  const out: SidebarFolderId[] = [];
  if (Array.isArray(order)) {
    for (const id of order) {
      if (typeof id === 'string' && valid.has(id as SidebarFolderId) && !out.includes(id as SidebarFolderId)) {
        out.push(id as SidebarFolderId);
      }
    }
  }
  for (const id of DEFAULT_MAIN_FOLDER_ORDER) {
    if (!out.includes(id)) out.push(id);
  }
  for (const folder of customFolders) {
    if (!out.includes(folder.id)) out.push(folder.id);
  }
  return out;
}

export function cloneDefaultSidebarConfig(): SidebarCustomConfig {
  return {
    version: 2,
    pinnedIds: [],
    customLabels: {},
    customFolderLabels: {},
    customFolders: [],
    itemFolderOverrides: {},
    folderOrders: {},
    mainFolderOrder: [...DEFAULT_MAIN_FOLDER_ORDER],
    pinnedOpen: true,
  };
}

export function loadSidebarCustomConfig(storage?: StorageLike): SidebarCustomConfig {
  const store = getSafeStorage(storage);
  if (!store) return cloneDefaultSidebarConfig();
  try {
    const rawV2 = store.getItem(SIDEBAR_CUSTOM_STORAGE_KEY);
    const raw = rawV2 ?? store.getItem(LEGACY_SIDEBAR_STORAGE_KEY_V1);
    if (!raw) return cloneDefaultSidebarConfig();
    const isMigratingV1 = !rawV2;
    const parsed = JSON.parse(raw) as Partial<SidebarCustomConfig>;

    const customFolders: CustomSidebarFolder[] = [];
    const seenCustom = new Set<string>();
    if (Array.isArray(parsed.customFolders)) {
      for (const f of parsed.customFolders) {
        if (
          f &&
          typeof f.id === 'string' &&
          isCustomFolderId(f.id) &&
          typeof f.title === 'string' &&
          f.title.trim().length > 0 &&
          !seenCustom.has(f.id)
        ) {
          customFolders.push({ id: f.id, title: f.title.trim().slice(0, 48) });
          seenCustom.add(f.id);
        }
      }
    }

    const validFolders = new Set<SidebarFolderId>([
      ...DEFAULT_MAIN_FOLDER_ORDER,
      ...customFolders.map((f) => f.id),
    ]);

    const itemFolderOverrides: Partial<Record<ModuleId, SidebarFolderId>> = {};
    if (parsed.itemFolderOverrides && typeof parsed.itemFolderOverrides === 'object') {
      for (const [modId, targetFolder] of Object.entries(parsed.itemFolderOverrides)) {
        if (typeof targetFolder === 'string' && validFolders.has(targetFolder as SidebarFolderId)) {
          itemFolderOverrides[modId as ModuleId] = targetFolder as SidebarFolderId;
        }
      }
    }

    const customFolderLabels: Partial<Record<SidebarFolderId, string>> = {};
    if (!isMigratingV1 && parsed.customFolderLabels && typeof parsed.customFolderLabels === 'object') {
      for (const [fId, lbl] of Object.entries(parsed.customFolderLabels)) {
        if (validFolders.has(fId as SidebarFolderId) && typeof lbl === 'string') {
          customFolderLabels[fId as SidebarFolderId] = lbl;
        }
      }
    }

    const folderOrders: Partial<Record<SidebarFolderId, ModuleId[]>> = {};
    if (!isMigratingV1 && parsed.folderOrders && typeof parsed.folderOrders === 'object') {
      for (const [fId, ids] of Object.entries(parsed.folderOrders)) {
        if (validFolders.has(fId as SidebarFolderId) && Array.isArray(ids)) {
          folderOrders[fId as SidebarFolderId] = ids.filter((x): x is ModuleId => typeof x === 'string');
        }
      }
    }

    return {
      version: 2,
      pinnedIds: Array.isArray(parsed.pinnedIds)
        ? Array.from(new Set(parsed.pinnedIds.filter((id): id is ModuleId => typeof id === 'string')))
        : [],
      customLabels:
        parsed.customLabels && typeof parsed.customLabels === 'object'
          ? (parsed.customLabels as Partial<Record<ModuleId, string>>)
          : {},
      customFolderLabels,
      customFolders,
      itemFolderOverrides,
      folderOrders,
      mainFolderOrder: normalizeMainFolderOrder(
        isMigratingV1 ? undefined : parsed.mainFolderOrder,
        customFolders
      ),
      pinnedOpen: typeof parsed.pinnedOpen === 'boolean' ? parsed.pinnedOpen : true,
    };
  } catch {
    return cloneDefaultSidebarConfig();
  }
}

export function saveSidebarCustomConfig(config: SidebarCustomConfig, storage?: StorageLike): void {
  const store = getSafeStorage(storage);
  if (!store) return;
  try {
    store.setItem(SIDEBAR_CUSTOM_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota or restricted-mode errors
  }
}

export function applyFolderOrder<T extends { id: ModuleId }>(items: T[], customOrder?: ModuleId[]): T[] {
  if (!customOrder || customOrder.length === 0) return items;
  const byId = new Map(items.map((item) => [item.id, item]));
  const ordered: T[] = [];
  const seen = new Set<ModuleId>();
  for (const id of customOrder) {
    const found = byId.get(id);
    if (found && !seen.has(id)) {
      ordered.push(found);
      seen.add(id);
    }
  }
  for (const item of items) {
    if (!seen.has(item.id)) ordered.push(item);
  }
  return ordered;
}

export function togglePinItem(config: SidebarCustomConfig, moduleId: ModuleId): SidebarCustomConfig {
  const exists = config.pinnedIds.includes(moduleId);
  const pinnedIds = exists
    ? config.pinnedIds.filter((id) => id !== moduleId)
    : [...config.pinnedIds, moduleId];
  return { ...config, pinnedIds, pinnedOpen: exists ? config.pinnedOpen : true };
}

/** Pin an item (or reorder if already pinned) at a specific target position inside Pinned. */
export function pinItemAtPosition(
  config: SidebarCustomConfig,
  moduleId: ModuleId,
  targetId?: ModuleId | null,
  position: 'before' | 'after' = 'after'
): SidebarCustomConfig {
  const without = config.pinnedIds.filter((id) => id !== moduleId);
  if (!targetId || targetId === moduleId || !without.includes(targetId)) {
    return { ...config, pinnedIds: [...without, moduleId], pinnedOpen: true };
  }
  let insertIdx = without.indexOf(targetId);
  if (position === 'after') insertIdx += 1;
  const next = [...without];
  next.splice(insertIdx, 0, moduleId);
  return { ...config, pinnedIds: next, pinnedOpen: true };
}

export function renameSidebarItem(
  config: SidebarCustomConfig,
  moduleId: ModuleId,
  nextLabel: string
): SidebarCustomConfig {
  const trimmed = nextLabel.trim();
  const customLabels = { ...config.customLabels };
  if (!trimmed) delete customLabels[moduleId];
  else customLabels[moduleId] = trimmed.slice(0, 64);
  return { ...config, customLabels };
}

/** Rename either a built-in folder (override) or a custom folder title. */
export function renameSidebarFolder(
  config: SidebarCustomConfig,
  folderId: SidebarFolderId,
  nextTitle: string
): SidebarCustomConfig {
  const trimmed = nextTitle.trim().slice(0, 48);
  if (isCustomFolderId(folderId)) {
    if (!trimmed) return config;
    const customFolders = config.customFolders.map((f) =>
      f.id === folderId ? { ...f, title: trimmed } : f
    );
    return { ...config, customFolders };
  }
  const customFolderLabels = { ...config.customFolderLabels };
  if (!trimmed) delete customFolderLabels[folderId];
  else customFolderLabels[folderId] = trimmed;
  return { ...config, customFolderLabels };
}

/** Create a new custom sidebar folder and append it to mainFolderOrder. */
export function createCustomFolder(
  config: SidebarCustomConfig,
  title: string,
  idOverride?: CustomSidebarFolderId
): SidebarCustomConfig {
  const trimmed = title.trim().slice(0, 48);
  if (!trimmed) return config;
  const slug =
    idOverride ??
    (`custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}` as CustomSidebarFolderId);
  if (config.customFolders.some((f) => f.id === slug)) return config;
  const customFolders: CustomSidebarFolder[] = [...config.customFolders, { id: slug, title: trimmed }];
  const mainFolderOrder = normalizeMainFolderOrder([...config.mainFolderOrder, slug], customFolders);
  return { ...config, customFolders, mainFolderOrder };
}

/** Delete a custom folder safely, returning any moved sheets back to their default folder. */
export function deleteCustomFolder(
  config: SidebarCustomConfig,
  folderId: SidebarFolderId
): SidebarCustomConfig {
  if (!isCustomFolderId(folderId)) return config;
  const customFolders = config.customFolders.filter((f) => f.id !== folderId);
  const folderOrders = { ...config.folderOrders };
  delete folderOrders[folderId];
  const customFolderLabels = { ...config.customFolderLabels };
  delete customFolderLabels[folderId];
  const itemFolderOverrides = { ...config.itemFolderOverrides };
  for (const [modId, assignedFolder] of Object.entries(itemFolderOverrides)) {
    if (assignedFolder === folderId) {
      delete itemFolderOverrides[modId as ModuleId];
    }
  }
  const mainFolderOrder = normalizeMainFolderOrder(
    config.mainFolderOrder.filter((id) => id !== folderId),
    customFolders
  );
  return {
    ...config,
    customFolders,
    folderOrders,
    customFolderLabels,
    itemFolderOverrides,
    mainFolderOrder,
  };
}

export function moveItemInList(list: ModuleId[], itemId: ModuleId, direction: 'up' | 'down'): ModuleId[] {
  const idx = list.indexOf(itemId);
  if (idx === -1) return list;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return next;
}

export function reorderItemInList(
  list: ModuleId[],
  fromId: ModuleId,
  toId: ModuleId,
  position: 'before' | 'after' = 'before'
): ModuleId[] {
  if (fromId === toId) return list;
  const fromIdx = list.indexOf(fromId);
  const toIdx = list.indexOf(toId);
  if (fromIdx === -1 || toIdx === -1) return list;
  const next = [...list];
  const [moved] = next.splice(fromIdx, 1);
  let insertIdx = next.indexOf(toId);
  if (position === 'after') insertIdx += 1;
  next.splice(insertIdx, 0, moved);
  return next;
}

export function moveItemInGroup(
  config: SidebarCustomConfig,
  groupId: SidebarGroupId,
  currentIds: ModuleId[],
  itemId: ModuleId,
  direction: 'up' | 'down'
): SidebarCustomConfig {
  const nextOrder = moveItemInList(currentIds, itemId, direction);
  if (groupId === 'pinned') return { ...config, pinnedIds: nextOrder };
  return { ...config, folderOrders: { ...config.folderOrders, [groupId]: nextOrder } };
}

export function reorderItemInGroup(
  config: SidebarCustomConfig,
  groupId: SidebarGroupId,
  currentIds: ModuleId[],
  fromId: ModuleId,
  toId: ModuleId,
  position: 'before' | 'after' = 'before'
): SidebarCustomConfig {
  const nextOrder = reorderItemInList(currentIds, fromId, toId, position);
  if (groupId === 'pinned') return { ...config, pinnedIds: nextOrder };
  return { ...config, folderOrders: { ...config.folderOrders, [groupId]: nextOrder } };
}

/** Move a sheet from one folder to another (optionally inserting before/after targetItemId). */
export function moveItemToFolder(
  config: SidebarCustomConfig,
  moduleId: ModuleId,
  fromFolderId: SidebarFolderId,
  toFolderId: SidebarFolderId,
  fromCurrentIds: ModuleId[],
  toCurrentIds: ModuleId[],
  targetItemId?: ModuleId | null,
  position: 'before' | 'after' = 'after'
): SidebarCustomConfig {
  if (fromFolderId === toFolderId) {
    if (targetItemId && targetItemId !== moduleId) {
      return reorderItemInGroup(config, fromFolderId, fromCurrentIds, moduleId, targetItemId, position);
    }
    return config;
  }

  const nextFrom = fromCurrentIds.filter((id) => id !== moduleId);
  const cleanTo = toCurrentIds.filter((id) => id !== moduleId);
  let nextTo: ModuleId[];
  if (targetItemId && cleanTo.includes(targetItemId)) {
    let idx = cleanTo.indexOf(targetItemId);
    if (position === 'after') idx += 1;
    nextTo = [...cleanTo];
    nextTo.splice(idx, 0, moduleId);
  } else {
    nextTo = [...cleanTo, moduleId];
  }

  return {
    ...config,
    itemFolderOverrides: {
      ...config.itemFolderOverrides,
      [moduleId]: toFolderId,
    },
    folderOrders: {
      ...config.folderOrders,
      [fromFolderId]: nextFrom,
      [toFolderId]: nextTo,
    },
  };
}

export function moveMainFolder(
  config: SidebarCustomConfig,
  folderId: SidebarFolderId,
  direction: 'up' | 'down'
): SidebarCustomConfig {
  const order = normalizeMainFolderOrder(config.mainFolderOrder, config.customFolders);
  const idx = order.indexOf(folderId);
  if (idx === -1) return config;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= order.length) return config;
  const next = [...order];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return { ...config, mainFolderOrder: next };
}

/** Drag-reorder main folders inside mainFolderOrder. */
export function reorderMainFolder(
  config: SidebarCustomConfig,
  fromId: SidebarFolderId,
  toId: SidebarFolderId,
  position: 'before' | 'after' = 'before'
): SidebarCustomConfig {
  if (fromId === toId) return config;
  const order = normalizeMainFolderOrder(config.mainFolderOrder, config.customFolders);
  const fromIdx = order.indexOf(fromId);
  const toIdx = order.indexOf(toId);
  if (fromIdx === -1 || toIdx === -1) return config;
  const next = [...order];
  const [moved] = next.splice(fromIdx, 1);
  let insertIdx = next.indexOf(toId);
  if (position === 'after') insertIdx += 1;
  next.splice(insertIdx, 0, moved);
  return { ...config, mainFolderOrder: next };
}

export function hasSidebarCustomizations(config: SidebarCustomConfig): boolean {
  const order = normalizeMainFolderOrder(config.mainFolderOrder, config.customFolders);
  const folderOrderChanged =
    order.length !== DEFAULT_MAIN_FOLDER_ORDER.length ||
    order.some((id, idx) => id !== DEFAULT_MAIN_FOLDER_ORDER[idx]);
  return (
    config.pinnedIds.length > 0 ||
    Object.keys(config.customLabels).length > 0 ||
    Object.keys(config.customFolderLabels).length > 0 ||
    config.customFolders.length > 0 ||
    Object.keys(config.itemFolderOverrides).length > 0 ||
    Object.keys(config.folderOrders).length > 0 ||
    folderOrderChanged
  );
}
