import type * as PhaserTypes from "phaser";
import type { PhaserNamespace } from "@/games/engine/PhaserGameHost";
import {
  canPlacePiece,
  clearCompletedLines,
  computeLineClearPoints,
  createEmptyGrid,
  createShuffledBag,
  getGhostY,
  getGravityIntervalMs,
  getShapeMatrix,
  lockPieceIntoGrid,
  TETRIS_COLS,
  TETRIS_ROWS,
  TETROMINO_COLORS,
  tryRotateWithKicks,
  type TetrisGrid,
  type TetrominoType,
} from "@/games/modules/tetris/tetrisLogic";
import { soundService } from "@/services/audio/soundService";

export type TetrisPhase = "ready" | "playing" | "paused" | "gameover";

export interface TetrisHudSnapshot {
  phase: TetrisPhase;
  score: number;
  sessionBest: number;
  lines: number;
  level: number;
  combo: number;
}

export interface TetrisSceneCallbacks {
  onHudChange: (snapshot: TetrisHudSnapshot) => void;
  onGameOver: (payload: {
    score: number;
    lines: number;
    level: number;
    durationSeconds: number;
  }) => void;
  getReducedMotion: () => boolean;
}

export interface TetrisControllerHandle {
  startOrResume: () => void;
  togglePause: () => void;
  restart: () => void;
}

interface DropTrailFlash {
  x: number;
  yStart: number;
  yEnd: number;
  width: number;
  color: number;
  life: number;
}

interface ShatterParticle {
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
const CELL = 22;
const BOARD_W = TETRIS_COLS * CELL; // 220
const BOARD_H = TETRIS_ROWS * CELL; // 440
const BOARD_X = Math.floor((LOGICAL_WIDTH - BOARD_W) / 2); // 210
const BOARD_Y = Math.floor((LOGICAL_HEIGHT - BOARD_H) / 2); // 20

const DAS_MS = 140;
const ARR_MS = 38;
const LOCK_DELAY_MS = 450;
const MAX_LOCK_RESETS = 12;

export function createTetrisSceneClass(
  PhaserLib: PhaserNamespace,
  callbacks: TetrisSceneCallbacks,
  registerController: (controller: TetrisControllerHandle | null) => void
) {
  return class TetrisScene extends PhaserLib.Scene {
    private staticGfx!: PhaserTypes.GameObjects.Graphics;
    private playGfx!: PhaserTypes.GameObjects.Graphics;

    private scoreText!: PhaserTypes.GameObjects.Text;
    private bestText!: PhaserTypes.GameObjects.Text;
    private levelText!: PhaserTypes.GameObjects.Text;
    private linesText!: PhaserTypes.GameObjects.Text;
    private comboText!: PhaserTypes.GameObjects.Text;
    private b2bText!: PhaserTypes.GameObjects.Text;

    private phase: TetrisPhase = "ready";
    private grid: TetrisGrid = createEmptyGrid();
    private queue: TetrominoType[] = [];
    private activeType: TetrominoType = "T";
    private activeRotation = 0;
    private activeX = 3;
    private activeY = 0;
    private holdType: TetrominoType | null = null;
    private canHold = true;

    private score = 0;
    private sessionBest = 0;
    private lines = 0;
    private level = 1;
    private combo = -1;
    private prevWasTetris = false;

    private gravityAccumMs = 0;
    private lockAccumMs = 0;
    private lockResets = 0;
    private isGrounded = false;

    private heldDir: -1 | 0 | 1 = 0;
    private dasAccumMs = 0;
    private dasFiredRepeat = false;
    private softDropHeld = false;

    private roundStartMs = 0;
    private pausedTotalMs = 0;
    private pauseStartMs = 0;
    private gameOverAt = 0;

    private dropTrails: DropTrailFlash[] = [];
    private particles: ShatterParticle[] = [];

    private keydownHandler: ((event: KeyboardEvent) => void) | null = null;
    private keyupHandler: ((event: KeyboardEvent) => void) | null = null;
    private blurHandler: (() => void) | null = null;

    constructor() {
      super({ key: "NeonTetrisScene" });
    }

    create(): void {
      this.staticGfx = this.add.graphics();
      this.playGfx = this.add.graphics();

      this.buildStaticLayout();
      this.resetGame("ready");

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
          this.resetGame("playing");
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
            if (performance.now() - this.gameOverAt > 260) {
              soundService.playClick();
              this.resetGame("playing");
            }
            return;
          }
        }

        if (this.phase !== "playing") return;

        if (!event.repeat) {
          if (code === "ArrowLeft" || code === "KeyA") {
            this.startHorizontalHold(-1);
          } else if (code === "ArrowRight" || code === "KeyD") {
            this.startHorizontalHold(1);
          } else if (
            code === "ArrowUp" ||
            code === "KeyW" ||
            code === "KeyX"
          ) {
            this.rotateActive(1);
          } else if (code === "KeyZ") {
            this.rotateActive(-1);
          } else if (code === "KeyC" || code === "ShiftLeft" || code === "ShiftRight") {
            this.holdActivePiece();
          } else if (code === "Space") {
            this.hardDropActive();
          }
        }

        if (code === "ArrowDown" || code === "KeyS") {
          this.softDropHeld = true;
        }
      };

