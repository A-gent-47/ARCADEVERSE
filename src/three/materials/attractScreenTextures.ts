import * as THREE from "three";
import type { GameId } from "@/games/types/game";

export interface AttractScreenHandle {
  texture: THREE.CanvasTexture;
  update: (elapsedTime: number) => void;
  dispose: () => void;
}

const SIZE = 256;

type ToneZone = "cyan" | "magenta" | "teal";

function drawLuminousCrtBackdrop(
  ctx: CanvasRenderingContext2D,
  zone: ToneZone
) {
  // Bright luminous radial CRT phosphor core instead of dark navy void
  const baseGrad = ctx.createLinearGradient(0, 0, 0, SIZE);
  if (zone === "magenta") {
    baseGrad.addColorStop(0, "#1d124a");
    baseGrad.addColorStop(0.5, "#32135c");
    baseGrad.addColorStop(1, "#181448");
  } else if (zone === "teal") {
    baseGrad.addColorStop(0, "#0b244d");
    baseGrad.addColorStop(0.5, "#113c6b");
    baseGrad.addColorStop(1, "#0d1f4a");
  } else {
    baseGrad.addColorStop(0, "#0b2354");
    baseGrad.addColorStop(0.5, "#113f78");
    baseGrad.addColorStop(1, "#141d57");
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const core = ctx.createRadialGradient(
    SIZE / 2,
    SIZE / 2,
    12,
    SIZE / 2,
    SIZE / 2,
    SIZE * 0.68
  );
  if (zone === "magenta") {
    core.addColorStop(0, "rgba(255, 62, 200, 0.56)");
    core.addColorStop(0.5, "rgba(0, 217, 255, 0.24)");
    core.addColorStop(1, "rgba(18, 12, 46, 0.15)");
  } else if (zone === "teal") {
    core.addColorStop(0, "rgba(34, 230, 255, 0.5)");
    core.addColorStop(0.55, "rgba(79, 124, 255, 0.22)");
    core.addColorStop(1, "rgba(10, 18, 48, 0.18)");
  } else {
    core.addColorStop(0, "rgba(0, 217, 255, 0.58)");
    core.addColorStop(0.55, "rgba(56, 130, 255, 0.26)");
    core.addColorStop(1, "rgba(10, 18, 52, 0.15)");
  }
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Subtle synth grid lines
  ctx.strokeStyle =
    zone === "magenta"
      ? "rgba(255, 112, 220, 0.18)"
      : "rgba(125, 249, 255, 0.18)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= SIZE; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, SIZE);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(SIZE, i);
    ctx.stroke();
  }
}

function drawArcadeHudAndGlass(
  ctx: CanvasRenderingContext2D,
  t: number,
  highScore: string,
  zone: ToneZone
) {
  ctx.shadowBlur = 10;
  ctx.shadowColor = "#7df9ff";
  ctx.fillStyle = "#e0ffff";
  ctx.font = "bold 11px monospace";
  ctx.textAlign = "left";
  ctx.fillText("1UP", 12, 16);

  ctx.textAlign = "right";
  ctx.fillStyle = zone === "magenta" ? "#ffd166" : "#ff85d8";
  ctx.shadowColor = zone === "magenta" ? "#ff9e44" : "#ff3eb5";
  ctx.fillText(`HI ${highScore}`, SIZE - 12, 16);

  if (Math.floor(t * 2.2) % 2 === 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff3b0";
    ctx.shadowColor = "#ffb800";
    ctx.font = "bold 11px monospace";
    ctx.fillText("INSERT COIN", SIZE / 2, SIZE - 10);
  }
  ctx.shadowBlur = 0;
  ctx.textAlign = "left";

  // Subtle diagonal glass glare streaks
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(74, 0);
  ctx.lineTo(18, SIZE);
  ctx.lineTo(-10, SIZE);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
  ctx.beginPath();
  ctx.moveTo(92, 0);
  ctx.lineTo(110, 0);
  ctx.lineTo(54, SIZE);
  ctx.lineTo(36, SIZE);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Delicate CRT scanlines
  ctx.fillStyle = "rgba(8, 10, 28, 0.14)";
  for (let y = 0; y < SIZE; y += 3) {
    ctx.fillRect(0, y, SIZE, 1);
  }

  // Soft curved screen-edge vignette
  const vignette = ctx.createRadialGradient(
    SIZE / 2,
    SIZE / 2,
    SIZE * 0.36,
    SIZE / 2,
    SIZE / 2,
    SIZE * 0.74
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(6, 8, 26, 0.38)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, SIZE, SIZE);
}

