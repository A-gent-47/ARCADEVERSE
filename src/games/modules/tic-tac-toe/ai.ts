export type Mark = "X" | "O";
export type Cell = Mark | null;
export type BoardState = readonly Cell[];
export type TicTacToeDifficulty = "easy" | "medium" | "unbeatable";

export interface WinResult {
  winner: Mark;
  line: readonly [number, number, number];
  lineIndex: number;
}

export const WINNING_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2], // Row 0
  [3, 4, 5], // Row 1
  [6, 7, 8], // Row 2
  [0, 3, 6], // Col 0
  [1, 4, 7], // Col 1
  [2, 5, 8], // Col 2
  [0, 4, 8], // Diag TL-BR
  [2, 4, 6], // Diag TR-BL
];

export function createEmptyBoard(): Cell[] {
  return Array<Cell>(9).fill(null);
}

export function checkWinner(board: BoardState): WinResult | null {
  for (let i = 0; i < WINNING_LINES.length; i++) {
    const line = WINNING_LINES[i];
    const [a, b, c] = line;
    const mark = board[a];
    if (mark && mark === board[b] && mark === board[c]) {
      return { winner: mark, line, lineIndex: i };
    }
  }
  return null;
}

export function isBoardFull(board: BoardState): boolean {
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) return false;
  }
  return true;
}

export function getAvailableMoves(board: BoardState): number[] {
  const moves: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) moves.push(i);
  }
  return moves;
}

function findImmediateWinningMove(board: BoardState, mark: Mark): number | null {
  for (const [a, b, c] of WINNING_LINES) {
    const vals = [board[a], board[b], board[c]];
    const markCount = vals.filter((v) => v === mark).length;
    const emptyCount = vals.filter((v) => v === null).length;
    if (markCount === 2 && emptyCount === 1) {
      if (board[a] === null) return a;
      if (board[b] === null) return b;
      return c;
    }
  }
  return null;
}

function minimaxAlphaBeta(
  board: Cell[],
  depth: number,
  isMaximizing: boolean,
  alpha: number,
  beta: number,
  aiMark: Mark,
  humanMark: Mark
): number {
  const win = checkWinner(board);
  if (win) {
    return win.winner === aiMark ? 10 - depth : depth - 10;
  }
  if (isBoardFull(board)) {
    return 0;
  }

  if (isMaximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue;
      board[i] = aiMark;
      const score = minimaxAlphaBeta(
        board,
        depth + 1,
        false,
        alpha,
        beta,
        aiMark,
        humanMark
      );
      board[i] = null;
      if (score > best) best = score;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (let i = 0; i < 9; i++) {
    if (board[i] !== null) continue;
    board[i] = humanMark;
    const score = minimaxAlphaBeta(
      board,
      depth + 1,
      true,
      alpha,
      beta,
      aiMark,
      humanMark
    );
    board[i] = null;
    if (score < best) best = score;
    if (best < beta) beta = best;
    if (beta <= alpha) break;
  }
  return best;
}

function getBestMinimaxMove(board: BoardState, aiMark: Mark): number {
  const available = getAvailableMoves(board);
  if (available.length === 0) return -1;
  // Instant opening move when AI plays first on an empty board
  if (available.length === 9) {
    const openings = [0, 2, 4, 6, 8];
    return openings[Math.floor(Math.random() * openings.length)];
  }

  const humanMark: Mark = aiMark === "X" ? "O" : "X";
  const scratch = [...board];
  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const move of available) {
    scratch[move] = aiMark;
    const score = minimaxAlphaBeta(
      scratch,
      0,
      false,
      -Infinity,
      Infinity,
      aiMark,
      humanMark
    );
    scratch[move] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

export function chooseAiMove(
  board: BoardState,
  aiMark: Mark,
  difficulty: TicTacToeDifficulty
): number {
  const available = getAvailableMoves(board);
  if (available.length === 0) return -1;

  const humanMark: Mark = aiMark === "X" ? "O" : "X";

  if (difficulty === "unbeatable") {
    return getBestMinimaxMove(board, aiMark);
  }

  if (difficulty === "medium") {
    if (Math.random() < 0.65) {
      return getBestMinimaxMove(board, aiMark);
    }
    const winMove = findImmediateWinningMove(board, aiMark);
    if (winMove !== null) return winMove;
    return available[Math.floor(Math.random() * available.length)];
  }

  // Easy: casual random with occasional opportunistic win/block
  if (Math.random() < 0.35) {
    const winMove = findImmediateWinningMove(board, aiMark);
    if (winMove !== null) return winMove;
    const blockMove = findImmediateWinningMove(board, humanMark);
    if (blockMove !== null) return blockMove;
  }

  return available[Math.floor(Math.random() * available.length)];
}
