"use client";

import confetti from "canvas-confetti";

const colors = ["#1f6bff", "#ffb31a", "#0fa47a", "#e8395a", "#8b5cf6"];

/** A short burst of confetti from both sides of the screen. */
export function celebrate() {
  const base = {
    particleCount: 70,
    spread: 70,
    startVelocity: 45,
    colors,
    disableForReducedMotion: true,
  };
  void confetti({ ...base, origin: { x: 0.15, y: 0.7 }, angle: 60 });
  void confetti({ ...base, origin: { x: 0.85, y: 0.7 }, angle: 120 });
}