      this.keyupHandler = (event: KeyboardEvent) => {
        const code = event.code;
        if ((code === "ArrowLeft" || code === "KeyA") && this.heldDir === -1) {
          this.heldDir = 0;
        } else if ((code === "ArrowRight" || code === "KeyD") && this.heldDir === 1) {
          this.heldDir = 0;
        } else if (code === "ArrowDown" || code === "KeyS") {
          this.softDropHeld = false;
        }
      };

      this.blurHandler = () => {
        this.heldDir = 0;
        this.softDropHeld = false;
      };

      window.addEventListener("keydown", this.keydownHandler);
      window.addEventListener("keyup", this.keyupHandler);
      window.addEventListener("blur", this.blurHandler);

      registerController({
        startOrResume: () => {
          if (this.phase === "ready") this.startGame();
          else if (this.phase === "paused") this.togglePause();
          else if (this.phase === "gameover") this.resetGame("playing");
        },
        togglePause: () => this.togglePause(),
        restart: () => this.resetGame("playing"),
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
      registerController(null);
    }

    private buildStaticLayout(): void {
      this.staticGfx.clear();

      // Backdrop
      this.staticGfx.fillStyle(0x060814, 1);
      this.staticGfx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Center 10x20 playfield backdrop + subtle grid
      this.staticGfx.fillStyle(0x090d1f, 1);
      this.staticGfx.fillRect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);

      this.staticGfx.lineStyle(1, 0x101428, 1);
      for (let c = 0; c <= TETRIS_COLS; c++) {
        const x = BOARD_X + c * CELL;
        this.staticGfx.beginPath();
        this.staticGfx.moveTo(x, BOARD_Y);
        this.staticGfx.lineTo(x, BOARD_Y + BOARD_H);
        this.staticGfx.strokePath();
      }
      for (let r = 0; r <= TETRIS_ROWS; r++) {
        const y = BOARD_Y + r * CELL;
        this.staticGfx.beginPath();
        this.staticGfx.moveTo(BOARD_X, y);
        this.staticGfx.lineTo(BOARD_X + BOARD_W, y);
        this.staticGfx.strokePath();
      }

      this.staticGfx.lineStyle(2, 0x00e5ff, 0.55);
      this.staticGfx.strokeRect(BOARD_X - 1, BOARD_Y - 1, BOARD_W + 2, BOARD_H + 2);

      // Left HUD Panels: HOLD + LEVEL/LINES/COMBO
      this.drawHudBox(18, 20, 174, 108, 0x9b5cff, "HOLD [C]");
      this.drawHudBox(18, 142, 174, 212, 0x00e5ff, "TELEMETRY");

      // Right HUD Panels: NEXT 3 + SCORE + KEY HINTS
      this.drawHudBox(448, 20, 174, 218, 0x00e5ff, "NEXT");
      this.drawHudBox(448, 252, 174, 114, 0xfbbf24, "SCORE");
      this.drawHudBox(448, 380, 174, 80, 0x475569, "CONTROLS");

      const monoLabelStyle: PhaserTypes.Types.GameObjects.Text.TextStyle = {
        fontFamily: "monospace",
        fontSize: "10px",
        color: "#94a3b8",
      };
      const monoValStyle: PhaserTypes.Types.GameObjects.Text.TextStyle = {
        fontFamily: "monospace",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#f8fafc",
      };

      this.add.text(32, 176, "LEVEL", monoLabelStyle);
      this.levelText = this.add.text(32, 190, "01", {
        ...monoValStyle,
        color: "#00e5ff",
      });

      this.add.text(32, 230, "LINES", monoLabelStyle);
      this.linesText = this.add.text(32, 244, "0", {
        ...monoValStyle,
        color: "#c084fc",
      });

      this.add.text(32, 284, "COMBO", monoLabelStyle);
      this.comboText = this.add.text(32, 298, "x0", {
        ...monoValStyle,
        color: "#ff4fa3",
      });

      this.b2bText = this.add.text(32, 332, "", {
        fontFamily: "monospace",
        fontSize: "10px",
        fontStyle: "bold",
        color: "#fde047",
      });

      this.add.text(462, 282, "CURRENT", monoLabelStyle);
      this.scoreText = this.add.text(462, 296, "0", {
        ...monoValStyle,
        color: "#fde047",
      });

      this.add.text(462, 326, "SESSION BEST", monoLabelStyle);
      this.bestText = this.add.text(462, 340, "0", {
        fontFamily: "monospace",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#34d399",
      });

      this.add.text(
        460,
        406,
        "A/D ←→  MOVE\nW/↑/X/Z SPIN\nS/↓     SOFT DROP\nSPACE   HARD DROP",
        {
          fontFamily: "monospace",
          fontSize: "10px",
          lineSpacing: 3,
          color: "#94a3b8",
        }
      );
    }

