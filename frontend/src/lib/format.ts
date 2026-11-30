// Truncate instead of round so a score below 1.0 never reads as 100%.
export function formatPercent(confidence: number): string {
  const pct = Math.floor(confidence * 10000) / 100;
  return `${pct.toFixed(2)}%`;
}
