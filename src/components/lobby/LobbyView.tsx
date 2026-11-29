"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Clock, Heart, Search, Trash2, X } from "lucide-react";
import { FeaturedSpotlight } from "@/components/lobby/FeaturedSpotlight";
import { GameCard } from "@/components/lobby/GameCard";
import { HudBadge } from "@/components/ui/HudBadge";
import { NeonPanel } from "@/components/ui/NeonPanel";
import { GameRegistry } from "@/games/registry/gameRegistry";
import {
  GAME_CATEGORIES,
  type GameCategory,
  type GameMetadata,
} from "@/games/types/game";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/gameStore";

export function LobbyView() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | GameCategory
  >("All");

  const hydrated = useHydrated();
  const favourites = useGameStore((state) => state.favourites);
  const recentlyVisited = useGameStore((state) => state.recentlyVisited);
  const clearHistory = useGameStore((state) => state.clearHistory);

  const allGames = GameRegistry.getAll();
  const featuredGame = GameRegistry.getFeatured();

  const filteredGames = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allGames.filter((game) => {
      const matchesCategory =
        selectedCategory === "All" || game.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        game.title.toLowerCase().includes(query) ||
        game.category.toLowerCase().includes(query) ||
        game.description.toLowerCase().includes(query) ||
        game.tagline.toLowerCase().includes(query)
      );
    });
  }, [allGames, searchQuery, selectedCategory]);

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

  return (
    <div className="space-y-8">
      {/* Lobby Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1.5">
          <HudBadge tone="cyan" pulseDot>
            ARCADE FLOOR // LIVE REGISTRY
          </HudBadge>
          <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
            Arcade Lobby
          </h1>
          <p className="text-sm text-text-secondary">
            Browse all {allGames.length} registered cabinets, bookmark your
            favourites, and inspect machine standby bays.
          </p>
        </div>

        <div className="font-mono text-xs text-text-secondary">
          SHOWING {filteredGames.length} OF {allGames.length} MACHINES
        </div>
      </header>

      {/* Featured Spotlight */}
      <FeaturedSpotlight game={featuredGame} />

      {/* Search + Category Filters */}
      <section aria-label="Filter arcade machines" className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by title, category, or description..."
              aria-label="Search games"
              className="w-full rounded-md border border-white/15 bg-surface py-2.5 pl-10 pr-10 text-sm text-text-primary placeholder:text-text-secondary/70 focus:border-neon-cyan focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-text-secondary hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Game categories"
            className="flex flex-wrap gap-2"
          >
            {GAME_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "rounded-md border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.12em] transition-colors",
                    active
                      ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan shadow-[0_0_16px_-6px_rgba(0,229,255,0.7)]"
                      : "border-white/10 bg-surface text-text-secondary hover:border-neon-purple/40 hover:text-text-primary"
                  )}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Game Grid */}
        {filteredGames.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {filteredGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        ) : (
          <NeonPanel className="flex flex-col items-center justify-center gap-3 p-10 text-center">
            <p className="font-display text-lg font-semibold text-text-primary">
              No cabinets match your filter
            </p>
            <p className="max-w-md text-sm text-text-secondary">
              No registered games matched &ldquo;{searchQuery}&rdquo; in{" "}
              {selectedCategory}. Clear your query or switch categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
              }}
              className="mt-1 rounded-md border border-neon-cyan/50 bg-neon-cyan/10 px-4 py-2 font-mono text-xs uppercase tracking-wider text-neon-cyan hover:bg-neon-cyan/20"
            >
              Reset Filters
            </button>
          </NeonPanel>
        )}
      </section>

      {/* Favourites & Recently Visited */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Favourites */}
        <NeonPanel accent="pink" className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-neon-pink" />
              <h2 className="font-display text-lg font-bold text-text-primary">
                Favourites
              </h2>
            </div>
            <span className="font-mono text-xs text-text-secondary">
              {favouriteGames.length} SAVED
            </span>
          </div>

          {favouriteGames.length > 0 ? (
            <ul className="space-y-2.5">
              {favouriteGames.map((game) => (
                <li key={game.id}>
                  <Link
                    href={`/games/${game.id}`}
                    className="flex items-center justify-between rounded-md border border-white/10 bg-bg-secondary/70 px-3.5 py-2.5 transition-colors hover:border-neon-pink/50 hover:bg-surface-elevated"
                  >
                    <div>
                      <p className="font-display text-sm font-semibold text-text-primary">
                        {game.title}
                      </p>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-text-secondary">
                        {game.category} •{" "}
                        {game.playable
                          ? "PLAYABLE"
                          : `Milestone ${game.plannedMilestone}`}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-neon-cyan">
                      OPEN →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-md border border-dashed border-white/15 bg-bg-primary/50 p-5 text-center">
              <p className="text-sm font-medium text-text-primary">
                No favourites bookmarked yet
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Click the heart icon on any game card or launch page to pin it
                here locally.
              </p>
            </div>
          )}
        </NeonPanel>

        {/* Recently Visited */}
        <NeonPanel accent="purple" className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-neon-purple" />
              <h2 className="font-display text-lg font-bold text-text-primary">
                Recently Visited
              </h2>
            </div>
            {recentGames.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-text-secondary transition-colors hover:border-neon-pink/50 hover:text-neon-pink"
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>

          {recentGames.length > 0 ? (
            <ul className="space-y-2.5">
              {recentGames.map((game) => (
                <li key={game.id}>
                  <Link
                    href={`/games/${game.id}`}
                    className="flex items-center justify-between rounded-md border border-white/10 bg-bg-secondary/70 px-3.5 py-2.5 transition-colors hover:border-neon-purple/50 hover:bg-surface-elevated"
                  >
                    <div>
                      <p className="font-display text-sm font-semibold text-text-primary">
                        {game.title}
                      </p>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-text-secondary">
                        {game.category} • {game.estimatedSession}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-neon-purple">
                      INSPECT →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-md border border-dashed border-white/15 bg-bg-primary/50 p-5 text-center">
              <p className="text-sm font-medium text-text-primary">
                No cabinets visited yet
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Opening any machine via ENTER MACHINE records your recent
                corridor visits here.
              </p>
            </div>
          )}
        </NeonPanel>
      </section>
    </div>
  );
}
