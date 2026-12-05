import { normalizePlayerName } from "../game/playerName.js?v=20261205-1951";
import { renderLeaderboard } from "./leaderboardTable.js?v=20261205-1951";
/**
 * Start screen: name input + Start button (Enter also starts).
 * @param {HTMLElement} root
 * @param {{ onStart: (name: string) => { ok: boolean, error: string | null } }} handlers
 */
export function createStartView(root, { onStart }) {
  const form = root.querySelector("[data-start-form]");
  const input = root.querySelector("[data-name-input]");
  const button = root.querySelector("[data-start-button]");
  const error = root.querySelector("[data-name-error]");
  const tbody = root.querySelector("[data-start-leaderboard]");
  const empty = root.querySelector("[data-start-leaderboard-empty]");
  let touched = false;
  function sync() {
    const { valid, error: message } = normalizePlayerName(input.value);
    button.disabled = !valid;
    const show = touched && !valid;
    error.textContent = show ? message : "";
    input.setAttribute("aria-invalid", show ? "true" : "false");
    return valid;
  }
  input.addEventListener("input", () => {
    touched = true;
    sync();
  });
  input.addEventListener("blur", () => {
    if (input.value !== "") touched = true;
    sync();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    touched = true;
    if (!sync()) {
      input.focus();
      return;
    }
    const result = onStart(input.value);
    if (!result.ok) {
      error.textContent = result.error;
      input.focus();
    }
  });
  sync();
  return {
    /** @param {string} name preserved player name */
    show(name = "") {
      input.value = name;
      touched = false;
      sync();
      input.focus();
      if (name) input.select();
    },
    renderLeaderboard(view) {
      renderLeaderboard(tbody, view, empty);
    },
  };
}
