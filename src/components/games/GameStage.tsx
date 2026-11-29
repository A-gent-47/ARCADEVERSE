"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Monitor, Volume2, VolumeX } from "lucide-react";
import { GameEmblem } from "@/components/games/GameEmblem";
import { HudBadge } from "@/components/ui/HudBadge";
import type { GameMetadata } from "@/games/types/game";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/utils";
import { useSettingsStore } from "@/store/settingsStore";

interface GameStageProps {
  game: GameMetadata;
}

export function GameStage({ game }: GameStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);

  const hydrated = useHydrated();
  const masterSound = useSettingsStore((state) => state.masterSound);
  const toggleMasterSound = useSettingsStore((state) => state.toggleMasterSound);

  const soundEnabled = hydrated ? masterSound : true;

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === stageRef.current);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  async function handleToggleFullscreen() {
    setFullscreenError(null);
    const el = stageRef.current;
    if (!el) return;

    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        setFullscreenError("Fullscreen API is unavailable in this browser.");
      }
    } catch {
      setFullscreenError("Browser declined fullscreen transition.");
    }
  }

  return (
    <section
      ref={stageRef}
      aria-label={`${game.title} CRT display stage`}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-xl border border-neon-cyan/35 bg-bg-secondary shadow-[0_0_40px_-14px_rgba(0,229,255,0.45)]",
        isFullscreen ? "h-screen w-screen rounded-none border-0 p-6" : ""
      )}
    >
      {/* CRT Bezel Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-surface px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Monitor className="h-4 w-4 text-neon-cyan" />
          <span className="font-mono text-xs uppercase tracking-[0.15em] text-text-primary">
            CRT STAGE // {game.id.toUpperCase()}
          </span>
          <HudBadge tone="purple" className="px-2 py-0.5 text-[10px]">
            STANDBY
          </HudBadge>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMasterSound}
            aria-pressed={!soundEnabled}
            className={cn(
              "inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors",
              soundEnabled
                ? "border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20"
                : "border-neon-pink/40 bg-neon-pink/10 text-neon-pink hover:bg-neon-pink/20"
            )}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                Sound On
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                Muted
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-bg-secondary px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-text-primary transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Exit Fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                Fullscreen
              </>
            )}
          </button>
        </div>
      </div>

      {/* CRT Viewport */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-bg-primary px-6 py-12 sm:py-16">
        <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-80" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,229,255,0.12),transparent_65%)]"
        />

        <div className="relative z-10 flex max-w-xl flex-col items-center space-y-6 text-center">
          <div className="w-60 overflow-hidden rounded-lg border border-white/15 bg-bg-secondary shadow-[0_0_28px_-8px_rgba(155,92,255,0.5)] sm:w-72">
            <GameEmblem
              gameId={game.id}
              accentColor={game.cabinetPlacement.primaryGlow}
              secondaryColor={game.cabinetPlacement.secondaryGlow}
            />
          </div>

          <div className="space-y-2.5">
            <HudBadge tone="cyan" pulseDot>
              CABINET INITIALIZED
            </HudBadge>
            <h2 className="font-mono text-sm font-semibold uppercase tracking-[0.16em] text-text-primary sm:text-base">
              CABINET INITIALIZED — GAMEPLAY MODULE SCHEDULED FOR MILESTONE{" "}
              {game.plannedMilestone}
            </h2>
            <p className="text-sm leading-relaxed text-text-secondary">
              Hardware shell, cabinet telemetry, and control bindings for{" "}
              <span className="font-semibold text-text-primary">
                {game.title}
              </span>{" "}
              are staged and verified. Interactive game loops unlock in
              Milestone {game.plannedMilestone}.
            </p>
          </div>

          {fullscreenError && (
            <p className="font-mono text-xs text-neon-pink">
              {fullscreenError}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
