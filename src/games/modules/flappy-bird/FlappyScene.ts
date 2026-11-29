import type * as PhaserTypes from "phaser";
import type { PhaserNamespace } from "@/games/engine/PhaserGameHost";
import { soundService } from "@/services/audio/soundService";

export type FlappyPhase = "ready" | "playing" | "gameover";

export interface FlappyHudSnapshot {
  phase: FlappyPhase;
  score: number;
  sessionBest: number;
}

export interface FlappySceneCallbacks {
  onHudChange: (snapshot: FlappyHudSnapshot) => void;
  onCrash: (payload: { score: number; durationSeconds: number }) => void;
  getReducedMotion: () => boolean;
}

export interface FlappyControllerHandle {
  flap: () => void;
  restart: () => void;
}

interface PipePair {
  x: number;
  gapCenterY: number;
  gapHeight: number;
  scored: boolean;
}

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface SkylineBuilding {
  x: number;
  w: number;
  h: number;
  accent: number;
}

const LOGICAL_WIDTH = 640;
const LOGICAL_HEIGHT = 480;
const FLOOR_Y = 432;

const BIRD_X = 180;
const BIRD_START_Y = 218;
const BIRD_VISUAL_RADIUS = 15;
const BIRD_HIT_RADIUS = 12.2; // ~81% forgiving hitbox

const GRAVITY = 1280;
const FLAP_VELOCITY = -385;
const TERMINAL_VY = 560;

const PIPE_WIDTH = 56;
const PIPE_CAP_OVERHANG = 4;
const PIPE_CAP_HEIGHT = 18;
const PIPE_SPAWN_SPACING = 248;
const BASE_PIPE_SPEED = 195;
const DEATH_LOCKOUT_MS = 350;

