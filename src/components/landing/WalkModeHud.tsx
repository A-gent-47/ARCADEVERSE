"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Gamepad2,
  Lock,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Unlock,
} from "lucide-react";
import { HudBadge } from "@/components/ui/HudBadge";
import { GameRegistry } from "@/games/registry/gameRegistry";
import type { GameId } from "@/games/types/game";
import { cn } from "@/lib/utils";
import type { MobileControlState } from "@/three/components/FirstPersonController";

interface WalkModeHudProps {
  visible: boolean;
  nearestCabinetId: GameId | null;
  isPointerLocked: boolean;
  mobileControlsRef: React.MutableRefObject<MobileControlState>;
  onBackToTitle: () => void;
  onTogglePointerLock: () => void;
  onJumpToCabinet: (gameId: GameId) => void;
  onTriggerCabinet: (gameId: GameId) => void;
}

export function WalkModeHud({
  visible,
  nearestCabinetId,
  isPointerLocked,
  mobileControlsRef,
  onBackToTitle,
  onTogglePointerLock,
  onJumpToCabinet,
  onTriggerCabinet,
}: WalkModeHudProps) {
  const games = GameRegistry.getAll();
  const nearestGame = nearestCabinetId
    ? GameRegistry.getById(nearestCabinetId)
    : undefined;

  useEffect(() => {
    if (!visible || !nearestCabinetId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "KeyE") return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      onTriggerCabinet(nearestCabinetId);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [visible, nearestCabinetId, onTriggerCabinet]);

  if (!visible) {
    return null;
  }

  function setMobileControl(key: keyof MobileControlState, active: boolean) {
    mobileControlsRef.current[key] = active;
  }

  function handleLaunchCabinet(gameId: GameId) {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    onTriggerCabinet(gameId);
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Bar */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-white/15 bg-bg-primary/75 px-3.5 py-2.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToTitle}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-white/15 bg-surface px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-text-primary transition-colors hover:border-neon-purple/50 hover:text-neon-cyan"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            BACK TO TITLE
          </button>

          <Link
            href="/lobby"
            className="inline-flex items-center gap-1.5 rounded border border-neon-cyan/45 bg-neon-cyan/10 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-neon-cyan transition-colors hover:bg-neon-cyan/20"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            ARCADE LOBBY
          </Link>
        </div>

        <p className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-text-secondary xl:block">
          WASD Move · Drag to Look · Click Any Machine · E to Enter
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePointerLock}
            className={cn(
              "hidden cursor-pointer items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors md:inline-flex",
              isPointerLocked
                ? "border-neon-pink/60 bg-neon-pink/15 text-neon-pink"
                : "border-white/15 bg-surface text-text-secondary hover:border-neon-cyan/50 hover:text-neon-cyan"
            )}
          >
            {isPointerLocked ? (
              <>
                <Unlock className="h-3.5 w-3.5" />
                ESC TO UNLOCK
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" />
                LOCK MOUSE (FPS LOOK)
              </>
            )}
          </button>

          <Link
            href="/settings"
            aria-label="Open Settings"
            className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-surface px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-text-secondary transition-colors hover:border-neon-purple/50 hover:text-text-primary"
          >
            <Settings className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </Link>
        </div>
      </header>

      {/* Center Reticle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <div
          className={cn(
            "h-2 w-2 rounded-full border transition-all duration-150",
            nearestGame
              ? "scale-150 border-neon-cyan bg-neon-cyan shadow-[0_0_12px_#00E5FF]"
              : "border-white/45 bg-white/20"
          )}
        />
      </div>

      {/* Bottom Area: Cabinet Interaction Prompt + Mobile Controls */}
      <div className="flex flex-col items-center gap-3">
        {nearestGame && (
          <div className="pointer-events-auto w-full max-w-md rounded-lg border border-neon-cyan/60 bg-bg-primary/85 p-4 shadow-[0_0_32px_-8px_rgba(0,229,255,0.65)] backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HudBadge tone="cyan" className="px-2 py-0.5 text-[10px]">
                  {nearestGame.category}
                </HudBadge>
                {nearestGame.playable ? (
                  <HudBadge
                    tone="emerald"
                    pulseDot
                    className="px-2 py-0.5 text-[10px]"
                  >
                    PLAYABLE
                  </HudBadge>
                ) : (
                  <HudBadge tone="purple" className="px-2 py-0.5 text-[10px]">
                    Milestone {nearestGame.plannedMilestone}
                  </HudBadge>
                )}
              </div>
              <span
                className={cn(
                  "font-mono text-[10px] uppercase tracking-widest",
                  nearestGame.playable ? "text-emerald-300" : "text-neon-cyan"
                )}
              >
                {nearestGame.playable ? "READY TO PLAY" : "IN RANGE"}
              </span>
            </div>

            <h2 className="mt-2 font-display text-xl font-bold text-text-primary">
              {nearestGame.title}
            </h2>
            <p className="mt-0.5 text-xs text-text-secondary">
              {nearestGame.tagline}
            </p>

            <button
              type="button"
              onClick={() => handleLaunchCabinet(nearestGame.id)}
              className={cn(
                "mt-3.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.14em] transition-colors",
                nearestGame.playable
                  ? "border-emerald-400/75 bg-emerald-400/20 text-emerald-300 shadow-[0_0_20px_-6px_rgba(52,211,153,0.85)] hover:bg-emerald-400/30"
                  : "border-neon-cyan/70 bg-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/30"
              )}
            >
              {nearestGame.playable ? (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  [ E ] PLAY MACHINE
                </>
              ) : (
                "[ E ] INSPECT MACHINE"
              )}
            </button>
          </div>
        )}

        {/* Mobile / Touch Navigation Controls + Quick Cabinet Selector */}
        <div className="pointer-events-auto flex w-full max-w-3xl flex-col gap-2 md:hidden">
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              aria-label="Turn left"
              onPointerDown={() => setMobileControl("turnLeft", true)}
              onPointerUp={() => setMobileControl("turnLeft", false)}
              onPointerLeave={() => setMobileControl("turnLeft", false)}
              onPointerCancel={() => setMobileControl("turnLeft", false)}
              className="flex h-11 w-14 items-center justify-center rounded-md border border-white/20 bg-bg-primary/80 text-text-primary active:border-neon-cyan active:text-neon-cyan"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Walk forward"
              onPointerDown={() => setMobileControl("forward", true)}
              onPointerUp={() => setMobileControl("forward", false)}
              onPointerLeave={() => setMobileControl("forward", false)}
              onPointerCancel={() => setMobileControl("forward", false)}
              className="flex h-11 w-16 items-center justify-center rounded-md border border-neon-cyan/50 bg-neon-cyan/15 text-neon-cyan active:bg-neon-cyan/30"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Walk backward"
              onPointerDown={() => setMobileControl("backward", true)}
              onPointerUp={() => setMobileControl("backward", false)}
              onPointerLeave={() => setMobileControl("backward", false)}
              onPointerCancel={() => setMobileControl("backward", false)}
              className="flex h-11 w-14 items-center justify-center rounded-md border border-white/20 bg-bg-primary/80 text-text-primary active:border-neon-cyan active:text-neon-cyan"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Turn right"
              onPointerDown={() => setMobileControl("turnRight", true)}
              onPointerUp={() => setMobileControl("turnRight", false)}
              onPointerLeave={() => setMobileControl("turnRight", false)}
              onPointerCancel={() => setMobileControl("turnRight", false)}
              className="flex h-11 w-14 items-center justify-center rounded-md border border-white/20 bg-bg-primary/80 text-text-primary active:border-neon-cyan active:text-neon-cyan"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex gap-1.5 overflow-x-auto rounded-md border border-white/15 bg-bg-primary/80 p-1.5 backdrop-blur-md">
            {games.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onJumpToCabinet(game.id)}
                className={cn(
                  "shrink-0 rounded border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider",
                  nearestCabinetId === game.id
                    ? "border-neon-cyan bg-neon-cyan/20 text-neon-cyan"
                    : "border-white/10 bg-surface text-text-secondary"
                )}
              >
                {game.title}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
