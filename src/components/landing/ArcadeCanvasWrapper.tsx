"use client";

import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { GameEmblem } from "@/components/games/GameEmblem";
import { HeroOverlay } from "@/components/landing/HeroOverlay";
import { WalkModeHud } from "@/components/landing/WalkModeHud";
import { HudBadge } from "@/components/ui/HudBadge";
import { NeonPanel } from "@/components/ui/NeonPanel";
import { GameRegistry } from "@/games/registry/gameRegistry";
import type { GameId } from "@/games/types/game";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useGameStore } from "@/store/gameStore";
import { useSettingsStore } from "@/store/settingsStore";
import type {
  CorridorMode,
  MobileControlState,
  WalkTargetCommand,
} from "@/three/components/FirstPersonController";
import { useWebGLSupport } from "@/three/hooks/useWebGLSupport";

const DynamicArcadeCabinetModal = dynamic(
  () =>
    import("@/components/games/ArcadeCabinetModal").then(
      (mod) => mod.ArcadeCabinetModal
    ),
  { ssr: false }
);

const DynamicArcadeCorridorScene = dynamic(
  () =>
    import("@/three/scenes/ArcadeCorridorScene").then(
      (mod) => mod.ArcadeCorridorScene
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-bg-primary">
        <div className="space-y-3 text-center">
          <HudBadge tone="cyan" pulseDot>
            INITIALIZING 3D CORRIDOR
          </HudBadge>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-text-secondary">
            SYNTHESIZING CABINETS & NEON OPTICS...
          </p>
        </div>
      </div>
    ),
  }
);

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Handled gracefully via stylized non-WebGL fallback
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface FallbackCorridorProps {
  reason: string;
  onRetry?: () => void;
}