function circleIntersectsRect(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

export function createFlappySceneClass(
  PhaserLib: PhaserNamespace,
  callbacks: FlappySceneCallbacks,
  registerController: (controller: FlappyControllerHandle | null) => void
) {
  return class FlappyScene extends PhaserLib.Scene {
    private bgGfx!: PhaserTypes.GameObjects.Graphics;
    private pipeGfx!: PhaserTypes.GameObjects.Graphics;
    private birdGfx!: PhaserTypes.GameObjects.Graphics;
    private popups: { text: PhaserTypes.GameObjects.Text; life: number }[] = [];

    private phase: FlappyPhase = "ready";
    private score = 0;
    private sessionBest = 0;

    private birdY = BIRD_START_Y;
    private birdVy = 0;
    private birdTilt = 0;
    private wingPhase = 0;

    private pipes: PipePair[] = [];
    private particles: TrailParticle[] = [];

    private backBuildings: SkylineBuilding[] = [];
    private midBuildings: SkylineBuilding[] = [];
    private backScroll = 0;
    private midScroll = 0;
    private floorScroll = 0;

    private runStartAt = 0;
    private crashedAt = 0;

    private keydownHandler: ((event: KeyboardEvent) => void) | null = null;

    constructor() {
      super({ key: "FlappyNeonScene" });
    }

    create(): void {
      this.bgGfx = this.add.graphics();
      this.pipeGfx = this.add.graphics();
      this.birdGfx = this.add.graphics();

      this.initSkyline();
      this.resetToReady();

      // Pointer / touch flap directly on Phaser canvas
      this.input.on("pointerdown", () => {
        this.handleFlapAction();
      });

      this.keydownHandler = (event: KeyboardEvent) => {
        const target = event.target as HTMLElement | null;
        if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") {
          return;
        }

        const code = event.code;
        if (code === "Space" || code === "ArrowUp") {
          event.preventDefault();
        }

        if (code === "KeyR") {
          soundService.playClick();
          this.resetToReady();
          return;
        }

        if (code === "Space" || code === "KeyW" || code === "ArrowUp") {
          if (target?.tagName === "BUTTON") return;
          this.handleFlapAction();
          return;
        }

        if (code === "Enter" && this.phase === "gameover") {
          if (target?.tagName === "BUTTON") return;
          if (performance.now() - this.crashedAt >= DEATH_LOCKOUT_MS) {
            soundService.playClick();
            this.resetToReady();
          }
        }
      };

      window.addEventListener("keydown", this.keydownHandler);

      registerController({
        flap: () => this.handleFlapAction(),
        restart: () => this.resetToReady(),
      });

      this.events.once(PhaserLib.Scenes.Events.SHUTDOWN, () => {
        this.cleanup();
      });
      this.events.once(PhaserLib.Scenes.Events.DESTROY, () => {
        this.cleanup();
      });
    }

    private cleanup(): void {
      if (this.keydownHandler) {
        window.removeEventListener("keydown", this.keydownHandler);
        this.keydownHandler = null;
      }
      registerController(null);
    }

    private initSkyline(): void {
      this.backBuildings = [];
      let bx = 0;
      for (let i = 0; i < 16; i++) {
        const w = 48 + ((i * 23) % 36);
        const h = 95 + ((i * 53) % 125);
        this.backBuildings.push({
          x: bx,
          w,
          h,
          accent: i % 2 === 0 ? 0x1e295e : 0x241b54,
        });
        bx += w + 8;
      }

      this.midBuildings = [];
      let mx = 0;
      for (let i = 0; i < 14; i++) {
        const w = 42 + ((i * 29) % 32);
        const h = 65 + ((i * 41) % 95);
        this.midBuildings.push({
          x: mx,
          w,
          h,
          accent: i % 3 === 0 ? 0x00e5ff : i % 3 === 1 ? 0xff4fa3 : 0x9b5cff,
        });
        mx += w + 16;
      }
    }

    private clearPopups(): void {
      for (const p of this.popups) {
        p.text.destroy();
      }
      this.popups = [];
    }

    private resetToReady(): void {
      this.phase = "ready";
      this.score = 0;
      this.birdY = BIRD_START_Y;
      this.birdVy = 0;
      this.birdTilt = 0;
      this.wingPhase = 0;
      this.pipes = [];
      this.particles = [];
      this.clearPopups();
      this.emitHud();
    }

    private getCurrentPipeSpeed(): number {
      const tier = Math.floor(this.score / 10);
      return Math.min(275, BASE_PIPE_SPEED + tier * 10);
    }

    private getCurrentGapHeight(): number {
      return Math.max(128, 144 - Math.floor(this.score / 12) * 3);
    }

    private spawnPipe(spawnX: number): void {
      const gapHeight = this.getCurrentGapHeight();
      const minCenter = 74 + gapHeight * 0.5;
      const maxCenter = FLOOR_Y - 74 - gapHeight * 0.5;
      const prevCenter =
        this.pipes.length > 0
          ? this.pipes[this.pipes.length - 1].gapCenterY
          : BIRD_START_Y;

      // Keep consecutive vertical delta smoothly reachable
      const rawCenter = minCenter + Math.random() * (maxCenter - minCenter);
      const clampedCenter = Math.max(
        minCenter,
        Math.min(maxCenter, prevCenter + Math.max(-135, Math.min(135, rawCenter - prevCenter)))
      );

      this.pipes.push({
        x: spawnX,
        gapCenterY: clampedCenter,
        gapHeight,
        scored: false,
      });
    }

    private handleFlapAction(): void {
      if (this.phase === "gameover") {
        if (performance.now() - this.crashedAt >= DEATH_LOCKOUT_MS) {
          soundService.playClick();
          this.resetToReady();
        }
        return;
      }

      if (this.phase === "ready") {
        this.phase = "playing";
        this.runStartAt = performance.now();
        this.spawnPipe(LOGICAL_WIDTH + 90);
        this.spawnPipe(LOGICAL_WIDTH + 90 + PIPE_SPAWN_SPACING);
        this.spawnPipe(LOGICAL_WIDTH + 90 + PIPE_SPAWN_SPACING * 2);
        this.emitHud();
      }

      if (this.phase === "playing") {
        this.birdVy = FLAP_VELOCITY;
        this.wingPhase = Math.PI * 0.8;
        soundService.playFlap();
        this.spawnThrusterSparks(5, 0x00e5ff);
      }
    }

    private spawnThrusterSparks(count: number, color: number): void {
      if (callbacks.getReducedMotion()) return;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: BIRD_X - 14,
          y: this.birdY + (Math.random() - 0.5) * 8,
          vx: -90 - Math.random() * 70,
          vy: (Math.random() - 0.5) * 65,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.14,
          color,
          size: 2.5 + Math.random() * 2,
        });
      }
    }

    private spawnScorePop(): void {
      const txt = this.add
        .text(BIRD_X + 12, Math.max(28, this.birdY - 26), "+1", {
          fontFamily: "monospace",
          fontSize: "15px",
          fontStyle: "bold",
          color: "#00E5FF",
        })
        .setOrigin(0.5);

      this.popups.push({ text: txt, life: 0 });
    }

    private triggerCrash(): void {
      if (this.phase === "gameover") return;
      this.phase = "gameover";
      this.crashedAt = performance.now();
      if (this.score > this.sessionBest) {
        this.sessionBest = this.score;
      }

      soundService.playCrash();
      this.spawnThrusterSparks(16, 0xff4fa3);
      if (!callbacks.getReducedMotion()) {
        this.cameras.main.shake(200, 0.011);
      }

      const durationSeconds = Math.max(
        1,
        Math.round((performance.now() - this.runStartAt) / 1000)
      );

      this.emitHud();
      callbacks.onCrash({
        score: this.score,
        durationSeconds,
      });
    }

    private emitHud(): void {
      callbacks.onHudChange({
        phase: this.phase,
        score: this.score,
        sessionBest: this.sessionBest,
      });
    }

    update(time: number, delta: number): void {
      const dt = Math.min(delta, 40) / 1000;
      const reducedMotion = callbacks.getReducedMotion();
      const speed = this.getCurrentPipeSpeed();

      if (this.phase === "ready") {
        // Gentle idle hover bob
        this.birdY = reducedMotion
          ? BIRD_START_Y
          : BIRD_START_Y + Math.sin(time * 0.005) * 7;
        this.birdTilt = 0;
        this.wingPhase += dt * 10;

        if (!reducedMotion) {
          this.backScroll += speed * 0.2 * dt;
          this.midScroll += speed * 0.44 * dt;
          this.floorScroll += speed * 0.85 * dt;
        }
      } else if (this.phase === "playing") {
        // Bird delta physics
        this.birdVy = Math.min(TERMINAL_VY, this.birdVy + GRAVITY * dt);
        this.birdY += this.birdVy * dt;

        // Soft ceiling boundary
        if (this.birdY < 16) {
          this.birdY = 16;
          if (this.birdVy < 0) this.birdVy = 0;
        }

        // Smooth pitch tilt based on vertical velocity
        const targetTilt =
          this.birdVy < 0
            ? -0.42
            : Math.min(1.22, ((this.birdVy - 60) / TERMINAL_VY) * 1.25);
        this.birdTilt += (targetTilt - this.birdTilt) * Math.min(1, dt * 11);
        this.wingPhase += dt * (this.birdVy < 0 ? 18 : 9);

        // Scroll parallax layers
        if (!reducedMotion) {
          this.backScroll += speed * 0.22 * dt;
          this.midScroll += speed * 0.48 * dt;
          this.floorScroll += speed * dt;
        }

        // Scroll pipes, score checks & collision checks
        let rightMostX = 0;
        for (const pipe of this.pipes) {
          pipe.x -= speed * dt;
          if (pipe.x > rightMostX) rightMostX = pipe.x;

          if (!pipe.scored && pipe.x + PIPE_WIDTH * 0.5 < BIRD_X) {
            pipe.scored = true;
            this.score += 1;
            if (this.score > this.sessionBest) {
              this.sessionBest = this.score;
            }
            soundService.playScore();
            this.spawnScorePop();
            this.emitHud();
          }

          // Top & bottom pipe hitboxes (body + cap overhang)
          const topPipeBottom = pipe.gapCenterY - pipe.gapHeight * 0.5;
          const bottomPipeTop = pipe.gapCenterY + pipe.gapHeight * 0.5;

          const hitTopBody = circleIntersectsRect(
            BIRD_X,
            this.birdY,
            BIRD_HIT_RADIUS,
            pipe.x,
            -40,
            PIPE_WIDTH,
            topPipeBottom + 40 - PIPE_CAP_HEIGHT
          );
          const hitTopCap = circleIntersectsRect(
            BIRD_X,
            this.birdY,
            BIRD_HIT_RADIUS,
            pipe.x - PIPE_CAP_OVERHANG,
            topPipeBottom - PIPE_CAP_HEIGHT,
            PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
            PIPE_CAP_HEIGHT
          );
          const hitBotCap = circleIntersectsRect(
            BIRD_X,
            this.birdY,
            BIRD_HIT_RADIUS,
            pipe.x - PIPE_CAP_OVERHANG,
            bottomPipeTop,
            PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
            PIPE_CAP_HEIGHT
          );
          const hitBotBody = circleIntersectsRect(
            BIRD_X,
            this.birdY,
            BIRD_HIT_RADIUS,
            pipe.x,
            bottomPipeTop + PIPE_CAP_HEIGHT,
            PIPE_WIDTH,
            FLOOR_Y - (bottomPipeTop + PIPE_CAP_HEIGHT)
          );

          if (hitTopBody || hitTopCap || hitBotCap || hitBotBody) {
            this.triggerCrash();
            break;
          }
        }

        // Recycle offscreen pipes
        while (this.pipes.length > 0 && this.pipes[0].x + PIPE_WIDTH < -20) {
          this.pipes.shift();
          this.spawnPipe(
            Math.max(LOGICAL_WIDTH + 40, rightMostX + PIPE_SPAWN_SPACING)
          );
        }

        // Floor collision
        if (this.phase === "playing" && this.birdY + BIRD_HIT_RADIUS >= FLOOR_Y) {
          this.birdY = FLOOR_Y - BIRD_HIT_RADIUS;
          this.triggerCrash();
        }
      } else if (this.phase === "gameover") {
        // Fall gently to floor after mid-air impact
        if (this.birdY + BIRD_HIT_RADIUS < FLOOR_Y) {
          this.birdVy = Math.min(TERMINAL_VY, this.birdVy + GRAVITY * dt);
          this.birdY = Math.min(
            FLOOR_Y - BIRD_HIT_RADIUS,
            this.birdY + this.birdVy * dt
          );
          this.birdTilt = Math.min(1.35, this.birdTilt + dt * 4);
        }
      }

      // Update thruster/crash particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Update floating +1 popups
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const item = this.popups[i];
        item.life += dt;
        item.text.y -= 36 * dt;
        item.text.setAlpha(Math.max(0, 1 - item.life / 0.65));
        if (item.life >= 0.65) {
          item.text.destroy();
          this.popups.splice(i, 1);
        }
      }

      this.drawBackdrop(time);
      this.drawPipes(time);
      this.drawBirdAndParticles();
    }

    private drawBackdrop(time: number): void {
      this.bgGfx.clear();

      // Deep midnight sky gradient bands
      this.bgGfx.fillStyle(0x050714, 1);
      this.bgGfx.fillRect(0, 0, LOGICAL_WIDTH, 180);
      this.bgGfx.fillStyle(0x080c21, 1);
      this.bgGfx.fillRect(0, 180, LOGICAL_WIDTH, 140);
      this.bgGfx.fillStyle(0x0d1332, 1);
      this.bgGfx.fillRect(0, 320, LOGICAL_WIDTH, FLOOR_Y - 320);

      // Cyber horizon sun/halo glow
      this.bgGfx.fillStyle(0x9b5cff, 0.08);
      this.bgGfx.fillCircle(490, 110, 74);
      this.bgGfx.fillStyle(0x00e5ff, 0.1);
      this.bgGfx.fillCircle(490, 110, 42);

      // Distant parallax skyline
      const backTotalW = 900;
      for (const b of this.backBuildings) {
        const x = ((b.x - (this.backScroll % backTotalW)) + backTotalW) % backTotalW - 70;
        if (x > LOGICAL_WIDTH || x + b.w < 0) continue;
        this.bgGfx.fillStyle(b.accent, 0.72);
        this.bgGfx.fillRect(x, FLOOR_Y - b.h, b.w, b.h);
      }

      // Midground neon skyline silhouettes
      const midTotalW = 840;
      for (const b of this.midBuildings) {
        const x = ((b.x - (this.midScroll % midTotalW)) + midTotalW) % midTotalW - 60;
        if (x > LOGICAL_WIDTH || x + b.w < 0) continue;
        this.bgGfx.fillStyle(0x0b1026, 0.95);
        this.bgGfx.fillRect(x, FLOOR_Y - b.h, b.w, b.h);
        this.bgGfx.lineStyle(1, b.accent, 0.25);
        this.bgGfx.strokeRect(x, FLOOR_Y - b.h, b.w, b.h);
      }

      // Subtle synth horizon grid lines
      this.bgGfx.lineStyle(1, 0x00e5ff, 0.08);
      const gridStep = 40;
      const gridOffset = this.floorScroll % gridStep;
      for (let gx = -gridOffset; gx < LOGICAL_WIDTH; gx += gridStep) {
        this.bgGfx.beginPath();
        this.bgGfx.moveTo(gx, 340);
        this.bgGfx.lineTo(gx, FLOOR_Y);
        this.bgGfx.strokePath();
      }

      // Neon scrolling cyber floor track
      this.bgGfx.fillStyle(0x090b1a, 1);
      this.bgGfx.fillRect(0, FLOOR_Y, LOGICAL_WIDTH, LOGICAL_HEIGHT - FLOOR_Y);

      const pulse = callbacks.getReducedMotion()
        ? 0.7
        : 0.7 + 0.3 * Math.sin(time * 0.006);
      this.bgGfx.fillStyle(0x00e5ff, 0.85 * pulse);
      this.bgGfx.fillRect(0, FLOOR_Y, LOGICAL_WIDTH, 3);

      const stripeStep = 32;
      const stripeOffset = this.floorScroll % stripeStep;
      this.bgGfx.fillStyle(0x9b5cff, 0.35);
      for (let sx = -stripeOffset; sx < LOGICAL_WIDTH + stripeStep; sx += stripeStep) {
        this.bgGfx.fillTriangle(
          sx,
          FLOOR_Y + 6,
          sx + 14,
          FLOOR_Y + 6,
          sx + 6,
          FLOOR_Y + 22
        );
      }
    }

    private drawPipes(time: number): void {
      this.pipeGfx.clear();
      const edgePulse = callbacks.getReducedMotion()
        ? 0.8
        : 0.75 + 0.25 * Math.sin(time * 0.008);

      for (const pipe of this.pipes) {
        const topBottom = pipe.gapCenterY - pipe.gapHeight * 0.5;
        const botTop = pipe.gapCenterY + pipe.gapHeight * 0.5;

        // Top pipe column
        const topBodyH = Math.max(0, topBottom - PIPE_CAP_HEIGHT);
        if (topBodyH > 0) {
          this.pipeGfx.fillStyle(0x281048, 1);
          this.pipeGfx.fillRect(pipe.x, 0, PIPE_WIDTH, topBodyH);
          this.pipeGfx.fillStyle(0xff4fa3, 0.22);
          this.pipeGfx.fillRect(pipe.x + 6, 0, 10, topBodyH);
          this.pipeGfx.lineStyle(2, 0xff4fa3, 0.85 * edgePulse);
          this.pipeGfx.strokeRect(pipe.x, -2, PIPE_WIDTH, topBodyH + 2);
        }

        // Top metallic cap
        this.pipeGfx.fillStyle(0x3a1668, 1);
        this.pipeGfx.fillRect(
          pipe.x - PIPE_CAP_OVERHANG,
          topBottom - PIPE_CAP_HEIGHT,
          PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
          PIPE_CAP_HEIGHT
        );
        this.pipeGfx.lineStyle(2, 0xff80c0, 0.95);
        this.pipeGfx.strokeRect(
          pipe.x - PIPE_CAP_OVERHANG,
          topBottom - PIPE_CAP_HEIGHT,
          PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
          PIPE_CAP_HEIGHT
        );

        // Bottom metallic cap
        this.pipeGfx.fillStyle(0x3a1668, 1);
        this.pipeGfx.fillRect(
          pipe.x - PIPE_CAP_OVERHANG,
          botTop,
          PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
          PIPE_CAP_HEIGHT
        );
        this.pipeGfx.lineStyle(2, 0xff80c0, 0.95);
        this.pipeGfx.strokeRect(
          pipe.x - PIPE_CAP_OVERHANG,
          botTop,
          PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
          PIPE_CAP_HEIGHT
        );

        // Bottom pipe column
        const botBodyY = botTop + PIPE_CAP_HEIGHT;
        const botBodyH = Math.max(0, FLOOR_Y - botBodyY);
        if (botBodyH > 0) {
          this.pipeGfx.fillStyle(0x281048, 1);
          this.pipeGfx.fillRect(pipe.x, botBodyY, PIPE_WIDTH, botBodyH);
          this.pipeGfx.fillStyle(0xff4fa3, 0.22);
          this.pipeGfx.fillRect(pipe.x + 6, botBodyY, 10, botBodyH);
          this.pipeGfx.lineStyle(2, 0xff4fa3, 0.85 * edgePulse);
          this.pipeGfx.strokeRect(pipe.x, botBodyY, PIPE_WIDTH, botBodyH);
        }
      }
    }

    private drawBirdAndParticles(): void {
      this.birdGfx.clear();

      // Thruster particles behind bird
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        this.birdGfx.fillStyle(p.color, alpha);
        this.birdGfx.fillCircle(p.x, p.y, p.size * alpha);
      }

      // Draw rotated cyber-bird manually around (BIRD_X, birdY)
      const cos = Math.cos(this.birdTilt);
      const sin = Math.sin(this.birdTilt);
      const tx = (lx: number, ly: number) => BIRD_X + lx * cos - ly * sin;
      const ty = (lx: number, ly: number) => this.birdY + lx * sin + ly * cos;

      // Outer cyan neon aura
      this.birdGfx.fillStyle(0x00e5ff, 0.24);
      this.birdGfx.fillCircle(BIRD_X, this.birdY, BIRD_VISUAL_RADIUS + 5);

      // Swept body hull
      this.birdGfx.fillStyle(0x00e5ff, 1);
      this.birdGfx.fillEllipse(BIRD_X, this.birdY, 30, 22);

      // Gold beak/nose cone
      this.birdGfx.fillStyle(0xfbbf24, 1);
      this.birdGfx.fillTriangle(
        tx(12, -4),
        ty(12, -4),
        tx(22, 1),
        ty(22, 1),
        tx(11, 5),
        ty(11, 5)
      );

      // Animated flapping cyber wing
      const wingLift = Math.sin(this.wingPhase) * 6;
      this.birdGfx.fillStyle(0xfde047, 0.95);
      this.birdGfx.fillTriangle(
        tx(-6, 0),
        ty(-6, 0),
        tx(-14, -7 + wingLift),
        ty(-14, -7 + wingLift),
        tx(2, 4),
        ty(2, 4)
      );

      // Glowing visor eye
      this.birdGfx.fillStyle(0xffffff, 1);
      this.birdGfx.fillCircle(tx(6, -3), ty(6, -3), 4);
      this.birdGfx.fillStyle(0x050816, 1);
      this.birdGfx.fillCircle(tx(7.4, -3), ty(7.4, -3), 1.8);
    }
  };
}
