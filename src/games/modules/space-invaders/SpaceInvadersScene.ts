import type * as PhaserTypes from "phaser";
import type { PhaserNamespace } from "@/games/engine/PhaserGameHost";
import {
  ENEMY_STATS,
  getWaveDefinition,
  type EnemyKind,
} from "@/games/modules/space-invaders/waveConfigs";
import { soundService } from "@/services/audio/soundService";

export type SpaceInvadersPhase =
  | "ready"
  | "waveintro"
  | "playing"
  | "paused"
  | "waveclear"
  | "gameover";

export type PowerUpType = "SPREAD" | "RAPID" | "LASER" | "SHD" | "REPAIR";
export type ActiveWeaponType = "STANDARD" | "SPREAD" | "RAPID" | "LASER";

export interface SpaceInvadersHudSnapshot {
  phase: SpaceInvadersPhase;
  score: number;
  sessionBest: number;
  sector: number;
  wave: number;
  waveName: string;
  waveSubtitle: string;
  lives: number;
  maxLives: number;
  aliensDefeated: number;
  autoFire: boolean;
  empCharge: number; // 0..100
  activeWeapon: ActiveWeaponType;
  weaponRemainingMs: number;
  weaponDurationMs: number;
  shieldHp: number; // 0..2
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2;
}

export interface SpaceInvadersCallbacks {
  onHudChange: (snapshot: SpaceInvadersHudSnapshot) => void;
  onGameOver: (payload: {
    score: number;
    sector: number;
    wave: number;
    aliensDefeated: number;
    durationSeconds: number;
  }) => void;
  getReducedMotion: () => boolean;
}

export interface SpaceInvadersControllerHandle {
  startOrResume: () => void;
  togglePause: () => void;
  toggleAutoFire: () => void;
  triggerEmp: () => void;
  restart: () => void;
}

type ScoutState = "formation" | "telegraph" | "diving" | "rejoining";

interface EnemyEntity {
  id: number;
  row: number;
  col: number;
  kind: EnemyKind;
  points: number;
  empGain: number;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
  isEscort: boolean;
  sprite: PhaserTypes.GameObjects.Image;
  hitFlashUntil: number;
  // Scout dive state
  scoutState: ScoutState;
  telegraphUntil: number;
  diveT: number;
  diveStartX: number;
  diveStartY: number;
  diveTargetX: number;
  diveShotCount: number;
  // Gunner charge telegraph
  chargeUntil: number;
}

interface BunkerBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
  color: number;
}

interface Projectile {
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  isLaser: boolean;
  isRapid: boolean;
  piercedIds: Set<number>;
  hitBoss: boolean;
  zigPhase: number;
}

interface PowerUpCapsule {
  type: PowerUpType;
  label: string;
  colorHex: string;
  colorNum: number;
  x: number;
  y: number;
  vy: number;
  textObj: PhaserTypes.GameObjects.Text;
}

interface EmpRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  size: number;
  life: number;
  maxLife: number;
}

interface StarDot {
  x: number;
  y: number;
  r: number;
  phase: number;
}

const LOGICAL_WIDTH = 640;
const LOGICAL_HEIGHT = 480;
const PLAYER_Y = 426;
const PLAYER_W = 34;
const PLAYER_H = 16;
const PLAYER_SPEED = 325;
const GROUND_Y = 452;

const SQUID_FRAMES: readonly (readonly string[])[] = [
  [
    "...XX...",
    "..XXXX..",
    ".XXXXXX.",
    "XX.XX.XX",
    "XXXXXXXX",
    "..X..X..",
    ".X.XX.X.",
    "X.X..X.X",
  ],
  [
    "...XX...",
    "..XXXX..",
    ".XXXXXX.",
    "XX.XX.XX",
    "XXXXXXXX",
    ".X.XX.X.",
    "X......X",
    ".X....X.",
  ],
];

const CRAB_FRAMES: readonly (readonly string[])[] = [
  [
    "..X.....X..",
    "...X...X...",
    "..XXXXXXX..",
    ".XX.XXX.XX.",
    "XXXXXXXXXXX",
    "X.XXXXXXX.X",
    "X.X.....X.X",
    "...XX.XX...",
  ],
  [
    "..X.....X..",
    "X..X...X..X",
    "X.XXXXXXX.X",
    "XXX.XXX.XXX",
    "XXXXXXXXXXX",
    ".XXXXXXXXX.",
    "..X.....X..",
    ".X.......X.",
  ],
];

const OCTO_FRAMES: readonly (readonly string[])[] = [
  [
    "....XXXX....",
    ".XXXXXXXXXX.",
    "XXXXXXXXXXXX",
    "XXX..XX..XXX",
    "XXXXXXXXXXXX",
    "...XX..XX...",
    "..XX.XX.XX..",
    "XX........XX",
  ],
  [
    "....XXXX....",
    ".XXXXXXXXXX.",
    "XXXXXXXXXXXX",
    "XXX..XX..XXX",
    "XXXXXXXXXXXX",
    "..XXX..XXX..",
    ".XX..XX..XX.",
    "..XX....XX..",
  ],
];

const ELITE_FRAMES: readonly (readonly string[])[] = [
  [
    "..XX....XX..",
    ".XXXXXXXXXX.",
    "XX.XXXXXX.XX",
    "XXXXXXXXXXXX",
    "XXXX.XX.XXXX",
    ".XXXXXXXXXX.",
    "..XX.XX.XX..",
    ".XX......XX.",
  ],
  [
    "..XX....XX..",
    ".XXXXXXXXXX.",
    "XX.XXXXXX.XX",
    "XXXXXXXXXXXX",
    "XXXX.XX.XXXX",
    ".XXXXXXXXXX.",
    ".XX..XX..XX.",
    "XX........XX",
  ],
];

const SCOUT_FRAMES: readonly (readonly string[])[] = [
  [
    "....XX....",
    "...XXXX...",
    "..XXXXXX..",
    ".XXX..XXX.",
    "XXXXXXXXXX",
    "XX.XXXX.XX",
    "X...XX...X",
    "....XX....",
  ],
  [
    "....XX....",
    "...XXXX...",
    "..XXXXXX..",
    ".XXX..XXX.",
    "XXXXXXXXXX",
    ".XX.XX.XX.",
    "..X....X..",
    "....XX....",
  ],
];

const GUNNER_FRAMES: readonly (readonly string[])[] = [
  [
    "...XXXXX...",
    ".XXXXXXXXX.",
    "XX.XXXXX.XX",
    "XXXXXXXXXXX",
    ".XXX.X.XXX.",
    "XX.XXXXX.XX",
    "X..X...X..X",
    "...X...X...",
  ],
  [
    "...XXXXX...",
    ".XXXXXXXXX.",
    "XX.XXXXX.XX",
    "XXXXXXXXXXX",
    ".XXX.X.XXX.",
    "XX.XXXXX.XX",
    ".X.X...X.X.",
    "..X.....X..",
  ],
];

const POWERUP_META: Record<
  PowerUpType,
  { label: string; colorHex: string; colorNum: number }
> = {
  SPREAD: { label: "SPR", colorHex: "#00E5FF", colorNum: 0x00e5ff },
  RAPID: { label: "RPD", colorHex: "#FBBF24", colorNum: 0xfbbf24 },
  LASER: { label: "LSR", colorHex: "#A855F7", colorNum: 0xa855f7 },
  SHD: { label: "SHD", colorHex: "#34D399", colorNum: 0x34d399 },
  REPAIR: { label: "REP", colorHex: "#FF4FA3", colorNum: 0xff4fa3 },
};

