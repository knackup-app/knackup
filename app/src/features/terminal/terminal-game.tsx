"use client";

import { Check, CircleDot, Lightbulb, Lock, TerminalSquare } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { normalize, type TermLevel } from "@/content/terminal";
import { play } from "@/lib/sound";
import { cn } from "@/lib/utils";

/*
  "Your turn": a safe, pretend Linux shell. Nothing runs for real.
  You type real commands (or tap them on a phone) to work through the goals.
  Wrong commands get a gentle hint; commands that need admin rights ask for sudo.
*/

type Line = { kind: "in" | "out" | "info" | "warn" | "ok"; text: string };

export function TerminalGame({ level, onComplete }: { level: TermLevel; onComplete: () => void }) {
  const reduce = useReducedMotion() ?? false;
  const [lines, setLines] = useState<Line[]>(() =>
    level.intro.map((t) => ({ kind: "info", text: `# ${t}` })),
  );
  const [step, setStep] = useState(0);
  const [misses, setMisses] = useState(0);
  const [value, setValue] = useState("");
  const [showChips, setShowChips] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [hIndex, setHIndex] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const done = step >= level.steps.length;
  const current = level.steps[step];
  const prompt = `${level.user}@${level.host}:~${level.user === "root" ? "#" : "$"}`;

  useEffect(() => {
    screen.current?.scrollTo({
      top: screen.current.scrollHeight,
      behavior: reduce ? "auto" : "smooth",
    });
  }, [lines, reduce]);

  useEffect(() => {
    if (done) onComplete();
  }, [done, onComplete]);

  // Focus the input on laptops only (on phones it would pop the keyboard up).
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, []);

  function run(raw: string) {
    const cmd = normalize(raw);
    if (!cmd || done) return;
    const echo: Line = { kind: "in", text: `${prompt} ${cmd}` };
    setHistory((h) => [...h, cmd]);
    setHIndex(-1);
    setValue("");

    if (cmd === "clear") {
      setLines([]);
      return;
    }
    if (cmd === "help") {
      setLines((l) => [
        ...l,
        echo,
        { kind: "info", text: `# Goal: ${current.goal}` },
        { kind: "info", text: `# Hint: ${current.hint}` },
      ]);
      return;
    }
    const accepted = current.accept.map(normalize);
    if (accepted.includes(cmd)) {
      if (current.needsSudo && !cmd.startsWith("sudo ")) {
        const first = cmd.split(" ")[0];
        setLines((l) => [
          ...l,
          echo,
          { kind: "out", text: `${first}: Permission denied` },
          { kind: "warn", text: "This needs admin rights. Put sudo in front of the same command." },
        ]);
        play("wrong");
        return;
      }
      const isLast = step === level.steps.length - 1;
      setLines((l) => [
        ...l,
        echo,
        ...current.output.map((t) => ({ kind: "out" as const, text: t })),
        { kind: "ok", text: isLast ? `Done: ${level.done}` : `Goal done: ${current.goal}` },
      ]);
      setStep((s) => s + 1);
      setMisses(0);
      setShowChips(false);
      play(isLast ? "levelUp" : "correct");
      return;
    }
    const extra = level.extra?.[cmd];
    if (extra) {
      setLines((l) => [...l, echo, ...extra.map((t) => ({ kind: "out" as const, text: t }))]);
      return;
    }
    const isDecoy = current.decoys.map(normalize).includes(cmd);
    const n = misses + 1;
    setMisses(n);
    play("wrong");
    setLines((l) => [
      ...l,
      echo,
      isDecoy
        ? { kind: "warn", text: "That won't help with this goal. Try another command." }
        : {
            kind: "warn",
            text: `Not this one. ${n >= 2 ? `Hint: ${current.hint}` : "Type help for a hint."}`,
          },
    ]);
    if (n >= 2) setShowChips(true);
  }

  const chips = current
    ? (() => {
        const all = [current.accept[0], ...current.decoys];
        const k = step % 3;
        return [...all.slice(k), ...all.slice(0, k)];
      })()
    : [];

  return (
    <div className="flex flex-col gap-3 text-white">
      {/* Goals */}
      <div className="rounded-xl bg-[#0e1420] p-3 ring-1 ring-white/10">
        <p className="game flex items-center gap-1.5 text-[14px] font-semibold text-[#3cf0a0]">
          <TerminalSquare className="size-4" /> Goals on {level.host}
        </p>
        <ol className="mt-2 space-y-1">
          {level.steps.map((s, i) => (
            <li key={s.goal} className="flex items-start gap-2 text-[14px]">
              <span
                className={cn(
                  "mt-0.5 grid size-5 shrink-0 place-items-center rounded",
                  i < step
                    ? "bg-[#3cf0a0] text-[#06281a]"
                    : i === step
                      ? "text-[#ffc23d]"
                      : "text-white/30",
                )}
              >
                {i < step ? (
                  <Check className="size-3.5" strokeWidth={3} />
                ) : i === step ? (
                  <CircleDot className="size-4" />
                ) : (
                  <Lock className="size-3.5" />
                )}
              </span>
              <span
                className={cn(
                  "font-semibold",
                  i < step
                    ? "text-white/50 line-through"
                    : i === step
                      ? "text-white"
                      : "text-white/40",
                )}
              >
                {s.goal}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {/* The terminal */}
      <div className="overflow-hidden rounded-xl bg-[#05080d] ring-1 ring-white/10">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-2 font-mono text-[12px] text-white/50">
            {level.user}@{level.host} (practice shell, nothing runs for real)
          </span>
        </div>
        <div
          ref={screen}
          className="h-[260px] overflow-y-auto px-3 py-2 font-mono text-[12.5px] leading-relaxed sm:h-[300px]"
          onClick={() => input.current?.focus()}
          aria-live="polite"
        >
          {lines.map((l, i) => (
            <p
              key={i}
              className={cn(
                "break-words whitespace-pre-wrap",
                l.kind === "in" && "text-[#3cf0a0]",
                l.kind === "out" && "text-[#cfe9db]",
                l.kind === "info" && "text-white/45",
                l.kind === "warn" && "text-[#ffc23d]",
                l.kind === "ok" && "font-bold text-[#3cf0a0]",
              )}
            >
              {l.text}
            </p>
          ))}
          {!done && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run(value);
              }}
              className="flex items-center gap-2"
            >
              <label htmlFor="term-input" className="shrink-0 text-[#3cf0a0]">
                {prompt}
              </label>
              <input
                id="term-input"
                ref={input}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp" && history.length) {
                    e.preventDefault();
                    const n = hIndex < 0 ? history.length - 1 : Math.max(0, hIndex - 1);
                    setHIndex(n);
                    setValue(history[n]);
                  }
                }}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                aria-label={`Type a command for: ${current?.goal ?? ""}`}
                className="min-w-0 flex-1 bg-transparent text-[16px] text-white caret-[#3cf0a0] outline-none sm:text-[13px]"
              />
            </form>
          )}
        </div>
      </div>

      {/* Command chips: always on phones, on laptops after two misses or when asked */}
      <AnimatePresence mode="wait">
        {!done && (
          <motion.div
            key={step}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(showChips ? "block" : "block lg:hidden")}
          >
            <p className="text-haze game mb-1.5 text-[13px] font-semibold">
              Tap a command to run it
            </p>
            <div className="grid gap-2">
              {chips.map((c) => (
                <button
                  key={c}
                  onClick={() => run(c)}
                  className="min-h-11 rounded-lg bg-[#151b28] px-3 py-2 text-left font-mono text-[13px] text-[#cfe9db] ring-1 ring-white/10 hover:ring-[#ffc23d]/60"
                >
                  $ {c}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {!done && !showChips && (
        <button
          onClick={() => setShowChips(true)}
          className="game hidden min-h-11 items-center gap-1.5 self-start text-[14px] font-semibold text-white/60 hover:text-white lg:flex"
        >
          <Lightbulb className="size-4" /> Stuck? Show me some commands
        </button>
      )}
    </div>
  );
}
