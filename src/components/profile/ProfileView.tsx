"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Check,
  Clock,
  Edit3,
  Gamepad2,
  Heart,
  Timer,
  Trophy,
  X,
} from "lucide-react";
import { AvatarGlyph } from "@/components/ui/AvatarGlyph";
import { HudBadge } from "@/components/ui/HudBadge";
import { NeonPanel } from "@/components/ui/NeonPanel";
import { GameRegistry } from "@/games/registry/gameRegistry";
import type { GameMetadata } from "@/games/types/game";
import { useHydrated } from "@/hooks/useHydrated";
import { AVATAR_PRESETS, DEFAULT_AVATAR_ID } from "@/lib/avatars";
import { cn } from "@/lib/utils";
import { getAchievementSummary } from "@/services/achievements/achievementService";
import {
  formatPlaytime,
  getLevelProgress,
  getPersonalBestEntries,
} from "@/services/scores/scoreService";
import { useGameStore } from "@/store/gameStore";
import { usePlayerStore } from "@/store/playerStore";

export function ProfileView() {
  const hydrated = useHydrated();
  const nickname = usePlayerStore((state) => state.nickname);
  const avatarId = usePlayerStore((state) => state.avatarId);
  const xp = usePlayerStore((state) => state.xp);
  const level = usePlayerStore((state) => state.level);
  const gamesPlayed = usePlayerStore((state) => state.gamesPlayed);
  const totalPlaytimeSeconds = usePlayerStore(
    (state) => state.totalPlaytimeSeconds
  );
  const personalBests = usePlayerStore((state) => state.personalBests);
  const unlockedAchievements = usePlayerStore(
    (state) => state.unlockedAchievements
  );
  const setNickname = usePlayerStore((state) => state.setNickname);
  const setAvatar = usePlayerStore((state) => state.setAvatar);

  const favourites = useGameStore((state) => state.favourites);
  const recentlyVisited = useGameStore((state) => state.recentlyVisited);

  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState("");

  const displayNickname = hydrated ? nickname : "PLAYER_01";
  const displayAvatar = hydrated ? avatarId : DEFAULT_AVATAR_ID;
  const displayXp = hydrated ? xp : 0;
  const displayLevel = hydrated ? level : 1;
  const displayGamesPlayed = hydrated ? gamesPlayed : 0;
  const displayPlaytime = hydrated ? totalPlaytimeSeconds : 0;
  const displayUnlocked = hydrated ? unlockedAchievements : [];
  const displayFavouritesCount = hydrated ? favourites.length : 0;

  const levelProgress = getLevelProgress(displayXp, displayLevel);
  const achievementSummary = getAchievementSummary(displayUnlocked);
  const personalBestEntries = useMemo(
    () => (hydrated ? getPersonalBestEntries(personalBests) : []),
    [hydrated, personalBests]
  );

  const favouriteGames = useMemo<GameMetadata[]>(() => {
    if (!hydrated) return [];
    return favourites
      .map((id) => GameRegistry.getById(id))
      .filter((game): game is GameMetadata => Boolean(game));
  }, [favourites, hydrated]);

  const recentGames = useMemo<GameMetadata[]>(() => {
    if (!hydrated) return [];
    return recentlyVisited
      .map((id) => GameRegistry.getById(id))
      .filter((game): game is GameMetadata => Boolean(game));
  }, [recentlyVisited, hydrated]);

  function startEditingName() {
    setDraftName(displayNickname);
    setIsEditingName(true);
  }

  function commitName() {
    setNickname(draftName);
    setIsEditingName(false);
  }

  function cancelEditingName() {
    setIsEditingName(false);
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1.5 border-b border-white/10 pb-5">
        <HudBadge tone="purple" pulseDot>
          OPERATOR DOSSIER
        </HudBadge>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
          Player Profile
        </h1>
        <p className="text-sm text-text-secondary">
          Local operator identity, progression telemetry, personal bests, and
          saved corridor history.
        </p>
      </header>

      {/* Identity + Level Panel */}
      <NeonPanel accent="cyan" className="p-5 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <AvatarGlyph avatarId={displayAvatar} size={76} />
            <div className="min-w-0 flex-1 space-y-2.5">
              {isEditingName ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    commitName();
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    type="text"
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    maxLength={18}
                    autoFocus
                    aria-label="Edit player nickname"
                    className="w-48 rounded border border-neon-cyan bg-bg-primary px-3 py-1.5 font-mono text-sm font-semibold text-text-primary focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Save nickname"
                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-neon-cyan/50 bg-neon-cyan/15 text-neon-cyan hover:bg-neon-cyan/25"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={cancelEditingName}
                    aria-label="Cancel nickname edit"
                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-white/15 bg-bg-secondary text-text-secondary hover:text-text-primary"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-mono text-2xl font-bold tracking-wider text-text-primary">
                    {displayNickname}
                  </h2>
                  <button
                    type="button"
                    onClick={startEditingName}
                    className="inline-flex items-center gap-1 rounded border border-white/15 bg-bg-secondary px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-text-secondary transition-colors hover:border-neon-cyan/45 hover:text-neon-cyan"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <HudBadge tone="cyan">
                  Level {String(displayLevel).padStart(2, "0")}
                </HudBadge>
                <span className="font-mono text-xs text-text-secondary">
                  {displayXp} TOTAL XP
                </span>
              </div>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="space-y-2 rounded-lg border border-white/10 bg-bg-primary/65 p-4">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="uppercase tracking-[0.14em] text-text-secondary">
                Level Progression
              </span>
              <span className="text-neon-cyan">
                {levelProgress.xpIntoLevel} / {levelProgress.xpForNextLevel} XP
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-neon-purple via-neon-cyan to-neon-pink transition-all duration-300"
                style={{ width: `${levelProgress.percent}%` }}
              />
            </div>
            <p className="font-mono text-[11px] text-text-secondary">
              XP is awarded upon completing playable sessions & achievements
              (Milestone 2+).
            </p>
          </div>
        </div>

        {/* Avatar Preset Selector */}
        <div className="mt-6 border-t border-white/10 pt-5">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.14em] text-text-secondary">
            Select Geometric Avatar Emblem
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {AVATAR_PRESETS.map((preset) => {
              const selected = displayAvatar === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAvatar(preset.id)}
                  aria-pressed={selected}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md border p-2.5 text-left transition-all",
                    selected
                      ? "border-neon-cyan bg-neon-cyan/10 shadow-[0_0_16px_-6px_rgba(0,229,255,0.7)]"
                      : "border-white/10 bg-bg-secondary/70 hover:border-neon-purple/40"
                  )}
                >
                  <AvatarGlyph avatarId={preset.id} size={32} />
                  <span className="truncate font-mono text-[11px] text-text-primary">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </NeonPanel>

      {/* Honest Stat Cards */}
      <section aria-label="Player statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <NeonPanel className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-text-secondary">
              Games Played
            </span>
            <Gamepad2 className="h-4 w-4 text-neon-cyan" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-text-primary">
            {displayGamesPlayed}
          </p>
        </NeonPanel>

        <NeonPanel className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-text-secondary">
              Total Playtime
            </span>
            <Timer className="h-4 w-4 text-neon-purple" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-text-primary">
            {formatPlaytime(displayPlaytime)}
          </p>
        </NeonPanel>

        <NeonPanel className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-text-secondary">
              Achievements
            </span>
            <Trophy className="h-4 w-4 text-neon-pink" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-text-primary">
            {achievementSummary.unlockedCount} / {achievementSummary.total}
          </p>
        </NeonPanel>

        <NeonPanel className="p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-text-secondary">
              Favourites
            </span>
            <Heart className="h-4 w-4 text-neon-pink" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-text-primary">
            {displayFavouritesCount}
          </p>
        </NeonPanel>
      </section>

      {/* Personal Best Scores */}
      <NeonPanel accent="purple" className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-neon-cyan" />
            <h2 className="font-display text-lg font-bold text-text-primary">
              Personal Best Scores
            </h2>
          </div>
          <span className="font-mono text-xs text-text-secondary">
            {personalBestEntries.length} RECORDED
          </span>
        </div>

        {personalBestEntries.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {personalBestEntries.map(({ game, score }) => (
              <Link
                key={game.id}
                href={`/games/${game.id}`}
                className="rounded-md border border-white/10 bg-bg-secondary/70 p-3.5 hover:border-neon-cyan/45"
              >
                <p className="font-display text-sm font-semibold text-text-primary">
                  {game.title}
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-neon-cyan">
                  {score.toLocaleString()}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-white/15 bg-bg-primary/50 p-6 text-center">
            <p className="text-sm font-medium text-text-primary">
              No personal best scores recorded yet
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              High scores are recorded automatically once playable game modules
              launch in Milestones 2 and 3.
            </p>
          </div>
        )}
      </NeonPanel>

      {/* Favourites + Recently Visited */}
      <div className="grid gap-6 lg:grid-cols-2">
        <NeonPanel className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-neon-pink" />
              <h2 className="font-display text-lg font-bold text-text-primary">
                Favourite Machines
              </h2>
            </div>
            <Link
              href="/"
              className="font-mono text-[11px] uppercase tracking-wider text-neon-cyan hover:underline"
            >
              Return to Arcade Corridor
            </Link>
          </div>

          {favouriteGames.length > 0 ? (
            <ul className="space-y-2">
              {favouriteGames.map((game) => (
                <li key={game.id}>
                  <Link
                    href={`/games/${game.id}`}
                    className="flex items-center justify-between rounded-md border border-white/10 bg-bg-secondary/70 px-3.5 py-2.5 text-sm hover:border-neon-pink/50"
                  >
                    <span className="font-medium text-text-primary">
                      {game.title}
                    </span>
                    <span className="font-mono text-xs text-neon-cyan">
                      {game.category}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-text-secondary">
              You haven&apos;t favourited any games yet. Inspect a machine from
              the Arcade Corridor to pin it here.
            </p>
          )}
        </NeonPanel>

        <NeonPanel className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-neon-purple" />
              <h2 className="font-display text-lg font-bold text-text-primary">
                Recently Visited
              </h2>
            </div>
            <span className="font-mono text-xs text-text-secondary">
              {recentGames.length} LOGGED
            </span>
          </div>

          {recentGames.length > 0 ? (
            <ul className="space-y-2">
              {recentGames.map((game) => (
                <li key={game.id}>
                  <Link
                    href={`/games/${game.id}`}
                    className="flex items-center justify-between rounded-md border border-white/10 bg-bg-secondary/70 px-3.5 py-2.5 text-sm hover:border-neon-purple/50"
                  >
                    <span className="font-medium text-text-primary">
                      {game.title}
                    </span>
                    <span className="font-mono text-xs text-text-secondary">
                      M{game.plannedMilestone}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-text-secondary">
              No recent cabinet visits logged yet. Walk up to any machine in the
              Arcade Corridor to track history.
            </p>
          )}
        </NeonPanel>
      </div>
    </div>
  );
}
