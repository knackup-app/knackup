"use client";

import { ArrowRight, Hand, Terminal } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { RoomScene } from "@/content/room";
import type { YardScene } from "@/content/yard";
import type { Scene, StoryStep } from "@/content/stories";
import { Typed } from "@/components/typed";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";

const YardSceneView = dynamic(() => import("./yard-scene"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center">
      <p className="game text-[15px] font-semibold text-white/80 italic">
        Opening the container yard…
      </p>
    </div>
  ),
});

const RoomSceneView = dynamic(() => import("./room-scene"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center">
      <p className="game text-[15px] font-semibold text-white/80 italic">
        Opening the engine room…
      </p>
    </div>
  ),
});

const StoryScene = dynamic(() => import("./story-scene"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center">
      <p className="game text-[15px] font-semibold text-white/80 italic">Opening the harbor…</p>
    </div>
  ),
});

/** The kubectl line for this step, typed in, then its output line by line. */
function Console({ cmd, still }: { cmd: NonNullable<StoryStep["cmd"]>; still: boolean }) {
  const [typed, setTyped] = useState(still);
  return (
    <div className="rounded-lg bg-[#05080d]/90 px-3 py-2 font-mono text-[11.5px] leading-relaxed text-[#cfe9db] ring-1 ring-white/10 backdrop-blur-sm sm:text-[12px]">
      <p className="text-[#3cf0a0]">
        $ <Typed text={cmd.input} still={still} onDone={() => setTyped(true)} />
      </p>
      <div className="overflow-x-auto">
        {typed &&
          cmd.output.map((line, i) => (
            <motion.p
              key={i}
              initial={still ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 + i * 0.18 }}
              className={cn(
                "whitespace-pre",
                /Error|CrashLoop|NotReady/.test(line) && "text-[#ff7a8a]",
                /Running|Ready|rolled back|3\/3/.test(line) &&
                  !/NotReady/.test(line) &&
                  "text-[#cfe9db]",
              )}
            >
              {line}
            </motion.p>
          ))}
      </div>
    </div>
  );
}

/**
 * The backend view: the captain walks you through what really happens in Kubernetes,
 * you break things yourself and predict what comes next. Then the quiz starts.
 */
