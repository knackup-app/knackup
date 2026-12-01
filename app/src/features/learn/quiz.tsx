"use client";

import { ArrowRight, Radio } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { QuizQuestion } from "@/content/missions";
import { Kubo } from "@/components/mascot";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";

/*
  The questions arrive as radio calls from harbor control. You answer by picking one of three
  action cards. A stamp says if it was the right call, control explains why, and a combo counts
  your right calls in a row. Keys 1, 2, 3 pick a card; Enter goes on.
*/

/** Text that types itself out, like a live radio line. */
function Typed({ text, still, onDone }: { text: string; still: boolean; onDone?: () => void }) {
  const [n, setN] = useState(still ? text.length : 0);
  useEffect(() => {
    if (still) {
      onDone?.();
      return;
    }
    const id = setInterval(() => {
      setN((v) => {
        if (v >= text.length) {
          clearInterval(id);
          return v;
        }
        return v + 1;
      });
    }, 18);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, still]);
  useEffect(() => {
    if (n >= text.length) onDone?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n >= text.length]);
  return (
    <span>
      <span>{text.slice(0, n)}</span>
      <span className="sr-only">{text.slice(n)}</span>
      {n < text.length && (
        <span
          className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[3px] animate-pulse bg-current"
          aria-hidden
        />
      )}
    </span>
  );
}

/** Moving signal bars while control is talking. */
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