    private drawHudBox(
      x: number,
      y: number,
      w: number,
      h: number,
      borderColor: number,
      title: string
    ): void {
      this.staticGfx.fillStyle(0x0a0e21, 0.96);
      this.staticGfx.fillRoundedRect(x, y, w, h, 6);
      this.staticGfx.lineStyle(1.5, borderColor, 0.45);
      this.staticGfx.strokeRoundedRect(x, y, w, h, 6);

      this.add.text(x + 12, y + 8, title, {
        fontFamily: "monospace",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#cbd5e1",
      });
    }

    private ensureQueue(): void {
      while (this.queue.length < 7) {
        this.queue.push(...createShuffledBag());
      }
    }

    private spawnNextPiece(overrideType?: TetrominoType): boolean {
      this.ensureQueue();
      const nextType = overrideType ?? this.queue.shift() ?? "T";
      this.ensureQueue();

      this.activeType = nextType;
      this.activeRotation = 0;
      const matrix = getShapeMatrix(nextType, 0);
      this.activeX = Math.floor((TETRIS_COLS - matrix[0].length) / 2);
      this.activeY = nextType === "I" ? -1 : 0;

      this.gravityAccumMs = 0;
      this.lockAccumMs = 0;
      this.lockResets = 0;
      this.isGrounded = !canPlacePiece(
        this.grid,
        this.activeType,
        this.activeRotation,
        this.activeX,
        this.activeY + 1
      );

      if (
        !canPlacePiece(
          this.grid,
          this.activeType,
          this.activeRotation,
          this.activeX,
          this.activeY
        )
      ) {
        return false;
      }
      return true;
    }

    private resetGame(targetPhase: TetrisPhase): void {
      this.grid = createEmptyGrid();
      this.queue = createShuffledBag();
      this.holdType = null;
      this.canHold = true;

      this.score = 0;
      this.lines = 0;
      this.level = 1;
      this.combo = -1;
      this.prevWasTetris = false;

      this.heldDir = 0;
      this.dasAccumMs = 0;
      this.dasFiredRepeat = false;
      this.softDropHeld = false;
      this.dropTrails = [];
      this.particles = [];

      this.spawnNextPiece();
      this.phase = targetPhase;
      this.roundStartMs = performance.now();
      this.pausedTotalMs = 0;
      this.syncHudTexts();
    }

    private startGame(): void {
      if (this.phase !== "ready") return;
      this.phase = "playing";
      this.roundStartMs = performance.now();
      this.pausedTotalMs = 0;
      this.syncHudTexts();
    }

    private togglePause(): void {
      if (this.phase === "playing") {
        this.phase = "paused";
        this.pauseStartMs = performance.now();
        this.heldDir = 0;
        this.softDropHeld = false;
        this.syncHudTexts();
      } else if (this.phase === "paused") {
        this.pausedTotalMs += performance.now() - this.pauseStartMs;
        this.phase = "playing";
        this.syncHudTexts();
      }
    }

