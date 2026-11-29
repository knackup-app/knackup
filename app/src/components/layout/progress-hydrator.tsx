"use client";

import { useEffect } from "react";
import { setMuted, startMusic, stopMusic } from "@/lib/sound";
import { useProgress } from "@/store/progress";
import { useSettings } from "@/store/settings";

/**
 * Loads saved progress and settings after the first paint (avoids a server/client mismatch),
 * and starts the music on the first tap (browsers block sound before the user interacts).
 */
export function ProgressHydrator() {
  const sound = useSettings((s) => s.sound);
  const music = useSettings((s) => s.music);

  useEffect(() => {
    void useProgress.persist.rehydrate();
    void useSettings.persist.rehydrate();
  }, []);

  useEffect(() => {
    setMuted(!sound);
    if (!sound || !music) {
      stopMusic();
      return;
    }
    const begin = () => startMusic();
    window.addEventListener("pointerdown", begin, { once: true });
    return () => window.removeEventListener("pointerdown", begin);
  }, [sound, music]);

  return null;
}
