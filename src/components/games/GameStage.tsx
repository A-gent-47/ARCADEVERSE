"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ArcadeCabinetModal } from "@/components/games/ArcadeCabinetModal";
import { GameEmblem } from "@/components/games/GameEmblem";
import { HudBadge } from "@/components/ui/HudBadge";
import { GameLoader } from "@/games/loader/GameLoader";
import type { GameMetadata } from "@/games/types/game";
import type { GameSessionResult } from "@/games/types/runtime";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useSettingsStore } from "@/store/settingsStore";

interface GameStageProps {
  game: GameMetadata;
}

export function GameStage({ game }: GameStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [isWindowFullscreen, setIsWindowFullscreen] = useState(false);
  const [cabinetModalOpen, setCabinetModalOpen] = useState(false);
  const [playingInline, setPlayingInline] = useState(false);
  const [lastSession, setLastSession] = useState<GameSessionResult | null>(
    null
  );
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);

  const hydrated = useHydrated();
  const masterSound = useSettingsStore((state) => state.masterSound);
  const toggleMasterSound = useSettingsStore((state) => state.toggleMasterSound);

  const soundEnabled = hydrated ? masterSound : true;

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsWindowFullscreen(document.fullscreenElement === stageRef.current);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const handleToggleWindowFullscreen = useCallback(async () => {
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
  }, []);

  const handleStepUpAndPlay = useCallback(() => {
    soundService.playCabinetZoom();
    setPlayingInline(false);
    setCabinetModalOpen(true);
  }, []);

  const handlePlayInWindow = useCallback(() => {
    soundService.playClick();
    setPlayingInline(true);
  }, []);

  const handleSessionComplete = useCallback((result: GameSessionResult) => {
    setLastSession(result);
  }, []);

  return (
    <>
      <section
        ref={stageRef}
        aria-label={`${game.title} CRT display stage`}
        className={cn(
          "relative flex flex-col overflow-hidden rounded-xl border border-neon-cyan/35 bg-bg-secondary shadow-[0_0_40px_-14px_rgba(0,229,255,0.45)]",
          isWindowFullscreen ? "h-screen w-screen rounded-none border-0 p-6" : ""
        )}
      >
        {/* CRT Bezel Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-surface px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Monitor className="h-4 w-4 text-neon-cyan" />
            <span className="font-mono text-xs uppercase tracking-[0.15em] text-text-primary">
              CRT STAGE // {game.id.toUpperCase()}
            </span>
            {game.playable ? (
              <HudBadge tone="emerald" pulseDot className="px-2 py-0.5 text-[10px]">
                PLAYABLE
              </HudBadge>
            ) : (
              <HudBadge tone="purple" className="px-2 py-0.5 text-[10px]">
                STANDBY
              </HudBadge>
            )}
            {lastSession && (
              <span className="font-mono text-[10px] uppercase tracking-wider text-neon-cyan">
                LAST RUN: {lastSession.score} PTS ({lastSession.won ? "WIN" : "LOGGED"})
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {game.playable && playingInline && (
              <>
                <button
                  type="button"
                  onClick={handleStepUpAndPlay}
                  className="inline-flex items-center gap-1.5 rounded border border-emerald-400/60 bg-emerald-400/15 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-300 transition-colors hover:bg-emerald-400/25"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  3D Cabinet POV
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setPlayingInline(false);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-white/15 bg-bg-secondary px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-text-secondary transition-colors hover:border-neon-pink/50 hover:text-neon-pink"
                >
                  <X className="h-3.5 w-3.5" />
                  Exit Window
                </button>
              </>
            )}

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
              onClick={handleToggleWindowFullscreen}
              className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-bg-secondary px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-text-primary transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
            >
              {isWindowFullscreen ? (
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
        {game.playable && playingInline ? (
          <div className="relative min-h-[430px] flex-1 overflow-hidden bg-[#060814] sm:min-h-[480px]">
            <GameLoader
              game={game}
              isFullscreen={isWindowFullscreen}
              onSessionComplete={handleSessionComplete}
            />
            <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-20" />
          </div>
        ) : game.playable ? (
          <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-bg-primary px-6 py-12 sm:py-16">
            <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-70" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,229,255,0.14),transparent_65%)]"
            />

            <div className="relative z-10 flex max-w-xl flex-col items-center space-y-6 text-center">
              <div className="w-60 overflow-hidden rounded-lg border border-neon-cyan/35 bg-bg-secondary shadow-[0_0_32px_-6px_rgba(0,229,255,0.55)] sm:w-72">
                <GameEmblem
                  gameId={game.id}
                  accentColor={game.cabinetPlacement.primaryGlow}
                  secondaryColor={game.cabinetPlacement.secondaryGlow}
                />
              </div>

              <div className="space-y-2">
                <HudBadge tone="emerald" pulseDot>
                  <Sparkles className="h-3 w-3" />
                  CABINET READY // ROM VERIFIED
                </HudBadge>
                <h2 className="font-display text-2xl font-bold text-text-primary sm:text-3xl">
                  {game.title}
                </h2>
                <p className="text-sm leading-relaxed text-text-secondary">
                  Step up to the 3D arcade machine for fullscreen CRT immersion
                  with live reactive joystick &amp; deck buttons, or launch
                  directly in this bay window.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleStepUpAndPlay}
                  className="inline-flex items-center gap-2 rounded-md border border-neon-cyan/70 bg-neon-cyan/20 px-6 py-3 font-mono text-xs font-bold uppercase tracking-[0.16em] text-neon-cyan shadow-[0_0_26px_-4px_rgba(0,229,255,0.85)] transition-all hover:scale-[1.02] hover:bg-neon-cyan/30"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Step Up &amp; Play
                </button>

                <button
                  type="button"
                  onClick={handlePlayInWindow}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-surface px-4 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-text-primary transition-colors hover:border-neon-purple/60 hover:text-neon-purple"
                >
                  <Monitor className="h-4 w-4" />
                  Play in Window
                </button>
              </div>

              {fullscreenError && (
                <p className="font-mono text-xs text-neon-pink">
                  {fullscreenError}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-bg-primary px-6 py-10 sm:py-14">
            <GameLoader game={game} isFullscreen={isWindowFullscreen} />
            {fullscreenError && (
              <p className="relative z-10 mt-3 font-mono text-xs text-neon-pink">
                {fullscreenError}
              </p>
            )}
          </div>
        )}
      </section>

      {cabinetModalOpen && game.playable && (
        <ArcadeCabinetModal
          game={game}
          autoFullscreen={true}
          onClose={() => setCabinetModalOpen(false)}
          onSessionComplete={handleSessionComplete}
        />
      )}
    </>
  );
}