export function StoryPlayer({ steps, onDone }: { steps: StoryStep[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [predictRight, setPredictRight] = useState(0);
  const reduce = useReducedMotion() ?? false;
  const labels = useRef<HTMLDivElement>(null);
  const step = steps[i];
  const last = i === steps.length - 1;
  const sc = step.scene;

  function next() {
    if (last) {
      play("whoosh");
      onDone();
      return;
    }
    play("tap");
    setI((v) => v + 1);
    setPicked(null);
  }

  function act(id: string) {
    if (!step.action || id !== step.action.target) return;
    play(
      ["lever", "desk", "board", "shed", "tower", "fat", "build"].includes(id) ? "coin" : "wrong",
    );
    setI((v) => v + 1);
    setPicked(null);
  }

  function pick(n: number) {
    if (picked !== null || !step.predict) return;
    setPicked(n);
    const ok = n === step.predict.answer;
    if (ok) setPredictRight((v) => v + 1);
    play(ok ? "correct" : "wrong");
  }

  // Alarm sound when the crew calls in.
  useEffect(() => {
    if (step.who === "Crew") play("tick");
  }, [i, step.who]);

  const answered = picked !== null;
  const canNext = !step.action && (!step.predict || answered);

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="game text-[30px] leading-none font-extrabold uppercase italic">
        Inside the backend
      </h1>
      <p className="text-haze mt-1 text-[14px]">
        The captain shows what really happens{" "}
        {"kind" in sc
          ? sc.kind === "room"
            ? "inside a Linux server"
            : "inside Docker"
          : "in Kubernetes"}
        . {predictRight > 0 && `Good predictions: ${predictRight}`}
      </p>

      {/* The 3D world with its HUD: the harbor (Kubernetes) or the engine room (Linux) */}
      <div
        className="relative mt-3 h-[46svh] min-h-[320px] overflow-hidden rounded-2xl text-white lg:h-[500px]"
        style={{
          background:
            "kind" in sc && sc.kind === "room"
              ? "#0d1016"
              : "linear-gradient(#f0a97c, #c98b7d 40%, #2a93b4 62%)",
        }}
      >
        {"kind" in sc && sc.kind === "yard" ? (
          <>
            <YardSceneView
              scene={sc}
              target={step.action?.target}
              onAct={act}
              still={reduce}
              labels={labels}
            />
            <div ref={labels} className="pointer-events-none absolute inset-0" />
            <YardHud scene={sc} />
          </>
        ) : "kind" in sc ? (
          <>
            <RoomSceneView
              scene={sc}
              target={step.action?.target}
              onAct={act}
              still={reduce}
              labels={labels}
            />
            <div ref={labels} className="pointer-events-none absolute inset-0" />
            <RoomHud scene={sc} />
          </>
        ) : (
          <>
            <StoryScene
              lever={steps.some((x) => x.action?.target === "lever")}
              scene={sc}
              target={step.action?.target}
              onAct={act}
              still={reduce}
              labels={labels}
            />
            <div ref={labels} className="pointer-events-none absolute inset-0" />
            <HarborHud scene={sc} />
          </>
        )}

        {/* Live terminal */}
        <AnimatePresence mode="wait">
          {step.cmd && (
            <motion.div
              key={i}
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              className="absolute right-2.5 bottom-2.5 hidden w-[430px] lg:block"
            >
              <p className="game mb-1 flex items-center gap-1 text-[12px] font-semibold text-white/80">
                <Terminal className="size-3.5" /> What the terminal shows
              </p>
              <Console cmd={step.cmd} still={reduce} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Live terminal (phones: under the harbor) */}
      <AnimatePresence mode="wait">
        {step.cmd && (
          <motion.div
            key={i}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            className="mt-3 lg:hidden"
          >
            <p className="game text-haze mb-1 flex items-center gap-1 text-[12px] font-semibold">
              <Terminal className="size-3.5" /> What the terminal shows
            </p>
            <Console cmd={step.cmd} still={reduce} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* The captain (or crew) talking */}
      <AnimatePresence mode="wait">
        <motion.div
          key={i}
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -6, transition: { duration: 0.1 } }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3 rounded-xl bg-[#0e1420] p-4 text-white ring-1 ring-white/10"
        >
          <div className="flex items-center justify-between">
            <span
              className={cn(
                "game -skew-x-6 rounded px-2 py-0.5 text-[14px] font-extrabold uppercase italic",
                step.who === "Captain" ? "bg-[#ffc23d] text-[#2a1a00]" : "bg-[#ff5577] text-white",
              )}
            >
              {step.who === "Crew" ? "Crew radio" : "Captain"}
            </span>
            <span className="game tabular text-[13px] font-semibold text-white/50">
              {i + 1} / {steps.length}
            </span>
          </div>
          <p className="mt-2 text-[17px] leading-snug font-medium">
            <Typed text={step.say} still={reduce} />
          </p>

          {/* Do it yourself */}
          {step.action && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <motion.p
                animate={reduce ? undefined : { scale: [1, 1.04, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
                className="game flex items-center gap-1.5 rounded-lg bg-[#ffc23d]/15 px-3 py-2 text-[16px] font-extrabold text-[#ffc23d] uppercase italic"
              >
                <Hand className="size-5" /> {step.action.label} in the harbor
              </motion.p>
              <button
                onClick={() => act(step.action!.target)}
                className="game min-h-11 rounded-lg px-3 text-[14px] font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline"
              >
                Do it for me
              </button>
            </div>
          )}

          {/* Predict what happens next */}
          {step.predict && (
            <div className="mt-3">
              <p className="game text-[18px] font-extrabold text-[#3cf0a0] uppercase italic">
                Predict: {step.predict.question}
              </p>
              <div className="mt-2 grid gap-2" role="radiogroup" aria-label={step.predict.question}>
                {step.predict.options.map((opt, n) => {
                  const isRight = n === step.predict!.answer;
                  const isPicked = picked === n;
                  return (
                    <button
                      key={opt}
                      role="radio"
                      aria-checked={isPicked}
                      onClick={() => pick(n)}
                      disabled={answered}
                      className={cn(
                        "flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 text-left text-[15px] font-semibold ring-1 transition-colors",
                        !answered && "bg-[#151b28] ring-white/10 hover:ring-[#3cf0a0]/60",
                        answered && isRight && "bg-[#0f3a2a] ring-2 ring-[#3cf0a0]",
                        answered && isPicked && !isRight && "bg-[#3a1420] ring-2 ring-[#ff5577]",
                        answered && !isPicked && !isRight && "opacity-40 ring-white/5",
                      )}
                    >
                      <span className="game grid size-7 shrink-0 place-items-center rounded bg-white/10 text-[15px] font-extrabold">
                        {n + 1}
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
              {answered && (
                <motion.p
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 text-[15px] leading-snug text-white/85"
                  aria-live="polite"
                >
                  <b
                    className={picked === step.predict.answer ? "text-[#3cf0a0]" : "text-[#ff7a8a]"}
                  >
                    {picked === step.predict.answer ? "Spot on! " : "Not this time. "}
                  </b>
                  {step.predict.why} Watch it happen.
                </motion.p>
              )}
            </div>
          )}

          {canNext && (
            <button
              onClick={next}
              className={cn(
                "game mt-4 flex min-h-13 w-full -skew-x-6 items-center justify-center gap-2 rounded-lg text-[20px] font-extrabold uppercase italic transition-transform active:scale-[0.98]",
                last ? "bg-[#3cf0a0] text-[#06281a]" : "bg-[#ffc23d] text-[#2a1a00]",
              )}
            >
              <span className="flex skew-x-6 items-center gap-2">
                {last ? "Now you try it" : "Next"} <ArrowRight className="size-5" />
              </span>
            </button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Kubernetes harbor HUD: what each thing means, and wanted vs running. */
function HarborHud({ scene: sc }: { scene: Scene }) {
  const running = sc.pods.filter((p) => p.s === undefined || p.s === "ok" || p.s === "hot").length;
  const healthy = running >= sc.wanted;
  return (
    <>
      <ul className="game pointer-events-none absolute top-2.5 left-2.5 space-y-1 text-[12.5px] font-semibold">
        <li className="rounded bg-[#0a0e18]/70 px-2 py-0.5">Ship = server (Node)</li>
        <li className="rounded bg-[#0a0e18]/70 px-2 py-0.5">Container = app copy (Pod)</li>
        <li className="rounded bg-[#0a0e18]/70 px-2 py-0.5">Board = {sc.book}</li>
      </ul>
      <div
        className={cn(
          "game pointer-events-none absolute top-2.5 right-2.5 rounded-lg px-3 py-1.5 text-right ring-2 transition-colors",
          healthy ? "bg-[#0d2a1f]/85 ring-[#3cf0a0]" : "bg-[#3a1018]/85 ring-[#ff5577]",
        )}
        aria-live="polite"
      >
        <p className="text-[12px] font-semibold text-white/70">{sc.book}</p>
        <p className="tabular text-[20px] leading-tight font-extrabold">
          Wanted {sc.wanted} ·{" "}
          <span className={healthy ? "text-[#3cf0a0]" : "text-[#ff7a8a]"}>Running {running}</span>
        </p>
        {sc.note && <p className="text-[13px] font-semibold text-[#ffc23d]">{sc.note}</p>}
        {sc.cpu !== undefined && (
          <p
            className={cn(
              "tabular text-[14px] font-semibold",
              sc.cpu > 70 ? "text-[#ffb35c]" : "text-white/80",
            )}
          >
            CPU {sc.cpu}%
          </p>
        )}
      </div>
    </>
  );
}

/** Linux engine room HUD: what each thing means, and the server's gauges. */
function RoomHud({ scene: sc }: { scene: RoomScene }) {
  const legend = [
    "Engine room = one Linux server",
    sc.crates && "Crates = files on the disk",
    sc.engines && "Engines = services",
    sc.lockers && "Lockers = file permissions",
    sc.crew && "Crew = processes",
  ].filter(Boolean) as string[];
  const gauge = (label: string, v: number) => (
    <div className="flex items-center gap-2">
      <span className="w-9 text-[12px] font-semibold text-white/70">{label}</span>
      <span className="h-2 w-20 overflow-hidden rounded-full bg-white/15">
        <span
          className={cn(
            "block h-full rounded-full transition-[width,background-color] duration-700",
            v >= 90 ? "bg-[#ff5577]" : v >= 70 ? "bg-[#ffc23d]" : "bg-[#3cf0a0]",
          )}
          style={{ width: `${v}%` }}
        />
      </span>
      <span className="tabular w-9 text-right text-[13px] font-extrabold">{v}%</span>
    </div>
  );
  return (
    <>
      <ul
        className={cn(
          "game pointer-events-none absolute top-2.5 left-2.5 space-y-1 text-[12.5px] font-semibold",
          sc.cam !== "wide" && "hidden lg:block",
        )}
      >
        {legend.map((l) => (
          <li key={l} className="rounded bg-[#0a0e18]/75 px-2 py-0.5">
            {l}
          </li>
        ))}
      </ul>
      <div
        className="game pointer-events-none absolute top-2.5 right-2.5 space-y-1 rounded-lg bg-[#0a0e18]/80 px-3 py-2 ring-1 ring-white/15"
        aria-live="polite"
      >
        {gauge("Disk", sc.disk)}
        {gauge("CPU", sc.cpu)}
        {gauge("Mem", sc.mem)}
        {sc.note && <p className="text-[12px] font-semibold text-[#ffc23d]">{sc.note}</p>}
      </div>
    </>
  );
}

/** Docker yard HUD: what each thing means, and how many containers run. */
function YardHud({ scene: sc }: { scene: YardScene }) {
  const cs = (sc.containers ?? []).filter((c) => c.s !== "gone");
  const up = cs.filter((c) => c.s === "up").length;
  const down = cs.length - up;
  const legend = [
    "Yard = one Docker server",
    sc.images && "Racks = images (layers)",
    sc.containers && "Shipping containers = running apps",
    sc.containers?.some((c) => c.port) && "Door number = host:container port",
    (sc.volumes || sc.cam === "sheds") && "Sheds = volumes",
    sc.networks && "Platforms = networks",
  ].filter(Boolean) as string[];
  return (
    <>
      <ul
        className={cn(
          "game pointer-events-none absolute top-2.5 left-2.5 space-y-1 text-[12.5px] font-semibold",
          sc.cam !== "wide" && "hidden lg:block",
        )}
      >
        {legend.map((l) => (
          <li key={l} className="rounded bg-[#0a0e18]/75 px-2 py-0.5">
            {l}
          </li>
        ))}
      </ul>
      {cs.length > 0 && (
        <div
          className={cn(
            "game pointer-events-none absolute top-2.5 right-2.5 rounded-lg px-3 py-1.5 text-right ring-2",
            down ? "bg-[#3a1018]/85 ring-[#ff5577]" : "bg-[#0d2a1f]/85 ring-[#3cf0a0]",
          )}
          aria-live="polite"
        >
          <p className="text-[12px] font-semibold text-white/70">docker ps -a</p>
          <p className="tabular text-[19px] leading-tight font-extrabold">
            <span className="text-[#3cf0a0]">Up {up}</span>
            {down > 0 && <span className="text-[#ff7a8a]"> · Stopped {down}</span>}
          </p>
          {sc.note && <p className="text-[12px] font-semibold text-[#ffc23d]">{sc.note}</p>}
        </div>
      )}
    </>
  );
}