function FallbackCorridorView({ reason, onRetry }: FallbackCorridorProps) {
  const games = GameRegistry.getAll();

  return (
    <div className="arcade-grid-bg min-h-screen bg-bg-primary px-4 py-10 text-text-primary sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <NeonPanel accent="purple" className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-3">
              <HudBadge tone="pink">
                <AlertTriangle className="h-3 w-3" />
                2D FALLBACK CORRIDOR
              </HudBadge>
              <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
                ARCADEVERSE
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-text-secondary">
                {reason} You can still select and launch any cabinet below.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-white/15 bg-surface px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-text-primary hover:border-neon-cyan/50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry 3D View
                </button>
              )}
            </div>
          </div>
        </NeonPanel>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((game) => (
            <Link
              key={game.id}
              href={`/games/${game.id}`}
              className="group rounded-lg border border-white/10 bg-surface p-3.5 transition-colors hover:border-neon-cyan/50 hover:bg-surface-elevated"
            >
              <div className="mb-3 overflow-hidden rounded border border-white/10 bg-bg-secondary">
                <GameEmblem
                  gameId={game.id}
                  accentColor={game.cabinetPlacement.primaryGlow}
                  secondaryColor={game.cabinetPlacement.secondaryGlow}
                />
              </div>
              <p className="font-display text-base font-semibold text-text-primary group-hover:text-neon-cyan">
                {game.title}
              </p>
              <p className="font-mono text-[11px] uppercase tracking-wider text-text-secondary">
                {game.category} •{" "}
                <span className={game.playable ? "text-emerald-300" : undefined}>
                  {game.playable
                    ? "PLAYABLE"
                    : `MILESTONE ${game.plannedMilestone}`}
                </span>
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ArcadeCanvasWrapper() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { supported: webglSupported, checked: webglChecked } =
    useWebGLSupport();

  const visualQuality = useSettingsStore((state) => state.visualQuality);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);

  const activeQuality = hydrated ? visualQuality : "high";
  const activeReducedMotion = hydrated ? reducedMotion : false;

  const [mode, setMode] = useState<CorridorMode>("hero");
  const [nearestCabinetId, setNearestCabinetId] = useState<GameId | null>(null);
  const [walkTarget, setWalkTarget] = useState<WalkTargetCommand | null>(null);
  const [enteringGameId, setEnteringGameId] = useState<GameId | null>(null);
  const [pendingPlayGameId, setPendingPlayGameId] = useState<GameId | null>(
    null
  );
  const [activePlayGameId, setActivePlayGameId] = useState<GameId | null>(null);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [pointerLockRequestNonce, setPointerLockRequestNonce] = useState(0);
  const [contextLost, setContextLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);

  const rootContainerRef = useRef<HTMLDivElement>(null);
  const nonceRef = useRef(0);
  const isMountedRef = useRef(true);
  const isModalOrEnteringRef = useRef(false);
  const needsRemountOnResumeRef = useRef(false);
  const autoRetryCountRef = useRef(0);
  const contextLostTimerRef = useRef<number | null>(null);
  const stabilityTimerRef = useRef<number | null>(null);
  const modalMountTimerRef = useRef<number | null>(null);
  const mobileControlsRef = useRef<MobileControlState>({
    forward: false,
    backward: false,
    turnLeft: false,
    turnRight: false,
  });

  useEffect(() => {
    isModalOrEnteringRef.current =
      enteringGameId !== null ||
      pendingPlayGameId !== null ||
      activePlayGameId !== null;
  }, [enteringGameId, pendingPlayGameId, activePlayGameId]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (contextLostTimerRef.current !== null) {
        window.clearTimeout(contextLostTimerRef.current);
      }
      if (stabilityTimerRef.current !== null) {
        window.clearTimeout(stabilityTimerRef.current);
      }
      if (modalMountTimerRef.current !== null) {
        window.clearTimeout(modalMountTimerRef.current);
      }
    };
  }, []);

  // Allow ESC to cleanly abort a mid-transition camera dolly-in or staggered mount without locking controls
  useEffect(() => {
    if (!enteringGameId && !pendingPlayGameId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Escape") return;
      event.preventDefault();
      if (modalMountTimerRef.current !== null) {
        window.clearTimeout(modalMountTimerRef.current);
        modalMountTimerRef.current = null;
      }
      setEnteringGameId(null);
      setPendingPlayGameId(null);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [enteringGameId, pendingPlayGameId]);

  const handleEnterArcade = useCallback(() => {
    setWalkTarget(null);
    setMode("walk");
  }, []);

  const handleBackToTitle = useCallback(() => {
    setWalkTarget(null);
    setNearestCabinetId(null);
    setEnteringGameId(null);
    setPendingPlayGameId(null);
    setActivePlayGameId(null);
    setMode("hero");
  }, []);

  const handleJumpToCabinet = useCallback((gameId: GameId) => {
    nonceRef.current += 1;
    setMode("walk");
    setWalkTarget({ gameId, nonce: nonceRef.current });
  }, []);

  const handleTriggerCabinet = useCallback(
    (gameId: GameId) => {
      if (enteringGameId || pendingPlayGameId || activePlayGameId) return;
      const game = GameRegistry.getById(gameId);
      if (!game) return;

      if (document.pointerLockElement) {
        document.exitPointerLock();
      }

      if (!game.playable) {
        router.push(`/games/${gameId}`);
        return;
      }

      // Playable machine: keep user on / and dolly smoothly into fullscreen 3D POV cabinet
      useGameStore.getState().recordGameVisit(game.id);
      soundService.playCabinetZoom();

      const container = rootContainerRef.current;
      if (container?.requestFullscreen && !document.fullscreenElement) {
        container.requestFullscreen().catch(() => {});
      }

      setWalkTarget(null);
      setEnteringGameId(game.id);
    },
    [activePlayGameId, enteringGameId, pendingPlayGameId, router]
  );

  const handleDollyInComplete = useCallback((gameId: GameId) => {
    // Pause corridor Canvas immediately, then stagger second WebGL Canvas mount by ~64ms
    // so Chromium completes fullscreen surface resizing cleanly
    setPendingPlayGameId(gameId);
    setEnteringGameId(null);

    if (modalMountTimerRef.current !== null) {
      window.clearTimeout(modalMountTimerRef.current);
    }
    modalMountTimerRef.current = window.setTimeout(() => {
      modalMountTimerRef.current = null;
      if (!isMountedRef.current) return;
      setActivePlayGameId(gameId);
      setPendingPlayGameId(null);
    }, 64);
  }, []);

  const handleExitPlay = useCallback(() => {
    if (modalMountTimerRef.current !== null) {
      window.clearTimeout(modalMountTimerRef.current);
      modalMountTimerRef.current = null;
    }
    setActivePlayGameId(null);
    setPendingPlayGameId(null);
    setEnteringGameId(null);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    if (needsRemountOnResumeRef.current) {
      needsRemountOnResumeRef.current = false;
      autoRetryCountRef.current = 0;
      setCanvasKey((k) => k + 1);
    }
  }, []);

  const handleSelectCabinet = useCallback(
    (gameId: GameId) => {
      if (enteringGameId || pendingPlayGameId || activePlayGameId) return;
      if (mode === "walk" && nearestCabinetId === gameId) {
        handleTriggerCabinet(gameId);
        return;
      }
      handleJumpToCabinet(gameId);
    },
    [
      activePlayGameId,
      enteringGameId,
      handleJumpToCabinet,
      handleTriggerCabinet,
      mode,
      nearestCabinetId,
      pendingPlayGameId,
    ]
  );

  const handleWalkTargetArrived = useCallback(() => {
    setWalkTarget(null);
  }, []);

  const handleTogglePointerLock = useCallback(() => {
    setPointerLockRequestNonce((n) => n + 1);
  }, []);

  const handleContextLost = useCallback(() => {
    if (!isMountedRef.current) return;

    // Never trip fallback while playing or transitioning into the 3D cabinet modal
    if (isModalOrEnteringRef.current) {
      needsRemountOnResumeRef.current = true;
      return;
    }

    if (contextLostTimerRef.current !== null) {
      window.clearTimeout(contextLostTimerRef.current);
    }

    // 900ms graceful recovery window + 1 silent automatic retry
    contextLostTimerRef.current = window.setTimeout(() => {
      contextLostTimerRef.current = null;
      if (!isMountedRef.current) return;
      if (isModalOrEnteringRef.current) {
        needsRemountOnResumeRef.current = true;
        return;
      }
      if (autoRetryCountRef.current < 1) {
        autoRetryCountRef.current += 1;
        setCanvasKey((k) => k + 1);
        return;
      }
      setContextLost(true);
    }, 900);
  }, []);

  const handleContextRestored = useCallback(() => {
    if (contextLostTimerRef.current !== null) {
      window.clearTimeout(contextLostTimerRef.current);
      contextLostTimerRef.current = null;
    }
    if (!isMountedRef.current) return;
    needsRemountOnResumeRef.current = false;
    setContextLost(false);
  }, []);

  const handleCanvasReady = useCallback(() => {
    if (stabilityTimerRef.current !== null) {
      window.clearTimeout(stabilityTimerRef.current);
    }
    stabilityTimerRef.current = window.setTimeout(() => {
      stabilityTimerRef.current = null;
      if (isMountedRef.current) {
        autoRetryCountRef.current = 0;
      }
    }, 3000);
  }, []);

  const handleRetryWebGL = useCallback(() => {
    if (contextLostTimerRef.current !== null) {
      window.clearTimeout(contextLostTimerRef.current);
      contextLostTimerRef.current = null;
    }
    autoRetryCountRef.current = 0;
    needsRemountOnResumeRef.current = false;
    setContextLost(false);
    setCanvasKey((k) => k + 1);
  }, []);

  if (webglChecked && !webglSupported) {
    return (
      <FallbackCorridorView reason="WebGL is unavailable or disabled in this browser environment." />
    );
  }

  if (contextLost) {
    return (
      <FallbackCorridorView
        reason="The WebGL graphics context was interrupted by the browser."
        onRetry={handleRetryWebGL}
      />
    );
  }

  const boundaryFallback = (
    <FallbackCorridorView
      reason="The 3D corridor encountered an unexpected rendering error."
      onRetry={handleRetryWebGL}
    />
  );

  const activePlayGame = activePlayGameId
    ? GameRegistry.getById(activePlayGameId)
    : undefined;
  const corridorPaused =
    pendingPlayGameId !== null || activePlayGameId !== null;
  const hudVisible =
    mode === "walk" &&
    enteringGameId === null &&
    pendingPlayGameId === null &&
    activePlayGameId === null;

  return (
    <div
      ref={rootContainerRef}
      className="relative h-screen w-screen overflow-hidden bg-bg-primary select-none"
    >
      <WebGLErrorBoundary fallback={boundaryFallback}>
        <DynamicArcadeCorridorScene
          key={canvasKey}
          mode={mode}
          visualQuality={activeQuality}
          reducedMotion={activeReducedMotion}
          paused={corridorPaused}
          nearestCabinetId={nearestCabinetId}
          walkTarget={walkTarget}
          pointerLockRequestNonce={pointerLockRequestNonce}
          enteringGameId={enteringGameId}
          activePlayGameId={pendingPlayGameId ?? activePlayGameId}
          mobileControlsRef={mobileControlsRef}
          onPointerLockChange={setIsPointerLocked}
          onNearestCabinetChange={setNearestCabinetId}
          onSelectCabinet={handleSelectCabinet}
          onWalkTargetArrived={handleWalkTargetArrived}
          onDollyInComplete={handleDollyInComplete}
          onContextLost={handleContextLost}
          onContextRestored={handleContextRestored}
          onCanvasReady={handleCanvasReady}
        />
      </WebGLErrorBoundary>

      <HeroOverlay
        visible={mode === "hero"}
        reducedMotion={activeReducedMotion}
        onEnterArcade={handleEnterArcade}
        onJumpToCabinet={handleJumpToCabinet}
      />

      <WalkModeHud
        visible={hudVisible}
        nearestCabinetId={nearestCabinetId}
        isPointerLocked={isPointerLocked}
        mobileControlsRef={mobileControlsRef}
        onBackToTitle={handleBackToTitle}
        onTogglePointerLock={handleTogglePointerLock}
        onJumpToCabinet={handleJumpToCabinet}
        onTriggerCabinet={handleTriggerCabinet}
      />

      {/* Subtle Dark Vignette Crossfade During Corridor CRT Dolly-In */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-0 z-40 bg-[#040610] transition-opacity duration-200",
          enteringGameId || pendingPlayGameId
            ? "opacity-90 delay-150"
            : "opacity-0"
        )}
      />

      {/* Fullscreen 3D POV Arcade Cabinet Modal */}
      {activePlayGame && activePlayGame.playable && (
        <DynamicArcadeCabinetModal
          game={activePlayGame}
          autoFullscreen={false}
          onClose={handleExitPlay}
        />
      )}
    </div>
  );
}
