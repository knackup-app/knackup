"use client";

import { ArrowRight, Lock, RotateCcw } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MISSION_XP, missions, type MissionId } from "@/content/missions";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Hud } from "@/components/layout/hud";
import { missionStatuses, useProgress } from "@/store/progress";
import { CityMap, REVEAL_SECONDS } from "./city-map";

export function HomeScreen() {
  const { records, hydrated, justCleared, consumeJustCleared } = useProgress();
  const statuses = missionStatuses(records);
  const liveId = missions.find((m) => statuses[m.id] === "live")?.id ?? null;
  const [picked, setPicked] = useState<MissionId | null>(null);
  // Next.js may keep this screen mounted while it is hidden. Only arm the fog-lift once it is really on screen.
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOnScreen(true));
    return () => {
      cancelAnimationFrame(id);
      setOnScreen(false);
    };
  }, []);
  const revealing = hydrated && onScreen ? justCleared : null;
  const reduce = useReducedMotion();

  const selected = picked ?? liveId ?? "server-down";
  const mission = missions.find((m) => m.id === selected)!;
  const status = statuses[selected];
  const allClear = !liveId;

  // Play the fog-lift once for a mission that was just cleared.
  useEffect(() => {
    if (!revealing) return;
    const t = setTimeout(consumeJustCleared, 3600);
    return () => clearTimeout(t);
  }, [revealing, consumeJustCleared]);

  const blocker = missions.find((m) => statuses[m.id] === "live");

  return (
    <div className="bg-night relative mx-auto flex h-dvh w-full max-w-[480px] flex-col overflow-hidden lg:max-w-none">
      <section
        aria-label="City"
        className="relative flex-1 lg:absolute lg:inset-0 lg:right-[480px]"
      >
        {/* On laptops the map box keeps its own shape and the city keeps going around it. */}
        <div className="absolute inset-0 lg:inset-y-0 lg:right-auto lg:left-1/2 lg:aspect-[400/560] lg:h-full lg:-translate-x-1/2">
          <CityMap
            statuses={statuses}
            selected={selected}
            revealing={revealing}
            onSelect={setPicked}
          />
        </div>
        <AnimatePresence>
          {revealing && (
            <motion.p
              key="restored"
              initial={reduce ? false : { opacity: 0, y: 12, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 0.6,
                ease: [0.16, 1, 0.3, 1],
                delay: reduce ? 0 : REVEAL_SECONDS + 0.2,
              }}
              className="display text-heal pointer-events-none absolute inset-x-0 top-[13%] z-10 text-center text-[44px] leading-none font-black uppercase [text-shadow:0_6px_30px_rgba(0,0,0,0.8)] lg:text-[72px]"
            >
              District restored
            </motion.p>
          )}
        </AnimatePresence>
      </section>
      <Hud className="absolute inset-x-0 top-0 z-20" />

      <section
        aria-live="polite"
        aria-label="Mission briefing"
        className="bg-paper text-ink relative z-10 -mt-5 rounded-t-[22px] shadow-[0_-12px_40px_rgba(0,0,0,0.45)] lg:absolute lg:right-8 lg:bottom-8 lg:mt-0 lg:w-[420px] lg:overflow-hidden lg:rounded-[22px] lg:shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
      >
        <div className="bg-ink/15 mx-auto mt-2.5 h-1 w-10 rounded-full" aria-hidden />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={allClear && !picked ? "all-clear" : selected}
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="px-5 pt-3 pb-4"
          >
            {allClear && !picked ? (
              <>
                <h1 className="display text-[38px] leading-[0.95] font-black uppercase">
                  The city is safe
                </h1>
                <p className="text-ink-soft mt-2 text-[15px] leading-snug">
                  All four disasters are fixed. New districts open with the next video. Replay any
                  mission to sharpen your answers.
                </p>
              </>
            ) : (
              <>
                <h1 className="display text-[40px] leading-[0.92] font-black uppercase">
                  {mission.title}
                </h1>
                <p className="tabular text-ink-soft mt-1.5 text-[13px] font-semibold">
                  {mission.district} · Mission {mission.number} of 4 ·{" "}
                  {status === "cleared" ? "Cleared" : `+${MISSION_XP} XP`}
                </p>
                <p className="text-ink/85 mt-2.5 text-[15px] leading-snug">{mission.hook}</p>

                {status === "locked" ? (
                  <p className="border-ink/25 text-ink-soft mt-4 flex min-h-14 items-center gap-2 rounded-xl border border-dashed px-4 text-[15px] font-semibold">
                    <Lock className="size-4 shrink-0" />
                    Fix {blocker?.district ?? "the live district"} first to clear the fog here.
                  </p>
                ) : (
                  <Link
                    href={`/mission/${mission.id}`}
                    className="group bg-ink text-paper mt-4 flex min-h-14 items-center justify-between rounded-xl px-5 shadow-[0_8px_20px_rgba(15,20,32,0.35)] transition-transform duration-150 active:scale-[0.98]"
                  >
                    <span className="display text-[22px] font-extrabold tracking-wider uppercase">
                      {status === "cleared" ? "Replay mission" : "Start mission"}
                    </span>
                    {status === "cleared" ? (
                      <RotateCcw className="size-5" />
                    ) : (
                      <ArrowRight className="size-5 transition-transform duration-200 group-hover:translate-x-1" />
                    )}
                  </Link>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
        <BottomNav tone="paper" />
      </section>
    </div>
  );
}
