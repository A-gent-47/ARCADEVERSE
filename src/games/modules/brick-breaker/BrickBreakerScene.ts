import type * as PhaserTypes from "phaser";
import type { PhaserNamespace } from "@/games/engine/PhaserGameHost";
import {
  BRICK_GAP_X,
  BRICK_GAP_Y,
  BRICK_GRID_LEFT,
  BRICK_GRID_TOP,
  BRICK_H,
  BRICK_W,
  getStageDefinition,
  type BrickKind,
} from "@/games/modules/brick-breaker/stages";
import { soundService } from "@/services/audio/soundService";

export type BrickBreakerPhase =
  | "ready"
  | "stageintro"
  | "playing"
  | "paused"
  | "stageclear"
  | "gameover";

export type BrickPowerUpType =
  | "MULTI"
  | "LASER"
  | "FIRE"
  | "WIDE"
  | "BARRIER"
  | "LIFE";

export interface BrickBreakerHudSnapshot {
  phase: BrickBreakerPhase;
  score: number;
  sessionBest: number;
  sector: number;
  stage: number;
  stageName: string;
  stageSubtitle: string;
  lives: number;
  maxLives: number;
  combo: number;
  bricksCleared: number;
  activeTimedLabel: string | null;
  activeTimedColor: string;
  timedRemainingMs: number;
  timedDurationMs: number;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
}

export interface BrickBreakerCallbacks {
  onHudChange: (snapshot: BrickBreakerHudSnapshot) => void;
  onGameOver: (payload: {
    score: number;
    sector: number;
    stage: number;
    bricksCleared: number;
    durationSeconds: number;
  }) => void;
  getReducedMotion: () => boolean;
}

export interface BrickBreakerControllerHandle {
  startOrLaunch: () => void;
  togglePause: () => void;
  restart: () => void;
}

interface BrickEntity {
  id: number;
  col: number;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BrickKind;
  hp: number;
  maxHp: number;
  color: number;
  points: number;
  alive: boolean;
  detonated: boolean;
  hitFlashUntil: number;
  isOrbitBrick: boolean;
  orbitAngle: number;
}

interface BallEntity {
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  docked: boolean;
}

interface LaserBolt {
  alive: boolean;
  x: number;
  y: number;
  vy: number;
}

interface BossHazard {
  alive: boolean;
  x: number;
  y: number;
  vy: number;
}

interface PowerUpCapsule {
  alive: boolean;
  type: BrickPowerUpType;
  label: string;
  colorHex: string;
  colorNum: number;
  x: number;
  y: number;
  vy: number;
  textObj: PhaserTypes.GameObjects.Text;
}

interface Spark {
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  size: number;
  life: number;
  maxLife: number;
}

const LOGICAL_WIDTH = 640;
const LOGICAL_HEIGHT = 480;
const PADDLE_Y = 438;
const PADDLE_H = 14;
const BASE_PADDLE_W = 92;
const WIDE_PADDLE_W = 136;
const PADDLE_SPEED = 470;
const BALL_R = 6.5;
const BARRIER_Y = 460;

const POWERUP_META: Record<
  BrickPowerUpType,
  { label: string; colorHex: string; colorNum: number }
> = {
  MULTI: { label: "MLT", colorHex: "#FF4FA3", colorNum: 0xff4fa3 },
  LASER: { label: "LSR", colorHex: "#00E5FF", colorNum: 0x00e5ff },
  FIRE: { label: "FIR", colorHex: "#FBBF24", colorNum: 0xfbbf24 },
  WIDE: { label: "WID", colorHex: "#34D399", colorNum: 0x34d399 },
  BARRIER: { label: "BAR", colorHex: "#9B5CFF", colorNum: 0x9b5cff },
  LIFE: { label: "+1♥", colorHex: "#FB7185", colorNum: 0xfb7185 },
};

