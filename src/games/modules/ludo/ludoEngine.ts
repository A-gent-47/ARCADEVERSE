export type LudoPlayerId = 0 | 1 | 2 | 3;

export interface LudoPlayerConfig {
  id: LudoPlayerId;
  name: string;
  isBot: boolean;
  startOffset: number;
  colorHex: string;
  glowHex: string;
  yardOrigin: readonly [number, number]; // [col, row] of 6x6 yard top-left
}

export interface LudoToken {
  id: number; // 0..3
  playerId: LudoPlayerId;
  // -1 = Yard, 0..50 = outer track, 51..55 = home stretch, 56 = Home
  progress: number;
}

export interface LudoMoveOption {
  tokenId: number;
  fromProgress: number;
  toProgress: number;
}

export const LUDO_PLAYERS: readonly LudoPlayerConfig[] = [
  {
    id: 0,
    name: "YOU",
    isBot: false,
    startOffset: 0,
    colorHex: "#00E5FF",
    glowHex: "rgba(0, 229, 255, 0.75)",
    yardOrigin: [0, 9],
  },
  {
    id: 1,
    name: "BOT 1",
    isBot: true,
    startOffset: 13,
    colorHex: "#FF4FA3",
    glowHex: "rgba(255, 79, 163, 0.75)",
    yardOrigin: [0, 0],
  },
  {
    id: 2,
    name: "BOT 2",
    isBot: true,
    startOffset: 26,
    colorHex: "#FBBF24",
    glowHex: "rgba(251, 191, 36, 0.75)",
    yardOrigin: [9, 0],
  },
  {
    id: 3,
    name: "BOT 3",
    isBot: true,
    startOffset: 39,
    colorHex: "#34D399",
    glowHex: "rgba(52, 211, 153, 0.75)",
    yardOrigin: [9, 9],
  },
] as const;

// Exact 52-cell clockwise outer track on a 15x15 Ludo grid [col, row]
export const OUTER_TRACK: readonly (readonly [number, number])[] = [
  // 0..4: Bottom arm left column heading UP (0 = Cyan Start [6, 13])
  [6, 13],
  [6, 12],
  [6, 11],
  [6, 10],
  [6, 9],
  // 5..10: Left arm bottom row heading LEFT (8 = Safe Star [2, 8])
  [5, 8],
  [4, 8],
  [3, 8],
  [2, 8],
  [1, 8],
  [0, 8],
  // 11: Left outer middle turn cell
  [0, 7],
  // 12..17: Left arm top row heading RIGHT (13 = Magenta Start [1, 6])
  [0, 6],
  [1, 6],
  [2, 6],
  [3, 6],
  [4, 6],
  [5, 6],
  // 18..23: Top arm left column heading UP (21 = Safe Star [6, 2])
  [6, 5],
  [6, 4],
  [6, 3],
  [6, 2],
  [6, 1],
  [6, 0],
  // 24: Top outer middle turn cell
  [7, 0],
  // 25..30: Top arm right column heading DOWN (26 = Gold Start [8, 1])
  [8, 0],
  [8, 1],
  [8, 2],
  [8, 3],
  [8, 4],
  [8, 5],
  // 31..36: Right arm top row heading RIGHT (34 = Safe Star [12, 6])
  [9, 6],
  [10, 6],
  [11, 6],
  [12, 6],
  [13, 6],
  [14, 6],
  // 37: Right outer middle turn cell
  [14, 7],
  // 38..43: Right arm bottom row heading LEFT (39 = Emerald Start [13, 8])
  [14, 8],
  [13, 8],
  [12, 8],
  [11, 8],
  [10, 8],
  [9, 8],
  // 44..49: Bottom arm right column heading DOWN (47 = Safe Star [8, 12])
  [8, 9],
  [8, 10],
  [8, 11],
  [8, 12],
  [8, 13],
  [8, 14],
  // 50..51: Bottom middle turn + bottom-left corner
  [7, 14],
  [6, 14],
] as const;

export const HOME_STRETCHES: Record<
  LudoPlayerId,
  readonly (readonly [number, number])[]
> = {
  0: [
    [7, 13],
    [7, 12],
    [7, 11],
    [7, 10],
    [7, 9],
  ],
  1: [
    [1, 7],
    [2, 7],
    [3, 7],
    [4, 7],
    [5, 7],
  ],
  2: [
    [7, 1],
    [7, 2],
    [7, 3],
    [7, 4],
    [7, 5],
  ],
  3: [
    [13, 7],
    [12, 7],
    [11, 7],
    [10, 7],
    [9, 7],
  ],
};

export const YARD_SLOTS: Record<
  LudoPlayerId,
  readonly (readonly [number, number])[]
