"use client";

import { useEffect, useState } from "react";

/** Text that types itself out, like a live radio line. */
export function Typed({
  text,
  still,
  onDone,
}: {
  text: string;
  still: boolean;
  onDone?: () => void;
}) {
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
