"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect } from "react";
import type { Mission } from "@/content/missions";

/** The reward: a short cheer, XP counting up inside the sentence, then back to the city to watch the fog lift. */
export function MissionResult({ mission, earned, correct }: { mission: Mission; earned: number; correct: number }) {
  const reduce = useReducedMotion();
  const xp = useMotionValue(reduce ? earned : 0);
  const shown = useTransform(xp, (v) => `${Math.round(v)} XP`);

  useEffect(() => {
    if (reduce) return;
    const c = animate(xp, earned, { duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.5 });
    return () => c.stop();
  }, [earned, reduce, xp]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-center">
        <motion.h1
          initial={reduce ? false : { opacity: 0, scale: 1.25, filter: "blur(10px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="display text-[72px] leading-[0.84] font-black text-heal uppercase"
        >
          Disaster
          <br />
          fixed
        </motion.h1>

        <p className="mt-6 text-[19px] leading-snug text-paper">
          {mission.district} is back online. You earned{" "}
          <motion.b className="tabular text-load">{shown}</motion.b> and got {correct} of 3 answers right.
        </p>

        <p className="mt-6 border-l-0 text-[16px] leading-snug text-haze">
          <span className="font-semibold text-paper">You now know {mission.concept.toLowerCase()}. </span>
          {mission.oneLine}
        </p>
      </div>

      <Link
        href="/"
        className="mt-6 flex min-h-14 items-center justify-center rounded-xl bg-paper text-ink active:scale-[0.98]"
      >
        <span className="display text-[22px] font-extrabold tracking-wider uppercase">Back to the city</span>
      </Link>
      <p className="mt-3 text-center text-[13px] text-haze">Watch {mission.district} light up.</p>
    </div>
  );
}
