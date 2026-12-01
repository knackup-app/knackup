"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Copy } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useEffect } from "react";
import type { Mission } from "@/content/missions";
import { Coin } from "@/components/layout/hud";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";

/** Rank from right answers, shown like a game's end-of-mission grade. */
const REPO = "https://github.com/knackup-app/knackup/tree/main/learn/L01-kubernetes-4-disasters";

const NL = String.fromCharCode(10);

const RANKS = ["Deckhand", "Bosun", "First mate", "Captain"];

function Stat({
  label,
  value,
  suffix,
  delay,
  color,
  reduce,
  icon,
}: {
  label: string;
  value: number;
  suffix?: string;
  delay: number;
  color: string;
  reduce: boolean;
  icon?: React.ReactNode;
}) {
  const v = useMotionValue(reduce ? value : 0);
  const text = useTransform(v, (n) => `${Math.round(n)}${suffix ?? ""}`);
  useEffect(() => {
    if (reduce) return;
    const a = animate(v, value, { duration: 0.9, ease: [0.16, 1, 0.3, 1], delay });
    const t = setTimeout(() => play("tick"), delay * 1000);
    return () => {
      a.stop();
      clearTimeout(t);
    };
  }, [v, value, delay, reduce]);
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, x: -40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1], delay }}
      className="flex items-center justify-between border-b border-white/10 py-3"
    >
      <span className="game text-[18px] font-semibold text-white/70">{label}</span>
      <span
        className={cn(
          "game tabular flex items-center gap-1.5 text-[28px] font-extrabold italic",
          color,
        )}
      >
        <motion.span>{text}</motion.span>
        {icon}
      </span>
    </motion.div>
  );
}

/** The debrief after a mission: a slammed-in title, a rank, then the rewards count up one by one. */
export function MissionResult({
  mission,
  xp,
  coins,
  correct,
}: {
  mission: Mission;
  xp: number;
  coins: number;
  correct: number;
}) {
  const reduce = useReducedMotion() ?? false;
  const rank = RANKS[Math.max(0, Math.min(3, correct))];

  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => play("coin"), 2100);
    return () => clearTimeout(t);
  }, [reduce]);

  return (
    <div className="-mx-4 flex flex-1 flex-col overflow-hidden rounded-none bg-[#0b0e14] px-4 pb-4 text-white sm:mx-0 sm:rounded-2xl sm:px-6">
      {/* Title band that wipes in across the screen */}
      <div className="relative mt-6">
        <motion.div
          initial={reduce ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.45, ease: [0.7, 0, 0.2, 1] }}
          style={{ originX: 0 }}
          className="absolute inset-y-1 -right-6 -left-6 -skew-y-2 bg-[#3cf0a0]"
          aria-hidden
        />
        <motion.h1
          initial={reduce ? false : { opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
          className="game relative py-3 text-center text-[48px] leading-none font-extrabold text-[#06281a] uppercase italic"
        >
          Disaster fixed!
        </motion.h1>
      </div>
      <motion.p
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
        className="game mt-4 text-center text-[18px] font-semibold text-white/75"
      >
        {mission.district} is back online
      </motion.p>

      {/* Rank stamp */}
      <motion.div
        initial={reduce ? false : { scale: 2.4, rotate: -20, opacity: 0 }}
        animate={{ scale: 1, rotate: -6, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 16, delay: 0.9 }}
        className="mx-auto mt-5 rounded-lg border-[3px] border-[#ffc23d] px-4 py-1.5 text-center"
      >
        <p className="game text-[13px] font-semibold text-[#ffc23d]/80">Rank</p>
        <p className="game text-[34px] leading-none font-extrabold text-[#ffc23d] uppercase italic">
          {rank}
        </p>
      </motion.div>

      {/* Rewards, one line at a time */}
      <div className="mt-6">
        <Stat
          label="Right calls"
          value={correct}
          suffix=" / 3"
          delay={1.3}
          color="text-white"
          reduce={reduce}
        />
        <Stat label="XP earned" value={xp} delay={1.6} color="text-[#7fb2ff]" reduce={reduce} />
        <Stat
          label="Coins"
          value={coins}
          delay={1.9}
          color="text-[#ffc23d]"
          reduce={reduce}
          icon={<Coin className="size-6" />}
        />
      </div>

      {/* Skill unlocked */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 2.3 }}
        className="mt-5 rounded-xl bg-[#121826] p-4 ring-1 ring-[#3cf0a0]/40"
      >
        <p className="game text-[14px] font-semibold text-[#3cf0a0]">Skill unlocked</p>
        <p className="game text-[24px] leading-tight font-extrabold uppercase italic">
          {mission.concept}
        </p>
        <p className="mt-1 text-[15px] leading-snug text-white/75">{mission.oneLine}</p>
      </motion.div>

      {/* The same commands from the story, to try on a real cluster */}
      <motion.div
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.6 }}
        className="mt-4"
      >
        <div className="flex items-center justify-between">
          <p className="game text-[15px] font-semibold text-white/70">Try it on your laptop</p>
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(mission.commands.join(NL));
              toast("Commands copied");
            }}
            className="game flex min-h-11 items-center gap-1.5 px-2 text-[14px] font-semibold text-[#3cf0a0]"
          >
            <Copy className="size-4" /> Copy
          </button>
        </div>
        <pre className="overflow-x-auto rounded-lg bg-[#05080d] p-3 font-mono text-[12px] leading-relaxed text-[#cfe9db] ring-1 ring-white/10">
          {mission.commands.map((c) => `$ ${c}`).join(NL)}
        </pre>
        <a
          href={REPO}
          target="_blank"
          rel="noreferrer"
          className="mt-1.5 inline-block text-[13px] text-white/55 underline"
        >
          Full lab notes on GitHub
        </a>
      </motion.div>

      <div className="min-h-6 flex-1" />
      <Link
        href="/"
        onClick={() => play("whoosh")}
        className="game mt-6 flex min-h-14 -skew-x-6 items-center justify-center rounded-lg bg-[#ffc23d] text-[21px] font-extrabold text-[#2a1a00] uppercase italic transition-transform active:scale-[0.98]"
      >
        <span className="skew-x-6">Back to the harbor</span>
      </Link>
      <p className="mt-3 text-center text-[13px] text-white/55">
        The road to the next stop is opening.
      </p>
    </div>
  );
}
