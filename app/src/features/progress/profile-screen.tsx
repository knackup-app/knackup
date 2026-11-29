"use client";

import { Flame } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { missions, type MissionId } from "@/content/missions";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Hud } from "@/components/layout/hud";
import { useProgress } from "@/store/progress";
import { cn } from "@/lib/utils";
import { rankFor } from "./rank";
import { levelFromXp } from "./xp";

/** One patch per district, drawn as a simple emblem of what was fixed. */
function Patch({ id, earned }: { id: MissionId; earned: boolean }) {
  const c = earned ? "#20e3b2" : "#3a4767";
  const glyph: Record<MissionId, React.ReactNode> = {
    crash: <path d="M22 30a8 8 0 1 1 8 8M30 38l-3-4M30 38l4-3" stroke={c} strokeWidth="3" fill="none" strokeLinecap="round" />,
    "bad-update": <path d="M38 24H24l5-5M24 24l5 5M22 36h14" stroke={c} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
    rush: (
      <g fill={c}>
        <rect x="18" y="32" width="5" height="8" rx="1" />
        <rect x="26" y="26" width="5" height="14" rx="1" />
        <rect x="34" y="20" width="5" height="20" rx="1" />
      </g>
    ),
    "server-down": (
      <g stroke={c} strokeWidth="3" fill="none" strokeLinecap="round">
        <rect x="18" y="19" width="22" height="8" rx="2" />
        <rect x="18" y="31" width="22" height="8" rx="2" />
        <path d="M44 23h-1M44 35h-1" />
      </g>
    ),
  };
  return (
    <svg viewBox="0 0 58 58" className="size-full" aria-hidden>
      <path
        d="M29 3l22 9v16c0 13-9 23-22 27C16 51 7 41 7 28V12z"
        fill={earned ? "#13302e" : "#141c2e"}
        stroke={c}
        strokeWidth="2"
      />
      {glyph[id]}
    </svg>
  );
}

export function ProfileScreen() {
  const { xp, streak, bestStreak, records, reset, hydrated } = useProgress();
  const { level, xpIntoLevel, xpForNextLevel } = levelFromXp(xp);
  const [confirming, setConfirming] = useState(false);
  const reduce = useReducedMotion();
  const cleared = missions.filter((m) => records[m.id]?.cleared).length;
  const pct = Math.round((xpIntoLevel / xpForNextLevel) * 100);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
      <Hud />
      <main className={cn("flex-1 px-5 pt-8 pb-6 transition-opacity duration-300", hydrated ? "opacity-100" : "opacity-0")}>
        <h1 className="display text-[60px] leading-[0.86] font-black uppercase">{rankFor(level)}</h1>
        <p className="tabular mt-2 text-[15px] text-haze">
          Level {level} · {xp} XP total
        </p>

        <div className="mt-6">
          <div className="flex justify-between text-[13px] font-semibold text-haze">
            <span>Next level</span>
            <span className="tabular">
              {xpIntoLevel} / {xpForNextLevel} XP
            </span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-street">
            <motion.div
              className="h-full rounded-full bg-load"
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
            />
          </div>
        </div>

        <p className="mt-6 flex items-center gap-2 text-[16px] leading-snug">
          <Flame className={cn("size-5 shrink-0", streak > 0 ? "text-load" : "text-haze")} />
          <span>
            {streak > 0 ? (
              <>
                <b className="tabular">{streak}-day</b> streak. Your best is{" "}
                <span className="tabular">{bestStreak}</span>. Play one mission tomorrow to keep it.
              </>
            ) : (
              "Play one mission today to start a streak."
            )}
          </span>
        </p>

        <h2 className="display mt-10 text-[30px] leading-none font-extrabold uppercase">District patches</h2>
        <p className="tabular mt-1.5 text-[14px] text-haze">
          {cleared} of 4 districts fixed. Fix a district to earn its patch.
        </p>
        <ul className="mt-5 grid grid-cols-4 gap-3">
          {missions.map((m) => {
            const earned = !!records[m.id]?.cleared;
            return (
              <li key={m.id} className="text-center">
                <div className={cn("mx-auto w-full max-w-[76px]", !earned && "opacity-70")}>
                  <Patch id={m.id} earned={earned} />
                </div>
                <p className={cn("mt-1.5 text-[11px] leading-tight font-semibold", earned ? "text-paper" : "text-haze")}>
                  {m.district}
                </p>
              </li>
            );
          })}
        </ul>

        <div className="mt-12 border-t border-street pt-5">
          {confirming ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="w-full text-[14px] text-paper">This clears all XP, streaks and patches on this device.</p>
              <button
                onClick={() => {
                  reset();
                  setConfirming(false);
                }}
                className="min-h-11 rounded-lg bg-danger px-4 text-[14px] font-bold text-ink"
              >
                Yes, start over
              </button>
              <button onClick={() => setConfirming(false)} className="min-h-11 px-3 text-[14px] font-semibold text-haze">
                Keep my progress
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirming(true)} className="min-h-11 text-[14px] font-semibold text-haze underline">
              Start over
            </button>
          )}
          <p className="mt-3 text-[13px] text-haze">Progress is saved in this browser only. Accounts come later.</p>
        </div>
      </main>
      <div className="sticky bottom-0 border-t border-street">
        <BottomNav />
      </div>
    </div>
  );
}
