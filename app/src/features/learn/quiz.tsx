"use client";

import { ArrowRight, Check, CircleDot, Lock, Radio, RotateCcw } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { Mission } from "@/content/missions";
import { Kubo } from "@/components/mascot";
import { Typed } from "@/components/typed";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";

/*
  Close the incident. The quiz is the incident ticket: each question is one task,
  and answering it right fixes that part (it is logged and ticked off).
  A wrong call is explained and you try again, like on a real on-call shift.
  Only right first calls count for the score. Keys 1, 2, 3 pick; Enter goes on.
*/

const STATUS = ["Investigating", "Fixing", "Verifying", "Resolved"];

function Signal({ on }: { on: boolean }) {
  return (
    <span className="flex h-4 items-end gap-[3px]" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-[#3cf0a0]"
          animate={on ? { height: [4, 14, 6, 12, 4] } : { height: 4 }}
          transition={on ? { duration: 0.7, repeat: Infinity, delay: i * 0.09 } : { duration: 0.2 }}
        />
      ))}
    </span>
  );
}

export function Quiz({ mission, onDone }: { mission: Mission; onDone: (correct: number) => void }) {
  const questions = mission.quiz;
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]); // wrong calls on this task
  const [solved, setSolved] = useState(false);
  const [firstTry, setFirstTry] = useState(0);
  const [talking, setTalking] = useState(true);
  const reduce = useReducedMotion() ?? false;
  const q = questions[index];
  const last = index === questions.length - 1;
  const closed = index + (solved ? 1 : 0);
  const lastWrong = wrong[wrong.length - 1];
  const showWhy = solved || lastWrong !== undefined;

  function choose(i: number) {
    if (solved || wrong.includes(i)) return;
    if (i === q.answer) {
      setSolved(true);
      if (wrong.length === 0) setFirstTry((c) => c + 1);
      play("correct");
    } else {
      setWrong((w) => [...w, i]);
      play("wrong");
    }
  }

  function next() {
    if (last) {
      play("levelUp");
      onDone(firstTry);
      return;
    }
    play("whoosh");
    setIndex((i) => i + 1);
    setWrong([]);
    setSolved(false);
    setTalking(true);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (!solved && k >= 1 && k <= q.options.length) choose(k - 1);
      else if (solved && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const ticket = `INC-${1040 + mission.number * 7}`;

  return (
    <div className="flex flex-1 flex-col text-white">
      {/* The incident ticket */}
      <div className="rounded-xl bg-[#0e1420] p-4 ring-1 ring-white/10">
        <div className="flex items-center justify-between gap-2">
          <p className="game tabular text-[14px] font-semibold text-white/60">
            {ticket} · {mission.district}
          </p>
          <span
            className={cn(
              "game rounded px-2 py-0.5 text-[13px] font-extrabold uppercase italic transition-colors",
              closed === 3 ? "bg-[#3cf0a0] text-[#06281a]" : "bg-[#ff5577] text-white",
            )}
          >
            {closed === 3 ? "Closed" : "Sev 2 · Open"}
          </span>
        </div>
        <h1 className="game mt-1 text-[28px] leading-none font-extrabold uppercase italic">
          Close the incident
        </h1>
        {/* status track */}
        <div className="mt-3 grid grid-cols-4 gap-1" aria-label={`Status: ${STATUS[closed]}`}>
          {STATUS.map((s, i) => (
            <div key={s}>
              <div
                className={cn(
                  "h-1.5 -skew-x-12 transition-colors duration-500",
                  i < closed ? "bg-[#3cf0a0]" : i === closed ? "bg-[#ffc23d]" : "bg-white/12",
                )}
              />
              <p
                className={cn(
                  "game mt-1 text-[12px] font-semibold",
                  i === closed ? "text-[#ffc23d]" : i < closed ? "text-[#3cf0a0]" : "text-white/40",
                )}
              >
                {s}
              </p>
            </div>
          ))}
        </div>
        {/* tasks */}
        <ol className="mt-3 space-y-1.5">
          {questions.map((t, i) => {
            const done = i < closed;
            const now = i === index && !solved;
            return (
              <li key={t.task} className="flex items-start gap-2 text-[15px]">
                <span
                  className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded",
                    done ? "bg-[#3cf0a0] text-[#06281a]" : now ? "text-[#ffc23d]" : "text-white/30",
                  )}
                >
                  {done ? (
                    <Check className="size-3.5" strokeWidth={3} />
                  ) : now ? (
                    <CircleDot className="size-4" />
                  ) : (
                    <Lock className="size-3.5" />
                  )}
                </span>
                <span
                  className={cn(
                    "font-semibold",
                    done ? "text-white/55 line-through" : now ? "text-white" : "text-white/40",
                  )}
                >
                  {t.task}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -12, transition: { duration: 0.12 } }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3"
        >
          {/* Control asks */}
          <div className="rounded-xl bg-[#0e1420] p-4 ring-1 ring-white/10">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#1a2333] ring-2 ring-[#3cf0a0]/50">
                <Kubo mood="think" size={32} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="game flex items-center gap-1.5 text-[14px] font-semibold text-[#3cf0a0]">
                  <Radio className="size-4" /> Task {index + 1}: {q.task}
                </p>
                <p className="text-[12px] text-white/50">Harbor control</p>
              </div>
              <Signal on={talking && !reduce} />
            </div>
            <h2 className="game mt-3 text-[24px] leading-[1.1] font-extrabold">
              <Typed text={q.question} still={reduce} onDone={() => setTalking(false)} />
            </h2>
          </div>

          <div className="mt-3 grid gap-2.5" role="radiogroup" aria-label={q.question}>
            {q.options.map((opt, i) => {
              const isRight = i === q.answer;
              const isWrong = wrong.includes(i);
              const greenNow = solved && isRight;
              return (
                <motion.button
                  key={opt}
                  role="radio"
                  aria-checked={greenNow || isWrong}
                  onClick={() => choose(i)}
                  disabled={solved || isWrong}
                  initial={reduce ? false : { opacity: 0, x: 30 }}
                  animate={{
                    opacity: (solved && !isRight) || (isWrong && !solved) ? 0.55 : 1,
                    x: isWrong && i === lastWrong && !solved && !reduce ? [0, -8, 8, -5, 5, 0] : 0,
                    scale: greenNow ? 1.02 : 1,
                  }}
                  transition={{
                    duration: 0.35,
                    delay: solved || wrong.length ? 0 : 0.15 + i * 0.07,
                  }}
                  whileHover={solved || isWrong || reduce ? undefined : { x: 6 }}
                  className={cn(
                    "flex min-h-15 w-full items-center gap-3 rounded-lg px-3 py-3 text-left ring-1 transition-colors",
                    greenNow && "bg-[#0f3a2a] ring-2 ring-[#3cf0a0]",
                    isWrong && "bg-[#3a1420] ring-[#ff5577]/70",
                    !greenNow &&
                      !isWrong &&
                      "bg-[#151b28] ring-white/10 hover:bg-[#1b2333] hover:ring-[#ffc23d]/60",
                  )}
                >
                  <span
                    className={cn(
                      "game grid size-9 shrink-0 -skew-x-6 place-items-center rounded text-[18px] font-extrabold",
                      greenNow
                        ? "bg-[#3cf0a0] text-[#06281a]"
                        : isWrong
                          ? "bg-[#ff5577]"
                          : "bg-white/10",
                    )}
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <span className="flex-1 text-[16px] leading-snug font-semibold">{opt}</span>
                  {(greenNow || isWrong) && (
                    <motion.span
                      initial={reduce ? false : { scale: 2.2, rotate: -18, opacity: 0 }}
                      animate={{ scale: 1, rotate: -8, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 18 }}
                      className={cn(
                        "game shrink-0 rounded border-2 px-1.5 text-[13px] font-extrabold uppercase italic",
                        greenNow
                          ? "border-[#3cf0a0] text-[#3cf0a0]"
                          : "border-[#ff5577] text-[#ff5577]",
                      )}
                    >
                      {greenNow ? "Fixed" : "Didn't work"}
                    </motion.span>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* What happened */}
          <AnimatePresence mode="wait">
            {showWhy && (
              <motion.div
                key={solved ? "solved" : `wrong-${wrong.length}`}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.08 } }}
                className="mt-3 rounded-xl bg-[#0e1420] p-4 ring-1 ring-white/10"
                aria-live="polite"
              >
                {solved ? (
                  <>
                    <p className="game text-[15px] font-extrabold text-[#3cf0a0] uppercase italic">
                      {wrong.length === 0 ? "Fixed on the first try" : "Fixed"}
                    </p>
                    <p className="mt-1 text-[15px] leading-snug text-white/85">{q.why}</p>
                  </>
                ) : (
                  <>
                    <p className="game flex items-center gap-1.5 text-[15px] font-extrabold text-[#ff7a8a] uppercase italic">
                      <RotateCcw className="size-4" /> That didn&apos;t fix it. Try another call.
                    </p>
                    <p className="mt-1 text-[15px] leading-snug text-white/85">
                      Hint: think about what the captain showed in the backend.
                    </p>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {solved && (
            <button
              onClick={next}
              className={cn(
                "game mt-4 flex min-h-14 w-full -skew-x-6 items-center justify-center gap-2 rounded-lg text-[21px] font-extrabold uppercase italic transition-transform active:scale-[0.98]",
                last ? "bg-[#3cf0a0] text-[#06281a]" : "bg-[#ffc23d] text-[#2a1a00]",
              )}
            >
              <span className="flex skew-x-6 items-center gap-2">
                {last ? "Close the incident" : "Next task"} <ArrowRight className="size-5" />
              </span>
            </button>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Incident log */}
      <div className="mt-4 rounded-lg bg-[#05080d] p-3 font-mono text-[12px] leading-relaxed ring-1 ring-white/10">
        <p className="text-white/50">incident log · {ticket}</p>
        <p className="text-[#ff7a8a]">
          02:14 PAGE {mission.district}: {mission.title.toLowerCase()}
        </p>
        {questions.slice(0, closed).map((t, i) => (
          <motion.p
            key={t.fixed}
            initial={reduce ? false : { opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-[#cfe9db]"
          >
            02:{String(16 + i * 3).padStart(2, "0")} FIX {t.fixed}
          </motion.p>
        ))}
      </div>
    </div>
  );
}
