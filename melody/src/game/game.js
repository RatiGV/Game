/** Fisher-Yates shuffle. Returns a new array. */
export function shuffle(items, random = Math.random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export const countByCategory = (songs, categoryId) => songs.filter((song) => song.category === categoryId).length;
export const Answer = Object.freeze({ HIT: "hit", MISS: "miss", SKIPPED: "skipped" });
/** One run through every song of the chosen categories, in random order, without repeats. */
export class MelodyGame {
  constructor(songs, categoryIds, random = Math.random) {
    this.playlist = shuffle(songs.filter((song) => categoryIds.includes(song.category)), random);
    this.answers = [];
  }
  get total() {
    return this.playlist.length;
  }
  get index() {
    return this.answers.length;
  }
  get current() {
    return this.playlist[this.index] ?? null;
  }
  get finished() {
    return this.index >= this.total;
  }
  get hits() {
    return this.answers.filter((answer) => answer === Answer.HIT).length;
  }
  /** Songs that were really played: unavailable ones do not count against the players. */
  get played() {
    return this.answers.filter((answer) => answer !== Answer.SKIPPED).length;
  }
  answer(result) {
    if (!this.finished) this.answers.push(result);
  }
}
