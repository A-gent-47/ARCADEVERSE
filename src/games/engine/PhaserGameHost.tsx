"use client";

import { useEffect, useRef } from "react";
import type * as PhaserTypes from "phaser";
import { cn } from "@/lib/utils";

export type PhaserNamespace = typeof PhaserTypes;

interface PhaserGameHostProps {
  buildConfig: (PhaserLib: PhaserNamespace) => PhaserTypes.Types.Core.GameConfig;
  className?: string;
}

export function PhaserGameHost({ buildConfig, className }: PhaserGameHostProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buildConfigRef = useRef(buildConfig);

  useEffect(() => {
    buildConfigRef.current = buildConfig;
  }, [buildConfig]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let game: PhaserTypes.Game | null = null;
    let observer: ResizeObserver | null = null;

    async function mountPhaser() {
      const phaserModule = await import("phaser");
      const PhaserLib = (phaserModule.default ?? phaserModule) as PhaserNamespace;

      if (cancelled || !containerRef.current) {
        return;
      }

      containerRef.current.innerHTML = "";

      const userConfig = buildConfigRef.current(PhaserLib);
      const mergedConfig: PhaserTypes.Types.Core.GameConfig = {
        ...userConfig,
        type: PhaserLib.CANVAS,
        parent: containerRef.current,
        backgroundColor: userConfig.backgroundColor ?? "#070812",
        pixelArt: false,
        antialias: true,
        scale: {
          mode: PhaserLib.Scale.FIT,
          autoCenter: PhaserLib.Scale.CENTER_BOTH,
          width: userConfig.width ?? 640,
          height: userConfig.height ?? 480,
          ...userConfig.scale,
        },
      };

      game = new PhaserLib.Game(mergedConfig);

      observer = new ResizeObserver(() => {
        if (game && game.scale) {
          game.scale.refresh();
        }
      });
      observer.observe(containerRef.current);
    }

    mountPhaser().catch(() => {
      // Handled silently if unmounted mid-load
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      observer = null;
      if (game) {
        game.destroy(true);
        game = null;
      }
      container.innerHTML = "";
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn("relative h-full w-full overflow-hidden bg-[#070812]", className)}
    />
  );
}
