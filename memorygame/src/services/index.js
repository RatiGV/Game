import { APP_CONFIG } from "../config/app.js";
import { seedLeaderboard, unseedLeaderboard } from "./devSeed.js";
import { LeaderboardService, LocalStorageAdapter } from "./leaderboard.js";
/**
 * Builds the leaderboard service for the app. To move to a backend, create an
 * adapter with the same four async methods and pass it in here.
 * @param {{ search?: string, adapter?: object }} [options]
 * @returns {Promise<LeaderboardService>}
 */
export async function initLeaderboard({ search = globalThis.location ? globalThis.location.search : "", adapter } = {}) {
  const store = adapter || new LocalStorageAdapter({ key: APP_CONFIG.storageKey });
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
