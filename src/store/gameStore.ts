"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { GameRegistry } from "@/games/registry/gameRegistry";
import {
  STORAGE_KEYS,
  safeLocalStorage,
} from "@/services/storage/localStorage";

const MAX_RECENT_HISTORY = 8;

export interface GameStoreState {
  favourites: string[];
  recentlyVisited: string[];
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  toggleFavourite: (gameId: string) => void;
  recordGameVisit: (gameId: string) => void;
  clearHistory: () => void;
  resetGameData: () => void;
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set) => ({
      favourites: [],
      recentlyVisited: [],
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),
      toggleFavourite: (gameId) => {
        if (!GameRegistry.has(gameId)) return;
        set((state) => {
          const exists = state.favourites.includes(gameId);
          return {
            favourites: exists
              ? state.favourites.filter((id) => id !== gameId)
              : [gameId, ...state.favourites],
          };
        });
      },
      recordGameVisit: (gameId) => {
        if (!GameRegistry.has(gameId)) return;
        set((state) => {
          const next = [
            gameId,
            ...state.recentlyVisited.filter((id) => id !== gameId),
          ].slice(0, MAX_RECENT_HISTORY);
          return { recentlyVisited: next };
        });
      },
      clearHistory: () => set({ recentlyVisited: [] }),
      resetGameData: () => set({ favourites: [], recentlyVisited: [] }),
    }),
    {
      name: STORAGE_KEYS.games,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        favourites: state.favourites,
        recentlyVisited: state.recentlyVisited,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
