"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Sparkles, Trophy } from "lucide-react";
import { LudoBoard } from "@/games/modules/ludo/LudoBoard";
import { chooseBotMove } from "@/games/modules/ludo/ludoAi";
import {
  countTokensHome,
  createInitialTokens,
  getLegalTokenMoves,
  LUDO_PLAYERS,
  resolveLandingCapture,
  type LudoMoveOption,
  type LudoPlayerId,
  type LudoToken,
} from "@/games/modules/ludo/ludoEngine";
import type { GameModuleProps } from "@/games/types/runtime";
import { cn } from "@/lib/utils";
import { soundService } from "@/services/audio/soundService";
import { useSettingsStore } from "@/store/settingsStore";

type TurnPhase =
  | "awaiting_roll"
  | "rolling"
  | "awaiting_move"
  | "animating_move"
  | "gameover";

const DICE_PIPS: Record<number, readonly [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

function DiceFace({
  value,
  colorHex,
  rolling,
}: {
  value: number;
  colorHex: string;
  rolling: boolean;
}) {
  const pips = DICE_PIPS[value] ?? DICE_PIPS[1];
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn(
        "h-12 w-12 shrink-0 rounded-xl border-2 bg-[#0b1024] p-1 transition-transform",
        rolling && "scale-105 rotate-6"
      )}
      style={{
        borderColor: colorHex,
        boxShadow: `0 0 18px -4px ${colorHex}`,
      }}
      aria-label={`Dice showing ${value}`}
    >
      {pips.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="9" fill={colorHex} />
      ))}
    </svg>
  );
}

