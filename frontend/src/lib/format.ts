const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatCurrency(amount: number): string {
  return usd.format(amount);
}

export function formatPercent(value: number, digits = 0): string {
  return `${(value * 100).toFixed(digits)}%`;
}

export type ConfidenceLevel = "high" | "medium" | "low";

/**
 * Below the server threshold → low (needs review).
 * Within 15 points above it → medium. Otherwise → high.
 */
export function confidenceLevel(confidence: number, threshold: number): ConfidenceLevel {
  if (confidence < threshold) return "low";
  if (confidence < Math.min(1, threshold + 0.15)) return "medium";
  return "high";
}

/** Today's date in the user's local time zone as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}
