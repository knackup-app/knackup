"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ISLANDS } from "@/content/islands";
import { ANSWER_XP, MISSION_XP, REPLAY_XP, type MissionId } from "@/content/missions";
import { nextStreak } from "@/features/progress/streak";

type MissionRecord = { cleared: boolean; bestScore: number; plays: number };

export const CHALLENGE_COINS_PER_ANSWER = 10;
export const CHALLENGE_XP_PER_ANSWER = 10;
export const MISSION_COINS = 30;

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

type ProgressState = {
  hydrated: boolean;
  xp: number;
  coins: number;
  streak: number;
  bestStreak: number;
  lastPlayed: string | null;
  /** XP earned per day (YYYY-MM-DD), for the calendar and "you vs last week". */
  xpByDay: Record<string, number>;
  records: Partial<Record<MissionId, MissionRecord>>;
  lastChallenge: string | null;
  challengeBest: number;
  /** Set when a mission was just cleared, so the roadmap plays its unlock once. */
  justCleared: MissionId | null;
  completeMission: (id: MissionId, correct: number) => { xp: number; coins: number };
  completeChallenge: (correct: number) => { xp: number; coins: number };
  consumeJustCleared: () => void;
  reset: () => void;
};

const empty = {
  xp: 0,
  coins: 0,
  streak: 0,
  bestStreak: 0,
  lastPlayed: null,
  xpByDay: {},
  records: {},
  lastChallenge: null,
  challengeBest: 0,
  justCleared: null,
};

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => {
      /** Adds XP and coins for today and moves the streak forward. */
      function award(xp: number, coins: number, extra: Partial<ProgressState> = {}) {
        const day = today();
        const streak = nextStreak(get().lastPlayed, get().streak, day);
        set((s) => ({
          xp: s.xp + xp,
          coins: s.coins + coins,
          streak,
          bestStreak: Math.max(s.bestStreak, streak),
          lastPlayed: day,
          xpByDay: { ...s.xpByDay, [day]: (s.xpByDay[day] ?? 0) + xp },
          ...extra,
        }));
      }

      return {
        hydrated: false,
        ...empty,
        completeMission: (id, correct) => {
          const prev = get().records[id];
          const firstClear = !prev?.cleared;
          const xp = firstClear ? MISSION_XP + correct * ANSWER_XP : REPLAY_XP;
          const coins = firstClear ? MISSION_COINS + correct * 5 : 5;
          award(xp, coins, {
            justCleared: firstClear ? id : null,
            records: {
              ...get().records,
              [id]: {
                cleared: true,
                bestScore: Math.max(prev?.bestScore ?? 0, correct),
                plays: (prev?.plays ?? 0) + 1,
              },
            },
          });
          return { xp, coins };
        },
        completeChallenge: (correct) => {
          const xp = correct * CHALLENGE_XP_PER_ANSWER;
          const coins = correct * CHALLENGE_COINS_PER_ANSWER;
          award(xp, coins, {
            lastChallenge: today(),
            challengeBest: Math.max(get().challengeBest, correct),
          });
          return { xp, coins };
        },
        consumeJustCleared: () => set({ justCleared: null }),
        reset: () => set({ ...empty }),
      };
    },
    {
      name: "knackup-progress",
      version: 2,
      skipHydration: true,
      migrate: (old) => ({ ...empty, ...(old as object) }),
      partialize: (s) => ({
        xp: s.xp,
        coins: s.coins,
        streak: s.streak,
        bestStreak: s.bestStreak,
        lastPlayed: s.lastPlayed,
        xpByDay: s.xpByDay,
        records: s.records,
        lastChallenge: s.lastChallenge,
        challengeBest: s.challengeBest,
        justCleared: s.justCleared,
      }),
      onRehydrateStorage: () => () => useProgress.setState({ hydrated: true }),
    },
  ),
);

export type MissionStatus = "cleared" | "live" | "locked";

/**
 * Missions unlock in order inside each island: the first not-cleared one is live, the rest locked.
 * Pass one island's missions, or leave it out for every island at once.
 */
export function missionStatuses(
  records: ProgressState["records"],
  list?: { id: MissionId }[],
): Record<MissionId, MissionStatus> {
  if (!list) {
    return Object.assign({}, ...ISLANDS.map((i) => missionStatuses(records, i.missions)));
  }
  let liveGiven = false;
  const out = {} as Record<MissionId, MissionStatus>;
  for (const m of list) {
    if (records[m.id]?.cleared) out[m.id] = "cleared";
    else if (!liveGiven) {
      out[m.id] = "live";
      liveGiven = true;
    } else out[m.id] = "locked";
  }
  return out;
}

/** XP in the 7 days ending today, and in the 7 days before that. */
export function weekCompare(xpByDay: Record<string, number>) {
  const sum = (from: number, to: number) => {
    let total = 0;
    for (let i = from; i < to; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      total += xpByDay[key] ?? 0;
    }
    return total;
  };
  return { thisWeek: sum(0, 7), lastWeek: sum(7, 14) };
}
