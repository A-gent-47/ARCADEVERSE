"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Heart } from "lucide-react";
import { GameEmblem } from "@/components/games/GameEmblem";
import { HudBadge } from "@/components/ui/HudBadge";
import type { GameMetadata } from "@/games/types/game";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/utils";
import { useGameStore } from "@/store/gameStore";

interface GameCardProps {
  game: GameMetadata;
}

export function GameCard({ game }: GameCardProps) {
  const hydrated = useHydrated();
  const favourites = useGameStore((state) => state.favourites);
  const toggleFavourite = useGameStore((state) => state.toggleFavourite);

  const isFavourite = hydrated && favourites.includes(game.id);

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18 }}
      className="group flex flex-col justify-between rounded-lg border border-white/10 bg-surface p-4 transition-colors hover:border-neon-purple/50 hover:bg-surface-elevated"
    >
      <div className="space-y-3.5">
        {/* Cabinet emblem & top controls */}
        <div className="relative overflow-hidden rounded-md border border-white/10 bg-bg-secondary">
          <GameEmblem
            gameId={game.id}
            accentColor={game.cabinetPlacement.primaryGlow}
            secondaryColor={game.cabinetPlacement.secondaryGlow}
          />
          <button
            type="button"
            onClick={() => toggleFavourite(game.id)}
            aria-label={
              isFavourite
                ? `Remove ${game.title} from favourites`
                : `Add ${game.title} to favourites`
            }
            aria-pressed={isFavourite}
            className={cn(
              "absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-md border backdrop-blur-sm transition-colors",
              isFavourite
                ? "border-neon-pink/60 bg-neon-pink/20 text-neon-pink shadow-[0_0_14px_-4px_rgba(255,79,163,0.8)]"
                : "border-white/15 bg-bg-primary/80 text-text-secondary hover:border-neon-pink/40 hover:text-neon-pink"
            )}
          >
            <Heart className={cn("h-4 w-4", isFavourite && "fill-current")} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <HudBadge tone="cyan" className="px-2 py-0.5 text-[10px]">
            {game.category}
          </HudBadge>
          <HudBadge tone="purple" className="px-2 py-0.5 text-[10px]">
            Milestone {game.plannedMilestone}
          </HudBadge>
        </div>

        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-text-primary group-hover:text-neon-cyan">
            {game.title}
          </h3>
          <p className="text-xs font-medium text-neon-purple">{game.tagline}</p>
          <p className="line-clamp-2 text-xs leading-relaxed text-text-secondary">
            {game.description}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-text-secondary">
          {game.difficulty} • {game.estimatedSession}
        </span>

        <Link
          href={`/games/${game.id}`}
          className="inline-flex items-center gap-1 rounded border border-neon-cyan/45 bg-neon-cyan/10 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-neon-cyan transition-colors hover:bg-neon-cyan/20"
        >
          ENTER MACHINE
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </motion.article>
  );
}
