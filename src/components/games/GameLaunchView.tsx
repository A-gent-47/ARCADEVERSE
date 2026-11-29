"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Heart } from "lucide-react";
import { GameControlsPanel } from "@/components/games/GameControlsPanel";
import { GameStage } from "@/components/games/GameStage";
import { HudBadge } from "@/components/ui/HudBadge";
import type { GameMetadata } from "@/games/types/game";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/gameStore";

interface GameLaunchViewProps {
  game: GameMetadata;
}

export function GameLaunchView({ game }: GameLaunchViewProps) {
  const hydrated = useHydrated();
  const favourites = useGameStore((state) => state.favourites);
  const toggleFavourite = useGameStore((state) => state.toggleFavourite);
  const recordGameVisit = useGameStore((state) => state.recordGameVisit);

  const isFavourite = hydrated && favourites.includes(game.id);

  useEffect(() => {
    recordGameVisit(game.id);
  }, [game.id, recordGameVisit]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-3">
          <Link
            href="/lobby"
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-text-secondary transition-colors hover:text-neon-cyan"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Lobby
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
              {game.title}
            </h1>
            <HudBadge tone="cyan">{game.category}</HudBadge>
            {game.playable ? (
              <HudBadge tone="emerald" pulseDot>
                PLAYABLE
              </HudBadge>
            ) : (
              <HudBadge tone="purple">
                Milestone {game.plannedMilestone} Standby
              </HudBadge>
            )}
          </div>

          <p className="max-w-2xl text-sm text-text-secondary">
            {game.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => toggleFavourite(game.id)}
          aria-pressed={isFavourite}
          className={cn(
            "inline-flex items-center gap-2 rounded-md border px-4 py-2.5 font-mono text-xs uppercase tracking-[0.12em] transition-colors",
            isFavourite
              ? "border-neon-pink/60 bg-neon-pink/15 text-neon-pink shadow-[0_0_20px_-6px_rgba(255,79,163,0.7)]"
              : "border-white/15 bg-surface text-text-secondary hover:border-neon-pink/45 hover:text-neon-pink"
          )}
        >
          <Heart className={cn("h-4 w-4", isFavourite && "fill-current")} />
          {isFavourite ? "Favourited" : "Add Favourite"}
        </button>
      </header>

      {/* CRT Stage */}
      <GameStage game={game} />

      {/* Controls & Instructions */}
      <GameControlsPanel game={game} />
    </div>
  );
}
