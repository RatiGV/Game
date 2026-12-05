import { PLAYER_NAME_MAX, PLAYER_NAME_MIN } from "./constants.js?v=20261205-1951";
/**
 * Trims and validates a player name (1-24 characters after trimming).
 * Length is counted in user-perceived characters, so Georgian letters and
 * emoji count as one each.
 * @param {unknown} raw
 * @returns {{ valid: boolean, name: string, error: string | null }}
 */
export function normalizePlayerName(raw) {
  const name = typeof raw === "string" ? raw.trim() : "";
  const length = Array.from(name).length;
  if (length < PLAYER_NAME_MIN) {
    return { valid: false, name, error: "გთხოვ, შეიყვანე სახელი." };
  }
  if (length > PLAYER_NAME_MAX) {
    return { valid: false, name, error: `სახელი უნდა შეიცავდეს მაქსიმუმ ${PLAYER_NAME_MAX} სიმბოლოს.` };
  }
  return { valid: true, name, error: null };
}
