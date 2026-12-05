import { PLAYER_NAME_MAX, PLAYER_NAME_MIN } from "./constants.js";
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
    return { valid: false, name, error: "Please enter your name." };
  }
  if (length > PLAYER_NAME_MAX) {
    return { valid: false, name, error: `Name must be ${PLAYER_NAME_MAX} characters or fewer.` };
  }
  return { valid: true, name, error: null };
}