function drawSnake(ctx: CanvasRenderingContext2D, t: number) {
  drawLuminousCrtBackdrop(ctx, "cyan");

  const cell = 16;
  const path: Array<[number, number]> = [
    [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4],
    [11, 5], [11, 6], [11, 7], [11, 8], [11, 9], [11, 10], [11, 11],
    [10, 11], [9, 11], [8, 11], [7, 11], [6, 11], [5, 11], [4, 11], [3, 11],
    [3, 10], [3, 9], [3, 8], [3, 7], [3, 6], [3, 5],
  ];
  const step = Math.floor(t * 7.5) % path.length;
  const snakeLen = 9;

  const foodIdx = (step + 6) % path.length;
  const [fx, fy] = path[foodIdx];
  const pulse = 5.8 + Math.sin(t * 8) * 1.8;
  ctx.shadowColor = "#ff4fa3";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ff6be1";
  ctx.beginPath();
  ctx.arc(fx * cell + cell / 2, fy * cell + cell / 2, pulse, 0, Math.PI * 2);
  ctx.fill();

  for (let i = snakeLen - 1; i >= 0; i--) {
    const idx = (step - i + path.length) % path.length;
    const [sx, sy] = path[idx];
    const color = i === 0 ? "#ffffff" : i % 2 === 0 ? "#5cf8ff" : "#2bffb5";
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = color;
    ctx.fillRect(sx * cell + 2, sy * cell + 2, cell - 4, cell - 4);
  }
  ctx.shadowBlur = 0;

  drawArcadeHudAndGlass(ctx, t, "08400", "cyan");
}

function drawFlappyBird(ctx: CanvasRenderingContext2D, t: number) {
  drawLuminousCrtBackdrop(ctx, "cyan");

  ctx.fillStyle = "rgba(0, 217, 255, 0.22)";
  ctx.fillRect(0, 206, SIZE, 50);
  ctx.shadowColor = "#5cf8ff";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#7df9ff";
  ctx.fillRect(0, 205, SIZE, 3);
  ctx.shadowBlur = 0;

  const gapCenters = [112, 86, 134];
  for (let p = 0; p < 3; p++) {
    const x =
      ((SIZE + 80 - ((t * 72 + p * 112) % (SIZE + 120))) + SIZE + 120) %
        (SIZE + 120) -
      40;
    const gapY = gapCenters[p];
    const gapHalf = 34;

    ctx.shadowColor = "#00d9ff";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#3b48cc";
    ctx.fillRect(x, 22, 28, gapY - gapHalf - 22);
    ctx.fillRect(x, gapY + gapHalf, 28, 205 - (gapY + gapHalf));

    ctx.strokeStyle = "#7df9ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 22, 28, gapY - gapHalf - 22);
    ctx.strokeRect(x, gapY + gapHalf, 28, 205 - (gapY + gapHalf));
  }

  const birdY = 114 + Math.sin(t * 4.6) * 24;
  const wingOffset = Math.sin(t * 16) * 5;
  ctx.shadowColor = "#ffe66d";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#fff3b0";
  ctx.fillRect(58, birdY - 9, 22, 17);
  ctx.fillStyle = "#00e5ff";
  ctx.fillRect(62, birdY + wingOffset - 2, 11, 7);
  ctx.fillStyle = "#ff4fa3";
  ctx.fillRect(73, birdY - 5, 4, 4);
  ctx.shadowBlur = 0;

  drawArcadeHudAndGlass(ctx, t, "01280", "cyan");
}

