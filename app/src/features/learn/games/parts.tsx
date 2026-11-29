"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type PodState = "running" | "starting" | "crashed" | "broken" | "unknown";

const podStyle: Record<PodState, string> = {
  running: "bg-heal/15 ring-heal text-heal",
  starting: "bg-load/10 ring-load text-load",
  crashed: "bg-danger/20 ring-danger text-danger",
  broken: "bg-danger/15 ring-danger text-danger",
  unknown: "bg-street ring-haze/40 text-haze",
};

const podLabel: Record<PodState, string> = {
  running: "Running",
  starting: "Starting",
  crashed: "Crashed",
  broken: "Can't start",
  unknown: "Unknown",
};

/** One copy of the app, drawn as a lit block with its state underneath. */
export function Pod({
  name,
  state,
  tag,
  onTap,
  disabled,
  size = "md",
}: {
  name: string;
  state: PodState;
  tag?: string;
  onTap?: () => void;
  disabled?: boolean;
  size?: "sm" | "md";
}) {
  const reduce = useReducedMotion();
  const Comp = onTap ? motion.button : motion.div;
  return (
    <Comp
      layout={!reduce}
      layoutId={name}
      initial={reduce ? false : { opacity: 0, scale: 0.6 }}
      animate={
        state === "crashed" && !reduce
          ? { opacity: 1, scale: 1, x: [0, -4, 4, -3, 3, 0] }
          : { opacity: 1, scale: 1, x: 0 }
      }
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, filter: "blur(4px)" }}
      transition={{
        type: "spring",
        stiffness: 420,
        damping: 30,
        x: { type: "tween", duration: 0.4 },
      }}
      whileTap={onTap && !disabled ? { scale: 0.92 } : undefined}
      onClick={disabled ? undefined : onTap}
      disabled={onTap ? disabled : undefined}
      aria-label={onTap ? `Crash ${name}` : `${name}: ${podLabel[state]}`}
      className={cn(
        "flex flex-col items-center gap-1.5 rounded-xl p-2 ring-2 transition-colors duration-300",
        podStyle[state],
        size === "sm" ? "w-[58px]" : "w-[84px]",
        onTap && !disabled && "cursor-pointer",
      )}
    >
      <span className={cn("grid grid-cols-3 gap-1", size === "sm" ? "p-0.5" : "p-1")} aria-hidden>
        {Array.from({ length: size === "sm" ? 6 : 9 }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "rounded-[2px] bg-current",
              size === "sm" ? "size-2" : "size-3",
              state === "crashed" || state === "unknown"
                ? i % 3 === 1
                  ? "opacity-80"
                  : "opacity-20"
                : "opacity-80",
              state === "starting" && i > 4 && "opacity-20",
            )}
          />
        ))}
      </span>
      <span className="text-center text-[10px] leading-none font-bold tracking-wider whitespace-nowrap uppercase">
        {tag ?? podLabel[state]}
      </span>
    </Comp>
  );
}

/** plain = a plain-English note (sans font); otherwise it is real kubectl output (mono). */
export type LogLine = { id: number; text: string; tone?: "ok" | "bad" | "warn"; plain?: boolean };

/** A live terminal feed that shows what kubectl would print. */
export function LiveLog({ lines }: { lines: LogLine[] }) {
  return (
    <div
      role="log"
      aria-live="polite"
      className="ring-street h-[104px] overflow-hidden rounded-xl bg-[#0a0e17] px-3 py-2.5 font-mono text-[11.5px] leading-[1.55] ring-1"
    >
      <AnimatePresence initial={false}>
        {lines.slice(-5).map((l) => (
          <motion.p
            key={l.id}
            layout="position"
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className={cn(
              "truncate",
              l.plain && "font-sans text-[12.5px]",
              l.tone === "ok" && "text-[#2fe0a8]",
              l.tone === "bad" && "text-[#ff6b88]",
              l.tone === "warn" && "text-[#ffc23d]",
              !l.tone && "text-[#a9b8d2]",
            )}
          >
            {l.text}
          </motion.p>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Goal checklist shown under each game. */
export function Goals({ items }: { items: { label: string; done: boolean }[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((g) => (
        <li key={g.label} className="flex items-center gap-2.5 text-[14px]">
          <span
            aria-hidden
            className={cn(
              "grid size-5 shrink-0 place-items-center rounded-full ring-2 transition-colors duration-300",
              g.done ? "bg-heal ring-heal" : "ring-line",
            )}
          >
            {g.done && (
              <svg viewBox="0 0 12 12" className="text-ink size-3">
                <path
                  d="M2.5 6.2l2.2 2.2 4.8-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </span>
          <span className={cn(g.done ? "text-paper" : "text-haze")}>
            {g.label}
            <span className="sr-only">{g.done ? " (done)" : ""}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

let logId = 0;
export const nextLogId = () => ++logId;

export function podName(seed: number) {
  const chars = "abcdefghjkmnpqrstvwxz23456789";
  let s = seed * 7919 + 13;
  let out = "";
  for (let i = 0; i < 5; i++) {
    s = (s * 48271) % 2147483647;
    out += chars[s % chars.length];
  }
  return `knackup-${out}`;
}
