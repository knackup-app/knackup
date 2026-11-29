"use client";

import { AnimatePresence } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { play } from "@/lib/sound";
import { Goals, LiveLog, Pod, nextLogId, podName, type LogLine, type PodState } from "./parts";

type P = { name: string; state: PodState };
const WANT = 3;
const GOAL = 3;

/** Mission 1: crash pods yourself and watch the Deployment bring them back. */
export function SelfHealGame({ onComplete }: { onComplete: () => void }) {
  const seed = useRef(10);
  const [pods, setPods] = useState<P[]>(() =>
    [1, 2, 3].map((i) => ({ name: podName(i), state: "running" as const })),
  );
  const [crashes, setCrashes] = useState(0);
  const [log, setLog] = useState<LogLine[]>([
    { id: nextLogId(), text: "deployment/knackup  want 3  running 3", tone: "ok" as const },
  ]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const done = crashes >= GOAL && pods.every((p) => p.state === "running") && pods.length === WANT;
  const say = (text: string, tone?: "ok" | "bad" | "warn", plain = false) =>
    setLog((l) => [...l, { id: nextLogId(), text, tone, plain }]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (done) onComplete();
  }, [done, onComplete]);

  function crash(name: string) {
    navigator.vibrate?.(30);
    setPods((ps) => ps.map((p) => (p.name === name ? { ...p, state: "crashed" } : p)));
    setCrashes((c) => c + 1);
    say(`${name}   Error   (crashed)`, "bad");
    play("crash");
    timers.current.push(
      setTimeout(() => {
        setPods((ps) => ps.filter((p) => p.name !== name));
        say("Only 2 of 3 running. Kubernetes sees 2 is not 3.", "warn", true);
      }, 650),
      setTimeout(() => {
        const fresh = podName(++seed.current);
        setPods((ps) => [...ps, { name: fresh, state: "starting" }]);
        say(`${fresh}   ContainerCreating`, "warn");
        timers.current.push(
          setTimeout(() => {
            setPods((ps) => ps.map((p) => (p.name === fresh ? { ...p, state: "running" } : p)));
            say(`${fresh}   Running   back to 3`, "ok");
            play("heal");
          }, 1100),
        );
      }, 1300),
    );
  }

  const running = pods.filter((p) => p.state === "running").length;

  return (
    <div className="space-y-5">
      <div className="bg-block ring-street rounded-2xl p-4 ring-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="display text-[18px] font-bold">Deployment knackup</p>
          <p className="tabular text-haze text-[13px]">
            want <b className="text-paper">{WANT}</b> · running{" "}
            <b className={running < WANT ? "text-load" : "text-heal"}>{running}</b>
          </p>
        </div>
        <div className="mt-4 flex min-h-[112px] items-start justify-center gap-3">
          <AnimatePresence mode="popLayout">
            {pods.map((p) => (
              <Pod
                key={p.name}
                name={p.name}
                state={p.state}
                onTap={() => crash(p.name)}
                disabled={p.state !== "running" || done}
              />
            ))}
          </AnimatePresence>
        </div>
        <p className="text-haze mt-3 text-center text-[13px]">
          {done ? "Every crash healed by itself." : "Tap a running copy to crash it."}
        </p>
      </div>
      <LiveLog lines={log} />
      <Goals
        items={[
          {
            label: `Crash ${GOAL} copies (${Math.min(crashes, GOAL)} of ${GOAL})`,
            done: crashes >= GOAL,
          },
          { label: "Watch Kubernetes bring it back to 3", done },
        ]}
      />
    </div>
  );
}
