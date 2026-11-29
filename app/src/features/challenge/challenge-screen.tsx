"use client";

import { ArrowRight, Check, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { missions, type QuizQuestion } from "@/content/missions";
import { AppShell } from "@/components/layout/bottom-nav";
import { Coin } from "@/components/layout/hud";
import { Kubo, KuboSays } from "@/components/mascot";
import { celebrate } from "@/lib/celebrate";
import { play } from "@/lib/sound";
import { CHALLENGE_COINS_PER_ANSWER, today, useProgress } from "@/store/progress";
import { cn } from "@/lib/utils";

const COUNT = 5;
const SECONDS = 15;

/** Same 5 questions for everyone on the same day. */
function questionsFor(day: string): QuizQuestion[] {
  const pool = missions.flatMap((m) => m.quiz);
  let seed = [...day].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) >>> 0;
    return seed / 4294967296;
  };
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, COUNT);
}

type Phase = "intro" | "play" | "done";

export function ChallengeScreen() {
  const { hydrated, lastChallenge, completeChallenge } = useProgress();
  const doneToday = hydrated && lastChallenge === today();
  const qs = useMemo(() => (hydrated ? questionsFor(today()) : []), [hydrated]);
  const [phase, setPhase] = useState<Phase>("intro");
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [left, setLeft] = useState(SECONDS);
  const [reward, setReward] = useState<{ xp: number; coins: number } | null>(null);
  const reduce = useReducedMotion();
  const q = qs[index];
  const answered = picked !== null || timedOut;
  const correctSoFar = results.filter(Boolean).length;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  const leftRef = useRef(SECONDS);
  const startTimer = useCallback(() => {
    stopTimer();
    leftRef.current = SECONDS;
    setLeft(SECONDS);
    timer.current = setInterval(() => {
      leftRef.current -= 1;
      const s = leftRef.current;
      setLeft(Math.max(s, 0));
      if (s <= 0) {
        stopTimer();
        setTimedOut(true);
        setResults((r) => [...r, false]);
        play("wrong");
      } else if (s <= 5) play("tick");
    }, 1000);
  }, []);

  useEffect(() => () => stopTimer(), []);

  function begin() {
    play("whoosh");
    setPhase("play");
    startTimer();
  }

  function choose(i: number) {
    if (answered) return;
    stopTimer();
    setPicked(i);
    const ok = i === q.answer;
    setResults((r) => [...r, ok]);
    play(ok ? "correct" : "wrong");
    if (ok) setTimeout(() => play("coin"), 180);
  }

  function next() {
    play("tap");
    if (index === COUNT - 1) {
      const correct = results.filter(Boolean).length;
      setReward(completeChallenge(correct));
      setPhase("done");
      if (correct >= 3) {
        play("levelUp");
        if (!reduce) celebrate();
      }
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
    setTimedOut(false);
    startTimer();
  }

  const r = 22;
  const c = 2 * Math.PI * r;

  return (
    <AppShell>
      <div className="mx-auto max-w-xl pt-2">
        {phase === "intro" && (
          <div className="space-y-5">
            <div
              className="overflow-hidden rounded-[24px] p-6 text-white shadow-[var(--lift-shadow)]"
              style={{ background: "linear-gradient(135deg, #2a6bff 0%, #7a4dff 100%)" }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="display text-[40px] leading-[1] font-bold">Daily challenge</h1>
                  <p className="mt-2 text-[16px] text-white/90">
                    {COUNT} questions from Season 1. {SECONDS} seconds each. Earn{" "}
                    <b>{CHALLENGE_COINS_PER_ANSWER} coins</b> for every right answer.
                  </p>
                </div>
                <Kubo mood="wow" size={84} />
              </div>
              {doneToday ? (
                <p className="mt-6 flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-white/20 text-[16px] font-bold">
                  <Check className="size-5" /> You played today. A new challenge opens at midnight.
                </p>
              ) : (
                <button
                  onClick={begin}
                  style={{ ["--edge" as string]: "#c9d6ff" }}
                  className="btn-3d display mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[21px] font-bold text-[#1f45d6]"
                >
                  Start the challenge <ArrowRight className="size-5" />
                </button>
              )}
            </div>
            <KuboSays mood="think">
              Tip: if you are not sure, think about what Kubernetes wants to keep true.
            </KuboSays>
          </div>
        )}

        {phase === "play" && q && (
          <div>
            {/* Question dots + timer */}
            <div className="flex items-center justify-between">
              <ol className="flex gap-2" aria-label={`Question ${index + 1} of ${COUNT}`}>
                {qs.map((_, i) => {
                  const res = results[i];
                  return (
                    <li
                      key={i}
                      className={cn(
                        "display grid size-9 place-items-center rounded-full text-[15px] font-bold transition-colors",
                        res === true && "bg-heal text-white",
                        res === false && "bg-danger text-white",
                        res === undefined && i === index && "bg-brand text-white",
                        res === undefined && i !== index && "bg-street text-haze",
                      )}
                    >
                      {res === true ? (
                        <Check className="size-4" strokeWidth={3} />
                      ) : res === false ? (
                        <X className="size-4" strokeWidth={3} />
                      ) : (
                        i + 1
                      )}
                    </li>
                  );
                })}
              </ol>
              <div
                className="relative grid size-14 place-items-center"
                role="timer"
                aria-label={`${left} seconds left`}
              >
                <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90">
                  <circle
                    cx="26"
                    cy="26"
                    r={r}
                    fill="none"
                    stroke="var(--street)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="26"
                    cy="26"
                    r={r}
                    fill="none"
                    stroke={left <= 5 ? "var(--danger)" : "var(--brand)"}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={`${(c * left) / SECONDS} ${c}`}
                    className="transition-[stroke-dasharray] duration-1000 ease-linear"
                  />
                </svg>
                <span
                  className={cn(
                    "display tabular text-[18px] font-bold",
                    left <= 5 && "text-danger",
                  )}
                >
                  {left}
                </span>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={index}
                initial={reduce ? false : { opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: -30 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="card mt-5 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="display text-haze text-[22px] font-bold">{index + 1}.</span>
                  <span className="tabular text-load flex items-center gap-1 text-[14px] font-bold">
                    +{CHALLENGE_COINS_PER_ANSWER} <Coin className="size-4" />
                  </span>
                </div>
                <h2 className="display mt-1 text-[24px] leading-tight font-bold">{q.question}</h2>
                <div className="mt-5 space-y-2.5" role="radiogroup" aria-label={q.question}>
                  {q.options.map((opt, i) => {
                    const isRight = i === q.answer;
                    const isPicked = picked === i;
                    return (
                      <motion.button
                        key={opt}
                        role="radio"
                        aria-checked={isPicked}
                        onClick={() => choose(i)}
                        disabled={answered && !isRight && !isPicked}
                        animate={
                          isPicked && !isRight && !reduce ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }
                        }
                        transition={{ duration: 0.35 }}
                        style={{
                          ["--edge" as string]:
                            answered && isRight
                              ? "#0b7a5b"
                              : answered && isPicked
                                ? "#b3203f"
                                : "var(--line)",
                        }}
                        className={cn(
                          "btn-3d flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-4 text-left text-[16px] font-semibold",
                          !answered && "border-line bg-block hover:border-brand",
                          answered && isRight && "border-heal bg-heal text-white",
                          answered && isPicked && !isRight && "border-danger bg-danger text-white",
                          answered && !isPicked && !isRight && "border-line bg-block opacity-55",
                        )}
                      >
                        <span
                          className={cn(
                            "display grid size-8 shrink-0 place-items-center rounded-lg text-[15px] font-bold",
                            answered && (isRight || isPicked) ? "bg-white/25" : "bg-street",
                          )}
                        >
                          {String.fromCharCode(65 + i)}
                        </span>
                        {opt}
                      </motion.button>
                    );
                  })}
                </div>
                <AnimatePresence>
                  {answered && (
                    <motion.div
                      initial={reduce ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4"
                      aria-live="polite"
                    >
                      <p className="text-[15px] leading-snug">
                        <b className={picked === q.answer ? "text-heal" : "text-danger"}>
                          {timedOut
                            ? "Time is up. "
                            : picked === q.answer
                              ? "Correct! "
                              : "Not quite. "}
                        </b>
                        {q.why}
                      </p>
                      <button
                        onClick={next}
                        style={{ ["--edge" as string]: "#0f4fd1" }}
                        className="btn-3d display bg-brand mt-4 flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl text-[19px] font-bold text-white"
                      >
                        {index === COUNT - 1 ? "See my coins" : "Next question"}{" "}
                        <ArrowRight className="size-5" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </AnimatePresence>
            <p className="tabular text-haze mt-3 text-center text-[13px] font-semibold">
              {correctSoFar} right so far
            </p>
          </div>
        )}

        {phase === "done" && reward && (
          <div className="card p-6 text-center">
            <Kubo mood={correctSoFar >= 3 ? "wow" : "sad"} size={110} className="mx-auto" />
            <h1 className="display mt-3 text-[36px] leading-tight font-bold">
              {correctSoFar === COUNT
                ? "Perfect run!"
                : correctSoFar >= 3
                  ? "Great sailing!"
                  : "Good try, captain!"}
            </h1>
            <p className="mt-2 text-[17px]">
              You got{" "}
              <b>
                {correctSoFar} of {COUNT}
              </b>{" "}
              right and earned{" "}
              <b className="text-load inline-flex items-center gap-1">
                {reward.coins} <Coin className="size-5" />
              </b>{" "}
              and <b className="text-brand">{reward.xp} XP</b>.
            </p>
            <p className="text-haze mt-2 text-[14px]">
              {correctSoFar >= 3
                ? "Come back tomorrow for a new challenge."
                : "Replay the missions to sharpen up, then try again tomorrow."}
            </p>
            <Link
              href="/"
              onClick={() => play("tap")}
              style={{ ["--edge" as string]: "#0f4fd1" }}
              className="btn-3d display bg-brand mt-6 flex min-h-14 items-center justify-center rounded-2xl text-[20px] font-bold text-white"
            >
              Back to the harbor
            </Link>
          </div>
        )}
      </div>
    </AppShell>
  );
}
