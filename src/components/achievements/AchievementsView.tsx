"use client";

import { useMemo, useState } from "react";
import {
  Compass,
  Crosshair,
  Crown,
  Lock,
  Power,
  Trophy,
  Unlock,
} from "lucide-react";
import { HudBadge } from "@/components/ui/HudBadge";
import { NeonPanel } from "@/components/ui/NeonPanel";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/utils";
import type { AchievementDefinition } from "@/services/achievements/achievementsData";
import {
  filterAchievements,
  getAchievementSummary,
  getAchievementsWithStatus,
  type AchievementFilter,
} from "@/services/achievements/achievementService";
import { usePlayerStore } from "@/store/playerStore";

const FILTERS: readonly AchievementFilter[] = ["All", "Unlocked", "Locked"];

function AchievementGlyph({
  glyph,
}: {
  glyph: AchievementDefinition["glyph"];
}) {
  switch (glyph) {
    case "boot":
      return <Power className="h-5 w-5" />;
    case "compass":
      return <Compass className="h-5 w-5" />;
    case "trophy":
      return <Trophy className="h-5 w-5" />;
    case "target":
      return <Crosshair className="h-5 w-5" />;
    case "crown":
      return <Crown className="h-5 w-5" />;
  }
}

export function AchievementsView() {
  const [filter, setFilter] = useState<AchievementFilter>("All");
  const hydrated = useHydrated();
  const unlockedAchievements = usePlayerStore(
    (state) => state.unlockedAchievements
  );

  const unlockedIds = useMemo(
    () => (hydrated ? unlockedAchievements : []),
    [hydrated, unlockedAchievements]
  );

  const summary = useMemo(
    () => getAchievementSummary(unlockedIds),
    [unlockedIds]
  );

  const items = useMemo(() => {
    const withStatus = getAchievementsWithStatus(unlockedIds);
    return filterAchievements(withStatus, filter);
  }, [unlockedIds, filter]);

  return (
    <div className="space-y-8">
      <header className="space-y-1.5 border-b border-white/10 pb-5">
        <HudBadge tone="cyan" pulseDot>
          PLATFORM BADGE REGISTRY
        </HudBadge>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
          Achievements
        </h1>
        <p className="text-sm text-text-secondary">
          Track platform milestones and XP bounties. Badges unlock only when
          real gameplay criteria are met in Milestones 2 and 3.
        </p>
      </header>

      {/* Progress Summary */}
      <NeonPanel accent="purple" className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-text-secondary">
              Overall Completion
            </p>
            <p className="font-display text-2xl font-bold text-text-primary">
              {summary.unlockedCount} / {summary.total} Unlocked
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <HudBadge tone="cyan">
              {summary.earnedXp} / {summary.totalXpAvailable} XP EARNED
            </HudBadge>
            <HudBadge tone="purple">{summary.completionPercent}%</HudBadge>
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-bg-secondary">
          <div
            className="h-full rounded-full bg-gradient-to-r from-neon-purple to-neon-cyan transition-all duration-300"
            style={{ width: `${summary.completionPercent}%` }}
          />
        </div>
      </NeonPanel>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter achievements"
          className="flex flex-wrap gap-2"
        >
          {FILTERS.map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab)}
                className={cn(
                  "rounded-md border px-3.5 py-1.5 font-mono text-xs uppercase tracking-[0.12em] transition-colors",
                  active
                    ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan"
                    : "border-white/10 bg-surface text-text-secondary hover:border-neon-purple/40 hover:text-text-primary"
                )}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-xs text-text-secondary">
          SHOWING {items.length} OF {summary.total}
        </span>
      </div>

      {/* Achievement List */}
      {items.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <NeonPanel
              key={item.id}
              accent={item.unlocked ? "cyan" : "subtle"}
              className={cn("p-5", !item.unlocked && "opacity-90")}
            >
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border",
                    item.unlocked
                      ? "border-neon-cyan/50 bg-neon-cyan/15 text-neon-cyan"
                      : "border-white/15 bg-bg-secondary text-text-secondary"
                  )}
                >
                  <AchievementGlyph glyph={item.glyph} />
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-text-primary">
                      {item.title}
                    </h2>
                    <HudBadge
                      tone={item.unlocked ? "cyan" : "neutral"}
                      className="px-2 py-0.5 text-[10px]"
                    >
                      {item.unlocked ? (
                        <>
                          <Unlock className="h-3 w-3" />
                          Unlocked
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" />
                          Locked
                        </>
                      )}
                    </HudBadge>
                  </div>

                  <p className="text-sm leading-relaxed text-text-secondary">
                    {item.description}
                  </p>

                  <div className="rounded border border-white/10 bg-bg-primary/60 px-3 py-2 font-mono text-[11px] text-text-secondary">
                    <span className="text-neon-purple">REQUIREMENT: </span>
                    {item.criteria}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-[11px] uppercase tracking-wider">
                    <span className="text-text-secondary">
                      CATEGORY: {item.category}
                    </span>
                    <span className="text-neon-cyan">+{item.xpReward} XP</span>
                  </div>
                </div>
              </div>
            </NeonPanel>
          ))}
        </div>
      ) : (
        <NeonPanel className="p-8 text-center">
          <p className="font-display text-lg font-semibold text-text-primary">
            No unlocked achievements yet
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            All 5 platform badges remain locked until playable games ship in
            Milestones 2 and 3.
          </p>
        </NeonPanel>
      )}
    </div>
  );
}
