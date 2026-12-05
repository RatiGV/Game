import { APP_CONFIG } from "../config/app.js?v=20261205-1951";
import { ApiAdapter } from "./apiAdapter.js?v=20261205-1951";
import { seedLeaderboard, unseedLeaderboard } from "./devSeed.js?v=20261205-1951";
import { LeaderboardService, LocalStorageAdapter } from "./leaderboard.js?v=20261205-1951";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", ""]);
/**
 * Picks "api" or "local" storage from the config and an optional ?storage= override.
 * @param {{ search?: string, hostname?: string, configured?: string }} [options]
 */
export function resolveStorageMode({ search = "", hostname = "", configured = APP_CONFIG.leaderboardStorage } = {}) {
  const override = new URLSearchParams(search).get("storage");
  const mode = override === "api" || override === "local" ? override : configured;
  if (mode === "api" || mode === "local") return mode;
  return LOCAL_HOSTS.has(hostname) ? "local" : "api";
}
/**
 * Builds the leaderboard service for the app. Any adapter with the same four
 * async methods (getAll, add, remove, clear) can be passed in.
 * @param {{ search?: string, hostname?: string, adapter?: object }} [options]
 * @returns {Promise<LeaderboardService>}
 */
export async function initLeaderboard({
  search = globalThis.location ? globalThis.location.search : "",
  hostname = globalThis.location ? globalThis.location.hostname : "",
  adapter,
} = {}) {
  if (adapter) return new LeaderboardService(adapter);
  const mode = resolveStorageMode({ search, hostname });
  if (mode === "api") {
    return new LeaderboardService(new ApiAdapter({ url: APP_CONFIG.leaderboardApiUrl }));
  }
  const store = new LocalStorageAdapter({ key: APP_CONFIG.storageKey });
  const params = new URLSearchParams(search);
  try {
    if (params.get("resetLeaderboard") === "1") await store.clear();
    const seedParam = params.get("seed");
    if (seedParam === "0") {
      await unseedLeaderboard(store);
    } else if (seedParam === "1" || (seedParam === null && APP_CONFIG.devSeed)) {
      await seedLeaderboard(store);
    }
  } catch (error) {
    console.warn("[memorygame] Leaderboard dev setup failed.", error);
  }
  return new LeaderboardService(store);
}
