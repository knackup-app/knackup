"use client";

import { ArrowRight, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useState } from "react";
import type { Mission, MissionId } from "@/content/missions";
import { TerminalGame } from "@/features/terminal/terminal-game";
import { celebrate } from "@/lib/celebrate";
import { play } from "@/lib/sound";
import { useProgress } from "@/store/progress";
import { cn } from "@/lib/utils";
import { AutoscaleGame } from "./games/autoscale";
import { NodeFailGame } from "./games/node-fail";
import { RollbackGame } from "./games/rollback";
import { SelfHealGame } from "./games/self-heal";
import { situationsFor } from "@/content/islands";
import { StoryPlayer } from "@/features/story/story-player";
import { Quiz } from "./quiz";
import { MissionResult } from "./result";

const steps = ["brief", "story", "play", "quiz", "done"] as const;
type Step = (typeof steps)[number];

const games: Partial<Record<MissionId, (p: { onComplete: () => void }) => React.ReactNode>> = {
  crash: SelfHealGame,
  "bad-update": RollbackGame,
  rush: AutoscaleGame,
  "server-down": NodeFailGame,
};

export function MissionFlow({ mission }: { mission: Mission }) {
  const [step, setStep] = useState<Step>("brief");
  const situations = situationsFor(mission.id);
  const [sit, setSit] = useState(0);
  const situation = situations[sit];
  const [played, setPlayed] = useState(false);
  const [result, setResult] = useState<{ xp: number; coins: number; correct: number } | null>(null);
  const completeMission = useProgress((s) => s.completeMission);
  const reduce = useReducedMotion();
  const Game = games[mission.id];
  const markPlayed = useCallback(() => {
    setPlayed(true);
    play("coin");
  }, []);
  const go = (s: Step) => {
    play("whoosh");
    setStep(s);
  };
  const stepIndex = steps.indexOf(step);

  function finishQuiz(correct: number) {
    const reward = completeMission(mission.id, correct);
    setResult({ ...reward, correct });
    setStep("done");
    play("levelUp");
    if (!reduce) celebrate();
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pt-[max(14px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          aria-label="Leave mission and go back to the harbor"
          className="text-haze hover:text-paper -ml-2 grid size-11 shrink-0 place-items-center rounded-full"
        >
          <X className="size-6" />
        </Link>
        <div
          className="flex flex-1 gap-1.5"
          aria-label={`Step ${stepIndex + 1} of ${steps.length}`}
        >
          {steps.map((s, i) => (
            <span
              key={s}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors duration-500",
                i <= stepIndex ? "bg-brand" : "bg-street",
                step === "done" && "bg-heal",
              )}
            />
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.main
          key={step}
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -12 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 flex flex-1 flex-col"
        >
          {step === "brief" && (
            <>
              {/* Incident report: the real situation, told as a short story */}
              <motion.div
                initial={reduce ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.4, ease: [0.7, 0, 0.2, 1] }}
                style={{ originX: 0 }}
                className="game flex h-8 items-center gap-2 overflow-hidden rounded bg-[repeating-linear-gradient(135deg,#ff5577_0_14px,#3a1018_14px_28px)] px-2"
              >
                <span className="rounded bg-[#0b0e14] px-2 text-[14px] font-extrabold text-[#ff7a8a] uppercase italic">
                  Incident · Stop {mission.number} · {mission.district}
                </span>
              </motion.div>
              <h1 className="game mt-4 text-[44px] leading-[0.92] font-extrabold uppercase italic">
                {mission.title}
              </h1>

              {/* Two situations with the same idea and a different cause */}
              <div className="mt-3 grid grid-cols-2 gap-2" role="tablist" aria-label="Situation">
                {situations.map((x, n) => (
                  <button
                    key={x.name}
                    role="tab"
                    aria-selected={sit === n}
                    onClick={() => {
                      play("tap");
                      setSit(n);
                    }}
                    className={cn(
                      "game min-h-12 rounded-lg px-3 py-1.5 text-left text-[14px] leading-tight font-semibold ring-1 transition-colors",
                      sit === n
                        ? "bg-[#ffc23d] text-[#2a1a00] ring-[#ffc23d]"
                        : "bg-[#151b28] text-white/75 ring-white/10 hover:text-white",
                    )}
                  >
                    <span className="block text-[12px] opacity-70">Situation {n + 1}</span>
                    {x.name}
                  </button>
                ))}
              </div>

              {/* The story of the night, line by line */}
              <ol
                key={sit}
                className="mt-3 space-y-2 rounded-xl bg-[#0e1420] p-4 text-white ring-1 ring-white/10"
              >
                {situation.incident.map((b, n) => (
                  <motion.li
                    key={n}
                    initial={reduce ? false : { opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: reduce ? 0 : 0.2 + n * 0.55, duration: 0.3 }}
                    onAnimationStart={() => {
                      if (!reduce && b.who === "Pager")
                        setTimeout(() => play("wrong"), 200 + n * 550);
                    }}
                    className="grid grid-cols-[56px_minmax(0,1fr)] gap-2"
                  >
                    <span className="tabular pt-0.5 font-mono text-[12px] text-white/50">
                      {b.time}
                    </span>
                    <span
                      className={cn(
                        "text-[15px] leading-snug",
                        b.who === "Pager" && "font-mono text-[13px] text-[#ff7a8a]",
                        b.who === "Crew" && "font-semibold",
                        b.who === "Users" && "text-[#9fc4ff] italic",
                        b.who === "Log" && "text-white/80",
                      )}
                    >
                      {b.who === "Pager" && "PAGER  "}
                      {b.who === "Crew" && (
                        <span className="game mr-1.5 rounded bg-[#ff5577] px-1.5 text-[12px] font-extrabold uppercase italic">
                          Crew
                        </span>
                      )}
                      {b.who === "Users" && "Users: "}
                      {b.text}
                    </span>
                  </motion.li>
                ))}
              </ol>

              <div className="mt-3 rounded-xl bg-[#0e1420] p-4 text-white ring-1 ring-[#ffc23d]/30">
                <p className="game text-[15px] font-extrabold text-[#ffc23d] uppercase italic">
                  {situation.real ? "Why this one is common" : "It happened for real"}
                </p>
                <p className="mt-1 text-[15px] leading-relaxed text-white/85">
                  {situation.real ?? mission.story}
                </p>
              </div>
              <div className="flex-1" />
              <PrimaryButton onClick={() => go("story")}>Start work</PrimaryButton>
            </>
          )}

          {step === "story" && (
            <StoryPlayer key={sit} steps={situation.steps} onDone={() => go("play")} />
          )}

          {step === "play" && (
            <>
              <h1 className="game text-[34px] leading-none font-extrabold uppercase italic">
                Your turn: {mission.playTitle}
              </h1>
              <p className="text-haze mt-2 mb-5 text-[15px]">
                You saw the captain fix it. Now run it yourself.
              </p>
              {situation.terminal ? (
                <TerminalGame key={sit} level={situation.terminal} onComplete={markPlayed} />
              ) : Game ? (
                <Game onComplete={markPlayed} />
              ) : null}
              <div className="min-h-6 flex-1" />
              <PrimaryButton onClick={() => go("quiz")} disabled={!played}>
                {played ? "Take the 3 questions" : "Finish the goals to continue"}
              </PrimaryButton>
            </>
          )}

          {step === "quiz" && <Quiz mission={mission} onDone={finishQuiz} />}

          {step === "done" && result && (
            <MissionResult
              mission={mission}
              xp={result.xp}
              coins={result.coins}
              correct={result.correct}
            />
          )}
        </motion.main>
      </AnimatePresence>
    </div>
  );
}

function PrimaryButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "game mt-6 flex min-h-14 w-full -skew-x-6 items-center justify-center gap-2 rounded-lg px-5 text-[21px] font-extrabold uppercase italic transition-transform active:scale-[0.98]",
        disabled ? "bg-street text-haze" : "bg-[#ffc23d] text-[#2a1a00]",
      )}
    >
      <span className="flex skew-x-6 items-center gap-2">
        {children}
        {!disabled && <ArrowRight className="size-5" />}
      </span>
    </button>
  );
}