function drawTicTacToe(ctx: CanvasRenderingContext2D, t: number) {
  drawLuminousCrtBackdrop(ctx, "cyan");

  ctx.shadowColor = "#7df9ff";
  ctx.shadowBlur = 14;
  ctx.strokeStyle = "#a5f3fc";
  ctx.lineWidth = 4;
  for (const offset of [98, 158]) {
    ctx.beginPath();
    ctx.moveTo(offset, 44);
    ctx.lineTo(offset, 214);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(42, offset + 2);
    ctx.lineTo(214, offset + 2);
    ctx.stroke();
  }

  const moves: Array<{ cell: [number, number]; mark: "X" | "O" }> = [
    { cell: [1, 1], mark: "X" },
    { cell: [0, 1], mark: "O" },
    { cell: [0, 0], mark: "X" },
    { cell: [2, 0], mark: "O" },
    { cell: [2, 2], mark: "X" },
  ];

  const cycle = t % 5;
  const visibleCount = Math.min(moves.length, Math.floor(cycle * 1.4) + 1);

  for (let i = 0; i < visibleCount; i++) {
    const { cell, mark } = moves[i];
    const cx = 70 + cell[0] * 58;
    const cy = 72 + cell[1] * 58;
    if (mark === "X") {
      ctx.shadowColor = "#00f0ff";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - 14);
      ctx.lineTo(cx + 14, cy + 14);
      ctx.moveTo(cx + 14, cy - 14);
      ctx.lineTo(cx - 14, cy + 14);
      ctx.stroke();
    } else {
      ctx.shadowColor = "#ff4fa3";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#ff85d8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (visibleCount === moves.length) {
    const progress = Math.min(1, (cycle - 2.8) * 1.6);
    if (progress > 0) {
      ctx.shadowColor = "#00f0ff";
      ctx.shadowBlur = 20;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(54, 56);
      ctx.lineTo(54 + 148 * progress, 56 + 148 * progress);
      ctx.stroke();
    }
  }
  ctx.shadowBlur = 0;

  drawArcadeHudAndGlass(ctx, t, "03200", "cyan");
}

function drawSpaceInvaders(ctx: CanvasRenderingContext2D, t: number) {
  drawLuminousCrtBackdrop(ctx, "magenta");

  const sweep = Math.sin(t * 2.0) * 26;
  const pulseFrame = Math.floor(t * 4) % 2;

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const hitTarget = row === 2 && col === 2 && Math.floor(t * 2) % 3 === 2;
      if (hitTarget) continue;
      const ax = 48 + col * 36 + sweep;
      const ay = 46 + row * 28;
      const color = row === 0 ? "#ffb84d" : row === 1 ? "#ff6be1" : "#7df9ff";
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = color;
      ctx.fillRect(ax - 8, ay - 6, 16, 10);
      ctx.fillRect(ax - 12, ay - 2, 4, 6);
      ctx.fillRect(ax + 8, ay - 2, 4, 6);
      ctx.fillStyle = "#1d124a";
      ctx.fillRect(ax - 5, ay - 3, 3, 3);
      ctx.fillRect(ax + 2, ay - 3, 3, 3);
      if (pulseFrame === 0) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(ax - 6, ay + 4, 3, 3);
        ctx.fillRect(ax + 3, ay + 4, 3, 3);
      }
    }
  }

  const boltY = 196 - ((t * 175) % 160);
  ctx.shadowColor = "#7df9ff";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(126, boltY, 4, 16);

  if (boltY < 112 && boltY > 84) {
    ctx.shadowColor = "#ff9e44";
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(118, 96, 4, 4);
    ctx.fillRect(134, 96, 4, 4);
    ctx.fillRect(122, 88, 4, 4);
    ctx.fillRect(130, 104, 4, 4);
  }

  const shipX = 128 + Math.sin(t * 1.45) * 52;
  ctx.shadowColor = "#ff3ec8";
  ctx.fillStyle = "#5cf8ff";
  ctx.fillRect(shipX - 16, 212, 32, 10);
  ctx.fillRect(shipX - 4, 204, 8, 8);
  ctx.shadowBlur = 0;

  drawArcadeHudAndGlass(ctx, t, "19840", "magenta");
}

