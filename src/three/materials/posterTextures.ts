import * as THREE from "three";

export type MuralArtworkId =
  | "web-slinger-skyline"
  | "space-invaders-siege"
  | "retro-fighter-duel"
  | "controller-blueprint"
  | "brick-breaker-prism"
  | "maze-chomp-retro";

export type VerticalPosterId =
  | "spider-mask-pop"
  | "graffiti-spider-emblem"
  | "tetris-monolith"
  | "cyber-snake"
  | "flappy-neon-wing"
  | "arcadeverse-insert-coin";

export interface AllWallArtworkTextures {
  murals: Record<MuralArtworkId, THREE.CanvasTexture>;
  posters: Record<VerticalPosterId, THREE.CanvasTexture>;
  dispose: () => void;
}

function drawHalftoneDots(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  step: number,
  maxR: number,
  color: string
) {
  ctx.fillStyle = color;
  for (let y = y0; y < y0 + h; y += step) {
    const ratio = (y - y0) / Math.max(1, h);
    const r = maxR * (0.25 + 0.75 * ratio);
    const offset = ((y / step) % 2) * (step * 0.5);
    for (let x = x0 + offset; x < x0 + w; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPosterBorder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  outerColor: string,
  innerColor: string
) {
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = innerColor;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, w - 40, h - 40);
}

/* ==================== 3 STANDOUT SPIDER-MAN / SPIDER-VERSE ARTWORKS ==================== */

function createSpiderMaskPopPoster(): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Rich comic crimson & ink backdrop
    const bg = ctx.createRadialGradient(256, 360, 40, 256, 360, 420);
    bg.addColorStop(0, "#dc2626");
    bg.addColorStop(0.55, "#991b1b");
    bg.addColorStop(1, "#1e0814");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    drawHalftoneDots(ctx, 0, 0, w, h, 18, 4.2, "rgba(10, 5, 16, 0.35)");

    // Spider-Verse cyan/magenta chromatic glitch offsets behind mask
    const drawMaskShape = (ox: number, oy: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(256 + ox, 345 + oy, 162, 212, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawMaskShape(-10, -4, "rgba(0, 229, 255, 0.72)");
    drawMaskShape(10, 4, "rgba(255, 62, 181, 0.72)");
    drawMaskShape(0, 0, "#dc2626");

    // Thick comic rim around mask
    ctx.strokeStyle = "#090914";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(256, 345, 162, 212, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Symmetrical radial black web lines on mask
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(256, 345, 160, 210, 0, 0, Math.PI * 2);
    ctx.clip();

    const cx = 256;
    const cy = 372;
    ctx.strokeStyle = "#090914";
    ctx.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * 260, cy + Math.sin(ang) * 260);
      ctx.stroke();
    }
    for (const r of [48, 92, 138, 186]) {
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r * 1.15;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Razor-sharp oversized angular white Spider-Man eyes with thick black rims
    const drawEye = (dir: -1 | 1) => {
      ctx.save();
      ctx.translate(256, 330);
      ctx.scale(dir, 1);

      ctx.fillStyle = "#090914";
      ctx.beginPath();
      ctx.moveTo(22, 16);
      ctx.quadraticCurveTo(85, -36, 136, -68);
      ctx.quadraticCurveTo(148, 18, 96, 56);
      ctx.quadraticCurveTo(50, 52, 22, 16);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(35, 12);
      ctx.quadraticCurveTo(82, -26, 122, -52);
      ctx.quadraticCurveTo(130, 12, 88, 42);
      ctx.quadraticCurveTo(54, 40, 35, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawEye(-1);
    drawEye(1);

    // Comic title banner
    ctx.fillStyle = "#090914";
    ctx.fillRect(34, 608, 444, 114);
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 608, 444, 114);

    ctx.textAlign = "center";
    ctx.fillStyle = "#00e5ff";
    ctx.font = "bold 20px monospace";
    ctx.fillText("EARTH-1610 // COMIC ARCHIVE", 256, 642);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 38px sans-serif";
    ctx.fillText("SPIDER-VERSE // HERO", 256, 692);

    drawPosterBorder(ctx, w, h, "#00e5ff", "#ff3eb5");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWebSlingerSkylineMural(): THREE.CanvasTexture {
  const w = 768;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Deep Spider-Verse purple-crimson night sky
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#120826");
    sky.addColorStop(0.55, "#3b0a3d");
    sky.addColorStop(1, "#090918");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Giant glowing comic halftone moon
    const moonGlow = ctx.createRadialGradient(540, 170, 20, 540, 170, 185);
    moonGlow.addColorStop(0, "rgba(255, 79, 163, 0.55)");
    moonGlow.addColorStop(1, "rgba(255, 79, 163, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(350, 0, 380, 360);

    ctx.fillStyle = "#fff1f2";
    ctx.beginPath();
    ctx.arc(540, 165, 92, 0, Math.PI * 2);
    ctx.fill();
    drawHalftoneDots(ctx, 448, 120, 184, 140, 14, 3.2, "rgba(219, 39, 119, 0.3)");

    // Neon purple/crimson NYC skyscrapers
    const buildings = [
      [20, 240, 88, 272, "#190e38"],
      [114, 190, 74, 322, "#241147"],
      [194, 270, 96, 242, "#150c2e"],
      [300, 220, 70, 292, "#29124d"],
      [380, 290, 86, 222, "#140b2c"],
      [476, 245, 76, 267, "#241147"],
      [562, 180, 88, 332, "#1c0e3c"],
      [658, 230, 94, 282, "#140b2c"],
    ] as const;

    for (const [bx, by, bw, bh, col] of buildings) {
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = "#ff4fa3";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, bw, bh);
      // Lit neon windows
      ctx.fillStyle = "rgba(0, 229, 255, 0.55)";
      for (let wy = by + 16; wy < h - 30; wy += 22) {
        for (let wx = bx + 12; wx < bx + bw - 14; wx += 18) {
          if ((wx + wy) % 3 !== 0) {
            ctx.fillRect(wx, wy, 7, 10);
          }
        }
      }
    }

    // Sweeping white web-line slicing across the frame
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(768, 24);
    ctx.lineTo(340, 195);
    ctx.stroke();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(768, 22);
    ctx.lineTo(340, 193);
    ctx.stroke();

    // Comic action speed-lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(40 + i * 22, 40 + i * 14);
      ctx.lineTo(200 + i * 18, 120 + i * 12);
      ctx.stroke();
    }

    // Dynamic crouched swinging Spider-Man silhouette mid-air
    ctx.save();
    ctx.translate(310, 215);
    ctx.rotate(-0.22);

    // Chromatic glitch aura
    ctx.fillStyle = "rgba(0, 229, 255, 0.7)";
    ctx.beginPath();
    ctx.ellipse(-6, 4, 48, 34, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Suit torso & limbs
    ctx.fillStyle = "#dc2626";
    ctx.strokeStyle = "#090914";
    ctx.lineWidth = 4;
    // Left arm reaching up to web
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.lineTo(44, -36);
    ctx.lineTo(32, -46);
    ctx.lineTo(-4, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crouched legs
    ctx.fillStyle = "#1d4ed8";
    ctx.beginPath();
    ctx.moveTo(-26, 8);
    ctx.lineTo(-68, 34);
    ctx.lineTo(-46, 58);
    ctx.lineTo(-14, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, 16);
    ctx.lineTo(-18, 62);
    ctx.lineTo(6, 68);
    ctx.lineTo(24, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Torso
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.ellipse(-6, 4, 34, 22, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head + bold white eyes
    ctx.beginPath();
    ctx.arc(24, -12, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(29, -15, 7, 4, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Title Banner
    ctx.fillStyle = "rgba(9, 9, 20, 0.86)";
    ctx.fillRect(28, 412, 410, 72);
    ctx.strokeStyle = "#ff4fa3";
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 412, 410, 72);

    ctx.textAlign = "left";
    ctx.fillStyle = "#00e5ff";
    ctx.font = "bold 16px monospace";
    ctx.fillText("SPIDER-VERSE MURAL // EARTH-928", 44, 437);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 28px sans-serif";
    ctx.fillText("WEB-SLINGER // NYC-2099", 44, 469);

    drawPosterBorder(ctx, w, h, "#ff4fa3", "#00e5ff");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGraffitiSpiderPoster(): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Dark noir street-art wall background
    ctx.fillStyle = "#0b0914";
    ctx.fillRect(0, 0, w, h);

    // Spray-paint crimson/cyan burst behind emblem
    const burst = ctx.createRadialGradient(256, 340, 20, 256, 340, 250);
    burst.addColorStop(0, "rgba(220, 38, 38, 0.55)");
    burst.addColorStop(0.55, "rgba(190, 24, 93, 0.25)");
    burst.addColorStop(1, "rgba(11, 9, 20, 0)");
    ctx.fillStyle = burst;
    ctx.fillRect(0, 80, w, 520);

    drawHalftoneDots(ctx, 24, 90, 464, 480, 20, 3.8, "rgba(255, 255, 255, 0.08)");

    // White radial street-art web geometry
    ctx.strokeStyle = "rgba(248, 250, 252, 0.55)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256, 340);
      ctx.lineTo(256 + Math.cos(a) * 260, 340 + Math.sin(a) * 260);
      ctx.stroke();
    }
    for (const r of [68, 124, 184]) {
      ctx.beginPath();
      ctx.arc(256, 340, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Oversized jagged spray-painted red spider emblem
    const drawSpider = (ox: number, oy: number, color: string) => {
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = 14;
      ctx.lineJoin = "miter";

      // Body
      ctx.beginPath();
      ctx.moveTo(256 + ox, 255 + oy);
      ctx.lineTo(286 + ox, 318 + oy);
      ctx.lineTo(256 + ox, 445 + oy);
      ctx.lineTo(226 + ox, 318 + oy);
      ctx.closePath();
      ctx.fill();

      // 8 Jagged legs
      const legs = [
        [232, 300, 145, 210, 108, 130],
        [226, 322, 120, 276, 78, 216],
        [226, 344, 118, 378, 86, 466],
        [234, 366, 152, 442, 134, 534],
        [280, 300, 367, 210, 404, 130],
        [286, 322, 392, 276, 434, 216],
        [286, 344, 394, 378, 426, 466],
        [278, 366, 360, 442, 378, 534],
      ];
      for (const [x1, y1, x2, y2, x3, y3] of legs) {
        ctx.beginPath();
        ctx.moveTo(x1 + ox, y1 + oy);
        ctx.lineTo(x2 + ox, y2 + oy);
        ctx.lineTo(x3 + ox, y3 + oy);
        ctx.stroke();
      }
    };

    drawSpider(-7, -3, "rgba(0, 229, 255, 0.72)");
    drawSpider(7, 3, "rgba(255, 79, 163, 0.72)");
    drawSpider(0, 0, "#ef4444");

    // Paint drips
    ctx.fillStyle = "#ef4444";
    for (const [dx, dy, dh] of [
      [256, 445, 62],
      [134, 534, 48],
      [378, 534, 54],
      [426, 466, 36],
    ]) {
      ctx.fillRect(dx - 4, dy, 8, dh);
      ctx.beginPath();
      ctx.arc(dx, dy + dh, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stencil Banner
    ctx.fillStyle = "#090914";
    ctx.fillRect(34, 616, 444, 108);
    ctx.strokeStyle = "#ff4fa3";
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 616, 444, 108);

    ctx.textAlign = "center";
    ctx.fillStyle = "#00e5ff";
    ctx.font = "bold 20px monospace";
    ctx.fillText("STENCIL // EARTH-1610", 256, 650);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 40px sans-serif";
    ctx.fillText("MILES // BROOKLYN", 256, 700);

    drawPosterBorder(ctx, w, h, "#ef4444", "#00e5ff");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* ==================== 9 BOLD GAME & ARCADE ARTWORKS ==================== */

function createSpaceInvadersMural(): THREE.CanvasTexture {
  const w = 768;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#080b24");
    bg.addColorStop(0.6, "#1f1042");
    bg.addColorStop(1, "#090b1c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Perspective laser grid at bottom
    ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
    ctx.lineWidth = 1.5;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(384 + i * 24, 340);
      ctx.lineTo(384 + i * 95, 512);
      ctx.stroke();
    }
    for (const y of [356, 384, 420, 466]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Giant pixel alien mothership + fleet
    ctx.shadowColor = "#ff4fa3";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#ff4fa3";
    ctx.fillRect(284, 72, 200, 34);
    ctx.fillRect(324, 48, 120, 26);
    ctx.fillStyle = "#00e5ff";
    for (let wx = 304; wx <= 444; wx += 36) {
      ctx.fillRect(wx, 82, 18, 14);
    }

    const fleetColors = ["#a855f7", "#00e5ff", "#fbbf24"];
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = fleetColors[r];
      ctx.shadowColor = fleetColors[r];
      for (let c = 0; c < 6; c++) {
        const ax = 154 + c * 92;
        const ay = 148 + r * 54;
        ctx.fillRect(ax - 18, ay - 10, 36, 18);
        ctx.fillRect(ax - 24, ay - 2, 8, 12);
        ctx.fillRect(ax + 16, ay - 2, 8, 12);
        ctx.fillStyle = "#090b1c";
        ctx.fillRect(ax - 10, ay - 5, 6, 6);
        ctx.fillRect(ax + 4, ay - 5, 6, 6);
        ctx.fillStyle = fleetColors[r];
      }
    }

    // Plasma laser beams
    ctx.shadowColor = "#00e5ff";
    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(380, 120, 8, 250);
    ctx.fillStyle = "#ff4fa3";
    ctx.fillRect(220, 220, 5, 130);
    ctx.fillRect(548, 200, 5, 150);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(9, 11, 28, 0.84)";
    ctx.fillRect(164, 392, 440, 84);
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 3;
    ctx.strokeRect(164, 392, 440, 84);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ff4fa3";
    ctx.font = "bold 16px monospace";
    ctx.fillText("WAVE 99 // DEFEND THE CORRIDOR", 384, 418);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px sans-serif";
    ctx.fillText("SPACE INVADERS: SIEGE", 384, 456);

    drawPosterBorder(ctx, w, h, "#00e5ff", "#ff4fa3");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTetrisMonolithPoster(): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0b122d");
    bg.addColorStop(1, "#1e0c3b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 3D-shaded falling tetromino blocks
    const drawCube = (x: number, y: number, s: number, base: string, hi: string) => {
      ctx.fillStyle = base;
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = hi;
      ctx.fillRect(x, y, s, 8);
      ctx.fillRect(x, y, 8, s);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(x, y + s - 8, s, 8);
      ctx.fillRect(x + s - 8, y, 8, s);
      ctx.strokeStyle = "#090b1c";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, s, s);
    };

    const s = 54;
    // T-piece
    drawCube(148, 120, s, "#a855f7", "#e879f9");
    drawCube(202, 120, s, "#a855f7", "#e879f9");
    drawCube(256, 120, s, "#a855f7", "#e879f9");
    drawCube(202, 174, s, "#a855f7", "#e879f9");

    // I-piece
    for (let i = 0; i < 4; i++) {
      drawCube(340, 210 + i * s, s, "#00e5ff", "#a5f3fc");
    }

    // L-piece & Z-piece
    drawCube(84, 300, s, "#f59e0b", "#fde68a");
    drawCube(84, 354, s, "#f59e0b", "#fde68a");
    drawCube(84, 408, s, "#f59e0b", "#fde68a");
    drawCube(138, 408, s, "#f59e0b", "#fde68a");

    drawCube(192, 354, s, "#f43f97", "#fbcfe8");
    drawCube(246, 354, s, "#f43f97", "#fbcfe8");
    drawCube(246, 408, s, "#f43f97", "#fbcfe8");
    drawCube(300, 408, s, "#f43f97", "#fbcfe8");

    // Scanlines
    ctx.fillStyle = "rgba(9, 9, 20, 0.16)";
    for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

    ctx.fillStyle = "rgba(9, 11, 28, 0.88)";
    ctx.fillRect(34, 570, 444, 150);
    ctx.strokeStyle = "#a855f7";
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 570, 444, 150);

    ctx.textAlign = "center";
    ctx.fillStyle = "#00e5ff";
    ctx.font = "bold 20px monospace";
    ctx.fillText("FOUR-LINE CASCADE", 256, 608);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px sans-serif";
    ctx.fillText("TETRIS", 256, 658);
    ctx.fillStyle = "#f43f97";
    ctx.font = "bold 22px monospace";
    ctx.fillText("NEON MONOLITH", 256, 698);

    drawPosterBorder(ctx, w, h, "#a855f7", "#00e5ff");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCyberSnakePoster(): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#071524";
    ctx.fillRect(0, 0, w, h);

    // Perspective cyber grid
    ctx.strokeStyle = "rgba(34, 211, 238, 0.16)";
    ctx.lineWidth = 1.5;
    for (let x = 24; x < w; x += 38) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }
    for (let y = 40; y < 540; y += 38) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(w - 24, y);
      ctx.stroke();
    }

    // Coiled neon-green/cyan digital serpent
    const pts: Array<[number, number]> = [
      [96, 440],
      [96, 364],
      [210, 364],
      [210, 288],
      [134, 288],
      [134, 212],
      [286, 212],
      [286, 288],
      [362, 288],
      [362, 174],
      [286, 174],
    ];
    ctx.lineCap = "square";
    ctx.lineJoin = "miter";
    ctx.shadowColor = "#22f5a8";
    ctx.shadowBlur = 22;
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 34;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    ctx.strokeStyle = "#34f5c5";
    ctx.lineWidth = 16;
    ctx.stroke();

    // Pulsing ruby core target
    ctx.shadowColor = "#f43f5e";
    ctx.shadowBlur = 26;
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.arc(210, 174, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(7, 16, 30, 0.9)";
    ctx.fillRect(34, 570, 444, 150);
    ctx.strokeStyle = "#34f5c5";
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 570, 444, 150);

    ctx.textAlign = "center";
    ctx.fillStyle = "#34f5c5";
    ctx.font = "bold 20px monospace";
    ctx.fillText("HIGH-SPEED SERPENT", 256, 608);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px sans-serif";
    ctx.fillText("CYBER SNAKE", 256, 660);
    ctx.fillStyle = "#fb7185";
    ctx.font = "bold 18px monospace";
    ctx.fillText("CONSUME THE CORE", 256, 700);

    drawPosterBorder(ctx, w, h, "#34f5c5", "#00e5ff");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFlappyNeonWingPoster(): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#100c30");
    bg.addColorStop(0.55, "#38125c");
    bg.addColorStop(1, "#0b1230");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Synthwave sunset
    const sun = ctx.createLinearGradient(0, 140, 0, 380);
    sun.addColorStop(0, "#fde047");
    sun.addColorStop(0.5, "#fb7185");
    sun.addColorStop(1, "#c026d3");
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(256, 280, 130, 0, Math.PI * 2);
    ctx.fill();

    // Towering neon pillars
    ctx.fillStyle = "#1e1b4b";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 4;
    ctx.fillRect(80, 40, 68, 210);
    ctx.strokeRect(80, 40, 68, 210);
    ctx.fillRect(80, 380, 68, 190);
    ctx.strokeRect(80, 380, 68, 190);

    ctx.fillRect(364, 40, 68, 150);
    ctx.strokeRect(364, 40, 68, 150);
    ctx.fillRect(364, 320, 68, 250);
    ctx.strokeRect(364, 320, 68, 250);

    // Geometric cyber-bird soaring
    ctx.shadowColor = "#00e5ff";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#5cf8ff";
    ctx.beginPath();
    ctx.moveTo(210, 290);
    ctx.lineTo(295, 255);
    ctx.lineTo(275, 315);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ff4fa3";
    ctx.beginPath();
    ctx.moveTo(222, 290);
    ctx.lineTo(255, 230);
    ctx.lineTo(265, 285);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(9, 11, 28, 0.88)";
    ctx.fillRect(34, 576, 444, 144);
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 576, 444, 144);

    ctx.textAlign = "center";
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 20px monospace";
    ctx.fillText("ZERO-G IMPULSE RUN", 256, 612);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 40px sans-serif";
    ctx.fillText("FLAPPY WING", 256, 664);
    ctx.fillStyle = "#ff4fa3";
    ctx.font = "bold 18px monospace";
    ctx.fillText("THREAD THE GATES", 256, 700);

    drawPosterBorder(ctx, w, h, "#ff4fa3", "#00e5ff");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRetroFighterMural(): THREE.CanvasTexture {
  const w = 768;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const bg = ctx.createRadialGradient(384, 240, 20, 384, 240, 420);
    bg.addColorStop(0, "#4c0519");
    bg.addColorStop(0.5, "#1e1b4b");
    bg.addColorStop(1, "#090916");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Rising geometric sun burst
    ctx.fillStyle = "rgba(244, 63, 94, 0.8)";
    ctx.beginPath();
    ctx.arc(384, 240, 128, 0, Math.PI * 2);
    ctx.fill();

    // Sunburst rays
    ctx.strokeStyle = "rgba(251, 191, 36, 0.28)";
    ctx.lineWidth = 8;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(384 + Math.cos(a) * 140, 240 + Math.sin(a) * 140);
      ctx.lineTo(384 + Math.cos(a) * 340, 240 + Math.sin(a) * 340);
      ctx.stroke();
    }

    // Glowing crossed energy katana blades
    ctx.shadowColor = "#00e5ff";
    ctx.shadowBlur = 20;
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(200, 370);
    ctx.lineTo(568, 95);
    ctx.stroke();

    ctx.shadowColor = "#ff4fa3";
    ctx.strokeStyle = "#fbcfe8";
    ctx.beginPath();
    ctx.moveTo(568, 370);
    ctx.lineTo(200, 95);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(9, 9, 22, 0.88)";
    ctx.fillRect(144, 382, 480, 94);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 3;
    ctx.strokeRect(144, 382, 480, 94);

    ctx.textAlign = "center";
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 18px monospace";
    ctx.fillText("CYBERPUNK TOURNAMENT CABINET", 384, 412);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 34px sans-serif";
    ctx.fillText("KATANA DUEL // HYPER", 384, 454);

    drawPosterBorder(ctx, w, h, "#fbbf24", "#ff4fa3");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBrickBreakerPrismMural(): THREE.CanvasTexture {
  const w = 768;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#0a0d26";
    ctx.fillRect(0, 0, w, h);

    // Crystal prism brick rows
    const colors = ["#ff4fa3", "#a855f7", "#00e5ff", "#fbbf24"];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 7; c++) {
        if (r >= 2 && (c === 3 || c === 4)) continue;
        ctx.fillStyle = colors[r];
        ctx.fillRect(64 + c * 92, 64 + r * 38, 82, 26);
      }
    }

    // Explosive energy ball & shard rays
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(410, 210, 20, 0, Math.PI * 2);
    ctx.fill();

    // Dynamic shards
    for (const [sx, sy, col] of [
      [350, 165, "#00e5ff"],
      [460, 175, "#ff4fa3"],
      [445, 250, "#fbbf24"],
      [365, 245, "#a855f7"],
    ] as const) {
      ctx.fillStyle = col;
      ctx.fillRect(sx, sy, 16, 10);
    }

    // Glowing kinetic paddle
    ctx.shadowColor = "#00e5ff";
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(290, 344, 188, 20);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(9, 11, 28, 0.88)";
    ctx.fillRect(154, 392, 460, 84);
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 3;
    ctx.strokeRect(154, 392, 460, 84);

    ctx.textAlign = "center";
    ctx.fillStyle = "#00e5ff";
    ctx.font = "bold 16px monospace";
    ctx.fillText("KINETIC RICOCHET PROTOCOL", 384, 418);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px sans-serif";
    ctx.fillText("BRICK BREAKER: PRISM", 384, 456);

    drawPosterBorder(ctx, w, h, "#00e5ff", "#a855f7");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createControllerBlueprintMural(): THREE.CanvasTexture {
  const w = 768;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#06152b";
    ctx.fillRect(0, 0, w, h);

    // Blueprint technical grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Control deck schematic outline
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.strokeRect(124, 110, 520, 235);
    ctx.strokeRect(138, 124, 492, 207);

    // Joystick schematic
    ctx.beginPath();
    ctx.arc(240, 230, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(240, 230, 24, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
    ctx.fill();
    ctx.stroke();

    // 6-button microswitch schematic
    const btns = [
      [395, 195],
      [460, 185],
      [525, 195],
      [395, 260],
      [460, 250],
      [525, 260],
    ];
    for (const [bx, by] of btns) {
      ctx.beginPath();
      ctx.arc(bx, by, 21, 0, Math.PI * 2);
      ctx.strokeStyle = "#7dd3fc";
      ctx.fillStyle = "rgba(255, 79, 163, 0.25)";
      ctx.fill();
      ctx.stroke();
    }

    // Callout lines
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(240, 178);
    ctx.lineTo(240, 82);
    ctx.lineTo(340, 82);
    ctx.stroke();
    ctx.fillStyle = "#bae6fd";
    ctx.font = "bold 16px monospace";
    ctx.fillText("8-WAY SANWA ACTUATOR", 352, 87);

    ctx.textAlign = "center";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 18px monospace";
    ctx.fillText("SCHEMATIC REV 4.2 // HARDWARE DECK", 384, 395);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 30px sans-serif";
    ctx.fillText("ARCADE HARDWARE BLUEPRINT", 384, 440);

    drawPosterBorder(ctx, w, h, "#38bdf8", "#7dd3fc");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMazeChompMural(): THREE.CanvasTexture {
  const w = 768;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#080b20";
    ctx.fillRect(0, 0, w, h);

    // Labyrinth walls
    ctx.strokeStyle = "#3b82f6";
    ctx.lineWidth = 8;
    ctx.strokeRect(64, 54, 640, 290);
    ctx.strokeRect(128, 108, 150, 74);
    ctx.strokeRect(490, 108, 150, 74);
    ctx.strokeRect(320, 108, 128, 170);
    ctx.strokeRect(128, 224, 150, 68);
    ctx.strokeRect(490, 224, 150, 68);

    // Glowing power pellets
    ctx.fillStyle = "#fde047";
    for (let px = 96; px <= 670; px += 46) {
      ctx.beginPath();
      ctx.arc(px, 318, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chomp hero + geometric retro ghosts
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(210, 318, 24, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(210, 318);
    ctx.closePath();
    ctx.fill();

    for (const [gx, col] of [
      [480, "#ff4fa3"],
      [548, "#00e5ff"],
      [616, "#f97316"],
    ] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(gx, 312, 20, Math.PI, 0);
      ctx.lineTo(gx + 20, 336);
      ctx.lineTo(gx - 20, 336);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(gx - 10, 304, 7, 7);
      ctx.fillRect(gx + 4, 304, 7, 7);
    }

    ctx.fillStyle = "rgba(8, 11, 32, 0.9)";
    ctx.fillRect(154, 386, 460, 88);
    ctx.strokeStyle = "#3b82f6";
    ctx.lineWidth = 3;
    ctx.strokeRect(154, 386, 460, 88);

    ctx.textAlign = "center";
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 16px monospace";
    ctx.fillText("LABYRINTH EDITION // 1980S", 384, 414);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px sans-serif";
    ctx.fillText("NEON MAZE RUNNER", 384, 454);

    drawPosterBorder(ctx, w, h, "#3b82f6", "#fbbf24");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createInsertCoin86Poster(): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#12082b");
    bg.addColorStop(0.5, "#3a0e4f");
    bg.addColorStop(1, "#090918");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Perspective sunset grid
    ctx.strokeStyle = "rgba(255, 79, 163, 0.4)";
    ctx.lineWidth = 2;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(256 + i * 20, 390);
      ctx.lineTo(256 + i * 90, 580);
      ctx.stroke();
    }
    for (const y of [410, 444, 488, 540]) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(w - 24, y);
      ctx.stroke();
    }

    // Glowing coin slot emblem
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 230, 100, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#fbbf24";
    ctx.textAlign = "center";
    ctx.font = "900 58px monospace";
    ctx.fillText("25¢", 256, 248);

    ctx.shadowColor = "#00e5ff";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px sans-serif";
    ctx.fillText("ARCADEVERSE", 256, 610);
    ctx.fillStyle = "#ff4fa3";
    ctx.font = "bold 28px monospace";
    ctx.fillText("INSERT COIN '86", 256, 666);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#00e5ff";
    ctx.font = "bold 18px monospace";
    ctx.fillText("ONE UNIVERSE • ENDLESS PLAY", 256, 712);

    drawPosterBorder(ctx, w, h, "#fbbf24", "#00e5ff");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createAllWallArtworkTextures(): AllWallArtworkTextures {
  const murals: Record<MuralArtworkId, THREE.CanvasTexture> = {
    "web-slinger-skyline": createWebSlingerSkylineMural(),
    "space-invaders-siege": createSpaceInvadersMural(),
    "retro-fighter-duel": createRetroFighterMural(),
    "controller-blueprint": createControllerBlueprintMural(),
    "brick-breaker-prism": createBrickBreakerPrismMural(),
    "maze-chomp-retro": createMazeChompMural(),
  };

  const posters: Record<VerticalPosterId, THREE.CanvasTexture> = {
    "spider-mask-pop": createSpiderMaskPopPoster(),
    "graffiti-spider-emblem": createGraffitiSpiderPoster(),
    "tetris-monolith": createTetrisMonolithPoster(),
    "cyber-snake": createCyberSnakePoster(),
    "flappy-neon-wing": createFlappyNeonWingPoster(),
    "arcadeverse-insert-coin": createInsertCoin86Poster(),
  };

  return {
    murals,
    posters,
    dispose: () => {
      Object.values(murals).forEach((t) => t.dispose());
      Object.values(posters).forEach((t) => t.dispose());
    },
  };
}
