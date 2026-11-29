import {
  ACHIEVEMENTS_DATA,
  type AchievementDefinition,
} from "@/services/achievements/achievementsData";

export type AchievementFilter = "All" | "Unlocked" | "Locked";

export interface AchievementStatus extends AchievementDefinition {
  unlocked: boolean;
}

export function getAchievementsWithStatus(
  unlockedIds: readonly string[]
): AchievementStatus[] {
  const unlockedSet = new Set(unlockedIds);
  return ACHIEVEMENTS_DATA.map((achievement) => ({
    ...achievement,
    unlocked: unlockedSet.has(achievement.id),
  }));
}

export function filterAchievements(
  items: readonly AchievementStatus[],
  filter: AchievementFilter
): AchievementStatus[] {
  if (filter === "Unlocked") {
    return items.filter((item) => item.unlocked);
  }
  if (filter === "Locked") {
    return items.filter((item) => !item.unlocked);
  }
  return [...items];
}

export function getAchievementSummary(unlockedIds: readonly string[]) {
  const total = ACHIEVEMENTS_DATA.length;
  const unlockedSet = new Set(unlockedIds);
  const unlockedCount = ACHIEVEMENTS_DATA.filter((item) =>
    unlockedSet.has(item.id)
  ).length;
  const totalXpAvailable = ACHIEVEMENTS_DATA.reduce(
    (sum, item) => sum + item.xpReward,
    0
  );
  const earnedXp = ACHIEVEMENTS_DATA.filter((item) =>
    unlockedSet.has(item.id)
  ).reduce((sum, item) => sum + item.xpReward, 0);

  return {
    total,
    unlockedCount,
    lockedCount: total - unlockedCount,
    completionPercent: total > 0 ? Math.round((unlockedCount / total) * 100) : 0,
    totalXpAvailable,
    earnedXp,
  };
}
