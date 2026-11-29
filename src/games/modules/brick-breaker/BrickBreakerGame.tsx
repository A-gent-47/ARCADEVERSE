"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Sparkles, Trophy } from "lucide-react";
import {
  PhaserGameHost,
  type PhaserNamespace,
} from "@/games/engine/PhaserGameHost";
import {
  createBrickBreakerSceneClass,
  type BrickBreakerControllerHandle,
  type BrickBreakerHudSnapshot,
} from "@/games/modules/brick-breaker/BrickBreakerScene";
import type { GameModuleProps } from "@/games/types/runtime";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useSettingsStore } from "@/store/settingsStore";

export function BrickBreakerGame({
  isFullscreen,
  onSessionComplete,
}: GameModuleProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const reducedMotionRef = useRef(reducedMotion);
  const onSessionCompleteRef = useRef(onSessionComplete);
  const controllerRef = useRef<BrickBreakerControllerHandle | null>(null);

  const [hud, setHud] = useState<BrickBreakerHudSnapshot>({
    phase: "ready",
    score: 0,
    sessionBest: 0,
    sector: 1,
    stage: 1,
    stageName: "PRISM GATE",
    stageSubtitle: "Warm-up neon layers & titanium plates",
    lives: 3,
    maxLives: 5,
    combo: 0,
    bricksCleared: 0,
    activeTimedLabel: null,
    activeTimedColor: "#00E5FF",
    timedRemainingMs: 0,
    timedDurationMs: 1,
    bossActive: false,
    bossHp: 0,
    bossMaxHp: 36,
  });

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete;
  }, [onSessionComplete]);

  const buildConfig = useCallback((PhaserLib: PhaserNamespace) => {
    const SceneClass = createBrickBreakerSceneClass(
      PhaserLib,
      {
        onHudChange: (snapshot) => {
          setHud(snapshot);
        },
        onGameOver: ({
          score,
          sector,
          stage,
          bricksCleared,
          durationSeconds,
        }) => {
          onSessionCompleteRef.current?.({
            gameId: "brick-breaker",
            score,
            won: sector > 1 || stage >= 5,
            durationSeconds,
            metadata: { sector, stage, bricksCleared },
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
      backgroundColor: "#060814",
      scene: [SceneClass],
    };
  }, []);

  const timedPct =
    hud.timedDurationMs > 0
      ? Math.max(0, Math.min(100, (hud.timedRemainingMs / hud.timedDurationMs) * 100))
      : 0;
  const bossPct =
    hud.bossMaxHp > 0
      ? Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))
      : 0;

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col overflow-hidden bg-[#060814] text-text-primary",
        isFullscreen ? "select-none" : ""
      )}
    >
      {/* Top HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neon-pink/30 bg-[#090d1f] px-3 py-1.5 font-mono text-[10px]">
        <div className="flex items-center gap-3">
          <div>
            <span className="text-text-secondary">SCORE </span>
            <span className="font-bold text-neon-cyan">{hud.score}</span>
          </div>
          <div>
            <span className="text-text-secondary">S{hud.sector}·ST</span>
            <span className="font-bold text-neon-pink">{hud.stage}</span>
          </div>
          <div>
            <span className="text-text-secondary">COMBO </span>
            <span className="font-bold text-amber-300">x{hud.combo}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hud.activeTimedLabel && (
            <div className="flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[9px]">
              <span
                className="font-bold"
                style={{ color: hud.activeTimedColor }}
              >
                {hud.activeTimedLabel}
              </span>
              <span className="h-1.5 w-12 overflow-hidden rounded-full bg-white/10">
                <span
                  className="block h-full"
                  style={{
                    width: `${timedPct}%`,
                    backgroundColor: hud.activeTimedColor,
                  }}
                />
              </span>
            </div>
          )}

          <div
            className="flex items-center gap-1"
            aria-label={`Lives: ${hud.lives}`}
          >
            {Array.from({ length: hud.maxLives }).map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  "inline-block h-2 w-2.5 rounded-full border",
                  idx < hud.lives
                    ? "border-neon-pink bg-neon-pink/85 shadow-[0_0_6px_rgba(255,79,163,0.8)]"
                    : "border-white/10 bg-white/5 opacity-25"
                )}
              />
            ))}
          </div>

          {(hud.phase === "playing" ||
            hud.phase === "paused" ||
            hud.phase === "stageintro") && (
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                controllerRef.current?.togglePause();
              }}
              className="inline-flex items-center rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-text-primary hover:border-neon-cyan/50 hover:text-neon-cyan"
            >
              {hud.phase === "paused" ? (
                <Play className="h-3 w-3" />
              ) : (
                <Pause className="h-3 w-3" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              controllerRef.current?.restart();
            }}
            className="inline-flex items-center rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-text-secondary hover:border-neon-pink/50 hover:text-neon-pink"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Main 640x480 Phaser Canvas */}
      <div className="relative flex-1 overflow-hidden bg-[#060814]">
        <PhaserGameHost buildConfig={buildConfig} />

        {/* Stage 5 Boss HP Bar */}
        {hud.bossActive &&
          hud.bossHp > 0 &&
          (hud.phase === "playing" || hud.phase === "stageintro") && (
            <div className="pointer-events-none absolute inset-x-4 top-2 z-10 flex flex-col items-center gap-1">
              <div className="flex w-full max-w-md items-center justify-between font-mono text-[9px] font-bold uppercase tracking-widest text-neon-pink">
                <span>THE PRISM CORE</span>
                <span className="text-text-primary">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="h-2 w-full max-w-md overflow-hidden rounded-full border border-neon-pink/50 bg-[#0b0e22]/90">
                <div
                  className="h-full bg-gradient-to-r from-neon-cyan to-neon-pink transition-all duration-100"
                  style={{ width: `${bossPct}%` }}
                />
              </div>
            </div>
          )}

        {/* Stage Intro Banner (~1.2s) */}
        {hud.phase === "stageintro" && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="flex flex-col items-center gap-1 rounded-xl border border-neon-cyan/65 bg-[#080c1e]/92 px-6 py-4 text-center shadow-[0_0_32px_-4px_rgba(0,229,255,0.75)]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-neon-cyan">
                {`SECTOR ${hud.sector} // STAGE ${hud.stage}`}
              </p>
              <h3 className="font-display text-xl font-bold tracking-wide text-white sm:text-2xl">
                {hud.stageName}
              </h3>
              <p className="font-mono text-[10px] text-text-secondary">
                {hud.stageSubtitle}
              </p>
            </div>
          </div>
        )}

        {/* Stage Cleared Banner */}
        {hud.phase === "stageclear" && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="flex flex-col items-center gap-1 rounded-xl border border-emerald-400/70 bg-[#0a0f24]/92 px-6 py-4 text-center shadow-[0_0_30px_-4px_rgba(52,211,153,0.8)]">
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                {hud.stage === 5 ? `SECTOR ${hud.sector} CLEARED` : "PRISM SHATTERED"}
              </p>
              <p className="font-display text-2xl font-bold text-white">
                {hud.stage === 5
                  ? "PRISM CORE DESTROYED!"
                  : `STAGE ${hud.stage} COMPLETE`}
              </p>
            </div>
          </div>
        )}

        {/* Ready Start Overlay */}
        {hud.phase === "ready" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#060814]/75 p-4 backdrop-blur-[2px]">
            <div className="flex max-w-xs flex-col items-center space-y-3 rounded-xl border border-neon-pink/55 bg-[#0a0f24]/95 p-5 text-center shadow-[0_0_32px_-6px_rgba(255,79,163,0.65)]">
              <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.18em] text-neon-pink">
                <Sparkles className="h-3 w-3" />
                PRISM SHATTER
              </p>
              <h3 className="font-display text-xl font-bold text-text-primary">
                BRICK BREAKER
              </h3>
              <p className="font-mono text-[10px] leading-relaxed text-text-secondary">
                A/D, ←/→ OR MOUSE TO STEER · SPACE / W / CLICK LAUNCHES BALL
              </p>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  controllerRef.current?.startOrLaunch();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-neon-pink/70 bg-neon-pink/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-neon-pink hover:bg-neon-pink/30"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Launch Ball (Space)
              </button>
            </div>
          </div>
        )}

        {/* Paused Overlay */}
        {hud.phase === "paused" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#060814]/75 p-4 backdrop-blur-[2px]">
            <div className="flex flex-col items-center space-y-3 rounded-xl border border-neon-purple/55 bg-[#0a0f24]/95 px-6 py-5 text-center">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-neon-purple">
                ARENA PAUSED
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
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#060814]/82 p-4 backdrop-blur-[2px]">
            <div className="flex w-full max-w-xs flex-col items-center space-y-3 rounded-xl border border-neon-pink/60 bg-[#0b0e22]/95 p-5 text-center shadow-[0_0_32px_-6px_rgba(255,79,163,0.65)]">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-neon-pink/50 bg-neon-pink/15 text-neon-pink">
                <Trophy className="h-4 w-4" />
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-neon-pink">
                  SIGNAL LOST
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
                  <p className="text-text-secondary">SECTOR</p>
                  <p className="text-xs font-bold text-neon-pink">
                    S{hud.sector}·ST{hud.stage}
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">BRICKS</p>
                  <p className="text-xs font-bold text-amber-300">
                    {hud.bricksCleared}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  controllerRef.current?.restart();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-neon-pink/70 bg-neon-pink/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-neon-pink hover:bg-neon-pink/30"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Play Again (Space)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default BrickBreakerGame;
