"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ANSWER_XP, MISSION_XP, REPLAY_XP, missions, type MissionId } from "@/content/missions";
import { nextStreak } from "@/features/progress/streak";

type MissionRecord = { cleared: boolean; bestScore: number; plays: number };

type ProgressState = {
  hydrated: boolean;
  xp: number;
  streak: number;
  bestStreak: number;
  lastPlayed: string | null;
  records: Partial<Record<MissionId, MissionRecord>>;
  /** Set when a mission was just cleared, so the map plays the fog-lift once. */
  justCleared: MissionId | null;
  completeMission: (id: MissionId, correct: number) => number;
  consumeJustCleared: () => void;
  reset: () => void;
};

const empty = {
  xp: 0,
  streak: 0,
  bestStreak: 0,
  lastPlayed: null,
  records: {},
  justCleared: null,
};

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      ...empty,
      completeMission: (id, correct) => {
        const prev = get().records[id];
        const firstClear = !prev?.cleared;
        const earned = firstClear ? MISSION_XP + correct * ANSWER_XP : REPLAY_XP;
        const today = new Date().toISOString().slice(0, 10);
        const streak = nextStreak(get().lastPlayed, get().streak, today);
        set((s) => ({
          xp: s.xp + earned,
          streak,
          bestStreak: Math.max(s.bestStreak, streak),
          lastPlayed: today,
          justCleared: firstClear ? id : null,
          records: {
            ...s.records,
            [id]: {
              cleared: true,
              bestScore: Math.max(prev?.bestScore ?? 0, correct),
              plays: (prev?.plays ?? 0) + 1,
            },
          },
        }));
        return earned;
      },
      consumeJustCleared: () => set({ justCleared: null }),
      reset: () => set({ ...empty }),
    }),
    {
      name: "knackup-progress",
      version: 1,
      skipHydration: true,
      partialize: ({ xp, streak, bestStreak, lastPlayed, records, justCleared }) => ({
        xp,
        streak,
        bestStreak,
        lastPlayed,
        records,
        justCleared,
      }),
      onRehydrateStorage: () => () => useProgress.setState({ hydrated: true }),
    },
  ),
);

export type MissionStatus = "cleared" | "live" | "locked";

/** Missions unlock in order: the first not-cleared one is live, the rest are locked. */
export function missionStatuses(records: ProgressState["records"]): Record<MissionId, MissionStatus> {
  let liveGiven = false;
  const out = {} as Record<MissionId, MissionStatus>;
  for (const m of missions) {
    if (records[m.id]?.cleared) out[m.id] = "cleared";
    else if (!liveGiven) {
      out[m.id] = "live";
      liveGiven = true;
    } else out[m.id] = "locked";
  }
  return out;
}
