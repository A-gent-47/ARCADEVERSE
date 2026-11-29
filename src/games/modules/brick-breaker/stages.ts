export type BrickKind = "standard" | "armored" | "nitro" | "obsidian";

export interface BrickSpec {
  col: number;
  row: number;
  kind: BrickKind;
  hp: number;
  color: number;
  points: number;
}

export interface StageDefinition {
  stageNumber: 1 | 2 | 3 | 4 | 5;
  name: string;
  subtitle: string;
  isBoss: boolean;
  hasMovingDeflector: boolean;
  bricks: readonly BrickSpec[];
}

export const BRICK_COLS = 11;
export const BRICK_W = 48;
export const BRICK_H = 19;
export const BRICK_GAP_X = 4;
export const BRICK_GAP_Y = 4;
export const BRICK_GRID_LEFT = 36;
export const BRICK_GRID_TOP = 42;

const ROW_COLORS = [
  0xff4fa3, // Pink
  0x9b5cff, // Purple
  0x00e5ff, // Cyan
  0x34d399, // Emerald
  0xfbbf24, // Gold
  0xfb923c, // Amber
] as const;

function makeStandard(col: number, row: number): BrickSpec {
  return {
    col,
    row,
    kind: "standard",
    hp: 1,
    color: ROW_COLORS[row % ROW_COLORS.length],
    points: (6 - Math.min(5, row)) * 15,
  };
}

function makeArmored(col: number, row: number, hp = 2): BrickSpec {
  return {
    col,
    row,
    kind: "armored",
    hp,
    color: 0xcbd5e1,
    points: 90,
  };
}

function makeNitro(col: number, row: number): BrickSpec {
  return {
    col,
    row,
    kind: "nitro",
    hp: 1,
    color: 0xf97316,
    points: 110,
  };
}

function makeObsidian(col: number, row: number): BrickSpec {
  return {
    col,
    row,
    kind: "obsidian",
    hp: 999,
    color: 0x334155,
    points: 0,
  };
}

function buildStage1(): BrickSpec[] {
  const bricks: BrickSpec[] = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      if (r === 4 && (c === 2 || c === 5 || c === 8)) {
        bricks.push(makeArmored(c, r, 2));
      } else if (r === 2 && (c === 3 || c === 7)) {
        bricks.push(makeArmored(c, r, 2));
      } else {
        bricks.push(makeStandard(c, r));
      }
    }
  }
  return bricks;
}

function buildStage2(): BrickSpec[] {
  // Cyber Twin Towers: Obsidian bumpers creating bank-shot alleys
  const bricks: BrickSpec[] = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      if ((c === 2 || c === 8) && r >= 2 && r <= 4) {
        bricks.push(makeObsidian(c, r));
      } else if (r === 5 && (c === 1 || c === 9)) {
        bricks.push(makeObsidian(c, r));
      } else if (r === 0 || (c >= 4 && c <= 6 && r === 3)) {
        bricks.push(makeArmored(c, r, 2));
      } else if (c === 0 || c === 10 || (c >= 3 && c <= 7)) {
        bricks.push(makeStandard(c, r));
      }
    }
  }
  return bricks;
}

function buildStage3(): BrickSpec[] {
  // Nitro Vault: Armoured diamond shell protecting explosive Nitro bricks
  const bricks: BrickSpec[] = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      const dx = Math.abs(c - 5);
      const dy = Math.abs(r - 2.5);
      const dist = dx + dy * 1.1;
      if (dist > 5.4) continue;

      if ((r === 2 || r === 3) && (c === 4 || c === 5 || c === 6)) {
        bricks.push(makeNitro(c, r));
      } else if (dist >= 3.8) {
        bricks.push(makeArmored(c, r, 2));
      } else {
        bricks.push(makeStandard(c, r));
      }
    }
  }
  return bricks;
}

function buildStage4(): BrickSpec[] {
  // Moving Fortress: Staggered armoured lanes + mid-field moving deflector bar
  const bricks: BrickSpec[] = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      if ((r + c) % 2 === 1 && r >= 4) continue;
      if (r === 1 && (c === 2 || c === 8)) {
        bricks.push(makeNitro(c, r));
      } else if (r === 0 || r === 3) {
        bricks.push(makeArmored(c, r, c % 3 === 0 ? 3 : 2));
      } else {
        bricks.push(makeStandard(c, r));
      }
    }
  }
  return bricks;
}

export const SECTOR_STAGES: readonly StageDefinition[] = [
  {
    stageNumber: 1,
    name: "PRISM GATE",
    subtitle: "Warm-up neon layers & titanium plates",
    isBoss: false,
    hasMovingDeflector: false,
    bricks: buildStage1(),
  },
  {
    stageNumber: 2,
    name: "CYBER TWIN TOWERS",
    subtitle: "Bank shots around obsidian bumpers",
    isBoss: false,
    hasMovingDeflector: false,
    bricks: buildStage2(),
  },
  {
    stageNumber: 3,
    name: "NITRO VAULT",
    subtitle: "Crack the shell to detonate chain blasts",
    isBoss: false,
    hasMovingDeflector: false,
    bricks: buildStage3(),
  },
  {
    stageNumber: 4,
    name: "MOVING FORTRESS",
    subtitle: "Thread shots past the oscillating deflector",
    isBoss: false,
    hasMovingDeflector: true,
    bricks: buildStage4(),
  },
  {
    stageNumber: 5,
    name: "THE PRISM CORE",
    subtitle: "Shatter the orbiting shield & Core",
    isBoss: true,
    hasMovingDeflector: false,
    bricks: [],
  },
] as const;

export function getStageDefinition(stageNumber: number): StageDefinition {
  const idx = ((stageNumber - 1) % 5 + 5) % 5;
  return SECTOR_STAGES[idx];
}
