"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Sparkles, Cpu } from "lucide-react";
import type { GameModuleProps } from "@/games/types/runtime";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useSettingsStore } from "@/store/settingsStore";
import {
  checkWinner,
  chooseAiMove,
  createEmptyBoard,
  isBoardFull,
  type Cell,
  type Mark,
  type TicTacToeDifficulty,
} from "@/games/modules/tic-tac-toe/ai";

interface SessionStats {
  wins: number;
  draws: number;
  losses: number;
  streak: number;
}

const DIFFICULTY_OPTIONS: {
  id: TicTacToeDifficulty;
  label: string;
  scoreMult: number;
}[] = [
  { id: "easy", label: "EASY", scoreMult: 100 },
  { id: "medium", label: "MEDIUM", scoreMult: 200 },
  { id: "unbeatable", label: "UNBEATABLE", scoreMult: 350 },
];

// Normalized SVG line coordinates (0..300 grid) for the 8 WINNING_LINES
const WIN_LINE_COORDS: readonly {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}[] = [
  { x1: 22, y1: 50, x2: 278, y2: 50 },
  { x1: 22, y1: 150, x2: 278, y2: 150 },
  { x1: 22, y1: 250, x2: 278, y2: 250 },
  { x1: 50, y1: 22, x2: 50, y2: 278 },
  { x1: 150, y1: 22, x2: 150, y2: 278 },
  { x1: 250, y1: 22, x2: 250, y2: 278 },
  { x1: 26, y1: 26, x2: 274, y2: 274 },
  { x1: 274, y1: 26, x2: 26, y2: 274 },
];