export function Quiz({
  questions,
  onDone,
}: {
  questions: QuizQuestion[];
  onDone: (correct: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [talking, setTalking] = useState(true);
  const reduce = useReducedMotion() ?? false;
  const q = questions[index];
  const answered = picked !== null;
  const last = index === questions.length - 1;
  const right = answered && picked === q.answer;

  function choose(i: number) {
    if (answered) return;
    setPicked(i);
    const ok = i === q.answer;
    if (ok) {
      setCorrect((c) => c + 1);
      setCombo((c) => c + 1);
    } else setCombo(0);
    play(ok ? "correct" : "wrong");
  }

  function next() {
    if (last) {
      play("tap");
      onDone(correct);
      return;
    }
    play("whoosh");
    setIndex((i) => i + 1);
    setPicked(null);
    setTalking(true);
  }

  // Keys: 1 2 3 to answer, Enter for the next call.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input,textarea")) return;
      const k = Number(e.key);
      if (!answered && k >= 1 && k <= q.options.length) choose(k - 1);
      else if (answered && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="flex flex-1 flex-col">
      {/* Call counter and combo */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <p className="game tabular text-haze text-[15px] font-semibold">
            Call {index + 1} of {questions.length}
          </p>
          <div className="flex gap-1" aria-hidden>
            {questions.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 w-6 -skew-x-12 transition-colors duration-300",
                  i < index || (i === index && answered)
                    ? "bg-[#3cf0a0]"
                    : i === index
                      ? "bg-[#ffc23d]"
                      : "bg-white/15",
                )}
              />
            ))}
          </div>
        </div>
        <AnimatePresence>
          {combo >= 2 && (
            <motion.span
              key={combo}
              initial={reduce ? false : { scale: 1.6, rotate: -10, opacity: 0 }}
              animate={{ scale: 1, rotate: -4, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 16 }}
              className="game rounded bg-[#ffc23d] px-2 py-0.5 text-[16px] font-extrabold text-[#2a1a00] italic"
            >
              Combo x{combo}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -14, transition: { duration: 0.14 } }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="mt-4 flex flex-1 flex-col"
        >
          {/* Incoming call from control */}
          <div className="rounded-xl bg-[#0e1420] p-4 text-white ring-1 ring-white/10">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#1a2333] ring-2 ring-[#3cf0a0]/50">
                <Kubo mood="think" size={36} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="game flex items-center gap-1.5 text-[14px] font-semibold text-[#3cf0a0]">
                  <Radio className="size-4" /> Harbor control
                </p>
                <p className="text-[12px] text-white/50">Incoming call</p>
              </div>
              <Signal on={talking && !reduce} />
            </div>
            <h2 className="game mt-3 min-h-[3.2em] text-[26px] leading-[1.1] font-extrabold">
              <Typed text={q.question} still={reduce} onDone={() => setTalking(false)} />
            </h2>
          </div>

          {/* Your three possible calls */}
          <p className="game text-haze mt-5 text-[14px] font-semibold">Make the call</p>
          <div className="mt-2 grid gap-2.5" role="radiogroup" aria-label={q.question}>
            {q.options.map((opt, i) => {
              const isRight = i === q.answer;
              const isPicked = picked === i;
              return (
                <motion.button
                  key={opt}
                  role="radio"
                  aria-checked={isPicked}
                  onClick={() => choose(i)}
                  disabled={answered}
                  initial={reduce ? false : { opacity: 0, x: 30 }}
                  animate={{
                    opacity: answered && !isPicked && !isRight ? 0.4 : 1,
                    x: isPicked && !isRight && !reduce ? [0, -8, 8, -5, 5, 0] : 0,
                    scale: answered && isRight ? 1.02 : 1,
                  }}
                  transition={{ duration: 0.35, delay: answered ? 0 : 0.15 + i * 0.07 }}
                  whileHover={answered || reduce ? undefined : { x: 6 }}
                  whileTap={answered ? undefined : { scale: 0.98 }}
                  className={cn(
                    "relative flex min-h-16 w-full items-center gap-3 overflow-hidden rounded-lg px-3 py-3 text-left text-white ring-1 transition-colors",
                    !answered &&
                      "bg-[#151b28] ring-white/10 hover:bg-[#1b2333] hover:ring-[#ffc23d]/60",
                    answered && isRight && "bg-[#0f3a2a] ring-2 ring-[#3cf0a0]",
                    answered && isPicked && !isRight && "bg-[#3a1420] ring-2 ring-[#ff5577]",
                    answered && !isPicked && !isRight && "bg-[#151b28] ring-white/5",
                  )}
                >
                  <span
                    className={cn(
                      "game grid size-9 shrink-0 -skew-x-6 place-items-center rounded text-[18px] font-extrabold",
                      answered && isRight
                        ? "bg-[#3cf0a0] text-[#06281a]"
                        : answered && isPicked
                          ? "bg-[#ff5577] text-white"
                          : "bg-white/10 text-white",
                    )}
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <span className="flex-1 text-[16px] leading-snug font-semibold">{opt}</span>
                  {answered && (isPicked || isRight) && (
                    <motion.span
                      initial={reduce ? false : { scale: 2.2, rotate: -18, opacity: 0 }}
                      animate={{ scale: 1, rotate: -8, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 18 }}
                      className={cn(
                        "game shrink-0 rounded border-2 px-1.5 text-[13px] font-extrabold uppercase italic",
                        isRight
                          ? "border-[#3cf0a0] text-[#3cf0a0]"
                          : "border-[#ff5577] text-[#ff5577]",
                      )}
                    >
                      {isRight ? "Right call" : "Wrong call"}
                    </motion.span>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Control replies */}
          <AnimatePresence>
            {answered && (
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.15 }}
                className="mt-4"
                aria-live="polite"
              >
                <div className="rounded-xl bg-[#0e1420] p-4 text-white ring-1 ring-white/10">
                  <p
                    className={cn(
                      "game text-[15px] font-extrabold uppercase italic",
                      right ? "text-[#3cf0a0]" : "text-[#ff5577]",
                    )}
                  >
                    {right ? "Control: Nice call, captain." : "Control: Not quite. Here's why."}
                  </p>
                  <p className="mt-1 text-[15px] leading-snug text-white/85">
                    <Typed text={q.why} still={reduce} />
                  </p>
                </div>
                <button
                  onClick={next}
                  className={cn(
                    "game mt-4 flex min-h-14 w-full -skew-x-6 items-center justify-center gap-2 rounded-lg text-[21px] font-extrabold uppercase italic transition-transform active:scale-[0.98]",
                    last ? "bg-[#3cf0a0] text-[#06281a]" : "bg-[#ffc23d] text-[#2a1a00]",
                  )}
                >
                  <span className="flex skew-x-6 items-center gap-2">
                    {last ? "Finish mission" : "Next call"} <ArrowRight className="size-5" />
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
