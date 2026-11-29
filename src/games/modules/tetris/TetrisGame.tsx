"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Sparkles, Trophy } from "lucide-react";
import {
  PhaserGameHost,
  type PhaserNamespace,
} from "@/games/engine/PhaserGameHost";
import {
  createTetrisSceneClass,
  type TetrisControllerHandle,
  type TetrisHudSnapshot,
} from "@/games/modules/tetris/TetrisScene";
import type { GameModuleProps } from "@/games/types/runtime";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useSettingsStore } from "@/store/settingsStore";

export function TetrisGame({
  isFullscreen,
  onSessionComplete,
}: GameModuleProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const reducedMotionRef = useRef(reducedMotion);
  const onSessionCompleteRef = useRef(onSessionComplete);
  const controllerRef = useRef<TetrisControllerHandle | null>(null);

  const [hud, setHud] = useState<TetrisHudSnapshot>({
    phase: "ready",
    score: 0,
    sessionBest: 0,
    lines: 0,
    level: 1,
    combo: 0,
  });

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete;
  }, [onSessionComplete]);

  const buildConfig = useCallback((PhaserLib: PhaserNamespace) => {
    const SceneClass = createTetrisSceneClass(
      PhaserLib,
      {
        onHudChange: (snapshot) => {
          setHud(snapshot);
        },
        onGameOver: ({ score, lines, level, durationSeconds }) => {
          onSessionCompleteRef.current?.({
            gameId: "tetris",
            score,
            won: lines >= 10,
            durationSeconds,
            metadata: { lines, level },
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

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col overflow-hidden bg-[#060814] text-text-primary",
        isFullscreen ? "select-none" : ""
      )}
    >
      {/* Compact Control Strip */}
      <div className="flex items-center justify-between gap-2 border-b border-neon-cyan/25 bg-[#090d1f] px-3 py-1 font-mono text-[10px]">
        <span className="text-text-secondary">
          NEON TETRIS // LVL{" "}
          <span className="font-bold text-neon-cyan">
            {String(hud.level).padStart(2, "0")}
          </span>{" "}
          · LINES <span className="font-bold text-neon-purple">{hud.lines}</span>
        </span>
        <div className="flex items-center gap-1.5">
          {(hud.phase === "playing" || hud.phase === "paused") && (
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                controllerRef.current?.togglePause();
              }}
              className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-0.5 uppercase tracking-wider text-text-primary hover:border-neon-cyan/50 hover:text-neon-cyan"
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
            className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-0.5 uppercase tracking-wider text-text-secondary hover:border-neon-pink/50 hover:text-neon-pink"
          >
            <RotateCcw className="h-3 w-3" />
            R
          </button>
        </div>
      </div>

      {/* 640x480 Phaser Canvas */}
      <div className="relative flex-1 overflow-hidden bg-[#060814]">
        <PhaserGameHost buildConfig={buildConfig} />

        {/* Ready Overlay */}
        {hud.phase === "ready" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#060814]/75 p-4 backdrop-blur-[2px]">
            <div className="flex max-w-xs flex-col items-center space-y-3 rounded-xl border border-neon-cyan/55 bg-[#0a0f24]/95 p-5 text-center shadow-[0_0_32px_-6px_rgba(0,229,255,0.65)]">
              <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.18em] text-neon-cyan">
                <Sparkles className="h-3 w-3" />
                7-BAG SRS ENGINE
              </p>
              <h3 className="font-display text-xl font-bold text-text-primary">
                NEON TETRIS
              </h3>
              <p className="font-mono text-[10px] leading-relaxed text-text-secondary">
                A/D MOVE · W/↑/X SPIN CW · Z SPIN CCW · C HOLD · SPACE SLAM
              </p>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  controllerRef.current?.startOrResume();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-neon-cyan/70 bg-neon-cyan/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-neon-cyan hover:bg-neon-cyan/30"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Drop First Piece (Space)
              </button>
            </div>
          </div>
        )}

        {/* Paused Overlay */}
        {hud.phase === "paused" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#060814]/75 p-4 backdrop-blur-[2px]">
            <div className="flex flex-col items-center space-y-3 rounded-xl border border-neon-purple/55 bg-[#0a0f24]/95 px-6 py-5 text-center">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-neon-purple">
                CASCADE PAUSED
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
                  STACK OVERFLOW
                </p>
                <h3 className="font-display text-xl font-bold text-text-primary">
                  GAME OVER
                </h3>
              </div>

              <div className="grid w-full grid-cols-3 gap-1.5 font-mono text-[10px]">
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">SCORE</p>
                  <p className="text-xs font-bold text-amber-300">{hud.score}</p>
                </div>
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">LINES</p>
                  <p className="text-xs font-bold text-neon-purple">
                    {hud.lines}
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">LEVEL</p>
                  <p className="text-xs font-bold text-neon-cyan">{hud.level}</p>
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
    </div>
  );
}

export default TetrisGame;