export function LudoGame({
  isFullscreen,
  onSessionComplete,
}: GameModuleProps) {
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);

  const [tokens, setTokens] = useState<Record<LudoPlayerId, LudoToken[]>>(
    createInitialTokens
  );
  const [currentTurn, setCurrentTurn] = useState<LudoPlayerId>(0);
  const [phase, setPhase] = useState<TurnPhase>("awaiting_roll");
  const [diceValue, setDiceValue] = useState<number>(6);
  const [consecutiveSixes, setConsecutiveSixes] = useState<number>(0);
  const [legalMoves, setLegalMoves] = useState<LudoMoveOption[]>([]);
  const [selectedMoveIdx, setSelectedMoveIdx] = useState<number>(0);
  const [statusTicker, setStatusTicker] = useState<string>(
    "YOUR TURN — ROLL DICE!"
  );
  const [winnerId, setWinnerId] = useState<LudoPlayerId | null>(null);
  const [humanCaptures, setHumanCaptures] = useState<number>(0);

  const timersRef = useRef<Set<number>>(new Set());
  const roundStartMsRef = useRef<number | null>(null);
  const tokensRef = useRef(tokens);
  const turnRef = useRef(currentTurn);
  const phaseRef = useRef(phase);
  const consecutiveSixesRef = useRef(consecutiveSixes);
  const humanCapturesRef = useRef(humanCaptures);
  const reducedMotionRef = useRef(reducedMotion);
  const onSessionCompleteRef = useRef(onSessionComplete);

  useEffect(() => {
    tokensRef.current = tokens;
  }, [tokens]);
  useEffect(() => {
    turnRef.current = currentTurn;
  }, [currentTurn]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    consecutiveSixesRef.current = consecutiveSixes;
  }, [consecutiveSixes]);
  useEffect(() => {
    humanCapturesRef.current = humanCaptures;
  }, [humanCaptures]);
  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);
  useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete;
  }, [onSessionComplete]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current.clear();
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
  }, []);

  useEffect(() => {
    roundStartMsRef.current = Date.now();
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  const passTurn = useCallback((curr: LudoPlayerId) => {
    const next = ((curr + 1) % 4) as LudoPlayerId;
    const nextName = LUDO_PLAYERS[next].name;
    setCurrentTurn(next);
    setConsecutiveSixes(0);
    setLegalMoves([]);
    setSelectedMoveIdx(0);
    setPhase("awaiting_roll");
    setStatusTicker(
      next === 0 ? "YOUR TURN — ROLL DICE!" : `${nextName} ROLLING...`
    );
  }, []);

  const executeTokenMove = useCallback(
    (playerId: LudoPlayerId, move: LudoMoveOption, rolledDice: number) => {
      setPhase("animating_move");
      setLegalMoves([]);

      const steps =
        move.fromProgress === -1
          ? [0]
          : Array.from(
              { length: move.toProgress - move.fromProgress },
              (_, i) => move.fromProgress + i + 1
            );
      const hopMs = reducedMotionRef.current ? 0 : 85;

      const stepForward = (stepIdx: number, workingTokens: Record<LudoPlayerId, LudoToken[]>) => {
        if (stepIdx >= steps.length) {
          // Finalize landing (check capture & win & bonus roll)
          const { nextTokens, capturedPlayerId } = resolveLandingCapture(
            workingTokens,
            playerId,
            move.toProgress
          );
          setTokens(nextTokens);

          const reachedHome = move.toProgress === 56;
          if (capturedPlayerId !== null) {
            soundService.playCapture();
            if (playerId === 0) {
              setHumanCaptures((prev) => prev + 1);
              humanCapturesRef.current += 1;
            }
          } else if (reachedHome) {
            soundService.playMatch();
          }

          const homeCount = countTokensHome(nextTokens, playerId);
          if (homeCount === 4) {
            setWinnerId(playerId);
            setPhase("gameover");
            const won = playerId === 0;
            if (won) soundService.playWin();
            else soundService.playLoss();

            setStatusTicker(
              won
                ? "VICTORY! ALL 4 TOKENS HOME!"
                : `${LUDO_PLAYERS[playerId].name} WINS THE MATCH!`
            );

            const elapsed = roundStartMsRef.current
              ? Math.max(1, Math.round((Date.now() - roundStartMsRef.current) / 1000))
              : 1;
            const humanHome = countTokensHome(nextTokens, 0);
            const score = won
              ? 800 + humanCapturesRef.current * 120
              : humanHome * 120 + humanCapturesRef.current * 75;

            onSessionCompleteRef.current?.({
              gameId: "ludo",
              score,
              won,
              durationSeconds: elapsed,
              metadata: {
                rank: won ? 1 : 2,
                captures: humanCapturesRef.current,
                tokensHome: humanHome,
              },
            });
            return;
          }

          const bonusRoll =
            rolledDice === 6 || capturedPlayerId !== null || reachedHome;
          if (bonusRoll) {
            const reason =
              capturedPlayerId !== null
                ? `CAPTURED ${LUDO_PLAYERS[capturedPlayerId].name}!`
                : reachedHome
                  ? "TOKEN HOME!"
                  : "ROLLED 6!";
            setPhase("awaiting_roll");
            setStatusTicker(
              `${LUDO_PLAYERS[playerId].name}: ${reason} +1 ROLL`
            );
          } else {
            passTurn(playerId);
          }
          return;
        }

        const nextProg = steps[stepIdx];
        const hopped: Record<LudoPlayerId, LudoToken[]> = {
          0: workingTokens[0].map((t) => ({ ...t })),
          1: workingTokens[1].map((t) => ({ ...t })),
          2: workingTokens[2].map((t) => ({ ...t })),
          3: workingTokens[3].map((t) => ({ ...t })),
        };
        const targetTok = hopped[playerId].find((t) => t.id === move.tokenId);
        if (targetTok) targetTok.progress = nextProg;

        setTokens(hopped);
        soundService.playTokenHop();

        if (hopMs === 0) {
          stepForward(stepIdx + 1, hopped);
        } else {
          scheduleTimer(() => stepForward(stepIdx + 1, hopped), hopMs);
        }
      };

      stepForward(0, tokensRef.current);
    },
    [passTurn, scheduleTimer]
  );

  const performRoll = useCallback(
    (rollerId: LudoPlayerId) => {
      if (phaseRef.current !== "awaiting_roll" || turnRef.current !== rollerId) {
        return;
      }

      setPhase("rolling");
      soundService.playDiceRoll();

      const tumbleMs = reducedMotionRef.current ? 40 : 260;
      const finalDice = 1 + Math.floor(Math.random() * 6);

      if (!reducedMotionRef.current) {
        setDiceValue(1 + Math.floor(Math.random() * 6));
        scheduleTimer(() => setDiceValue(1 + Math.floor(Math.random() * 6)), 90);
        scheduleTimer(() => setDiceValue(1 + Math.floor(Math.random() * 6)), 180);
      }

      scheduleTimer(() => {
        setDiceValue(finalDice);

        // Triple-6 forfeit rule
        if (finalDice === 6 && consecutiveSixesRef.current >= 2) {
          setStatusTicker(
            `${LUDO_PLAYERS[rollerId].name} ROLLED TRIPLE 6 — FORFEIT!`
          );
          scheduleTimer(() => passTurn(rollerId), 550);
          return;
        }

        setConsecutiveSixes(finalDice === 6 ? consecutiveSixesRef.current + 1 : 0);

        const moves = getLegalTokenMoves(tokensRef.current, rollerId, finalDice);
        if (moves.length === 0) {
          setStatusTicker(
            `${LUDO_PLAYERS[rollerId].name} ROLLED ${finalDice} — NO MOVES`
          );
          scheduleTimer(() => passTurn(rollerId), 560);
          return;
        }

        if (LUDO_PLAYERS[rollerId].isBot) {
          setPhase("awaiting_move");
          setStatusTicker(
            `${LUDO_PLAYERS[rollerId].name} ROLLED ${finalDice}...`
          );
          const pick = chooseBotMove(tokensRef.current, rollerId, moves);
          scheduleTimer(
            () => executeTokenMove(rollerId, pick, finalDice),
            reducedMotionRef.current ? 60 : 320
          );
        } else {
          setLegalMoves(moves);
          setSelectedMoveIdx(0);
          setPhase("awaiting_move");
          setStatusTicker(`ROLLED ${finalDice} — CHOOSE TOKEN`);
        }
      }, tumbleMs);
    },
    [executeTokenMove, passTurn, scheduleTimer]
  );

  // Trigger Bot rolls automatically when it's a Bot's turn in awaiting_roll
  useEffect(() => {
    if (phase !== "awaiting_roll") return;
    if (!LUDO_PLAYERS[currentTurn].isBot) return;

    const botTurn = currentTurn;
    scheduleTimer(
      () => performRoll(botTurn),
      reducedMotion ? 80 : 280
    );
  }, [currentTurn, performRoll, phase, reducedMotion, scheduleTimer]);

  const restartMatch = useCallback(() => {
    clearAllTimers();
    roundStartMsRef.current = Date.now();
    setTokens(createInitialTokens());
    setCurrentTurn(0);
    setPhase("awaiting_roll");
    setDiceValue(6);
    setConsecutiveSixes(0);
    setLegalMoves([]);
    setSelectedMoveIdx(0);
    setWinnerId(null);
    setHumanCaptures(0);
    setStatusTicker("YOUR TURN — ROLL DICE!");
  }, [clearAllTimers]);

  const handleSelectToken = useCallback(
    (tokenId: number) => {
      if (phase !== "awaiting_move" || currentTurn !== 0) return;
      const move = legalMoves.find((m) => m.tokenId === tokenId);
      if (!move) return;
      executeTokenMove(0, move, diceValue);
    },
    [currentTurn, diceValue, executeTokenMove, legalMoves, phase]
  );

  // Arcade Keyboard Controls (Space/Enter rolls or moves selected token, A/D / Arrows cycles legal tokens, R restarts)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") {
        return;
      }

      const code = event.code;
      if (
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "Space"
      ) {
        event.preventDefault();
      }

      if (code === "KeyR") {
        soundService.playClick();
        restartMatch();
        return;
      }

      if (currentTurn === 0 && phase === "awaiting_move" && legalMoves.length > 0) {
        if (code === "ArrowLeft" || code === "KeyA") {
          soundService.playClick();
          setSelectedMoveIdx(
            (prev) => (prev + legalMoves.length - 1) % legalMoves.length
          );
          return;
        }
        if (code === "ArrowRight" || code === "KeyD") {
          soundService.playClick();
          setSelectedMoveIdx((prev) => (prev + 1) % legalMoves.length);
          return;
        }
      }

      if (code === "Space" || code === "Enter") {
        if (target?.tagName === "BUTTON") return;
        if (phase === "gameover") {
          soundService.playClick();
          restartMatch();
          return;
        }
        if (currentTurn === 0 && phase === "awaiting_roll") {
          performRoll(0);
          return;
        }
        if (currentTurn === 0 && phase === "awaiting_move" && legalMoves.length > 0) {
          const move = legalMoves[selectedMoveIdx % legalMoves.length];
          if (move) {
            executeTokenMove(0, move, diceValue);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    currentTurn,
    diceValue,
    executeTokenMove,
    legalMoves,
    performRoll,
    phase,
    restartMatch,
    selectedMoveIdx,
  ]);

  const activePlayer = LUDO_PLAYERS[currentTurn];
  const selectedTokenId = useMemo(() => {
    if (currentTurn !== 0 || phase !== "awaiting_move" || legalMoves.length === 0) {
      return null;
    }
    return legalMoves[selectedMoveIdx % legalMoves.length]?.tokenId ?? null;
  }, [currentTurn, legalMoves, phase, selectedMoveIdx]);

  const canHumanRoll = currentTurn === 0 && phase === "awaiting_roll";

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col overflow-hidden bg-[#060814] p-2.5 text-text-primary sm:p-3",
        isFullscreen ? "select-none" : ""
      )}
    >
      {/* Main Horizontal Split: Left Square 15x15 SVG Board + Right Side HUD */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 sm:grid-cols-[1fr_195px]">
        {/* Crisp Vector Ludo Board */}
        <div className="relative flex min-h-0 items-center justify-center">
          <LudoBoard
            tokens={tokens}
            currentTurn={currentTurn}
            legalMoves={currentTurn === 0 && phase === "awaiting_move" ? legalMoves : []}
            selectedTokenId={selectedTokenId}
            onSelectToken={handleSelectToken}
            reducedMotion={reducedMotion}
          />
        </div>

        {/* Right Side Control & Status HUD */}
        <div className="flex flex-col justify-between gap-2 rounded-lg border border-white/10 bg-[#090d1f] p-2.5 font-mono">
          {/* Player Roster (4/4 Home Trackers) */}
          <div className="space-y-1">
            {LUDO_PLAYERS.map((player) => {
              const homeCount = countTokensHome(tokens, player.id);
              const isTurn = currentTurn === player.id && phase !== "gameover";
              return (
                <div
                  key={player.id}
                  className={cn(
                    "flex items-center justify-between rounded border px-2 py-1 text-[10px] transition-colors",
                    isTurn
                      ? "bg-white/10"
                      : "border-white/10 bg-white/[0.02] opacity-80"
                  )}
                  style={{
                    borderColor: isTurn ? player.colorHex : undefined,
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: player.colorHex }}
                    />
                    <span className="font-bold text-text-primary">
                      {player.name}
                    </span>
                  </div>
                  <span style={{ color: player.colorHex }}>
                    {homeCount}/4 HOME
                  </span>
                </div>
              );
            })}
          </div>

          {/* Neon Dice + Roll Action */}
          <div className="flex flex-col items-center gap-2 rounded-md border border-white/10 bg-[#070a18] p-2.5 text-center">
            <DiceFace
              value={diceValue}
              colorHex={activePlayer.colorHex}
              rolling={phase === "rolling"}
            />

            <button
              type="button"
              disabled={!canHumanRoll}
              onClick={() => performRoll(0)}
              className={cn(
                "w-full rounded border px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all",
                canHumanRoll
                  ? "cursor-pointer border-neon-cyan/75 bg-neon-cyan/20 text-neon-cyan shadow-[0_0_16px_-4px_rgba(0,229,255,0.75)] hover:bg-neon-cyan/30"
                  : "cursor-not-allowed border-white/10 bg-white/5 text-text-secondary opacity-60"
              )}
            >
              {canHumanRoll ? "ROLL DICE [SPACE]" : `${activePlayer.name} TURN`}
            </button>
          </div>

          {/* Live Action Ticker */}
          <div className="rounded border border-neon-purple/35 bg-neon-purple/10 px-2 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-text-primary">
            {statusTicker}
          </div>

          {/* Bottom Controls */}
          <div className="space-y-1">
            <p className="text-center text-[9px] text-text-secondary">
              SPACE ROLL · A/D PICK · CLICK TOKEN
            </p>
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                restartMatch();
              }}
              className="inline-flex w-full items-center justify-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-1 text-[10px] uppercase tracking-wider text-text-secondary hover:border-neon-pink/50 hover:text-neon-pink"
            >
              <RotateCcw className="h-3 w-3" />
              Restart [R]
            </button>
          </div>
        </div>
      </div>

      {/* Match Complete Victory Overlay */}
      {phase === "gameover" && winnerId !== null && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#060814]/80 p-4 backdrop-blur-[2px]">
          <div className="flex w-full max-w-xs flex-col items-center space-y-3 rounded-xl border border-neon-cyan/60 bg-[#0b0e22]/95 p-5 text-center shadow-[0_0_32px_-6px_rgba(0,229,255,0.75)]">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-neon-cyan/50 bg-neon-cyan/15 text-neon-cyan">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.18em] text-neon-cyan">
                <Sparkles className="h-3 w-3" />
                MATCH COMPLETE
              </p>
              <h3 className="font-display text-xl font-bold text-text-primary">
                {winnerId === 0
                  ? "YOU WIN LUDO!"
                  : `${LUDO_PLAYERS[winnerId].name} VICTORY`}
              </h3>
            </div>
            <p className="font-mono text-xs text-text-secondary">
              CAPTURES: {humanCaptures} · HOME:{" "}
              {countTokensHome(tokens, 0)}/4
            </p>
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                restartMatch();
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-neon-cyan/70 bg-neon-cyan/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-neon-cyan hover:bg-neon-cyan/30"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Rematch (Space)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default LudoGame;
