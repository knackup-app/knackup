"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect } from "react";
import type { Mission } from "@/content/missions";
import { Coin } from "@/components/layout/hud";
import { Kubo } from "@/components/mascot";
import { play } from "@/lib/sound";

/** The reward: Kubo cheers, XP and coins count up inside the sentence, then back to the harbor. */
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
  const reduce = useReducedMotion();
  const xpV = useMotionValue(reduce ? xp : 0);
  const coinV = useMotionValue(reduce ? coins : 0);
  const xpText = useTransform(xpV, (v) => `${Math.round(v)} XP`);
  const coinText = useTransform(coinV, (v) => `${Math.round(v)}`);

  useEffect(() => {
    if (reduce) return;
    const a = animate(xpV, xp, { duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.5 });
    const b = animate(coinV, coins, { duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.7 });
    const t = setTimeout(() => play("coin"), 1500);
    return () => {
      a.stop();
      b.stop();
      clearTimeout(t);
    };
  }, [xp, coins, reduce, xpV, coinV]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.div
          initial={reduce ? false : { scale: 0.4, rotate: -12, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 14 }}
        >
          <Kubo mood="wow" size={130} />
        </motion.div>
        <motion.h1
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
          className="display text-heal mt-2 text-[44px] leading-tight font-bold"
        >
          Disaster fixed!
        </motion.h1>

        <p className="mt-3 max-w-sm text-[18px] leading-snug">
          {mission.district} is back online. You earned{" "}
          <motion.b className="tabular text-brand">{xpText}</motion.b>,{" "}
          <b className="tabular text-load inline-flex items-baseline gap-1">
            <motion.span>{coinText}</motion.span>
            <Coin className="size-[18px] self-center" />
          </b>{" "}
          and got {correct} of 3 answers right.
        </p>

        <p className="card mt-6 max-w-sm px-4 py-3 text-[15px] leading-snug">
          <span className="font-bold">You now know {mission.concept.toLowerCase()}. </span>
          <span className="text-haze">{mission.oneLine}</span>
        </p>
      </div>

      <Link
        href="/"
        onClick={() => play("whoosh")}
        style={{ ["--edge" as string]: "#0b7a5b" }}
        className="btn-3d display bg-heal mt-6 flex min-h-14 items-center justify-center rounded-2xl text-[20px] font-bold text-white"
      >
        Back to the harbor
      </Link>
      <p className="text-haze mt-3 text-center text-[13px]">
        Watch the road to the next stop open.
      </p>
    </div>
  );
}