    private startHorizontalHold(dir: -1 | 1): void {
      this.heldDir = dir;
      this.dasAccumMs = 0;
      this.dasFiredRepeat = false;
      this.tryMoveHorizontal(dir);
    }

    private tryMoveHorizontal(dx: -1 | 1): boolean {
      if (
        canPlacePiece(
          this.grid,
          this.activeType,
          this.activeRotation,
          this.activeX + dx,
          this.activeY
        )
      ) {
        this.activeX += dx;
        soundService.playClick();
        this.resetLockDelayIfGrounded();
        return true;
      }
      return false;
    }

    private rotateActive(dir: 1 | -1): void {
      const res = tryRotateWithKicks(
        this.grid,
        this.activeType,
        this.activeRotation,
        this.activeX,
        this.activeY,
        dir
      );
      if (!res) return;
      this.activeRotation = res.rotation;
      this.activeX = res.x;
      this.activeY = res.y;
      soundService.playRotate();
      this.resetLockDelayIfGrounded();
    }

    private holdActivePiece(): void {
      if (!this.canHold) return;
      this.canHold = false;
      soundService.playMove();

      const previousHold = this.holdType;
      this.holdType = this.activeType;

      const ok = previousHold
        ? this.spawnNextPiece(previousHold)
        : this.spawnNextPiece();
      if (!ok) {
        this.triggerGameOver();
      }
    }

    private resetLockDelayIfGrounded(): void {
      this.isGrounded = !canPlacePiece(
        this.grid,
        this.activeType,
        this.activeRotation,
        this.activeX,
        this.activeY + 1
      );
      if (this.isGrounded && this.lockResets < MAX_LOCK_RESETS) {
        this.lockAccumMs = 0;
        this.lockResets += 1;
      }
    }

