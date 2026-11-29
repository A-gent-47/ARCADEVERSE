"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  DEFAULT_AVATAR_ID,
  isAvatarId,
  type AvatarId,
} from "@/lib/avatars";
import {
  STORAGE_KEYS,
  safeLocalStorage,
} from "@/services/storage/localStorage";

export interface PlayerState {
  nickname: string;
  avatarId: AvatarId;
  xp: number;
  level: number;
  gamesPlayed: number;
  totalPlaytimeSeconds: number;
  personalBests: Record<string, number>;
  unlockedAchievements: string[];
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  setNickname: (nickname: string) => void;
  setAvatar: (avatarId: AvatarId) => void;
  resetProfile: () => void;
}

const DEFAULT_PLAYER = {
  nickname: "PLAYER_01",
  avatarId: DEFAULT_AVATAR_ID,
  xp: 0,
  level: 1,
  gamesPlayed: 0,
  totalPlaytimeSeconds: 0,
  personalBests: {} as Record<string, number>,
  unlockedAchievements: [] as string[],
};

function sanitizeNickname(raw: string): string {
  const cleaned = raw.trim().slice(0, 18);
  return cleaned.length > 0 ? cleaned : DEFAULT_PLAYER.nickname;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set) => ({
      ...DEFAULT_PLAYER,
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),
      setNickname: (nickname) =>
        set({ nickname: sanitizeNickname(nickname) }),
      setAvatar: (avatarId) =>
        set({
          avatarId: isAvatarId(avatarId) ? avatarId : DEFAULT_AVATAR_ID,
        }),
      resetProfile: () =>
        set({
          ...DEFAULT_PLAYER,
          personalBests: {},
          unlockedAchievements: [],
        }),
    }),
    {
      name: STORAGE_KEYS.player,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        nickname: state.nickname,
        avatarId: state.avatarId,
        xp: state.xp,
        level: state.level,
        gamesPlayed: state.gamesPlayed,
        totalPlaytimeSeconds: state.totalPlaytimeSeconds,
        personalBests: state.personalBests,
        unlockedAchievements: state.unlockedAchievements,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