function drawTetris(ctx: CanvasRenderingContext2D, t: number) {
  drawLuminousCrtBackdrop(ctx, "magenta");

  const wellX = 56;
  const cell = 16;
  ctx.shadowColor = "#ff3ec8";
  ctx.shadowBlur = 12;
  ctx.strokeStyle = "#ff85d8";
  ctx.lineWidth = 2;
  ctx.strokeRect(wellX, 24, 144, 208);

  const palette = ["#5cf8ff", "#ff9e44", "#ff6be1", "#ffe66d"];
  const flash = Math.floor(t * 5) % 2 === 0 && (t % 3.5) > 2.6;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 9; c++) {
      if (r === 2 && (c === 3 || c === 4 || c === 5)) continue;
      const color =
        r === 0 && flash ? "#FFFFFF" : palette[(r + c) % palette.length];
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = color;
      ctx.fillRect(
        wellX + c * cell + 1,
        232 - (r + 1) * cell + 1,
        cell - 2,
        cell - 2
      );
    }
  }

  const dropProgress = (t % 3.5) / 3.5;
  const fallY = 30 + Math.floor(dropProgress * 9) * cell;
  const px = wellX + 3 * cell;
  ctx.shadowColor = "#ff9e44";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(px + 1, fallY + 1, cell - 2, cell - 2);
  ctx.fillRect(px + cell + 1, fallY + 1, cell - 2, cell - 2);
  ctx.fillRect(px + cell * 2 + 1, fallY + 1, cell - 2, cell - 2);
  ctx.fillRect(px + cell + 1, fallY + cell + 1, cell - 2, cell - 2);
  ctx.shadowBlur = 0;

  drawArcadeHudAndGlass(ctx, t, "42500", "magenta");
}

function drawBrickBreaker(ctx: CanvasRenderingContext2D, t: number) {
  drawLuminousCrtBackdrop(ctx, "magenta");

  const colors = ["#ff6be1", "#ff9e44", "#5cf8ff"];
  const brokenSeed = Math.floor(t * 2.2);

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      const idx = r * 6 + c;
      if ((idx + brokenSeed) % 7 === 0) continue;
      ctx.shadowColor = colors[r];
      ctx.shadowBlur = 12;
      ctx.fillStyle = colors[r];
      ctx.fillRect(16 + c * 38, 34 + r * 18, 34, 12);
    }
  }

  const bx = 128 + Math.sin(t * 2.7) * 88;
  const by = 142 + Math.abs(Math.sin(t * 3.4)) * -74 + 34;
  ctx.shadowColor = "#FFFFFF";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(bx, by, 6, 0, Math.PI * 2);
  ctx.fill();

  const paddleX = Math.max(24, Math.min(176, bx - 28));
  ctx.shadowColor = "#ff3ec8";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#7df9ff";
  ctx.fillRect(paddleX, 214, 56, 10);
  ctx.shadowBlur = 0;

  drawArcadeHudAndGlass(ctx, t, "14900", "magenta");
}

