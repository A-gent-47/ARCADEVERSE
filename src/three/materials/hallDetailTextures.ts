import * as THREE from "three";

export interface PosterTextureSet {
  highScore: THREE.CanvasTexture;
  insertCoin: THREE.CanvasTexture;
  sector01: THREE.CanvasTexture;
  era1986: THREE.CanvasTexture;
  hallSign: THREE.CanvasTexture;
  reticle: THREE.CanvasTexture;
  dispose: () => void;
}

export interface TickerTextureHandle {
  texture: THREE.CanvasTexture;
  update: (elapsedTime: number) => void;
  dispose: () => void;
}

function drawPosterFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accentA: string,
  accentB: string
) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#0b1024");
  bg.addColorStop(0.5, "#151936");
  bg.addColorStop(1, "#090c1c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle retro grid
  ctx.strokeStyle = "rgba(125, 211, 252, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = accentA;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = accentB;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, w - 48, h - 48);
}

function createHighScorePoster(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    drawPosterFrame(ctx, 512, 640, "#38bdf8", "#f472b6");

    // Retro synth horizon grid at bottom
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 6; i++) {
      const y = 440 + i * 28;
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(476, y);
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 22px monospace";
    ctx.fillText("ORBITAL LEADERBOARD", 256, 86);

    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#f8fafc";
    ctx.font = "900 62px sans-serif";
    ctx.fillText("HIGH", 256, 168);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText("SCORE", 256, 232);
    ctx.shadowBlur = 0;

    // Score table rows
    const rows = [
      ["01", "ACE_01", "99,400"],
      ["02", "NOVA_X", "84,250"],
      ["03", "CYBER9", "71,800"],
    ];
    ctx.font = "bold 22px monospace";
    rows.forEach(([rank, name, score], idx) => {
      const y = 310 + idx * 42;
      ctx.fillStyle = idx === 0 ? "#fbbf24" : "#94a3b8";
      ctx.textAlign = "left";
      ctx.fillText(`${rank}  ${name}`, 78, y);
      ctx.textAlign = "right";
      ctx.fillStyle = idx === 0 ? "#38bdf8" : "#cbd5e1";
      ctx.fillText(score, 434, y);
    });

    ctx.textAlign = "center";
    ctx.fillStyle = "#f472b6";
    ctx.font = "bold 18px monospace";
    ctx.fillText("ALL SYSTEMS NOMINAL", 256, 580);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createInsertCoinPoster(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    drawPosterFrame(ctx, 512, 640, "#f472b6", "#fbbf24");

    // Radiant coin emblem
    const glow = ctx.createRadialGradient(256, 250, 12, 256, 250, 145);
    glow.addColorStop(0, "rgba(251, 191, 36, 0.42)");
    glow.addColorStop(0.6, "rgba(244, 114, 182, 0.16)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(64, 90, 384, 320);

    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 250, 88, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 250, 70, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#fbbf24";
    ctx.font = "900 44px monospace";
    ctx.fillText("25¢", 256, 265);

    ctx.shadowColor = "#f472b6";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 54px sans-serif";
    ctx.fillText("INSERT", 256, 420);
    ctx.fillStyle = "#f472b6";
    ctx.fillText("COIN", 256, 482);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 18px monospace";
    ctx.fillText("PLAYER 1 OR PLAYER 2", 256, 565);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSector01Poster(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    drawPosterFrame(ctx, 512, 640, "#38bdf8", "#818cf8");

    // Orbital ring diagram
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(256, 250, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(256, 250, 148, 46, -0.35, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#7dd3fc";
    ctx.beginPath();
    ctx.arc(256, 250, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 20px monospace";
    ctx.fillText("OBSERVATION DECK", 256, 84);

    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#f8fafc";
    ctx.font = "900 40px sans-serif";
    ctx.fillText("SECTOR 01", 256, 444);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 26px monospace";
    ctx.fillText("// ARCADEVERSE", 256, 492);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#64748b";
    ctx.font = "bold 16px monospace";
    ctx.fillText("DECK 04 • 08 ACTIVE BAYS", 256, 568);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEra1986Poster(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    drawPosterFrame(ctx, 512, 640, "#e879f9", "#38bdf8");

    // Synth sun sliced horizon
    const sunGrad = ctx.createLinearGradient(0, 120, 0, 310);
    sunGrad.addColorStop(0, "#fbbf24");
    sunGrad.addColorStop(0.5, "#f472b6");
    sunGrad.addColorStop(1, "#a855f7");
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(256, 220, 96, 0, Math.PI * 2);
    ctx.fill();

    // Horizontal slices through lower half of sun
    ctx.fillStyle = "#111630";
    for (const sy of [235, 255, 274, 292]) {
      ctx.fillRect(140, sy, 232, 7);
    }

    ctx.textAlign = "center";
    ctx.shadowColor = "#e879f9";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 54px monospace";
    ctx.fillText("1986 → 2026", 256, 426);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 22px monospace";
    ctx.fillText("TIMELESS CLASSICS", 256, 488);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 18px monospace";
    ctx.fillText("REIMAGINED IN ORBIT", 256, 526);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHallSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#121626";
    ctx.fillRect(0, 0, 1024, 128);

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 1008, 112);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#7dd3fc";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#e2f1ff";
    ctx.font = "bold 38px monospace";
    ctx.fillText("ARCADEVERSE  //  OBSERVATION DECK", 512, 64);
    ctx.shadowBlur = 0;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCornerReticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(186, 224, 255, 0.36)";
    ctx.lineWidth = 3;

    // Top-left bracket
    ctx.beginPath();
    ctx.moveTo(18, 64);
    ctx.lineTo(18, 18);
    ctx.lineTo(64, 18);
    ctx.stroke();

    // Top-right bracket
    ctx.beginPath();
    ctx.moveTo(192, 18);
    ctx.lineTo(238, 18);
    ctx.lineTo(238, 64);
    ctx.stroke();

    // Bottom-left bracket
    ctx.beginPath();
    ctx.moveTo(18, 192);
    ctx.lineTo(18, 238);
    ctx.lineTo(64, 238);
    ctx.stroke();

    // Bottom-right bracket
    ctx.beginPath();
    ctx.moveTo(192, 238);
    ctx.lineTo(238, 238);
    ctx.lineTo(238, 192);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPosterTextures(): PosterTextureSet {
  const highScore = createHighScorePoster();
  const insertCoin = createInsertCoinPoster();
  const sector01 = createSector01Poster();
  const era1986 = createEra1986Poster();
  const hallSign = createHallSignTexture();
  const reticle = createCornerReticleTexture();

  return {
    highScore,
    insertCoin,
    sector01,
    era1986,
    hallSign,
    reticle,
    dispose: () => {
      highScore.dispose();
      insertCoin.dispose();
      sector01.dispose();
      era1986.dispose();
      hallSign.dispose();
      reticle.dispose();
    },
  };
}

export function createTickerTexture(): TickerTextureHandle {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const message =
    "ARCADEVERSE ORBITAL HALL // 08 CABINETS ONLINE // SYSTEM NOMINAL // WALK TO ANY MACHINE & PRESS E TO INSPECT // ";

  const update = (elapsedTime: number) => {
    if (!ctx) return;

    ctx.fillStyle = "#0b0f1e";
    ctx.fillRect(0, 0, 1024, 96);

    ctx.strokeStyle = "#26324d";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 1020, 92);

    // Clip scrolling text region on left (0..780)
    ctx.save();
    ctx.beginPath();
    ctx.rect(14, 8, 760, 80);
    ctx.clip();

    ctx.font = "bold 28px monospace";
    ctx.textBaseline = "middle";
    const textWidth = ctx.measureText(message).width;
    const offset = (elapsedTime * 55) % textWidth;

    ctx.fillStyle = "#38bdf8";
    ctx.fillText(message, 16 - offset, 48);
    ctx.fillText(message, 16 - offset + textWidth, 48);
    ctx.restore();

    // Divider
    ctx.fillStyle = "#26324d";
    ctx.fillRect(784, 14, 2, 68);

    // Animated audio-spectrum bars on right (796..1006)
    for (let i = 0; i < 14; i++) {
      const level =
        0.25 +
        0.7 * Math.abs(Math.sin(elapsedTime * 3.8 + i * 0.65) * Math.cos(elapsedTime * 1.9 + i * 0.3));
      const barH = Math.round(level * 56);
      const bx = 800 + i * 15;
      const by = 76 - barH;
      ctx.fillStyle = i % 3 === 0 ? "#f59e0b" : "#38bdf8";
      ctx.fillRect(bx, by, 10, barH);
    }

    texture.needsUpdate = true;
  };

  update(0.2);

  return {
    texture,
    update,
    dispose: () => {
      texture.dispose();
    },
  };
}
