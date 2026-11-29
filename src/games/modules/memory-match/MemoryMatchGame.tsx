"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Sparkles, Trophy } from "lucide-react";
import type { GameModuleProps } from "@/games/types/runtime";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useSettingsStore } from "@/store/settingsStore";
import { CardGlyphIcon } from "@/games/modules/memory-match/CardIcons";
import {
  createDeck,
  getGridConfig,
  MEMORY_GRID_CONFIGS,
  type MemoryCard,
  type MemoryGridMode,
} from "@/games/modules/memory-match/deck";

export function MemoryMatchGame({
  isFullscreen,
  onSessionComplete,
}: GameModuleProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);

  const [gridMode, setGridMode] = useState<MemoryGridMode>("classic");
  const [cards, setCards] = useState<MemoryCard[]>(() => createDeck("classic"));
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isLocked, setIsLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [cursorIndex, setCursorIndex] = useState(0);
  const [cursorActive, setCursorActive] = useState(false);

  const mismatchTimerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const gridConfig = useMemo(() => getGridConfig(gridMode), [gridMode]);
  const matchedPairs = useMemo(
    () => cards.filter((c) => c.isMatched).length / 2,
    [cards]
  );
  const isVictory = cards.length > 0 && matchedPairs === gridConfig.pairs;

  const clearMismatchTimer = useCallback(() => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
  }, []);

  const resetDeck = useCallback(
    (nextMode?: MemoryGridMode) => {
      clearMismatchTimer();
      completedRef.current = false;
      const targetMode = nextMode ?? gridMode;
      if (nextMode !== undefined) {
        setGridMode(nextMode);
      }
      setCards(createDeck(targetMode));
      setSelectedIds([]);
      setIsLocked(false);
      setMoves(0);
      setCombo(0);
      setBestCombo(0);
      setScore(0);
      setStarted(false);
      setElapsedSeconds(0);
      setCursorIndex(0);
    },
    [clearMismatchTimer, gridMode]
  );

  // Clean up mismatch timeout on unmount
  useEffect(() => {
    return () => {
      clearMismatchTimer();
    };
  }, [clearMismatchTimer]);

  // Live session timer while active and not yet won
  useEffect(() => {
    if (!started || isVictory) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => {
      window.clearInterval(interval);
    };
  }, [started, isVictory]);

  // Trigger win SFX + final completion callback once upon clearing deck
  useEffect(() => {
    if (!isVictory || completedRef.current) return;
    completedRef.current = true;

    soundService.playWin();
    const timeBonus = Math.max(
      0,
      gridConfig.pairs * 75 - elapsedSeconds * 3
    );
    const finalScore = score + timeBonus;

    onSessionComplete?.({
      gameId: "memory-match",
      score: finalScore,
      won: true,
      durationSeconds: Math.max(1, elapsedSeconds),
      metadata: {
        gridMode,
        moves,
        bestCombo,
      },
    });
  }, [
    bestCombo,
    elapsedSeconds,
    gridConfig.pairs,
    gridMode,
    isVictory,
    moves,
    onSessionComplete,
    score,
  ]);

  const handleCardFlip = useCallback(
    (index: number) => {
      if (isLocked || isVictory) return;
      const targetCard = cards[index];
      if (!targetCard || targetCard.isFlipped || targetCard.isMatched) return;

      if (!started) setStarted(true);
      setCursorIndex(index);

      const flippedCards = cards.map((card, i) =>
        i === index ? { ...card, isFlipped: true } : card
      );
      setCards(flippedCards);

      const nextSelected = [...selectedIds, targetCard.id];
      setSelectedIds(nextSelected);

      if (nextSelected.length === 1) {
        soundService.playMove();
        return;
      }

      if (nextSelected.length === 2) {
        setIsLocked(true);
        setMoves((prev) => prev + 1);

        const [firstId, secondId] = nextSelected;
        const firstCard = flippedCards.find((c) => c.id === firstId);
        const secondCard = flippedCards.find((c) => c.id === secondId);

        if (firstCard && secondCard && firstCard.glyph === secondCard.glyph) {
          // Match!
          const nextCombo = combo + 1;
          setCombo(nextCombo);
          setBestCombo((prev) => Math.max(prev, nextCombo));
          setScore((prev) => prev + 100 * nextCombo);
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId
                ? { ...c, isMatched: true, isFlipped: true }
                : c
            )
          );
          setSelectedIds([]);
          setIsLocked(false);

          const newlyMatchedTotal =
            flippedCards.filter((c) => c.isMatched).length + 2;
          if (newlyMatchedTotal < gridConfig.pairs * 2) {
            soundService.playMatch();
          }
          return;
        }

        // Mismatch: pause cleanly for ~650ms with strict lock
        soundService.playMismatch();
        setCombo(0);
        clearMismatchTimer();
        mismatchTimerRef.current = window.setTimeout(() => {
          mismatchTimerRef.current = null;
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId
                ? { ...c, isFlipped: false }
                : c
            )
          );
          setSelectedIds([]);
          setIsLocked(false);
        }, 650);
      }
    },
    [
      cards,
      clearMismatchTimer,
      combo,
      gridConfig.pairs,
      isLocked,
      isVictory,
      selectedIds,
      started,
    ]
  );

  // Full arcade keyboard navigation (WASD / Arrows + Space/Enter + R)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") {
        return;
      }

      const code = event.code;
      if (code === "KeyR") {
        event.preventDefault();
        soundService.playClick();
        resetDeck();
        return;
      }

      const { cols, rows } = gridConfig;
      let row = Math.floor(cursorIndex / cols);
      let col = cursorIndex % cols;
      let moved = false;

      if (code === "ArrowUp" || code === "KeyW") {
        row = (row + rows - 1) % rows;
        moved = true;
      } else if (code === "ArrowDown" || code === "KeyS") {
        row = (row + 1) % rows;
        moved = true;
      } else if (code === "ArrowLeft" || code === "KeyA") {
        col = (col + cols - 1) % cols;
        moved = true;
      } else if (code === "ArrowRight" || code === "KeyD") {
        col = (col + 1) % cols;
        moved = true;
      }

      if (moved) {
        event.preventDefault();
        setCursorActive(true);
        setCursorIndex(row * cols + col);
        soundService.playClick();
        return;
      }

      if (code === "Space" || code === "Enter") {
        if (target?.tagName === "BUTTON" && !target.dataset.cardCell) {
          return;
        }
        event.preventDefault();
        setCursorActive(true);
        if (isVictory) {
          soundService.playClick();
          resetDeck();
        } else {
          handleCardFlip(cursorIndex);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [cursorIndex, gridConfig, handleCardFlip, isVictory, resetDeck]);

  const timeFormatted = useMemo(() => {
    const mins = Math.floor(elapsedSeconds / 60);
    const secs = elapsedSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }, [elapsedSeconds]);

  const finalScoreWithBonus = isVictory
    ? score + Math.max(0, gridConfig.pairs * 75 - elapsedSeconds * 3)
    : score;

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col justify-between overflow-y-auto bg-[#070917] p-3 text-text-primary sm:p-4",
        isFullscreen ? "select-none" : ""
      )}
    >
      {/* Top Grid Mode Selector & Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {MEMORY_GRID_CONFIGS.map((cfg) => (
            <button
              key={cfg.id}
              type="button"
              onClick={() => {
                soundService.playClick();
                resetDeck(cfg.id);
              }}
              className={cn(
                "rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors",
                gridMode === cfg.id
                  ? "border-neon-purple/75 bg-neon-purple/20 text-neon-purple shadow-[0_0_12px_-4px_rgba(155,92,255,0.8)]"
                  : "border-white/15 bg-white/5 text-text-secondary hover:border-white/30 hover:text-text-primary"
              )}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            soundService.playClick();
            resetDeck();
          }}
          className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-text-secondary transition-colors hover:border-neon-cyan/60 hover:text-neon-cyan"
        >
          <RotateCcw className="h-3 w-3" />
          Shuffle (R)
        </button>
      </div>

      {/* Center Card Grid */}
      <div className="relative my-auto flex flex-1 items-center justify-center py-2">
        <div
          className="grid w-full gap-1.5 sm:gap-2"
          style={{
            gridTemplateColumns: `repeat(${gridConfig.cols}, minmax(0, 1fr))`,
            maxWidth:
              gridConfig.cols === 4
                ? "340px"
                : gridConfig.cols === 5
                  ? "420px"
                  : "490px",
          }}
        >
          {cards.map((card, index) => {
            const revealed = card.isFlipped || card.isMatched;
            const isCursor = cursorActive && cursorIndex === index;

            return (
              <button
                key={card.id}
                type="button"
                data-card-cell="true"
                onMouseEnter={() => setCursorIndex(index)}
                onClick={() => handleCardFlip(index)}
                disabled={isLocked || revealed}
                aria-label={
                  revealed ? `${card.label} revealed` : `Hidden card ${index + 1}`
                }
                style={{ perspective: "800px" }}
                className={cn(
                  "group relative aspect-square w-full rounded-lg focus:outline-none",
                  !revealed && !isLocked ? "cursor-pointer" : "cursor-default"
                )}
              >
                <div
                  className={cn(
                    "relative h-full w-full rounded-lg transition-transform",
                    reducedMotion ? "duration-100" : "duration-300 ease-out"
                  )}
                  style={{
                    transformStyle: "preserve-3d",
                    transform: revealed ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}
                >
                  {/* Card Back (Encrypted) */}
                  <div
                    style={{ backfaceVisibility: "hidden" }}
                    className={cn(
                      "absolute inset-0 flex items-center justify-center rounded-lg border bg-gradient-to-br from-[#121636] to-[#0a0d22] transition-colors",
                      isCursor
                        ? "border-amber-300 shadow-[0_0_14px_rgba(252,211,77,0.65)]"
                        : "border-neon-purple/35 group-hover:border-neon-cyan/60"
                    )}
                  >
                    <div className="flex h-6 w-6 items-center justify-center rounded border border-white/15 bg-white/[0.03] font-mono text-[10px] font-bold text-neon-purple/75">
                      ?
                    </div>
                  </div>

                  {/* Card Front (Decrypted Glyph) */}
                  <div
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                      borderColor: card.isMatched
                        ? card.color
                        : `${card.color}88`,
                      boxShadow: card.isMatched
                        ? `0 0 18px -4px ${card.color}`
                        : undefined,
                    }}
                    className={cn(
                      "absolute inset-0 flex items-center justify-center rounded-lg border bg-[#0e1330]",
                      card.isMatched && "bg-[#131a42]"
                    )}
                  >
                    <CardGlyphIcon
                      glyph={card.glyph}
                      color={card.color}
                      className={cn(
                        gridConfig.cols === 6
                          ? "h-6 w-6 sm:h-7 sm:w-7"
                          : "h-7 w-7 sm:h-9 sm:w-9"
                      )}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Victory Summary Overlay */}
        {isVictory && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-lg bg-[#050713]/88 p-4 backdrop-blur-sm">
            <div className="flex max-w-xs flex-col items-center space-y-3 rounded-xl border border-neon-cyan/55 bg-[#0c1028] p-5 text-center shadow-[0_0_32px_-6px_rgba(0,229,255,0.65)]">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-neon-cyan/50 bg-neon-cyan/15 text-neon-cyan">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.16em] text-neon-cyan">
                  <Sparkles className="h-3 w-3" />
                  Synapse Unlocked
                </p>
                <h3 className="font-display text-xl font-bold text-text-primary">
                  DECK DECRYPTED!
                </h3>
              </div>

              <div className="grid w-full grid-cols-3 gap-2 font-mono text-[10px]">
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">SCORE</p>
                  <p className="text-xs font-bold text-neon-cyan">
                    {finalScoreWithBonus}
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">MOVES</p>
                  <p className="text-xs font-bold text-neon-purple">{moves}</p>
                </div>
                <div className="rounded border border-white/10 bg-white/5 p-1.5">
                  <p className="text-text-secondary">TIME</p>
                  <p className="text-xs font-bold text-neon-pink">
                    {timeFormatted}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  resetDeck();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-neon-cyan/60 bg-neon-cyan/20 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-neon-cyan transition-colors hover:bg-neon-cyan/30"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Play Again (Space)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Live HUD Strip */}
      <div className="grid grid-cols-5 gap-1.5 border-t border-white/10 pt-2 text-center font-mono">
        <div className="rounded border border-white/10 bg-white/[0.03] px-1 py-1">
          <p className="text-[9px] uppercase tracking-wider text-text-secondary">
            Moves
          </p>
          <p className="text-xs font-bold text-text-primary">{moves}</p>
        </div>
        <div className="rounded border border-white/10 bg-white/[0.03] px-1 py-1">
          <p className="text-[9px] uppercase tracking-wider text-text-secondary">
            Pairs
          </p>
          <p className="text-xs font-bold text-neon-cyan">
            {matchedPairs}/{gridConfig.pairs}
          </p>
        </div>
        <div className="rounded border border-white/10 bg-white/[0.03] px-1 py-1">
          <p className="text-[9px] uppercase tracking-wider text-text-secondary">
            Time
          </p>
          <p className="text-xs font-bold text-neon-purple">{timeFormatted}</p>
        </div>
        <div className="rounded border border-white/10 bg-white/[0.03] px-1 py-1">
          <p className="text-[9px] uppercase tracking-wider text-text-secondary">
            Combo
          </p>
          <p className="text-xs font-bold text-neon-pink">x{combo}</p>
        </div>
        <div className="rounded border border-white/10 bg-white/[0.03] px-1 py-1">
          <p className="text-[9px] uppercase tracking-wider text-text-secondary">
            Score
          </p>
          <p className="text-xs font-bold text-amber-300">
            {finalScoreWithBonus}
          </p>
        </div>
      </div>
    </div>
  );
}

export default MemoryMatchGame;
