/**
 * "Your turn" terminal levels: a safe, pretend Linux shell in the browser.
 * Each step has a goal, the commands that complete it, and what the shell prints.
 * Commands are compared after trimming and squeezing spaces.
 */

export type TermStep = {
  goal: string;
  /** Commands that complete this step (first one is shown as the answer chip). */
  accept: string[];
  output: string[];
  hint: string;
  /** Two wrong-but-plausible commands shown next to the right one on phones. */
  decoys: [string, string];
  /** Shown if the right command is typed without sudo. */
  needsSudo?: boolean;
};

export type TermLevel = {
  host: string;
  user: string;
  intro: string[];
  steps: TermStep[];
  /** Safe extra commands that print something but don't advance. */
  extra?: Record<string, string[]>;
  done: string;
};

export function normalize(cmd: string) {
  return cmd.trim().replace(/\s+/g, " ");
}
