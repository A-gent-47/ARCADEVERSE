import type { StateStorage } from "zustand/middleware";

export const STORAGE_KEYS = {
  settings: "arcadeverse.settings.v1",
  player: "arcadeverse.player.v1",
  games: "arcadeverse.games.v1",
} as const;

export const safeLocalStorage: StateStorage = {
  getItem: (name: string): string | null => {
    if (typeof window === "undefined") {
      return null;
    }
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === "undefined") {
      return;
    }
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore quota or private mode storage failures
    }
  },
  removeItem: (name: string): void => {
    if (typeof window === "undefined") {
      return;
    }
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore storage removal errors
    }
  },
};

export function clearAllArcadeverseStorage(): void {
  if (typeof window === "undefined") {
    return;
  }
  Object.values(STORAGE_KEYS).forEach((key) => {
    safeLocalStorage.removeItem(key);
  });
}
