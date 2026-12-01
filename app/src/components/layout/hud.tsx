"use client";

import { Flame, Moon, Sun, Volume2, VolumeX } from "lucide-react";
import { animate, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { levelFromXp } from "@/features/progress/xp";
import { play } from "@/lib/sound";
import { useProgress } from "@/store/progress";
import { useSettings } from "@/store/settings";
import { cn } from "@/lib/utils";

/** A coin drawn in code (used in the top bar, rewards and the challenge). */
export function Coin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5 shrink-0", className)} aria-hidden>
      <circle cx="12" cy="12" r="10" fill="#ffb31a" />
      <circle cx="12" cy="12" r="7" fill="none" stroke="#e08e00" strokeWidth="1.6" />
      <path
        d="M10 8.5h4M10 12h4M10 15.5h4"
        stroke="#e08e00"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M6 9a7 7 0 0 1 4-4"
        stroke="#fff2c4"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** Level badge with a ring that fills as XP grows. */
export function LevelRing({ size = 36 }: { size?: number }) {
  const xp = useProgress((s) => s.xp);
  const { level, xpIntoLevel, xpForNextLevel } = levelFromXp(xp);
  const pct = xpIntoLevel / xpForNextLevel;
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke="var(--street)" strokeWidth="3.5" />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke="var(--brand)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <span className="display text-[14px] font-bold">{level}</span>
    </span>
  );
}

/** A number that counts up smoothly when it grows (coins after a win). */
function RollingNumber({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const hydrated = useProgress((s) => s.hydrated);
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const wasHydrated = useRef(hydrated);
  useEffect(() => {
    // Snap (no roll) when saved coins first load, when coins drop, or with reduced motion.
    const loading = !wasHydrated.current;
    wasHydrated.current = hydrated;
    if (loading || reduce || value <= from.current) {
      from.current = value;
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    const controls = animate(from.current, value, {
      duration: 0.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(Math.round(v)),
    });
    from.current = value;
    return () => controls.stop();
  }, [value, reduce, hydrated]);
  return <span>{shown}</span>;
}

/** Top bar: wordmark (phones), coins, streak, level, sound and theme switches. */
export function Hud({ className }: { className?: string }) {
  const { xp, streak, coins } = useProgress();
  const reduce = useReducedMotion();
  const { level, xpIntoLevel, xpForNextLevel } = levelFromXp(xp);
  const sound = useSettings((s) => s.sound);
  const setSound = useSettings((s) => s.setSound);
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  return (
    <header
      className={cn(
        "flex items-center justify-between gap-2 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2 lg:px-8",
        className,
      )}
    >
      <Link
        href="/"
        className="display flex items-center gap-1.5 text-[22px] font-bold tracking-tight lg:invisible"
      >
        <span className="bg-brand grid size-8 place-items-center rounded-xl text-[17px] text-white">
          K
        </span>
        <span className="hidden sm:inline">
          Knack<span className="text-brand">Up</span>
        </span>
      </Link>

      <div className="flex items-center gap-1 sm:gap-1.5">
        <span
          className="card tabular flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[14px] font-bold"
          aria-label={`${coins} coins`}
        >
          <motion.span
            key={coins}
            initial={reduce || coins === 0 ? false : { scale: 1.5, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 14 }}
            className="flex"
          >
            <Coin className="size-[18px]" />
          </motion.span>
          <RollingNumber value={coins} />
        </span>
        <span
          className="card tabular flex h-9 items-center gap-1 rounded-full px-2.5 text-[14px] font-bold"
          aria-label={`${streak} day streak`}
        >
          <Flame
            className={cn(
              "size-[18px]",
              streak > 0 ? "fill-[#ff8a1f] text-[#ff5a1f]" : "text-haze",
            )}
          />
          {streak}
        </span>
        <Link
          href="/profile"
          className="card flex h-9 items-center rounded-full px-0.5"
          aria-label={`Level ${level}, ${xpIntoLevel} of ${xpForNextLevel} XP`}
        >
          <LevelRing size={32} />
        </Link>
        <button
          onClick={() => {
            setSound(!sound);
            if (!sound) setTimeout(() => play("tap"), 30);
          }}
          className="card text-haze hover:text-paper grid size-9 place-items-center rounded-full"
          aria-label={sound ? "Turn sound off" : "Turn sound on"}
          aria-pressed={sound}
        >
          {sound ? <Volume2 className="size-[18px]" /> : <VolumeX className="size-[18px]" />}
        </button>
        <button
          onClick={() => setTheme(dark ? "light" : "dark")}
          className="card text-haze hover:text-paper grid size-9 place-items-center rounded-full"
          aria-label="Switch light or dark mode"
        >
          <Sun className="hidden size-[18px] dark:block" />
          <Moon className="size-[18px] dark:hidden" />
        </button>
      </div>
    </header>
  );
}
