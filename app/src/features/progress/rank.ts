const ranks = ["Rookie", "Night Shift", "On-Call", "Fixer", "Cluster Captain", "City Keeper"];

/** A friendly title for each level. Level 6 and above stay City Keeper. */
export function rankFor(level: number) {
  return ranks[Math.min(Math.max(level, 1), ranks.length) - 1];
}
