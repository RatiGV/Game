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
export const Answer = Object.freeze({ HIT: "hit", MISS: "miss" });
/**
 * One run through every song of the chosen categories, in random order, without repeats.
 * The players can move back and forth: each song keeps one answer, and marking it again replaces it.
 */
export class MelodyGame {
  constructor(songs, categoryIds, random = Math.random) {
    this.playlist = shuffle(songs.filter((song) => categoryIds.includes(song.category)), random);
    this.answers = new Map();
    this.index = 0;
  }
  get total() {
    return this.playlist.length;
  }
  get current() {
    return this.playlist[this.index];
  }
  get hasPrevious() {
    return this.index > 0;
  }
  get hasNext() {
    return this.index < this.total - 1;
  }
  get hits() {
    return [...this.answers.values()].filter((answer) => answer === Answer.HIT).length;
  }
  /** Songs marked as guessed or not: passed-over songs do not count against the players. */
  get played() {
    return this.answers.size;
  }
  previous() {
    if (this.hasPrevious) this.index -= 1;
  }
  next() {
    if (this.hasNext) this.index += 1;
  }
  answer(result) {
    this.answers.set(this.current, result);
  }
}
