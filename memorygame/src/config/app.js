/**
 * App-level configuration.
 *
 * leaderboardStorage:
 *   "auto"  shared server leaderboard (api/leaderboard.php) on a real domain,
 *           browser localStorage on localhost / 127.0.0.1
 *   "api"   always use the server leaderboard
 *   "local" always use this browser's localStorage
 * Override per visit with ?storage=api or ?storage=local.
 *
 * devSeed: when true, 18 mock entries are merged into the LOCAL leaderboard
 * so the Top 10 + contextual-window logic can be tested right away.
 * URL parameters (local storage only):
 *   ?seed=1   add the mock entries
 *   ?seed=0   remove the mock entries
 *   ?resetLeaderboard=1   wipe all stored entries first
 */
export const APP_CONFIG = Object.freeze({
  leaderboardStorage: "auto",
  leaderboardApiUrl: "api/leaderboard.php",
  devSeed: false,
  storageKey: "memorygame.leaderboard.v1",
});
