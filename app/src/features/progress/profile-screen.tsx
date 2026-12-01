"use client";

import { Flame } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { missions, type MissionId } from "@/content/missions";
import { AppShell } from "@/components/layout/bottom-nav";
import { Coin, LevelRing } from "@/components/layout/hud";
import { Kubo } from "@/components/mascot";
import { today, useProgress } from "@/store/progress";
import { cn } from "@/lib/utils";
import { rankFor } from "./rank";
import { levelFromXp } from "./xp";

const BADGE_COLORS: Partial<Record<MissionId, string>> = {
  crash: "#0fa47a",
  "bad-update": "#1f6bff",
  rush: "#ff8a1f",
  "server-down": "#8b5cf6",
};

/** One badge per stop: a coloured shield with an emblem of what was fixed. Grey until earned. */
function Badge({ id, earned }: { id: MissionId; earned: boolean }) {
  const main = earned ? (BADGE_COLORS[id] ?? "#1f6bff") : "#b7c2d3";
  const glyph: Partial<Record<MissionId, React.ReactNode>> = {
    crash: (
      <path
        d="M22 30a8 8 0 1 1 8 8M30 38l-3-4M30 38l4-3"
        stroke="#fff"
        strokeWidth="3.2"
        fill="none"
        strokeLinecap="round"
      />
    ),
    "bad-update": (
      <path
        d="M38 24H24l5-5M24 24l5 5M22 36h14"
        stroke="#fff"
        strokeWidth="3.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
    rush: (
      <g fill="#fff">
        <rect x="18" y="32" width="5" height="8" rx="1" />
        <rect x="26" y="26" width="5" height="14" rx="1" />
        <rect x="34" y="20" width="5" height="20" rx="1" />
      </g>
    ),
    "server-down": (
      <g stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round">
        <rect x="18" y="19" width="22" height="8" rx="2" />
        <rect x="18" y="31" width="22" height="8" rx="2" />
      </g>
    ),
  };
  return (
    <svg viewBox="0 0 58 62" className="size-full" aria-hidden>
      <path
        d="M29 6l22 9v16c0 13-9 23-22 27C16 54 7 44 7 31V15z"
        fill="rgba(0,0,0,0.12)"
        transform="translate(0 3)"
      />
      <path d="M29 3l22 9v16c0 13-9 23-22 27C16 51 7 41 7 28V12z" fill={main} />
      <path d="M29 3l22 9v6C40 14 18 14 7 18v-6z" fill="#ffffff" opacity="0.18" />
      {glyph[id]}
    </svg>
  );
}

/** This month as a calendar: days you played are filled, today is ringed. */
function MonthCalendar({ xpByDay }: { xpByDay: Record<string, number> }) {
  const now = new Date();
  const y = now.getFullYear();
  const mo = now.getMonth();
  const first = new Date(y, mo, 1);
  const days = new Date(y, mo + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const t = today();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const played = Object.entries(xpByDay).filter(
    ([k, v]) => v > 0 && k.startsWith(`${y}-${String(mo + 1).padStart(2, "0")}`),
  ).length;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h2 className="display text-[20px] font-bold">
          {now.toLocaleString("en-IN", { month: "long" })} activity
        </h2>
        <span className="tabular text-haze text-[13px] font-semibold">
          {played} {played === 1 ? "day" : "days"} played
        </span>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1.5 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="text-haze text-[12px] font-semibold">
            {d}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <span key={`e${i}`} />;
          const key = `${y}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const on = (xpByDay[key] ?? 0) > 0;
          return (
            <span
              key={key}
              className={cn(
                "tabular mx-auto grid size-9 place-items-center rounded-full text-[13px] font-semibold",
                on ? "bg-[#ff8a1f] text-white" : "text-haze",
                key === t && !on && "ring-brand text-brand ring-2",
                key === t && on && "ring-2 ring-[#ff8a1f] ring-offset-2 ring-offset-[var(--block)]",
              )}
            >
              {d}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function ProfileScreen() {
  const { xp, coins, streak, bestStreak, records, reset, xpByDay, hydrated } = useProgress();
  const { level, xpIntoLevel, xpForNextLevel } = levelFromXp(xp);
  const [confirming, setConfirming] = useState(false);
  const reduce = useReducedMotion();
  const cleared = missions.filter((m) => records[m.id]?.cleared).length;
  const pct = Math.round((xpIntoLevel / xpForNextLevel) * 100);

  return (
    <AppShell>
      <div className="mx-auto grid max-w-5xl gap-4 pt-2 lg:grid-cols-2">
        <section className="card p-5 lg:col-span-2">
          <div className="flex items-center gap-4">
            <Kubo mood="happy" size={84} />
            <div className="min-w-0 flex-1">
              <h1 className="display text-[34px] leading-tight font-bold">{rankFor(level)}</h1>
              <p className="tabular text-haze text-[15px]">
                Level {level} · {xp} XP · <Coin className="inline size-4 align-[-2px]" /> {coins}{" "}
                coins
              </p>
            </div>
            <LevelRing size={56} />
          </div>
          <div className="mt-4">
            <div className="tabular text-haze flex justify-between text-[13px] font-semibold">
              <span>Next level: {rankFor(level + 1)}</span>
              <span>
                {xpIntoLevel} / {xpForNextLevel} XP
              </span>
            </div>
            <div className="bg-street mt-2 h-3 overflow-hidden rounded-full">
              <motion.div
                className="bg-brand h-full rounded-full"
                initial={reduce ? false : { width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
              />
            </div>
          </div>
          <p className="mt-4 flex items-center gap-2 text-[15px]">
            <Flame
              className={cn("size-5", streak > 0 ? "fill-[#ff8a1f] text-[#ff5a1f]" : "text-haze")}
            />
            {streak > 0 ? (
              <span>
                <b className="tabular">{streak}-day</b> streak. Your best is{" "}
                <b className="tabular">{bestStreak}</b>.
              </span>
            ) : (
              <span>Play one mission today to start a streak.</span>
            )}
          </p>
        </section>

        <section className="card p-5">
          {hydrated ? <MonthCalendar xpByDay={xpByDay} /> : <div className="h-64" />}
        </section>

        <section className="card p-5">
          <h2 className="display text-[20px] font-bold">Badges</h2>
          <p className="tabular text-haze text-[13px]">
            {cleared} of 4 earned. Fix a stop to earn its badge.
          </p>
          <ul className="mt-4 grid grid-cols-4 gap-3">
            {missions.map((m) => {
              const earned = !!records[m.id]?.cleared;
              return (
                <li key={m.id} className="text-center">
                  <motion.div
                    className="mx-auto w-full max-w-[72px]"
                    whileHover={
                      reduce || !earned ? undefined : { rotate: [0, -6, 6, 0], scale: 1.06 }
                    }
                  >
                    <Badge id={m.id} earned={earned} />
                  </motion.div>
                  <p
                    className={cn(
                      "mt-1.5 text-[12px] leading-tight font-semibold",
                      earned ? "text-paper" : "text-haze",
                    )}
                  >
                    {m.concept}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="lg:col-span-2">
          {confirming ? (
            <div className="card flex flex-wrap items-center gap-3 p-4">
              <p className="w-full text-[14px]">
                This clears all XP, coins, streaks and badges on this device.
              </p>
              <button
                onClick={() => {
                  reset();
                  setConfirming(false);
                }}
                className="bg-danger min-h-11 rounded-xl px-4 text-[14px] font-bold text-white"
              >
                Yes, start over
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="text-haze min-h-11 px-3 text-[14px] font-semibold"
              >
                Keep my progress
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              className="text-haze min-h-11 text-[14px] font-semibold underline"
            >
              Start over
            </button>
          )}
          <p className="text-haze mt-2 text-[13px]">
            Progress is saved in this browser only. Accounts and a real leaderboard come in Season
            2.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