> = {
  0: [
    [1.8, 10.8],
    [3.8, 10.8],
    [1.8, 12.8],
    [3.8, 12.8],
  ],
  1: [
    [1.8, 1.8],
    [3.8, 1.8],
    [1.8, 3.8],
    [3.8, 3.8],
  ],
  2: [
    [10.8, 1.8],
    [12.8, 1.8],
    [10.8, 3.8],
    [12.8, 3.8],
  ],
  3: [
    [10.8, 10.8],
    [12.8, 10.8],
    [10.8, 12.8],
    [12.8, 12.8],
  ],
};

export const HOME_FINISH_SLOTS: Record<LudoPlayerId, readonly [number, number]> =
  {
    0: [7, 8.18],
    1: [5.82, 7],
    2: [7, 5.82],
    3: [8.18, 7],
  };

export const START_SQUARES: ReadonlySet<number> = new Set([0, 13, 26, 39]);
export const STAR_SQUARES: ReadonlySet<number> = new Set([8, 21, 34, 47]);
export const SAFE_SQUARES: ReadonlySet<number> = new Set([
  0, 8, 13, 21, 26, 34, 39, 47,
]);

export function createInitialTokens(): Record<LudoPlayerId, LudoToken[]> {
  return {
    0: [0, 1, 2, 3].map((id) => ({ id, playerId: 0, progress: -1 })),
    1: [0, 1, 2, 3].map((id) => ({ id, playerId: 1, progress: -1 })),
    2: [0, 1, 2, 3].map((id) => ({ id, playerId: 2, progress: -1 })),
    3: [0, 1, 2, 3].map((id) => ({ id, playerId: 3, progress: -1 })),
  };
}

export function getGlobalTrackIndex(
  playerId: LudoPlayerId,
  progress: number
): number | null {
  if (progress < 0 || progress > 50) return null;
  const offset = LUDO_PLAYERS[playerId].startOffset;
  return (offset + progress) % 52;
}

export function getTokenBoardCoord(token: LudoToken): readonly [number, number] {
  if (token.progress < 0) {
    return YARD_SLOTS[token.playerId][token.id];
  }
  if (token.progress <= 50) {
    const idx = getGlobalTrackIndex(token.playerId, token.progress) ?? 0;
    const [col, row] = OUTER_TRACK[idx];
    return [col + 0.5, row + 0.5];
  }
  if (token.progress <= 55) {
    const stretchIdx = token.progress - 51;
    const [col, row] = HOME_STRETCHES[token.playerId][stretchIdx];
    return [col + 0.5, row + 0.5];
  }
  const [hx, hy] = HOME_FINISH_SLOTS[token.playerId];
  return [hx + 0.5, hy + 0.5];
}

export function getLegalTokenMoves(
  tokens: Record<LudoPlayerId, LudoToken[]>,
  playerId: LudoPlayerId,
  dice: number
): LudoMoveOption[] {
  const playerTokens = tokens[playerId];
  const legal: LudoMoveOption[] = [];

  for (const token of playerTokens) {
    if (token.progress === -1) {
      if (dice === 6) {
        legal.push({ tokenId: token.id, fromProgress: -1, toProgress: 0 });
      }
    } else if (token.progress < 56 && token.progress + dice <= 56) {
      legal.push({
        tokenId: token.id,
        fromProgress: token.progress,
        toProgress: token.progress + dice,
      });
    }
  }
  return legal;
}

export function resolveLandingCapture(
  tokens: Record<LudoPlayerId, LudoToken[]>,
  moverId: LudoPlayerId,
  targetProgress: number
): {
  nextTokens: Record<LudoPlayerId, LudoToken[]>;
  capturedPlayerId: LudoPlayerId | null;
} {
  const nextTokens: Record<LudoPlayerId, LudoToken[]> = {
    0: tokens[0].map((t) => ({ ...t })),
    1: tokens[1].map((t) => ({ ...t })),
    2: tokens[2].map((t) => ({ ...t })),
    3: tokens[3].map((t) => ({ ...t })),
  };

  const targetGlobal = getGlobalTrackIndex(moverId, targetProgress);
  if (targetGlobal === null || SAFE_SQUARES.has(targetGlobal)) {
    return { nextTokens, capturedPlayerId: null };
  }

  let capturedPlayerId: LudoPlayerId | null = null;
  for (const pid of [0, 1, 2, 3] as const) {
    if (pid === moverId) continue;
    for (const opp of nextTokens[pid]) {
      const oppGlobal = getGlobalTrackIndex(pid, opp.progress);
      if (oppGlobal === targetGlobal) {
        opp.progress = -1;
        capturedPlayerId = pid;
      }
    }
  }

  return { nextTokens, capturedPlayerId };
}

export function countTokensHome(
  tokens: Record<LudoPlayerId, LudoToken[]>,
  playerId: LudoPlayerId
): number {
  return tokens[playerId].filter((t) => t.progress === 56).length;
}
