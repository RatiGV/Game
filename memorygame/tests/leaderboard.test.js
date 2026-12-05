import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createMockEntries, seedLeaderboard, unseedLeaderboard } from "../src/services/devSeed.js";
import { buildLeaderboardView, LeaderboardService, LocalStorageAdapter, sortEntries } from "../src/services/leaderboard.js";
/** n entries with strictly increasing times; ids "e1".."en" so rank N == "eN". */
function makeSorted(n) {
  return Array.from({ length: n }, (_, i) => ({
    id: `e${i + 1}`,
    playerName: `Player ${i + 1}`,
    completionTimeMs: 10000 + i * 1000,
    createdAt: 1000 + i,
  }));
}
const ranks = (rows) => rows.map((r) => r.rank);
function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}
describe("sortEntries", () => {
  it("sorts by time ascending and breaks ties by createdAt", () => {
    const sorted = sortEntries([
      { id: "c", playerName: "C", completionTimeMs: 30000, createdAt: 5 },
      { id: "b", playerName: "B", completionTimeMs: 20000, createdAt: 9 },
      { id: "a", playerName: "A", completionTimeMs: 20000, createdAt: 3 },
    ]);
    assert.deepEqual(sorted.map((e) => e.id), ["a", "b", "c"]);
  });
});
describe("buildLeaderboardView", () => {
  const entries = makeSorted(30);
  it("rank #1: top 10 only, user highlighted", () => {
    const view = buildLeaderboardView(entries, "e1");
    assert.deepEqual(ranks(view.topTen), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(view.topTen[0].isCurrentUser, true);
    assert.equal(view.topTen.filter((r) => r.isCurrentUser).length, 1);
    assert.equal(view.showSeparator, false);
    assert.deepEqual(view.aroundUser, []);
    assert.equal(view.userRank, 1);
  });
  it("rank #10: top 10 only, user is the last row", () => {
    const view = buildLeaderboardView(entries, "e10");
    assert.deepEqual(ranks(view.topTen), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(view.topTen[9].isCurrentUser, true);
    assert.equal(view.showSeparator, false);
    assert.deepEqual(view.aroundUser, []);
    assert.equal(view.userRank, 10);
  });
  it("rank #11: appends #11-#13 with no separator and no duplicates", () => {
    const view = buildLeaderboardView(entries, "e11");
    assert.deepEqual(ranks(view.topTen), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(view.showSeparator, false);
    assert.deepEqual(ranks(view.aroundUser), [11, 12, 13]);
    assert.equal(view.aroundUser[0].isCurrentUser, true);
    assert.equal(view.userRank, 11);
  });
  it("rank #12: appends #11-#14 with no separator and no duplicates", () => {
    const view = buildLeaderboardView(entries, "e12");
    assert.equal(view.showSeparator, false);
    assert.deepEqual(ranks(view.aroundUser), [11, 12, 13, 14]);
    assert.equal(view.aroundUser[1].isCurrentUser, true);
  });
  it("rank #13: full 5-row window #11-#15, contiguous with #10", () => {
    const view = buildLeaderboardView(entries, "e13");
    assert.deepEqual(ranks(view.aroundUser), [11, 12, 13, 14, 15]);
    assert.equal(view.aroundUser[2].isCurrentUser, true);
    assert.equal(view.showSeparator, false);
  });
  it("rank #14 and below: separator, then rank-2 .. rank+2", () => {
    const view = buildLeaderboardView(entries, "e20");
    assert.deepEqual(ranks(view.topTen), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(view.showSeparator, true);
    assert.deepEqual(ranks(view.aroundUser), [18, 19, 20, 21, 22]);
    assert.equal(view.aroundUser[2].isCurrentUser, true);
  });
  it("second-to-last place: only one row below the user", () => {
    const view = buildLeaderboardView(entries, "e29");
    assert.equal(view.showSeparator, true);
    assert.deepEqual(ranks(view.aroundUser), [27, 28, 29, 30]);
    assert.equal(view.aroundUser[2].isCurrentUser, true);
  });
  it("last place: no rows below the user, no placeholders", () => {
    const view = buildLeaderboardView(entries, "e30");
    assert.equal(view.showSeparator, true);
    assert.deepEqual(ranks(view.aroundUser), [28, 29, 30]);
    assert.equal(view.aroundUser.at(-1).isCurrentUser, true);
  });
  it("last place right after the top 10 (11 entries total)", () => {
    const view = buildLeaderboardView(makeSorted(11), "e11");
    assert.equal(view.showSeparator, false);
    assert.deepEqual(ranks(view.aroundUser), [11]);
  });
  it("timeout / no current entry: top 10 only, nobody highlighted", () => {
    const view = buildLeaderboardView(entries, null);
    assert.equal(view.topTen.length, 10);
    assert.equal(view.topTen.some((r) => r.isCurrentUser), false);
    assert.equal(view.showSeparator, false);
    assert.deepEqual(view.aroundUser, []);
    assert.equal(view.userRank, null);
  });
  it("fewer than 10 entries renders what exists", () => {
    const view = buildLeaderboardView(makeSorted(3), "e3");
    assert.deepEqual(ranks(view.topTen), [1, 2, 3]);
    assert.equal(view.userRank, 3);
  });
});
describe("LeaderboardService + LocalStorageAdapter", () => {
  it("stores repeat runs by the same player as separate entries", async () => {
    let id = 0;
    let clock = 100;
    const service = new LeaderboardService(new LocalStorageAdapter({ storage: memoryStorage() }), {
      createId: () => `run-${++id}`,
      now: () => clock++,
    });
    await service.submit({ playerName: "Nino", completionTimeMs: 40000 });
    const best = await service.submit({ playerName: "Nino", completionTimeMs: 31000 });
    const view = await service.getView(best.id);
    assert.equal(view.topTen.length, 2);
    assert.equal(view.userRank, 1);
    assert.deepEqual(view.topTen.map((r) => r.playerName), ["Nino", "Nino"]);
  });
  it("ignores corrupt storage instead of crashing", async () => {
    const storage = memoryStorage();
    storage.setItem("k", "{not json");
    const original = console.warn;
    console.warn = () => {};
    try {
      const adapter = new LocalStorageAdapter({ storage, key: "k" });
      assert.deepEqual(await adapter.getAll(), []);
    } finally {
      console.warn = original;
    }
  });
  it("dev seed adds 15+ entries idempotently and can be removed", async () => {
    const adapter = new LocalStorageAdapter({ storage: memoryStorage() });
    await adapter.add({ id: "real", playerName: "Me", completionTimeMs: 1, createdAt: 1 });
    await seedLeaderboard(adapter);
    await seedLeaderboard(adapter);
    const count = createMockEntries().length;
    assert.ok(count >= 15);
    assert.equal((await adapter.getAll()).length, count + 1);
    await unseedLeaderboard(adapter);
    assert.deepEqual((await adapter.getAll()).map((e) => e.id), ["real"]);
  });
});
