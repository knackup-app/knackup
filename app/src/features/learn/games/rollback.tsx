"use client";

import { Rocket, Undo2, Wifi } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { play } from "@/lib/sound";
import { Goals, LiveLog, Pod, nextLogId, podName, type LogLine, type PodState } from "./parts";

type P = { name: string; state: PodState; version: 1 | 2 };
type Phase = "ready" | "rolling" | "stuck" | "undoing" | "fixed";

/** Mission 2: ship a broken version, see the rolling update stop, then roll back. */
export function RollbackGame({ onComplete }: { onComplete: () => void }) {
  const [pods, setPods] = useState<P[]>(() =>
    [21, 22, 23].map((i) => ({ name: podName(i), state: "running" as const, version: 1 as const })),
  );
  const [phase, setPhase] = useState<Phase>("ready");
  const [checked, setChecked] = useState(false);
  const [ping, setPing] = useState<"idle" | "ok">("idle");
  const [log, setLog] = useState<LogLine[]>([
    {
      id: nextLogId(),
      text: "3 copies on version 1, all running",
      tone: "ok" as const,
      plain: true,
    },
  ]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const say = (text: string, tone?: "ok" | "bad" | "warn", plain = false) =>
    setLog((l) => [...l, { id: nextLogId(), text, tone, plain }]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (phase === "fixed") onComplete();
  }, [phase, onComplete]);

  function ship() {
    setPhase("rolling");
    const bad = podName(29);
    play("whoosh");
    say("kubectl set image ... app=v2-typo", "warn");
    setPods((ps) => [...ps, { name: bad, state: "starting", version: 2 }]);
    timers.current.push(
      setTimeout(() => {
        setPods((ps) => ps.map((p) => (p.name === bad ? { ...p, state: "broken" } : p)));
        say(`${bad}   ImagePullBackOff`, "bad");
        play("crash");
      }, 1200),
      setTimeout(() => {
        setPhase("stuck");
        say("Update stopped: the new copy never became healthy.", "warn", true);
      }, 2200),
    );
  }

  function check() {
    setPing("ok");
    setChecked(true);
    say("Site check: OK. The old copies still serve users.", "ok", true);
    play("correct");
    timers.current.push(setTimeout(() => setPing("idle"), 1400));
  }

  function undo() {
    setPhase("undoing");
    say("kubectl rollout undo deployment/knackup", "warn");
    timers.current.push(
      setTimeout(() => {
        setPods((ps) => ps.filter((p) => p.version === 1));
      }, 600),
      setTimeout(() => {
        setPhase("fixed");
        say('deployment "knackup" successfully rolled out', "ok");
        play("heal");
      }, 1300),
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-block ring-street rounded-2xl p-4 ring-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="display text-[18px] font-bold">Rollout Row</p>
          <p className="tabular text-haze text-[13px]">
            users served{" "}
            <b className={cn(ping === "ok" ? "text-heal" : "text-paper")}>
              {pods.filter((p) => p.state === "running").length}/3 copies
            </b>
          </p>
        </div>
        <div className="mt-4 flex min-h-[112px] flex-wrap items-start justify-center gap-2.5">
          <AnimatePresence mode="popLayout">
            {pods.map((p) => (
              <Pod
                key={p.name}
                name={p.name}
                state={p.state}
                tag={`v${p.version} ${p.state === "running" ? "OK" : p.state === "broken" ? "bad" : "..."}`}
                size="sm"
              />
            ))}
          </AnimatePresence>
        </div>
        <AnimatePresence>
          {phase === "stuck" && (
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-load/10 text-load mt-3 rounded-lg px-3 py-2 text-center text-[13px]"
            >
              The update stopped at the broken copy. The 3 old copies are still up.
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <ActionButton icon={Rocket} label="Ship v2" onClick={ship} disabled={phase !== "ready"} />
        <ActionButton
          icon={Wifi}
          label="Test site"
          onClick={check}
          disabled={phase !== "stuck"}
          highlight={phase === "stuck" && !checked}
        />
        <ActionButton
          icon={Undo2}
          label="Roll back"
          onClick={undo}
          disabled={phase !== "stuck" || !checked}
          highlight={phase === "stuck" && checked}
        />
      </div>

      <LiveLog lines={log} />
      <Goals
        items={[
          { label: "Ship version 2", done: phase !== "ready" },
          { label: "Check that users are still served", done: checked },
          { label: "Roll back to version 1", done: phase === "fixed" },
        ]}
      />
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  onClick,
  disabled,
  highlight,
}: {
  icon: typeof Rocket;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  highlight?: boolean;
}) {
  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.95 }}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl text-[12px] font-bold tracking-wider uppercase ring-1 transition-colors duration-200",
        disabled
          ? "bg-block text-haze/50 ring-street"
          : highlight
            ? "bg-paper text-ink ring-paper shadow-[0_6px_18px_rgba(247,243,232,0.18)]"
            : "bg-street text-paper ring-line",
      )}
    >
      <Icon className="size-5" />
      {label}
    </motion.button>
  );
}
