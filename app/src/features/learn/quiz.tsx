"use client";

import { ArrowRight, Check, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import type { QuizQuestion } from "@/content/missions";
import { KuboSays } from "@/components/mascot";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";

/** Three quick questions, one at a time, with the reason shown after each answer. */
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
  const reduce = useReducedMotion();
  const q = questions[index];
  const answered = picked !== null;
  const last = index === questions.length - 1;

  function choose(i: number) {
    if (answered) return;
    setPicked(i);
    const ok = i === q.answer;
    if (ok) setCorrect((c) => c + 1);
    play(ok ? "correct" : "wrong");
  }

  function next() {
    play("tap");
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
              i < index || (i === index && answered)
                ? "bg-heal"
                : i === index
                  ? "bg-brand"
                  : "bg-street",
            )}
          />
        ))}
      </div>
      <p className="tabular text-haze mt-3 text-[13px] font-semibold">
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
          <h2 className="display mt-2 text-[26px] leading-tight font-bold">{q.question}</h2>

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
                    "btn-3d flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[16px] font-semibold",
                    !answered && "border-line bg-block hover:border-brand",
                    answered && isRight && "border-heal bg-heal text-white",
                    answered && isPicked && !isRight && "border-danger bg-danger text-white",
                    answered && !isPicked && !isRight && "border-line bg-block opacity-55",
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
                <KuboSays mood={picked === q.answer ? "wow" : "sad"} size={56}>
                  <b className={picked === q.answer ? "text-heal" : "text-danger"}>
                    {picked === q.answer ? "Yes! " : "Almost. "}
                  </b>
                  {q.why}
                </KuboSays>
                <button
                  onClick={next}
                  style={{ ["--edge" as string]: "#0f4fd1" }}
                  className="btn-3d bg-brand mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-5 text-white"
                >
                  <span className="display text-[20px] font-bold">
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
