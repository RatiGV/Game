import { formatSeconds } from "../utils/format.js";
import { renderLeaderboard } from "./leaderboardTable.js";
/**
 * Result screen: banner (win or timeout), Play Again / Change Player and the
 * ranked leaderboard.
 * @param {HTMLElement} root
 * @param {{ onPlayAgain: () => void, onChangePlayer: () => void }} handlers
 */
export function createResultView(root, { onPlayAgain, onChangePlayer }) {
  const panel = root.querySelector("[data-result-panel]");
  const title = root.querySelector("[data-result-title]");
  const message = root.querySelector("[data-result-message]");
  const rankEl = root.querySelector("[data-result-rank]");
  const note = root.querySelector("[data-result-note]");
  const tbody = root.querySelector("[data-result-leaderboard]");
  const empty = root.querySelector("[data-result-leaderboard-empty]");
  const playAgain = root.querySelector("[data-play-again]");
  const changePlayer = root.querySelector("[data-change-player]");
  playAgain.addEventListener("click", () => onPlayAgain());
  changePlayer.addEventListener("click", () => onChangePlayer());
  return {
    /**
     * @param {{
     *   status: "won" | "lost",
     *   playerName: string,
     *   completionTimeMs?: number | null,
     *   matchedPairs: number,
     *   totalPairs: number,
     *   view: import("../services/leaderboard.js").LeaderboardView,
     *   saveFailed?: boolean,
     * }} result
     */
    render({ status, playerName, completionTimeMs, matchedPairs, totalPairs, view, saveFailed = false }) {
      const won = status === "won";
      panel.classList.toggle("is-won", won);
      panel.classList.toggle("is-lost", !won);
      if (won) {
        title.textContent = `Well done, ${playerName}!`;
        message.textContent = `Finished in ${formatSeconds(completionTimeMs)} seconds`;
        rankEl.hidden = view.userRank == null;
        rankEl.textContent = view.userRank == null ? "" : `Rank #${view.userRank}`;
      } else {
        title.textContent = "Time's Up!";
        message.textContent = `You matched ${matchedPairs} of ${totalPairs} pairs`;
        rankEl.hidden = true;
        rankEl.textContent = "";
      }
      note.hidden = !saveFailed;
      note.textContent = saveFailed ? "Your time could not be saved to the leaderboard." : "";
      renderLeaderboard(tbody, view, empty);
    },
    focus() {
      playAgain.focus({ preventScroll: true });
    },
  };
}
