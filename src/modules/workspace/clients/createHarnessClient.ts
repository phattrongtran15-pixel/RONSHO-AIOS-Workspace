import type { HarnessClient, HarnessMode } from "../contracts/harness";
import { resolveHarnessBaseUrl, resolveHarnessMode } from "../contracts/harness";
import { HttpHarnessClient } from "./httpHarnessClient";
import { MockHarnessClient } from "./mockHarnessClient";

export interface HarnessEnvironmentConfig {
  mode: HarnessMode;
  rawBaseUrl: string;
  resolvedBaseUrl: string;
}

export function getHarnessEnvironmentConfig(): HarnessEnvironmentConfig {
  const rawMode = import.meta.env.VITE_HARNESS_MODE as string | undefined;
  const rawBaseUrl = (import.meta.env.VITE_HARNESS_BASE_URL as string | undefined) ?? "";
  return {
    mode: resolveHarnessMode(rawMode),
    rawBaseUrl,
    resolvedBaseUrl: resolveHarnessBaseUrl(rawBaseUrl),
  };
}

export function createHarnessClient(
  override?: Partial<Pick<HarnessEnvironmentConfig, "mode" | "rawBaseUrl">>
): HarnessClient {
  const env = getHarnessEnvironmentConfig();
  const mode = override?.mode ?? env.mode;
  const rawBaseUrl = override?.rawBaseUrl ?? env.rawBaseUrl;

  if (mode === "live") {
    return new HttpHarnessClient(rawBaseUrl);
  }

  return new MockHarnessClient({ baseUrl: rawBaseUrl });
}
