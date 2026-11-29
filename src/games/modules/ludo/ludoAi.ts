import {
  getGlobalTrackIndex,
  SAFE_SQUARES,
  type LudoMoveOption,
  type LudoPlayerId,
  type LudoToken,
} from "@/games/modules/ludo/ludoEngine";

function isThreatenedAtGlobal(
  tokens: Record<LudoPlayerId, LudoToken[]>,
  playerId: LudoPlayerId,
  globalIdx: number
): boolean {
  if (SAFE_SQUARES.has(globalIdx)) return false;
  for (const pid of [0, 1, 2, 3] as const) {
    if (pid === playerId) continue;
    for (const opp of tokens[pid]) {
      const oppGlobal = getGlobalTrackIndex(pid, opp.progress);
      if (oppGlobal === null) continue;
      const dist = (globalIdx - oppGlobal + 52) % 52;
      if (dist >= 1 && dist <= 6) {
        return true;
      }
    }
  }
  return false;
}

function hasOpponentAtGlobal(
  tokens: Record<LudoPlayerId, LudoToken[]>,
  playerId: LudoPlayerId,
  globalIdx: number
): boolean {
  if (SAFE_SQUARES.has(globalIdx)) return false;
  for (const pid of [0, 1, 2, 3] as const) {
    if (pid === playerId) continue;
    for (const opp of tokens[pid]) {
      if (getGlobalTrackIndex(pid, opp.progress) === globalIdx) {
        return true;
      }
    }
  }
  return false;
}

export function chooseBotMove(
  tokens: Record<LudoPlayerId, LudoToken[]>,
  botId: LudoPlayerId,
  legalMoves: readonly LudoMoveOption[]
): LudoMoveOption {
  if (legalMoves.length === 1) return legalMoves[0];

  let bestMove = legalMoves[0];
  let bestScore = -Infinity;

  for (const move of legalMoves) {
    let score = 0;

    // 1. Exact Home finish
    if (move.toProgress === 56) {
      score += 1200;
    }

    // 2. Entering safe coloured Home Stretch
    if (move.fromProgress <= 50 && move.toProgress >= 51) {
      score += 240;
    }

    // 3. Deploying from Yard on 6
    if (move.fromProgress === -1 && move.toProgress === 0) {
      score += 260;
    }

    const fromGlobal = getGlobalTrackIndex(botId, move.fromProgress);
    const toGlobal = getGlobalTrackIndex(botId, move.toProgress);

    // 4. Capturing an opponent on a non-safe outer square
    if (toGlobal !== null && hasOpponentAtGlobal(tokens, botId, toGlobal)) {
      score += 950;
    }

    // 5. Escaping immediate threat behind current position
    if (fromGlobal !== null && isThreatenedAtGlobal(tokens, botId, fromGlobal)) {
      score += 380;
    }

    // 6. Landing on a Safe Star square vs leaving one
    if (toGlobal !== null && SAFE_SQUARES.has(toGlobal)) {
      score += 280;
    }
    if (fromGlobal !== null && SAFE_SQUARES.has(fromGlobal)) {
      score -= 90;
    }

    // 7. Moving onto a threatened tile slightly penalized unless capturing
    if (
      toGlobal !== null &&
      isThreatenedAtGlobal(tokens, botId, toGlobal) &&
      !hasOpponentAtGlobal(tokens, botId, toGlobal)
    ) {
      score -= 110;
    }

    // 8. Tie-breaker: favor advancing furthest token
    score += move.toProgress * 2.5 + Math.random() * 4;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}
