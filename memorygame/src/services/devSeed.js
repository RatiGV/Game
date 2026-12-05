/**
 * Mock leaderboard entries used to test the Top 10 + contextual-window logic.
 * Ids are fixed ("seed-XX") so seeding is idempotent and easy to remove.
 * Times are spread between ~18s and ~58s so a real run can land anywhere.
 * seed-07 and seed-08 share a time to exercise the createdAt tie-breaker.
 */
const BASE_CREATED_AT = Date.UTC(2026, 0, 1, 12, 0, 0);
const MOCK_RUNS = [
  ["ნინო", 18420],
  ["Giorgi", 21350],
  ["ლუკა", 23980],
  ["Mariam", 26110],
  ["ანა", 28740],
  ["Data", 30500],
  ["თამარი", 32990],
  ["Saba", 32990],
  ["ელენე", 35270],
  ["Nika", 37800],
  ["ბარბარე", 39640],
  ["Sandro", 41930],
  ["ქეთი", 44210],
  ["Levani", 46580],
  ["მარიამი", 49020],
  ["Irakli", 51760],
  ["სოფო", 54390],
  ["Tornike", 57880],
];
export const SEED_ID_PREFIX = "seed-";
/** @returns {import("./leaderboard.js?v=20261205-1951").LeaderboardEntry[]} */
export function createMockEntries() {
  return MOCK_RUNS.map(([playerName, completionTimeMs], idx) => ({
    id: `${SEED_ID_PREFIX}${String(idx + 1).padStart(2, "0")}`,
    playerName,
    completionTimeMs,
    createdAt: BASE_CREATED_AT + idx * 60000,
  }));
}
/** Adds any mock entries that are not stored yet. */
export async function seedLeaderboard(adapter) {
  const existing = new Set((await adapter.getAll()).map((entry) => entry.id));
  for (const entry of createMockEntries()) {
    if (!existing.has(entry.id)) await adapter.add(entry);
  }
}
/** Removes all mock entries, keeping real runs. */
export async function unseedLeaderboard(adapter) {
  const ids = (await adapter.getAll()).filter((e) => e.id.startsWith(SEED_ID_PREFIX)).map((e) => e.id);
  if (ids.length > 0) await adapter.remove(ids);
}
