"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

type SettingsState = {
  sound: boolean;
  music: boolean;
  setSound: (on: boolean) => void;
  setMusic: (on: boolean) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      sound: true,
      music: true,
      setSound: (sound) => set({ sound }),
      setMusic: (music) => set({ music }),
    }),
    { name: "knackup-settings", skipHydration: true },
  ),
);
