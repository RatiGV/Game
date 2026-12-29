import { CATEGORIES, SONGS } from "./config/songs.js";
import { Answer, MelodyGame, countByCategory } from "./game/game.js";
import { createPlayer } from "./ui/player.js";
const CLIP_SECONDS = 5;
const $ = (name) => document.querySelector(`[data-${name}]`);
const screens = {
  start: document.getElementById("start-screen"),
  game: document.getElementById("game-screen"),
  result: document.getElementById("result-screen"),
};
const player = createPlayer(document.getElementById("yt-player"));
let game = null;
let selected = [];
function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
}
/* ---------- Start screen ---------- */
const allBox = $("all");
const startButton = $("start");
$("all-count").textContent = SONGS.length;
const boxes = CATEGORIES.map((category) => {
  const label = $("category-template").content.firstElementChild.cloneNode(true);
  const box = label.querySelector("input");
  box.value = category.id;
  label.querySelector(".chip__icon").textContent = category.icon;
  label.querySelector(".chip__label").textContent = category.label;
  label.querySelector(".chip__count").textContent = countByCategory(SONGS, category.id);
  $("categories").append(label);
  return box;
});
function syncSelection() {
  selected = boxes.filter((box) => box.checked).map((box) => box.value);
  allBox.checked = selected.length === boxes.length;
  allBox.indeterminate = selected.length > 0 && !allBox.checked;
  const count = SONGS.filter((song) => selected.includes(song.category)).length;
  startButton.disabled = count === 0;
  startButton.textContent = count === 0 ? "აირჩიე კატეგორია" : `დაწყება · ${count} სიმღერა`;
}
allBox.addEventListener("change", () => {
  for (const box of boxes) box.checked = allBox.checked;
  syncSelection();
});
$("categories").addEventListener("change", syncSelection);
$("start-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (selected.length > 0) startGame();
});
/* ---------- Game screen ---------- */
const stage = $("stage");
const playButton = $("play");
const message = $("message");
const showPlayerButton = $("show-player");
function setCovered(covered) {
  stage.classList.toggle("is-revealed", !covered);
  $("video").inert = covered;
}
function setProgress(seconds) {
  stage.style.setProperty("--progress", seconds / CLIP_SECONDS);
  $("count").textContent = Math.ceil(CLIP_SECONDS - seconds) || "?";
}
function setMessage(text = "", withPlayerButton = false) {
  message.textContent = text;
  showPlayerButton.hidden = !withPlayerButton;
}
function handleUnavailable() {
  stage.classList.remove("is-playing");
  playButton.disabled = false;
  setMessage("ეს სიმღერა ვერ ჩაირთო. სცადე თავიდან ან გადადი შემდეგზე.");
}
function playClip() {
  setCovered(true);
  setProgress(0);
  setMessage("იტვირთება...");
  playButton.disabled = true;
  player.playClip(game.current, CLIP_SECONDS, {
    onProgress(seconds) {
      if (!stage.classList.contains("is-playing")) {
        stage.classList.add("is-playing");
        setMessage();
      }
      setProgress(seconds);
    },
    onEnd() {
      stage.classList.remove("is-playing");
      playButton.disabled = false;
      playButton.textContent = "↻ კიდევ ერთხელ";
      setMessage("რა სიმღერაა?");
    },
    onSlow() {
      playButton.disabled = false;
      setMessage("სიმღერა ჯერ არ ჩართულა. თუ ტელეფონი ბლოკავს ხმას, გახსენი პლეერი და იქ დააჭირე ჩართვას.", true);
    },
    onError: handleUnavailable,
  });
}
function renderRound() {
  stage.classList.remove("is-playing");
  const song = game.current;
  const category = CATEGORIES.find((item) => item.id === song.category);
  $("round").textContent = `${game.index + 1} / ${game.total}`;
  $("category").textContent = `${category.icon} ${category.label}`;
  $("hits").textContent = game.hits;
  $("previous").disabled = !game.hasPrevious;
  $("next").disabled = !game.hasNext;
  $("guess-actions").hidden = false;
  $("mark-actions").hidden = true;
  $("answer").hidden = true;
  playButton.textContent = `▶ მოუსმინე ${CLIP_SECONDS} წამს`;
  playClip();
}
function startGame() {
  game = new MelodyGame(SONGS, selected);
  showScreen("game");
  renderRound();
}
function reveal() {
  const song = game.current;
  stage.classList.remove("is-playing");
  setCovered(false);
  setMessage();
  $("answer-title").textContent = song.title;
  $("answer-artist").textContent = song.artist;
  $("answer").hidden = false;
  $("guess-actions").hidden = true;
  $("mark-actions").hidden = false;
  $("hit").focus();
  player.playFull(song, () => setMessage("ვიდეო ვერ ჩაირთო."));
}
function goPrevious() {
  game.previous();
  renderRound();
}
function goNext() {
  game.next();
  renderRound();
}
function mark(answer) {
  game.answer(answer);
  if (game.hasNext) goNext();
  else finish();
}
function finish() {
  player.stop();
  stage.classList.remove("is-playing");
  $("score").textContent = `${game.hits} / ${game.played}`;
  showScreen("result");
  $("again").focus();
}
playButton.addEventListener("click", playClip);
showPlayerButton.addEventListener("click", () => {
  setCovered(false);
  showPlayerButton.hidden = true;
});
$("reveal").addEventListener("click", reveal);
$("hit").addEventListener("click", () => mark(Answer.HIT));
$("miss").addEventListener("click", () => mark(Answer.MISS));
$("previous").addEventListener("click", goPrevious);
$("next").addEventListener("click", goNext);
$("finish").addEventListener("click", finish);
$("again").addEventListener("click", startGame);
$("change").addEventListener("click", () => showScreen("start"));
syncSelection();
showScreen("start");
