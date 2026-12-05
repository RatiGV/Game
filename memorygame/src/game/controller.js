import { GAME_DURATION_MS, MISMATCH_DELAY_MS } from "./constants.js?v=20261205-1951";
import { createDeck } from "./deck.js?v=20261205-1951";
import { normalizePlayerName } from "./playerName.js?v=20261205-1951";
export const GameStatus = Object.freeze({
  IDLE: "idle",
  PLAYING: "playing",
  WON: "won",
  LOST: "lost",
});
const defaultNow = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
/**
 * Game state machine: idle -> playing -> won | lost.
 *
 * The controller is DOM-free. Time, timers and randomness are injectable so
 * the whole lifecycle can be unit tested with a fake clock.
 *
 * Listeners receive `(state, event)` where event.type is one of:
 * start | flip | match | mismatch | unflip | won | lost | reset
 */
export class GameController {
  #listeners = new Set();
  #faceUp = [];
  #mismatchTimer = null;
  #manifest;
  #now;
  #setTimer;
  #clearTimer;
  #random;
  #durationMs;
  #mismatchDelayMs;
  #totalPairs;
  /**
   * @param {{
   *   manifest: import("./deck.js?v=20261205-1951").CardDefinition[],
   *   now?: () => number,
   *   setTimer?: (fn: () => void, ms: number) => unknown,
   *   clearTimer?: (id: unknown) => void,
   *   random?: () => number,
   *   durationMs?: number,
   *   mismatchDelayMs?: number,
   * }} options
   */
  constructor({
    manifest,
    now = defaultNow,
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = (id) => clearTimeout(id),
    random = Math.random,
    durationMs = GAME_DURATION_MS,
    mismatchDelayMs = MISMATCH_DELAY_MS,
  }) {
    if (!Array.isArray(manifest) || manifest.length === 0) {
      throw new TypeError("GameController needs a non-empty card manifest.");
    }
    this.#manifest = manifest;
    this.#now = now;
    this.#setTimer = setTimer;
    this.#clearTimer = clearTimer;
    this.#random = random;
    this.#durationMs = durationMs;
    this.#mismatchDelayMs = mismatchDelayMs;
    this.#totalPairs = new Set(manifest.map((card) => card.pairId)).size;
    this.state = this.#initialState("");
  }
  get durationMs() {
    return this.#durationMs;
  }
  /** Current state. Treat it as read-only outside the controller. */
  getState() {
    return this.state;
  }
  /** @param {(state: object, event: { type: string, cardIds?: string[] }) => void} listener */
  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }
  /**
   * Validates the name, shuffles a fresh deck and starts the countdown.
   * @param {string} rawName
   * @returns {{ ok: boolean, error: string | null }}
   */
  start(rawName) {
    const { valid, name, error } = normalizePlayerName(rawName);
    if (!valid) return { ok: false, error };
    this.#cancelMismatch();
    this.#faceUp = [];
    this.state = {
      ...this.#initialState(name),
      status: GameStatus.PLAYING,
      cards: createDeck(this.#manifest, this.#random),
      startTime: this.#now(),
    };
    this.#emit({ type: "start" });
    return { ok: true, error: null };
  }
  /**
   * Flips a face-down card. Ignored while two cards are being checked, after
   * the game has ended, or for cards that are already face-up / matched.
   * @param {string} instanceId
   * @returns {boolean} true when the click changed the board
   */
  flip(instanceId) {
    const state = this.state;
    if (state.status !== GameStatus.PLAYING || state.isChecking) return false;
    if (this.#elapsed() >= this.#durationMs) {
      this.#lose();
      return false;
    }
    const card = state.cards.find((c) => c.instanceId === instanceId);
    if (!card || card.isFlipped || card.isMatched) return false;
    card.isFlipped = true;
    this.#faceUp.push(card);
    if (this.#faceUp.length < 2) {
      this.#emit({ type: "flip", cardIds: [card.instanceId] });
      return true;
    }
    const [a, b] = this.#faceUp;
    this.#faceUp = [];
    const cardIds = [a.instanceId, b.instanceId];
    if (a.pairId === b.pairId) {
      a.isMatched = true;
      b.isMatched = true;
      state.matchedPairs += 1;
      this.#emit({ type: "match", cardIds });
      if (state.matchedPairs === this.#totalPairs) this.#win();
      return true;
    }
    state.isChecking = true;
    this.#emit({ type: "mismatch", cardIds });
    this.#mismatchTimer = this.#setTimer(() => {
      this.#mismatchTimer = null;
      if (this.state !== state || state.status !== GameStatus.PLAYING) return;
      a.isFlipped = false;
      b.isFlipped = false;
      state.isChecking = false;
      this.#emit({ type: "unflip", cardIds });
    }, this.#mismatchDelayMs);
    return true;
  }
  /**
   * Recomputes the remaining time from the clock (drift-free) and ends the
   * game when it reaches zero. Call it every animation frame.
   * @returns {number} remaining milliseconds
   */
  tick() {
    const state = this.state;
    if (state.status !== GameStatus.PLAYING) return state.remainingMs;
    state.remainingMs = Math.max(0, this.#durationMs - this.#elapsed());
    if (state.remainingMs <= 0) this.#lose();
    return state.remainingMs;
  }
  /** Back to the start screen, keeping the player's name. */
  reset() {
    this.#cancelMismatch();
    this.#faceUp = [];
    this.state = this.#initialState(this.state.playerName);
    this.#emit({ type: "reset" });
  }
  #initialState(playerName) {
    return {
      status: GameStatus.IDLE,
      playerName,
      cards: [],
      matchedPairs: 0,
      totalPairs: this.#totalPairs,
      isChecking: false,
      startTime: 0,
      remainingMs: this.#durationMs,
      completionTimeMs: null,
    };
  }
  #elapsed() {
    return this.#now() - this.state.startTime;
  }
  #win() {
    const elapsed = this.#elapsed();
    this.#cancelMismatch();
    const state = this.state;
    state.completionTimeMs = Math.min(this.#durationMs, Math.max(0, Math.round(elapsed)));
    state.remainingMs = Math.max(0, this.#durationMs - elapsed);
    state.isChecking = true;
    state.status = GameStatus.WON;
    this.#emit({ type: "won" });
  }
  #lose() {
    this.#cancelMismatch();
    this.#faceUp = [];
    const state = this.state;
    state.remainingMs = 0;
    state.isChecking = true;
    state.status = GameStatus.LOST;
    this.#emit({ type: "lost" });
  }
  #cancelMismatch() {
    if (this.#mismatchTimer !== null) {
      this.#clearTimer(this.#mismatchTimer);
      this.#mismatchTimer = null;
    }
  }
  #emit(event) {
    for (const listener of this.#listeners) listener(this.state, event);
  }
}
