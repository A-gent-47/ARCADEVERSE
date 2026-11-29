export type AchievementCategory =
  | "Onboarding"
  | "Exploration"
  | "Competition"
  | "Mastery";

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  criteria: string;
  xpReward: number;
  category: AchievementCategory;
  accentColor: string;
  glyph: "boot" | "compass" | "trophy" | "target" | "crown";
}

export const ACHIEVEMENTS_DATA: readonly AchievementDefinition[] = [
  {
    id: "first-steps",
    title: "First Steps",
    description:
      "Boot your first playable ARCADEVERSE cabinet and complete a full session.",
    criteria: "Complete 1 playable game session (unlocks in Milestone 2+)",
    xpReward: 100,
    category: "Onboarding",
    accentColor: "#00E5FF",
    glyph: "boot",
  },
  {
    id: "arcade-explorer",
    title: "Arcade Explorer",
    description:
      "Sample every machine across the corridor and register runs on all 8 cabinets.",
    criteria: "Complete at least 1 session in all 8 games",
    xpReward: 250,
    category: "Exploration",
    accentColor: "#9B5CFF",
    glyph: "compass",
  },
  {
    id: "score-chaser",
    title: "Score Chaser",
    description:
      "Push a cabinet beyond its benchmark threshold and surpass your previous personal best.",
    criteria: "Beat your own personal best score 5 times across any games",
    xpReward: 200,
    category: "Competition",
    accentColor: "#FF4FA3",
    glyph: "trophy",
  },
  {
    id: "perfectionist",
    title: "Perfectionist",
    description:
      "Execute an error-free run with zero mistakes or beat Unbeatable AI without conceding.",
    criteria: "Achieve a flawless round in a qualifying game module",
    xpReward: 350,
    category: "Mastery",
    accentColor: "#00E5FF",
    glyph: "target",
  },
  {
    id: "arcade-master",
    title: "Arcade Master",
    description:
      "Attain top-tier status across the ARCADEVERSE platform and unlock all core badges.",
    criteria: "Reach Player Level 10 and unlock all other platform achievements",
    xpReward: 500,
    category: "Mastery",
    accentColor: "#9B5CFF",
    glyph: "crown",
  },
] as const;
