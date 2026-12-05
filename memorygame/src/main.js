import { CARD_BACK_IMAGE_URL, CARD_MANIFEST } from "./config/cards.js?v=20261205-1951";
import { GameController, GameStatus } from "./game/controller.js?v=20261205-1951";
import { validateManifest } from "./game/deck.js?v=20261205-1951";
import { initLeaderboard } from "./services/index.js?v=20261205-1951";
import { buildLeaderboardView } from "./services/leaderboard.js?v=20261205-1951";
import { createGameView } from "./ui/gameView.js?v=20261205-1951";
import { createResultView } from "./ui/resultView.js?v=20261205-1951";
import { createStartView } from "./ui/startView.js?v=20261205-1951";
const RESULT_DELAY_MS = 700;
const LOAD_FAILED_VIEW = { ...buildLeaderboardView([], null), loadFailed: true };
validateManifest(CARD_MANIFEST);
for (const url of [...CARD_MANIFEST.map((card) => card.imageUrl), CARD_BACK_IMAGE_URL]) {
  if (url) new Image().src = url;
}
const screens = {
  start: document.getElementById("start-screen"),
  game: document.getElementById("game-screen"),
  result: document.getElementById("result-screen"),
};
function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  document.body.dataset.screen = name;
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const controller = new GameController({ manifest: CARD_MANIFEST });
const leaderboardReady = initLeaderboard();
const startView = createStartView(screens.start, {
  onStart: (name) => controller.start(name),
});
const gameView = createGameView(screens.game, {
  backImageUrl: CARD_BACK_IMAGE_URL,
  durationMs: controller.durationMs,
  onFlip: (id) => controller.flip(id),
  readRemainingMs: () => controller.tick(),
});
const resultView = createResultView(screens.result, {
  onPlayAgain: () => controller.start(controller.getState().playerName),
  onChangePlayer: () => controller.reset(),
});
async function loadView(currentEntryId = null) {
  try {
    const leaderboard = await leaderboardReady;
    return await leaderboard.getView(currentEntryId);
  } catch (error) {
    console.error("[memorygame] Could not load the leaderboard.", error);
    return LOAD_FAILED_VIEW;
  }
}
async function refreshStartLeaderboard() {
  startView.renderLeaderboard(await loadView());
}
let runToken = 0;
async function finishRun(state) {
  const token = ++runToken;
  const snapshot = {
    status: state.status,
    playerName: state.playerName,
    completionTimeMs: state.completionTimeMs,
    matchedPairs: state.matchedPairs,
    totalPairs: state.totalPairs,
  };
  let entryId = null;
  let saveFailed = false;
  if (snapshot.status === GameStatus.WON) {
    try {
      const leaderboard = await leaderboardReady;
      const entry = await leaderboard.submit({ playerName: snapshot.playerName, completionTimeMs: snapshot.completionTimeMs });
      entryId = entry.id;
    } catch (error) {
      console.error("[memorygame] Could not save the run.", error);
      saveFailed = true;
    }
  }
  const [view] = await Promise.all([loadView(entryId), delay(RESULT_DELAY_MS)]);
  if (token !== runToken) return;
  resultView.render({ ...snapshot, view, saveFailed });
  showScreen("result");
  resultView.focus();
}
controller.subscribe((state, event) => {
  switch (event.type) {
    case "start":
      runToken += 1;
      gameView.mount(state);
      showScreen("game");
      gameView.startTimer();
      gameView.focusBoard();
      break;
    case "flip":
    case "match":
    case "mismatch":
    case "unflip":
      gameView.update(state, event);
      break;
    case "won":
    case "lost":
      gameView.update(state, event);
      gameView.stopTimer(state.remainingMs);
      finishRun(state);
      break;
    case "reset":
      runToken += 1;
      showScreen("start");
      startView.show(state.playerName);
      refreshStartLeaderboard();
      break;
    default:
      break;
  }
});
showScreen("start");
startView.show("");
refreshStartLeaderboard();
