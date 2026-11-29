/** XP needed to reach the next level grows by 100 each level: 100, 200, 300... */
export function levelFromXp(xp: number) {
  let level = 1;
  let need = 100;
  let left = Math.max(0, Math.floor(xp));
  while (left >= need) {
    left -= need;
    level += 1;
    need += 100;
  }
  return { level, xpIntoLevel: left, xpForNextLevel: need };
}
