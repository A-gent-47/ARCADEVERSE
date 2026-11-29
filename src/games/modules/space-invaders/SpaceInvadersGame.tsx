"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import {
  PhaserGameHost,
  type PhaserNamespace,
} from "@/games/engine/PhaserGameHost";
import {
  createSpaceInvadersSceneClass,
  type ActiveWeaponType,
  type SpaceInvadersControllerHandle,
  type SpaceInvadersHudSnapshot,
} from "@/games/modules/space-invaders/SpaceInvadersScene";
import type { GameModuleProps } from "@/games/types/runtime";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useSettingsStore } from "@/store/settingsStore";

const WEAPON_BADGE_STYLES: Record<
  ActiveWeaponType,
  { border: string; bar: string; text: string }
> = {
  STANDARD: {
    border: "border-white/15 bg-white/5",
    bar: "bg-slate-400",
    text: "text-text-secondary",
  },
  SPREAD: {
    border: "border-neon-cyan/60 bg-neon-cyan/15",
    bar: "bg-neon-cyan",
    text: "text-neon-cyan",
  },
  RAPID: {
    border: "border-amber-400/60 bg-amber-400/15",
    bar: "bg-amber-400",
    text: "text-amber-300",
  },
  LASER: {
    border: "border-neon-purple/65 bg-neon-purple/15",
    bar: "bg-neon-purple",
    text: "text-neon-purple",
  },
};

