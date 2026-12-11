/**
 * Evelyn embedded-gateway reload hook.
 *
 * Evelyn (the desktop app embedding this proxy) owns `config.json`: it
 * regenerates the file whenever the user edits providers, keys or custom
 * models in its own Settings UI, then POSTs here so the change takes effect
 * without restarting the proxy (and without respawning its Codex client).
 *
 * Loopback only: the handler refuses unless the proxy itself is bound to a
 * loopback hostname, so this route can never become a remote config-write
 * primitive on a publicly bound instance.
 */
import {
  adoptPersistedProviderIntoLiveConfig,
  readConfigAdmissionSnapshot,
  withConfigMutationLockSync,
} from "../config";
import { refreshConfigDerivedRegistries } from "../config/derived-registries";
import { clearGatherRoutedModelsInflight } from "../codex/catalog/provider-fetch";
import { clearModelCache } from "../codex/model-cache";
import { clearKeyCooldowns, forgetApiKeyRotationCursor } from "../providers/key-failover";
import { formatErrorResponse } from "../bridge";
import { isLoopbackHostname, jsonResponse, withCors, type RequestPolicyView } from "./auth-cors";
import type { OcxConfig } from "../types";

export function handleEvelynReload(req: Request, config: OcxConfig, policy: RequestPolicyView): Response {
  if (!isLoopbackHostname(config.hostname)) {
    return withCors(formatErrorResponse(404, "not_found", "Unknown endpoint"), req, policy);
  }
  const admitted = readConfigAdmissionSnapshot();
  if (admitted.kind !== "read" || admitted.diagnostics.source !== "file" || admitted.diagnostics.error !== null) {
    return withCors(formatErrorResponse(409, "conflict", "config.json is unavailable or invalid"), req, policy);
  }
  const disk = admitted.diagnostics.config;
  withConfigMutationLockSync(() => {
    for (const name of Object.keys(config.providers)) {
      if (!Object.hasOwn(disk.providers, name)) delete config.providers[name];
    }
    for (const [name, provider] of Object.entries(disk.providers)) {
      adoptPersistedProviderIntoLiveConfig(config, name, provider, disk);
    }
    config.defaultProvider = disk.defaultProvider;
  });
  refreshConfigDerivedRegistries(disk);
  clearGatherRoutedModelsInflight();
  for (const name of Object.keys(disk.providers)) {
    clearModelCache(name);
    clearKeyCooldowns(name);
    forgetApiKeyRotationCursor(name);
  }
  return jsonResponse({ ok: true, providers: Object.keys(disk.providers).length }, 200, req, policy);
}
