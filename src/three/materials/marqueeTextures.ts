import * as THREE from "three";
import type { GameId, GameMetadata } from "@/games/types/game";

export interface MarqueeTextureHandle {
  texture: THREE.CanvasTexture;
  dispose: () => void;
}

const MARQUEE_PALETTES: Record<
  GameId,
  {
    bgEdge: string;
    bgCore: string;
    radialGlow: string;
    titleGlow: string;
    rim: string;
    subtext: string;
  }
> = {
  snake: {
    bgEdge: "#0b2248",
    bgCore: "#154978",
    radialGlow: "rgba(0, 229, 255, 0.58)",
    titleGlow: "#00e5ff",
    rim: "rgba(92, 248, 255, 0.45)",
    subtext: "#8cf8ff",
  },
  "flappy-bird": {
    bgEdge: "#141d52",
    bgCore: "#283682",
    radialGlow: "rgba(56, 210, 255, 0.52)",
    titleGlow: "#38e8ff",
    rim: "rgba(125, 249, 255, 0.4)",
    subtext: "#ffd166",
  },
  "tic-tac-toe": {
    bgEdge: "#101b4d",
    bgCore: "#243b85",
    radialGlow: "rgba(0, 217, 255, 0.55)",
    titleGlow: "#00d9ff",
    rim: "rgba(91, 91, 255, 0.48)",
    subtext: "#a5f3fc",
  },
  "space-invaders": {
    bgEdge: "#3b0c46",
    bgCore: "#6b186e",
    radialGlow: "rgba(255, 62, 200, 0.6)",
    titleGlow: "#ff3ec8",
    rim: "rgba(255, 112, 220, 0.45)",
    subtext: "#ffb84d",
  },
  tetris: {
    bgEdge: "#2d114f",
    bgCore: "#5c1b70",
    radialGlow: "rgba(255, 158, 68, 0.48)",
    titleGlow: "#ff9e44",
    rim: "rgba(255, 79, 163, 0.42)",
    subtext: "#7df9ff",
  },
  "brick-breaker": {
    bgEdge: "#3d0f4a",
    bgCore: "#6e1b69",
    radialGlow: "rgba(255, 47, 168, 0.58)",
    titleGlow: "#ff4fa3",
    rim: "rgba(255, 130, 208, 0.45)",
    subtext: "#ffe082",
  },
  ludo: {
    bgEdge: "#111f4d",
    bgCore: "#1c4a75",
    radialGlow: "rgba(34, 230, 255, 0.46)",
    titleGlow: "#5cf8ff",
    rim: "rgba(79, 124, 255, 0.4)",
    subtext: "#ffd166",
  },
  "memory-match": {
    bgEdge: "#121b4a",
    bgCore: "#203d78",
    radialGlow: "rgba(79, 195, 255, 0.48)",
    titleGlow: "#7df9ff",
    rim: "rgba(79, 124, 255, 0.4)",
    subtext: "#c4b5fd",
  },
};

export function createMarqueeTexture(game: GameMetadata): MarqueeTextureHandle {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;

  const ctx = canvas.getContext("2d");
  if (ctx) {
    const palette = MARQUEE_PALETTES[game.id];

    // Warm backlit internal gradient
    const baseGrad = ctx.createLinearGradient(0, 0, 512, 160);
    baseGrad.addColorStop(0, palette.bgEdge);
    baseGrad.addColorStop(0.5, palette.bgCore);
    baseGrad.addColorStop(1, palette.bgEdge);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 512, 160);

    // Rich fluorescent tube backlight bloom from center
    const radial = ctx.createRadialGradient(256, 82, 16, 256, 82, 265);
    radial.addColorStop(0, "rgba(255, 255, 255, 0.45)");
    radial.addColorStop(0.35, palette.radialGlow);
    radial.addColorStop(1, "rgba(10, 12, 34, 0.25)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 512, 160);

    // Soft outer rim framing (no harsh thick boxes)
    ctx.strokeStyle = palette.rim;
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 492, 140);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 16, 480, 128);

    // Subtle header strip
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = palette.subtext;
    ctx.fillText(`ARCADEVERSE // ${game.category.toUpperCase()}`, 26, 22);

    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.fillText(`M${game.plannedMilestone}`, 486, 22);

    // Bold glowing arcade marquee typography
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 46px sans-serif";
    ctx.shadowColor = palette.titleGlow;
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(game.title.toUpperCase(), 256, 92);

    ctx.shadowBlur = 8;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(game.title.toUpperCase(), 256, 92);
    ctx.shadowBlur = 0;

    // Gentle backlit diffuser texture
    ctx.fillStyle = "rgba(8, 10, 28, 0.11)";
    for (let y = 0; y < 160; y += 4) {
      ctx.fillRect(0, y, 512, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  return {
    texture,
    dispose: () => {
      texture.dispose();
    },
  };
}
