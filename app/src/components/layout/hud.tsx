"use client";

import { Flame } from "lucide-react";
import Link from "next/link";
import { levelFromXp } from "@/features/progress/xp";
import { useProgress } from "@/store/progress";
import { cn } from "@/lib/utils";

/** Top edge of the game: wordmark on the left, level, XP and streak on the right. */
export function Hud({ className }: { className?: string }) {
  const { xp, streak } = useProgress();
  const { level, xpIntoLevel, xpForNextLevel } = levelFromXp(xp);
  const pct = Math.round((xpIntoLevel / xpForNextLevel) * 100);

  return (
    <header
      className={cn(
        "pointer-events-none flex items-start justify-between gap-3 px-4 pt-[max(14px,env(safe-area-inset-top))]",
        className,
      )}
    >
      <Link
        href="/"
        className="display text-paper pointer-events-auto text-[26px] leading-none font-extrabold tracking-wide uppercase"
      >
        Knack<span className="text-heal">Up</span>
      </Link>

      <div className={cn("pointer-events-auto flex items-center gap-2")}>
        <Link
          href="/profile"
          aria-label={`Level ${level}, ${xpIntoLevel} of ${xpForNextLevel} XP`}
          className="bg-night/80 ring-street flex h-9 items-center gap-2 rounded-full py-1 pr-3 pl-1 shadow-[0_4px_16px_rgba(0,0,0,0.35)] ring-1 backdrop-blur-sm"
        >
          <span className="display bg-load text-ink grid size-7 place-items-center rounded-full text-[15px] font-extrabold">
            {level}
          </span>
          <span className="tabular text-paper text-[12px] font-semibold">
            {xpIntoLevel}/{xpForNextLevel}
          </span>
          <span className="bg-street relative h-1.5 w-10 overflow-hidden rounded-full">
            <span
              className="bg-load absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-[var(--ease-out-expo)]"
              style={{ width: `${pct}%` }}
            />
          </span>
        </Link>
        <span
          aria-label={`${streak} day streak`}
          className="tabular bg-night/80 ring-street flex h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold shadow-[0_4px_16px_rgba(0,0,0,0.35)] ring-1 backdrop-blur-sm"
        >
          <Flame
            className={cn("size-4", streak > 0 ? "text-load" : "text-haze")}
            strokeWidth={2.25}
          />
          {streak}
        </span>
      </div>
    </header>
  );
}
