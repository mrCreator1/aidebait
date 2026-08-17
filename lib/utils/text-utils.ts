export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

/** ~2.2 spoken words/sec. 30s ≈ 66–90 words. Hard cap 90. */
export function wordBudget(timeLimitSeconds: number): number {
  const raw = Math.round(timeLimitSeconds * 2.2)
  return Math.max(24, Math.min(90, raw))
}

export function tokenBudget(timeLimitSeconds: number): number {
  return Math.max(48, Math.min(160, Math.round(wordBudget(timeLimitSeconds) * 1.6)))
}
