/**
 * @typedef {{ id: string, playerName: string, completionTimeMs: number, createdAt: number }} LeaderboardEntry
 * @typedef {LeaderboardEntry & { rank: number, isCurrentUser: boolean }} RankedEntry
 * @typedef {{ topTen: RankedEntry[], showSeparator: boolean, aroundUser: RankedEntry[], userRank: number | null }} LeaderboardView
 *
 * Storage adapter contract (swap LocalStorageAdapter for an API-backed one
 * later without touching UI code):
 *   getAll(): Promise<LeaderboardEntry[]>
 *   add(entry): Promise<LeaderboardEntry>
 *   remove(ids: string[]): Promise<void>
 *   clear(): Promise<void>
 */
/** Fastest time first; earlier submission wins exact ties; id keeps it deterministic. */
export function compareEntries(a, b) {
  return (
    a.completionTimeMs - b.completionTimeMs ||
    a.createdAt - b.createdAt ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}
/** @param {LeaderboardEntry[]} entries */
export function sortEntries(entries) {
  return entries.slice().sort(compareEntries);
}
/**
 * Top 10 plus a contextual window of 2 above / 2 below the current run,
 * de-duplicated against the Top 10. A separator is only shown when there is
 * a real gap between #10 and the start of the window.
 * @param {LeaderboardEntry[]} sortedEntries
 * @param {string | null} currentEntryId
 * @returns {LeaderboardView}
 */
export function buildLeaderboardView(sortedEntries, currentEntryId) {
  const ranked = sortedEntries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    isCurrentUser: currentEntryId != null && entry.id === currentEntryId,
  }));
  const topTen = ranked.slice(0, 10);
  const userIndex = ranked.findIndex((e) => e.isCurrentUser);
  const userRank = userIndex === -1 ? null : userIndex + 1;
  if (userIndex === -1 || userIndex < 10) {
    return { topTen, showSeparator: false, aroundUser: [], userRank };
  }
  const windowStart = Math.max(10, userIndex - 2);
  const windowEnd = Math.min(ranked.length - 1, userIndex + 2);
  const aroundUser = ranked.slice(windowStart, windowEnd + 1);
  const showSeparator = windowStart > 10;
  return { topTen, showSeparator, aroundUser, userRank };
}
/** @param {unknown} value */
export function isValidEntry(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.playerName === "string" &&
    Number.isFinite(value.completionTimeMs) &&
    Number.isFinite(value.createdAt)
  );
}
function createMemoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}
/** localStorage when usable (it throws in some private modes), else in-memory. */
export function getSafeLocalStorage() {
  try {
    const storage = globalThis.localStorage;
    const probe = "__memorygame_probe__";
    storage.setItem(probe, probe);
    storage.removeItem(probe);
    return storage;
  } catch {
    console.warn("[memorygame] localStorage is unavailable, scores will only last for this visit.");
    return createMemoryStorage();
  }
}
/** Default adapter: browser localStorage (or any Storage-like object). */
export class LocalStorageAdapter {
  #storage;
  #key;
  /** @param {{ storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">, key?: string }} [options] */
  constructor({ storage = getSafeLocalStorage(), key = "memorygame.leaderboard.v1" } = {}) {
    this.#storage = storage;
    this.#key = key;
  }
  async getAll() {
    return this.#read();
  }
  async add(entry) {
    const entries = this.#read();
    entries.push(entry);
    this.#write(entries);
    return entry;
  }
  async remove(ids) {
    const drop = new Set(ids);
    this.#write(this.#read().filter((entry) => !drop.has(entry.id)));
  }
  async clear() {
    this.#storage.removeItem(this.#key);
  }
  #read() {
    try {
      const raw = this.#storage.getItem(this.#key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(isValidEntry) : [];
    } catch (error) {
      console.warn("[memorygame] Could not read the leaderboard, starting empty.", error);
      return [];
    }
  }
  #write(entries) {
    this.#storage.setItem(this.#key, JSON.stringify(entries));
  }
}
function defaultCreateId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
/** UI-facing leaderboard API. Only talks to the adapter interface. */
export class LeaderboardService {
  #adapter;
  #now;
  #createId;
  /**
   * @param {{ getAll: Function, add: Function, remove: Function, clear: Function }} adapter
   * @param {{ now?: () => number, createId?: () => string }} [options]
   */
  constructor(adapter, { now = () => Date.now(), createId = defaultCreateId } = {}) {
    this.#adapter = adapter;
    this.#now = now;
    this.#createId = createId;
  }
  get adapter() {
    return this.#adapter;
  }
  /**
   * Stores a finished run. Each run gets its own id, so a player can hold
   * several entries and beat their own record.
   * @param {{ playerName: string, completionTimeMs: number }} run
   * @returns {Promise<LeaderboardEntry>}
   */
  async submit({ playerName, completionTimeMs }) {
    const entry = {
      id: this.#createId(),
      playerName,
      completionTimeMs: Math.round(completionTimeMs),
      createdAt: this.#now(),
    };
    return this.#adapter.add(entry);
  }
  async getSortedEntries() {
    return sortEntries(await this.#adapter.getAll());
  }
  /** @param {string | null} [currentEntryId] */
  async getView(currentEntryId = null) {
    return buildLeaderboardView(await this.getSortedEntries(), currentEntryId);
  }
}
