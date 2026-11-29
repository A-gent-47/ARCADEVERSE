"use client";

import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import {
  LogOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { GameLoader } from "@/games/loader/GameLoader";
import type { GameMetadata } from "@/games/types/game";
import type { GameSessionResult } from "@/games/types/runtime";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useSettingsStore } from "@/store/settingsStore";
import type { ScreenProjectionRect } from "@/three/components/CabinetPlayPov";
import { useWebGLSupport } from "@/three/hooks/useWebGLSupport";

const CabinetPlayPovDynamic = dynamic(
  () => import("@/three/components/CabinetPlayPov"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#060711] font-mono text-xs uppercase tracking-[0.2em] text-neon-cyan">
        INITIALIZING 3D CABINET RIG...
      </div>
    ),
  }
);

interface PovBoundaryProps {
  children: ReactNode;
  onError: () => void;
}

interface PovBoundaryState {
  hasError: boolean;
}

class CabinetPovErrorBoundary extends Component<
  PovBoundaryProps,
  PovBoundaryState
> {
  state: PovBoundaryState = { hasError: false };

  static getDerivedStateFromError(): PovBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

interface ArcadeCabinetModalProps {
  game: GameMetadata;
  autoFullscreen?: boolean;
  onClose: () => void;
  onSessionComplete?: (result: GameSessionResult) => void;
}

function dispatchArcadeKey(code: string, key: string) {
  soundService.playClick();
  window.dispatchEvent(
    new KeyboardEvent("keydown", { code, key, bubbles: true })
  );
  window.setTimeout(() => {
    window.dispatchEvent(
      new KeyboardEvent("keyup", { code, key, bubbles: true })
    );
  }, 110);
}

export function ArcadeCabinetModal({
  game,
  autoFullscreen = true,
  onClose,
  onSessionComplete,
}: ArcadeCabinetModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const screenOverlayRef = useRef<HTMLDivElement>(null);
  const isMountedRef = useRef(true);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [povContextLost, setPovContextLost] = useState(false);

  const hydrated = useHydrated();
  const { supported: webglSupported } = useWebGLSupport();
  const masterSound = useSettingsStore((state) => state.masterSound);
  const toggleMasterSound = useSettingsStore((state) => state.toggleMasterSound);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const visualQuality = useSettingsStore((state) => state.visualQuality);

  const soundEnabled = hydrated ? masterSound : true;
  const use25DFallback =
    !webglSupported || visualQuality === "low" || povContextLost;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handlePovContextLost = useCallback(() => {
    if (!isMountedRef.current) return;
    setPovContextLost(true);
  }, []);

  const handleClose = useCallback(() => {
    soundService.playClick();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  }, [onClose]);

  // Sync fullscreen state globally and optionally request fullscreen when opened from /games/[gameId]
  useEffect(() => {
    const el = modalRef.current;

    if (
      autoFullscreen &&
      el?.requestFullscreen &&
      !document.fullscreenElement
    ) {
      el.requestFullscreen().catch(() => {
        // Silent graceful fallback if browser blocks or user exits fullscreen
      });
    }

    const syncTimer = window.setTimeout(() => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    }, 0);

    const handleFullscreenChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      window.clearTimeout(syncTimer);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      if (autoFullscreen && el && document.fullscreenElement === el) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [autoFullscreen]);

  // Escape exits cleanly back to the /games/[gameId] page
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Escape") {
        event.preventDefault();
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleClose]);

  const handleToggleNativeFullscreen = useCallback(() => {
    const el = modalRef.current;
    soundService.playClick();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  }, []);

  // Pixel-exact screen projection callback (mutates DOM ref style directly — zero per-frame setState)
  const handleProjectionUpdate = useCallback((rect: ScreenProjectionRect) => {
    const el = screenOverlayRef.current;
    if (!el) return;
    el.style.left = `${rect.left}px`;
    el.style.top = `${rect.top}px`;
    el.style.width = `${rect.width}px`;
    el.style.height = `${rect.height}px`;
    el.style.transform = "none";
    el.style.opacity = "1";
  }, []);

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${game.title} 3D Arcade Cabinet`}
      className="fixed inset-0 z-50 overflow-hidden bg-[#060711] text-text-primary"
    >
      {/* Top-Right Floating Minimal Arcade HUD Strip */}
      <div className="pointer-events-auto fixed right-3 top-3 z-40 flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090c1d]/80 px-2.5 py-1.5 backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            toggleMasterSound();
            soundService.playClick();
          }}
          className={cn(
            "inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors",
            soundEnabled
              ? "border-neon-cyan/45 bg-neon-cyan/15 text-neon-cyan hover:bg-neon-cyan/25"
              : "border-neon-pink/45 bg-neon-pink/15 text-neon-pink hover:bg-neon-pink/25"
          )}
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-3 w-3" />
              <span className="hidden sm:inline">Sound On</span>
            </>
          ) : (
            <>
              <VolumeX className="h-3 w-3" />
              <span className="hidden sm:inline">Muted</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleToggleNativeFullscreen}
          className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-text-primary transition-colors hover:border-neon-cyan/50 hover:text-neon-cyan"
        >
          {isNativeFullscreen ? (
            <>
              <Minimize2 className="h-3 w-3" />
              <span className="hidden sm:inline">Windowed</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-3 w-3" />
              <span className="hidden sm:inline">Fullscreen</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleClose}
          className="inline-flex items-center gap-1.5 rounded border border-neon-pink/50 bg-neon-pink/15 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-neon-pink transition-colors hover:bg-neon-pink/25"
        >
          <LogOut className="h-3 w-3" />
          Exit Machine
        </button>
      </div>

      {/* Left Title Chip */}
      <div className="pointer-events-none fixed left-3 top-3 z-40 hidden items-center gap-2 rounded-lg border border-white/10 bg-[#090c1d]/75 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-text-secondary backdrop-blur-md sm:flex">
        <span
          className="h-2 w-2 rounded-full shadow-[0_0_8px_currentColor]"
          style={{ backgroundColor: game.accentColor, color: game.accentColor }}
        />
        <span className="text-text-primary">{game.title}</span>
        <span>•</span>
        <span>ARCADE POV</span>
      </div>

      {use25DFallback ? (
        /* ==================== 2.5D FALLBACK CABINET BEZEL (LOW QUALITY / NO WEBGL) ==================== */
        <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_top,#161b3a_0%,#060711_70%)] px-4 pb-4 pt-14">
          <div
            className="flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 bg-[#0c0f21] shadow-[0_0_60px_-14px_rgba(0,229,255,0.5)]"
            style={{ borderColor: `${game.accentColor}88` }}
          >
            {/* 2.5D Overhanging Marquee */}
            <div
              className="border-b border-white/15 bg-gradient-to-r from-[#131938] via-[#1f295c] to-[#131938] px-4 py-2.5 text-center"
              style={{ boxShadow: `inset 0 -8px 20px -12px ${game.accentColor}` }}
            >
              <p className="font-display text-lg font-extrabold uppercase tracking-[0.2em] text-white sm:text-xl">
                {game.title}
              </p>
            </div>

            {/* Recessed Monitor Cavity */}
            <div className="bg-[#090b17] p-3 sm:p-5">
              <div className="relative aspect-[16/11] w-full overflow-hidden rounded-lg border-4 border-[#15182b] bg-[#050712] shadow-[inset_0_0_32px_rgba(0,0,0,0.95)]">
                <GameLoader
                  game={game}
                  isFullscreen={true}
                  onSessionComplete={onSessionComplete}
                />
                <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-25" />
                <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(0,0,0,0.75)]" />
              </div>
            </div>

            {/* Interactive 2.5D Control Deck Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#13162b] px-5 py-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-text-secondary">
                WASD / ARROWS MOVE • SPACE ACT • R RESET
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => dispatchArcadeKey("Space", " ")}
                  className="rounded-full border border-neon-cyan/60 bg-neon-cyan/20 px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-neon-cyan hover:bg-neon-cyan/30"
                >
                  Action
                </button>
                <button
                  type="button"
                  onClick={() => dispatchArcadeKey("Enter", "Enter")}
                  className="rounded-full border border-neon-pink/60 bg-neon-pink/20 px-3.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-neon-pink hover:bg-neon-pink/30"
                >
                  Select
                </button>
                <button
                  type="button"
                  onClick={() => dispatchArcadeKey("KeyR", "r")}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-400/20 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300 hover:bg-amber-400/30"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ==================== 3D FULLSCREEN POV ARCADE CABINET STAGE ==================== */
        <>
          <div className="absolute inset-0">
            <CabinetPovErrorBoundary onError={handlePovContextLost}>
              <CabinetPlayPovDynamic
                game={game}
                reducedMotion={reducedMotion}
                onProjectionUpdate={handleProjectionUpdate}
                onContextLost={handlePovContextLost}
              />
            </CabinetPovErrorBoundary>
          </div>

          {/* Pixel-Locked Game Screen Projected Into the Recessed 3D Monitor Opening */}
          <div
            ref={screenOverlayRef}
            style={{
              left: "50%",
              top: "48%",
              width: "min(74vw, 680px)",
              height: "min(60vh, 480px)",
              transform: "translate(-50%, -50%)",
              opacity: 0,
            }}
            className="absolute z-20 overflow-hidden rounded-[6px] bg-[#060814] transition-opacity duration-150"
          >
            <GameLoader
              game={game}
              isFullscreen={true}
              onSessionComplete={onSessionComplete}
            />

            {/* Delicate Non-Blocking CRT Curved Glass Inner Shadow & Scanline Vignette */}
            <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-20" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[6px] shadow-[inset_0_0_26px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)]"
            />
          </div>
        </>
      )}
    </div>
  );
}
