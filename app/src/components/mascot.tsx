"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";

/** Short, true Kubernetes facts Kubo shares when you poke him. */
export const KUBO_TIPS = [
  "Kubernetes is Greek for helmsman. That's why I wear the cap!",
  "A pod is the smallest thing Kubernetes runs. Think of it as one container box.",
  "If a pod crashes, Kubernetes starts a new one. No phone call at 3 AM.",
  "kubectl get pods shows every pod and whether it is healthy.",
  "A rollback takes you back to the last version that worked.",
  "Autoscaling adds pods when traffic jumps, and removes them when it calms down.",
  "If a whole server dies, its pods move to the servers still standing.",
];

export type Mood = "happy" | "wow" | "sad" | "think";

/**
 * Kubo, the KnackUp guide: a round pod with a captain's cap and a ship's-wheel badge
 * (Kubernetes means "helmsman"). Original character, drawn in code.
 */
export function Kubo({
  mood = "happy",
  size = 72,
  className,
}: {
  mood?: Mood;
  size?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={cn("shrink-0 overflow-visible", className)}
      aria-hidden
      animate={reduce ? undefined : mood === "wow" ? { y: [0, -10, 0] } : { y: [0, -2, 0] }}
      transition={
        reduce
          ? undefined
          : {
              duration: mood === "wow" ? 0.5 : 2.6,
              repeat: mood === "wow" ? 2 : Infinity,
              ease: "easeInOut",
            }
      }
    >
      {/* shadow */}
      <ellipse cx="50" cy="94" rx="24" ry="4" fill="rgba(20,33,61,0.15)" />
      {/* body */}
      <rect x="18" y="30" width="64" height="60" rx="26" fill="#3b82ff" />
      <rect x="18" y="30" width="64" height="60" rx="26" fill="url(#kubo-shine)" />
      <defs>
        <linearGradient id="kubo-shine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* belly window, like a container port */}
      <rect x="34" y="66" width="32" height="16" rx="8" fill="#dbe8ff" />
      {/* ship's wheel badge */}
      <g transform="translate(50 74)">
        <circle r="5.5" fill="none" stroke="#1f6bff" strokeWidth="2" />
        {[0, 45, 90, 135].map((a) => (
          <line
            key={a}
            x1="-8"
            y1="0"
            x2="8"
            y2="0"
            stroke="#1f6bff"
            strokeWidth="1.6"
            transform={`rotate(${a})`}
            strokeLinecap="round"
          />
        ))}
        <circle r="1.8" fill="#1f6bff" />
      </g>
      {/* captain cap */}
      <path d="M24 34 Q50 8 76 34 Z" fill="#ffffff" />
      <rect x="22" y="31" width="56" height="7" rx="3.5" fill="#14213d" />
      <circle cx="50" cy="24" r="4" fill="#ffb31a" />
      {/* cheeks */}
      <circle cx="30" cy="56" r="4.5" fill="#ff8fb1" opacity="0.7" />
      <circle cx="70" cy="56" r="4.5" fill="#ff8fb1" opacity="0.7" />
      {/* eyes */}
      {mood === "sad" ? (
        <g stroke="#14213d" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M33 50 q5 -4 10 0" />
          <path d="M57 50 q5 -4 10 0" />
        </g>
      ) : mood === "think" ? (
        <g fill="#14213d">
          <circle cx="38" cy="49" r="4.2" />
          <circle cx="62" cy="47" r="4.2" />
        </g>
      ) : (
        <g className="blink" fill="#14213d">
          <ellipse cx="38" cy="49" rx={mood === "wow" ? 5.2 : 4.4} ry={mood === "wow" ? 6 : 5} />
          <ellipse cx="62" cy="49" rx={mood === "wow" ? 5.2 : 4.4} ry={mood === "wow" ? 6 : 5} />
          <circle cx="39.5" cy="47" r="1.4" fill="#fff" />
          <circle cx="63.5" cy="47" r="1.4" fill="#fff" />
        </g>
      )}
      {/* mouth */}
      {mood === "happy" && (
        <path
          d="M43 59 q7 7 14 0"
          stroke="#14213d"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {mood === "wow" && <ellipse cx="50" cy="61" rx="5" ry="6" fill="#14213d" />}
      {mood === "sad" && (
        <path
          d="M43 63 q7 -6 14 0"
          stroke="#14213d"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {mood === "think" && (
        <path d="M44 61 h12" stroke="#14213d" strokeWidth="3" strokeLinecap="round" />
      )}
      {/* arms */}
      <path
        d={mood === "wow" ? "M18 58 l-10 -14" : "M18 62 l-8 6"}
        stroke="#3b82ff"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d={
          mood === "wow"
            ? "M82 58 l10 -14"
            : mood === "think"
              ? "M82 60 q4 -10 -6 -14"
              : "M82 62 l8 6"
        }
        stroke="#3b82ff"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
    </motion.svg>
  );
}

/**
 * Kubo with a speech bubble. The text animates in whenever it changes.
 * With `tips`, tapping Kubo makes him jump and share the next tip for a few seconds.
 */
export function KuboSays({
  children,
  mood = "happy",
  size = 64,
  className,
  tips,
}: {
  children: React.ReactNode;
  mood?: Mood;
  size?: number;
  className?: string;
  tips?: string[];
}) {
  const reduce = useReducedMotion();
  const [tip, setTip] = useState<number | null>(null);
  const [pokes, setPokes] = useState(0);
  useEffect(() => {
    if (tip === null) return;
    const id = setTimeout(() => setTip(null), 6000);
    return () => clearTimeout(id);
  }, [tip, pokes]);
  const showing = tip !== null && tips ? tips[tip % tips.length] : null;
  const body = showing ?? children;
  const kubo = <Kubo mood={showing ? "wow" : mood} size={size} />;
  return (
    <div className={cn("flex items-end gap-2.5", className)}>
      {tips ? (
        <motion.button
          type="button"
          aria-label="Poke Kubo for a tip"
          className="shrink-0 cursor-pointer rounded-full outline-offset-4"
          whileHover={reduce ? undefined : { rotate: -4, scale: 1.04 }}
          whileTap={reduce ? undefined : { scale: 0.86, rotate: 6 }}
          animate={reduce || pokes === 0 ? undefined : { y: [0, -14, 0] }}
          key={pokes}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.3, 1] }}
          onClick={() => {
            play("tap");
            setPokes((p) => p + 1);
            setTip((t) => (t === null ? pokes : t + 1));
          }}
        >
          {kubo}
        </motion.button>
      ) : (
        kubo
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={typeof body === "string" ? body : mood}
          initial={reduce ? false : { opacity: 0, scale: 0.9, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
          transition={{ type: "spring", stiffness: 420, damping: 28 }}
          style={{ transformOrigin: "left bottom" }}
          className="card relative mb-3 rounded-2xl rounded-bl-md px-4 py-2.5 text-[15px] leading-snug font-medium"
          role="status"
        >
          {body}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
