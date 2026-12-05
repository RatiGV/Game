import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { CARD_MANIFEST } from "../src/config/cards.js";
import { PAIR_COUNT } from "../src/game/constants.js";
import { GameController, GameStatus } from "../src/game/controller.js";
import { createDeck, validateManifest } from "../src/game/deck.js";
import { normalizePlayerName } from "../src/game/playerName.js";
import { shuffle } from "../src/game/shuffle.js";
import { formatCountdown, formatSeconds } from "../src/utils/format.js";
/** Fake clock + manual timer queue so tests control time precisely. */
function createHarness() {
  let time = 1000;
  let nextId = 1;
  const timers = new Map();
  const events = [];
  const controller = new GameController({
    manifest: CARD_MANIFEST,
    now: () => time,
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.set(id, { fn, at: time + ms });
      return id;
    },
    clearTimer: (id) => timers.delete(id),
  });
  controller.subscribe((state, event) => events.push(event.type));
  const advance = (ms) => {
    time += ms;
    for (const [id, timer] of [...timers]) {
      if (timer.at <= time) {
        timers.delete(id);
        timer.fn();
      }
    }
    controller.tick();
  };
  const jump = (ms) => {
    time += ms;
  };
  return { controller, events, advance, jump, timers };
}
function pairsOf(state) {
  const byPair = new Map();
  for (const card of state.cards) {
    if (!byPair.has(card.pairId)) byPair.set(card.pairId, []);
    byPair.get(card.pairId).push(card.instanceId);
  }
  return [...byPair.values()];
}
function mismatchedPair(state) {
  const [a] = state.cards;
  const b = state.cards.find((c) => c.pairId !== a.pairId);
  return [a.instanceId, b.instanceId];
}
describe("player name", () => {
  it("blocks empty and whitespace-only names", () => {
    assert.equal(normalizePlayerName("").valid, false);
    assert.equal(normalizePlayerName("    ").valid, false);
    assert.equal(normalizePlayerName(undefined).valid, false);
  });
  it("trims and enforces 1-24 characters", () => {
    assert.deepEqual(normalizePlayerName("  ნინო  "), { valid: true, name: "ნინო", error: null });
    assert.equal(normalizePlayerName("a".repeat(24)).valid, true);
    assert.equal(normalizePlayerName("a".repeat(25)).valid, false);
  });
});
describe("deck", () => {
  it("manifest has exactly PAIR_COUNT (8) unique pairs", () => {
    assert.equal(CARD_MANIFEST.length, PAIR_COUNT);
    assert.equal(validateManifest(CARD_MANIFEST, { warn: () => assert.fail("unexpected warning") }), true);
  });
  it("warns when the manifest is not PAIR_COUNT unique pairs", () => {
    const warnings = [];
    const logger = { warn: (msg) => warnings.push(msg) };
    assert.equal(validateManifest(CARD_MANIFEST.slice(0, PAIR_COUNT - 1), logger), false);
    assert.equal(validateManifest([...CARD_MANIFEST.slice(0, PAIR_COUNT - 1), CARD_MANIFEST[0]], logger), false);
    assert.equal(warnings.length, 2);
  });
  it("creates 2 x PAIR_COUNT face-down instances, two per pair, unique ids", () => {
    const deck = createDeck(CARD_MANIFEST);
    assert.equal(deck.length, PAIR_COUNT * 2);
    assert.equal(new Set(deck.map((c) => c.instanceId)).size, PAIR_COUNT * 2);
    for (const def of CARD_MANIFEST) {
      assert.equal(deck.filter((c) => c.pairId === def.pairId).length, 2);
    }
    assert.ok(deck.every((c) => !c.isFlipped && !c.isMatched));
  });
  it("shuffle keeps every item and does not mutate the input", () => {
    const input = Array.from({ length: 24 }, (_, i) => i);
    const output = shuffle(input);
    assert.deepEqual(input, Array.from({ length: 24 }, (_, i) => i));
    assert.deepEqual([...output].sort((a, b) => a - b), input);
  });
});
describe("GameController", () => {
  let h;
  beforeEach(() => {
    h = createHarness();
  });
  it("refuses to start with a blank name and stays idle", () => {
    const result = h.controller.start("   ");
    assert.equal(result.ok, false);
    assert.equal(h.controller.getState().status, GameStatus.IDLE);
  });
  it("start shuffles 2 x PAIR_COUNT cards and enters playing", () => {
    assert.equal(h.controller.start(" Nino ").ok, true);
    const state = h.controller.getState();
    assert.equal(state.status, GameStatus.PLAYING);
    assert.equal(state.playerName, "Nino");
    assert.equal(state.cards.length, PAIR_COUNT * 2);
    assert.equal(state.remainingMs, 60000);
  });
  it("a matching pair stays face-up and unlocks immediately", () => {
    h.controller.start("Nino");
    const [[a, b]] = pairsOf(h.controller.getState());
    h.controller.flip(a);
    h.controller.flip(b);
    const state = h.controller.getState();
    assert.equal(state.matchedPairs, 1);
    assert.equal(state.isChecking, false);
    assert.ok(state.cards.filter((c) => c.pairId === state.cards.find((x) => x.instanceId === a).pairId).every((c) => c.isMatched));
  });
  it("a mismatch locks the board for 750ms then flips both back", () => {
    h.controller.start("Nino");
    const [a, b] = mismatchedPair(h.controller.getState());
    h.controller.flip(a);
    h.controller.flip(b);
    assert.equal(h.controller.getState().isChecking, true);
    h.advance(749);
    assert.equal(h.controller.getState().isChecking, true);
    h.advance(1);
    const state = h.controller.getState();
    assert.equal(state.isChecking, false);
    assert.ok(state.cards.every((c) => !c.isFlipped));
  });
  it("rapid clicks on 3+ cards never flip a third card during the lock", () => {
    h.controller.start("Nino");
    const state = h.controller.getState();
    const [a, b] = mismatchedPair(state);
    const others = state.cards.filter((c) => c.instanceId !== a && c.instanceId !== b).map((c) => c.instanceId);
    h.controller.flip(a);
    h.controller.flip(b);
    for (const id of others) assert.equal(h.controller.flip(id), false);
    assert.equal(state.cards.filter((c) => c.isFlipped).length, 2);
  });
  it("clicking the same, already flipped or matched card does nothing", () => {
    h.controller.start("Nino");
    const [[a, b]] = pairsOf(h.controller.getState());
    assert.equal(h.controller.flip(a), true);
    assert.equal(h.controller.flip(a), false);
    h.controller.flip(b);
    assert.equal(h.controller.flip(a), false);
    assert.equal(h.controller.flip(b), false);
    assert.equal(h.controller.getState().matchedPairs, 1);
  });
  it("matching the last pair at 59.9s wins and freezes the timer", () => {
    h.controller.start("Nino");
    const pairs = pairsOf(h.controller.getState());
    for (const [a, b] of pairs.slice(0, -1)) {
      h.controller.flip(a);
      h.controller.flip(b);
    }
    h.advance(59900);
    assert.equal(h.controller.getState().status, GameStatus.PLAYING);
    const [a, b] = pairs.at(-1);
    h.controller.flip(a);
    h.controller.flip(b);
    const state = h.controller.getState();
    assert.equal(state.status, GameStatus.WON);
    assert.equal(state.completionTimeMs, 59900);
    const frozen = state.remainingMs;
    h.advance(5000);
    assert.equal(h.controller.getState().remainingMs, frozen);
    assert.equal(h.controller.getState().status, GameStatus.WON);
    assert.equal(h.events.filter((e) => e === "won").length, 1);
  });
  it("times out at 60s: lost, board locked, no further flips", () => {
    h.controller.start("Nino");
    const [[a, b]] = pairsOf(h.controller.getState());
    h.controller.flip(a);
    h.advance(60000);
    const state = h.controller.getState();
    assert.equal(state.status, GameStatus.LOST);
    assert.equal(state.remainingMs, 0);
    assert.equal(h.controller.flip(b), false);
    assert.equal(h.events.filter((e) => e === "lost").length, 1);
    assert.ok(!h.events.includes("won"));
  });
  it("a click after time ran out (before the next frame) counts as a loss", () => {
    h.controller.start("Nino");
    const [[a]] = pairsOf(h.controller.getState());
    h.jump(60000);
    assert.equal(h.controller.getState().status, GameStatus.PLAYING);
    assert.equal(h.controller.flip(a), false);
    assert.equal(h.controller.getState().status, GameStatus.LOST);
    assert.ok(h.controller.getState().cards.every((c) => !c.isFlipped));
  });
  it("timeout during a mismatch lock cancels the pending unflip", () => {
    h.controller.start("Nino");
    h.advance(59500);
    const [a, b] = mismatchedPair(h.controller.getState());
    h.controller.flip(a);
    h.controller.flip(b);
    h.advance(500);
    assert.equal(h.controller.getState().status, GameStatus.LOST);
    assert.equal(h.timers.size, 0);
    assert.ok(!h.events.includes("unflip"));
  });
  it("tick is drift-free: remaining time comes from the clock", () => {
    h.controller.start("Nino");
    h.advance(12345);
    assert.equal(h.controller.getState().remainingMs, 60000 - 12345);
  });
  it("reset returns to idle and keeps the player name", () => {
    h.controller.start("Nino");
    h.controller.reset();
    const state = h.controller.getState();
    assert.equal(state.status, GameStatus.IDLE);
    assert.equal(state.playerName, "Nino");
  });
});
describe("format", () => {
  it("formats finish time with one decimal and the countdown in whole seconds", () => {
    assert.equal(formatSeconds(34200), "34.2");
    assert.equal(formatCountdown(60000), "60 წმ");
    assert.equal(formatCountdown(59001), "60 წმ");
    assert.equal(formatCountdown(59000), "59 წმ");
    assert.equal(formatCountdown(1), "1 წმ");
    assert.equal(formatCountdown(0), "0 წმ");
  });
});
