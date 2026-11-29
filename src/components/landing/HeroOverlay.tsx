"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowRight, Compass, Gamepad2, Sparkles } from "lucide-react";
import { HudBadge } from "@/components/ui/HudBadge";
import { GameRegistry } from "@/games/registry/gameRegistry";
import type { GameId } from "@/games/types/game";
import { useHydrated } from "@/hooks/useHydrated";
import { usePlayerStore } from "@/store/playerStore";

interface HeroOverlayProps {
  visible: boolean;
  reducedMotion: boolean;
  onEnterArcade: () => void;
  onJumpToCabinet: (gameId: GameId) => void;
}

export function HeroOverlay({
  visible,
  reducedMotion,
  onEnterArcade,
  onJumpToCabinet,
}: HeroOverlayProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const hydrated = useHydrated();
  const nickname = usePlayerStore((state) => state.nickname);
  const level = usePlayerStore((state) => state.level);

  const displayNickname = hydrated ? nickname : "PLAYER_01";
  const displayLevel = hydrated ? level : 1;
  const games = GameRegistry.getAll();

  useEffect(() => {
    if (!visible || reducedMotion || !rootRef.current) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-hero-hud]", {
        y: -14,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
      })
        .from(
          "[data-hero-core]",
          {
            y: 20,
            opacity: 0,
            duration: 0.65,
            stagger: 0.09,
          },
          "-=0.3"
        )
        .from(
          "[data-hero-strip]",
          {
            y: 18,
            opacity: 0,
            duration: 0.55,
          },
          "-=0.35"
        );
    }, rootRef);

    return () => {
      ctx.revert();
    };
  }, [visible, reducedMotion]);

  if (!visible) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-bg-primary/70 via-bg-primary/25 to-bg-primary/85 px-4 py-5 sm:px-6 lg:px-10 lg:py-7"
    >
      {/* Top / Corner Monospace HUD Telemetry */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div data-hero-hud="">
            <HudBadge tone="cyan" pulseDot>
              SYSTEM ONLINE
            </HudBadge>
          </div>
          <div data-hero-hud="">
            <HudBadge tone="purple">
              PLAYER STATUS: {displayNickname} · LVL{" "}
              {String(displayLevel).padStart(2, "0")}
            </HudBadge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div data-hero-hud="">
            <HudBadge tone="pink">
              GAME COLLECTION: {String(games.length).padStart(2, "0")} CABINETS
              ACTIVE
            </HudBadge>
          </div>
          <div data-hero-hud="">
            <HudBadge tone="neutral">EST. 2026</HudBadge>
          </div>
        </div>
      </header>

      {/* Center Hero Block */}
      <div className="pointer-events-auto mx-auto flex max-w-3xl flex-col items-center text-center">
        <div
          data-hero-core=""
          className="mb-4 inline-flex items-center gap-2 rounded-full border border-neon-cyan/40 bg-bg-primary/75 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-neon-cyan backdrop-blur-md"
        >
          <Sparkles className="h-3.5 w-3.5" />
          3D CORRIDOR GATEWAY
        </div>

        <h1
          data-hero-core=""
          className="font-display text-5xl font-bold tracking-[0.06em] text-text-primary drop-shadow-[0_0_30px_rgba(0,229,255,0.4)] sm:text-6xl lg:text-7xl"
        >
          ARCADEVERSE
        </h1>

        <p
          data-hero-core=""
          className="mt-3 font-mono text-xs font-semibold uppercase tracking-[0.26em] text-neon-cyan sm:text-sm"
        >
          ONE UNIVERSE. ENDLESS WAYS TO PLAY.
        </p>

        <p
          data-hero-core=""
          className="mt-4 max-w-xl rounded-lg border border-white/10 bg-bg-primary/55 px-4 py-2.5 text-sm leading-relaxed text-text-secondary backdrop-blur-sm sm:text-base"
        >
          Step inside a world of timeless games, reimagined for a new
          generation.
        </p>

        <div
          data-hero-core=""
          className="mt-7 flex flex-wrap items-center justify-center gap-3.5"
        >
          <button
            type="button"
            onClick={onEnterArcade}
            className="inline-flex cursor-pointer items-center gap-2.5 rounded-md border border-neon-cyan/70 bg-neon-cyan/20 px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-neon-cyan shadow-[0_0_28px_-4px_rgba(0,229,255,0.75)] backdrop-blur-md transition-all hover:bg-neon-cyan/30"
          >
            <Compass className="h-4 w-4" />
            ENTER THE ARCADE
            <ArrowRight className="h-4 w-4" />
          </button>

          <Link
            href="/lobby"
            className="inline-flex items-center gap-2 rounded-md border border-neon-purple/50 bg-surface/85 px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.15em] text-text-primary backdrop-blur-md transition-colors hover:border-neon-purple hover:bg-surface-elevated"
          >
            <Gamepad2 className="h-4 w-4 text-neon-purple" />
            EXPLORE GAMES
          </Link>
        </div>
      </div>

      {/* Bottom 8-Cabinet Quick-Jump Strip */}
      <div data-hero-strip="" className="pointer-events-auto mx-auto w-full max-w-6xl">
        <div className="rounded-lg border border-white/15 bg-bg-primary/75 p-2.5 backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-text-secondary">
              QUICK TELEPORT TO CABINET
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neon-cyan">
              CLICK MACHINE TO WALK UP
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-8">
            {games.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onJumpToCabinet(game.id)}
                className="group flex cursor-pointer flex-col items-start rounded border border-white/10 bg-surface/75 px-2.5 py-2 text-left transition-all hover:border-neon-cyan/60 hover:bg-surface-elevated"
              >
                <span className="w-full truncate font-display text-xs font-semibold text-text-primary group-hover:text-neon-cyan">
                  {game.title}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-text-secondary">
                  {game.category}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
