"use client";

import { useEffect } from "react";
import { useProgress } from "@/store/progress";

/** Loads saved progress from the browser after the first paint (avoids a server/client mismatch). */
export function ProgressHydrator() {
  useEffect(() => {
    void useProgress.persist.rehydrate();
  }, []);
  return null;
}
