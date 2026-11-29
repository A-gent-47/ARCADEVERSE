import { GameRegistry } from "@/games/registry/gameRegistry";
import type { GameMetadata } from "@/games/types/game";

export interface PersonalBestEntry {
  game: GameMetadata;
  score: number;
}

export const XP_PER_LEVEL = 500;

export function getLevelProgress(xp: number, level: number) {
  const currentFloor = Math.max(0, (level - 1) * XP_PER_LEVEL);
  const nextThreshold = level * XP_PER_LEVEL;
  const xpIntoLevel = Math.max(0, xp - currentFloor);
  const percent = Math.min(
    100,
    Math.round((xpIntoLevel / XP_PER_LEVEL) * 100)
  );

  return {
    xpIntoLevel,
    xpForNextLevel: XP_PER_LEVEL,
    nextThreshold,
    percent,
  };
}

export function formatPlaytime(totalSeconds: number): string {
  if (totalSeconds <= 0) {
    return "0m";
  }
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function getPersonalBestEntries(
  personalBests: Record<string, number>
): PersonalBestEntry[] {
  return Object.entries(personalBests)
    .map(([gameId, score]) => {
      const game = GameRegistry.getById(gameId);
      if (!game) return null;
      return { game, score };
    })
    .filter((entry): entry is PersonalBestEntry => entry !== null)
    .sort((a, b) => b.score - a.score);
}
