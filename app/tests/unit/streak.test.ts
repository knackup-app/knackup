import { describe, expect, it } from "vitest";
import { nextStreak } from "@/features/progress/streak";
import { missionStatuses } from "@/store/progress";

describe("nextStreak", () => {
  it("starts at 1 on the first play", () => {
    expect(nextStreak(null, 0, "2026-11-29")).toBe(1);
  });
  it("keeps the streak on the same day", () => {
    expect(nextStreak("2026-11-29", 3, "2026-11-29")).toBe(3);
  });
  it("adds one on the next day", () => {
    expect(nextStreak("2026-11-29", 3, "2026-11-30")).toBe(4);
  });
  it("restarts after a missed day", () => {
    expect(nextStreak("2026-11-27", 5, "2026-11-29")).toBe(1);
  });
});

describe("missionStatuses", () => {
  it("makes only the first mission of each island live at the start", () => {
    expect(missionStatuses({})).toEqual({
      "disk-full": "live",
      "service-down": "locked",
      "permission-denied": "locked",
      "server-slow": "locked",
      "container-exits": "live",
      "data-lost": "locked",
      "image-huge": "locked",
      "cant-talk": "locked",
      crash: "live",
      "bad-update": "locked",
      rush: "locked",
      "server-down": "locked",
    });
  });
  it("moves the live mission forward after a clear, only on that island", () => {
    const s = missionStatuses({ crash: { cleared: true, bestScore: 3, plays: 1 } });
    expect(s.crash).toBe("cleared");
    expect(s["bad-update"]).toBe("live");
    expect(s["disk-full"]).toBe("live");
    expect(s["service-down"]).toBe("locked");
  });
});
