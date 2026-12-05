import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ApiAdapter } from "../src/services/apiAdapter.js";
import { resolveStorageMode } from "../src/services/index.js";
import { LeaderboardService } from "../src/services/leaderboard.js";
function fakeFetch(handler) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    const { status = 200, body } = await handler(url, init);
    return { ok: status >= 200 && status < 300, status, json: async () => (typeof body === "string" ? JSON.parse(body) : body) };
  };
  return { impl, calls };
}
describe("resolveStorageMode", () => {
  it("auto uses the server on a real domain and local storage on localhost", () => {
    assert.equal(resolveStorageMode({ hostname: "smartacademy.ge", configured: "auto" }), "api");
    assert.equal(resolveStorageMode({ hostname: "localhost", configured: "auto" }), "local");
    assert.equal(resolveStorageMode({ hostname: "127.0.0.1", configured: "auto" }), "local");
  });
  it("?storage= overrides the config", () => {
    assert.equal(resolveStorageMode({ search: "?storage=api", hostname: "localhost", configured: "auto" }), "api");
    assert.equal(resolveStorageMode({ search: "?storage=local", hostname: "smartacademy.ge", configured: "auto" }), "local");
    assert.equal(resolveStorageMode({ search: "?storage=bogus", hostname: "smartacademy.ge", configured: "auto" }), "api");
  });
});
describe("ApiAdapter", () => {
  it("loads entries from the server and drops malformed ones", async () => {
    const { impl, calls } = fakeFetch(() => ({
      body: { entries: [{ id: "a", playerName: "ნინო", completionTimeMs: 30000, createdAt: 1 }, { id: 5 }] },
    }));
    const adapter = new ApiAdapter({ url: "api/leaderboard.php", fetchImpl: impl });
    const entries = await adapter.getAll();
    assert.equal(entries.length, 1);
    assert.equal(calls[0].init.method, "GET");
    assert.equal(calls[0].init.cache, "no-store");
  });
  it("posts only name and time and returns the server-assigned entry", async () => {
    const stored = { id: "srv-1", playerName: "Giorgi", completionTimeMs: 41000, createdAt: 99 };
    const { impl, calls } = fakeFetch(() => ({ status: 201, body: { entry: stored } }));
    const service = new LeaderboardService(new ApiAdapter({ url: "x", fetchImpl: impl }));
    const entry = await service.submit({ playerName: "Giorgi", completionTimeMs: 41000 });
    assert.deepEqual(entry, stored);
    assert.deepEqual(JSON.parse(calls[0].init.body), { playerName: "Giorgi", completionTimeMs: 41000 });
  });
  it("rejects on server errors so the UI can show a message", async () => {
    const { impl } = fakeFetch(() => ({ status: 500, body: { error: "storage_unavailable" } }));
    const adapter = new ApiAdapter({ url: "x", fetchImpl: impl });
    await assert.rejects(adapter.getAll(), /storage_unavailable/);
    await assert.rejects(adapter.add({ playerName: "A", completionTimeMs: 2000 }), /storage_unavailable/);
  });
  it("rejects when the server does not return JSON (e.g. an HTML 404 page)", async () => {
    const impl = async () => ({ ok: false, status: 404, json: async () => { throw new SyntaxError("bad"); } });
    await assert.rejects(new ApiAdapter({ url: "x", fetchImpl: impl }).getAll(), /HTTP 404/);
  });
});
