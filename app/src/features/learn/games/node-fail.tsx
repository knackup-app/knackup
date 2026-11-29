"use client";

import { Power } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { play } from "@/lib/sound";
import { Goals, LiveLog, Pod, nextLogId, podName, type LogLine, type PodState } from "./parts";

type NodeName = "worker1" | "worker2" | "worker3";
const NODES: NodeName[] = ["worker1", "worker2", "worker3"];
type P = { name: string; node: NodeName; state: PodState };
type Phase = "ready" | "notready" | "moved";

const WAIT_SECONDS = 30;

/** Mission 4: switch off a server and watch the scheduler move its copies. */
export function NodeFailGame({ onComplete }: { onComplete: () => void }) {
  const [pods, setPods] = useState<P[]>([
    { name: podName(61), node: "worker1", state: "running" },
    { name: podName(62), node: "worker2", state: "running" },
    { name: podName(63), node: "worker2", state: "running" },
    { name: podName(64), node: "worker3", state: "running" },
  ]);
  const [down, setDown] = useState<NodeName | null>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [wait, setWait] = useState(WAIT_SECONDS);
  const [log, setLog] = useState<LogLine[]>([
    {
      id: nextLogId(),
      text: "3 servers ready, 4 copies running",
      tone: "ok" as const,
      plain: true,
    },
  ]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const say = (text: string, tone?: "ok" | "bad" | "warn", plain = false) =>
    setLog((l) => [...l, { id: nextLogId(), text, tone, plain }]);

  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);
  useEffect(() => {
    if (phase === "moved") onComplete();
  }, [phase, onComplete]);

  function powerOff(node: NodeName) {
    if (phase !== "ready") return;
    setDown(node);
    setPhase("notready");
    setPods((ps) => ps.map((p) => (p.node === node ? { ...p, state: "unknown" } : p)));
    say(`docker stop l01-${node}`, "warn");
    say(`node ${node}   NotReady`, "bad");
    play("crash");
    let left = WAIT_SECONDS;
    // 30 seconds in the lab, shown here at 10x speed.
    timer.current = setInterval(() => {
      left -= 3;
      setWait(Math.max(left, 0));
      if (left <= 0) {
        if (timer.current) clearInterval(timer.current);
        const alive = NODES.filter((n) => n !== node);
        setPods((ps) => {
          let k = 0;
          return ps.map((p) =>
            p.node === node ? { ...p, node: alive[k++ % alive.length], state: "running" } : p,
          );
        });
        say("Scheduler moved the lost copies to healthy servers.", "ok", true);
        play("heal");
        setPhase("moved");
      }
    }, 300);
  }

  return (
    <div className="space-y-5">
      <LayoutGroup>
        <div className="grid grid-cols-3 gap-2">
          {NODES.map((n) => {
            const off = down === n;
            return (
              <div
                key={n}
                className={cn(
                  "flex min-h-[250px] flex-col rounded-2xl p-2 ring-1 transition-colors duration-500",
                  off ? "bg-night ring-danger/60" : "bg-block ring-street",
                )}
              >
                <div className="flex items-center justify-between px-1">
                  <span className="display text-[15px] font-extrabold tracking-wide uppercase">
                    {n}
                  </span>
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      off ? "bg-danger" : "bg-heal shadow-[0_0_8px_var(--heal)]",
                    )}
                    aria-hidden
                  />
                </div>
                <p
                  className={cn(
                    "px-1 text-[11px] font-semibold uppercase",
                    off ? "text-danger" : "text-haze",
                  )}
                >
                  {off ? "NotReady" : "Ready"}
                </p>
                <div className="mt-2 flex flex-1 flex-col items-center gap-2">
                  {pods
                    .filter((p) => p.node === n)
                    .map((p) => (
                      <Pod key={p.name} name={p.name} state={p.state} size="sm" />
                    ))}
                </div>
                <motion.button
                  whileTap={phase === "ready" ? { scale: 0.94 } : undefined}
                  onClick={() => powerOff(n)}
                  disabled={phase !== "ready"}
                  aria-label={`Switch off ${n}`}
                  className={cn(
                    "mt-2 flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-[11px] font-bold tracking-wider uppercase",
                    phase === "ready" ? "bg-danger/90 text-paper" : "bg-street/60 text-haze/60",
                  )}
                >
                  <Power className="size-4" /> {off ? "Off" : "Unplug"}
                </motion.button>
              </div>
            );
          })}
        </div>
      </LayoutGroup>

      {phase === "notready" && (
        <div className="bg-load/10 text-load rounded-xl px-4 py-3 text-[13px]" role="status">
          Kubernetes waits in case it is a short blip: <b className="tabular">{wait} s</b> left
          (sped up 10 times here).
        </div>
      )}

      <LiveLog lines={log} />
      <Goals
        items={[
          { label: "Switch off one server", done: phase !== "ready" },
          { label: "Watch its copies move to healthy servers", done: phase === "moved" },
        ]}
      />
    </div>
  );
}
