import { formatCountdown } from "../utils/format.js?v=20261205-1951";
const WARNING_THRESHOLD_MS = 10000;
function createCardElement(card, backImageUrl) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "card";
  button.dataset.id = card.instanceId;
  const inner = document.createElement("span");
  inner.className = "card__inner";
  const back = document.createElement("span");
  back.className = "card__face card__face--back";
  if (backImageUrl) {
    const backImg = document.createElement("img");
    backImg.src = backImageUrl;
    backImg.alt = "";
    backImg.draggable = false;
    backImg.addEventListener("error", () => backImg.remove(), { once: true });
    back.append(backImg);
  } else {
    back.innerHTML = '<span class="card__back-mark" aria-hidden="true">✦</span>';
  }
  const front = document.createElement("span");
  front.className = "card__face card__face--front";
  const fallback = document.createElement("span");
  fallback.className = "card__fallback";
  const fallbackNo = document.createElement("span");
  fallbackNo.className = "card__fallback-no";
  fallbackNo.textContent = card.pairId.replace(/^pair-/, "#");
  const fallbackLabel = document.createElement("span");
  fallbackLabel.className = "card__fallback-label";
  fallbackLabel.textContent = card.label;
  fallback.append(fallbackNo, fallbackLabel);
  front.append(fallback);
  if (card.imageUrl) {
    const img = document.createElement("img");
    img.src = card.imageUrl;
    img.alt = "";
    img.draggable = false;
    img.decoding = "async";
    img.addEventListener("error", () => {
      img.remove();
      front.classList.add("is-fallback");
    }, { once: true });
    front.append(img);
  } else {
    front.classList.add("is-fallback");
  }
  inner.append(back, front);
  button.append(inner);
  return button;
}
/**
 * Game screen: HUD, right-to-left shrinking timer bar and the card board.
 * @param {HTMLElement} root
 * @param {{ backImageUrl?: string, durationMs: number, onFlip: (id: string) => void, readRemainingMs: () => number }} options
 */
export function createGameView(root, { backImageUrl = "", durationMs, onFlip, readRemainingMs }) {
  const board = root.querySelector("[data-board]");
  const playerEl = root.querySelector("[data-hud-player]");
  const pairsEl = root.querySelector("[data-hud-pairs]");
  const secondsEl = root.querySelector("[data-timer-seconds]");
  const timerEl = root.querySelector("[data-timer]");
  const barEl = root.querySelector("[data-timer-bar]");
  const trackEl = root.querySelector("[data-timer-track]");
  /** @type {Map<string, HTMLButtonElement>} */
  let cardEls = new Map();
  let rafId = 0;
  let running = false;
  let lastSecondsText = "";
  board.addEventListener("click", (event) => {
    const cardEl = event.target.closest(".card");
    if (cardEl && board.contains(cardEl)) onFlip(cardEl.dataset.id);
  });
  function renderTime(remainingMs) {
    const fraction = Math.max(0, Math.min(1, remainingMs / durationMs));
    barEl.style.transform = `scaleX(${fraction})`;
    const text = formatCountdown(remainingMs);
    if (text !== lastSecondsText) {
      lastSecondsText = text;
      secondsEl.textContent = text;
      trackEl.setAttribute("aria-valuenow", String(Math.ceil(remainingMs / 1000)));
    }
    timerEl.classList.toggle("is-warning", remainingMs <= WARNING_THRESHOLD_MS);
  }
  function frame() {
    if (!running) return;
    const remaining = readRemainingMs();
    if (!running) return;
    renderTime(remaining);
    rafId = requestAnimationFrame(frame);
  }
  function update(state, event) {
    board.classList.toggle("is-locked", state.isChecking || state.status !== "playing");
    for (const card of state.cards) {
      const el = cardEls.get(card.instanceId);
      if (!el) continue;
      const faceUp = card.isFlipped || card.isMatched;
      el.classList.toggle("is-flipped", faceUp);
      el.classList.toggle("is-matched", card.isMatched);
      el.setAttribute("aria-label", card.isMatched ? `${card.label}, ნაპოვნია` : faceUp ? card.label : "დახურული ბარათი");
      el.setAttribute("aria-disabled", card.isMatched ? "true" : "false");
    }
    if (event && event.cardIds) {
      for (const id of event.cardIds) {
        const el = cardEls.get(id);
        if (!el) continue;
        if (event.type === "mismatch") el.classList.add("is-mismatch");
        if (event.type === "unflip") el.classList.remove("is-mismatch");
        if (event.type === "match") {
          el.classList.remove("is-pop");
          void el.offsetWidth;
          el.classList.add("is-pop");
        }
      }
    }
    pairsEl.textContent = `${state.matchedPairs} / ${state.totalPairs}`;
  }
  return {
    mount(state) {
      cardEls = new Map();
      const fragment = document.createDocumentFragment();
      for (const card of state.cards) {
        const el = createCardElement(card, backImageUrl);
        cardEls.set(card.instanceId, el);
        fragment.append(el);
      }
      board.replaceChildren(fragment);
      board.classList.remove("is-ended");
      playerEl.textContent = state.playerName;
      lastSecondsText = "";
      renderTime(state.remainingMs);
      update(state);
    },
    update,
    startTimer() {
      cancelAnimationFrame(rafId);
      running = true;
      rafId = requestAnimationFrame(frame);
    },
    /** Freezes the countdown display at the given value. */
    stopTimer(remainingMs) {
      running = false;
      cancelAnimationFrame(rafId);
      renderTime(remainingMs);
      board.classList.add("is-ended");
    },
    focusBoard() {
      const first = board.querySelector(".card");
      if (first) first.focus({ preventScroll: true });
    },
  };
}
