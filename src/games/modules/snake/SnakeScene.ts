import type * as PhaserTypes from "phaser";
import type { PhaserNamespace } from "@/games/engine/PhaserGameHost";
import { soundService } from "@/services/audio/soundService";

export type SnakeSpeedMode = "chill" | "arcade" | "turbo";
export type SnakePhase = "ready" | "playing" | "paused" | "gameover";

export interface SnakeHudSnapshot {
  phase: SnakePhase;
  score: number;
  sessionBest: number;
  length: number;
  speedMode: SnakeSpeedMode;
  bonusRemainingMs: number;
}

export interface SnakeSceneCallbacks {
  onHudChange: (snapshot: SnakeHudSnapshot) => void;
  onGameOver: (payload: {
    score: number;
    length: number;
    durationSeconds: number;
    speedMode: SnakeSpeedMode;
  }) => void;
  getReducedMotion: () => boolean;
}

export interface SnakeControllerHandle {
  startOrResume: () => void;
  togglePause: () => void;
  restart: () => void;
  setSpeedMode: (mode: SnakeSpeedMode) => void;
  enqueueDirection: (dx: number, dy: number) => void;
}

interface GridPoint {
  x: number;
  y: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const LOGICAL_WIDTH = 640;
const LOGICAL_HEIGHT = 480;
const CELL_SIZE = 20;
const GRID_COLS = LOGICAL_WIDTH / CELL_SIZE; // 32
const GRID_ROWS = LOGICAL_HEIGHT / CELL_SIZE; // 24
const BONUS_DURATION_MS = 6000;

const BASE_STEP_MS: Record<SnakeSpeedMode, number> = {
  chill: 135,
  arcade: 108,
  turbo: 74,
};

export function createSnakeSceneClass(
  PhaserLib: PhaserNamespace,
  callbacks: SnakeSceneCallbacks,
  registerController: (controller: SnakeControllerHandle | null) => void
) {
  return class SnakeScene extends PhaserLib.Scene {
    private gfx!: PhaserTypes.GameObjects.Graphics;
    private bgGfx!: PhaserTypes.GameObjects.Graphics;
    private popupObjects: { text: PhaserTypes.GameObjects.Text; data: FloatingPopup }[] = [];

    private phase: SnakePhase = "ready";
    private speedMode: SnakeSpeedMode = "arcade";
    private score = 0;
    private sessionBest = 0;
    private normalPickups = 0;

    private snake: GridPoint[] = [];
    private direction: GridPoint = { x: 1, y: 0 };
    private directionQueue: GridPoint[] = [];
    private pendingGrowth = 0;

    private food: GridPoint = { x: 20, y: 12 };
    private bonusOrb: GridPoint | null = null;
    private bonusExpiresAt = 0;

    private stepAccumulatorMs = 0;
    private roundStartTime = 0;
    private pausedElapsedMs = 0;
    private pauseStartedAt = 0;
    private gameOverAt = 0;

    private particles: SparkParticle[] = [];
    private keydownHandler: ((event: KeyboardEvent) => void) | null = null;

    constructor() {
      super({ key: "CyberSnakeScene" });
    }

    create(): void {
      this.bgGfx = this.add.graphics();
      this.gfx = this.add.graphics();

      this.drawStaticGrid();
      this.initBoard("ready");

      this.keydownHandler = (event: KeyboardEvent) => {
        const target = event.target as HTMLElement | null;
        if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") {
          return;
        }

        const code = event.code;
        if (
          code === "ArrowUp" ||
          code === "ArrowDown" ||
          code === "ArrowLeft" ||
          code === "ArrowRight" ||
          code === "Space"
        ) {
          event.preventDefault();
        }

        if (code === "KeyR") {
          soundService.playClick();
          this.restartRound(true);
          return;
        }

        if (code === "KeyP") {
          if (this.phase === "playing" || this.phase === "paused") {
            soundService.playClick();
            this.togglePause();
          }
          return;
        }

        if (code === "Space" || code === "Enter") {
          if (target?.tagName === "BUTTON") return;
          if (this.phase === "ready") {
            soundService.playClick();
            this.startGame();
            return;
          }
          if (this.phase === "paused") {
            soundService.playClick();
            this.togglePause();
            return;
          }
          if (this.phase === "gameover") {
            if (performance.now() - this.gameOverAt > 240) {
              soundService.playClick();
              this.restartRound(true);
            }
            return;
          }
        }

        // Steering keys (WASD + Arrows)
        let dir: GridPoint | null = null;
        if (code === "KeyW" || code === "ArrowUp") dir = { x: 0, y: -1 };
        else if (code === "KeyS" || code === "ArrowDown") dir = { x: 0, y: 1 };
        else if (code === "KeyA" || code === "ArrowLeft") dir = { x: -1, y: 0 };
        else if (code === "KeyD" || code === "ArrowRight") dir = { x: 1, y: 0 };

        if (dir) {
          if (this.phase === "ready") {
            this.startGame();
          }
          if (this.phase === "playing") {
            this.enqueueDirection(dir.x, dir.y);
          }
        }
      };

      window.addEventListener("keydown", this.keydownHandler);

      registerController({
        startOrResume: () => {
          if (this.phase === "ready") this.startGame();
          else if (this.phase === "paused") this.togglePause();
          else if (this.phase === "gameover") this.restartRound(true);
        },
        togglePause: () => this.togglePause(),
        restart: () => this.restartRound(true),
        setSpeedMode: (mode: SnakeSpeedMode) => {
          this.speedMode = mode;
          this.emitHud();
        },
        enqueueDirection: (dx: number, dy: number) => {
          if (this.phase === "ready") {
            this.startGame();
          }
          if (this.phase === "playing") {
            this.enqueueDirection(dx, dy);
          }
        },
      });

      this.events.once(PhaserLib.Scenes.Events.SHUTDOWN, () => {
        this.cleanupListeners();
      });
      this.events.once(PhaserLib.Scenes.Events.DESTROY, () => {
        this.cleanupListeners();
      });
    }

    private cleanupListeners(): void {
      if (this.keydownHandler) {
        window.removeEventListener("keydown", this.keydownHandler);
        this.keydownHandler = null;
      }
      registerController(null);
    }

    private drawStaticGrid(): void {
      this.bgGfx.clear();
      this.bgGfx.fillStyle(0x090b18, 1);
      this.bgGfx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      this.bgGfx.lineStyle(1, 0x00e5ff, 0.07);
      for (let x = 0; x <= LOGICAL_WIDTH; x += CELL_SIZE) {
        this.bgGfx.beginPath();
        this.bgGfx.moveTo(x, 0);
        this.bgGfx.lineTo(x, LOGICAL_HEIGHT);
        this.bgGfx.strokePath();
      }
      for (let y = 0; y <= LOGICAL_HEIGHT; y += CELL_SIZE) {
        this.bgGfx.beginPath();
        this.bgGfx.moveTo(0, y);
        this.bgGfx.lineTo(LOGICAL_WIDTH, y);
        this.bgGfx.strokePath();
      }

      // Outer cyber border
      this.bgGfx.lineStyle(2, 0x00e5ff, 0.3);
      this.bgGfx.strokeRect(1, 1, LOGICAL_WIDTH - 2, LOGICAL_HEIGHT - 2);
    }

    private initBoard(nextPhase: SnakePhase): void {
      const startY = Math.floor(GRID_ROWS / 2);
      const startX = 10;
      this.snake = [
        { x: startX, y: startY },
        { x: startX - 1, y: startY },
        { x: startX - 2, y: startY },
        { x: startX - 3, y: startY },
      ];
      this.direction = { x: 1, y: 0 };
      this.directionQueue = [];
      this.pendingGrowth = 0;
      this.score = 0;
      this.normalPickups = 0;
      this.bonusOrb = null;
      this.bonusExpiresAt = 0;
      this.stepAccumulatorMs = 0;
      this.pausedElapsedMs = 0;
      this.particles = [];
      this.clearPopups();

      this.food = this.findFreeCell();
      this.phase = nextPhase;
      this.roundStartTime = performance.now();
      this.emitHud();
    }

    private clearPopups(): void {
      for (const item of this.popupObjects) {
        item.text.destroy();
      }
      this.popupObjects = [];
    }

    private startGame(): void {
      if (this.phase !== "ready") return;
      this.phase = "playing";
      this.roundStartTime = performance.now();
      this.pausedElapsedMs = 0;
      this.emitHud();
    }

    private togglePause(): void {
      if (this.phase === "playing") {
        this.phase = "paused";
        this.pauseStartedAt = performance.now();
        this.emitHud();
      } else if (this.phase === "paused") {
        const pausedDelta = performance.now() - this.pauseStartedAt;
        this.pausedElapsedMs += pausedDelta;
        if (this.bonusOrb) {
          this.bonusExpiresAt += pausedDelta;
        }
        this.phase = "playing";
        this.emitHud();
      }
    }

    private restartRound(autoStart: boolean): void {
      this.initBoard(autoStart ? "playing" : "ready");
    }

    private enqueueDirection(dx: number, dy: number): void {
      if (this.directionQueue.length >= 2) return;
      const last =
        this.directionQueue.length > 0
          ? this.directionQueue[this.directionQueue.length - 1]
          : this.direction;

      // Prevent duplicate or 180-degree self-reversal
      if ((dx === last.x && dy === last.y) || (dx === -last.x && dy === -last.y)) {
        return;
      }
      this.directionQueue.push({ x: dx, y: dy });
    }

    private findFreeCell(): GridPoint {
      const occupied = new Set<string>();
      for (const seg of this.snake) {
        occupied.add(`${seg.x},${seg.y}`);
      }
      if (this.bonusOrb) {
        occupied.add(`${this.bonusOrb.x},${this.bonusOrb.y}`);
      }
      occupied.add(`${this.food.x},${this.food.y}`);

      const free: GridPoint[] = [];
      for (let x = 0; x < GRID_COLS; x++) {
        for (let y = 0; y < GRID_ROWS; y++) {
          if (!occupied.has(`${x},${y}`)) {
            free.push({ x, y });
          }
        }
      }

      if (free.length === 0) return { x: 0, y: 0 };
      return free[Math.floor(Math.random() * free.length)];
    }

    private getStepIntervalMs(): number {
      const base = BASE_STEP_MS[this.speedMode];
      if (this.speedMode === "chill") return base;
      const extraLen = Math.max(0, this.snake.length - 4);
      if (this.speedMode === "arcade") {
        return Math.max(62, base - extraLen * 1.15);
      }
      return Math.max(50, base - extraLen * 0.8);
    }

    private spawnBurst(gridPt: GridPoint, color: number, count: number): void {
      if (callbacks.getReducedMotion()) return;
      const cx = gridPt.x * CELL_SIZE + CELL_SIZE * 0.5;
      const cy = gridPt.y * CELL_SIZE + CELL_SIZE * 0.5;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 55 + Math.random() * 115;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.38 + Math.random() * 0.16,
          color,
          size: 3 + Math.random() * 2.5,
        });
      }
    }

    private spawnScorePopup(gridPt: GridPoint, label: string, color: string): void {
      const px = Math.min(LOGICAL_WIDTH - 48, Math.max(24, gridPt.x * CELL_SIZE + 10));
      const py = Math.max(20, gridPt.y * CELL_SIZE - 4);
      const textObj = this.add
        .text(px, py, label, {
          fontFamily: "monospace",
          fontSize: "13px",
          fontStyle: "bold",
          color,
        })
        .setOrigin(0.5);

      this.popupObjects.push({
        text: textObj,
        data: { x: px, y: py, text: label, color, life: 0 },
      });
    }

    private advanceStep(): void {
      if (this.directionQueue.length > 0) {
        const nextDir = this.directionQueue.shift();
        if (nextDir) this.direction = nextDir;
      }

      const head = this.snake[0];
      const nextHead: GridPoint = {
        x: head.x + this.direction.x,
        y: head.y + this.direction.y,
      };

      // Wall collision
      if (
        nextHead.x < 0 ||
        nextHead.x >= GRID_COLS ||
        nextHead.y < 0 ||
        nextHead.y >= GRID_ROWS
      ) {
        this.triggerGameOver(head);
        return;
      }

      // Self collision (ignore tail tip unless growing)
      const checkLimit =
        this.pendingGrowth > 0 ? this.snake.length : this.snake.length - 1;
      for (let i = 0; i < checkLimit; i++) {
        if (this.snake[i].x === nextHead.x && this.snake[i].y === nextHead.y) {
          this.triggerGameOver(head);
          return;
        }
      }

      this.snake.unshift(nextHead);
      if (this.pendingGrowth > 0) {
        this.pendingGrowth -= 1;
      } else {
        this.snake.pop();
      }

      // Normal orb pickup
      if (nextHead.x === this.food.x && nextHead.y === this.food.y) {
        this.score += 10;
        this.normalPickups += 1;
        this.pendingGrowth += 1;
        if (this.score > this.sessionBest) {
          this.sessionBest = this.score;
        }

        soundService.playEat();
        this.spawnBurst(nextHead, 0xff4fa3, 10);
        this.spawnScorePopup(nextHead, "+10", "#FF4FA3");

        this.food = this.findFreeCell();

        // Spawn golden bonus orb every 5 normal pickups
        if (this.normalPickups % 5 === 0 && !this.bonusOrb) {
          this.bonusOrb = this.findFreeCell();
          this.bonusExpiresAt = performance.now() + BONUS_DURATION_MS;
        }

        this.emitHud();
      }

      // Golden bonus orb pickup
      if (
        this.bonusOrb &&
        nextHead.x === this.bonusOrb.x &&
        nextHead.y === this.bonusOrb.y
      ) {
        this.score += 50;
        this.pendingGrowth += 2;
        if (this.score > this.sessionBest) {
          this.sessionBest = this.score;
        }

        soundService.playScore();
        this.spawnBurst(nextHead, 0xfbbf24, 16);
        this.spawnScorePopup(nextHead, "+50 BONUS!", "#FDE047");

        this.bonusOrb = null;
        this.bonusExpiresAt = 0;
        this.emitHud();
      }
    }

    private triggerGameOver(impactPt: GridPoint): void {
      this.phase = "gameover";
      this.gameOverAt = performance.now();
      if (this.score > this.sessionBest) {
        this.sessionBest = this.score;
      }

      soundService.playCrash();
      this.spawnBurst(impactPt, 0x00e5ff, 18);
      if (!callbacks.getReducedMotion()) {
        this.cameras.main.shake(180, 0.009);
      }

      const activeMs = Math.max(
        1000,
        performance.now() - this.roundStartTime - this.pausedElapsedMs
      );
      const durationSeconds = Math.max(1, Math.round(activeMs / 1000));

      this.emitHud();
      callbacks.onGameOver({
        score: this.score,
        length: this.snake.length,
        durationSeconds,
        speedMode: this.speedMode,
      });
    }

    private emitHud(): void {
      const bonusRemainingMs =
        this.bonusOrb && this.phase === "playing"
          ? Math.max(0, this.bonusExpiresAt - performance.now())
          : 0;

      callbacks.onHudChange({
        phase: this.phase,
        score: this.score,
        sessionBest: this.sessionBest,
        length: this.snake.length,
        speedMode: this.speedMode,
        bonusRemainingMs,
      });
    }

    update(time: number, delta: number): void {
      const dtSec = Math.min(delta, 50) / 1000;

      if (this.phase === "playing") {
        // Expire bonus orb cleanly after 6s
        if (this.bonusOrb && performance.now() >= this.bonusExpiresAt) {
          this.bonusOrb = null;
          this.bonusExpiresAt = 0;
          this.emitHud();
        }

        this.stepAccumulatorMs += Math.min(delta, 50);
        const stepMs = this.getStepIntervalMs();
        while (this.stepAccumulatorMs >= stepMs && this.phase === "playing") {
          this.stepAccumulatorMs -= stepMs;
          this.advanceStep();
        }
      }

      // Update spark particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dtSec;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }

      // Update floating popups
      for (let i = this.popupObjects.length - 1; i >= 0; i--) {
        const item = this.popupObjects[i];
        item.data.life += dtSec;
        item.text.y -= 28 * dtSec;
        item.text.setAlpha(Math.max(0, 1 - item.data.life / 0.75));
        if (item.data.life >= 0.75) {
          item.text.destroy();
          this.popupObjects.splice(i, 1);
        }
      }

      this.renderFrame(time);
    }

    private renderFrame(time: number): void {
      this.gfx.clear();
      const pulse = callbacks.getReducedMotion()
        ? 0.5
        : 0.5 + 0.5 * Math.sin(time * 0.007);

      // Draw pulsing neon-pink food orb
      const fx = this.food.x * CELL_SIZE + CELL_SIZE * 0.5;
      const fy = this.food.y * CELL_SIZE + CELL_SIZE * 0.5;
      this.gfx.fillStyle(0xff4fa3, 0.22 + pulse * 0.16);
      this.gfx.fillCircle(fx, fy, 9.5 + pulse * 2);
      this.gfx.fillStyle(0xff4fa3, 1);
      this.gfx.fillCircle(fx, fy, 6.2);
      this.gfx.fillStyle(0xffd6eb, 0.95);
      this.gfx.fillCircle(fx - 1.5, fy - 1.5, 2.2);

      // Draw optional timed Golden Bonus Orb
      if (this.bonusOrb) {
        const bx = this.bonusOrb.x * CELL_SIZE + CELL_SIZE * 0.5;
        const by = this.bonusOrb.y * CELL_SIZE + CELL_SIZE * 0.5;
        const remainRatio = Math.max(
          0,
          (this.bonusExpiresAt - performance.now()) / BONUS_DURATION_MS
        );
        this.gfx.lineStyle(2, 0xfbbf24, 0.45 + pulse * 0.4);
        this.gfx.strokeCircle(bx, by, 10 + pulse * 2.5);
        this.gfx.fillStyle(0xfbbf24, 1);
        this.gfx.fillCircle(bx, by, 6.8);
        this.gfx.fillStyle(0xfef08a, 1);
        this.gfx.fillCircle(bx, by, 3.2);

        // Micro timer arc ring
        this.gfx.lineStyle(2, 0xfef08a, 0.9);
        this.gfx.beginPath();
        this.gfx.arc(
          bx,
          by,
          12.5,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * remainRatio,
          false
        );
        this.gfx.strokePath();
      }

      // Draw snake body from tail to head with luminous tail taper
      for (let i = this.snake.length - 1; i >= 0; i--) {
        const seg = this.snake[i];
        const ratio = 1 - i / Math.max(1, this.snake.length);
        const sx = seg.x * CELL_SIZE;
        const sy = seg.y * CELL_SIZE;

        if (i === 0) {
          // Head glow + crisp rounded block + directional eyes
          this.gfx.fillStyle(0x00e5ff, 0.28);
          this.gfx.fillRoundedRect(sx - 2, sy - 2, CELL_SIZE + 4, CELL_SIZE + 4, 6);
          this.gfx.fillStyle(0x22f3ff, 1);
          this.gfx.fillRoundedRect(sx + 1, sy + 1, CELL_SIZE - 2, CELL_SIZE - 2, 5);

          // Eyes aligned cleanly with travel direction
          const cx = sx + CELL_SIZE * 0.5;
          const cy = sy + CELL_SIZE * 0.5;
          const eyeForward = 4;
          const eyeSpread = 4.2;
          const e1x = cx + this.direction.x * eyeForward - this.direction.y * eyeSpread;
          const e1y = cy + this.direction.y * eyeForward + this.direction.x * eyeSpread;
          const e2x = cx + this.direction.x * eyeForward + this.direction.y * eyeSpread;
          const e2y = cy + this.direction.y * eyeForward - this.direction.x * eyeSpread;

          this.gfx.fillStyle(0x040714, 1);
          this.gfx.fillCircle(e1x, e1y, 2.3);
          this.gfx.fillCircle(e2x, e2y, 2.3);
          this.gfx.fillStyle(0xffffff, 0.9);
          this.gfx.fillCircle(e1x - 0.5, e1y - 0.5, 0.9);
          this.gfx.fillCircle(e2x - 0.5, e2y - 0.5, 0.9);
        } else {
          const inset = 1.5 + (1 - ratio) * 2.2;
          const segAlpha = 0.42 + ratio * 0.55;
          const segColor = i % 2 === 0 ? 0x00c8ff : 0x0ea5e9;
          this.gfx.fillStyle(segColor, segAlpha);
          this.gfx.fillRoundedRect(
            sx + inset,
            sy + inset,
            CELL_SIZE - inset * 2,
            CELL_SIZE - inset * 2,
            4
          );
          if (i < 5) {
            this.gfx.fillStyle(0xa5f3fc, 0.28 * ratio);
            this.gfx.fillRoundedRect(
              sx + inset + 3,
              sy + inset + 3,
              CELL_SIZE - (inset + 3) * 2,
              CELL_SIZE - (inset + 3) * 2,
              2
            );
          }
        }
      }

      // Draw spark particles
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        this.gfx.fillStyle(p.color, alpha);
        this.gfx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
    }
  };
}
