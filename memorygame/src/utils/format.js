/** 34250 -> "34.3" (seconds with one decimal) */
export function formatSeconds(ms) {
  return (ms / 1000).toFixed(1);
}
/** Remaining time for the countdown: 60000 -> "60s", 1 -> "1s", 0 -> "0s" */
export function formatCountdown(remainingMs) {
  return `${Math.ceil(Math.max(0, remainingMs) / 1000)}s`;
}
