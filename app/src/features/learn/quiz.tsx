"use client";

import { ArrowRight, Check, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import type { QuizQuestion } from "@/content/missions";
import { cn } from "@/lib/utils";

/** Three quick questions, one at a time, with the reason shown after each answer. */
export function Quiz({ questions, onDone }: { questions: QuizQuestion[]; onDone: (correct: number) => void }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const reduce = useReducedMotion();
  const q = questions[index];
  const answered = picked !== null;
  const last = index === questions.length - 1;

  function choose(i: number) {
    if (answered) return;
    setPicked(i);
    if (i === q.answer) setCorrect((c) => c + 1);
  }

  function next() {
    if (last) {
      onDone(correct);
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
  }

  return (
    <div>
      <div className="flex gap-1.5" aria-hidden>
        {questions.map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-300",
              i < index || (i === index && answered) ? "bg-heal" : i === index ? "bg-paper/60" : "bg-street",
            )}
          />
        ))}
      </div>
      <p className="tabular mt-3 text-[13px] font-semibold text-haze">
        Question {index + 1} of {questions.length}
      </p>

      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={reduce ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -24 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="display mt-2 text-[30px] leading-[1.02] font-extrabold">{q.question}</h2>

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
                  disabled={answered && !isPicked && !isRight}
                  animate={isPicked && !isRight && !reduce ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.35 }}
                  whileTap={answered ? undefined : { scale: 0.98 }}
                  className={cn(
                    "flex min-h-14 w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-[16px] font-medium ring-1 transition-colors duration-200",
                    !answered && "bg-block ring-street hover:ring-haze/60",
                    answered && isRight && "bg-heal/15 text-heal ring-heal",
                    answered && isPicked && !isRight && "bg-danger/15 text-danger ring-danger",
                    answered && !isPicked && !isRight && "bg-block text-haze/60 ring-street",
                  )}
                >
                  <span>{opt}</span>
                  {answered && isRight && <Check className="size-5 shrink-0" />}
                  {answered && isPicked && !isRight && <X className="size-5 shrink-0" />}
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {answered && (
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="mt-4"
                aria-live="polite"
              >
                <p className="text-[15px] leading-snug text-paper/90">
                  <b className={picked === q.answer ? "text-heal" : "text-danger"}>
                    {picked === q.answer ? "Correct. " : "Not quite. "}
                  </b>
                  {q.why}
                </p>
                <button
                  onClick={next}
                  className="mt-5 flex min-h-14 w-full items-center justify-between rounded-xl bg-paper px-5 text-ink active:scale-[0.98]"
                >
                  <span className="display text-[20px] font-extrabold tracking-wider uppercase">
                    {last ? "Finish mission" : "Next question"}
                  </span>
                  <ArrowRight className="size-5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
