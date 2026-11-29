"use client";

import { ArrowRight, Check, Lock, Zap } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { MISSION_XP, missions } from "@/content/missions";
import { AppShell } from "@/components/layout/bottom-nav";
import { Coin } from "@/components/layout/hud";
import { play } from "@/lib/sound";
import { MISSION_COINS, missionStatuses, useProgress } from "@/store/progress";
import { cn } from "@/lib/utils";

/** What later seasons will teach (from the channel's series plan). Shown as coming, never as playable. */
const upcoming = [
  {
    season: 2,
    title: "Database, login and secrets",
    tags: ["StatefulSet", "Secrets", "PersistentVolume"],
  },
  { season: 3, title: "Status checker at scale", tags: ["CronJob", "Autoscaling"] },
  { season: 4, title: "Monitoring and alerts", tags: ["Prometheus", "Grafana", "Alerts"] },
  { season: 5, title: "Auto deploy on every push", tags: ["Helm", "GitOps", "CI/CD"] },
  { season: 6, title: "Go live on managed Kubernetes", tags: ["Cloud", "Ingress", "TLS"] },
];

/** The roadmap: Season 1 stops as a vertical path, later seasons waiting below. */
export function MissionLog() {
  const records = useProgress((s) => s.records);
  const statuses = missionStatuses(records);
  const cleared = missions.filter((m) => statuses[m.id] === "cleared").length;
  const reduce = useReducedMotion();

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl pt-2">
        <h1 className="display text-[36px] leading-tight font-bold">Your roadmap</h1>
        <p className="tabular text-haze mt-1 text-[15px]">
          Kubernetes, one real disaster at a time. Season 1: {cleared} of 4 stops fixed.
        </p>

        <div className="bg-street mt-4 h-3 overflow-hidden rounded-full" aria-hidden>
          <motion.div
            className="bg-heal h-full rounded-full"
            initial={reduce ? false : { width: 0 }}
            animate={{ width: `${(cleared / 4) * 100}%` }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        <h2 className="display mt-8 text-[22px] font-bold">Season 1: Harbor Island</h2>
        <ol className="relative mt-4">
          <span
            className="bg-street absolute top-4 bottom-4 left-[23px] w-1 rounded-full"
            aria-hidden
          />
          {missions.map((m, i) => {
            const st = statuses[m.id];
            const best = records[m.id]?.bestScore;
            return (
              <motion.li
                key={m.id}
                initial={reduce ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.07, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="relative flex gap-4 pb-4"
              >
                <span
                  className={cn(
                    "border-night relative z-10 grid size-12 shrink-0 place-items-center rounded-full border-4",
                    st === "cleared" && "bg-heal text-white",
                    st === "live" &&
                      "bg-brand text-white shadow-[0_0_0_6px_color-mix(in_srgb,var(--brand)_25%,transparent)]",
                    st === "locked" && "bg-street text-haze",
                  )}
                >
                  {st === "cleared" ? (
                    <Check className="size-6" strokeWidth={3} />
                  ) : st === "live" ? (
                    <Zap className="size-6 fill-white" />
                  ) : (
                    <Lock className="size-5" />
                  )}
                </span>
                <div
                  className={cn(
                    "card min-w-0 flex-1 p-4",
                    st === "live" && "ring-brand ring-2",
                    st === "locked" && "opacity-75",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="display text-[21px] leading-tight font-bold">{m.title}</h3>
                      <p className="text-haze text-[13px] font-medium">
                        Stop {m.number} · {m.district}
                      </p>
                    </div>
                    <span className="tabular bg-street flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold">
                      {st === "cleared" && best !== undefined ? (
                        `Best ${best}/3`
                      ) : (
                        <>
                          +{MISSION_XP} XP · <Coin className="size-3.5" /> {MISSION_COINS}
                        </>
                      )}
                    </span>
                  </div>
                  <ul className="mt-2.5 flex flex-wrap gap-1.5">
                    {[
                      m.concept,
                      ...m.commands.slice(0, 1).map((c) => c.split(" ").slice(0, 2).join(" ")),
                    ].map((t) => (
                      <li
                        key={t}
                        className="border-line text-haze rounded-md border px-2 py-0.5 font-mono text-[11px]"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                  {st !== "locked" ? (
                    <Link
                      href={`/mission/${m.id}`}
                      onClick={() => play("whoosh")}
                      className={cn(
                        "mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-[15px] font-bold",
                        st === "live" ? "bg-brand text-white" : "bg-street text-paper",
                      )}
                    >
                      {st === "live" ? "Start" : "Replay"} <ArrowRight className="size-4" />
                    </Link>
                  ) : (
                    <p className="text-haze mt-3 text-[13px] font-semibold">
                      Opens after stop {m.number - 1}.
                    </p>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ol>

        <h2 className="display mt-6 text-[22px] font-bold">Coming next</h2>
        <p className="text-haze text-[14px]">
          A new season opens with each new long video on the channel.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {upcoming.map((s) => (
            <li key={s.season} className="border-line rounded-[20px] border-2 border-dashed p-4">
              <p className="text-brand text-[13px] font-bold">Season {s.season}</p>
              <h3 className="display text-[19px] leading-tight font-bold">{s.title}</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {s.tags.map((t) => (
                  <li
                    key={t}
                    className="bg-street text-haze rounded-md px-2 py-0.5 text-[12px] font-semibold"
                  >
                    {t}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
