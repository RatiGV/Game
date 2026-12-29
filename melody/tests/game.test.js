import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CATEGORIES, SONGS } from "../src/config/songs.js";
import { Answer, MelodyGame, countByCategory } from "../src/game/game.js";
const ids = CATEGORIES.map((category) => category.id);
describe("song manifest", () => {
  it("has 50 songs with unique, well-formed YouTube ids", () => {
    assert.equal(SONGS.length, 50);
    assert.equal(new Set(SONGS.map((song) => song.youtubeId)).size, 50);
    for (const song of SONGS) {
      assert.match(song.youtubeId, /^[\w-]{11}$/, song.title);
      assert.ok(song.title && song.artist);
      assert.ok(ids.includes(song.category), song.title);
      assert.ok(song.startAt === undefined || song.startAt > 0, song.title);
    }
  });
  it("has songs in every category", () => {
    for (const id of ids) assert.ok(countByCategory(SONGS, id) > 0, id);
  });
});
describe("MelodyGame", () => {
  it("plays every song once when all categories are chosen", () => {
    const game = new MelodyGame(SONGS, ids);
    const seen = new Set();
    for (let i = 0; i < game.total; i += 1) {
      seen.add(game.current);
      game.answer(Answer.HIT);
      game.next();
    }
    assert.equal(seen.size, 50);
    assert.equal(game.hits, 50);
    assert.equal(game.hasNext, false);
  });
  it("plays only the chosen categories", () => {
    const game = new MelodyGame(SONGS, ["georgian", "newyear"]);
    assert.equal(game.total, countByCategory(SONGS, "georgian") + countByCategory(SONGS, "newyear"));
    assert.ok(game.playlist.every((song) => ["georgian", "newyear"].includes(song.category)));
  });
  it("moves back and forth and stops at both ends", () => {
    const game = new MelodyGame(SONGS, ["series"]);
    const first = game.current;
    game.previous();
    assert.equal(game.index, 0);
    game.next();
    assert.notEqual(game.current, first);
    game.previous();
    assert.equal(game.current, first);
    for (let i = 0; i < game.total + 5; i += 1) game.next();
    assert.equal(game.index, game.total - 1);
  });
  it("replaces a mark and leaves passed-over songs out of the score", () => {
    const game = new MelodyGame(SONGS, ids);
    game.answer(Answer.HIT);
    game.next();
    game.next();
    game.answer(Answer.MISS);
    assert.equal(game.hits, 1);
    assert.equal(game.played, 2);
    game.answer(Answer.HIT);
    assert.equal(game.hits, 2);
    assert.equal(game.played, 2);
  });
});
