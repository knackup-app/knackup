"use client";

import { ArrowRight, Copy, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { Mission } from "@/content/missions";
import { KuboSays } from "@/components/mascot";
import { celebrate } from "@/lib/celebrate";
import { play } from "@/lib/sound";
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
              <h1 className="display text-[44px] leading-[0.95] font-bold">{mission.title}</h1>
              <p className="tabular text-haze mt-1.5 text-[14px] font-semibold">
                {mission.district} · Stop {mission.number} of 4 · {mission.concept}
              </p>
              <KuboSays mood="think" size={56} className="mt-4">
                {mission.hook}
              </KuboSays>
              <div className="card mt-4 p-4">
                <p className="text-brand text-[13px] font-bold">True story</p>
                <p className="mt-1 text-[16px] leading-relaxed">{mission.story}</p>
              </div>
              <p className="bg-danger/10 text-paper ring-danger/40 mt-4 rounded-xl px-4 py-3 text-[15px] leading-snug ring-1">
                <b className="text-danger">The problem: </b>
                {mission.problem}
              </p>
              <div className="flex-1" />
              <PrimaryButton onClick={() => go("play")}>Play the disaster</PrimaryButton>
            </>
          )}

          {step === "play" && (
            <>
              <h1 className="display text-[34px] leading-tight font-bold">{mission.playTitle}</h1>
              <p className="text-haze mt-2 mb-5 text-[15px]">{mission.hook}</p>
              <Game onComplete={markPlayed} />
              <div className="min-h-6 flex-1" />
              <PrimaryButton onClick={() => go("learn")} disabled={!played}>
                {played ? "See how it works" : "Finish the goals to continue"}
              </PrimaryButton>
            </>
          )}

          {step === "learn" && (
            <>
              <h1 className="display text-[36px] leading-tight font-bold">
                How Kubernetes fixed it
              </h1>
              <p className="text-brand mt-1 text-[15px] font-semibold">{mission.concept}</p>
              <ol className="mt-5 space-y-3">
                {mission.fix.map((line, i) => (
                  <li key={line} className="flex gap-3 text-[16px] leading-snug">
                    <span className="display tabular bg-brand grid size-7 shrink-0 place-items-center rounded-full text-[15px] font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="text-paper/90 pt-0.5">{line}</span>
                  </li>
                ))}
              </ol>
              <p className="bg-heal/10 ring-heal/40 mt-6 rounded-xl px-4 py-3 text-[16px] leading-snug font-medium ring-1">
                {mission.oneLine}
              </p>
              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <p className="text-haze text-[13px] font-semibold tracking-wider uppercase">
                    Try it on your laptop
                  </p>
                  <button
                    onClick={() => {
                      void navigator.clipboard?.writeText(mission.commands.join("\n"));
                      toast("Commands copied");
                    }}
                    className="text-heal flex min-h-11 items-center gap-1.5 px-2 text-[13px] font-semibold"
                  >
                    <Copy className="size-4" /> Copy
                  </button>
                </div>
                <pre className="text-paper/90 ring-street mt-1 overflow-x-auto rounded-xl bg-[#0a0e17] p-3.5 font-mono text-[12px] leading-relaxed ring-1">
                  {mission.commands.map((c) => `$ ${c}`).join("\n")}
                </pre>
                <a
                  href={REPO}
                  target="_blank"
                  rel="noreferrer"
                  className="text-haze mt-2 inline-block text-[13px] underline"
                >
                  Full lab notes on GitHub
                </a>
              </div>
              <div className="min-h-6 flex-1" />
              <PrimaryButton onClick={() => go("quiz")}>Take the 3 questions</PrimaryButton>
            </>
          )}

          {step === "quiz" && <Quiz questions={mission.quiz} onDone={finishQuiz} />}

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
      style={{ ["--edge" as string]: disabled ? "var(--line)" : "#0f4fd1" }}
      className={cn(
        "btn-3d mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-5",
        disabled ? "bg-street text-haze" : "bg-brand text-white",
      )}
    >
      <span className="display text-[20px] font-bold">{children}</span>
      {!disabled && <ArrowRight className="size-5" />}
    </button>
  );
}
