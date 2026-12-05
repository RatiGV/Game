/**
 * App-level configuration.
 *
 * devSeed: when true, 18 mock leaderboard entries are merged into storage so
 * the Top 10 + contextual-window logic can be tested right away.
 * It can also be toggled per visit with a URL parameter:
 *   ?seed=1   add the mock entries
 *   ?seed=0   remove the mock entries
 *   ?resetLeaderboard=1   wipe all stored entries first
 */
export const APP_CONFIG = Object.freeze({
  devSeed: false,
  storageKey: "memorygame.leaderboard.v1",
});
