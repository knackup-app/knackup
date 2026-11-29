"use client";

import { Check, ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import { missions } from "@/content/missions";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Hud } from "@/components/layout/hud";
import { missionStatuses, useProgress } from "@/store/progress";
import { cn } from "@/lib/utils";

/** The mission log: every disaster in order, with its state and best score. */
export function MissionLog() {
  const records = useProgress((s) => s.records);
  const statuses = missionStatuses(records);
  const cleared = missions.filter((m) => statuses[m.id] === "cleared").length;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
      <Hud />
      <main className="flex-1 px-5 pt-8 pb-6">
        <h1 className="display text-[52px] leading-[0.88] font-black uppercase">Mission log</h1>
        <p className="tabular mt-2 text-[15px] text-haze">
          {cleared} of {missions.length} disasters fixed in Season 1: Kubernetes basics.
        </p>

        <ol className="mt-8">
          {missions.map((m, i) => {
            const st = statuses[m.id];
            const best = records[m.id]?.bestScore;
            const row = (
              <div className="flex items-center gap-4 py-4">
                <span
                  className={cn(
                    "display tabular grid size-12 shrink-0 place-items-center rounded-full text-[22px] font-black",
                    st === "cleared" && "bg-heal text-ink",
                    st === "live" && "bg-danger text-ink shadow-[0_0_24px_rgba(255,59,107,0.45)]",
                    st === "locked" && "bg-block text-haze ring-1 ring-street",
                  )}
                >
                  {st === "cleared" ? <Check className="size-6" strokeWidth={3} /> : st === "locked" ? <Lock className="size-5" /> : m.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "display block text-[26px] leading-none font-extrabold uppercase",
                      st === "locked" && "text-haze",
                    )}
                  >
                    {m.title}
                  </span>
                  <span className="tabular mt-1 block text-[13px] text-haze">
                    {m.district} · {m.concept}
                    {st === "cleared" && best !== undefined ? ` · best ${best}/3` : ""}
                    {st === "live" ? " · ready now" : ""}
                  </span>
                </span>
                {st !== "locked" && <ChevronRight className="size-5 shrink-0 text-haze" />}
              </div>
            );
            return (
              <li key={m.id} className={cn(i > 0 && "border-t border-street")}>
                {st === "locked" ? (
                  <div aria-label={`${m.title}, locked`}>{row}</div>
                ) : (
                  <Link href={`/mission/${m.id}`} className="block rounded-lg transition-colors hover:bg-block/60">
                    {row}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>

        <p className="mt-8 rounded-xl px-4 py-3.5 text-[14px] leading-snug text-haze ring-1 ring-street">
          Each mission comes from a long video on DevOps with Rajesh. A new district opens with every new video.
        </p>
      </main>
      <div className="sticky bottom-0 border-t border-street">
        <BottomNav />
      </div>
    </div>
  );
}
