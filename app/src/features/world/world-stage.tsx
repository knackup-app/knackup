"use client";

import { ArrowRight, Lock, Move3d, RotateCcw } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Coin } from "@/components/layout/hud";
import type { Island } from "@/content/islands";
import type { Mission } from "@/content/missions";
import { MISSION_XP, type MissionId } from "@/content/missions";
import { play } from "@/lib/sound";
import { MISSION_COINS, type MissionStatus } from "@/store/progress";
import { cn } from "@/lib/utils";

const HarborWorld = dynamic(() => import("./harbor-world"), {
  ssr: false,
  loading: () => <Loading />,
});

function Loading() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <p className="game text-[15px] font-semibold text-white/80 italic">Loading Harbor Island…</p>
    </div>
  );
}

/**
 * Home hero: the 3D island with a game HUD on top.
 * Pick a stop by tapping its light pillar or the list; drag to look around.
 */
export function WorldStage({
  island,
  statuses,
  selected,
  onSelect,
}: {
  island: Island;
  statuses: Record<MissionId, MissionStatus>;
  selected: MissionId;
  onSelect: (id: MissionId) => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const wrap = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);
  // Stop drawing frames when the world scrolls out of view (saves battery).
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const missions = island.missions;
  const m = missions.find((x) => x.id === selected) ?? missions[0];
  const st = statuses[m.id];
  const live = missions.find((x) => statuses[x.id] === "live");
  const cleared = missions.filter((x) => statuses[x.id] === "cleared").length;
  const pick = (id: MissionId) => {
    play(statuses[id] === "locked" ? "wrong" : "tap");
    onSelect(id);
  };

  return (
    <section
      className="overflow-hidden rounded-[22px] bg-[#0a0e18] text-white shadow-[var(--lift-shadow)]"
      aria-label={`${island.name} world`}
    >
      <div
        ref={wrap}
        className="relative h-[52svh] min-h-[340px] lg:h-[600px]"
        style={{ background: "linear-gradient(#f0a97c, #c98b7d 40%, #0f6a86 62%)" }}
      >
        <HarborWorld
          island={island.id}
          stops={missions.map((x) => x.id)}
          statuses={statuses}
          selected={selected}
          onSelect={pick}
          still={reduce}
          active={active}
          labels={labels}
        />
        <div ref={labels} className="pointer-events-none absolute inset-0" />

        {/* HUD: objective, top left */}
        <div className="pointer-events-none absolute top-3 left-3 rounded-lg bg-[#0a0e18]/70 px-3 py-2 backdrop-blur-sm">
          <h2 className="game" aria-label={`${island.season}: ${island.name}`}>
            <span className="block text-[13px] font-semibold text-white/70">{island.season}</span>
            <span className="block text-[22px] leading-none font-extrabold uppercase italic">
              {island.name}
            </span>
          </h2>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="flex gap-1">
              {missions.map((x) => (
                <span
                  key={x.id}
                  className={cn(
                    "h-1.5 w-5 -skew-x-12",
                    statuses[x.id] === "cleared"
                      ? "bg-[#3cf0a0]"
                      : statuses[x.id] === "live"
                        ? "bg-[#ffc23d]"
                        : "bg-white/25",
                  )}
                />
              ))}
            </div>
            <span className="game tabular text-[13px] font-semibold text-white/80">
              {cleared}/4 fixed
            </span>
          </div>
        </div>
        <p className="game pointer-events-none absolute top-3 right-3 flex items-center gap-1.5 rounded-lg bg-[#0a0e18]/60 px-2.5 py-1.5 text-[13px] font-semibold text-white/80">
          <Move3d className="size-4" /> Drag to look around
        </p>

        {/* Stop list (laptop) */}
        <ol className="absolute top-24 left-3 hidden w-56 space-y-1.5 lg:block">
          {missions.map((x) => {
            const s = statuses[x.id];
            return (
              <li key={x.id}>
                <button
                  onClick={() => pick(x.id)}
                  className={cn(
                    "game flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[15px] font-semibold backdrop-blur-sm transition-colors",
                    selected === x.id
                      ? "bg-white text-[#0a0e18]"
                      : "bg-[#0a0e18]/65 text-white hover:bg-[#0a0e18]/85",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded text-[13px] font-extrabold text-[#0a0e18]",
                      s === "cleared"
                        ? "bg-[#3cf0a0]"
                        : s === "live"
                          ? "bg-[#ffc23d]"
                          : "bg-[#8a94a8]",
                    )}
                  >
                    {s === "locked" ? <Lock className="size-3.5" /> : x.number}
                  </span>
                  <span className="truncate">{x.district}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Mission card: over the world on laptops */}
        <div className="absolute right-4 bottom-4 hidden w-[380px] lg:block">
          <MissionCard m={m} st={st} liveName={live?.district} reduce={reduce} />
        </div>
      </div>

      {/* Mission card: under the world on phones, so the page still scrolls easily */}
      <div className="p-3 lg:hidden">
        <MissionCard m={m} st={st} liveName={live?.district} reduce={reduce} />
      </div>
    </section>
  );
}

function MissionCard({
  m,
  st,
  liveName,
  reduce,
}: {
  m: Mission;
  st: MissionStatus;
  liveName?: string;
  reduce: boolean;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={m.id}
        initial={reduce ? false : { opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={reduce ? undefined : { opacity: 0, x: -16, transition: { duration: 0.12 } }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-xl bg-[#121826]/90 p-4 ring-1 ring-white/10 backdrop-blur-md"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="game text-[14px] font-semibold text-white/65">
            Stop {m.number} · {m.district}
          </p>
          <span className="game tabular flex items-center gap-1 text-[14px] font-semibold text-[#ffc23d]">
            +{MISSION_XP} XP · <Coin className="size-4" /> {MISSION_COINS}
          </span>
        </div>
        <h3 className="game mt-0.5 text-[30px] leading-[0.95] font-extrabold uppercase italic">
          {m.title}
        </h3>
        <p className="mt-2 text-[14px] leading-snug text-white/75">{m.hook}</p>
        {st === "locked" ? (
          <p className="game mt-3 flex min-h-12 items-center gap-2 rounded-lg bg-white/8 px-4 text-[15px] font-semibold text-white/70">
            <Lock className="size-4" /> Fix {liveName ?? "the previous stop"} first
          </p>
        ) : (
          <Link
            href={`/mission/${m.id}`}
            onClick={() => play("whoosh")}
            className={cn(
              "game mt-3 flex min-h-12 -skew-x-6 items-center justify-center gap-2 rounded-lg text-[20px] font-extrabold uppercase italic transition-transform active:scale-[0.97]",
              st === "cleared" ? "bg-[#3cf0a0] text-[#06281a]" : "bg-[#ffc23d] text-[#2a1a00]",
            )}
          >
            <span className="flex skew-x-6 items-center gap-2">
              {st === "cleared" ? (
                <>
                  <RotateCcw className="size-5" /> Replay
                </>
              ) : (
                <>
                  Start mission <ArrowRight className="size-5" />
                </>
              )}
            </span>
          </Link>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
