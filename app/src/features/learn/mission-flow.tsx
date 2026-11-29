"use client";

import { ArrowRight, Copy, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { Mission } from "@/content/missions";
import { useProgress } from "@/store/progress";
import { cn } from "@/lib/utils";
import { AutoscaleGame } from "./games/autoscale";
import { NodeFailGame } from "./games/node-fail";
import { RollbackGame } from "./games/rollback";
import { SelfHealGame } from "./games/self-heal";
import { Quiz } from "./quiz";
import { MissionResult } from "./result";

const steps = ["brief", "play", "learn", "quiz", "done"] as const;
type Step = (typeof steps)[number];

const games = {
  crash: SelfHealGame,
  "bad-update": RollbackGame,
  rush: AutoscaleGame,
  "server-down": NodeFailGame,
};

const REPO = "https://github.com/knackup-app/knackup/tree/main/learn/L01-kubernetes-4-disasters";

export function MissionFlow({ mission }: { mission: Mission }) {
  const [step, setStep] = useState<Step>("brief");
  const [played, setPlayed] = useState(false);
  const [result, setResult] = useState<{ earned: number; correct: number } | null>(null);
  const completeMission = useProgress((s) => s.completeMission);
  const reduce = useReducedMotion();
  const Game = games[mission.id];
  const markPlayed = useCallback(() => setPlayed(true), []);
  const stepIndex = steps.indexOf(step);

  function finishQuiz(correct: number) {
    const earned = completeMission(mission.id, correct);
    setResult({ earned, correct });
    setStep("done");
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pt-[max(14px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          aria-label="Leave mission and go back to the city"
          className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-haze hover:text-paper"
        >
          <X className="size-6" />
        </Link>
        <div className="flex flex-1 gap-1.5" aria-label={`Step ${stepIndex + 1} of ${steps.length}`}>
          {steps.map((s, i) => (
            <span
              key={s}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors duration-500",
                i <= stepIndex ? "bg-danger" : "bg-street",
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
              <h1 className="display text-[56px] leading-[0.88] font-black uppercase">{mission.title}</h1>
              <p className="tabular mt-2 text-[13px] font-semibold text-danger">
                {mission.district} · Mission {mission.number} of 4
              </p>
              <p className="mt-5 text-[17px] leading-relaxed text-paper/90">{mission.story}</p>
              <p className="mt-4 rounded-xl bg-danger/10 px-4 py-3 text-[15px] leading-snug text-paper ring-1 ring-danger/40">
                <b className="text-danger">The problem: </b>
                {mission.problem}
              </p>
              <div className="flex-1" />
              <PrimaryButton onClick={() => setStep("play")}>Play the disaster</PrimaryButton>
            </>
          )}

          {step === "play" && (
            <>
              <h1 className="display text-[38px] leading-none font-black uppercase">{mission.playTitle}</h1>
              <p className="mt-2 mb-5 text-[15px] text-haze">{mission.hook}</p>
              <Game onComplete={markPlayed} />
              <div className="min-h-6 flex-1" />
              <PrimaryButton onClick={() => setStep("learn")} disabled={!played}>
                {played ? "See how it works" : "Finish the goals to continue"}
              </PrimaryButton>
            </>
          )}

          {step === "learn" && (
            <>
              <h1 className="display text-[44px] leading-[0.9] font-black uppercase">{mission.concept}</h1>
              <ol className="mt-5 space-y-3">
                {mission.fix.map((line, i) => (
                  <li key={line} className="flex gap-3 text-[16px] leading-snug">
                    <span className="display tabular grid size-7 shrink-0 place-items-center rounded-full bg-street text-[15px] font-extrabold text-heal">
                      {i + 1}
                    </span>
                    <span className="pt-0.5 text-paper/90">{line}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-6 rounded-xl bg-heal/10 px-4 py-3 text-[16px] font-medium leading-snug ring-1 ring-heal/40">
                {mission.oneLine}
              </p>
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-semibold tracking-wider text-haze uppercase">Try it on your laptop</p>
                  <button
                    onClick={() => {
                      void navigator.clipboard?.writeText(mission.commands.join("\n"));
                      toast("Commands copied");
                    }}
                    className="flex min-h-11 items-center gap-1.5 px-2 text-[13px] font-semibold text-heal"
                  >
                    <Copy className="size-4" /> Copy
                  </button>
                </div>
                <pre className="mt-1 overflow-x-auto rounded-xl bg-[#0a0e17] p-3.5 font-mono text-[12px] leading-relaxed text-paper/90 ring-1 ring-street">
                  {mission.commands.map((c) => `$ ${c}`).join("\n")}
                </pre>
                <a href={REPO} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[13px] text-haze underline">
                  Full lab notes on GitHub
                </a>
              </div>
              <div className="min-h-6 flex-1" />
              <PrimaryButton onClick={() => setStep("quiz")}>Take the 3 questions</PrimaryButton>
            </>
          )}

          {step === "quiz" && <Quiz questions={mission.quiz} onDone={finishQuiz} />}

          {step === "done" && result && (
            <MissionResult mission={mission} earned={result.earned} correct={result.correct} />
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
        "mt-6 flex min-h-14 w-full items-center justify-between rounded-xl px-5 transition-[background-color,transform] duration-200 active:scale-[0.98]",
        disabled ? "bg-street text-haze" : "bg-paper text-ink shadow-[0_8px_24px_rgba(247,243,232,0.12)]",
      )}
    >
      <span className="display text-[21px] font-extrabold tracking-wider uppercase">{children}</span>
      {!disabled && <ArrowRight className="size-5" />}
    </button>
  );
}
