"use client";

import { useMemo } from "react";
import {
  LUDO_PLAYERS,
  OUTER_TRACK,
  STAR_SQUARES,
  START_SQUARES,
  HOME_STRETCHES,
  YARD_SLOTS,
  getTokenBoardCoord,
  type LudoMoveOption,
  type LudoPlayerId,
  type LudoToken,
} from "@/games/modules/ludo/ludoEngine";

interface LudoBoardProps {
  tokens: Record<LudoPlayerId, LudoToken[]>;
  currentTurn: LudoPlayerId;
  legalMoves: readonly LudoMoveOption[];
  selectedTokenId: number | null;
  onSelectToken: (tokenId: number) => void;
  reducedMotion: boolean;
}

const CELL = 24;
const BOARD_PX = 15 * CELL; // 360x360 viewBox

function renderStarSvg(cx: number, cy: number, color: string) {
  return (
    <polygon
      points={`${cx},${cy - 6.5} ${cx + 2},${cy - 2} ${cx + 6.5},${cy - 2} ${cx + 3},${cy + 1.2} ${cx + 4.2},${cy + 5.8} ${cx},${cy + 3.2} ${cx - 4.2},${cy + 5.8} ${cx - 3},${cy + 1.2} ${cx - 6.5},${cy - 2} ${cx - 2},${cy - 2}`}
      fill="none"
      stroke={color}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  );
}

const START_SQUARE_COLORS: Record<number, string> = {
  0: "#00E5FF",
  13: "#FF4FA3",
  26: "#FBBF24",
  39: "#34D399",
};

