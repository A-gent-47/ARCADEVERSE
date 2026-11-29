export type GameCategory =
  | "Arcade"
  | "Puzzle"
  | "Strategy"
  | "Action"
  | "Board";

export type GameDifficulty = "Casual" | "Balanced" | "Intense";

export type CabinetWall = "left" | "right" | "back";

export interface CabinetPlacement {
  wall: CabinetWall;
  slotIndex: number;
  primaryGlow: string;
  secondaryGlow: string;
}

export interface GameControlBinding {
  keys: string;
  action: string;
}

export type GameId =
  | "ludo"
  | "tic-tac-toe"
  | "flappy-bird"
  | "snake"
  | "space-invaders"
  | "tetris"
  | "brick-breaker"
  | "memory-match";

export interface GameMetadata {
  id: GameId;
  title: string;
  tagline: string;
  description: string;
  category: GameCategory;
  difficulty: GameDifficulty;
  controls: GameControlBinding[];
  instructions: string[];
  estimatedSession: string;
  playable: boolean;
  plannedMilestone: 2 | 3;
  accentColor: string;
  cabinetPlacement: CabinetPlacement;
}

export const GAME_CATEGORIES: readonly ("All" | GameCategory)[] = [
  "All",
  "Arcade",
  "Puzzle",
  "Strategy",
  "Action",
  "Board",
] as const;