function drawLudo(ctx: CanvasRenderingContext2D, t: number) {
  drawLuminousCrtBackdrop(ctx, "teal");

  const pad = 32;
  const board = 192;
  ctx.shadowColor = "#5cf8ff";
  ctx.shadowBlur = 12;
  ctx.strokeStyle = "#7df9ff";
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, board, board);

  const yards: Array<[number, number, string]> = [
    [pad + 6, pad + 6, "#ff6be1"],
    [pad + 120, pad + 6, "#5cf8ff"],
    [pad + 6, pad + 120, "#a78bfa"],
    [pad + 120, pad + 120, "#34f5c5"],
  ];
  for (const [x, y, color] of yards) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = color;
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.fillRect(x, y, 66, 66);
    ctx.strokeRect(x, y, 66, 66);
  }

  ctx.shadowColor = "#7df9ff";
  ctx.fillStyle = "#e0ffff";
  ctx.beginPath();
  ctx.moveTo(128, 108);
  ctx.lineTo(148, 128);
  ctx.lineTo(128, 148);
  ctx.lineTo(108, 128);
  ctx.closePath();
  ctx.fill();

  const angle = t * 1.9;
  const hop = Math.abs(Math.sin(t * 7)) * 6;
  const tx = 128 + Math.cos(angle) * 50;
  const ty = 128 + Math.sin(angle) * 50 - hop;
  ctx.shadowColor = "#ff4fa3";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#ff85d8";
  ctx.beginPath();
  ctx.arc(tx, ty, 7, 0, Math.PI * 2);
  ctx.fill();

  const dieFace = (Math.floor(t * 2.5) % 6) + 1;
  ctx.shadowColor = "#5cf8ff";
  ctx.fillStyle = "#122b5e";
  ctx.strokeStyle = "#7df9ff";
  ctx.fillRect(114, 114, 28, 28);
  ctx.strokeRect(114, 114, 28, 28);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 16px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(dieFace), 128, 128);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.shadowBlur = 0;

  drawArcadeHudAndGlass(ctx, t, "06400", "teal");
}

function drawMemoryMatch(ctx: CanvasRenderingContext2D, t: number) {
  drawLuminousCrtBackdrop(ctx, "teal");

  const flipPair = Math.floor(t * 1.2) % 6;
  const flash = Math.sin(t * 8) > 0.25;

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      const x = 22 + c * 54;
      const y = 36 + r * 60;
      const isFlipped = idx === flipPair || idx === (flipPair + 5) % 12;

      ctx.fillStyle = isFlipped ? "#1d4278" : "#122659";
      ctx.strokeStyle = isFlipped
        ? flash
          ? "#e0ffff"
          : "#ff85d8"
        : "rgba(125, 249, 255, 0.58)";
      ctx.shadowColor = isFlipped ? "#5cf8ff" : "#4f7cff";
      ctx.shadowBlur = isFlipped ? 16 : 6;
      ctx.lineWidth = isFlipped ? 3 : 1.5;
      ctx.fillRect(x, y, 44, 50);
      ctx.strokeRect(x, y, 44, 50);

      if (isFlipped) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x + 22, y + 25, 9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(125, 249, 255, 0.42)";
        ctx.fillRect(x + 16, y + 19, 12, 12);
      }
    }
  }
  ctx.shadowBlur = 0;

  drawArcadeHudAndGlass(ctx, t, "09100", "teal");
}

const RENDERERS: Record<
  GameId,
  (ctx: CanvasRenderingContext2D, t: number) => void
> = {
  snake: drawSnake,
  "flappy-bird": drawFlappyBird,
  "tic-tac-toe": drawTicTacToe,
  "space-invaders": drawSpaceInvaders,
  tetris: drawTetris,
  "brick-breaker": drawBrickBreaker,
  ludo: drawLudo,
  "memory-match": drawMemoryMatch,
};

export function createAttractScreenTexture(gameId: GameId): AttractScreenHandle {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;

  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;

  const renderFrame = RENDERERS[gameId];

  const update = (elapsedTime: number) => {
    if (!ctx) return;
    renderFrame(ctx, elapsedTime);
    texture.needsUpdate = true;
  };

  update(0.25);

  return {
    texture,
    update,
    dispose: () => {
      texture.dispose();
    },
  };
}
