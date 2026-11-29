/** Days between two YYYY-MM-DD dates (UTC). */
function dayGap(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/**
 * Daily streak: same day keeps it, the next day adds one, a missed day starts again at 1.
 */
export function nextStreak(lastPlayed: string | null, streak: number, today: string) {
  if (!lastPlayed) return 1;
  const gap = dayGap(lastPlayed, today);
  if (gap <= 0) return Math.max(streak, 1);
  if (gap === 1) return streak + 1;
  return 1;
}
