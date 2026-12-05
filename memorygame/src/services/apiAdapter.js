import { isValidEntry } from "./leaderboard.js?v=20261205-1951";
/**
 * Shared leaderboard stored on the server (api/leaderboard.php).
 * Implements the same adapter contract as LocalStorageAdapter. The server
 * assigns the entry id and createdAt, so add() returns the stored entry.
 */
export class ApiAdapter {
  #url;
  #fetch;
  #timeoutMs;
  /** @param {{ url: string, fetchImpl?: typeof fetch, timeoutMs?: number }} options */
  constructor({ url, fetchImpl = (...args) => globalThis.fetch(...args), timeoutMs = 8000 }) {
    this.#url = url;
    this.#fetch = fetchImpl;
    this.#timeoutMs = timeoutMs;
  }
  async getAll() {
    const data = await this.#request({ method: "GET" });
    return Array.isArray(data.entries) ? data.entries.filter(isValidEntry) : [];
  }
  async add(entry) {
    const data = await this.#request({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerName: entry.playerName, completionTimeMs: entry.completionTimeMs }),
    });
    if (!isValidEntry(data.entry)) throw new Error("Leaderboard API returned an invalid entry.");
    return data.entry;
  }
  async remove() {
    throw new Error("Removing entries is not supported by the leaderboard API.");
  }
  async clear() {
    throw new Error("Clearing is not supported by the leaderboard API.");
  }
  async #request(init) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), this.#timeoutMs) : null;
    try {
      const response = await this.#fetch(this.#url, { ...init, cache: "no-store", signal: controller ? controller.signal : undefined });
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      if (!response.ok || data === null || typeof data !== "object") {
        const reason = data && data.error ? data.error : `HTTP ${response.status}`;
        throw new Error(`Leaderboard API request failed: ${reason}`);
      }
      return data;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
