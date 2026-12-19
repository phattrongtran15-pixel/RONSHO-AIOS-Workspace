import type { PinnableHubId } from "../components/MoreHubView";
import type { WorkspacePreferences } from "../components/settings/types";

export interface RemoteUiPrefsResponse {
  ok: boolean;
  persisted: boolean;
  preferences: Partial<WorkspacePreferences>;
  pinned_hubs: string[];
  arch_style: string;
  updated_at: string;
}

export const ALLOWED_PINNED_HUBS = new Set<PinnableHubId>([
  "pipeline-chat",
  "spaces",
  "plan",
  "automations",
  "cockpit",
  "plugins",
]);

export function sanitizePinnedHubs(items: unknown): PinnableHubId[] {
  if (!Array.isArray(items)) return [];
  const next: PinnableHubId[] = [];
  for (const item of items) {
    if (
      typeof item === "string" &&
      ALLOWED_PINNED_HUBS.has(item as PinnableHubId) &&
      !next.includes(item as PinnableHubId)
    ) {
      next.push(item as PinnableHubId);
    }
    if (next.length >= 2) break;
  }
  return next;
}

export function mergeWorkspacePreferences(
  base: WorkspacePreferences,
  incoming: Partial<WorkspacePreferences>
): WorkspacePreferences {
  return {
    ...base,
    ...incoming,
    customDarkColors: {
      ...base.customDarkColors,
      ...(incoming.customDarkColors ?? {}),
    },
    customLightColors: {
      ...base.customLightColors,
      ...(incoming.customLightColors ?? {}),
    },
    fiveLayers: {
      ...base.fiveLayers,
      ...(incoming.fiveLayers ?? {}),
    },
  };
}

export function applyArchStyleToDom(archStyle: string): void {
  if (typeof document === "undefined" || !archStyle) return;
  const root = document.documentElement;
  const isDark = root.classList.contains("dark");
  if (isDark && (archStyle === "cozy" || archStyle === "airy")) {
    root.setAttribute("data-arch-style", "linear");
    return;
  }
  root.setAttribute("data-arch-style", archStyle);
  if (archStyle === "cozy") {
    root.style.setProperty("--rs-canvas", "#FAF6EE");
    root.style.setProperty("--rs-surface", "#F3ECE0");
  } else if (archStyle === "airy") {
    root.style.setProperty("--rs-canvas", "#FFFFFF");
    root.style.setProperty("--rs-surface", "#F6F7F9");
  }
}

export async function fetchRemoteUiPrefs(): Promise<RemoteUiPrefsResponse | null> {
  try {
    const res = await fetch("/api/v1/workspace/ui-preferences", {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as RemoteUiPrefsResponse;
    return data && data.ok ? data : null;
  } catch {
    return null;
  }
}

export async function pushRemoteUiPrefs(payload: {
  preferences?: WorkspacePreferences;
  pinned_hubs?: PinnableHubId[];
  arch_style?: string;
}): Promise<RemoteUiPrefsResponse | null> {
  try {
    const res = await fetch("/api/v1/workspace/ui-preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as RemoteUiPrefsResponse;
    return data && data.ok ? data : null;
  } catch {
    return null;
  }
}
