"use client";

import dynamic from "next/dynamic";
import { GameEmblem } from "@/components/games/GameEmblem";
import { HudBadge } from "@/components/ui/HudBadge";
import type { GameMetadata } from "@/games/types/game";
import type { GameSessionResult } from "@/games/types/runtime";

function GameLoadingScreen({ label }: { label: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#060814] p-6 text-center font-mono">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-neon-cyan/30 border-t-neon-cyan" />
      <p className="text-xs uppercase tracking-[0.18em] text-neon-cyan">
        BOOTING {label.toUpperCase()} ROM...
      </p>
    </div>
  );
}

const TicTacToeModule = dynamic(
  () => import("@/games/modules/tic-tac-toe/TicTacToeGame"),
  {
    ssr: false,
    loading: () => <GameLoadingScreen label="Tic-Tac-Toe" />,
  }
);

const MemoryMatchModule = dynamic(
  () => import("@/games/modules/memory-match/MemoryMatchGame"),
  {
    ssr: false,
    loading: () => <GameLoadingScreen label="Memory Match" />,
  }
);

const SnakeModule = dynamic(
  () => import("@/games/modules/snake/SnakeGame"),
  {
    ssr: false,
    loading: () => <GameLoadingScreen label="Cyber Snake" />,
  }
);

const FlappyBirdModule = dynamic(
  () => import("@/games/modules/flappy-bird/FlappyBirdGame"),
  {
    ssr: false,
    loading: () => <GameLoadingScreen label="Flappy Bird" />,
  }
);

const TetrisModule = dynamic(
  () => import("@/games/modules/tetris/TetrisGame"),
  {
    ssr: false,
    loading: () => <GameLoadingScreen label="Neon Tetris" />,
  }
);

const SpaceInvadersModule = dynamic(
  () => import("@/games/modules/space-invaders/SpaceInvadersGame"),
  {
    ssr: false,
    loading: () => <GameLoadingScreen label="Space Invaders" />,
  }
);

const BrickBreakerModule = dynamic(
  () => import("@/games/modules/brick-breaker/BrickBreakerGame"),
  {
    ssr: false,
    loading: () => <GameLoadingScreen label="Brick Breaker" />,
  }
);

const LudoModule = dynamic(
  () => import("@/games/modules/ludo/LudoGame"),
  {
    ssr: false,
    loading: () => <GameLoadingScreen label="Ludo" />,
  }
);

interface GameLoaderProps {
  game: GameMetadata;
  isFullscreen: boolean;
  onSessionComplete?: (result: GameSessionResult) => void;
}

export function GameLoader({
  game,
  isFullscreen,
  onSessionComplete,
}: GameLoaderProps) {
  if (game.playable) {
    if (game.id === "tic-tac-toe") {
      return (
        <TicTacToeModule
          isFullscreen={isFullscreen}
          onSessionComplete={onSessionComplete}
        />
      );
    }

    if (game.id === "memory-match") {
      return (
        <MemoryMatchModule
          isFullscreen={isFullscreen}
          onSessionComplete={onSessionComplete}
        />
      );
    }

    if (game.id === "snake") {
      return (
        <SnakeModule
          isFullscreen={isFullscreen}
          onSessionComplete={onSessionComplete}
        />
      );
    }

    if (game.id === "flappy-bird") {
      return (
        <FlappyBirdModule
          isFullscreen={isFullscreen}
          onSessionComplete={onSessionComplete}
        />
      );
    }

    if (game.id === "tetris") {
      return (
        <TetrisModule
          isFullscreen={isFullscreen}
          onSessionComplete={onSessionComplete}
        />
      );
    }

    if (game.id === "space-invaders") {
      return (
        <SpaceInvadersModule
          isFullscreen={isFullscreen}
          onSessionComplete={onSessionComplete}
        />
      );
    }
    if (game.id === "brick-breaker") {
      return (
        <BrickBreakerModule
          isFullscreen={isFullscreen}
          onSessionComplete={onSessionComplete}
        />
      );
    }
    if (game.id === "ludo") {
      return (
        <LudoModule
          isFullscreen={isFullscreen}
          onSessionComplete={onSessionComplete}
        />
      );
    }
  }

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-bg-primary px-6 py-10 text-center">
      <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-80" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,229,255,0.12),transparent_65%)]"
      />
      <div className="relative z-10 flex max-w-xl flex-col items-center space-y-5">
        <div className="w-56 overflow-hidden rounded-lg border border-white/15 bg-bg-secondary shadow-[0_0_28px_-8px_rgba(155,92,255,0.5)] sm:w-68">
          <GameEmblem
            gameId={game.id}
            accentColor={game.cabinetPlacement.primaryGlow}
            secondaryColor={game.cabinetPlacement.secondaryGlow}
          />
        </div>
        <div className="space-y-2">
          <HudBadge tone="purple" pulseDot>
            MILESTONE {game.plannedMilestone} STANDBY
          </HudBadge>
          <h2 className="font-mono text-sm font-semibold uppercase tracking-[0.16em] text-text-primary sm:text-base">
            CABINET INITIALIZED — GAMEPLAY MODULE SCHEDULED FOR MILESTONE{" "}
            {game.plannedMilestone}
          </h2>
          <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
            Hardware shell, cabinet telemetry, and control bindings for{" "}
            <span className="font-semibold text-text-primary">{game.title}</span>{" "}
            are staged and verified. Interactive game loops unlock in Milestone{" "}
            {game.plannedMilestone}.
          </p>
        </div>
      </div>
    </div>
  );
}
