"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import {
  PhaserGameHost,
  type PhaserNamespace,
} from "@/games/engine/PhaserGameHost";
import {
  createSnakeSceneClass,
  type SnakeControllerHandle,
  type SnakeHudSnapshot,
  type SnakeSpeedMode,
} from "@/games/modules/snake/SnakeScene";
import type { GameModuleProps } from "@/games/types/runtime";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useSettingsStore } from "@/store/settingsStore";

const SPEED_OPTIONS: { id: SnakeSpeedMode; label: string }[] = [
  { id: "chill", label: "CHILL" },
  { id: "arcade", label: "ARCADE" },
  { id: "turbo", label: "TURBO" },
];

export function SnakeGame({
  isFullscreen,
  onSessionComplete,
}: GameModuleProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const reducedMotionRef = useRef(reducedMotion);
  const onSessionCompleteRef = useRef(onSessionComplete);
  const controllerRef = useRef<SnakeControllerHandle | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [hud, setHud] = useState<SnakeHudSnapshot>({
    phase: "ready",
    score: 0,
    sessionBest: 0,
    length: 4,
    speedMode: "arcade",
    bonusRemainingMs: 0,
  });

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete;
  }, [onSessionComplete]);

  const buildConfig = useCallback((PhaserLib: PhaserNamespace) => {
    const SceneClass = createSnakeSceneClass(
      PhaserLib,
      {
        onHudChange: (snapshot) => {
          setHud(snapshot);
        },
        onGameOver: ({ score, length, durationSeconds, speedMode }) => {
          onSessionCompleteRef.current?.({
            gameId: "snake",
            score,
            won: score >= 100,
            durationSeconds,
            metadata: { length, speedMode },
          });
        },
        getReducedMotion: () => reducedMotionRef.current,
      },
      (ctrl) => {
        controllerRef.current = ctrl;
      }
    );

    return {
      width: 640,
      height: 480,
      backgroundColor: "#090b18",
      scene: [SceneClass],
    };
  }, []);

  function handleSpeedSelect(mode: SnakeSpeedMode) {
    soundService.playClick();
    controllerRef.current?.setSpeedMode(mode);
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    const start = touchStartRef.current;
    const touch = event.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      controllerRef.current?.enqueueDirection(dx > 0 ? 1 : -1, 0);
    } else {
      controllerRef.current?.enqueueDirection(0, dy > 0 ? 1 : -1);
    }
  }

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col overflow-hidden bg-[#060814] text-text-primary",
        isFullscreen ? "select-none" : ""
      )}
    >
      {/* Sleek In-Screen Top HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neon-cyan/25 bg-[#090d1f] px-3 py-1.5 font-mono text-[10px] sm:text-[11px]">
        <div className="flex items-center gap-3">
          <div>
            <span className="text-text-secondary">SCORE </span>
            <span className="font-bold text-neon-cyan">{hud.score}</span>
          </div>
          <div>
            <span className="text-text-secondary">BEST </span>
            <span className="font-bold text-amber-300">{hud.sessionBest}</span>
          </div>
          <div>
            <span className="text-text-secondary">LEN </span>
            <span className="font-bold text-neon-purple">{hud.length}</span>
          </div>
          <div className="hidden sm:block">
            <span className="text-text-secondary">SPD </span>
            <span className="font-bold text-emerald-300">
              {hud.speedMode.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {(hud.phase === "playing" || hud.phase === "paused") && (
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                controllerRef.current?.togglePause();
              }}
              className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-text-primary hover:border-neon-cyan/50 hover:text-neon-cyan"
            >
              {hud.phase === "paused" ? (
                <>
                  <Play className="h-3 w-3" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" />
                  Pause (P)
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              controllerRef.current?.restart();
            }}
            className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-text-secondary hover:border-neon-pink/50 hover:text-neon-pink"
          >
            <RotateCcw className="h-3 w-3" />
            R
          </button>
        </div>
      </div>

      {/* Main 640x480 Phaser Canvas Container */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative flex-1 overflow-hidden bg-[#070812]"
      >
        <PhaserGameHost buildConfig={buildConfig} />

        {/* Ready Start Overlay */}
        {hud.phase === "ready" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#060816]/75 p-4 backdrop-blur-[2px]">
            <div className="flex max-w-xs flex-col items-center space-y-3 rounded-xl border border-neon-cyan/50 bg-[#0a0f24]/95 p-5 text-center shadow-[0_0_30px_-6px_rgba(0,229,255,0.6)]">
              <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.18em] text-neon-cyan">
                <Sparkles className="h-3 w-3" />
                GRID READY
              </p>
              <h3 className="font-display text-xl font-bold text-text-primary">
                CYBER SNAKE
              </h3>

              <div className="flex w-full items-center justify-center gap-1.5">
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSpeedSelect(opt.id)}
                    className={cn(
                      "rounded border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors",
                      hud.speedMode === opt.id
                        ? "border-neon-cyan/75 bg-neon-cyan/20 text-neon-cyan"
                        : "border-white/15 bg-white/5 text-text-secondary hover:text-text-primary"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  controllerRef.current?.startOrResume();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-neon-cyan/70 bg-neon-cyan/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-neon-cyan hover:bg-neon-cyan/30"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Start Run (Space)
              </button>

              <p className="font-mono text-[10px] text-text-secondary">
                WASD / ARROWS TO STEER · GOLD ORB EVERY 5 PICKUPS (+50)
              </p>
            </div>
          </div>
        )}

        {/* Paused Overlay */}
        {hud.phase === "paused" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#060816]/75 p-4 backdrop-blur-[2px]">
            <div className="flex flex-col items-center space-y-3 rounded-xl border border-neon-purple/55 bg-[#0a0f24]/95 px-6 py-5 text-center">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-neon-purple">
                SIMULATION PAUSED
              </p>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  controllerRef.current?.togglePause();
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-neon-cyan/60 bg-neon-cyan/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-neon-cyan hover:bg-neon-cyan/30"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Resume (P / Space)
              </button>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {hud.phase === "gameover" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#060816]/80 p-4 backdrop-blur-[2px]">
            <div className="flex w-full max-w-xs flex-col items-center space-y-3 rounded-xl border border-neon-pink/60 bg-[#0b0e22]/95 p-5 text-center shadow-[0_0_32px_-6px_rgba(255,79,163,0.65)]">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-neon-pink/50 bg-neon-pink/15 text-neon-pink">
                <Trophy className="h-4 w-4" />
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-neon-pink">
                  SIGNAL TERMINATED
                </p>
                <h3 className="font-display text-xl font-bold text-text-primary">
                  GAME OVER
                </h3>
              </div>

              <div className="grid w-full grid-cols-3 gap-1.5 font-mono text-[10px]">
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">SCORE</p>
                  <p className="text-xs font-bold text-neon-cyan">{hud.score}</p>
                </div>
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">BEST</p>
                  <p className="text-xs font-bold text-amber-300">
                    {hud.sessionBest}
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">LENGTH</p>
                  <p className="text-xs font-bold text-neon-purple">
                    {hud.length}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  controllerRef.current?.restart();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-neon-cyan/70 bg-neon-cyan/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-neon-cyan hover:bg-neon-cyan/30"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Play Again (Space)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compact Mobile Touch D-Pad (hidden on desktop) */}
      <div className="flex items-center justify-center gap-2 border-t border-white/10 bg-[#090d1f] py-1.5 sm:hidden">
        <button
          type="button"
          aria-label="Steer Left"
          onClick={() => controllerRef.current?.enqueueDirection(-1, 0)}
          className="flex h-8 w-10 items-center justify-center rounded border border-white/15 bg-white/5 text-neon-cyan active:bg-neon-cyan/20"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Steer Up"
          onClick={() => controllerRef.current?.enqueueDirection(0, -1)}
          className="flex h-8 w-10 items-center justify-center rounded border border-white/15 bg-white/5 text-neon-cyan active:bg-neon-cyan/20"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Steer Down"
          onClick={() => controllerRef.current?.enqueueDirection(0, 1)}
          className="flex h-8 w-10 items-center justify-center rounded border border-white/15 bg-white/5 text-neon-cyan active:bg-neon-cyan/20"
        >
          <ArrowDown className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Steer Right"
          onClick={() => controllerRef.current?.enqueueDirection(1, 0)}
          className="flex h-8 w-10 items-center justify-center rounded border border-white/15 bg-white/5 text-neon-cyan active:bg-neon-cyan/20"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default SnakeGame;
