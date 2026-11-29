import { Keyboard, ListChecks, MapPin } from "lucide-react";
import { NeonPanel } from "@/components/ui/NeonPanel";
import type { GameMetadata } from "@/games/types/game";

interface GameControlsPanelProps {
  game: GameMetadata;
}

export function GameControlsPanel({ game }: GameControlsPanelProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <NeonPanel accent="purple" className="p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-neon-cyan" />
          <h2 className="font-display text-lg font-bold text-text-primary">
            Control Bindings
          </h2>
        </div>

        <ul className="space-y-2.5">
          {game.controls.map((binding) => (
            <li
              key={`${binding.keys}-${binding.action}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/10 bg-bg-secondary/70 px-3.5 py-2.5"
            >
              <kbd className="rounded border border-neon-cyan/35 bg-bg-primary px-2.5 py-1 font-mono text-xs font-semibold text-neon-cyan">
                {binding.keys}
              </kbd>
              <span className="text-sm text-text-secondary">
                {binding.action}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-4 font-mono text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-neon-purple" />
            CORRIDOR: {game.cabinetPlacement.wall.toUpperCase()} WALL, SLOT #
            {game.cabinetPlacement.slotIndex + 1}
          </span>
          <span>SESSION: {game.estimatedSession}</span>
        </div>
      </NeonPanel>

      <NeonPanel accent="cyan" className="p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-neon-purple" />
          <h2 className="font-display text-lg font-bold text-text-primary">
            Cabinet Briefing & Rules
          </h2>
        </div>

        <ol className="space-y-3">
          {game.instructions.map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-3 rounded-md border border-white/10 bg-bg-secondary/50 p-3"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-neon-purple/45 bg-neon-purple/15 font-mono text-xs font-bold text-neon-purple">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className="text-sm leading-relaxed text-text-secondary">
                {step}
              </p>
            </li>
          ))}
        </ol>
      </NeonPanel>
    </div>
  );
}
