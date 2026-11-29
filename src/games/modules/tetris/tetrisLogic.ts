export type TetrominoType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
export type TetrisCell = TetrominoType | null;
export type TetrisGrid = TetrisCell[][];

export const TETRIS_COLS = 10;
export const TETRIS_ROWS = 20;

export const TETROMINO_COLORS: Record<
  TetrominoType,
  { fill: number; hi: number; lo: number; hex: string }
> = {
  I: { fill: 0x00e5ff, hi: 0xa5f3fc, lo: 0x0284c7, hex: "#00E5FF" },
  O: { fill: 0xfbbf24, hi: 0xfef08a, lo: 0xd97706, hex: "#FBBF24" },
  T: { fill: 0x9b5cff, hi: 0xd8b4fe, lo: 0x6d28d9, hex: "#9B5CFF" },
  S: { fill: 0x34d399, hi: 0xa7f3d0, lo: 0x059669, hex: "#34D399" },
  Z: { fill: 0xff4fa3, hi: 0xfbcfe8, lo: 0xbe185d, hex: "#FF4FA3" },
  J: { fill: 0x3b82f6, hi: 0x93c5fd, lo: 0x1d4ed8, hex: "#3B82F6" },
  L: { fill: 0xfb923c, hi: 0xfed7aa, lo: 0xc2410c, hex: "#FB923C" },
};

type ShapeMatrix = readonly (readonly number[])[];

// 4 rotation states per piece (0 = spawn, 1 = R, 2 = 2, 3 = L)
export const TETROMINO_SHAPES: Record<
  TetrominoType,
  readonly [ShapeMatrix, ShapeMatrix, ShapeMatrix, ShapeMatrix]
> = {
  I: [
    [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
    ],
    [
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
    ],
  ],
  O: [
    [
      [0, 1, 1, 0],
      [0, 1, 1, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 1, 1, 0],
      [0, 1, 1, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 1, 1, 0],
      [0, 1, 1, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 1, 1, 0],
      [0, 1, 1, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  ],
  T: [
    [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 1, 0],
      [1, 1, 0],
      [0, 1, 0],
    ],
  ],
  S: [
    [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 1],
      [0, 0, 1],
    ],
    [
      [0, 0, 0],
      [0, 1, 1],
      [1, 1, 0],
    ],
    [
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
    ],
  ],
  Z: [
    [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    [
      [0, 0, 0],
      [1, 1, 0],
      [0, 1, 1],
    ],
    [
      [0, 1, 0],
      [1, 1, 0],
      [1, 0, 0],
    ],
  ],
  J: [
    [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 1],
      [0, 1, 0],
      [0, 1, 0],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 1],
    ],
    [
      [0, 1, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  ],
  L: [
    [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 1, 0],
      [0, 1, 1],
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [1, 0, 0],
    ],
    [
      [1, 1, 0],
      [0, 1, 0],
      [0, 1, 0],
    ],
  ],
};

const ALL_TYPES: readonly TetrominoType[] = ["I", "O", "T", "S", "Z", "J", "L"];

const SRS_KICK_OFFSETS: readonly (readonly [number, number])[] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [-2, 0],
  [2, 0],
];

export function createEmptyGrid(): TetrisGrid {
  return Array.from({ length: TETRIS_ROWS }, () =>
    Array<TetrisCell>(TETRIS_COLS).fill(null)
  );
}

export function createShuffledBag(): TetrominoType[] {
  const bag: TetrominoType[] = [...ALL_TYPES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = bag[i];
    bag[i] = bag[j];
    bag[j] = tmp;
  }
  return bag;
}

export function getShapeMatrix(
  type: TetrominoType,
  rotation: number
): ShapeMatrix {
  const normalized = ((rotation % 4) + 4) % 4;
  return TETROMINO_SHAPES[type][normalized];
}

export function canPlacePiece(
  grid: TetrisGrid,
  type: TetrominoType,
  rotation: number,
  px: number,
  py: number
): boolean {
  const matrix = getShapeMatrix(type, rotation);
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const gx = px + c;
      const gy = py + r;
      if (gx < 0 || gx >= TETRIS_COLS || gy >= TETRIS_ROWS) {
        return false;
      }
      if (gy >= 0 && grid[gy][gx] !== null) {
        return false;
      }
    }
  }
  return true;
}

export function tryRotateWithKicks(
  grid: TetrisGrid,
  type: TetrominoType,
  currentRotation: number,
  px: number,
  py: number,
  dir: 1 | -1
): { rotation: number; x: number; y: number } | null {
  const nextRotation = (((currentRotation + dir) % 4) + 4) % 4;
  for (const [kx, ky] of SRS_KICK_OFFSETS) {
    const nx = px + kx;
    const ny = py + ky;
    if (canPlacePiece(grid, type, nextRotation, nx, ny)) {
      return { rotation: nextRotation, x: nx, y: ny };
    }
  }
  return null;
}

export function getGhostY(
  grid: TetrisGrid,
  type: TetrominoType,
  rotation: number,
  px: number,
  py: number
): number {
  let gy = py;
  while (canPlacePiece(grid, type, rotation, px, gy + 1)) {
    gy += 1;
  }
  return gy;
}

export function lockPieceIntoGrid(
  grid: TetrisGrid,
  type: TetrominoType,
  rotation: number,
  px: number,
  py: number
): { nextGrid: TetrisGrid; toppedOut: boolean } {
  const nextGrid = grid.map((row) => [...row]);
  const matrix = getShapeMatrix(type, rotation);
  let toppedOut = false;

  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const gx = px + c;
      const gy = py + r;
      if (gy < 0) {
        toppedOut = true;
      } else if (gy < TETRIS_ROWS && gx >= 0 && gx < TETRIS_COLS) {
        nextGrid[gy][gx] = type;
      }
    }
  }

  return { nextGrid, toppedOut };
}

export function clearCompletedLines(grid: TetrisGrid): {
  nextGrid: TetrisGrid;
  clearedRows: number[];
} {
  const clearedRows: number[] = [];
  const remainingRows: TetrisCell[][] = [];

  for (let y = 0; y < TETRIS_ROWS; y++) {
    const full = grid[y].every((cell) => cell !== null);
    if (full) {
      clearedRows.push(y);
    } else {
      remainingRows.push([...grid[y]]);
    }
  }

  if (clearedRows.length === 0) {
    return { nextGrid: grid, clearedRows: [] };
  }

  const freshTop = Array.from({ length: clearedRows.length }, () =>
    Array<TetrisCell>(TETRIS_COLS).fill(null)
  );
  return {
    nextGrid: [...freshTop, ...remainingRows],
    clearedRows,
  };
}

export function getGravityIntervalMs(level: number): number {
  return Math.max(70, Math.round(780 * Math.pow(0.84, Math.max(0, level - 1))));
}

export function computeLineClearPoints(
  linesCleared: number,
  level: number,
  isBackToBackTetris: boolean,
  combo: number
): number {
  if (linesCleared <= 0) return 0;
  const baseTable: Record<number, number> = {
    1: 100,
    2: 300,
    3: 500,
    4: 800,
  };
  let pts = (baseTable[linesCleared] ?? 800) * level;
  if (linesCleared === 4 && isBackToBackTetris) {
    pts = Math.round(pts * 1.5);
  }
  if (combo >= 1) {
    pts += 50 * combo * level;
  }
  return pts;
}
