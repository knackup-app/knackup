"use client";

import { AnimatePresence } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { play } from "@/lib/sound";
import { Goals, LiveLog, Pod, nextLogId, podName, type LogLine } from "./parts";

const MIN = 2;
const MAX = 10;
const TARGET = 50;
const PEAK_GOAL = 8;

/** Mission 3: drag the crowd up and down and watch the autoscaler add and remove copies. */
export function AutoscaleGame({ onComplete }: { onComplete: () => void }) {
  const [crowd, setCrowd] = useState(10);
  const [count, setCount] = useState(MIN);
  const [peak, setPeak] = useState(MIN);
  const [backDown, setBackDown] = useState(false);
  const [log, setLog] = useState<LogLine[]>([
    { id: nextLogId(), text: "hpa/knackup  cpu 10%/50%  min 2  max 10", tone: "ok" as const },
  ]);
  const cpu = Math.min(100, Math.round((crowd * 9) / count));
  const say = (text: string, tone?: "ok" | "bad" | "warn", plain = false) =>
    setLog((l) => [...l, { id: nextLogId(), text, tone, plain }]);

  // Latest values for the autoscaler loop below (kept in refs so the loop never restarts).
  const cpuRef = useRef(cpu);
  const countRef = useRef(count);
  const peakRef = useRef(peak);
  const crowdRef = useRef(crowd);
  useEffect(() => {
    cpuRef.current = cpu;
    countRef.current = count;
    peakRef.current = peak;
    crowdRef.current = crowd;
  }, [cpu, count, peak, crowd]);

  // The autoscaler loop: checks CPU every 0.9 s, like the HPA does every few seconds.
  useEffect(() => {
    const t = setInterval(() => {
      const c = cpuRef.current;
      let n = countRef.current;
      if (c > TARGET && n < MAX) {
        n += 1;
        setCount(n);
        setPeak((p) => Math.max(p, n));
        say(`cpu ${c}% > 50%  scale up to ${n}`, "warn");
        play("tap");
      } else if (c < 25 && n > MIN) {
        n -= 1;
        setCount(n);
        say(`cpu ${c}% low  scale down to ${n}`, "ok");
      }
      if (peakRef.current >= PEAK_GOAL && n <= 3 && crowdRef.current <= 25) setBackDown(true);
    }, 900);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (backDown) onComplete();
  }, [backDown, onComplete]);

  const tone = cpu > 80 ? "danger" : cpu > TARGET ? "load" : "heal";

  return (
    <div className="space-y-5">
      <div className="bg-block ring-street rounded-2xl p-4 ring-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="display text-[18px] font-bold">Rush Market</p>
          <p className="tabular text-haze text-[13px]">
            copies <b className="text-paper">{count}</b> / {MAX}
          </p>
        </div>

        <div className="mt-3">
          <div className="text-haze flex items-center justify-between text-[12px] font-semibold tracking-wider uppercase">
            <span>Average CPU</span>
            <span
              className={cn(
                "tabular",
                tone === "danger" ? "text-danger" : tone === "load" ? "text-load" : "text-heal",
              )}
            >
              {cpu}%
            </span>
          </div>
          <div className="bg-street relative mt-1.5 h-3 overflow-hidden rounded-full" aria-hidden>
            <div
              className={cn(
                "h-full rounded-full transition-[width,background-color] duration-500 ease-[var(--ease-out-expo)]",
                tone === "danger" ? "bg-danger" : tone === "load" ? "bg-load" : "bg-heal",
              )}
              style={{ width: `${cpu}%` }}
            />
            <span className="bg-paper/70 absolute inset-y-0 left-1/2 w-0.5" />
          </div>
          <p className="text-haze mt-1 text-right text-[11px]">line = 50% rule</p>
        </div>

        <div className="mt-3 flex min-h-[148px] flex-wrap content-start justify-center gap-2">
          <AnimatePresence mode="popLayout">
            {Array.from({ length: count }).map((_, i) => (
              <Pod key={i} name={podName(40 + i)} state="running" size="sm" tag={`pod ${i + 1}`} />
            ))}
          </AnimatePresence>
        </div>
      </div>

      <label className="block">
        <span className="flex items-center justify-between text-[13px] font-semibold tracking-wider uppercase">
          <span>Crowd</span>
          <span className="tabular text-haze">{(crowd * 1000).toLocaleString("en-IN")} users</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={crowd}
          onChange={(e) => setCrowd(Number(e.target.value))}
          aria-label="Number of users"
          className="mt-2 h-12 w-full cursor-pointer accent-[#ffc23d]"
        />
      </label>

      <LiveLog lines={log} />
      <Goals
        items={[
          {
            label: `Push the crowd until ${PEAK_GOAL} copies run (best ${peak})`,
            done: peak >= PEAK_GOAL,
          },
          { label: "Let the crowd leave and watch copies come down", done: backDown },
        ]}
      />
    </div>
  );
}