export function createBrickBreakerSceneClass(
  PhaserLib: PhaserNamespace,
  callbacks: BrickBreakerCallbacks,
  registerController: (ctrl: BrickBreakerControllerHandle | null) => void
) {
  return class BrickBreakerScene extends PhaserLib.Scene {
    private bgGfx!: PhaserTypes.GameObjects.Graphics;
    private fxGfx!: PhaserTypes.GameObjects.Graphics;
    private popups: { text: PhaserTypes.GameObjects.Text; life: number }[] = [];

    private bricks: BrickEntity[] = [];
    private nextBrickId = 1;
    private balls: BallEntity[] = [];
    private lasers: LaserBolt[] = [];
    private hazards: BossHazard[] = [];
    private capsules: PowerUpCapsule[] = [];
    private sparks: Spark[] = [];

    private phase: BrickBreakerPhase = "ready";
    private score = 0;
    private sessionBest = 0;
    private sector = 1;
    private stage = 1;
    private lives = 3;
    private maxLives = 5;
    private combo = 0;
    private bricksCleared = 0;

    private paddleX = LOGICAL_WIDTH / 2;
    private paddleW = BASE_PADDLE_W;
    private targetPaddleW = BASE_PADDLE_W;
    private paddleStunUntil = 0;

    private moveLeft = false;
    private moveRight = false;

    // Power-up timers
    private laserExpiresAt = 0;
    private fireExpiresAt = 0;
    private wideExpiresAt = 0;
    private barrierExpiresAt = 0;
    private lastLaserShotAt = 0;

    // Moving deflector (Stage 4)
    private deflectorActive = false;
    private deflectorX = LOGICAL_WIDTH / 2;
    private deflectorDir: 1 | -1 = 1;
    private deflectorW = 112;
    private deflectorY = 280;

    // Boss (Stage 5)
    private bossActive = false;
    private bossX = LOGICAL_WIDTH / 2;
    private bossY = 136;
    private bossDir: 1 | -1 = 1;
    private bossHp = 0;
    private bossMaxHp = 36;
    private bossHitFlashUntil = 0;
    private bossHazardTimerMs = 0;

    private introTimerMs = 0;
    private clearTimerMs = 0;
    private lastHudSyncAt = 0;
    private runStartMs = 0;
    private pausedTotalMs = 0;
    private pauseStartMs = 0;
    private gameOverAt = 0;

    private keydownHandler: ((event: KeyboardEvent) => void) | null = null;
    private keyupHandler: ((event: KeyboardEvent) => void) | null = null;
    private blurHandler: (() => void) | null = null;

    constructor() {
      super({ key: "BrickBreakerScene" });
    }

    create(): void {
      this.bgGfx = this.add.graphics();
      this.fxGfx = this.add.graphics();

      this.resetSession("ready");

      // Direct optional mouse tracking inside canvas
      this.input.on("pointermove", (pointer: PhaserTypes.Input.Pointer) => {
        if (this.phase === "playing" || this.phase === "stageintro") {
          const half = this.paddleW * 0.5;
          this.paddleX = Math.max(
            20 + half,
            Math.min(LOGICAL_WIDTH - 20 - half, pointer.x)
          );
        }
      });

      this.input.on("pointerdown", () => {
        if (this.phase === "ready") {
          soundService.playClick();
          this.startGame();
        } else if (this.phase === "playing") {
          this.launchDockedBalls();
        }
      });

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
          this.resetSession("playing");
          return;
        }

        if (code === "KeyP") {
          if (
            this.phase === "playing" ||
            this.phase === "paused" ||
            this.phase === "stageintro"
          ) {
            soundService.playClick();
            this.togglePause();
          }
          return;
        }

        if (code === "Space" || code === "Enter" || code === "KeyW" || code === "ArrowUp") {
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
            if (performance.now() - this.gameOverAt >= 350) {
              soundService.playClick();
              this.resetSession("playing");
            }
            return;
          }
          if (this.phase === "playing") {
            const launched = this.launchDockedBalls();
            if (!launched && performance.now() < this.laserExpiresAt) {
              this.tryFireLasers();
            }
          }
        }

        if (code === "ArrowLeft" || code === "KeyA") this.moveLeft = true;
        if (code === "ArrowRight" || code === "KeyD") this.moveRight = true;
      };

      this.keyupHandler = (event: KeyboardEvent) => {
        const code = event.code;
        if (code === "ArrowLeft" || code === "KeyA") this.moveLeft = false;
        if (code === "ArrowRight" || code === "KeyD") this.moveRight = false;
      };

      this.blurHandler = () => {
        this.moveLeft = false;
        this.moveRight = false;
      };

      window.addEventListener("keydown", this.keydownHandler);
      window.addEventListener("keyup", this.keyupHandler);
      window.addEventListener("blur", this.blurHandler);

      registerController({
        startOrLaunch: () => {
          if (this.phase === "ready") this.startGame();
          else if (this.phase === "paused") this.togglePause();
          else if (this.phase === "gameover") this.resetSession("playing");
          else if (this.phase === "playing") this.launchDockedBalls();
        },
        togglePause: () => this.togglePause(),
        restart: () => this.resetSession("playing"),
      });

      this.events.once(PhaserLib.Scenes.Events.SHUTDOWN, () => this.cleanup());
      this.events.once(PhaserLib.Scenes.Events.DESTROY, () => this.cleanup());
    }

    private cleanup(): void {
      if (this.keydownHandler) {
        window.removeEventListener("keydown", this.keydownHandler);
        this.keydownHandler = null;
      }
      if (this.keyupHandler) {
        window.removeEventListener("keyup", this.keyupHandler);
        this.keyupHandler = null;
      }
      if (this.blurHandler) {
        window.removeEventListener("blur", this.blurHandler);
        this.blurHandler = null;
      }
      this.clearCapsules();
      this.clearPopups();
      registerController(null);
    }

    private clearCapsules(): void {
      for (const c of this.capsules) c.textObj.destroy();
      this.capsules = [];
    }

    private clearPopups(): void {
      for (const p of this.popups) p.text.destroy();
      this.popups = [];
    }

    private getBallSpeed(): number {
      return Math.min(490, 335 * Math.pow(1.1, this.sector - 1));
    }

    private spawnDockedBall(): void {
      const spd = this.getBallSpeed();
      this.balls = [
        {
          alive: true,
          x: this.paddleX,
          y: PADDLE_Y - PADDLE_H * 0.5 - BALL_R - 1,
          vx: spd * 0.34,
          vy: -spd * 0.94,
          speed: spd,
          docked: true,
        },
      ];
    }

    private launchDockedBalls(): boolean {
      let launched = false;
      for (const b of this.balls) {
        if (b.alive && b.docked) {
          b.docked = false;
          launched = true;
        }
      }
      if (launched) {
        soundService.playPaddleHit();
      }
      return launched;
    }

    private loadStage(stageNum: number, showIntro: boolean): void {
      this.clearCapsules();
      this.lasers = [];
      this.hazards = [];
      this.bricks = [];
      this.combo = 0;

      const def = getStageDefinition(stageNum);
      this.deflectorActive = def.hasMovingDeflector;
      this.deflectorX = LOGICAL_WIDTH / 2;
      this.deflectorDir = 1;

      if (def.isBoss) {
        this.bossActive = true;
        this.bossX = LOGICAL_WIDTH / 2;
        this.bossY = 134;
        this.bossDir = 1;
        this.bossMaxHp = 36 + (this.sector - 1) * 10;
        this.bossHp = this.bossMaxHp;
        this.bossHitFlashUntil = 0;
        this.bossHazardTimerMs = 1700;

        // Ring of 8 orbiting armoured bricks shielding the Core
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI * 2 * i) / 8;
          this.bricks.push({
            id: this.nextBrickId++,
            col: i,
            row: 0,
            x: this.bossX + Math.cos(ang) * 76,
            y: this.bossY + Math.sin(ang) * 58,
            w: 32,
            h: 14,
            kind: "armored",
            hp: 2,
            maxHp: 2,
            color: 0xcbd5e1,
            points: 80,
            alive: true,
            detonated: false,
            hitFlashUntil: 0,
            isOrbitBrick: true,
            orbitAngle: ang,
          });
        }
      } else {
        this.bossActive = false;
        for (const spec of def.bricks) {
          const bx =
            BRICK_GRID_LEFT +
            spec.col * (BRICK_W + BRICK_GAP_X) +
            BRICK_W * 0.5;
          const by =
            BRICK_GRID_TOP +
            spec.row * (BRICK_H + BRICK_GAP_Y) +
            BRICK_H * 0.5;
          this.bricks.push({
            id: this.nextBrickId++,
            col: spec.col,
            row: spec.row,
            x: bx,
            y: by,
            w: BRICK_W,
            h: BRICK_H,
            kind: spec.kind,
            hp: spec.hp,
            maxHp: spec.hp,
            color: spec.color,
            points: spec.points,
            alive: true,
            detonated: false,
            hitFlashUntil: 0,
            isOrbitBrick: false,
            orbitAngle: 0,
          });
        }
      }

      this.spawnDockedBall();
      if (showIntro) {
        this.phase = "stageintro";
        this.introTimerMs = 1200;
      }
      this.emitHud();
    }

    private resetSession(targetPhase: BrickBreakerPhase): void {
      this.score = 0;
      this.sector = 1;
      this.stage = 1;
      this.lives = 3;
      this.bricksCleared = 0;
      this.paddleX = LOGICAL_WIDTH / 2;
      this.paddleW = BASE_PADDLE_W;
      this.targetPaddleW = BASE_PADDLE_W;
      this.paddleStunUntil = 0;
      this.laserExpiresAt = 0;
      this.fireExpiresAt = 0;
      this.wideExpiresAt = 0;
      this.barrierExpiresAt = 0;
      this.sparks = [];
      this.clearPopups();

      this.loadStage(1, targetPhase === "playing");
      if (targetPhase === "ready") {
        this.phase = "ready";
      }
      this.runStartMs = performance.now();
      this.pausedTotalMs = 0;
      this.emitHud();
    }

    private startGame(): void {
      if (this.phase !== "ready") return;
      this.runStartMs = performance.now();
      this.pausedTotalMs = 0;
      this.phase = "stageintro";
      this.introTimerMs = 1200;
      this.emitHud();
    }

    private togglePause(): void {
      if (this.phase === "playing") {
        this.phase = "paused";
        this.pauseStartMs = performance.now();
        this.moveLeft = false;
        this.moveRight = false;
        this.emitHud();
      } else if (this.phase === "paused") {
        const pausedDelta = performance.now() - this.pauseStartMs;
        this.pausedTotalMs += pausedDelta;
        if (this.laserExpiresAt > 0) this.laserExpiresAt += pausedDelta;
        if (this.fireExpiresAt > 0) this.fireExpiresAt += pausedDelta;
        if (this.wideExpiresAt > 0) this.wideExpiresAt += pausedDelta;
        if (this.barrierExpiresAt > 0) this.barrierExpiresAt += pausedDelta;
        this.phase = "playing";
        this.emitHud();
      }
    }

    private enforceAntiStall(ball: BallEntity): void {
      const spd = Math.hypot(ball.vx, ball.vy);
      if (spd < 1e-4) return;
      const minVy = ball.speed * 0.24;
      if (Math.abs(ball.vy) < minVy) {
        const signY = ball.vy >= 0 ? 1 : -1;
        const signX = ball.vx >= 0 ? 1 : -1;
        ball.vy = signY * minVy;
        ball.vx = signX * Math.sqrt(Math.max(1, ball.speed * ball.speed - minVy * minVy));
      } else {
        ball.vx = (ball.vx / spd) * ball.speed;
        ball.vy = (ball.vy / spd) * ball.speed;
      }
    }

    private tryFireLasers(): void {
      const now = performance.now();
      if (now >= this.laserExpiresAt) return;
      if (now - this.lastLaserShotAt < 360) return;

      this.lastLaserShotAt = now;
      soundService.playLaser();
      const offset = this.paddleW * 0.36;
      this.lasers.push(
        { alive: true, x: this.paddleX - offset, y: PADDLE_Y - 12, vy: -560 },
        { alive: true, x: this.paddleX + offset, y: PADDLE_Y - 12, vy: -560 }
      );
    }

    private rollPowerUp(): BrickPowerUpType {
      const r = Math.random();
      if (r < 0.08) return "LIFE";
      if (r < 0.28) return "MULTI";
      if (r < 0.48) return "LASER";
      if (r < 0.66) return "FIRE";
      if (r < 0.84) return "WIDE";
      return "BARRIER";
    }

    private maybeSpawnCapsule(x: number, y: number, force = false): void {
      if (!force && Math.random() > 0.22) return;
      const type = this.rollPowerUp();
      const meta = POWERUP_META[type];
      const cx = Math.max(24, Math.min(LOGICAL_WIDTH - 24, x));
      const textObj = this.add
        .text(cx, y, meta.label, {
          fontFamily: "monospace",
          fontSize: "9px",
          fontStyle: "bold",
          color: meta.colorHex,
        })
        .setOrigin(0.5)
        .setDepth(5);
      this.capsules.push({
        alive: true,
        type,
        label: meta.label,
        colorHex: meta.colorHex,
        colorNum: meta.colorNum,
        x: cx,
        y,
        vy: 128,
        textObj,
      });
    }

    private applyPowerUp(cap: PowerUpCapsule): void {
      soundService.playPowerUp();
      const now = performance.now();

      if (cap.type === "MULTI") {
        const source = this.balls.find((b) => b.alive);
        if (source) {
          source.docked = false;
          const baseAng = Math.atan2(source.vx, -source.vy);
          const offsets = [-0.35, 0.35];
          for (const off of offsets) {
            const ang = baseAng + off;
            const nb: BallEntity = {
              alive: true,
              x: source.x,
              y: source.y,
              vx: Math.sin(ang) * source.speed,
              vy: -Math.cos(ang) * source.speed,
              speed: source.speed,
              docked: false,
            };
            this.enforceAntiStall(nb);
            this.balls.push(nb);
          }
        }
        this.spawnPopup(this.paddleX, PADDLE_Y - 24, "TRIPLE BALL!", cap.colorHex);
      } else if (cap.type === "LASER") {
        this.laserExpiresAt = now + 10000;
        this.spawnPopup(this.paddleX, PADDLE_Y - 24, "TWIN LASERS!", cap.colorHex);
      } else if (cap.type === "FIRE") {
        this.fireExpiresAt = now + 8000;
        this.spawnPopup(this.paddleX, PADDLE_Y - 24, "PLASMA FIREBALL!", cap.colorHex);
      } else if (cap.type === "WIDE") {
        this.wideExpiresAt = now + 12000;
        this.targetPaddleW = WIDE_PADDLE_W;
        this.spawnPopup(this.paddleX, PADDLE_Y - 24, "WIDE PADDLE!", cap.colorHex);
      } else if (cap.type === "BARRIER") {
        this.barrierExpiresAt = now + 12000;
        this.spawnPopup(this.paddleX, PADDLE_Y - 24, "ENERGY BARRIER!", cap.colorHex);
      } else if (cap.type === "LIFE") {
        if (this.lives < this.maxLives) {
          this.lives += 1;
          this.spawnPopup(this.paddleX, PADDLE_Y - 24, "+1 EXTRA LIFE!", cap.colorHex);
        } else {
          this.score += 300;
          if (this.score > this.sessionBest) this.sessionBest = this.score;
          this.spawnPopup(this.paddleX, PADDLE_Y - 24, "+300 MAX LIFE!", cap.colorHex);
        }
      }
      this.emitHud();
    }

    private spawnBurst(x: number, y: number, color: number, count: number): void {
      if (callbacks.getReducedMotion()) return;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = 65 + Math.random() * 145;
        this.sparks.push({
          alive: true,
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          size: 3 + Math.random() * 2,
          life: 0,
          maxLife: 0.34 + Math.random() * 0.16,
        });
      }
    }

    private spawnPopup(x: number, y: number, label: string, color: string): void {
      const cx = Math.max(54, Math.min(LOGICAL_WIDTH - 54, x));
      const text = this.add
        .text(cx, Math.max(24, y), label, {
          fontFamily: "monospace",
          fontSize: "11px",
          fontStyle: "bold",
          color,
        })
        .setOrigin(0.5);
      this.popups.push({ text, life: 0 });
    }

    private damageBrick(brick: BrickEntity, damage: number): boolean {
      if (!brick.alive || brick.kind === "obsidian") return false;

      brick.hp -= damage;
      if (brick.hp > 0) {
        soundService.playArmorHit();
        brick.hitFlashUntil = performance.now() + 95;
        this.spawnBurst(brick.x, brick.y, 0xe2e8f0, 4);
        return false;
      }

      brick.alive = false;
      this.bricksCleared += 1;
      this.combo += 1;
      const pts = brick.points + Math.min(120, this.combo * 10);
      this.score += pts;
      if (this.score > this.sessionBest) this.sessionBest = this.score;

      if (brick.kind === "nitro" && !brick.detonated) {
        this.detonateNitro(brick);
      } else {
        soundService.playBrickHit(this.combo);
        this.spawnBurst(brick.x, brick.y, brick.color, 9);
      }

      this.maybeSpawnCapsule(brick.x, brick.y);
      this.emitHud();
      return true;
    }

    private detonateNitro(center: BrickEntity): void {
      center.detonated = true;
      soundService.playBrickExplode();
      this.spawnBurst(center.x, center.y, 0xfbbf24, 18);
      if (!callbacks.getReducedMotion()) {
        this.cameras.main.shake(170, 0.01);
      }

      for (const other of this.bricks) {
        if (!other.alive || other.id === center.id || other.kind === "obsidian") {
          continue;
        }
        if (
          Math.abs(other.col - center.col) <= 1 &&
          Math.abs(other.row - center.row) <= 1
        ) {
          this.damageBrick(other, 2);
        }
      }
    }

    private checkStageCleared(): boolean {
      if (this.bossActive) return false;
      const remainingDestructible = this.bricks.some(
        (b) => b.alive && b.kind !== "obsidian"
      );
      if (!remainingDestructible) {
        this.phase = "stageclear";
        this.clearTimerMs = 1500;
        this.lasers = [];
        soundService.playLevelUp();
        this.emitHud();
        return true;
      }
      return false;
    }

    private damageBoss(dmg: number): void {
      if (!this.bossActive || this.bossHp <= 0) return;

      this.bossHp = Math.max(0, this.bossHp - dmg);
      this.bossHitFlashUntil = performance.now() + 90;
      this.score += 45;
      if (this.score > this.sessionBest) this.sessionBest = this.score;

      if (this.bossHp > 0) {
        soundService.playArmorHit();
        if (Math.random() < 0.16) {
          this.maybeSpawnCapsule(this.bossX, this.bossY + 28, true);
        }
        this.emitHud();
        return;
      }

      // Boss Defeated!
      this.bossActive = false;
      for (const b of this.bricks) b.alive = false;
      this.hazards = [];
      this.lasers = [];

      const bonus = 1000 * this.sector;
      this.score += bonus;
      if (this.score > this.sessionBest) this.sessionBest = this.score;
      if (this.lives < this.maxLives) this.lives += 1;

      soundService.playBossDefeat();
      this.spawnBurst(this.bossX, this.bossY, 0x00e5ff, 22);
      this.spawnBurst(this.bossX - 24, this.bossY, 0xff4fa3, 18);
      this.spawnBurst(this.bossX + 24, this.bossY, 0xfbbf24, 18);
      this.spawnPopup(this.bossX, this.bossY, `CORE SHATTERED +${bonus}!`, "#FDE047");

      if (!callbacks.getReducedMotion()) {
        this.cameras.main.shake(300, 0.015);
      }

      this.phase = "stageclear";
      this.clearTimerMs = 2000;
      this.emitHud();
    }

    private loseLife(): void {
      this.lives -= 1;
      this.combo = 0;
      soundService.playCrash();
      if (!callbacks.getReducedMotion()) {
        this.cameras.main.shake(170, 0.009);
      }

      if (this.lives <= 0) {
        this.triggerGameOver();
        return;
      }

      this.spawnDockedBall();
      this.emitHud();
    }

    private triggerGameOver(): void {
      if (this.phase === "gameover") return;
      this.phase = "gameover";
      this.gameOverAt = performance.now();
      this.moveLeft = false;
      this.moveRight = false;
      if (this.score > this.sessionBest) {
        this.sessionBest = this.score;
      }

      const durationSeconds = Math.max(
        1,
        Math.round((performance.now() - this.runStartMs - this.pausedTotalMs) / 1000)
      );
      this.emitHud();
      callbacks.onGameOver({
        score: this.score,
        sector: this.sector,
        stage: this.stage,
        bricksCleared: this.bricksCleared,
        durationSeconds,
      });
    }

    private emitHud(): void {
      const def = getStageDefinition(this.stage);
      const now = performance.now();

      let activeTimedLabel: string | null = null;
      let activeTimedColor = "#00E5FF";
      let timedRemainingMs = 0;
      let timedDurationMs = 1;

      const timers = [
        {
          label: "FIREBALL",
          color: "#FBBF24",
          rem: this.fireExpiresAt - now,
          dur: 8000,
        },
        {
          label: "LASER",
          color: "#00E5FF",
          rem: this.laserExpiresAt - now,
          dur: 10000,
        },
        {
          label: "BARRIER",
          color: "#9B5CFF",
          rem: this.barrierExpiresAt - now,
          dur: 12000,
        },
        {
          label: "WIDE",
          color: "#34D399",
          rem: this.wideExpiresAt - now,
          dur: 12000,
        },
      ].filter((t) => t.rem > 0);

      if (timers.length > 0) {
        timers.sort((a, b) => a.rem - b.rem);
        const top = timers[timers.length - 1];
        activeTimedLabel = top.label;
        activeTimedColor = top.color;
        timedRemainingMs = top.rem;
        timedDurationMs = top.dur;
      }

      callbacks.onHudChange({
        phase: this.phase,
        score: this.score,
        sessionBest: this.sessionBest,
        sector: this.sector,
        stage: this.stage,
        stageName: def.name,
        stageSubtitle: def.subtitle,
        lives: Math.max(0, this.lives),
        maxLives: this.maxLives,
        combo: this.combo,
        bricksCleared: this.bricksCleared,
        activeTimedLabel,
        activeTimedColor,
        timedRemainingMs,
        timedDurationMs,
        bossActive: this.bossActive,
        bossHp: this.bossHp,
        bossMaxHp: this.bossMaxHp,
      });
    }

    update(time: number, delta: number): void {
      const dtMs = Math.min(delta, 36);
      const dt = dtMs / 1000;
      const now = performance.now();

      if (this.phase === "stageintro") {
        this.updatePaddleMovement(dt, now);
        this.syncDockedBalls();
        this.introTimerMs -= dtMs;
        if (this.introTimerMs <= 0) {
          this.phase = "playing";
          this.emitHud();
        }
      } else if (this.phase === "stageclear") {
        this.clearTimerMs -= dtMs;
        if (this.clearTimerMs <= 0) {
          if (this.stage >= 5) {
            this.stage = 1;
            this.sector += 1;
          } else {
            this.stage += 1;
          }
          this.loadStage(this.stage, true);
        }
      } else if (this.phase === "playing") {
        // Expire WIDE cleanly back to base width
        this.targetPaddleW = now < this.wideExpiresAt ? WIDE_PADDLE_W : BASE_PADDLE_W;
        this.paddleW += (this.targetPaddleW - this.paddleW) * Math.min(1, dt * 10);

        if (now - this.lastHudSyncAt >= 90) {
          this.lastHudSyncAt = now;
          if (
            this.fireExpiresAt > now ||
            this.laserExpiresAt > now ||
            this.wideExpiresAt > now ||
            this.barrierExpiresAt > now
          ) {
            this.emitHud();
          }
        }

        this.updatePaddleMovement(dt, now);
        this.syncDockedBalls();

        // Auto-fire twin lasers when active & at least one ball is undocked
        if (
          now < this.laserExpiresAt &&
          this.balls.some((b) => b.alive && !b.docked)
        ) {
          this.tryFireLasers();
        }

        // Stage 4 moving deflector oscillation
        if (this.deflectorActive) {
          const defSpeed = 145 * Math.pow(1.08, this.sector - 1);
          this.deflectorX += this.deflectorDir * defSpeed * dt;
          if (this.deflectorX < 88) {
            this.deflectorX = 88;
            this.deflectorDir = 1;
          } else if (this.deflectorX > LOGICAL_WIDTH - 88) {
            this.deflectorX = LOGICAL_WIDTH - 88;
            this.deflectorDir = -1;
          }
        }

        // Stage 5 Boss movement, orbiting shield bricks & pulse hazards
        if (this.bossActive && this.bossHp > 0) {
          const bossSpeed = 88 * Math.pow(1.08, this.sector - 1);
          this.bossX += this.bossDir * bossSpeed * dt;
          if (this.bossX < 130) {
            this.bossX = 130;
            this.bossDir = 1;
          } else if (this.bossX > LOGICAL_WIDTH - 130) {
            this.bossX = LOGICAL_WIDTH - 130;
            this.bossDir = -1;
          }

          for (const b of this.bricks) {
            if (!b.alive || !b.isOrbitBrick) continue;
            b.orbitAngle += dt * 1.15;
            b.x = this.bossX + Math.cos(b.orbitAngle) * 76;
            b.y = this.bossY + Math.sin(b.orbitAngle) * 58;
          }

          this.bossHazardTimerMs -= dtMs;
          if (this.bossHazardTimerMs <= 0) {
            this.bossHazardTimerMs = Math.max(1150, 1950 - (this.sector - 1) * 180);
            this.hazards.push({
              alive: true,
              x: this.bossX + (Math.random() - 0.5) * 32,
              y: this.bossY + 30,
              vy: 150 + (this.sector - 1) * 14,
            });
          }
        }

        this.updateBallsSubStepped(dt, now);
        if (this.phase === "playing") {
          this.updateLasers(dt);
        }
        if (this.phase === "playing") {
          this.updateHazards(dt);
        }
        if (this.phase === "playing") {
          this.updateCapsules(dt);
        }
      }

      // Update sparks
      for (const s of this.sparks) {
        if (!s || !s.alive) continue;
        s.life += dt;
        if (s.life >= s.maxLife) {
          s.alive = false;
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 220 * dt;
      }
      this.sparks = this.sparks.filter((s) => s && s.alive);

      // Update popups
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const item = this.popups[i];
        item.life += dt;
        item.text.y -= 26 * dt;
        item.text.setAlpha(Math.max(0, 1 - item.life / 0.75));
        if (item.life >= 0.75) {
          item.text.destroy();
          this.popups.splice(i, 1);
        }
      }

      this.drawArena(time, now);
    }

    private updatePaddleMovement(dt: number, now: number): void {
      const stunned = now < this.paddleStunUntil;
      const dir = (this.moveRight ? 1 : 0) - (this.moveLeft ? 1 : 0);
      if (dir !== 0) {
        const spd = stunned ? PADDLE_SPEED * 0.45 : PADDLE_SPEED;
        const half = this.paddleW * 0.5;
        this.paddleX = Math.max(
          20 + half,
          Math.min(LOGICAL_WIDTH - 20 - half, this.paddleX + dir * spd * dt)
        );
      }
    }

    private syncDockedBalls(): void {
      for (const b of this.balls) {
        if (b.alive && b.docked) {
          b.x = this.paddleX;
          b.y = PADDLE_Y - PADDLE_H * 0.5 - BALL_R - 1;
        }
      }
    }

    private collideBallWithRect(
      b: BallEntity,
      rx: number,
      ry: number,
      rw: number,
      rh: number,
      shouldBounce: boolean
    ): boolean {
      const halfW = rw * 0.5;
      const halfH = rh * 0.5;
      const closestX = Math.max(rx - halfW, Math.min(b.x, rx + halfW));
      const closestY = Math.max(ry - halfH, Math.min(b.y, ry + halfH));
      const dx = b.x - closestX;
      const dy = b.y - closestY;

      if (dx * dx + dy * dy > BALL_R * BALL_R) return false;

      if (shouldBounce) {
        const relX = Math.abs(b.x - rx) / Math.max(1, halfW);
        const relY = Math.abs(b.y - ry) / Math.max(1, halfH);
        if (relX > relY) {
          b.vx = (b.x >= rx ? 1 : -1) * Math.abs(b.vx);
          b.x = rx + (b.x >= rx ? 1 : -1) * (halfW + BALL_R + 0.5);
        } else {
          b.vy = (b.y >= ry ? 1 : -1) * Math.abs(b.vy);
          b.y = ry + (b.y >= ry ? 1 : -1) * (halfH + BALL_R + 0.5);
        }
        this.enforceAntiStall(b);
      }
      return true;
    }

    private updateBallsSubStepped(dt: number, now: number): void {
      const isFireball = now < this.fireExpiresAt;
      const barrierUp = now < this.barrierExpiresAt;
      const subSteps = 2;
      const subDt = dt / subSteps;

      for (let step = 0; step < subSteps; step++) {
        if (this.phase !== "playing") return;

        for (const b of this.balls) {
          if (!b || !b.alive || b.docked) continue;

          b.x += b.vx * subDt;
          b.y += b.vy * subDt;

          // Wall rebounds (bounds X: 18..622, top Y: 18)
          if (b.x - BALL_R < 18) {
            b.x = 18 + BALL_R;
            b.vx = Math.abs(b.vx);
            this.enforceAntiStall(b);
          } else if (b.x + BALL_R > LOGICAL_WIDTH - 18) {
            b.x = LOGICAL_WIDTH - 18 - BALL_R;
            b.vx = -Math.abs(b.vx);
            this.enforceAntiStall(b);
          }

          if (b.y - BALL_R < 18) {
            b.y = 18 + BALL_R;
            b.vy = Math.abs(b.vy);
            this.enforceAntiStall(b);
          }

          // Floor Barrier rebound
          if (barrierUp && b.vy > 0 && b.y + BALL_R >= BARRIER_Y) {
            b.y = BARRIER_Y - BALL_R - 1;
            b.vy = -Math.abs(b.vy);
            this.enforceAntiStall(b);
            soundService.playPaddleHit();
          }

          // Paddle rebound (skill-based hit offset -> -62°..+62°)
          if (
            b.vy > 0 &&
            b.y + BALL_R >= PADDLE_Y - PADDLE_H * 0.5 &&
            b.y - BALL_R <= PADDLE_Y + PADDLE_H * 0.5 &&
            Math.abs(b.x - this.paddleX) <= this.paddleW * 0.5 + BALL_R * 0.7
          ) {
            const offset = Math.max(
              -1,
              Math.min(1, (b.x - this.paddleX) / (this.paddleW * 0.5))
            );
            const maxAngle = (62 * Math.PI) / 180;
            const bounceAngle = offset * maxAngle;
            b.vx = Math.sin(bounceAngle) * b.speed;
            b.vy = -Math.cos(bounceAngle) * b.speed;
            b.y = PADDLE_Y - PADDLE_H * 0.5 - BALL_R - 0.5;
            this.combo = 0;
            soundService.playPaddleHit();
            this.emitHud();
          }

          // Stage 4 Moving Deflector collision
          if (this.deflectorActive) {
            const hitDef = this.collideBallWithRect(
              b,
              this.deflectorX,
              this.deflectorY,
              this.deflectorW,
              12,
              true
            );
            if (hitDef) {
              soundService.playArmorHit();
            }
          }

          // Stage 5 Boss Prism Core collision
          if (this.bossActive && this.bossHp > 0) {
            const dx = b.x - this.bossX;
            const dy = b.y - this.bossY;
            const minDist = 30 + BALL_R;
            const dist = Math.hypot(dx, dy);
            if (dist < minDist) {
              const nx = dist > 0.01 ? dx / dist : 0;
              const ny = dist > 0.01 ? dy / dist : 1;
              b.x = this.bossX + nx * (minDist + 1);
              b.y = this.bossY + ny * (minDist + 1);
              const dot = b.vx * nx + b.vy * ny;
              b.vx -= 2 * dot * nx;
              b.vy -= 2 * dot * ny;
              this.enforceAntiStall(b);

              this.damageBoss(isFireball ? 2 : 1);
              if (this.phase !== "playing") return;
            }
          }

          // Brick collisions
          for (const brick of this.bricks) {
            if (!brick.alive) continue;
            const pierceThrough =
              isFireball && brick.kind === "standard" && brick.hp <= 1;
            const hit = this.collideBallWithRect(
              b,
              brick.x,
              brick.y,
              brick.w,
              brick.h,
              !pierceThrough
            );
            if (!hit) continue;

            if (brick.kind === "obsidian") {
              soundService.playArmorHit();
              this.spawnBurst(b.x, b.y, 0x94a3b8, 3);
            } else {
              this.damageBrick(brick, isFireball ? 2 : 1);
              if (this.checkStageCleared()) return;
            }
            if (!pierceThrough) break;
          }

          // Fell below bottom pit
          if (b.y - BALL_R > LOGICAL_HEIGHT + 12) {
            b.alive = false;
          }
        }
      }

      this.balls = this.balls.filter((b) => b && b.alive);
      if (this.balls.length === 0 && this.phase === "playing") {
        this.loseLife();
      }
    }

    private updateLasers(dt: number): void {
      for (const l of this.lasers) {
        if (!l || !l.alive) continue;
        l.y += l.vy * dt;
        if (l.y < 14) {
          l.alive = false;
          continue;
        }

        if (
          this.bossActive &&
          this.bossHp > 0 &&
          Math.hypot(l.x - this.bossX, l.y - this.bossY) < 32
        ) {
          l.alive = false;
          this.damageBoss(1);
          if (this.phase !== "playing") return;
          continue;
        }

        for (const brick of this.bricks) {
          if (!brick.alive) continue;
          if (
            Math.abs(l.x - brick.x) <= brick.w * 0.5 &&
            Math.abs(l.y - brick.y) <= brick.h * 0.5 + 6
          ) {
            l.alive = false;
            if (brick.kind !== "obsidian") {
              this.damageBrick(brick, 1);
              if (this.checkStageCleared()) return;
            } else {
              soundService.playArmorHit();
            }
            break;
          }
        }
      }
      this.lasers = this.lasers.filter((l) => l && l.alive);
    }

    private updateHazards(dt: number): void {
      for (const h of this.hazards) {
        if (!h || !h.alive) continue;
        h.y += h.vy * dt;
        if (h.y > LOGICAL_HEIGHT + 14) {
          h.alive = false;
          continue;
        }

        if (
          Math.abs(h.x - this.paddleX) <= this.paddleW * 0.5 + 4 &&
          Math.abs(h.y - PADDLE_Y) <= PADDLE_H * 0.5 + 6
        ) {
          h.alive = false;
          this.paddleStunUntil = performance.now() + 900;
          this.spawnBurst(h.x, h.y, 0xff2e7a, 10);
          this.spawnPopup(this.paddleX, PADDLE_Y - 22, "PULSE SHOCK!", "#FF4FA3");
          this.loseLife();
          if (this.phase !== "playing") return;
        }
      }
      this.hazards = this.hazards.filter((h) => h && h.alive);
    }

    private updateCapsules(dt: number): void {
      for (const cap of this.capsules) {
        if (!cap || !cap.alive) continue;
        cap.y += cap.vy * dt;
        cap.textObj.setPosition(cap.x, cap.y);

        if (
          Math.abs(cap.x - this.paddleX) <= this.paddleW * 0.5 + 14 &&
          Math.abs(cap.y - PADDLE_Y) <= PADDLE_H + 10
        ) {
          this.applyPowerUp(cap);
          cap.alive = false;
          cap.textObj.destroy();
          continue;
        }

        if (cap.y > LOGICAL_HEIGHT + 14) {
          cap.alive = false;
          cap.textObj.destroy();
        }
      }
      this.capsules = this.capsules.filter((c) => c && c.alive);
    }

    private drawArena(time: number, now: number): void {
      this.bgGfx.clear();
      this.bgGfx.fillStyle(0x060814, 1);
      this.bgGfx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Subtle arena frame walls
      this.bgGfx.lineStyle(1, 0x101733, 0.8);
      for (let x = 20; x <= LOGICAL_WIDTH - 20; x += 30) {
        this.bgGfx.beginPath();
        this.bgGfx.moveTo(x, 18);
        this.bgGfx.lineTo(x, LOGICAL_HEIGHT);
        this.bgGfx.strokePath();
      }
      this.bgGfx.lineStyle(2, 0x00e5ff, 0.45);
      this.bgGfx.beginPath();
      this.bgGfx.moveTo(17, LOGICAL_HEIGHT);
      this.bgGfx.lineTo(17, 17);
      this.bgGfx.lineTo(LOGICAL_WIDTH - 17, 17);
      this.bgGfx.lineTo(LOGICAL_WIDTH - 17, LOGICAL_HEIGHT);
      this.bgGfx.strokePath();

      this.fxGfx.clear();
      const reduced = callbacks.getReducedMotion();
      const pulse = reduced ? 0.8 : 0.65 + 0.35 * Math.sin(time * 0.008);

      // Energy Floor Barrier
      if (now < this.barrierExpiresAt) {
        this.fxGfx.fillStyle(0x9b5cff, 0.35 * pulse);
        this.fxGfx.fillRect(18, BARRIER_Y - 3, LOGICAL_WIDTH - 36, 7);
        this.fxGfx.fillStyle(0xd8b4fe, 0.95);
        this.fxGfx.fillRect(18, BARRIER_Y, LOGICAL_WIDTH - 36, 2);
      }

      // Bricks
      for (const b of this.bricks) {
        if (!b.alive) continue;
        const flashing = now < b.hitFlashUntil;
        const fill = flashing
          ? 0xffffff
          : b.kind === "nitro"
            ? pulse > 0.78
              ? 0xfbbf24
              : 0xef4444
            : b.color;
        const left = b.x - b.w * 0.5;
        const top = b.y - b.h * 0.5;

        this.fxGfx.fillStyle(fill, 0.94);
        this.fxGfx.fillRoundedRect(left, top, b.w, b.h, 3);
        this.fxGfx.fillStyle(0xffffff, 0.25);
        this.fxGfx.fillRect(left + 2, top + 2, b.w - 4, 3);

        if (b.kind === "obsidian") {
          this.fxGfx.lineStyle(1.5, 0x64748b, 0.9);
          this.fxGfx.strokeRoundedRect(left, top, b.w, b.h, 3);
        } else if (b.kind === "armored" && b.hp < b.maxHp) {
          // Visible crack lines on damaged titanium armour
          this.fxGfx.lineStyle(1.6, 0x0f172a, 0.95);
          this.fxGfx.beginPath();
          this.fxGfx.moveTo(b.x - 10, top + 2);
          this.fxGfx.lineTo(b.x - 2, b.y);
          this.fxGfx.lineTo(b.x + 8, top + b.h - 2);
          this.fxGfx.strokePath();
        }
      }

      // Stage 4 Moving Deflector Bar
      if (this.deflectorActive) {
        this.fxGfx.fillStyle(0x9b5cff, 0.26);
        this.fxGfx.fillRoundedRect(
          this.deflectorX - this.deflectorW * 0.5 - 2,
          this.deflectorY - 8,
          this.deflectorW + 4,
          16,
          6
        );
        this.fxGfx.fillStyle(0x475569, 1);
        this.fxGfx.fillRoundedRect(
          this.deflectorX - this.deflectorW * 0.5,
          this.deflectorY - 6,
          this.deflectorW,
          12,
          5
        );
        this.fxGfx.lineStyle(1.5, 0x00e5ff, 0.9);
        this.fxGfx.strokeRoundedRect(
          this.deflectorX - this.deflectorW * 0.5,
          this.deflectorY - 6,
          this.deflectorW,
          12,
          5
        );
      }

      // Stage 5 Boss — The Prism Core
      if (this.bossActive && this.bossHp > 0) {
        const flash = now < this.bossHitFlashUntil;
        const coreColor = flash ? 0xffffff : 0xff4fa3;
        this.fxGfx.fillStyle(0x00e5ff, 0.16 * pulse);
        this.fxGfx.fillCircle(this.bossX, this.bossY, 42);
        this.fxGfx.lineStyle(2.5, 0x00e5ff, 0.9);
        this.fxGfx.strokeCircle(this.bossX, this.bossY, 32);
        this.fxGfx.fillStyle(coreColor, 0.95);
        this.fxGfx.fillCircle(this.bossX, this.bossY, 22);
        this.fxGfx.fillStyle(0xfef08a, pulse);
        this.fxGfx.fillCircle(this.bossX, this.bossY, 10);
      }

      // Boss falling pulse hazards
      for (const h of this.hazards) {
        if (!h.alive) continue;
        this.fxGfx.fillStyle(0xff2e7a, 0.35);
        this.fxGfx.fillCircle(h.x, h.y, 9);
        this.fxGfx.fillStyle(0xff4fa3, 1);
        this.fxGfx.fillCircle(h.x, h.y, 5);
      }

      // Laser bolts
      for (const l of this.lasers) {
        if (!l.alive) continue;
        this.fxGfx.fillStyle(0x00e5ff, 0.4);
        this.fxGfx.fillRect(l.x - 2.5, l.y - 8, 5, 16);
        this.fxGfx.fillStyle(0xe0f2fe, 1);
        this.fxGfx.fillRect(l.x - 1, l.y - 7, 2, 14);
      }

      // Capsules
      for (const cap of this.capsules) {
        if (!cap.alive) continue;
        this.fxGfx.fillStyle(cap.colorNum, 0.25);
        this.fxGfx.fillRoundedRect(cap.x - 16, cap.y - 9, 32, 18, 6);
        this.fxGfx.fillStyle(0x0b1024, 0.96);
        this.fxGfx.fillRoundedRect(cap.x - 14, cap.y - 7, 28, 14, 5);
        this.fxGfx.lineStyle(1.8, cap.colorNum, 1);
        this.fxGfx.strokeRoundedRect(cap.x - 14, cap.y - 7, 28, 14, 5);
      }

      // Paddle + twin laser turrets
      const stunned = now < this.paddleStunUntil;
      const paddleColor = stunned
        ? 0xff4fa3
        : now < this.wideExpiresAt
          ? 0x34d399
          : 0x00e5ff;
      const pLeft = this.paddleX - this.paddleW * 0.5;
      const pTop = PADDLE_Y - PADDLE_H * 0.5;

      this.fxGfx.fillStyle(paddleColor, 0.22);
      this.fxGfx.fillRoundedRect(pLeft - 3, pTop - 2, this.paddleW + 6, PADDLE_H + 4, 8);
      this.fxGfx.fillStyle(0x131b36, 1);
      this.fxGfx.fillRoundedRect(pLeft, pTop, this.paddleW, PADDLE_H, 6);
      this.fxGfx.lineStyle(2, paddleColor, 1);
      this.fxGfx.strokeRoundedRect(pLeft, pTop, this.paddleW, PADDLE_H, 6);
      this.fxGfx.fillStyle(paddleColor, 0.85);
      this.fxGfx.fillRect(this.paddleX - 14, pTop + 3, 28, 3);

      if (now < this.laserExpiresAt) {
        const off = this.paddleW * 0.36;
        this.fxGfx.fillStyle(0x00e5ff, 1);
        this.fxGfx.fillRect(this.paddleX - off - 2, pTop - 6, 4, 6);
        this.fxGfx.fillRect(this.paddleX + off - 2, pTop - 6, 4, 6);
      }

      // Balls
      const isFireball = now < this.fireExpiresAt;
      for (const b of this.balls) {
        if (!b.alive) continue;
        this.fxGfx.fillStyle(isFireball ? 0xfbbf24 : 0x00e5ff, 0.32);
        this.fxGfx.fillCircle(b.x, b.y, BALL_R + 4);
        this.fxGfx.fillStyle(isFireball ? 0xfef08a : 0xffffff, 1);
        this.fxGfx.fillCircle(b.x, b.y, BALL_R);
      }

      // Sparks
      for (const s of this.sparks) {
        if (!s.alive) continue;
        const a = Math.max(0, 1 - s.life / s.maxLife);
        this.fxGfx.fillStyle(s.color, a);
        this.fxGfx.fillRect(s.x - s.size * 0.5, s.y - s.size * 0.5, s.size, s.size);
      }
    }
  };
}
