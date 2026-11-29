"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Award, Play, RotateCcw, Sparkles } from "lucide-react";
import {
  PhaserGameHost,
  type PhaserNamespace,
} from "@/games/engine/PhaserGameHost";
import {
  createFlappySceneClass,
  type FlappyControllerHandle,
  type FlappyHudSnapshot,
} from "@/games/modules/flappy-bird/FlappyScene";
import type { GameModuleProps } from "@/games/types/runtime";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useSettingsStore } from "@/store/settingsStore";

function getMedalInfo(score: number): {
  label: string;
  className: string;
} | null {
  if (score >= 50) {
    return {
      label: "CYBER MEDAL",
      className: "border-neon-cyan/70 bg-neon-cyan/20 text-neon-cyan",
    };
  }
  if (score >= 30) {
    return {
      label: "GOLD MEDAL",
      className: "border-amber-400/70 bg-amber-400/20 text-amber-300",
    };
  }
  if (score >= 15) {
    return {
      label: "SILVER MEDAL",
      className: "border-slate-300/70 bg-slate-300/15 text-slate-200",
    };
  }
  if (score >= 5) {
    return {
      label: "BRONZE MEDAL",
      className: "border-orange-400/70 bg-orange-400/20 text-orange-300",
    };
  }
  return null;
}

export function FlappyBirdGame({
  isFullscreen,
  onSessionComplete,
}: GameModuleProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const reducedMotionRef = useRef(reducedMotion);
  const onSessionCompleteRef = useRef(onSessionComplete);
  const controllerRef = useRef<FlappyControllerHandle | null>(null);

  const [hud, setHud] = useState<FlappyHudSnapshot>({
    phase: "ready",
    score: 0,
    sessionBest: 0,
  });

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete;
  }, [onSessionComplete]);

  const buildConfig = useCallback((PhaserLib: PhaserNamespace) => {
    const SceneClass = createFlappySceneClass(
      PhaserLib,
      {
        onHudChange: (snapshot) => {
          setHud(snapshot);
        },
        onCrash: ({ score, durationSeconds }) => {
          onSessionCompleteRef.current?.({
            gameId: "flappy-bird",
            score,
            won: score >= 10,
            durationSeconds,
            metadata: { pipesCleared: score },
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
      backgroundColor: "#050714",
      scene: [SceneClass],
    };
  }, []);

  const medal = getMedalInfo(hud.score);

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col overflow-hidden bg-[#050714] text-text-primary",
        isFullscreen ? "select-none" : ""
      )}
    >
      {/* Top Telemetry Strip */}
      <div className="flex items-center justify-between gap-2 border-b border-neon-cyan/25 bg-[#090d1f] px-3 py-1.5 font-mono text-[10px] sm:text-[11px]">
        <div className="flex items-center gap-3">
          <div>
            <span className="text-text-secondary">GATES </span>
            <span className="font-bold text-neon-cyan">{hud.score}</span>
          </div>
          <div>
            <span className="text-text-secondary">BEST </span>
            <span className="font-bold text-amber-300">{hud.sessionBest}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-[10px] text-text-secondary sm:inline">
            SPACE / W / UP / CLICK TO FLAP
          </span>
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              controllerRef.current?.restart();
            }}
            className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-text-secondary hover:border-neon-cyan/50 hover:text-neon-cyan"
          >
            <RotateCcw className="h-3 w-3" />
            R
          </button>
        </div>
      </div>

      {/* Main 640x480 Phaser Canvas */}
      <div className="relative flex-1 overflow-hidden bg-[#050714]">
        <PhaserGameHost buildConfig={buildConfig} />

        {/* Live Large Floating Score Counter */}
        {hud.phase === "playing" && (
          <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center">
            <span className="font-display text-3xl font-black tracking-tight text-white drop-shadow-[0_0_14px_rgba(0,229,255,0.85)]">
              {hud.score}
            </span>
          </div>
        )}

        {/* Get Ready Prompt (pointer-events-none so clicking anywhere flaps immediately) */}
        {hud.phase === "ready" && (
          <div className="pointer-events-none absolute inset-x-0 top-10 z-10 flex flex-col items-center gap-2 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neon-cyan/55 bg-[#0a0f24]/85 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-neon-cyan shadow-[0_0_20px_-4px_rgba(0,229,255,0.75)]">
              <Sparkles className="h-3.5 w-3.5" />
              FLAPPY NEON WING
            </span>
            <p className="rounded-md border border-white/15 bg-[#0a0f24]/80 px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-white">
              PRESS SPACE / CLICK TO FLY
            </p>
          </div>
        )}

        {/* Game Over Card */}
        {hud.phase === "gameover" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#050714]/75 p-4 backdrop-blur-[2px]">
            <div className="flex w-full max-w-xs flex-col items-center space-y-3 rounded-xl border border-neon-pink/60 bg-[#0b0e22]/95 p-5 text-center shadow-[0_0_32px_-6px_rgba(255,79,163,0.65)]">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-neon-pink">
                  THRUSTER IMPACT
                </p>
                <h3 className="font-display text-xl font-bold text-text-primary">
                  FLIGHT ENDED
                </h3>
              </div>

              {medal && (
                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider",
                    medal.className
                  )}
                >
                  <Award className="h-3.5 w-3.5" />
                  {medal.label}
                </div>
              )}

              <div className="grid w-full grid-cols-2 gap-2 font-mono text-[10px]">
                <div className="rounded border border-white/10 bg-white/5 p-2">
                  <p className="text-text-secondary">PIPES</p>
                  <p className="text-sm font-bold text-neon-cyan">{hud.score}</p>
                </div>
                <div className="rounded border border-white/10 bg-white/5 p-2">
                  <p className="text-text-secondary">BEST</p>
                  <p className="text-sm font-bold text-amber-300">
                    {hud.sessionBest}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  soundService.playClick();
                  controllerRef.current?.restart();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-neon-cyan/70 bg-neon-cyan/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-neon-cyan hover:bg-neon-cyan/30"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Fly Again (Space / R)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default FlappyBirdGame;
