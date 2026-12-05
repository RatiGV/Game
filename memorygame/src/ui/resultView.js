import { formatSeconds } from "../utils/format.js?v=20261205-1951";
import { renderLeaderboard } from "./leaderboardTable.js?v=20261205-1951";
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
     *   view: import("../services/leaderboard.js?v=20261205-1951").LeaderboardView,
     *   saveFailed?: boolean,
     * }} result
     */
    render({ status, playerName, completionTimeMs, matchedPairs, totalPairs, view, saveFailed = false }) {
      const won = status === "won";
      panel.classList.toggle("is-won", won);
      panel.classList.toggle("is-lost", !won);
      if (won) {
        title.textContent = `ყოჩაღ, ${playerName}!`;
        message.textContent = `დაასრულე ${formatSeconds(completionTimeMs)} წამში`;
        rankEl.hidden = view.userRank == null;
        rankEl.textContent = view.userRank == null ? "" : `ადგილი #${view.userRank}`;
      } else {
        title.textContent = "დრო ამოიწურა!";
        message.textContent = `იპოვე ${matchedPairs} წყვილი ${totalPairs}-დან`;
        rankEl.hidden = true;
        rankEl.textContent = "";
      }
      note.hidden = !saveFailed;
      note.textContent = saveFailed ? "შენი შედეგის შენახვა ვერ მოხერხდა." : "";
      renderLeaderboard(tbody, view, empty);
    },
    focus() {
      playAgain.focus({ preventScroll: true });
    },
  };
}
