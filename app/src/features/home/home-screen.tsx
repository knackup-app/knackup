"use client";

import { ArrowRight, Check, Lock, RotateCcw, Timer, TrendingUp } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MISSION_XP, missions, type MissionId } from "@/content/missions";
import { AppShell } from "@/components/layout/bottom-nav";
import { Coin } from "@/components/layout/hud";
import { KUBO_TIPS, KuboSays, type Mood } from "@/components/mascot";
import { HarborMap } from "@/features/map/harbor-map";
import { celebrate } from "@/lib/celebrate";
import { play } from "@/lib/sound";
import {
  CHALLENGE_COINS_PER_ANSWER,
  MISSION_COINS,
  missionStatuses,
  today,
  useProgress,
  weekCompare,
} from "@/store/progress";
import { cn } from "@/lib/utils";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** Time left until midnight, updated every second. */
function useCountdown(enabled: boolean) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      setLeft(Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000)));
    };
    const id = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(id);
      clearTimeout(first);
    };
  }, [enabled]);
  return left;
}

export function HomeScreen() {
  const {
    records,
    hydrated,
    justCleared,
    consumeJustCleared,
    streak,
    lastPlayed,
    xpByDay,
    lastChallenge,
  } = useProgress();
  const statuses = missionStatuses(records);
  const live = missions.find((m) => statuses[m.id] === "live");
  const [picked, setPicked] = useState<MissionId | null>(null);
  const selectedId = picked ?? live?.id ?? "server-down";
  const selected = missions.find((m) => m.id === selectedId)!;
  const selStatus = statuses[selectedId];
  const reduce = useReducedMotion();
  // Dates are read only in the browser (after saved progress loads), never while the server pre-builds the page.
  const playedToday = hydrated && lastPlayed === today();
  const challengeDone = hydrated && lastChallenge === today();
  const left = useCountdown(hydrated);
  const { thisWeek, lastWeek } = hydrated ? weekCompare(xpByDay) : { thisWeek: 0, lastWeek: 0 };
  const cleared = missions.filter((m) => statuses[m.id] === "cleared").length;

  // Celebrate a fresh clear once, when this screen is really on screen.
  const [celebrating, setCelebrating] = useState<MissionId | null>(null);
  useEffect(() => {
    if (!hydrated || !justCleared) return;
    const id = requestAnimationFrame(() => {
      setCelebrating(justCleared);
      consumeJustCleared();
      play("levelUp");
      if (!reduce) celebrate();
    });
    return () => cancelAnimationFrame(id);
  }, [hydrated, justCleared, consumeJustCleared, reduce]);

  const doneMission = celebrating ? missions.find((m) => m.id === celebrating) : null;
  let mood: Mood = "happy";
  let line: string;
  if (!hydrated) line = "Ahoy! Welcome to Harbor Island.";
  else if (doneMission) {
    mood = "wow";
    line = live
      ? `${doneMission.district} is fixed! The road to ${live.district} is open.`
      : `${doneMission.district} is fixed! You cleared the whole island!`;
  } else if (!live) line = "You fixed the whole island! Season 2 sails in with the next video.";
  else if (streak === 0)
    line = "Ahoy, I'm Kubo! Tap the glowing stop on the map to start your first mission.";
  else if (playedToday)
    line = `Nice! Your ${streak}-day streak is safe today. Want the daily challenge too?`;
  else {
    mood = "think";
    line = `One mission today keeps your ${streak}-day streak alive. Let's go!`;
  }

  // Monday to Sunday of this week.
  const week = !hydrated
    ? []
    : (() => {
        const now = new Date();
        const monday = new Date(now);
        monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
        return ["M", "T", "W", "T", "F", "S", "S"].map((label, i) => {
          const d = new Date(monday);
          d.setDate(monday.getDate() + i);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          return {
            label,
            key,
            played: (xpByDay[key] ?? 0) > 0,
            isToday: key === today(),
            future: d > now,
          };
        });
      })();

  const hms =
    left === null ? null : [Math.floor(left / 3600), Math.floor((left % 3600) / 60), left % 60];

  return (
    <AppShell>
      <div className="grid gap-5 pt-2 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6">
        {/* Left column: greeting + roadmap */}
        <section className="min-w-0 space-y-4">
          <div>
            <h1 className="display text-[30px] leading-tight font-bold lg:text-[36px]">
              {hydrated ? greeting() : "Ahoy"}, captain
            </h1>
            <KuboSays mood={mood} className="mt-2" tips={KUBO_TIPS}>
              {line}
            </KuboSays>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-4 pb-3">
              <div>
                <h2 className="display text-[20px] font-bold">Season 1: Harbor Island</h2>
                <p className="tabular text-haze text-[13px] font-medium">
                  {cleared} of 4 stops fixed
                </p>
              </div>
              <div className="flex gap-1" aria-hidden>
                {missions.map((m) => (
                  <span
                    key={m.id}
                    className={cn(
                      "h-2 w-6 rounded-full",
                      statuses[m.id] === "cleared"
                        ? "bg-heal"
                        : statuses[m.id] === "live"
                          ? "bg-brand"
                          : "bg-street",
                    )}
                  />
                ))}
              </div>
            </div>
            <div className="bg-sea relative">
              <div className="mx-auto max-w-[520px]">
                <HarborMap
                  statuses={statuses}
                  selected={selectedId}
                  justCleared={celebrating}
                  onSelect={(id) => {
                    play(statuses[id] === "locked" ? "wrong" : "tap");
                    setPicked(id);
                  }}
                />
              </div>
            </div>

            {/* Selected stop */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={selectedId}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="border-line border-t px-5 py-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="display text-[22px] leading-tight font-bold">
                      {selected.title}
                    </h3>
                    <p className="text-haze text-[13px] font-medium">
                      Stop {selected.number} · {selected.district} · {selected.concept}
                    </p>
                  </div>
                  <span className="tabular bg-street flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-bold">
                    +{MISSION_XP} XP · <Coin className="size-4" /> {MISSION_COINS}
                  </span>
                </div>
                <p className="text-paper/85 mt-2 text-[15px] leading-snug">{selected.hook}</p>
                {selStatus === "locked" ? (
                  <p className="bg-street text-haze mt-3 flex min-h-12 items-center gap-2 rounded-xl px-4 text-[14px] font-semibold">
                    <Lock className="size-4" /> Fix {live?.district ?? "the previous stop"} first to
                    open this road.
                  </p>
                ) : (
                  <Link
                    href={`/mission/${selected.id}`}
                    onClick={() => play("whoosh")}
                    style={{
                      ["--edge" as string]: selStatus === "cleared" ? "#0b7a5b" : "#0f4fd1",
                    }}
                    className={cn(
                      "btn-3d display mt-3 flex min-h-13 items-center justify-center gap-2 rounded-2xl text-[19px] font-bold text-white",
                      selStatus === "cleared" ? "bg-heal" : "bg-brand",
                    )}
                  >
                    {selStatus === "cleared" ? (
                      <>
                        <RotateCcw className="size-5" /> Replay mission
                      </>
                    ) : (
                      <>
                        Start mission <ArrowRight className="size-5" />
                      </>
                    )}
                  </Link>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* Right column: challenge, week, you vs last week */}
        <aside className="space-y-4 lg:pt-[60px]">
          <div
            className="overflow-hidden rounded-[20px] p-5 text-white shadow-[var(--lift-shadow)]"
            style={{ background: "linear-gradient(135deg, #2a6bff 0%, #7a4dff 100%)" }}
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="display text-[24px] leading-tight font-bold">Daily challenge</h2>
                  <p className="mt-0.5 text-[14px] text-white/85">
                    5 quick questions. 15 seconds each.
                  </p>
                </div>
                <span className="tabular flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[13px] font-bold">
                  <Coin className="size-4" /> up to {5 * CHALLENGE_COINS_PER_ANSWER}
                </span>
              </div>
              <div className="mt-4 flex items-center gap-2" aria-label="Time left today">
                <Timer className="size-4 text-white/80" />
                <span className="text-[13px] text-white/80">Resets in</span>
                {hms ? (
                  <span className="tabular display flex gap-1 text-[18px] font-bold">
                    {hms.map((v, i) => (
                      <span
                        key={i}
                        className="min-w-[34px] rounded-md bg-white/20 px-1.5 text-center"
                      >
                        {String(v).padStart(2, "0")}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="h-6 w-28 rounded-md bg-white/20" />
                )}
              </div>
              {challengeDone ? (
                <p className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white/20 text-[15px] font-bold">
                  <Check className="size-5" /> Done for today. New one at midnight.
                </p>
              ) : (
                <Link
                  href="/challenge"
                  onClick={() => play("whoosh")}
                  style={{ ["--edge" as string]: "#c9d6ff" }}
                  className="btn-3d display mt-4 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white text-[18px] font-bold text-[#1f45d6]"
                >
                  Play now <ArrowRight className="size-5" />
                </Link>
              )}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="display text-[20px] font-bold">This week</h2>
              <span className="tabular text-haze text-[13px] font-semibold">
                {week.filter((d) => d.played).length} of 7 days
              </span>
            </div>
            <ol className="mt-3 grid grid-cols-7 gap-1.5">
              {week.map((d) => (
                <li key={d.key} className="flex flex-col items-center gap-1">
                  <span
                    className={cn(
                      "text-[12px] font-semibold",
                      d.isToday ? "text-brand" : "text-haze",
                    )}
                  >
                    {d.label}
                  </span>
                  <span
                    className={cn(
                      "grid size-9 place-items-center rounded-full text-[12px] font-bold transition-colors",
                      d.played
                        ? "bg-heal text-white"
                        : d.isToday
                          ? "border-brand text-brand border-2 border-dashed"
                          : "bg-street text-haze",
                      d.future && "opacity-60",
                    )}
                    aria-label={`${d.key}: ${d.played ? "played" : "not played"}`}
                  >
                    {d.played ? <Check className="size-4" strokeWidth={3} /> : null}
                  </span>
                </li>
              ))}
            </ol>
            <p className="text-haze mt-3 text-[13px] leading-snug">
              {streak > 0
                ? `${streak}-day streak. Play every day to grow it.`
                : "Play today to start your streak."}
            </p>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-heal size-5" />
              <h2 className="display text-[20px] font-bold">You vs last week</h2>
            </div>
            <div className="mt-3 space-y-2.5">
              {[
                { label: "This week", v: thisWeek, color: "bg-brand" },
                { label: "Last week", v: lastWeek, color: "bg-haze/50" },
              ].map((row) => (
                <div key={row.label}>
                  <div className="tabular flex justify-between text-[13px] font-semibold">
                    <span>{row.label}</span>
                    <span>{row.v} XP</span>
                  </div>
                  <div className="bg-street mt-1 h-2.5 overflow-hidden rounded-full">
                    <motion.div
                      className={cn("h-full rounded-full", row.color)}
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.min(100, (row.v / Math.max(thisWeek, lastWeek, 1)) * 100)}%`,
                      }}
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-haze mt-3 text-[13px]">
              {thisWeek > lastWeek
                ? "You are ahead of last week. Keep going!"
                : "Beat last week: one mission is 100+ XP."}
            </p>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