export function LudoBoard({
  tokens,
  currentTurn,
  legalMoves,
  selectedTokenId,
  onSelectToken,
  reducedMotion,
}: LudoBoardProps) {
  const legalTokenIds = useMemo(
    () => new Set(legalMoves.map((m) => m.tokenId)),
    [legalMoves]
  );

  // Cluster overlapping tokens on identical coordinates cleanly
  const positionedTokens = useMemo(() => {
    const all: LudoToken[] = [
      ...tokens[0],
      ...tokens[1],
      ...tokens[2],
      ...tokens[3],
    ];
    const groups = new Map<string, LudoToken[]>();
    for (const tok of all) {
      const [col, row] = getTokenBoardCoord(tok);
      const key = `${col.toFixed(2)},${row.toFixed(2)}`;
      const arr = groups.get(key);
      if (arr) arr.push(tok);
      else groups.set(key, [tok]);
    }

    const clusterOffsets: readonly (readonly [number, number])[] = [
      [-4.2, -4.2],
      [4.2, -4.2],
      [-4.2, 4.2],
      [4.2, 4.2],
    ];

    const result: {
      token: LudoToken;
      cx: number;
      cy: number;
      scale: number;
    }[] = [];

    for (const group of groups.values()) {
      const [col, row] = getTokenBoardCoord(group[0]);
      const baseX = col * CELL;
      const baseY = row * CELL;
      if (group.length === 1) {
        result.push({ token: group[0], cx: baseX, cy: baseY, scale: 1 });
      } else {
        group.forEach((tok, idx) => {
          const [ox, oy] = clusterOffsets[idx % clusterOffsets.length];
          result.push({
            token: tok,
            cx: baseX + ox,
            cy: baseY + oy,
            scale: 0.78,
          });
        });
      }
    }
    return result;
  }, [tokens]);

  return (
    <svg
      viewBox={`0 0 ${BOARD_PX} ${BOARD_PX}`}
      className="h-full w-full max-h-full max-w-full rounded-lg border border-neon-cyan/35 bg-[#070a18] shadow-[0_0_28px_-10px_rgba(0,229,255,0.5)]"
      role="img"
      aria-label="Ludo 15 by 15 cyber board"
    >
      {/* 52 Outer Track Cells */}
      {OUTER_TRACK.map(([col, row], idx) => {
        const startColor = START_SQUARE_COLORS[idx];
        const isStar = STAR_SQUARES.has(idx);
        const cx = (col + 0.5) * CELL;
        const cy = (row + 0.5) * CELL;
        return (
          <g key={`track-${idx}`}>
            <rect
              x={col * CELL + 0.7}
              y={row * CELL + 0.7}
              width={CELL - 1.4}
              height={CELL - 1.4}
              rx="2.5"
              fill={startColor ? `${startColor}33` : "#0e142d"}
              stroke={
                startColor
                  ? startColor
                  : isStar
                    ? "rgba(251, 191, 36, 0.45)"
                    : "rgba(148, 163, 184, 0.22)"
              }
              strokeWidth={startColor ? "1.4" : "0.9"}
            />
            {START_SQUARES.has(idx) && renderStarSvg(cx, cy, startColor)}
            {isStar && renderStarSvg(cx, cy, "#FBBF24")}
          </g>
        );
      })}

      {/* 4 Coloured 5-Cell Home Stretches */}
      {LUDO_PLAYERS.map((player) =>
        HOME_STRETCHES[player.id].map(([col, row], idx) => (
          <rect
            key={`stretch-${player.id}-${idx}`}
            x={col * CELL + 0.7}
            y={row * CELL + 0.7}
            width={CELL - 1.4}
            height={CELL - 1.4}
            rx="2.5"
            fill={`${player.colorHex}38`}
            stroke={player.colorHex}
            strokeWidth="1"
          />
        ))
      )}

      {/* 4 Corner Yards */}
      {LUDO_PLAYERS.map((player) => {
        const [yc, yr] = player.yardOrigin;
        const isActive = currentTurn === player.id;
        return (
          <g key={`yard-${player.id}`}>
            <rect
              x={yc * CELL + 2}
              y={yr * CELL + 2}
              width={6 * CELL - 4}
              height={6 * CELL - 4}
              rx="8"
              fill="#0a0e22"
              stroke={player.colorHex}
              strokeWidth={isActive ? "2.4" : "1.2"}
              strokeOpacity={isActive ? "0.95" : "0.45"}
            />
            <rect
              x={yc * CELL + 14}
              y={yr * CELL + 14}
              width={6 * CELL - 28}
              height={6 * CELL - 28}
              rx="6"
              fill={`${player.colorHex}14`}
              stroke={`${player.colorHex}55`}
              strokeWidth="1"
            />
            {YARD_SLOTS[player.id].map(([sx, sy], idx) => (
              <circle
                key={`slot-${player.id}-${idx}`}
                cx={sx * CELL}
                cy={sy * CELL}
                r="10.5"
                fill="#070a18"
                stroke={`${player.colorHex}80`}
                strokeWidth="1.2"
              />
            ))}
          </g>
        );
      })}

      {/* Center 3x3 Victory Home Triangles */}
      <g>
        <rect
          x={6 * CELL}
          y={6 * CELL}
          width={3 * CELL}
          height={3 * CELL}
          fill="#0b1026"
          stroke="#475569"
          strokeWidth="1.2"
        />
        {/* Cyan Bottom Triangle */}
        <polygon
          points={`${6 * CELL},${9 * CELL} ${9 * CELL},${9 * CELL} ${7.5 * CELL},${7.5 * CELL}`}
          fill="#00E5FF45"
          stroke="#00E5FF"
          strokeWidth="1.2"
        />
        {/* Magenta Left Triangle */}
        <polygon
          points={`${6 * CELL},${6 * CELL} ${6 * CELL},${9 * CELL} ${7.5 * CELL},${7.5 * CELL}`}
          fill="#FF4FA345"
          stroke="#FF4FA3"
          strokeWidth="1.2"
        />
        {/* Gold Top Triangle */}
        <polygon
          points={`${6 * CELL},${6 * CELL} ${9 * CELL},${6 * CELL} ${7.5 * CELL},${7.5 * CELL}`}
          fill="#FBBF2445"
          stroke="#FBBF24"
          strokeWidth="1.2"
        />
        {/* Emerald Right Triangle */}
        <polygon
          points={`${9 * CELL},${6 * CELL} ${9 * CELL},${9 * CELL} ${7.5 * CELL},${7.5 * CELL}`}
          fill="#34D39945"
          stroke="#34D399"
          strokeWidth="1.2"
        />
        <circle
          cx={7.5 * CELL}
          cy={7.5 * CELL}
          r="9"
          fill="#090d1f"
          stroke="#e2e8f0"
          strokeWidth="1.2"
        />
      </g>

      {/* All 16 Tokens */}
      {positionedTokens.map(({ token, cx, cy, scale }) => {
        const player = LUDO_PLAYERS[token.playerId];
        const isHumanTurn = currentTurn === 0 && token.playerId === 0;
        const isLegal = isHumanTurn && legalTokenIds.has(token.id);
        const isSelected = isLegal && selectedTokenId === token.id;
        const r = 8.4 * scale;

        return (
          <g
            key={`tok-${token.playerId}-${token.id}`}
            onClick={() => {
              if (isLegal) onSelectToken(token.id);
            }}
            style={{
              cursor: isLegal ? "pointer" : "default",
              transition: reducedMotion ? "none" : "transform 80ms ease-out",
            }}
          >
            {isLegal && (
              <circle
                cx={cx}
                cy={cy}
                r={r + 4.5}
                fill="none"
                stroke={isSelected ? "#FEF08A" : "#FFFFFF"}
                strokeWidth={isSelected ? "2.4" : "1.5"}
                strokeDasharray={isSelected ? undefined : "3 2"}
              />
            )}
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill={player.colorHex}
              stroke="#060814"
              strokeWidth="1.8"
            />
            <circle cx={cx} cy={cy} r={r * 0.45} fill="#ffffff" fillOpacity="0.88" />
          </g>
        );
      })}
    </svg>
  );
}
