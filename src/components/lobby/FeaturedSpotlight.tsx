import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { GameEmblem } from "@/components/games/GameEmblem";
import { HudBadge } from "@/components/ui/HudBadge";
import { NeonPanel } from "@/components/ui/NeonPanel";
import type { GameMetadata } from "@/games/types/game";

interface FeaturedSpotlightProps {
  game: GameMetadata;
}

export function FeaturedSpotlight({ game }: FeaturedSpotlightProps) {
  return (
    <NeonPanel
      accent="cyan"
      className="overflow-hidden bg-gradient-to-br from-surface via-surface to-surface-elevated p-5 sm:p-6"
    >
      <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative grid gap-6 lg:grid-cols-[1.25fr_0.95fr] lg:items-center">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <HudBadge tone="pink" pulseDot>
              <Sparkles className="h-3 w-3" />
              Featured Cabinet
            </HudBadge>
            <HudBadge tone="cyan">{game.category}</HudBadge>
            {game.playable ? (
              <HudBadge tone="emerald" pulseDot>
                PLAYABLE
              </HudBadge>
            ) : (
              <HudBadge tone="purple">
                Scheduled Milestone {game.plannedMilestone}
              </HudBadge>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              {game.title}
            </h2>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-neon-cyan">
              {game.tagline}
            </p>
            <p className="max-w-xl text-sm leading-relaxed text-text-secondary">
              {game.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link
              href={`/games/${game.id}`}
              className="inline-flex items-center gap-2 rounded-md border border-neon-cyan/60 bg-neon-cyan/15 px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-neon-cyan shadow-[0_0_20px_-6px_rgba(0,229,255,0.65)] transition-colors hover:bg-neon-cyan/25"
            >
              ENTER MACHINE
              <ArrowRight className="h-4 w-4" />
            </Link>
            <span className="font-mono text-xs text-text-secondary">
              WALL: {game.cabinetPlacement.wall.toUpperCase()} • SLOT #
              {game.cabinetPlacement.slotIndex + 1}
            </span>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-neon-cyan/30 bg-bg-secondary p-2">
          <GameEmblem
            gameId={game.id}
            accentColor={game.cabinetPlacement.primaryGlow}
            secondaryColor={game.cabinetPlacement.secondaryGlow}
          />
        </div>
      </div>
    </NeonPanel>
  );
}
