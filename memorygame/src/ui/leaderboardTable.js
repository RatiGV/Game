import { formatSeconds } from "../utils/format.js?v=20261205-1951";
function row(entry) {
  const tr = document.createElement("tr");
  tr.className = "lb__row";
  if (entry.isCurrentUser) {
    tr.classList.add("is-current");
    tr.setAttribute("aria-current", "true");
  }
  const rank = document.createElement("td");
  rank.className = "lb__rank";
  rank.textContent = `#${entry.rank}`;
  const name = document.createElement("td");
  name.className = "lb__name";
  name.textContent = entry.playerName;
  if (entry.isCurrentUser) {
    const you = document.createElement("span");
    you.className = "lb__you";
    you.textContent = "შენ";
    name.append(" ", you);
  }
  const time = document.createElement("td");
  time.className = "lb__time";
  time.textContent = `${formatSeconds(entry.completionTimeMs)} წმ`;
  tr.append(rank, name, time);
  return tr;
}
function separatorRow() {
  const tr = document.createElement("tr");
  tr.className = "lb__separator";
  tr.setAttribute("aria-hidden", "true");
  const td = document.createElement("td");
  td.colSpan = 3;
  td.textContent = "•••";
  tr.append(td);
  return tr;
}
/**
 * Renders a LeaderboardView (Top 10 + optional separator + window) into a tbody.
 * @param {HTMLTableSectionElement} tbody
 * @param {import("../services/leaderboard.js?v=20261205-1951").LeaderboardView} view
 * @param {HTMLElement} [emptyEl] shown when there are no entries
 */
export function renderLeaderboard(tbody, view, emptyEl) {
  const rows = view.topTen.map(row);
  if (view.aroundUser.length > 0) {
    if (view.showSeparator) rows.push(separatorRow());
    rows.push(...view.aroundUser.map(row));
  }
  tbody.replaceChildren(...rows);
  if (emptyEl) {
    if (emptyEl.dataset.defaultText === undefined) emptyEl.dataset.defaultText = emptyEl.textContent;
    emptyEl.textContent = view.loadFailed ? "რეიტინგი ვერ ჩაიტვირთა. სცადე მოგვიანებით." : emptyEl.dataset.defaultText;
    emptyEl.hidden = view.topTen.length > 0;
  }
  const table = tbody.closest("table");
  if (table) table.hidden = view.topTen.length === 0;
}