    private hardDropActive(): void {
      const targetY = getGhostY(
        this.grid,
        this.activeType,
        this.activeRotation,
        this.activeX,
        this.activeY
      );
      const droppedCells = Math.max(0, targetY - this.activeY);
      this.score += droppedCells * 2;
      if (this.score > this.sessionBest) {
        this.sessionBest = this.score;
      }

      if (!callbacks.getReducedMotion() && droppedCells > 0) {
        const matrix = getShapeMatrix(this.activeType, this.activeRotation);
        let minC = 4;
        let maxC = -1;
        for (let r = 0; r < matrix.length; r++) {
          for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c]) {
              if (c < minC) minC = c;
              if (c > maxC) maxC = c;
            }
          }
        }
        if (maxC >= minC) {
          this.dropTrails.push({
            x: BOARD_X + (this.activeX + minC) * CELL,
            yStart: BOARD_Y + Math.max(0, this.activeY) * CELL,
            yEnd: BOARD_Y + (targetY + 1) * CELL,
            width: (maxC - minC + 1) * CELL,
            color: TETROMINO_COLORS[this.activeType].fill,
            life: 0,
          });
        }
      }

      this.activeY = targetY;
      soundService.playHardDrop();
      this.lockActivePiece();
    }

    private spawnRowShatterParticles(clearedRows: number[]): void {
      if (callbacks.getReducedMotion()) return;
      for (const rowIdx of clearedRows) {
        const py = BOARD_Y + rowIdx * CELL + CELL * 0.5;
        for (let c = 0; c < TETRIS_COLS; c++) {
          const cellType = this.grid[rowIdx][c];
          const color = cellType ? TETROMINO_COLORS[cellType].fill : 0x00e5ff;
          const px = BOARD_X + c * CELL + CELL * 0.5;
          for (let k = 0; k < 2; k++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 60 + Math.random() * 140;
            this.particles.push({
              x: px,
              y: py,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 35,
              color,
              size: 3.5 + Math.random() * 2.5,
              life: 0,
              maxLife: 0.35 + Math.random() * 0.2,
            });
          }
        }
      }
    }

    private lockActivePiece(): void {
      const { nextGrid, toppedOut } = lockPieceIntoGrid(
        this.grid,
        this.activeType,
        this.activeRotation,
        this.activeX,
        this.activeY
      );

      if (toppedOut) {
        this.grid = nextGrid;
        this.triggerGameOver();
        return;
      }

      const { nextGrid: clearedGrid, clearedRows } = clearCompletedLines(nextGrid);
      const count = clearedRows.length;

      if (count > 0) {
        this.grid = nextGrid;
        this.spawnRowShatterParticles(clearedRows);
        this.grid = clearedGrid;

        this.combo += 1;
        const isTetris = count === 4;
        const pts = computeLineClearPoints(
          count,
          this.level,
          isTetris && this.prevWasTetris,
          this.combo
        );
        this.prevWasTetris = isTetris;
        this.score += pts;
        this.lines += count;

        const nextLevel = Math.floor(this.lines / 10) + 1;
        if (nextLevel > this.level) {
          this.level = nextLevel;
          soundService.playLevelUp();
        } else {
          soundService.playLineClear(count);
        }
      } else {
        this.grid = nextGrid;
        this.combo = -1;
      }

      if (this.score > this.sessionBest) {
        this.sessionBest = this.score;
      }

      this.canHold = true;
      const spawned = this.spawnNextPiece();
      this.syncHudTexts();

      if (!spawned) {
        this.triggerGameOver();
      }
    }

    private triggerGameOver(): void {
      this.phase = "gameover";
      this.gameOverAt = performance.now();
      this.heldDir = 0;
      this.softDropHeld = false;
      if (this.score > this.sessionBest) {
        this.sessionBest = this.score;
      }

      soundService.playCrash();
      if (!callbacks.getReducedMotion()) {
        this.cameras.main.shake(180, 0.008);
      }

      const durationSeconds = Math.max(
        1,
        Math.round((performance.now() - this.roundStartMs - this.pausedTotalMs) / 1000)
      );

      this.syncHudTexts();
      callbacks.onGameOver({
        score: this.score,
        lines: this.lines,
        level: this.level,
        durationSeconds,
      });
    }

    private syncHudTexts(): void {
      this.scoreText.setText(String(this.score));
      this.bestText.setText(String(this.sessionBest));
      this.levelText.setText(String(this.level).padStart(2, "0"));
      this.linesText.setText(String(this.lines));
      this.comboText.setText(`x${Math.max(0, this.combo)}`);
      this.b2bText.setText(this.prevWasTetris ? "B2B TETRIS READY" : "");

      callbacks.onHudChange({
        phase: this.phase,
        score: this.score,
        sessionBest: this.sessionBest,
        lines: this.lines,
        level: this.level,
        combo: Math.max(0, this.combo),
      });
    }

    update(_time: number, delta: number): void {
      const dtMs = Math.min(delta, 45);
      const dtSec = dtMs / 1000;

      if (this.phase === "playing") {
        // Horizontal DAS / ARR repeat
        if (this.heldDir !== 0) {
          this.dasAccumMs += dtMs;
          const threshold = this.dasFiredRepeat ? ARR_MS : DAS_MS;
          if (this.dasAccumMs >= threshold) {
            this.dasAccumMs -= threshold;
            this.dasFiredRepeat = true;
            this.tryMoveHorizontal(this.heldDir);
          }
        }

        this.isGrounded = !canPlacePiece(
          this.grid,
          this.activeType,
          this.activeRotation,
          this.activeX,
          this.activeY + 1
        );

        if (this.isGrounded) {
          this.lockAccumMs += dtMs;
          if (this.lockAccumMs >= LOCK_DELAY_MS) {
            this.lockActivePiece();
          }
        } else {
          this.lockAccumMs = 0;
          const stepMs = this.softDropHeld
            ? Math.min(42, getGravityIntervalMs(this.level))
            : getGravityIntervalMs(this.level);

          this.gravityAccumMs += dtMs;
          while (this.gravityAccumMs >= stepMs && this.phase === "playing") {
            this.gravityAccumMs -= stepMs;
            if (
              canPlacePiece(
                this.grid,
                this.activeType,
                this.activeRotation,
                this.activeX,
                this.activeY + 1
              )
            ) {
              this.activeY += 1;
              if (this.softDropHeld) {
                this.score += 1;
                if (this.score > this.sessionBest) {
                  this.sessionBest = this.score;
                }
                this.syncHudTexts();
              }
            } else {
              this.isGrounded = true;
              break;
            }
          }
        }
      }

      for (let i = this.dropTrails.length - 1; i >= 0; i--) {
        this.dropTrails[i].life += dtSec;
        if (this.dropTrails[i].life >= 0.16) {
          this.dropTrails.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dtSec;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.vy += 280 * dtSec;
      }

      this.renderScene();
    }

    private drawBevelBlock(
      x: number,
      y: number,
      size: number,
      type: TetrominoType,
      alpha = 1
    ): void {
      const palette = TETROMINO_COLORS[type];
      this.playGfx.fillStyle(palette.fill, alpha);
      this.playGfx.fillRect(x + 1, y + 1, size - 2, size - 2);
      this.playGfx.fillStyle(palette.hi, 0.55 * alpha);
      this.playGfx.fillRect(x + 2, y + 2, size - 4, 3);
      this.playGfx.fillRect(x + 2, y + 2, 3, size - 4);
      this.playGfx.fillStyle(palette.lo, 0.65 * alpha);
      this.playGfx.fillRect(x + 2, y + size - 5, size - 4, 3);
    }

    private drawPreviewPiece(
      type: TetrominoType,
      boxX: number,
      boxY: number,
      boxW: number,
      boxH: number,
      cellSize: number
    ): void {
      const matrix = getShapeMatrix(type, 0);
      let minC = 4,
        maxC = -1,
        minR = 4,
        maxR = -1;
      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          if (matrix[r][c]) {
            if (c < minC) minC = c;
            if (c > maxC) maxC = c;
            if (r < minR) minR = r;
            if (r > maxR) maxR = r;
          }
        }
      }
      const pw = (maxC - minC + 1) * cellSize;
      const ph = (maxR - minR + 1) * cellSize;
      const ox = boxX + (boxW - pw) * 0.5;
      const oy = boxY + (boxH - ph) * 0.5;

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          if (!matrix[r][c]) continue;
          this.drawBevelBlock(
            ox + (c - minC) * cellSize,
            oy + (r - minR) * cellSize,
            cellSize,
            type,
            0.95
          );
        }
      }
    }

    private renderScene(): void {
      this.playGfx.clear();

      // Drop trail flashes
      for (const tr of this.dropTrails) {
        const a = Math.max(0, 1 - tr.life / 0.16) * 0.25;
        this.playGfx.fillStyle(tr.color, a);
        this.playGfx.fillRect(tr.x, tr.yStart, tr.width, tr.yEnd - tr.yStart);
      }

      // Locked board cells
      for (let y = 0; y < TETRIS_ROWS; y++) {
        for (let x = 0; x < TETRIS_COLS; x++) {
          const cell = this.grid[y][x];
          if (!cell) continue;
          this.drawBevelBlock(BOARD_X + x * CELL, BOARD_Y + y * CELL, CELL, cell);
        }
      }

      // Ghost piece wireframe & Active falling piece
      if (this.phase === "playing" || this.phase === "paused") {
        const ghostY = getGhostY(
          this.grid,
          this.activeType,
          this.activeRotation,
          this.activeX,
          this.activeY
        );
        const matrix = getShapeMatrix(this.activeType, this.activeRotation);
        const ghostColor = TETROMINO_COLORS[this.activeType].fill;

        for (let r = 0; r < matrix.length; r++) {
          for (let c = 0; c < matrix[r].length; c++) {
            if (!matrix[r][c]) continue;
            const gx = this.activeX + c;
            const gy = ghostY + r;
            if (gy >= 0 && gy < TETRIS_ROWS) {
              this.playGfx.lineStyle(1.5, ghostColor, 0.45);
              this.playGfx.strokeRect(
                BOARD_X + gx * CELL + 2,
                BOARD_Y + gy * CELL + 2,
                CELL - 4,
                CELL - 4
              );
            }
          }
        }

        for (let r = 0; r < matrix.length; r++) {
          for (let c = 0; c < matrix[r].length; c++) {
            if (!matrix[r][c]) continue;
            const gx = this.activeX + c;
            const gy = this.activeY + r;
            if (gy >= 0 && gy < TETRIS_ROWS) {
              this.drawBevelBlock(
                BOARD_X + gx * CELL,
                BOARD_Y + gy * CELL,
                CELL,
                this.activeType
              );
            }
          }
        }
      }

      // HOLD piece preview (Left box)
      if (this.holdType) {
        this.drawPreviewPiece(this.holdType, 28, 48, 154, 68, 18);
      }

      // NEXT 3 pieces preview (Right box)
      for (let i = 0; i < 3; i++) {
        const nextT = this.queue[i];
        if (!nextT) continue;
        this.drawPreviewPiece(nextT, 458, 46 + i * 62, 154, 54, 15);
      }

      // Line shatter particles
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        this.playGfx.fillStyle(p.color, alpha);
        this.playGfx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
    }
  };
}
