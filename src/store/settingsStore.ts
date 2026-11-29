"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  STORAGE_KEYS,
  safeLocalStorage,
} from "@/services/storage/localStorage";

export type VisualQuality = "low" | "medium" | "high";

export interface SettingsState {
  masterSound: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  reducedMotion: boolean;
  visualQuality: VisualQuality;
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  toggleMasterSound: () => void;
  setMasterSound: (value: boolean) => void;
  toggleMusic: () => void;
  setMusicEnabled: (value: boolean) => void;
  toggleSfx: () => void;
  setSfxEnabled: (value: boolean) => void;
  toggleReducedMotion: () => void;
  setReducedMotion: (value: boolean) => void;
  setVisualQuality: (quality: VisualQuality) => void;
  resetSettings: () => void;
}

const DEFAULT_SETTINGS = {
  masterSound: true,
  musicEnabled: true,
  sfxEnabled: true,
  reducedMotion: false,
  visualQuality: "high" as VisualQuality,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),
      toggleMasterSound: () =>
        set((state) => ({ masterSound: !state.masterSound })),
      setMasterSound: (value) => set({ masterSound: value }),
      toggleMusic: () =>
        set((state) => ({ musicEnabled: !state.musicEnabled })),
      setMusicEnabled: (value) => set({ musicEnabled: value }),
      toggleSfx: () => set((state) => ({ sfxEnabled: !state.sfxEnabled })),
      setSfxEnabled: (value) => set({ sfxEnabled: value }),
      toggleReducedMotion: () =>
        set((state) => ({ reducedMotion: !state.reducedMotion })),
      setReducedMotion: (value) => set({ reducedMotion: value }),
      setVisualQuality: (quality) => set({ visualQuality: quality }),
      resetSettings: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: STORAGE_KEYS.settings,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        masterSound: state.masterSound,
        musicEnabled: state.musicEnabled,
        sfxEnabled: state.sfxEnabled,
        reducedMotion: state.reducedMotion,
        visualQuality: state.visualQuality,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