export function createSpaceInvadersSceneClass(
  PhaserLib: PhaserNamespace,
  callbacks: SpaceInvadersCallbacks,
  registerController: (controller: SpaceInvadersControllerHandle | null) => void
) {
  return class SpaceInvadersScene extends PhaserLib.Scene {
    private bgGfx!: PhaserTypes.GameObjects.Graphics;
    private fxGfx!: PhaserTypes.GameObjects.Graphics;
    private popups: { text: PhaserTypes.GameObjects.Text; life: number }[] = [];

    private stars: StarDot[] = [];
    private enemies: EnemyEntity[] = [];
    private nextEnemyId = 1;
    private bunkers: BunkerBlock[] = [];
    private projectiles: Projectile[] = [];
    private capsules: PowerUpCapsule[] = [];
    private empRings: EmpRing[] = [];
    private sparks: Spark[] = [];

    private phase: SpaceInvadersPhase = "ready";
    private score = 0;
    private sessionBest = 0;
    private sector = 1;
    private wave = 1;
    private lives = 3;
    private maxLives = 4;
    private aliensDefeated = 0;
    private killStreak = 0;

    private playerX = LOGICAL_WIDTH / 2;
    private moveLeft = false;
    private moveRight = false;
    private fireHeld = false;
    private autoFire = true;
    private lastFireAt = 0;
    private invulnUntil = 0;

    private empCharge = 0;
    private activeWeapon: ActiveWeaponType = "STANDARD";
    private weaponExpiresAt = 0;
    private weaponDurationMs = 0;
    private shieldHp = 0;

    private formationOffsetX = 0;
    private formationOffsetY = 0;
    private marchDir: 1 | -1 = 1;
    private marchFrame = 0;
    private marchAccumMs = 0;
    private enemyFireAccumMs = 0;
    private scoutDiveTimerMs = 0;
    private gunnerChargeTimerMs = 0;

    private ufoActive = false;
    private ufoX = 0;
    private ufoDir: 1 | -1 = 1;
    private nextUfoAt = 0;

    // Boss state (Wave 5)
    private bossActive = false;
    private bossX = LOGICAL_WIDTH / 2;
    private bossY = 92;
    private bossDir: 1 | -1 = 1;
    private bossHp = 0;
    private bossMaxHp = 75;
    private bossPhase: 1 | 2 = 1;
    private bossHitFlashUntil = 0;
    private bossBurstAccumMs = 0;
    private bossSpreadAccumMs = 0;
    private bossEscortAccumMs = 0;
    private bossEarlyDropAwarded = false;
    private bossMidDropAwarded = false;

    private introTimerMs = 0;
    private waveClearTimerMs = 0;
    private lastHudSyncAt = 0;
    private runStartMs = 0;
    private pausedTotalMs = 0;
    private pauseStartMs = 0;
    private gameOverAt = 0;

    private keydownHandler: ((event: KeyboardEvent) => void) | null = null;
    private keyupHandler: ((event: KeyboardEvent) => void) | null = null;
    private blurHandler: (() => void) | null = null;

    constructor() {
      super({ key: "SpaceInvadersScene" });
    }

    create(): void {
      this.ensureEnemyTextures();

      this.bgGfx = this.add.graphics();
      this.fxGfx = this.add.graphics();
      this.initStars();

      this.resetSession("ready");

      this.input.on("pointerdown", () => {
        if (this.phase === "ready") {
          soundService.playClick();
          this.startGame();
        } else if (this.phase === "playing" && !this.autoFire) {
          this.tryPlayerFire();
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
            this.phase === "waveintro"
          ) {
            soundService.playClick();
            this.togglePause();
          }
          return;
        }

        if (code === "KeyF" && !event.repeat) {
          soundService.playClick();
          this.toggleAutoFire();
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
            if (performance.now() - this.gameOverAt >= 400) {
              soundService.playClick();
              this.resetSession("playing");
            }
            return;
          }
        }

        if (code === "ArrowLeft" || code === "KeyA") this.moveLeft = true;
        if (code === "ArrowRight" || code === "KeyD") this.moveRight = true;

        if (
          (code === "Space" || code === "KeyW" || code === "ArrowUp") &&
          !event.repeat
        ) {
          if (this.phase === "playing") {
            if (this.empCharge >= 100) {
              this.triggerEmp();
            } else if (!this.autoFire) {
              this.fireHeld = true;
              this.tryPlayerFire();
            }
          }
        }
      };

      this.keyupHandler = (event: KeyboardEvent) => {
        const code = event.code;
        if (code === "ArrowLeft" || code === "KeyA") this.moveLeft = false;
        if (code === "ArrowRight" || code === "KeyD") this.moveRight = false;
        if (code === "Space" || code === "KeyW" || code === "ArrowUp") {
          this.fireHeld = false;
        }
      };

      this.blurHandler = () => {
        this.moveLeft = false;
        this.moveRight = false;
        this.fireHeld = false;
      };

      window.addEventListener("keydown", this.keydownHandler);
      window.addEventListener("keyup", this.keyupHandler);
      window.addEventListener("blur", this.blurHandler);

      registerController({
        startOrResume: () => {
          if (this.phase === "ready") this.startGame();
          else if (this.phase === "paused") this.togglePause();
          else if (this.phase === "gameover") this.resetSession("playing");
        },
        togglePause: () => this.togglePause(),
        toggleAutoFire: () => this.toggleAutoFire(),
        triggerEmp: () => this.triggerEmp(),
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
      this.clearEnemies();
      this.clearCapsules();
      this.clearPopups();
      registerController(null);
    }

    private createPixelTexture(
      key: string,
      bitmap: readonly string[],
      pxSize: number,
      primaryHex: string,
      accentHex?: string
    ): void {
      if (this.textures.exists(key)) return;
      const rows = bitmap.length;
      const cols = bitmap[0]?.length ?? 8;
      const w = Math.ceil(cols * pxSize);
      const h = Math.ceil(rows * pxSize);
      const tex = this.textures.createCanvas(key, w, h);
      if (!tex) return;
      const ctx = tex.getContext();
      ctx.clearRect(0, 0, w, h);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (bitmap[r][c] === "X") {
            ctx.fillStyle = accentHex && r <= 1 ? accentHex : primaryHex;
            ctx.fillRect(
              Math.floor(c * pxSize),
              Math.floor(r * pxSize),
              Math.ceil(pxSize),
              Math.ceil(pxSize)
            );
          }
        }
      }
      tex.refresh();
    }

    private ensureEnemyTextures(): void {
      this.createPixelTexture("inv-squid-0", SQUID_FRAMES[0], 3, "#FF4FA3");
      this.createPixelTexture("inv-squid-1", SQUID_FRAMES[1], 3, "#FF4FA3");
      this.createPixelTexture("inv-crab-0", CRAB_FRAMES[0], 2.5, "#00E5FF");
      this.createPixelTexture("inv-crab-1", CRAB_FRAMES[1], 2.5, "#00E5FF");
      this.createPixelTexture("inv-octo-0", OCTO_FRAMES[0], 2.5, "#9B5CFF");
      this.createPixelTexture("inv-octo-1", OCTO_FRAMES[1], 2.5, "#9B5CFF");
      this.createPixelTexture("inv-elite-0", ELITE_FRAMES[0], 2.5, "#E2E8F0", "#FBBF24");
      this.createPixelTexture("inv-elite-1", ELITE_FRAMES[1], 2.5, "#E2E8F0", "#FBBF24");
      this.createPixelTexture("inv-scout-0", SCOUT_FRAMES[0], 2.6, "#FB7185", "#FBBF24");
      this.createPixelTexture("inv-scout-1", SCOUT_FRAMES[1], 2.6, "#FB7185", "#FBBF24");
      this.createPixelTexture("inv-gunner-0", GUNNER_FRAMES[0], 2.6, "#E879F9", "#00E5FF");
      this.createPixelTexture("inv-gunner-1", GUNNER_FRAMES[1], 2.6, "#E879F9", "#00E5FF");
    }

    private initStars(): void {
      this.stars = [];
      for (let i = 0; i < 52; i++) {
        this.stars.push({
          x: (i * 97 + 23) % LOGICAL_WIDTH,
          y: (i * 53 + 17) % (GROUND_Y - 30),
          r: i % 4 === 0 ? 1.6 : 1.0,
          phase: i * 0.7,
        });
      }
    }

    private buildBunkers(waveNum: number): void {
      this.bunkers = [];
      const def = getWaveDefinition(waveNum);
      if (def.bunkers.centers.length === 0) return;

      const { centers, cols, rows } = def.bunkers;
      const bw = 6;
      const bh = 5;

      for (const cx of centers) {
        const startX = cx - (cols * bw) / 2;
        const startY = 362;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (r === 0 && (c === 0 || c === cols - 1)) continue;
            if (r >= rows - 2 && c >= Math.floor(cols * 0.3) && c <= Math.ceil(cols * 0.65)) {
              continue;
            }
            this.bunkers.push({
              x: startX + c * bw,
              y: startY + r * bh,
              w: bw,
              h: bh,
              alive: true,
              color: r < 2 ? 0x00e5ff : 0x34d399,
            });
          }
        }
      }
    }

    private clearEnemies(): void {
      for (const e of this.enemies) {
        e.sprite.destroy();
      }
      this.enemies = [];
    }

    private clearPopups(): void {
      for (const p of this.popups) p.text.destroy();
      this.popups = [];
    }

    private clearCapsules(): void {
      for (const c of this.capsules) c.textObj.destroy();
      this.capsules = [];
    }

    private spawnWave(waveNum: number, showIntro: boolean): void {
      this.clearEnemies();
      this.clearCapsules();
      this.projectiles = [];
      this.empRings = [];
      this.formationOffsetX = 0;
      this.formationOffsetY = 0;
      this.marchDir = 1;
      this.marchFrame = 0;
      this.marchAccumMs = 0;
      this.enemyFireAccumMs = 0;
      this.scoutDiveTimerMs = 2400;
      this.gunnerChargeTimerMs = 2200;
      this.ufoActive = false;
      this.nextUfoAt = performance.now() + 9500 + Math.random() * 4500;

      this.buildBunkers(waveNum);

      const def = getWaveDefinition(waveNum);
      if (def.isBoss) {
        this.bossActive = true;
        this.bossX = LOGICAL_WIDTH / 2;
        this.bossY = 92;
        this.bossDir = 1;
        this.bossMaxHp = 75 + (this.sector - 1) * 25;
        this.bossHp = this.bossMaxHp;
        this.bossPhase = 1;
        this.bossHitFlashUntil = 0;
        this.bossBurstAccumMs = 600;
        this.bossSpreadAccumMs = 1800;
        this.bossEscortAccumMs = 3500;
        this.bossEarlyDropAwarded = false;
        this.bossMidDropAwarded = false;
      } else {
        this.bossActive = false;
        const spacingX = 46;
        const spacingY = 33;
        const startX = (LOGICAL_WIDTH - 9 * spacingX) / 2;

        for (const spec of def.enemies) {
          const stats = ENEMY_STATS[spec.kind];
          const maxHp =
            spec.kind === "elite" ? (this.sector >= 2 ? 3 : 2) : stats.baseHp;
          const ax = startX + spec.col * spacingX;
          const ay = def.startY + spec.row * spacingY;
          const sprite = this.add.image(ax, ay, `inv-${spec.kind}-0`);
          this.enemies.push({
            id: this.nextEnemyId++,
            row: spec.row,
            col: spec.col,
            kind: spec.kind,
            points: stats.points,
            empGain: stats.empGain,
            hp: maxHp,
            maxHp,
            x: ax,
            y: ay,
            w: stats.width,
            h: stats.height,
            alive: true,
            isEscort: false,
            sprite,
            hitFlashUntil: 0,
            scoutState: "formation",
            telegraphUntil: 0,
            diveT: 0,
            diveStartX: ax,
            diveStartY: ay,
            diveTargetX: this.playerX,
            diveShotCount: 0,
            chargeUntil: 0,
          });
        }
      }

      if (showIntro) {
        this.phase = "waveintro";
        this.introTimerMs = 1300;
      }
      this.emitHud();
    }

    private resetSession(targetPhase: SpaceInvadersPhase): void {
      this.score = 0;
      this.sector = 1;
      this.wave = 1;
      this.lives = 3;
      this.aliensDefeated = 0;
      this.killStreak = 0;
      this.playerX = LOGICAL_WIDTH / 2;
      this.invulnUntil = 0;
      this.empCharge = 0;
      this.activeWeapon = "STANDARD";
      this.weaponExpiresAt = 0;
      this.weaponDurationMs = 0;
      this.shieldHp = 0;
      this.sparks = [];
      this.clearPopups();

      this.spawnWave(1, targetPhase === "playing");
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
      this.phase = "waveintro";
      this.introTimerMs = 1300;
      this.emitHud();
    }

    private togglePause(): void {
      if (this.phase === "playing") {
        this.phase = "paused";
        this.pauseStartMs = performance.now();
        this.moveLeft = false;
        this.moveRight = false;
        this.fireHeld = false;
        this.emitHud();
      } else if (this.phase === "paused") {
        const pausedDelta = performance.now() - this.pauseStartMs;
        this.pausedTotalMs += pausedDelta;
        this.nextUfoAt += pausedDelta;
        if (this.activeWeapon !== "STANDARD") {
          this.weaponExpiresAt += pausedDelta;
        }
        this.phase = "playing";
        this.emitHud();
      }
    }

    private toggleAutoFire(): void {
      this.autoFire = !this.autoFire;
      this.emitHud();
    }

    private getSpeedMultiplier(): number {
      return Math.pow(1.12, this.sector - 1);
    }

    private getFormationSlotPos(enemy: EnemyEntity): { x: number; y: number } {
      const def = getWaveDefinition(this.wave);
      const spacingX = 46;
      const spacingY = 33;
      const startX = (LOGICAL_WIDTH - 9 * spacingX) / 2;
      return {
        x: startX + enemy.col * spacingX + this.formationOffsetX,
        y: def.startY + enemy.row * spacingY + this.formationOffsetY,
      };
    }

    private addProjectile(opts: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      fromPlayer: boolean;
      isLaser?: boolean;
      isRapid?: boolean;
      zigPhase?: number;
    }): void {
      this.projectiles.push({
        alive: true,
        x: opts.x,
        y: opts.y,
        vx: opts.vx,
        vy: opts.vy,
        fromPlayer: opts.fromPlayer,
        isLaser: opts.isLaser ?? false,
        isRapid: opts.isRapid ?? false,
        piercedIds: new Set(),
        hitBoss: false,
        zigPhase: opts.zigPhase ?? 0,
      });
    }

    private tryPlayerFire(): void {
      const now = performance.now();
      const cooldown =
        this.activeWeapon === "RAPID"
          ? 110
          : this.activeWeapon === "SPREAD"
            ? 265
            : this.activeWeapon === "LASER"
              ? 300
              : 220;

      if (now - this.lastFireAt < cooldown) return;

      const activePlayerBolts = this.projectiles.filter(
        (p) => p.alive && p.fromPlayer
      ).length;
      const maxBolts =
        this.activeWeapon === "SPREAD"
          ? 12
          : this.activeWeapon === "RAPID"
            ? 10
            : 6;
      if (activePlayerBolts >= maxBolts) return;

      this.lastFireAt = now;
      soundService.playLaser();

      if (this.activeWeapon === "SPREAD") {
        const angles = [-0.244, 0, 0.244]; // -14°, 0°, +14°
        const speed = 530;
        for (const ang of angles) {
          this.addProjectile({
            x: this.playerX,
            y: PLAYER_Y - 12,
            vx: Math.sin(ang) * speed,
            vy: -Math.cos(ang) * speed,
            fromPlayer: true,
          });
        }
        return;
      }

      if (this.activeWeapon === "LASER") {
        this.addProjectile({
          x: this.playerX,
          y: PLAYER_Y - 14,
          vx: 0,
          vy: -680,
          fromPlayer: true,
          isLaser: true,
        });
        return;
      }

      const isRapid = this.activeWeapon === "RAPID";
      this.addProjectile({
        x: this.playerX,
        y: PLAYER_Y - 12,
        vx: 0,
        vy: isRapid ? -720 : -540,
        fromPlayer: true,
        isRapid,
      });
    }

    private triggerEmp(): void {
      if (this.phase !== "playing" || this.empCharge < 100) return;

      this.empCharge = 0;
      soundService.playEmp();
      if (!callbacks.getReducedMotion()) {
        this.cameras.main.shake(240, 0.014);
      }

      this.empRings.push({
        x: this.playerX,
        y: PLAYER_Y,
        radius: 18,
        maxRadius: 700,
        life: 0,
        maxLife: 0.46,
      });

      // Vaporize ALL enemy projectiles on screen cleanly
      for (const p of this.projectiles) {
        if (p && p.alive && !p.fromPlayer) {
          p.alive = false;
          this.spawnBurst(p.x, p.y, 0x00e5ff, 4);
        }
      }
      this.projectiles = this.projectiles.filter((p) => p && p.alive);

      // Deal heavy AoE damage to all active enemies (without counting EMP gain back)
      for (const e of this.enemies) {
        if (!e.alive) continue;
        this.damageEnemy(e, 2, false);
      }

      // Deal chunk damage to Boss if active
      if (this.bossActive && this.bossHp > 0) {
        this.damageBoss(12, false);
      }

      this.spawnPopup(this.playerX, PLAYER_Y - 26, "EMP DISCHARGE!", "#00E5FF");
      this.emitHud();
    }

    private addEmpCharge(amount: number): void {
      this.empCharge = Math.min(100, this.empCharge + amount);
    }

    private rollPowerUpType(): PowerUpType {
      const pool: PowerUpType[] = ["SPREAD", "RAPID", "LASER", "SHD", "REPAIR"];
      return pool[Math.floor(Math.random() * pool.length)];
    }

    private spawnCapsule(x: number, y: number, forcedType?: PowerUpType): void {
      const type = forcedType ?? this.rollPowerUpType();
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
        type,
        label: meta.label,
        colorHex: meta.colorHex,
        colorNum: meta.colorNum,
        x: cx,
        y,
        vy: 118,
        textObj,
      });
    }

    private applyPowerUp(cap: PowerUpCapsule): void {
      soundService.playPowerUp();
      const now = performance.now();

      if (cap.type === "SPREAD" || cap.type === "RAPID") {
        this.activeWeapon = cap.type;
        this.weaponDurationMs = 9000;
        this.weaponExpiresAt = now + 9000;
        this.spawnPopup(this.playerX, PLAYER_Y - 24, `${cap.type}!`, cap.colorHex);
      } else if (cap.type === "LASER") {
        this.activeWeapon = "LASER";
        this.weaponDurationMs = 8000;
        this.weaponExpiresAt = now + 8000;
        this.spawnPopup(this.playerX, PLAYER_Y - 24, "LASER BEAM!", cap.colorHex);
      } else if (cap.type === "SHD") {
        this.shieldHp = 2;
        this.spawnPopup(this.playerX, PLAYER_Y - 24, "SHIELD x2!", cap.colorHex);
      } else if (cap.type === "REPAIR") {
        const damaged = this.bunkers.filter((b) => !b.alive);
        if (this.bossActive || damaged.length === 0) {
          this.score += 250;
          if (this.score > this.sessionBest) this.sessionBest = this.score;
          this.addEmpCharge(35);
          this.spawnPopup(this.playerX, PLAYER_Y - 24, "+250 +35% EMP", cap.colorHex);
        } else {
          for (const b of this.bunkers) {
            b.alive = true;
          }
          this.spawnPopup(this.playerX, PLAYER_Y - 24, "SHIELDS REPAIRED!", cap.colorHex);
        }
      }
      this.emitHud();
    }

    private damageEnemy(
      enemy: EnemyEntity,
      damage: number,
      grantEmp = true
    ): void {
      if (!enemy.alive) return;
      enemy.hp -= damage;

      if (enemy.hp > 0) {
        soundService.playArmorHit();
        enemy.hitFlashUntil = performance.now() + 130;
        enemy.sprite.setTint(0xffffff);
        this.spawnBurst(enemy.x, enemy.y, 0xfbbf24, 5);
        return;
      }

      enemy.alive = false;
      enemy.sprite.setVisible(false);
      this.aliensDefeated += 1;
      this.killStreak += 1;
      this.score += enemy.points;
      if (this.score > this.sessionBest) this.sessionBest = this.score;

      if (grantEmp) {
        this.addEmpCharge(enemy.empGain);
      }

      const stats = ENEMY_STATS[enemy.kind];
      soundService.playAlienHit();
      this.spawnBurst(enemy.x, enemy.y, stats.glowHex, 10);
      this.spawnPopup(enemy.x, enemy.y - 8, `+${enemy.points}`, stats.colorHex);

      // Earned Power-Up Drop Rules: Elite ~30%, or every 10-kill streak
      if (this.killStreak > 0 && this.killStreak % 10 === 0) {
        this.spawnCapsule(enemy.x, enemy.y);
      } else if (enemy.kind === "elite" && Math.random() < 0.3) {
        this.spawnCapsule(enemy.x, enemy.y);
      }

      this.emitHud();
    }

    private damageBoss(damage: number, grantEmp = true): void {
      if (!this.bossActive || this.bossHp <= 0) return;

      this.bossHp = Math.max(0, this.bossHp - damage);
      this.bossHitFlashUntil = performance.now() + 90;
      if (grantEmp) {
        this.addEmpCharge(4);
      }

      if (
        this.bossHp > 0 &&
        this.bossHp <= this.bossMaxHp * 0.78 &&
        !this.bossEarlyDropAwarded
      ) {
        this.bossEarlyDropAwarded = true;
        this.spawnCapsule(this.bossX, this.bossY + 26);
      }

      if (this.bossHp > 0 && this.bossHp <= this.bossMaxHp * 0.5 && this.bossPhase === 1) {
        this.bossPhase = 2;
        soundService.playLevelUp();
        this.spawnPopup(this.bossX, this.bossY + 34, "PHASE 2 OVERDRIVE!", "#FF2E7A");
        if (!this.bossMidDropAwarded) {
          this.bossMidDropAwarded = true;
          this.spawnCapsule(this.bossX, this.bossY + 26);
        }
      } else if (this.bossHp > 0) {
        soundService.playArmorHit();
      }

      if (this.bossHp <= 0) {
        this.handleBossDefeated();
      } else {
        this.emitHud();
      }
    }

    private handleBossDefeated(): void {
      this.bossActive = false;
      this.projectiles = [];
      for (const e of this.enemies) {
        if (e.alive) {
          e.alive = false;
          e.sprite.setVisible(false);
        }
      }

      const bonus = 1000 * this.sector;
      this.score += bonus;
      if (this.score > this.sessionBest) this.sessionBest = this.score;
      if (this.lives < this.maxLives) {
        this.lives += 1;
      }

      soundService.playBossDefeat();
      this.spawnBurst(this.bossX, this.bossY, 0xff4fa3, 24);
      this.spawnBurst(this.bossX - 42, this.bossY + 10, 0x00e5ff, 16);
      this.spawnBurst(this.bossX + 42, this.bossY + 10, 0xfbbf24, 16);
      this.spawnPopup(this.bossX, this.bossY, `BOSS DOWN +${bonus}!`, "#FDE047");

      if (!callbacks.getReducedMotion()) {
        this.cameras.main.shake(320, 0.016);
      }

      this.phase = "waveclear";
      this.waveClearTimerMs = 2100;
      this.emitHud();
    }

    private spawnBurst(x: number, y: number, color: number, count: number): void {
      if (callbacks.getReducedMotion()) return;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = 55 + Math.random() * 145;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          color,
          size: 2.5 + Math.random() * 2,
          life: 0,
          maxLife: 0.3 + Math.random() * 0.18,
        });
      }
    }

    private spawnPopup(x: number, y: number, label: string, color: string): void {
      const clampedX = Math.max(48, Math.min(LOGICAL_WIDTH - 48, x));
      const text = this.add
        .text(clampedX, Math.max(22, y), label, {
          fontFamily: "monospace",
          fontSize: "12px",
          fontStyle: "bold",
          color,
        })
        .setOrigin(0.5);
      this.popups.push({ text, life: 0 });
    }

    private stepFormation(): void {
      const inFormation = this.enemies.filter(
        (e) => e.alive && !e.isEscort && e.scoutState === "formation"
      );
      if (inFormation.length === 0) return;

      this.marchFrame = this.marchFrame === 0 ? 1 : 0;
      const stepX = 10 * this.marchDir;

      let hitEdge = false;
      for (const e of inFormation) {
        if (e.x + stepX < 26 || e.x + stepX > LOGICAL_WIDTH - 26) {
          hitEdge = true;
          break;
        }
      }

      if (hitEdge) {
        this.marchDir = this.marchDir === 1 ? -1 : 1;
        this.formationOffsetY += 13;
      } else {
        this.formationOffsetX += stepX;
      }

      for (const e of inFormation) {
        const slot = this.getFormationSlotPos(e);
        e.x = slot.x;
        e.y = slot.y;
        e.sprite.setPosition(e.x, e.y);
        e.sprite.setTexture(`inv-${e.kind}-${this.marchFrame}`);

        // Erode bunkers if aliens descend onto them
        if (e.y + e.h * 0.5 >= 358) {
          for (const b of this.bunkers) {
            if (!b.alive) continue;
            if (
              Math.abs(e.x - (b.x + b.w * 0.5)) < e.w * 0.6 &&
              Math.abs(e.y - (b.y + b.h * 0.5)) < e.h * 0.6
            ) {
              b.alive = false;
            }
          }
        }
        if (e.y + e.h * 0.5 >= PLAYER_Y - 12) {
          this.lives = 0;
          this.triggerGameOver();
          return;
        }
      }
    }

    private fireFormationEnemyShot(): void {
      const aliveForm = this.enemies.filter(
        (e) => e.alive && e.scoutState === "formation"
      );
      if (aliveForm.length === 0) return;

      const bottomByCol = new Map<number, EnemyEntity>();
      for (const e of aliveForm) {
        const prev = bottomByCol.get(e.col);
        if (!prev || e.row > prev.row) {
          bottomByCol.set(e.col, e);
        }
      }
      const shooters = Array.from(bottomByCol.values());
      if (shooters.length === 0) return;

      const shooter = shooters[Math.floor(Math.random() * shooters.length)];
      const boltSpeed = Math.min(340, 215 * this.getSpeedMultiplier());

      if (shooter.kind === "gunner") {
        const angles = [-0.314, 0, 0.314]; // -18°, 0°, +18°
        for (const ang of angles) {
          this.addProjectile({
            x: shooter.x,
            y: shooter.y + 12,
            vx: Math.sin(ang) * boltSpeed,
            vy: Math.cos(ang) * boltSpeed,
            fromPlayer: false,
            zigPhase: Math.random() * 6.28,
          });
        }
      } else {
        this.addProjectile({
          x: shooter.x,
          y: shooter.y + 12,
          vx: 0,
          vy: boltSpeed,
          fromPlayer: false,
          zigPhase: Math.random() * 6.28,
        });
      }
    }

    private spawnBossEscorts(): void {
      const aliveEscorts = this.enemies.filter((e) => e.alive && e.isEscort).length;
      if (aliveEscorts >= 3) return;

      const count = 2;
      const stats = ENEMY_STATS.scout;
      for (let i = 0; i < count; i++) {
        const offsetX = i === 0 ? -56 : 56;
        const sx = Math.max(36, Math.min(LOGICAL_WIDTH - 36, this.bossX + offsetX));
        const sy = this.bossY + 26;
        const sprite = this.add.image(sx, sy, "inv-scout-0");
        this.enemies.push({
          id: this.nextEnemyId++,
          row: 0,
          col: i,
          kind: "scout",
          points: 35,
          empGain: 6,
          hp: 1,
          maxHp: 1,
          x: sx,
          y: sy,
          w: stats.width,
          h: stats.height,
          alive: true,
          isEscort: true,
          sprite,
          hitFlashUntil: 0,
          scoutState: "diving",
          telegraphUntil: 0,
          diveT: 0,
          diveStartX: sx,
          diveStartY: sy,
          diveTargetX: this.playerX,
          diveShotCount: 0,
          chargeUntil: 0,
        });
      }
    }

    private damagePlayer(): void {
      const now = performance.now();
      if (now < this.invulnUntil) return;

      this.killStreak = 0;

      if (this.shieldHp > 0) {
        this.shieldHp -= 1;
        this.invulnUntil = now + 700;
        soundService.playArmorHit();
        this.spawnBurst(this.playerX, PLAYER_Y, 0x34d399, 10);
        this.spawnPopup(
          this.playerX,
          PLAYER_Y - 22,
          this.shieldHp > 0 ? "SHIELD HIT!" : "SHIELD BROKEN!",
          this.shieldHp > 0 ? "#FBBF24" : "#FB7185"
        );
        this.emitHud();
        return;
      }

      this.lives -= 1;
      this.invulnUntil = now + 1600;
      soundService.playCrash();
      this.spawnBurst(this.playerX, PLAYER_Y, 0x00e5ff, 14);
      if (!callbacks.getReducedMotion()) {
        this.cameras.main.shake(180, 0.011);
      }

      this.emitHud();
      if (this.lives <= 0) {
        this.triggerGameOver();
      }
    }

    private triggerGameOver(): void {
      if (this.phase === "gameover") return;
      this.phase = "gameover";
      this.gameOverAt = performance.now();
      this.moveLeft = false;
      this.moveRight = false;
      this.fireHeld = false;
      if (this.score > this.sessionBest) {
        this.sessionBest = this.score;
      }

      soundService.playCrash();
      const durationSeconds = Math.max(
        1,
        Math.round((performance.now() - this.runStartMs - this.pausedTotalMs) / 1000)
      );

      this.emitHud();
      callbacks.onGameOver({
        score: this.score,
        sector: this.sector,
        wave: this.wave,
        aliensDefeated: this.aliensDefeated,
        durationSeconds,
      });
    }

    private emitHud(): void {
      const def = getWaveDefinition(this.wave);
      const now = performance.now();
      const remaining =
        this.activeWeapon === "STANDARD"
          ? 0
          : Math.max(0, this.weaponExpiresAt - now);

      callbacks.onHudChange({
        phase: this.phase,
        score: this.score,
        sessionBest: this.sessionBest,
        sector: this.sector,
        wave: this.wave,
        waveName: def.name,
        waveSubtitle: def.subtitle,
        lives: Math.max(0, this.lives),
        maxLives: this.maxLives,
        aliensDefeated: this.aliensDefeated,
        autoFire: this.autoFire,
        empCharge: Math.round(this.empCharge),
        activeWeapon: this.activeWeapon,
        weaponRemainingMs: remaining,
        weaponDurationMs: this.weaponDurationMs,
        shieldHp: this.shieldHp,
        bossActive: this.bossActive,
        bossHp: this.bossHp,
        bossMaxHp: this.bossMaxHp,
        bossPhase: this.bossPhase,
      });
    }

    update(time: number, delta: number): void {
      const dtMs = Math.min(delta, 40);
      const dt = dtMs / 1000;
      const now = performance.now();

      if (this.phase === "waveintro") {
        // Player can reposition freely during brief ~1.3s wave intro banner
        const dir = (this.moveRight ? 1 : 0) - (this.moveLeft ? 1 : 0);
        if (dir !== 0) {
          this.playerX = Math.max(
            26,
            Math.min(LOGICAL_WIDTH - 26, this.playerX + dir * PLAYER_SPEED * dt)
          );
        }
        this.introTimerMs -= dtMs;
        if (this.introTimerMs <= 0) {
          this.phase = "playing";
          this.emitHud();
        }
      } else if (this.phase === "waveclear") {
        this.waveClearTimerMs -= dtMs;
        if (this.waveClearTimerMs <= 0) {
          if (this.wave >= 5) {
            this.wave = 1;
            this.sector += 1;
          } else {
            this.wave += 1;
          }
          this.spawnWave(this.wave, true);
        }
      } else if (this.phase === "playing") {
        // Expire timed weapon power-up cleanly
        if (this.activeWeapon !== "STANDARD" && now >= this.weaponExpiresAt) {
          this.activeWeapon = "STANDARD";
          this.weaponDurationMs = 0;
          this.emitHud();
        } else if (
          this.activeWeapon !== "STANDARD" &&
          now - this.lastHudSyncAt >= 90
        ) {
          this.lastHudSyncAt = now;
          this.emitHud();
        }

        // Player movement
        const dir = (this.moveRight ? 1 : 0) - (this.moveLeft ? 1 : 0);
        if (dir !== 0) {
          this.playerX = Math.max(
            26,
            Math.min(LOGICAL_WIDTH - 26, this.playerX + dir * PLAYER_SPEED * dt)
          );
        }

        // Continuous auto-fire OR manual fire
        if (this.autoFire || this.fireHeld) {
          this.tryPlayerFire();
        }

        // Reset enemy flash tints & restore cracked armour tint on Elites
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (e.hitFlashUntil > 0 && now >= e.hitFlashUntil) {
            e.hitFlashUntil = 0;
            if (e.kind === "elite" && e.hp < e.maxHp) {
              e.sprite.setTint(0xff8c42);
            } else {
              e.sprite.clearTint();
            }
          }
        }

        // Wave 5 Boss AI vs Standard Wave Formation AI
        if (this.bossActive) {
          this.updateBoss(dt, dtMs);
        } else {
          this.updateFormationWave(dt, dtMs, now);
        }

        // Mystery UFO (disabled on Boss wave to keep focus crisp)
        if (!this.bossActive) {
          if (!this.ufoActive && now >= this.nextUfoAt) {
            this.ufoActive = true;
            this.ufoDir = Math.random() < 0.5 ? 1 : -1;
            this.ufoX = this.ufoDir === 1 ? -28 : LOGICAL_WIDTH + 28;
            this.nextUfoAt = now + 13000 + Math.random() * 5000;
            soundService.playUfo();
          }
          if (this.ufoActive) {
            this.ufoX += this.ufoDir * 150 * dt;
            if (this.ufoX < -42 || this.ufoX > LOGICAL_WIDTH + 42) {
              this.ufoActive = false;
            }
          }
        }

        this.updateCapsules(dt);
        this.updateProjectiles(dt);
      }

      // Update EMP rings
      for (let i = this.empRings.length - 1; i >= 0; i--) {
        const ring = this.empRings[i];
        ring.life += dt;
        const p = Math.min(1, ring.life / ring.maxLife);
        ring.radius = ring.maxRadius * (1 - Math.pow(1 - p, 2));
        if (ring.life >= ring.maxLife) {
          this.empRings.splice(i, 1);
        }
      }

      // Update sparks
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }

      // Update popups
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const item = this.popups[i];
        item.life += dt;
        item.text.y -= 26 * dt;
        item.text.setAlpha(Math.max(0, 1 - item.life / 0.7));
        if (item.life >= 0.7) {
          item.text.destroy();
          this.popups.splice(i, 1);
        }
      }

      this.drawArena(time);
    }

    private updateBoss(dt: number, dtMs: number): void {
      if (this.bossHp <= 0) return;

      const speedMult = this.getSpeedMultiplier();
      const speed = (this.bossPhase === 2 ? 158 : 96) * speedMult;
      this.bossX += this.bossDir * speed * dt;
      if (this.bossX < 104) {
        this.bossX = 104;
        this.bossDir = 1;
      } else if (this.bossX > LOGICAL_WIDTH - 104) {
        this.bossX = LOGICAL_WIDTH - 104;
        this.bossDir = -1;
      }

      const boltSpeed = Math.min(340, 230 * speedMult);

      // Rhythmic twin-turret bursts
      this.bossBurstAccumMs -= dtMs;
      if (this.bossBurstAccumMs <= 0) {
        this.bossBurstAccumMs = Math.max(520, (this.bossPhase === 2 ? 780 : 1050) / speedMult);
        this.addProjectile({
          x: this.bossX - 54,
          y: this.bossY + 26,
          vx: 0,
          vy: boltSpeed,
          fromPlayer: false,
          zigPhase: 0,
        });
        this.addProjectile({
          x: this.bossX + 54,
          y: this.bossY + 26,
          vx: 0,
          vy: boltSpeed,
          fromPlayer: false,
          zigPhase: 1.5,
        });
      }

      // Central fan spreads (3-way Phase 1, 5-way Phase 2)
      this.bossSpreadAccumMs -= dtMs;
      if (this.bossSpreadAccumMs <= 0) {
        this.bossSpreadAccumMs = Math.max(1250, (this.bossPhase === 2 ? 1950 : 2600) / speedMult);
        const angles =
          this.bossPhase === 2
            ? [-0.48, -0.24, 0, 0.24, 0.48]
            : [-0.314, 0, 0.314];
        for (const ang of angles) {
          this.addProjectile({
            x: this.bossX,
            y: this.bossY + 30,
            vx: Math.sin(ang) * boltSpeed,
            vy: Math.cos(ang) * boltSpeed,
            fromPlayer: false,
            zigPhase: Math.random() * 6.28,
          });
        }
      }

      // Phase 2 mini Diving Drone escorts
      if (this.bossPhase === 2) {
        this.bossEscortAccumMs -= dtMs;
        if (this.bossEscortAccumMs <= 0) {
          this.bossEscortAccumMs = 5200;
          this.spawnBossEscorts();
        }
      }

      // Update any active Diving Drone escorts
      this.updateScoutsAndGunners(dt, performance.now());
    }

    private updateFormationWave(dt: number, dtMs: number, now: number): void {
      const alive = this.enemies.filter((e) => e.alive);
      if (alive.length === 0) {
        this.phase = "waveclear";
        this.waveClearTimerMs = 1450;
        this.projectiles = [];
        soundService.playLevelUp();
        this.emitHud();
        return;
      }

      const def = getWaveDefinition(this.wave);
      const totalInitial = Math.max(1, def.enemies.length);
      const speedMult = this.getSpeedMultiplier();
      const baseCadence = def.baseStepMs / speedMult;
      const stepCadence = Math.max(
        52,
        baseCadence * Math.pow(alive.length / totalInitial, 0.72)
      );

      this.marchAccumMs += dtMs;
      while (this.marchAccumMs >= stepCadence && this.phase === "playing") {
        this.marchAccumMs -= stepCadence;
        this.stepFormation();
      }

      // Enemy firing cadence
      const enemyFireCadence = Math.max(380, def.fireCadenceMs / speedMult);
      this.enemyFireAccumMs += dtMs;
      if (this.enemyFireAccumMs >= enemyFireCadence) {
        this.enemyFireAccumMs = 0;
        this.fireFormationEnemyShot();
      }

      // Diving Scout triggers
      this.scoutDiveTimerMs -= dtMs;
      if (this.scoutDiveTimerMs <= 0) {
        this.scoutDiveTimerMs = Math.max(2200, 3800 / speedMult);
        const activeDivers = this.enemies.filter(
          (e) => e.alive && e.kind === "scout" && e.scoutState !== "formation"
        ).length;
        if (activeDivers < 2) {
          const candidates = this.enemies.filter(
            (e) => e.alive && e.kind === "scout" && e.scoutState === "formation"
          );
          if (candidates.length > 0) {
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            pick.scoutState = "telegraph";
            pick.telegraphUntil = now + 450;
            pick.diveTargetX = this.playerX;
            pick.diveShotCount = 0;
          }
        }
      }

      // Gunner telegraph charge shots
      this.gunnerChargeTimerMs -= dtMs;
      if (this.gunnerChargeTimerMs <= 0) {
        this.gunnerChargeTimerMs = Math.max(2100, 3400 / speedMult);
        const gunners = this.enemies.filter(
          (e) => e.alive && e.kind === "gunner" && e.chargeUntil === 0
        );
        if (gunners.length > 0) {
          const pick = gunners[Math.floor(Math.random() * gunners.length)];
          pick.chargeUntil = now + 380;
        }
      }

      this.updateScoutsAndGunners(dt, now);
    }

    private updateScoutsAndGunners(dt: number, now: number): void {
      const boltSpeed = Math.min(340, 225 * this.getSpeedMultiplier());

      for (const e of this.enemies) {
        if (!e.alive) continue;

        // Gunner charged 3-way spread
        if (e.kind === "gunner" && e.chargeUntil > 0 && now >= e.chargeUntil) {
          e.chargeUntil = 0;
          const angles = [-0.314, 0, 0.314];
          for (const ang of angles) {
            this.addProjectile({
              x: e.x,
              y: e.y + 12,
              vx: Math.sin(ang) * boltSpeed,
              vy: Math.cos(ang) * boltSpeed,
              fromPlayer: false,
              zigPhase: Math.random() * 6.28,
            });
          }
        }

        if (e.kind !== "scout") continue;

        if (e.scoutState === "telegraph" && now >= e.telegraphUntil) {
          e.scoutState = "diving";
          e.diveT = 0;
          e.diveStartX = e.x;
          e.diveStartY = e.y;
          e.diveTargetX = this.playerX;
          e.diveShotCount = 0;
        } else if (e.scoutState === "diving") {
          e.diveT += dt * 0.56;
          const t = e.diveT;
          const curveX =
            e.diveStartX +
            (e.diveTargetX - e.diveStartX) * Math.min(1.15, t * 1.1) +
            Math.sin(t * Math.PI * 2.2) * 48;
          e.x = Math.max(22, Math.min(LOGICAL_WIDTH - 22, curveX));
          e.y = e.diveStartY + t * (GROUND_Y + 42 - e.diveStartY);
          e.sprite.setPosition(e.x, e.y);

          if (
            (e.diveShotCount === 0 && t >= 0.32) ||
            (e.diveShotCount === 1 && t >= 0.62)
          ) {
            e.diveShotCount += 1;
            const dx = this.playerX - e.x;
            const dy = Math.max(40, PLAYER_Y - e.y);
            const len = Math.hypot(dx, dy);
            this.addProjectile({
              x: e.x,
              y: e.y + 10,
              vx: (dx / len) * boltSpeed,
              vy: (dy / len) * boltSpeed,
              fromPlayer: false,
            });
          }

          // Collision with player during dive
          if (
            Math.abs(e.x - this.playerX) < (e.w + PLAYER_W) * 0.42 &&
            Math.abs(e.y - PLAYER_Y) < (e.h + PLAYER_H) * 0.5
          ) {
            this.damageEnemy(e, e.hp, false);
            this.damagePlayer();
            continue;
          }

          if (e.y > GROUND_Y + 24) {
            if (e.isEscort) {
              e.alive = false;
              e.sprite.setVisible(false);
            } else {
              e.y = -20;
              e.scoutState = "rejoining";
            }
          }
        } else if (e.scoutState === "rejoining") {
          const slot = this.getFormationSlotPos(e);
          const dx = slot.x - e.x;
          const dy = slot.y - e.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 6) {
            e.x = slot.x;
            e.y = slot.y;
            e.scoutState = "formation";
          } else {
            const rejoinSpeed = 240 * dt;
            e.x += (dx / dist) * Math.min(dist, rejoinSpeed);
            e.y += (dy / dist) * Math.min(dist, rejoinSpeed);
          }
          e.sprite.setPosition(e.x, e.y);
        }
      }
    }

    private updateCapsules(dt: number): void {
      for (let i = this.capsules.length - 1; i >= 0; i--) {
        const cap = this.capsules[i];
        cap.y += cap.vy * dt;
        cap.textObj.setPosition(cap.x, cap.y);

        if (
          Math.abs(cap.x - this.playerX) < 26 &&
          Math.abs(cap.y - PLAYER_Y) < 18
        ) {
          this.applyPowerUp(cap);
          cap.textObj.destroy();
          this.capsules.splice(i, 1);
          continue;
        }

        if (cap.y > GROUND_Y + 8) {
          cap.textObj.destroy();
          this.capsules.splice(i, 1);
        }
      }
    }

    private updateProjectiles(dt: number): void {
      if (this.phase !== "playing") return;

      for (let i = 0; i < this.projectiles.length; i++) {
        if (this.phase !== "playing") return;

        const p = this.projectiles[i];
        if (!p || !p.alive) continue;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.zigPhase += dt * 18;

        if (
          p.y < -18 ||
          p.y > GROUND_Y ||
          p.x < -12 ||
          p.x > LOGICAL_WIDTH + 12
        ) {
          p.alive = false;
          continue;
        }

        // Only enemy projectiles erode friendly bunkers (auto-fire passes cleanly through)
        if (!p.fromPlayer) {
          let hitBunker = false;
          for (const b of this.bunkers) {
            if (!b.alive) continue;
            if (
              p.x >= b.x - 2 &&
              p.x <= b.x + b.w + 2 &&
              p.y >= b.y - 3 &&
              p.y <= b.y + b.h + 3
            ) {
              b.alive = false;
              for (const nb of this.bunkers) {
                if (
                  nb.alive &&
                  Math.abs(nb.x - b.x) <= b.w + 1 &&
                  Math.abs(nb.y - b.y) <= b.h + 1 &&
                  Math.random() < 0.42
                ) {
                  nb.alive = false;
                }
              }
              this.spawnBurst(p.x, p.y, b.color, 5);
              hitBunker = true;
              break;
            }
          }
          if (hitBunker) {
            p.alive = false;
            continue;
          }

          // Enemy bolt hits player
          if (
            Math.abs(p.x - this.playerX) < PLAYER_W * 0.48 &&
            Math.abs(p.y - PLAYER_Y) < PLAYER_H * 0.6
          ) {
            p.alive = false;
            this.damagePlayer();
            if (this.phase !== "playing") return;
          }
          continue;
        }

        // Player bolt hits Mystery UFO (100% capsule drop!)
        if (
          this.ufoActive &&
          Math.abs(p.x - this.ufoX) < 22 &&
          Math.abs(p.y - 28) < 12
        ) {
          const bonusPool = [150, 200, 250, 300];
          const bonus = bonusPool[Math.floor(Math.random() * bonusPool.length)];
          this.score += bonus;
          if (this.score > this.sessionBest) this.sessionBest = this.score;
          this.addEmpCharge(20);
          this.ufoActive = false;
          soundService.playScore();
          this.spawnBurst(this.ufoX, 28, 0xfbbf24, 16);
          this.spawnPopup(this.ufoX, 26, `+${bonus} UFO!`, "#FDE047");
          this.spawnCapsule(this.ufoX, 34);
          this.emitHud();
          if (!p.isLaser) {
            p.alive = false;
            continue;
          }
        }

        // Player bolt hits Wave 5 Boss
        if (
          this.bossActive &&
          this.bossHp > 0 &&
          !p.hitBoss &&
          Math.abs(p.x - this.bossX) < 82 &&
          Math.abs(p.y - this.bossY) < 28
        ) {
          p.hitBoss = true;
          this.spawnBurst(p.x, p.y, 0x00e5ff, 6);
          this.damageBoss(p.isLaser ? 2 : 1, true);
          if (this.phase !== "playing" || !this.bossActive) return;
          if (!p.isLaser) {
            p.alive = false;
            continue;
          }
        }

        // Player bolt hits active enemies
        let consumed = false;
        for (const e of this.enemies) {
          if (!e.alive || p.piercedIds.has(e.id)) continue;
          if (
            Math.abs(p.x - e.x) <= e.w * 0.56 &&
            Math.abs(p.y - e.y) <= e.h * 0.56
          ) {
            p.piercedIds.add(e.id);
            this.damageEnemy(e, p.isLaser ? 2 : 1, true);
            if (this.phase !== "playing") return;
            if (!p.isLaser) {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          p.alive = false;
          continue;
        }

        // Bolt-vs-bolt cancellation (mark both dead instead of nested splicing)
        if (!p.isLaser) {
          for (let j = 0; j < this.projectiles.length; j++) {
            if (i === j) continue;
            const other = this.projectiles[j];
            if (!other || !other.alive || other.fromPlayer) continue;
            if (Math.abs(p.x - other.x) < 7 && Math.abs(p.y - other.y) < 10) {
              this.spawnBurst(p.x, p.y, 0xfef08a, 5);
              p.alive = false;
              other.alive = false;
              break;
            }
          }
        }
      }

      if (this.phase !== "playing") return;
      this.projectiles = this.projectiles.filter((p) => p && p.alive);
    }

    private drawBoss(time: number, reduced: boolean): void {
      if (!this.bossActive || this.bossHp <= 0) return;

      const now = performance.now();
      const flashing = now < this.bossHitFlashUntil;
      const isP2 = this.bossPhase === 2;
      const hullColor = flashing ? 0xffffff : isP2 ? 0x4c0d2e : 0x261248;
      const trimColor = flashing ? 0xffffff : isP2 ? 0xff2e7a : 0x9b5cff;
      const coreColor = isP2 ? 0xff2e7a : 0x00e5ff;
      const pulse = reduced ? 0.85 : 0.7 + 0.3 * Math.sin(time * (isP2 ? 0.018 : 0.008));

      const bx = this.bossX;
      const by = this.bossY;

      // Outer aura
      this.fxGfx.fillStyle(coreColor, 0.14 * pulse);
      this.fxGfx.fillEllipse(bx, by, 184, 72);

      // Wing pods & twin turrets
      this.fxGfx.fillStyle(hullColor, 1);
      this.fxGfx.fillRect(bx - 80, by - 14, 160, 28);
      this.fxGfx.fillRect(bx - 58, by - 26, 116, 48);
      this.fxGfx.fillRect(bx - 62, by + 18, 16, 14); // left turret
      this.fxGfx.fillRect(bx + 46, by + 18, 16, 14); // right turret

      this.fxGfx.lineStyle(2, trimColor, 0.95);
      this.fxGfx.strokeRect(bx - 80, by - 14, 160, 28);
      this.fxGfx.strokeRect(bx - 58, by - 26, 116, 48);

      // Pulsing central reactor core
      this.fxGfx.fillStyle(coreColor, pulse);
      this.fxGfx.fillCircle(bx, by, 14);
      this.fxGfx.fillStyle(0xffffff, 0.9);
      this.fxGfx.fillCircle(bx, by, 6);

      // Twin turret muzzle lights
      this.fxGfx.fillStyle(0xfbbf24, pulse);
      this.fxGfx.fillCircle(bx - 54, by + 28, 3.5);
      this.fxGfx.fillCircle(bx + 54, by + 28, 3.5);
    }

    private drawArena(time: number): void {
      this.bgGfx.clear();
      this.bgGfx.fillStyle(0x060814, 1);
      this.bgGfx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      const reduced = callbacks.getReducedMotion();
      for (const st of this.stars) {
        const tw = reduced ? 0.55 : 0.35 + 0.45 * Math.sin(time * 0.003 + st.phase);
        this.bgGfx.fillStyle(0xcbd5e1, tw);
        this.bgGfx.fillCircle(st.x, st.y, st.r);
      }

      // Bottom defense baseline
      this.bgGfx.fillStyle(0x00e5ff, 0.72);
      this.bgGfx.fillRect(16, GROUND_Y, LOGICAL_WIDTH - 32, 2);

      this.fxGfx.clear();

      // Scout telegraphs & Gunner charge halos
      const now = performance.now();
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.kind === "scout" && e.scoutState === "telegraph") {
          const blink = Math.floor(now / 65) % 2 === 0;
          this.fxGfx.lineStyle(2, blink ? 0xfbbf24 : 0xff2e7a, 0.95);
          this.fxGfx.strokeCircle(e.x, e.y, 18);
        }
        if (e.kind === "gunner" && e.chargeUntil > now) {
          this.fxGfx.fillStyle(0xe879f9, 0.45);
          this.fxGfx.fillCircle(e.x, e.y + 6, 11);
        }
      }

      // Bunkers
      for (const b of this.bunkers) {
        if (!b.alive) continue;
        this.fxGfx.fillStyle(b.color, 0.92);
        this.fxGfx.fillRect(b.x, b.y, b.w - 0.5, b.h - 0.5);
      }

      // Boss
      this.drawBoss(time, reduced);

      // Mystery UFO
      if (this.ufoActive) {
        const uPulse = reduced ? 0.9 : 0.7 + 0.3 * Math.sin(time * 0.015);
        this.fxGfx.fillStyle(0xff2e7a, 0.25);
        this.fxGfx.fillEllipse(this.ufoX, 28, 44, 18);
        this.fxGfx.fillStyle(0xff4fa3, 1);
        this.fxGfx.fillEllipse(this.ufoX, 28, 34, 11);
        this.fxGfx.fillStyle(0xfbbf24, uPulse);
        this.fxGfx.fillEllipse(this.ufoX, 23, 16, 7);
      }

      // Power-up capsules
      for (const cap of this.capsules) {
        this.fxGfx.fillStyle(cap.colorNum, 0.24);
        this.fxGfx.fillRoundedRect(cap.x - 16, cap.y - 9, 32, 18, 6);
        this.fxGfx.fillStyle(0x0b1024, 0.96);
        this.fxGfx.fillRoundedRect(cap.x - 14, cap.y - 7, 28, 14, 5);
        this.fxGfx.lineStyle(1.8, cap.colorNum, 1);
        this.fxGfx.strokeRoundedRect(cap.x - 14, cap.y - 7, 28, 14, 5);
      }

      // Player cannon + hexagonal shield aura
      const showPlayer =
        now >= this.invulnUntil || Math.floor(now / 85) % 2 === 0;
      if (showPlayer && this.lives > 0) {
        const cannonColor =
          this.activeWeapon === "RAPID"
            ? 0xfbbf24
            : this.activeWeapon === "LASER"
              ? 0xa855f7
              : 0x00e5ff;

        this.fxGfx.fillStyle(cannonColor, 0.22);
        this.fxGfx.fillRect(this.playerX - 18, PLAYER_Y - 6, 36, 16);
        this.fxGfx.fillStyle(cannonColor, 1);
        this.fxGfx.fillRect(this.playerX - 16, PLAYER_Y - 2, 32, 10);
        this.fxGfx.fillRect(this.playerX - 8, PLAYER_Y - 7, 16, 6);
        this.fxGfx.fillStyle(0xffffff, 0.95);
        this.fxGfx.fillRect(this.playerX - 2, PLAYER_Y - 12, 4, 7);

        if (this.shieldHp > 0) {
          const shColor = this.shieldHp >= 2 ? 0x34d399 : 0xfbbf24;
          const shAlpha = reduced ? 0.8 : 0.65 + 0.25 * Math.sin(time * 0.01);
          this.fxGfx.lineStyle(2, shColor, shAlpha);
          this.fxGfx.beginPath();
          for (let i = 0; i <= 6; i++) {
            const ang = (Math.PI * 2 * i) / 6;
            const hx = this.playerX + Math.cos(ang) * 24;
            const hy = PLAYER_Y + Math.sin(ang) * 16;
            if (i === 0) this.fxGfx.moveTo(hx, hy);
            else this.fxGfx.lineTo(hx, hy);
          }
          this.fxGfx.strokePath();
        }
      }

      // EMP shockwave rings
      for (const ring of this.empRings) {
        const alpha = Math.max(0, 1 - ring.life / ring.maxLife);
        this.fxGfx.lineStyle(5 * alpha + 1, 0x00e5ff, alpha * 0.9);
        this.fxGfx.strokeCircle(ring.x, ring.y, ring.radius);
        this.fxGfx.lineStyle(2, 0xa5f3fc, alpha * 0.6);
        this.fxGfx.strokeCircle(ring.x, ring.y, ring.radius * 0.85);
      }

      // Projectiles
      for (const p of this.projectiles) {
        if (p.fromPlayer) {
          if (p.isLaser) {
            this.fxGfx.fillStyle(0xa855f7, 0.42);
            this.fxGfx.fillRect(p.x - 4, p.y - 16, 8, 32);
            this.fxGfx.fillStyle(0xf3e8ff, 1);
            this.fxGfx.fillRect(p.x - 1.6, p.y - 15, 3.2, 30);
          } else if (p.isRapid) {
            this.fxGfx.fillStyle(0xfbbf24, 0.35);
            this.fxGfx.fillRect(p.x - 2.5, p.y - 8, 5, 16);
            this.fxGfx.fillStyle(0xfef08a, 1);
            this.fxGfx.fillRect(p.x - 1.2, p.y - 7, 2.4, 14);
          } else {
            this.fxGfx.fillStyle(0x00e5ff, 0.35);
            this.fxGfx.fillRect(p.x - 2.5, p.y - 7, 5, 14);
            this.fxGfx.fillStyle(0xe0f2fe, 1);
            this.fxGfx.fillRect(p.x - 1.2, p.y - 6, 2.4, 12);
          }
        } else {
          const zig = Math.sin(p.zigPhase) * 2.2;
          this.fxGfx.lineStyle(2, 0xff4fa3, 0.95);
          this.fxGfx.beginPath();
          this.fxGfx.moveTo(p.x - zig, p.y - 6);
          this.fxGfx.lineTo(p.x + zig, p.y);
          this.fxGfx.lineTo(p.x - zig, p.y + 6);
          this.fxGfx.strokePath();
        }
      }

      // Sparks
      for (const s of this.sparks) {
        const a = Math.max(0, 1 - s.life / s.maxLife);
        this.fxGfx.fillStyle(s.color, a);
        this.fxGfx.fillRect(s.x - s.size * 0.5, s.y - s.size * 0.5, s.size, s.size);
      }
    }
  };
}
