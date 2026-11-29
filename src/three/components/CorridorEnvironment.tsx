"use client";

import { useEffect, useMemo, useRef } from "react";
import { MeshReflectorMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { VisualQuality } from "@/store/settingsStore";
import {
  CORRIDOR_BOUNDS,
  SIDE_WALL_Z_SLOTS,
} from "@/three/layout/corridorLayout";
import { createPosterTextures } from "@/three/materials/hallDetailTextures";

interface CorridorEnvironmentProps {
  visualQuality: VisualQuality;
  reducedMotion: boolean;
}

function createSeededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createOrbitalDeckFloorTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const S = 1024;
  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = S;
  mapCanvas.height = S;
  const mapCtx = mapCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = S;
  roughCanvas.height = S;
  const roughCtx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = S;
  bumpCanvas.height = S;
  const bumpCtx = bumpCanvas.getContext("2d");

  if (mapCtx && roughCtx && bumpCtx) {
    const rand = createSeededRandom(77091);

    mapCtx.fillStyle = "#11141e";
    mapCtx.fillRect(0, 0, S, S);
    roughCtx.fillStyle = "rgb(104, 104, 104)";
    roughCtx.fillRect(0, 0, S, S);
    bumpCtx.fillStyle = "rgb(185, 185, 185)";
    bumpCtx.fillRect(0, 0, S, S);

    const tileW = S / 8;
    const tileH = S / 16;
    for (let gx = 0; gx < 8; gx++) {
      for (let gy = 0; gy < 16; gy++) {
        const px = gx * tileW;
        const py = gy * tileH;
        const shade = rand() > 0.5 ? "#131724" : "#10131d";
        mapCtx.fillStyle = shade;
        mapCtx.fillRect(px + 2, py + 2, tileW - 4, tileH - 4);

        const rVal = Math.round(92 + rand() * 24);
        roughCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
        roughCtx.fillRect(px + 2, py + 2, tileW - 4, tileH - 4);

        bumpCtx.strokeStyle = "rgb(55, 55, 55)";
        bumpCtx.lineWidth = 3;
        bumpCtx.strokeRect(px, py, tileW, tileH);
      }
    }

    // Center walkway basalt slabs (X: -1.75..+1.75 -> px: 276..748)
    const walkLeft = 276;
    const walkRight = 748;
    const walkW = walkRight - walkLeft;
    const slabRows = 14;
    const slabH = S / slabRows;
    const apronY = 126;

    for (let r = 0; r < slabRows; r++) {
      const py = r * slabH;
      if (py + slabH <= apronY) continue;
      const topY = Math.max(py, apronY);
      const h = py + slabH - topY;

      for (let c = 0; c < 3; c++) {
        const sx = walkLeft + c * (walkW / 3);
        const sw = walkW / 3;
        mapCtx.fillStyle = (r + c) % 2 === 0 ? "#171b26" : "#151924";
        mapCtx.fillRect(sx + 2, topY + 2, sw - 4, h - 4);

        // Matte anti-slip roughness 0.68-0.78 -> 174..199 to soften center white glare
        const rVal = Math.round(174 + rand() * 24);
        roughCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
        roughCtx.fillRect(sx + 2, topY + 2, sw - 4, h - 4);

        for (let k = 0; k < 28; k++) {
          const mx = sx + 5 + rand() * (sw - 10);
          const my = topY + 5 + rand() * (h - 10);
          mapCtx.fillStyle =
            rand() > 0.5 ? "rgba(255,255,255,0.015)" : "rgba(4,6,12,0.08)";
          mapCtx.fillRect(mx, my, 2, 2);
          const bVal = rand() > 0.5 ? 215 : 155;
          bumpCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
          bumpCtx.fillRect(mx, my, 2, 2);
        }

        bumpCtx.strokeStyle = "rgb(45, 45, 45)";
        bumpCtx.lineWidth = 3;
        bumpCtx.strokeRect(sx, topY, sw, h);
      }
    }

    for (const jx of [walkLeft + 4, walkLeft + walkW / 3, walkLeft + (walkW * 2) / 3, walkRight - 4]) {
      mapCtx.fillStyle = "#252c3f";
      mapCtx.fillRect(jx - 3, apronY, 6, S - apronY);
      roughCtx.fillStyle = "rgb(82, 82, 82)";
      roughCtx.fillRect(jx - 3, apronY, 6, S - apronY);
      bumpCtx.fillStyle = "rgb(90, 90, 90)";
      bumpCtx.fillRect(jx - 3, apronY, 6, S - apronY);
    }

    const leftAo = mapCtx.createLinearGradient(0, 0, 120, 0);
    leftAo.addColorStop(0, "rgba(2, 3, 8, 0.85)");
    leftAo.addColorStop(1, "rgba(2, 3, 8, 0)");
    mapCtx.fillStyle = leftAo;
    mapCtx.fillRect(0, 0, 120, S);

    const rightAo = mapCtx.createLinearGradient(S, 0, S - 120, 0);
    rightAo.addColorStop(0, "rgba(2, 3, 8, 0.85)");
    rightAo.addColorStop(1, "rgba(2, 3, 8, 0)");
    mapCtx.fillStyle = rightAo;
    mapCtx.fillRect(S - 120, 0, 120, S);

    const sillAo = mapCtx.createLinearGradient(0, 0, 0, 90);
    sillAo.addColorStop(0, "rgba(2, 3, 8, 0.78)");
    sillAo.addColorStop(1, "rgba(2, 3, 8, 0)");
    mapCtx.fillStyle = sillAo;
    mapCtx.fillRect(0, 0, S, 90);
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.needsUpdate = true;

  return { map, roughnessMap, bumpMap };
}

function createWallBulkheadTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 512;

  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = W;
  mapCanvas.height = H;
  const mapCtx = mapCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = W;
  roughCanvas.height = H;
  const roughCtx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bumpCtx = bumpCanvas.getContext("2d");

  if (mapCtx && roughCtx && bumpCtx) {
    mapCtx.fillStyle = "#161b29";
    mapCtx.fillRect(0, 0, W, H);

    roughCtx.fillStyle = "rgb(214, 214, 214)";
    roughCtx.fillRect(0, 0, W, H);

    bumpCtx.fillStyle = "rgb(175, 175, 175)";
    bumpCtx.fillRect(0, 0, W, H);

    const rand = createSeededRandom(55199);

    for (let x = 0; x < W; x += 128) {
      const grad = mapCtx.createLinearGradient(x, 0, x + 128, 0);
      grad.addColorStop(0, "#121622");
      grad.addColorStop(0.5, "#191f2f");
      grad.addColorStop(1, "#121622");
      mapCtx.fillStyle = grad;
      mapCtx.fillRect(x + 3, 0, 122, H);

      for (let i = 0; i < 80; i++) {
        const gx = x + 6 + rand() * 116;
        const gy = rand() * H;
        const gh = 8 + rand() * 24;
        mapCtx.fillStyle =
          rand() > 0.5 ? "rgba(255,255,255,0.014)" : "rgba(4,6,12,0.09)";
        mapCtx.fillRect(gx, gy, 1.5, gh);
        bumpCtx.fillStyle = rand() > 0.5 ? "#c2c2c2" : "#909090";
        bumpCtx.fillRect(gx, gy, 1.5, gh);
      }
    }

    for (const sy of [128, 256, 384]) {
      mapCtx.fillStyle = "#0a0d16";
      mapCtx.fillRect(0, sy - 2, W, 4);
      bumpCtx.fillStyle = "#222222";
      bumpCtx.fillRect(0, sy - 2, W, 4);
    }

    mapCtx.fillStyle = "#0a0d16";
    bumpCtx.fillStyle = "#202020";
    for (let x = 0; x <= W; x += 128) {
      mapCtx.fillRect(x - 2, 0, 4, H);
      bumpCtx.fillRect(x - 2, 0, 4, H);
    }

    // Baked Top & Bottom Corner Ambient Occlusion
    const topAo = mapCtx.createLinearGradient(0, 0, 0, 90);
    topAo.addColorStop(0, "rgba(2, 3, 8, 0.82)");
    topAo.addColorStop(1, "rgba(2, 3, 8, 0)");
    mapCtx.fillStyle = topAo;
    mapCtx.fillRect(0, 0, W, 90);

    const botAo = mapCtx.createLinearGradient(0, H, 0, H - 95);
    botAo.addColorStop(0, "rgba(2, 3, 8, 0.85)");
    botAo.addColorStop(1, "rgba(2, 3, 8, 0)");
    mapCtx.fillStyle = botAo;
    mapCtx.fillRect(0, H - 95, W, 95);
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.set(2, 1);
  map.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 1);
  roughnessMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1);
  bumpMap.needsUpdate = true;

  return { map, roughnessMap, bumpMap };
}

function createCeilingHullTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#0d1018";
    ctx.fillRect(0, 0, 512, 512);

    const rand = createSeededRandom(3109);
    for (let x = 0; x < 512; x += 128) {
      for (let y = 0; y < 512; y += 128) {
        ctx.fillStyle = "#10141f";
        ctx.fillRect(x + 3, y + 3, 122, 122);
        ctx.strokeStyle = "#07090f";
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 1.5, y + 1.5, 125, 125);

        for (let i = 0; i < 40; i++) {
          ctx.fillStyle =
            rand() > 0.5 ? "rgba(255,255,255,0.012)" : "rgba(0,0,0,0.1)";
          ctx.fillRect(x + 6 + rand() * 116, y + 6 + rand() * 116, 2, 2);
        }
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 10);
  texture.needsUpdate = true;
  return texture;
}

function createSoftHazeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "rgba(220, 234, 248, 0.85)");
    grad.addColorStop(0.42, "rgba(180, 210, 242, 0.28)");
    grad.addColorStop(1, "rgba(180, 210, 242, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createRadialLightPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.92)");
    grad.addColorStop(0.45, "rgba(255, 255, 255, 0.32)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createAirlockDoorLeafTextures(side: "left" | "right"): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const W = 512;
  const H = 896;
  const isLeft = side === "left";

  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = W;
  mapCanvas.height = H;
  const ctx = mapCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bCtx = bumpCanvas.getContext("2d");

  if (ctx && bCtx) {
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    if (isLeft) {
      grad.addColorStop(0, "#0b0e1b");
      grad.addColorStop(0.45, "#111629");
      grad.addColorStop(1, "#0d1121");
    } else {
      grad.addColorStop(0, "#0d1121");
      grad.addColorStop(0.55, "#111629");
      grad.addColorStop(1, "#0b0e1b");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    bCtx.fillStyle = "rgb(175, 175, 175)";
    bCtx.fillRect(0, 0, W, H);

    const rand = createSeededRandom(isLeft ? 88101 : 88102);
    for (let i = 0; i < 420; i++) {
      const gx = rand() * W;
      const gy = rand() * H;
      const gw = 10 + rand() * 34;
      ctx.fillStyle =
        rand() > 0.5 ? "rgba(255, 255, 255, 0.015)" : "rgba(3, 5, 12, 0.14)";
      ctx.fillRect(gx, gy, gw, 1.5);
      bCtx.fillStyle = rand() > 0.5 ? "rgb(192,192,192)" : "rgb(155,155,155)";
      bCtx.fillRect(gx, gy, gw, 1.5);
    }

    // Main horizontal & vertical recessed panel seams
    ctx.strokeStyle = "#060811";
    ctx.lineWidth = 4;
    bCtx.strokeStyle = "rgb(50, 50, 50)";
    bCtx.lineWidth = 4;
    for (const sy of [190, 448, 706]) {
      ctx.beginPath();
      ctx.moveTo(16, sy);
      ctx.lineTo(W - 16, sy);
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(16, sy);
      bCtx.lineTo(W - 16, sy);
      bCtx.stroke();
    }

    // Outer frame bevel border
    ctx.strokeStyle = "#1d243c";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    bCtx.strokeStyle = "rgb(220, 220, 220)";
    bCtx.lineWidth = 3;
    bCtx.strokeRect(18, 18, W - 36, H - 36);

    // Subtle diagonal hazard/tech trim band near lower skirt
    const bandY = 742;
    const bandH = 44;
    ctx.save();
    ctx.beginPath();
    ctx.rect(36, bandY, W - 72, bandH);
    ctx.clip();
    ctx.fillStyle = "#080b16";
    ctx.fillRect(36, bandY, W - 72, bandH);
    const dir = isLeft ? 1 : -1;
    for (let sx = -60; sx < W + 60; sx += 32) {
      ctx.fillStyle = "rgba(0, 229, 255, 0.22)";
      ctx.beginPath();
      ctx.moveTo(sx, bandY + bandH);
      ctx.lineTo(sx + 14, bandY + bandH);
      ctx.lineTo(sx + 14 + dir * 24, bandY);
      ctx.lineTo(sx + dir * 24, bandY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Subtle upper diagonal tech chevron trim
    ctx.strokeStyle = "rgba(139, 92, 246, 0.38)";
    ctx.lineWidth = 3;
    const innerEdge = isLeft ? W - 26 : 26;
    const towardOuter = isLeft ? -1 : 1;
    for (let k = 0; k < 3; k++) {
      const cy = 260 + k * 28;
      ctx.beginPath();
      ctx.moveTo(innerEdge, cy);
      ctx.lineTo(innerEdge + towardOuter * 44, cy - 20);
      ctx.lineTo(innerEdge + towardOuter * 96, cy - 20);
      ctx.stroke();
    }

    // Center-seam inner edge highlight & lock ticks
    ctx.fillStyle = "rgba(0, 229, 255, 0.28)";
    ctx.fillRect(isLeft ? W - 8 : 0, 24, 8, H - 48);

    ctx.fillStyle = "#26314f";
    for (let ry = 48; ry <= H - 48; ry += 120) {
      ctx.fillRect(30, ry, 6, 6);
      ctx.fillRect(W - 36, ry, 6, 6);
    }

    // Bottom floor AO
    const botAo = ctx.createLinearGradient(0, H, 0, H - 90);
    botAo.addColorStop(0, "rgba(2, 3, 8, 0.78)");
    botAo.addColorStop(1, "rgba(2, 3, 8, 0)");
    ctx.fillStyle = botAo;
    ctx.fillRect(0, H - 90, W, 90);
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createAirlockHeaderTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 224;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#050914");
    bg.addColorStop(0.5, "#0b1328");
    bg.addColorStop(1, "#050914");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle scanline texture
    ctx.fillStyle = "rgba(0, 229, 255, 0.045)";
    for (let y = 0; y < H; y += 6) {
      ctx.fillRect(0, y, W, 2);
    }

    // Radial cyan center backlight glow
    const glow = ctx.createRadialGradient(W / 2, H / 2, 24, W / 2, H / 2, 420);
    glow.addColorStop(0, "rgba(0, 229, 255, 0.20)");
    glow.addColorStop(0.6, "rgba(106, 76, 255, 0.10)");
    glow.addColorStop(1, "rgba(5, 9, 20, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Crisp outer cyan & inner violet tech borders
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    ctx.strokeStyle = "rgba(139, 92, 246, 0.72)";
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, W - 44, H - 44);

    // Corner chevron ticks
    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(36, 36, 28, 4);
    ctx.fillRect(36, 36, 4, 24);
    ctx.fillRect(W - 64, 36, 28, 4);
    ctx.fillRect(W - 40, 36, 4, 24);
    ctx.fillRect(36, H - 40, 28, 4);
    ctx.fillRect(36, H - 60, 4, 24);
    ctx.fillRect(W - 64, H - 40, 28, 4);
    ctx.fillRect(W - 40, H - 60, 4, 24);

    // Side orbital accent bars
    ctx.fillStyle = "#8b5cf6";
    ctx.fillRect(68, H / 2 - 22, 6, 44);
    ctx.fillRect(W - 74, H / 2 - 22, 6, 44);
    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(82, H / 2 - 14, 4, 28);
    ctx.fillRect(W - 86, H / 2 - 14, 4, 28);

    // Bold neon cyan/white title
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#00e5ff";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#ecfeff";
    ctx.font = "900 72px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("A R C A D E V E R S E", W / 2, 92);

    // Subtitle
    ctx.shadowColor = "#00e5ff";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#67e8f9";
    ctx.font = "700 22px monospace";
    ctx.fillText("ORBITAL DECK 01 // 8 MACHINES ONLINE", W / 2, 162);
    ctx.shadowBlur = 0;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createAirlockAccessPanelTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 320;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#060b18";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, W - 16, H - 16);

    ctx.fillStyle = "rgba(0, 229, 255, 0.14)";
    ctx.fillRect(16, 18, W - 32, 34);

    ctx.textAlign = "center";
    ctx.fillStyle = "#e0f2fe";
    ctx.font = "bold 18px monospace";
    ctx.fillText("AIRLOCK CTRL", W / 2, 41);

    // Biometric / keycard reticle box
    ctx.strokeStyle = "rgba(0, 229, 255, 0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 74, W - 84, 118);

    ctx.strokeStyle = "#ff4fa3";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W / 2, 133, 30, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(W / 2 - 14, 131, 28, 4);
    ctx.fillRect(W / 2 - 2, 119, 4, 28);

    // Telemetry bars
    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(32, 218, 128, 10);
    ctx.fillStyle = "#ff4fa3";
    ctx.fillRect(32, 238, 92, 10);
    ctx.fillStyle = "rgba(0, 229, 255, 0.5)";
    ctx.fillRect(32, 258, 168, 8);

    ctx.fillStyle = "#7dd3fc";
    ctx.font = "bold 14px monospace";
    ctx.fillText("DECK 01 SEALED", W / 2, 294);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

const PARTICLE_COUNT_BY_QUALITY: Record<VisualQuality, number> = {
  low: 25,
  medium: 80,
  high: 160,
};

const CEILING_FIXTURE_Z = [1.6, -1.6, -4.8] as const;
const CEILING_ARCH_Z = [3.4, 0.0, -3.2, -6.2] as const;
const SIDE_CABINET_Z = SIDE_WALL_Z_SLOTS;
const VENT_Z = [4.8, -7.2] as const;
const GUIDE_LED_Z = Array.from({ length: 12 }, (_, idx) => 4.2 - idx * 1.05);

export function CorridorEnvironment({
  visualQuality,
  reducedMotion,
}: CorridorEnvironmentProps) {
  const dustPointsRef = useRef<THREE.Points>(null);
  const guideLedMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const junctionLedRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const ribLedRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const accessStatusRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);

  const textures = useMemo(() => {
    const floor = createOrbitalDeckFloorTextures();
    const wall = createWallBulkheadTextures();
    const posters = createPosterTextures();
    const airlockDoorLeft = createAirlockDoorLeafTextures("left");
    const airlockDoorRight = createAirlockDoorLeafTextures("right");
    return {
      floorMap: floor.map,
      floorRough: floor.roughnessMap,
      floorBump: floor.bumpMap,
      ceilingMap: createCeilingHullTexture(),
      wallMap: wall.map,
      wallRough: wall.roughnessMap,
      wallBump: wall.bumpMap,
      haze: createSoftHazeTexture(),
      lightPool: createRadialLightPoolTexture(),
      airlockDoorLeftMap: airlockDoorLeft.map,
      airlockDoorLeftBump: airlockDoorLeft.bumpMap,
      airlockDoorRightMap: airlockDoorRight.map,
      airlockDoorRightBump: airlockDoorRight.bumpMap,
      airlockHeader: createAirlockHeaderTexture(),
      airlockPanel: createAirlockAccessPanelTexture(),
      posters,
    };
  }, []);

  useEffect(() => {
    return () => {
      textures.floorMap.dispose();
      textures.floorRough.dispose();
      textures.floorBump.dispose();
      textures.ceilingMap.dispose();
      textures.wallMap.dispose();
      textures.wallRough.dispose();
      textures.wallBump.dispose();
      textures.haze.dispose();
      textures.lightPool.dispose();
      textures.airlockDoorLeftMap.dispose();
      textures.airlockDoorLeftBump.dispose();
      textures.airlockDoorRightMap.dispose();
      textures.airlockDoorRightBump.dispose();
      textures.airlockHeader.dispose();
      textures.airlockPanel.dispose();
      textures.posters.dispose();
    };
  }, [textures]);

  const particleCount = PARTICLE_COUNT_BY_QUALITY[visualQuality];
  const { dustGeometry, dustSeeds } = useMemo(() => {
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const seeds = new Float32Array(particleCount);
    const rand = createSeededRandom(90914 + particleCount);

    const ice = new THREE.Color("#dbeafe");
    const cyan = new THREE.Color("#67e8f9");
    const rose = new THREE.Color("#f9a8d4");

    for (let i = 0; i < particleCount; i++) {
      const px = (rand() - 0.5) * 5.8;
      positions[i * 3] = px;
      positions[i * 3 + 1] = 0.35 + rand() * 3.7;
      positions[i * 3 + 2] = -7.2 + rand() * 12.6;
      seeds[i] = rand() * Math.PI * 2;

      const col =
        px < -0.6
          ? rand() > 0.35
            ? cyan
            : ice
          : px > 0.6
            ? rand() > 0.35
              ? rose
              : ice
            : ice;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return { dustGeometry: geometry, dustSeeds: seeds };
  }, [particleCount]);

  useEffect(() => {
    return () => {
      dustGeometry.dispose();
    };
  }, [dustGeometry]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (!reducedMotion && dustPointsRef.current) {
      const attr = dustPointsRef.current.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + delta * 0.08;
        if (y > 4.15) y = 0.25;
        const x = attr.getX(i) + Math.sin(t * 0.7 + dustSeeds[i]) * delta * 0.035;
        attr.setY(i, y);
        attr.setX(i, x);
      }
      attr.needsUpdate = true;
    }

    for (let i = 0; i < GUIDE_LED_Z.length; i++) {
      const mat = guideLedMatRefs.current[i];
      if (!mat) continue;
      mat.opacity = reducedMotion
        ? 0.36
        : 0.2 + 0.36 * (0.5 + 0.5 * Math.sin(t * 1.5 - i * 0.55));
    }

    for (let i = 0; i < junctionLedRefs.current.length; i++) {
      const mat = junctionLedRefs.current[i];
      if (!mat) continue;
      mat.opacity = reducedMotion
        ? 0.75
        : Math.sin(t * 2.2 + i * 1.3) > -0.2
          ? 0.9
          : 0.2;
    }

    for (let i = 0; i < ribLedRefs.current.length; i++) {
      const mat = ribLedRefs.current[i];
      if (!mat) continue;
      mat.opacity = reducedMotion
        ? 0.6
        : Math.sin(t * 1.4 + i * 1.7) > 0.1
          ? 0.85
          : 0.15;
    }

    for (let i = 0; i < accessStatusRefs.current.length; i++) {
      const mat = accessStatusRefs.current[i];
      if (!mat) continue;
      mat.opacity = reducedMotion
        ? 0.85
        : 0.52 + 0.48 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.1));
    }
  });

  const roomWidth = CORRIDOR_BOUNDS.roomHalfWidth * 2; // 7.6
  const roomDepth = CORRIDOR_BOUNDS.roomMaxZ - CORRIDOR_BOUNDS.roomMinZ; // 15.5
  const centerZ = (CORRIDOR_BOUNDS.roomMaxZ + CORRIDOR_BOUNDS.roomMinZ) / 2; // -0.95
  const height = CORRIDOR_BOUNDS.roomHeight; // 4.4

  return (
    <group>
      {/* ==================== ORBITAL DECK FLOOR (SOFTENED CENTER GLARE) ==================== */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, centerZ]}
        receiveShadow
      >
        <planeGeometry args={[roomWidth, roomDepth]} />
        {visualQuality === "low" ? (
          <meshStandardMaterial
            map={textures.floorMap}
            roughnessMap={textures.floorRough}
            bumpMap={textures.floorBump}
            bumpScale={0.016}
            color="#202536"
            roughness={0.64}
            metalness={0.3}
          />
        ) : (
          <MeshReflectorMaterial
            map={textures.floorMap}
            roughnessMap={textures.floorRough}
            bumpMap={textures.floorBump}
            bumpScale={0.016}
            blur={[440, 180]}
            resolution={visualQuality === "high" ? 512 : 256}
            mixBlur={3.4}
            mixStrength={0.92}
            roughness={0.64}
            depthScale={0.35}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#202536"
            metalness={0.3}
            mirror={0.46}
          />
        )}
      </mesh>

      {/* Low-Profile Recessed Brushed-Metal Cable Channels + Subtle Deck Pinpoint LEDs */}
      {[-1.75, 1.75].map((rx) => (
        <mesh key={rx} position={[rx, 0.006, -1.5]} receiveShadow>
          <boxGeometry args={[0.08, 0.012, 12.2]} />
          <meshStandardMaterial color="#2a3144" roughness={0.38} metalness={0.76} />
        </mesh>
      ))}
      {GUIDE_LED_Z.map((gz, idx) => (
        <group key={gz}>
          <mesh position={[-1.75, 0.013, gz]}>
            <boxGeometry args={[0.016, 0.004, 0.055]} />
            <meshBasicMaterial
              ref={(el) => {
                guideLedMatRefs.current[idx] = el;
              }}
              color="#bae6fd"
              transparent
              opacity={0.32}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[1.75, 0.013, gz]}>
            <boxGeometry args={[0.016, 0.004, 0.055]} />
            <meshBasicMaterial
              color="#cbd5e1"
              transparent
              opacity={0.28}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Matte Dark Anti-Fatigue Floor Mats in Front of Side Cabinets */}
      {SIDE_CABINET_Z.map((cz) =>
        [-1, 1].map((side) => (
          <mesh
            key={`mat-${cz}-${side}`}
            position={[side * 2.15, 0.005, cz]}
            receiveShadow
          >
            <boxGeometry args={[0.72, 0.01, 1.05]} />
            <meshStandardMaterial color="#10131c" roughness={0.94} metalness={0.05} />
          </mesh>
        ))
      )}

      {/* ==================== CLEAN ARCHITECTURAL WALL PANELS (NO VERTICAL RODS OR UPPER PIPES) ==================== */}
      <mesh
        position={[-CORRIDOR_BOUNDS.roomHalfWidth, height / 2, centerZ]}
        rotation={[0, Math.PI / 2, 0]}
        receiveShadow
      >
        <planeGeometry args={[roomDepth, height]} />
        <meshStandardMaterial
          map={textures.wallMap}
          roughnessMap={textures.wallRough}
          bumpMap={textures.wallBump}
          bumpScale={0.04}
          roughness={0.86}
          metalness={0.12}
        />
      </mesh>
      <mesh
        position={[CORRIDOR_BOUNDS.roomHalfWidth, height / 2, centerZ]}
        rotation={[0, -Math.PI / 2, 0]}
        receiveShadow
      >
        <planeGeometry args={[roomDepth, height]} />
        <meshStandardMaterial
          map={textures.wallMap}
          roughnessMap={textures.wallRough}
          bumpMap={textures.wallBump}
          bumpScale={0.04}
          roughness={0.86}
          metalness={0.12}
        />
      </mesh>

      {/* ==================== CYBERPUNK ORBITAL AIRLOCK ENTRANCE (Z = +6.8) ==================== */}
      <group position={[0, 0, CORRIDOR_BOUNDS.roomMaxZ]} rotation={[0, Math.PI, 0]}>
        {/* Lightweight entrance key light casting depth onto bulkhead pillars, doors & front floor tiles */}
        <pointLight
          position={[0, 3.05, 0.85]}
          color="#00d8ff"
          intensity={1.8}
          distance={9}
          decay={2}
          castShadow={false}
        />

        {/* Back Seal Plate */}
        <mesh position={[0, height / 2, 0.01]} receiveShadow>
          <planeGeometry args={[roomWidth, height]} />
          <meshStandardMaterial color="#080b15" roughness={0.7} metalness={0.45} />
        </mesh>

        {/* Outer Flanking Layered Dark-Slate Bulkhead Wings */}
        {([-1, 1] as const).map((side) => (
          <group key={`wing-${side}`}>
            <mesh position={[side * 2.85, height / 2, 0.11]} receiveShadow>
              <boxGeometry args={[1.88, height - 0.02, 0.2]} />
              <meshStandardMaterial
                map={textures.wallMap}
                roughnessMap={textures.wallRough}
                bumpMap={textures.wallBump}
                bumpScale={0.03}
                color="#0e1120"
                roughness={0.55}
                metalness={0.65}
              />
            </mesh>
            {[0.46, 1.72, 3.12].map((ry) => (
              <mesh key={ry} position={[side * 2.85, ry, 0.22]} receiveShadow>
                <boxGeometry args={[1.84, 0.09, 0.04]} />
                <meshStandardMaterial color="#151b30" roughness={0.48} metalness={0.72} />
              </mesh>
            ))}
            <mesh position={[side * 2.85, 0.16, 0.22]} receiveShadow>
              <boxGeometry args={[1.88, 0.32, 0.06]} />
              <meshStandardMaterial color="#1b202e" roughness={0.62} metalness={0.48} />
            </mesh>
          </group>
        ))}

        {/* Angled Vertical Bulkhead Pillars + Flanking Access Panels */}
        {([-1, 1] as const).map((side, sideIdx) => (
          <group
            key={`pillar-${side}`}
            position={[side * 1.78, 2.18, 0.23]}
            rotation={[0, -side * 0.26, 0]}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.64, 4.36, 0.34]} />
              <meshStandardMaterial color="#0e1120" roughness={0.55} metalness={0.65} />
            </mesh>
            {/* Front vertical armor spine */}
            <mesh position={[0, 0, 0.18]} receiveShadow>
              <boxGeometry args={[0.16, 4.18, 0.05]} />
              <meshStandardMaterial color="#171e34" roughness={0.42} metalness={0.76} />
            </mesh>
            {/* Pillar base plinth */}
            <mesh position={[0, -2.01, 0.02]} receiveShadow>
              <boxGeometry args={[0.72, 0.34, 0.4]} />
              <meshStandardMaterial color="#14192a" roughness={0.55} metalness={0.65} />
            </mesh>

            {/* Compact Wall-Mounted Terminal / Keycard Access Panel */}
            <group position={[0, -0.78, 0.215]}>
              <mesh>
                <boxGeometry args={[0.32, 0.48, 0.055]} />
                <meshStandardMaterial color="#14192b" roughness={0.42} metalness={0.75} />
              </mesh>
              <mesh position={[0, 0.055, 0.03]}>
                <planeGeometry args={[0.24, 0.29]} />
                <meshStandardMaterial
                  map={textures.airlockPanel}
                  emissiveMap={textures.airlockPanel}
                  emissive="#ffffff"
                  emissiveIntensity={1.1}
                  roughness={0.25}
                  metalness={0.1}
                  toneMapped={false}
                />
              </mesh>
              {/* Keycard slot */}
              <mesh position={[-0.04, -0.14, 0.03]}>
                <boxGeometry args={[0.14, 0.022, 0.016]} />
                <meshStandardMaterial color="#060811" roughness={0.8} metalness={0.3} />
              </mesh>
              {/* Emissive status bars in #00E5FF and #FF4FA3 */}
              <mesh position={[0.075, -0.125, 0.032]}>
                <boxGeometry args={[0.06, 0.014, 0.01]} />
                <meshBasicMaterial
                  ref={(el) => {
                    accessStatusRefs.current[sideIdx * 2] = el;
                  }}
                  color="#00E5FF"
                  transparent
                  opacity={0.9}
                  toneMapped={false}
                />
              </mesh>
              <mesh position={[0.075, -0.155, 0.032]}>
                <boxGeometry args={[0.06, 0.014, 0.01]} />
                <meshBasicMaterial
                  ref={(el) => {
                    accessStatusRefs.current[sideIdx * 2 + 1] = el;
                  }}
                  color="#FF4FA3"
                  transparent
                  opacity={0.85}
                  toneMapped={false}
                />
              </mesh>
            </group>
          </group>
        ))}

        {/* Recessed Central Double-Door Bay Lining, Seam Void & Threshold Sill */}
        <mesh position={[0, 1.56, 0.025]}>
          <planeGeometry args={[2.86, 3.12]} />
          <meshStandardMaterial color="#04060c" roughness={0.9} metalness={0.2} />
        </mesh>
        {([-1, 1] as const).map((side) => (
          <mesh key={`jamb-${side}`} position={[side * 1.39, 1.56, 0.14]} receiveShadow>
            <boxGeometry args={[0.1, 3.12, 0.24]} />
            <meshStandardMaterial color="#0e1120" roughness={0.55} metalness={0.65} />
          </mesh>
        ))}
        <mesh position={[0, 3.06, 0.14]} receiveShadow>
          <boxGeometry args={[2.88, 0.12, 0.26]} />
          <meshStandardMaterial color="#0e1120" roughness={0.55} metalness={0.65} />
        </mesh>
        {/* Chamfered upper bay gussets */}
        {([-1, 1] as const).map((side) => (
          <mesh
            key={`gusset-${side}`}
            position={[side * 1.24, 2.82, 0.16]}
            rotation={[0, 0, side * (Math.PI / 4)]}
          >
            <boxGeometry args={[0.42, 0.42, 0.22]} />
            <meshStandardMaterial color="#0e1120" roughness={0.55} metalness={0.65} />
          </mesh>
        ))}

        {/* Threshold sill plate + subtle floor lip */}
        <mesh position={[0, 0.022, 0.19]} receiveShadow>
          <boxGeometry args={[2.96, 0.044, 0.34]} />
          <meshStandardMaterial color="#181f33" roughness={0.46} metalness={0.72} />
        </mesh>
        <mesh position={[0, 0.011, 0.39]} receiveShadow>
          <boxGeometry args={[2.88, 0.022, 0.1]} />
          <meshStandardMaterial color="#121728" roughness={0.52} metalness={0.66} />
        </mesh>
        <mesh position={[0, 0.045, 0.27]}>
          <boxGeometry args={[2.54, 0.004, 0.024]} />
          <meshStandardMaterial
            color="#00e5ff"
            emissive="#00e5ff"
            emissiveIntensity={1.35}
            toneMapped={false}
          />
        </mesh>

        {/* Twin Bevelled Sci-Fi Blast Doors with Crisp Vertical Center Seam */}
        {([-1, 1] as const).map((side) => {
          const isLeft = side < 0;
          return (
            <group key={`door-${side}`} position={[side * 0.665, 1.53, 0.08]}>
              <mesh receiveShadow>
                <boxGeometry args={[1.31, 2.94, 0.075]} />
                <meshStandardMaterial
                  map={isLeft ? textures.airlockDoorLeftMap : textures.airlockDoorRightMap}
                  bumpMap={isLeft ? textures.airlockDoorLeftBump : textures.airlockDoorRightBump}
                  bumpScale={0.026}
                  roughness={0.52}
                  metalness={0.66}
                />
              </mesh>
              {/* Raised bevelled upper & lower door armor plates */}
              <mesh position={[0, 0.72, 0.044]} receiveShadow>
                <boxGeometry args={[1.04, 0.94, 0.026]} />
                <meshStandardMaterial color="#12172b" roughness={0.5} metalness={0.68} />
              </mesh>
              <mesh position={[0, -0.74, 0.044]} receiveShadow>
                <boxGeometry args={[1.04, 0.92, 0.026]} />
                <meshStandardMaterial color="#12172b" roughness={0.5} metalness={0.68} />
              </mesh>
              {/* Interlocking center-seam mechanical seal latch */}
              <mesh position={[-side * 0.51, 0.02, 0.048]} receiveShadow>
                <boxGeometry args={[0.22, 0.34, 0.038]} />
                <meshStandardMaterial color="#1e2742" roughness={0.38} metalness={0.78} />
              </mesh>
              <mesh position={[-side * 0.55, 0.02, 0.07]}>
                <boxGeometry args={[0.028, 0.14, 0.01]} />
                <meshStandardMaterial
                  color="#00e5ff"
                  emissive="#00e5ff"
                  emissiveIntensity={1.6}
                  toneMapped={false}
                />
              </mesh>
            </group>
          );
        })}

        {/* Glowing Cyan / Violet Neon Arch Framing the Recessed Doorway */}
        <group>
          {/* Outer Cyan Octagonal Arch */}
          <mesh position={[-1.41, 1.32, 0.265]}>
            <boxGeometry args={[0.036, 2.54, 0.036]} />
            <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          <mesh position={[1.41, 1.32, 0.265]}>
            <boxGeometry args={[0.036, 2.54, 0.036]} />
            <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          <mesh position={[-1.23, 2.75, 0.265]} rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[0.036, 0.52, 0.036]} />
            <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          <mesh position={[1.23, 2.75, 0.265]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.036, 0.52, 0.036]} />
            <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          <mesh position={[0, 2.93, 0.265]}>
            <boxGeometry args={[2.16, 0.036, 0.036]} />
            <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>

          {/* Inner Violet Accent Arch */}
          <mesh position={[-1.34, 1.3, 0.245]}>
            <boxGeometry args={[0.022, 2.48, 0.022]} />
            <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          <mesh position={[1.34, 1.3, 0.245]}>
            <boxGeometry args={[0.022, 2.48, 0.022]} />
            <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          <mesh position={[-1.175, 2.69, 0.245]} rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[0.022, 0.48, 0.022]} />
            <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          <mesh position={[1.175, 2.69, 0.245]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.022, 0.48, 0.022]} />
            <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
          <mesh position={[0, 2.86, 0.245]}>
            <boxGeometry args={[2.04, 0.022, 0.022]} />
            <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
        </group>

        {/* Upper Bulkhead Lintel + Backlit Overhead Entrance Header Sign */}
        <mesh position={[0, 3.74, 0.22]} receiveShadow>
          <boxGeometry args={[3.28, 1.28, 0.26]} />
          <meshStandardMaterial color="#0e1120" roughness={0.55} metalness={0.65} />
        </mesh>
        <mesh position={[0, 4.3, 0.28]} receiveShadow>
          <boxGeometry args={[3.42, 0.18, 0.34]} />
          <meshStandardMaterial color="#151b30" roughness={0.46} metalness={0.72} />
        </mesh>

        {/* Backlit Entrance Header Sign Box */}
        <group position={[0, 3.44, 0.38]}>
          <mesh castShadow>
            <boxGeometry args={[2.78, 0.56, 0.1]} />
            <meshStandardMaterial color="#0b0f1d" roughness={0.42} metalness={0.76} />
          </mesh>
          <mesh position={[0, 0.285, 0.02]}>
            <boxGeometry args={[2.74, 0.014, 0.016]} />
            <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.285, 0.02]}>
            <boxGeometry args={[2.74, 0.014, 0.016]} />
            <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={1.5} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.053]}>
            <planeGeometry args={[2.64, 0.46]} />
            <meshStandardMaterial
              map={textures.airlockHeader}
              emissiveMap={textures.airlockHeader}
              emissive="#ffffff"
              emissiveIntensity={1.15}
              roughness={0.25}
              metalness={0.1}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>

      {/* Subtle Baseboard Protective Kickplate (Y: 0 to 0.32) */}
      <mesh
        position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.035, 0.16, centerZ]}
        receiveShadow
      >
        <boxGeometry args={[0.07, 0.32, roomDepth]} />
        <meshStandardMaterial color="#1b202e" roughness={0.62} metalness={0.48} />
      </mesh>
      <mesh
        position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.035, 0.16, centerZ]}
        receiveShadow
      >
        <boxGeometry args={[0.07, 0.32, roomDepth]} />
        <meshStandardMaterial color="#1b202e" roughness={0.62} metalness={0.48} />
      </mesh>

      {/* Recessed Dark Louvered Floor Vents */}
      {VENT_Z.map((vz) =>
        [-1, 1].map((side) => (
          <group
            key={`${vz}-${side}`}
            position={[side * (CORRIDOR_BOUNDS.roomHalfWidth - 0.055), 0.18, vz]}
            rotation={[0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            <mesh>
              <boxGeometry args={[0.74, 0.24, 0.035]} />
              <meshStandardMaterial color="#0d1018" roughness={0.7} metalness={0.4} />
            </mesh>
            {[-0.06, 0, 0.06].map((ly) => (
              <mesh key={ly} position={[0, ly, 0.014]} rotation={[0.35, 0, 0]}>
                <boxGeometry args={[0.66, 0.02, 0.02]} />
                <meshStandardMaterial color="#181d2b" roughness={0.5} metalness={0.65} />
              </mesh>
            ))}
          </group>
        ))
      )}

      {/* Power Junction Boxes + Blinking Status LEDs + Floor Power Cables Behind Cabinets */}
      {SIDE_CABINET_Z.map((cz, idx) =>
        [-1, 1].map((side) => {
          const ledIdx = idx * 2 + (side > 0 ? 1 : 0);
          const wallX = side * (CORRIDOR_BOUNDS.roomHalfWidth - 0.055);
          const cabRearX = side * 3.5;
          return (
            <group key={`${cz}-${side}`}>
              <mesh position={[wallX, 0.48, cz + 0.42]}>
                <boxGeometry args={[0.07, 0.2, 0.16]} />
                <meshStandardMaterial color="#1e2434" roughness={0.5} metalness={0.6} />
              </mesh>
              <mesh position={[wallX - side * 0.038, 0.52, cz + 0.42]}>
                <boxGeometry args={[0.01, 0.018, 0.018]} />
                <meshBasicMaterial
                  ref={(el) => {
                    junctionLedRefs.current[ledIdx] = el;
                  }}
                  color={ledIdx % 3 === 0 ? "#22c55e" : ledIdx % 3 === 1 ? "#38bdf8" : "#f59e0b"}
                  transparent
                  opacity={0.85}
                  toneMapped={false}
                />
              </mesh>
              <mesh position={[(wallX + cabRearX) / 2, 0.012, cz + 0.36]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.012, 0.012, 0.42, 8]} />
                <meshStandardMaterial color="#0b0d14" roughness={0.75} metalness={0.25} />
              </mesh>
            </group>
          );
        })
      )}

      {/* ==================== DEEP ARCHITECTURAL ORBITAL CEILING (Y = 4.4) ==================== */}
      <mesh
        position={[0, height, centerZ]}
        rotation={[Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[roomWidth, roomDepth]} />
        <meshStandardMaterial
          map={textures.ceilingMap}
          color="#0d1018"
          roughness={0.92}
          metalness={0.15}
        />
      </mesh>

      {/* Transverse Ceiling Bulkhead Beams (No wall pillars dropping down) */}
      {CEILING_ARCH_Z.map((z, idx) => (
        <group key={z} position={[0, height - 0.14, z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[roomWidth - 0.04, 0.28, 0.26]} />
            <meshStandardMaterial color="#283044" roughness={0.36} metalness={0.78} />
          </mesh>
          <mesh position={[-2.4, -0.15, 0]}>
            <boxGeometry args={[0.035, 0.01, 0.035]} />
            <meshBasicMaterial
              ref={(el) => {
                ribLedRefs.current[idx * 2] = el;
              }}
              color="#38bdf8"
              transparent
              opacity={0.75}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[2.4, -0.15, 0]}>
            <boxGeometry args={[0.035, 0.01, 0.035]} />
            <meshBasicMaterial
              ref={(el) => {
                ribLedRefs.current[idx * 2 + 1] = el;
              }}
              color="#f472b6"
              transparent
              opacity={0.75}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Longitudinal Gunmetal Ceiling Rails + Overhead Conduit Pipes */}
      <mesh position={[-1.55, height - 0.1, centerZ]} receiveShadow>
        <boxGeometry args={[0.16, 0.2, roomDepth]} />
        <meshStandardMaterial color="#21283a" roughness={0.42} metalness={0.72} />
      </mesh>
      <mesh position={[1.55, height - 0.1, centerZ]} receiveShadow>
        <boxGeometry args={[0.16, 0.2, roomDepth]} />
        <meshStandardMaterial color="#21283a" roughness={0.42} metalness={0.72} />
      </mesh>
      {[-1.15, 1.15].map((cx) => (
        <mesh key={cx} position={[cx, height - 0.08, centerZ]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.026, 0.026, roomDepth - 0.4, 12]} />
          <meshStandardMaterial color="#1f2536" roughness={0.55} metalness={0.65} />
        </mesh>
      ))}

      {/* Recessed Acoustic Baffle Slats */}
      {[-4.7, -1.6, 1.7].map((bz) => (
        <group key={bz} position={[0, height - 0.035, bz]}>
          {[-2.4, -2.1, -1.8, 1.8, 2.1, 2.4].map((sx) => (
            <mesh key={sx} position={[sx, 0, 0]}>
              <boxGeometry args={[0.06, 0.04, 2.2]} />
              <meshStandardMaterial color="#121622" roughness={0.85} metalness={0.2} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Subtle Recessed Side Ceiling Cove Glow */}
      <mesh position={[-CORRIDOR_BOUNDS.roomHalfWidth + 0.05, height - 0.05, centerZ]}>
        <boxGeometry args={[0.03, 0.02, roomDepth - 0.6]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.35}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[CORRIDOR_BOUNDS.roomHalfWidth - 0.05, height - 0.05, centerZ]}>
        <boxGeometry args={[0.03, 0.02, roomDepth - 0.6]} />
        <meshBasicMaterial
          color="#e879f9"
          transparent
          opacity={0.35}
          toneMapped={false}
        />
      </mesh>

      {/* 3 Louvered Recessed Ceiling Light Fixtures */}
      {CEILING_FIXTURE_Z.map((z) => (
        <group key={z} position={[0, height - 0.1, z]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[2.3, 0.12, 0.4]} />
            <meshStandardMaterial color="#1c2233" roughness={0.44} metalness={0.72} />
          </mesh>
          <mesh position={[0, -0.015, 0]}>
            <boxGeometry args={[2.12, 0.015, 0.24]} />
            <meshBasicMaterial color="#dce8f7" toneMapped={false} />
          </mesh>
          {[-0.85, -0.51, -0.17, 0.17, 0.51, 0.85].map((lx) => (
            <mesh key={lx} position={[lx, -0.035, 0]}>
              <boxGeometry args={[0.024, 0.045, 0.28]} />
              <meshStandardMaterial color="#141824" roughness={0.8} metalness={0.35} />
            </mesh>
          ))}
          <mesh position={[0, -0.03, 0.14]}>
            <boxGeometry args={[2.24, 0.05, 0.025]} />
            <meshStandardMaterial color="#252d42" roughness={0.45} metalness={0.7} />
          </mesh>
          <mesh position={[0, -0.03, -0.14]}>
            <boxGeometry args={[2.24, 0.05, 0.025]} />
            <meshStandardMaterial color="#252d42" roughness={0.45} metalness={0.7} />
          </mesh>

          <mesh position={[0, -1.05, 0]}>
            <cylinderGeometry args={[1.05, 1.75, 2.0, 24, 1, true]} />
            <meshBasicMaterial
              map={textures.haze}
              transparent
              opacity={0.032}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Subtle Suspended Hall Sign High Above Observation Window (Y = 4.02, Z = -6.8) */}
      <group position={[0, 4.02, -6.8]}>
        <mesh position={[-1.4, 0.2, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.4, 8]} />
          <meshStandardMaterial color="#283044" roughness={0.36} metalness={0.78} />
        </mesh>
        <mesh position={[1.4, 0.2, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.4, 8]} />
          <meshStandardMaterial color="#283044" roughness={0.36} metalness={0.78} />
        </mesh>
        <mesh castShadow>
          <boxGeometry args={[3.15, 0.3, 0.05]} />
          <meshStandardMaterial color="#181c29" roughness={0.4} metalness={0.76} />
        </mesh>
        <mesh position={[0, 0, 0.028]}>
          <planeGeometry args={[3.04, 0.24]} />
          <meshBasicMaterial map={textures.posters.hallSign} toneMapped={false} />
        </mesh>
      </group>

      {/* Drifting Illuminated Dust Motes */}
      <points ref={dustPointsRef} geometry={dustGeometry}>
        <pointsMaterial
          map={textures.lightPool}
          size={0.03}
          vertexColors
          transparent
          opacity={0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
          toneMapped={false}
        />
      </points>
    </group>
  );
}