export function SpaceInvadersGame({
  isFullscreen,
  onSessionComplete,
}: GameModuleProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const reducedMotionRef = useRef(reducedMotion);
  const onSessionCompleteRef = useRef(onSessionComplete);
  const controllerRef = useRef<SpaceInvadersControllerHandle | null>(null);

  const [hud, setHud] = useState<SpaceInvadersHudSnapshot>({
    phase: "ready",
    score: 0,
    sessionBest: 0,
    sector: 1,
    wave: 1,
    waveName: "ORBITAL VANGUARD",
    waveSubtitle: "Standard grid + 4 defense bunkers",
    lives: 3,
    maxLives: 4,
    aliensDefeated: 0,
    autoFire: true,
    empCharge: 0,
    activeWeapon: "STANDARD",
    weaponRemainingMs: 0,
    weaponDurationMs: 0,
    shieldHp: 0,
    bossActive: false,
    bossHp: 0,
    bossMaxHp: 75,
    bossPhase: 1,
  });

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete;
  }, [onSessionComplete]);

  const buildConfig = useCallback((PhaserLib: PhaserNamespace) => {
    const SceneClass = createSpaceInvadersSceneClass(
      PhaserLib,
      {
        onHudChange: (snapshot) => {
          setHud(snapshot);
        },
        onGameOver: ({
          score,
          sector,
          wave,
          aliensDefeated,
          durationSeconds,
        }) => {
          onSessionCompleteRef.current?.({
            gameId: "space-invaders",
            score,
            won: sector > 1 || wave >= 5,
            durationSeconds,
            metadata: { sector, wave, aliensDefeated },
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

  const weaponStyle = WEAPON_BADGE_STYLES[hud.activeWeapon];
  const weaponPct =
    hud.weaponDurationMs > 0
      ? Math.max(0, Math.min(100, (hud.weaponRemainingMs / hud.weaponDurationMs) * 100))
      : 0;
  const empReady = hud.empCharge >= 100;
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
      {/* Row 1: Score, Sector/Wave, Auto-Fire & Lives */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#090d1f] px-3 py-1 font-mono text-[10px]">
        <div className="flex items-center gap-3">
          <div>
            <span className="text-text-secondary">SCORE </span>
            <span className="font-bold text-neon-cyan">{hud.score}</span>
          </div>
          <div>
            <span className="text-text-secondary">HIGH </span>
            <span className="font-bold text-amber-300">{hud.sessionBest}</span>
          </div>
          <div>
            <span className="text-text-secondary">S{hud.sector}·W</span>
            <span className="font-bold text-neon-pink">{hud.wave}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              controllerRef.current?.toggleAutoFire();
            }}
            title="Toggle Auto-Fire (F)"
            className={cn(
              "rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider transition-colors",
              hud.autoFire
                ? "border-emerald-400/60 bg-emerald-400/15 text-emerald-300"
                : "border-white/20 bg-white/5 text-text-secondary"
            )}
          >
            {hud.autoFire ? "AUTO [F]" : "MAN [F]"}
          </button>

          <div
            className="flex items-center gap-1"
            aria-label={`Lives: ${hud.lives}`}
          >
            {Array.from({ length: hud.maxLives }).map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  "inline-block h-2.5 w-3 rounded-t-sm border",
                  idx < hud.lives
                    ? "border-neon-cyan bg-neon-cyan/75 shadow-[0_0_6px_rgba(0,229,255,0.8)]"
                    : "border-white/10 bg-white/5 opacity-25"
                )}
              />
            ))}
          </div>

          {(hud.phase === "playing" ||
            hud.phase === "paused" ||
            hud.phase === "waveintro") && (
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                controllerRef.current?.togglePause();
              }}
              className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-text-primary hover:border-neon-cyan/50 hover:text-neon-cyan"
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
            className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-text-secondary hover:border-neon-pink/50 hover:text-neon-pink"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Row 2: EMP Shockwave Meter + Active Weapon Timer + Shield Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neon-cyan/20 bg-[#070a18] px-3 py-1 font-mono text-[9px]">
        {/* EMP Charge Bar */}
        <button
          type="button"
          disabled={!empReady || hud.phase !== "playing"}
          onClick={() => controllerRef.current?.triggerEmp()}
          className={cn(
            "flex items-center gap-2 rounded border px-2 py-0.5 transition-all",
            empReady
              ? "animate-pulse cursor-pointer border-neon-cyan bg-neon-cyan/20 text-neon-cyan shadow-[0_0_12px_rgba(0,229,255,0.75)]"
              : "cursor-default border-white/15 bg-white/[0.03] text-text-secondary"
          )}
        >
          <Zap className="h-3 w-3" />
          <span className="font-bold">
            {empReady ? "EMP READY [SPACE]" : `EMP ${hud.empCharge}%`}
          </span>
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
            <span
              className="block h-full bg-neon-cyan transition-all duration-150"
              style={{ width: `${hud.empCharge}%` }}
            />
          </span>
        </button>

        {/* Active Weapon Badge + Timer Bar */}
        <div className="flex items-center gap-2">
          {hud.shieldHp > 0 && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-bold",
                hud.shieldHp >= 2
                  ? "border-emerald-400/60 bg-emerald-400/15 text-emerald-300"
                  : "border-amber-400/60 bg-amber-400/15 text-amber-300"
              )}
            >
              <Shield className="h-2.5 w-2.5" />
              SHD {hud.shieldHp}/2
            </span>
          )}

          <div
            className={cn(
              "flex items-center gap-1.5 rounded border px-2 py-0.5",
              weaponStyle.border
            )}
          >
            <span className={cn("font-bold uppercase", weaponStyle.text)}>
              {hud.activeWeapon}
            </span>
            {hud.activeWeapon !== "STANDARD" && (
              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10">
                <span
                  className={cn("block h-full", weaponStyle.bar)}
                  style={{ width: `${weaponPct}%` }}
                />
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main 640x480 Phaser Arena */}
      <div className="relative flex-1 overflow-hidden bg-[#060814]">
        <PhaserGameHost buildConfig={buildConfig} />

        {/* Wave 5 Boss HP Bar Overlay */}
        {hud.bossActive &&
          hud.bossHp > 0 &&
          (hud.phase === "playing" || hud.phase === "waveintro") && (
            <div className="pointer-events-none absolute inset-x-4 top-2 z-10 flex flex-col items-center gap-1">
              <div className="flex w-full max-w-md items-center justify-between font-mono text-[9px] font-bold uppercase tracking-widest">
                <span
                  className={
                    hud.bossPhase === 2 ? "text-rose-400" : "text-neon-pink"
                  }
                >
                  {`DREADNOUGHT MOTHERSHIP // PHASE ${hud.bossPhase}`}
                </span>
                <span className="text-text-primary">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="h-2 w-full max-w-md overflow-hidden rounded-full border border-neon-pink/50 bg-[#0b0e22]/90">
                <div
                  className={cn(
                    "h-full transition-all duration-100",
                    hud.bossPhase === 2
                      ? "bg-gradient-to-r from-rose-500 to-amber-400"
                      : "bg-gradient-to-r from-neon-purple to-neon-pink"
                  )}
                  style={{ width: `${bossPct}%` }}
                />
              </div>
            </div>
          )}

        {/* Wave Intro Banner (~1.3s) */}
        {hud.phase === "waveintro" && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="flex flex-col items-center gap-1 rounded-xl border border-neon-cyan/65 bg-[#080c1e]/92 px-6 py-4 text-center shadow-[0_0_32px_-4px_rgba(0,229,255,0.75)]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-neon-cyan">
                {`SECTOR ${hud.sector} // WAVE ${hud.wave}`}
              </p>
              <h3 className="font-display text-xl font-bold tracking-wide text-white sm:text-2xl">
                {hud.waveName}
              </h3>
              <p className="font-mono text-[10px] text-text-secondary">
                {hud.waveSubtitle}
              </p>
            </div>
          </div>
        )}

        {/* Wave Cleared Banner */}
        {hud.phase === "waveclear" && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-emerald-400/70 bg-[#0a0f24]/92 px-6 py-4 text-center shadow-[0_0_30px_-4px_rgba(52,211,153,0.8)]">
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                {hud.wave === 5 ? `SECTOR ${hud.sector} CONQUERED` : "SECTOR SECURED"}
              </p>
              <p className="font-display text-2xl font-bold text-white">
                {hud.wave === 5
                  ? "DREADNOUGHT DESTROYED!"
                  : `WAVE ${hud.wave} CLEARED`}
              </p>
            </div>
          </div>
        )}

        {/* Ready Start Overlay */}
        {hud.phase === "ready" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#060814]/75 p-4 backdrop-blur-[2px]">
            <div className="flex max-w-xs flex-col items-center space-y-3 rounded-xl border border-neon-pink/55 bg-[#0a0f24]/95 p-5 text-center shadow-[0_0_32px_-6px_rgba(255,79,163,0.65)]">
              <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.18em] text-neon-pink">
                <Shield className="h-3 w-3" />
                5-WAVE ORBITAL SIEGE
              </p>
              <h3 className="font-display text-xl font-bold text-text-primary">
                SPACE INVADERS
              </h3>
              <p className="font-mono text-[10px] leading-relaxed text-text-secondary">
                A/D OR ←/→ DODGE · AUTO-FIRE ON [F] · SPACE = EMP SHOCKWAVE WHEN
                100%
              </p>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  controllerRef.current?.startOrResume();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-neon-pink/70 bg-neon-pink/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-neon-pink hover:bg-neon-pink/30"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Deploy Cannon (Space)
              </button>
            </div>
          </div>
        )}

        {/* Paused Overlay */}
        {hud.phase === "paused" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#060814]/75 p-4 backdrop-blur-[2px]">
            <div className="flex flex-col items-center space-y-3 rounded-xl border border-neon-purple/55 bg-[#0a0f24]/95 px-6 py-5 text-center">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-neon-purple">
                TACTICAL PAUSE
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
                  DEFENCE LINE BREACHED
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
                    S{hud.sector}·W{hud.wave}
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">KILLS</p>
                  <p className="text-xs font-bold text-amber-300">
                    {hud.aliensDefeated}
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
                Redeploy (Space)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SpaceInvadersGame;
