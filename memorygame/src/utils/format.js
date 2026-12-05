/** 34250 -> "34.3" (seconds with one decimal) */
export function formatSeconds(ms) {
  return (ms / 1000).toFixed(1);
}
/** Remaining time for the countdown: 60000 -> "60 წმ", 1 -> "1 წმ", 0 -> "0 წმ" */
export function formatCountdown(remainingMs) {
  return `${Math.ceil(Math.max(0, remainingMs) / 1000)} წმ`;
}
