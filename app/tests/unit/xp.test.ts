import { describe, expect, it } from "vitest";
import { levelFromXp } from "@/features/progress/xp";

describe("levelFromXp", () => {
  it("starts at level 1", () => {
    expect(levelFromXp(0)).toEqual({ level: 1, xpIntoLevel: 0, xpForNextLevel: 100 });
  });
  it("levels up after 100 XP", () => {
    expect(levelFromXp(150)).toEqual({ level: 2, xpIntoLevel: 50, xpForNextLevel: 200 });
  });
  it("ignores negative XP", () => {
    expect(levelFromXp(-5).level).toBe(1);
  });
});