function NeonMarkSvg({
  mark,
  isWinningCell,
  reducedMotion,
}: {
  mark: Mark;
  isWinningCell: boolean;
  reducedMotion: boolean;
}) {
  if (mark === "X") {
    return (
      <svg
        viewBox="0 0 64 64"
        className={cn(
          "h-10 w-10 sm:h-12 sm:w-12 drop-shadow-[0_0_10px_rgba(0,229,255,0.85)]",
          isWinningCell && "scale-110 transition-transform duration-200"
        )}
        aria-hidden="true"
      >
        <line
          x1="14"
          y1="14"
          x2="50"
          y2="50"
          stroke="#00E5FF"
          strokeWidth="6.5"
          strokeLinecap="round"
          style={
            reducedMotion
              ? undefined
              : {
                  strokeDasharray: 52,
                  strokeDashoffset: 0,
                  animation: "ttt-draw 180ms ease-out forwards",
                }
          }
        />
        <line
          x1="50"
          y1="14"
          x2="14"
          y2="50"
          stroke="#00E5FF"
          strokeWidth="6.5"
          strokeLinecap="round"
          style={
            reducedMotion
              ? undefined
              : {
                  strokeDasharray: 52,
                  strokeDashoffset: 0,
                  animation: "ttt-draw 180ms ease-out 70ms both",
                }
          }
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className={cn(
        "h-10 w-10 sm:h-12 sm:w-12 drop-shadow-[0_0_10px_rgba(255,79,163,0.85)]",
        isWinningCell && "scale-110 transition-transform duration-200"
      )}
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="18"
        fill="none"
        stroke="#FF4FA3"
        strokeWidth="6.5"
        strokeLinecap="round"
        style={
          reducedMotion
            ? undefined
            : {
                strokeDasharray: 114,
                strokeDashoffset: 0,
                animation: "ttt-draw-circle 240ms ease-out forwards",
              }
        }
      />
    </svg>
  );
}

export function TicTacToeGame({
  isFullscreen,
  onSessionComplete,
}: GameModuleProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);

  const [difficulty, setDifficulty] =
    useState<TicTacToeDifficulty>("unbeatable");
  const [playerMark, setPlayerMark] = useState<Mark>("X");
  const [board, setBoard] = useState<Cell[]>(createEmptyBoard);
  const [turn, setTurn] = useState<Mark>("X");
  const [cursorIndex, setCursorIndex] = useState<number>(4);
  const [cursorActive, setCursorActive] = useState<boolean>(false);
  const [stats, setStats] = useState<SessionStats>({
    wins: 0,
    draws: 0,
    losses: 0,
    streak: 0,
  });

  const aiTimeoutRef = useRef<number | null>(null);
  const roundStartRef = useRef<number | null>(null);
  const streakRef = useRef<number>(0);

  const aiMark: Mark = playerMark === "X" ? "O" : "X";

  const winResult = useMemo(() => checkWinner(board), [board]);
  const isDraw = useMemo(
    () => !winResult && isBoardFull(board),
    [board, winResult]
  );
  const isRoundOver = Boolean(winResult) || isDraw;
  const isAiThinking = !isRoundOver && turn === aiMark;

  const clearAiTimer = useCallback(() => {
    if (aiTimeoutRef.current !== null) {
      window.clearTimeout(aiTimeoutRef.current);
      aiTimeoutRef.current = null;
    }
  }, []);

  const finalizeRound = useCallback(
    (winner: Mark | null, draw: boolean) => {
      const elapsedSeconds = roundStartRef.current
        ? Math.max(1, Math.round((Date.now() - roundStartRef.current) / 1000))
        : 1;

      const won = winner === playerMark;
      const lost = winner === aiMark;

      if (won) {
        soundService.playWin();
      } else if (lost) {
        soundService.playLoss();
      } else if (draw) {
        soundService.playDraw();
      }

      const mult =
        DIFFICULTY_OPTIONS.find((opt) => opt.id === difficulty)?.scoreMult ?? 100;
      const score = won ? mult + streakRef.current * 25 : draw ? 40 : 10;
      const nextStreak = won ? streakRef.current + 1 : lost ? 0 : streakRef.current;
      streakRef.current = nextStreak;

      setStats((prev) => ({
        wins: prev.wins + (won ? 1 : 0),
        draws: prev.draws + (draw ? 1 : 0),
        losses: prev.losses + (lost ? 1 : 0),
        streak: nextStreak,
      }));

      onSessionComplete?.({
        gameId: "tic-tac-toe",
        score,
        won,
        durationSeconds: elapsedSeconds,
        metadata: {
          difficulty,
          playerMark,
          outcome: won ? "win" : lost ? "loss" : "draw",
        },
      });
    },
    [aiMark, difficulty, onSessionComplete, playerMark]
  );

  const resetRound = useCallback(
    (nextDifficulty?: TicTacToeDifficulty, nextPlayerMark?: Mark) => {
      clearAiTimer();
      roundStartRef.current = Date.now();
      if (nextDifficulty !== undefined) setDifficulty(nextDifficulty);
      if (nextPlayerMark !== undefined) setPlayerMark(nextPlayerMark);
      setBoard(createEmptyBoard());
      // X always opens in classic Tic-Tac-Toe
      setTurn("X");
    },
    [clearAiTimer]
  );

  // Initialize round timestamp cleanly inside effect
  useEffect(() => {
    roundStartRef.current = Date.now();
    return () => {
      clearAiTimer();
    };
  }, [clearAiTimer]);

  // Trigger AI turn cleanly after ~300ms
  useEffect(() => {
    if (isRoundOver || turn !== aiMark) return;

    clearAiTimer();
    const delayMs = reducedMotion ? 90 : 300;
    aiTimeoutRef.current = window.setTimeout(() => {
      aiTimeoutRef.current = null;
      const move = chooseAiMove(board, aiMark, difficulty);
      if (move < 0) return;

      const nextBoard = [...board];
      nextBoard[move] = aiMark;
      setBoard(nextBoard);
      setTurn(playerMark);

      const nextWin = checkWinner(nextBoard);
      const nextDraw = !nextWin && isBoardFull(nextBoard);

      if (nextWin || nextDraw) {
        finalizeRound(nextWin?.winner ?? null, nextDraw);
      } else {
        soundService.playMove();
      }
    }, delayMs);

    return () => {
      clearAiTimer();
    };
  }, [
    aiMark,
    board,
    clearAiTimer,
    difficulty,
    finalizeRound,
    isRoundOver,
    playerMark,
    reducedMotion,
    turn,
  ]);

  const handleCellSelect = useCallback(
    (index: number) => {
      if (isRoundOver || turn !== playerMark || board[index] !== null) {
        return;
      }

      const nextBoard = [...board];
      nextBoard[index] = playerMark;
      setBoard(nextBoard);
      setCursorIndex(index);
      setTurn(aiMark);

      const nextWin = checkWinner(nextBoard);
      const nextDraw = !nextWin && isBoardFull(nextBoard);
      if (nextWin || nextDraw) {
        finalizeRound(nextWin?.winner ?? null, nextDraw);
      } else {
        soundService.playMove();
      }
    },
    [aiMark, board, finalizeRound, isRoundOver, playerMark, turn]
  );

  // Full arcade keyboard support (WASD / Arrows move cursor, Space/Enter place or restart, R resets)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isInteractiveInput =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if (isInteractiveInput) return;

      const code = event.code;

      if (code === "KeyR") {
        event.preventDefault();
        soundService.playClick();
        resetRound();
        return;
      }

      let row = Math.floor(cursorIndex / 3);
      let col = cursorIndex % 3;
      let moved = false;

      if (code === "ArrowUp" || code === "KeyW") {
        row = (row + 2) % 3;
        moved = true;
      } else if (code === "ArrowDown" || code === "KeyS") {
        row = (row + 1) % 3;
        moved = true;
      } else if (code === "ArrowLeft" || code === "KeyA") {
        col = (col + 2) % 3;
        moved = true;
      } else if (code === "ArrowRight" || code === "KeyD") {
        col = (col + 1) % 3;
        moved = true;
      }

      if (moved) {
        event.preventDefault();
        setCursorActive(true);
        setCursorIndex(row * 3 + col);
        soundService.playClick();
        return;
      }

      if (code === "Space" || code === "Enter") {
        // Let focused buttons handle Enter/Space natively unless it's a grid action
        if (target?.tagName === "BUTTON" && !target.dataset.gridCell) {
          return;
        }
        event.preventDefault();
        setCursorActive(true);
        if (isRoundOver) {
          soundService.playClick();
          resetRound();
        } else {
          handleCellSelect(cursorIndex);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [cursorIndex, handleCellSelect, isRoundOver, resetRound]);

  const statusText = useMemo(() => {
    if (winResult) {
      return winResult.winner === playerMark
        ? "VICTORY // MATRIX CLAIMED"
        : "DEFEAT // AI DOMINANCE";
    }
    if (isDraw) {
      return "STALEMATE // PARITY LOCK";
    }
    if (isAiThinking) {
      return `AI COMPUTING (${aiMark})...`;
    }
    return `YOUR TURN (${playerMark})`;
  }, [aiMark, isAiThinking, isDraw, playerMark, winResult]);

  const winLineCoords = winResult
    ? WIN_LINE_COORDS[winResult.lineIndex]
    : null;

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col justify-between overflow-y-auto bg-[#070917] p-3 text-text-primary sm:p-4",
        isFullscreen ? "select-none" : ""
      )}
    >
      <style>{`
        @keyframes ttt-draw {
          from { stroke-dashoffset: 52; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes ttt-draw-circle {
          from { stroke-dashoffset: 114; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes ttt-win-laser {
          from { stroke-dashoffset: 380; }
          to { stroke-dashoffset: 0; }
        }
      `}</style>

      {/* Top Controls & Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {DIFFICULTY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                soundService.playClick();
                resetRound(opt.id, undefined);
              }}
              className={cn(
                "rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors",
                difficulty === opt.id
                  ? "border-neon-cyan/70 bg-neon-cyan/20 text-neon-cyan shadow-[0_0_12px_-4px_rgba(0,229,255,0.75)]"
                  : "border-white/15 bg-white/5 text-text-secondary hover:border-white/30 hover:text-text-primary"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-text-secondary">
            SIDE:
          </span>
          {(["X", "O"] as const).map((mark) => (
            <button
              key={mark}
              type="button"
              onClick={() => {
                soundService.playClick();
                resetRound(undefined, mark);
              }}
              className={cn(
                "h-6 w-7 rounded border font-mono text-[11px] font-bold transition-colors",
                playerMark === mark
                  ? mark === "X"
                    ? "border-neon-cyan/70 bg-neon-cyan/20 text-neon-cyan"
                    : "border-neon-pink/70 bg-neon-pink/20 text-neon-pink"
                  : "border-white/15 bg-white/5 text-text-secondary hover:text-text-primary"
              )}
            >
              {mark}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              resetRound();
            }}
            aria-label="Restart round"
            className="ml-1 inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-text-secondary transition-colors hover:border-neon-purple/60 hover:text-neon-purple"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Center Status + 3x3 Neon Matrix */}
      <div className="my-auto flex flex-col items-center justify-center gap-2.5 py-2">
        <div
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]",
            winResult?.winner === playerMark
              ? "border-neon-cyan/60 bg-neon-cyan/15 text-neon-cyan"
              : winResult?.winner === aiMark
                ? "border-neon-pink/60 bg-neon-pink/15 text-neon-pink"
                : isDraw
                  ? "border-neon-purple/60 bg-neon-purple/15 text-neon-purple"
                  : "border-white/15 bg-white/5 text-text-primary"
          )}
        >
          {winResult ? (
            <Sparkles className="h-3.5 w-3.5" />
          ) : (
            <Cpu className="h-3.5 w-3.5 text-neon-cyan" />
          )}
          <span>{statusText}</span>
        </div>

        {/* 3x3 Board */}
        <div className="relative aspect-square w-full max-w-[232px] sm:max-w-[264px]">
          <div className="grid h-full w-full grid-cols-3 grid-rows-3 gap-2">
            {board.map((cell, idx) => {
              const isWinCell = Boolean(winResult?.line.includes(idx));
              const isCursor = cursorActive && cursorIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  data-grid-cell="true"
                  disabled={isRoundOver || isAiThinking || cell !== null}
                  onMouseEnter={() => setCursorIndex(idx)}
                  onClick={() => handleCellSelect(idx)}
                  aria-label={`Cell ${idx + 1}${cell ? `, ${cell}` : ", empty"}`}
                  className={cn(
                    "relative flex items-center justify-center rounded-lg border bg-[#0d1128]/90 transition-all duration-150 focus:outline-none",
                    isWinCell
                      ? winResult?.winner === "X"
                        ? "border-neon-cyan bg-neon-cyan/15 shadow-[0_0_20px_-4px_rgba(0,229,255,0.8)]"
                        : "border-neon-pink bg-neon-pink/15 shadow-[0_0_20px_-4px_rgba(255,79,163,0.8)]"
                      : isCursor
                        ? "border-amber-300/90 shadow-[0_0_14px_rgba(252,211,77,0.55)]"
                        : "border-white/12 hover:border-neon-cyan/50",
                    !isRoundOver && !isAiThinking && cell === null
                      ? "cursor-pointer hover:bg-[#13193b]"
                      : "cursor-default"
                  )}
                >
                  {cell && (
                    <NeonMarkSvg
                      mark={cell}
                      isWinningCell={isWinCell}
                      reducedMotion={reducedMotion}
                    />
                  )}
                  {!cell && isCursor && !isRoundOver && (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-amber-300/80 shadow-[0_0_8px_rgba(252,211,77,0.9)]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Animated Winning Laser Line */}
          {winLineCoords && winResult && (
            <svg
              viewBox="0 0 300 300"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <line
                x1={winLineCoords.x1}
                y1={winLineCoords.y1}
                x2={winLineCoords.x2}
                y2={winLineCoords.y2}
                stroke={winResult.winner === "X" ? "#00E5FF" : "#FF4FA3"}
                strokeWidth="7"
                strokeLinecap="round"
                style={{
                  filter: `drop-shadow(0 0 10px ${
                    winResult.winner === "X" ? "#00E5FF" : "#FF4FA3"
                  })`,
                  strokeDasharray: 380,
                  strokeDashoffset: 0,
                  animation: reducedMotion
                    ? undefined
                    : "ttt-win-laser 320ms ease-out forwards",
                }}
              />
            </svg>
          )}
        </div>

        {isRoundOver && (
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              resetRound();
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-neon-cyan/60 bg-neon-cyan/15 px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-neon-cyan shadow-[0_0_16px_-4px_rgba(0,229,255,0.65)] transition-colors hover:bg-neon-cyan/25"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            PLAY AGAIN (SPACE / R)
          </button>
        )}
      </div>

      {/* Bottom Live Stats Strip */}
      <div className="grid grid-cols-4 gap-1.5 border-t border-white/10 pt-2 text-center font-mono">
        <div className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-1">
          <p className="text-[9px] uppercase tracking-wider text-text-secondary">
            Wins
          </p>
          <p className="text-xs font-bold text-neon-cyan">{stats.wins}</p>
        </div>
        <div className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-1">
          <p className="text-[9px] uppercase tracking-wider text-text-secondary">
            Draws
          </p>
          <p className="text-xs font-bold text-neon-purple">{stats.draws}</p>
        </div>
        <div className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-1">
          <p className="text-[9px] uppercase tracking-wider text-text-secondary">
            AI Wins
          </p>
          <p className="text-xs font-bold text-neon-pink">{stats.losses}</p>
        </div>
        <div className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-1">
          <p className="text-[9px] uppercase tracking-wider text-text-secondary">
            Streak
          </p>
          <p className="text-xs font-bold text-amber-300">{stats.streak}</p>
        </div>
      </div>
    </div>
  );
}

export default TicTacToeGame;
