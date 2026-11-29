import type { GameId } from "@/games/types/game";
import { cn } from "@/lib/utils";

interface GameEmblemProps {
  gameId: GameId;
  accentColor: string;
  secondaryColor?: string;
  className?: string;
}

export function GameEmblem({
  gameId,
  accentColor,
  secondaryColor = "#00E5FF",
  className,
}: GameEmblemProps) {
  return (
    <svg
      viewBox="0 0 240 136"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("h-full w-full", className)}
    >
      <defs>
        <linearGradient
          id={`bg-${gameId}`}
          x1="0"
          y1="0"
          x2="240"
          y2="136"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#11111F" />
          <stop offset="100%" stopColor="#1D1933" />
        </linearGradient>
        <pattern
          id={`grid-${gameId}`}
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 20 0 L 0 0 0 20"
            fill="none"
            stroke={accentColor}
            strokeOpacity="0.12"
            strokeWidth="1"
          />
        </pattern>
      </defs>

      <rect width="240" height="136" rx="10" fill={`url(#bg-${gameId})`} />
      <rect width="240" height="136" rx="10" fill={`url(#grid-${gameId})`} />

      {/* Outer cabinet visor frame */}
      <rect
        x="10"
        y="10"
        width="220"
        height="116"
        rx="6"
        stroke={accentColor}
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />
      <circle cx="22" cy="22" r="2.5" fill={accentColor} />
      <circle cx="218" cy="22" r="2.5" fill={secondaryColor} />

      {gameId === "ludo" && (
        <g>
          <rect
            x="80"
            y="28"
            width="80"
            height="80"
            rx="6"
            fill="#090914"
            stroke={accentColor}
            strokeWidth="1.5"
          />
          <rect
            x="86"
            y="34"
            width="28"
            height="28"
            rx="3"
            fill="#FF4FA3"
            fillOpacity="0.22"
            stroke="#FF4FA3"
            strokeWidth="1.5"
          />
          <rect
            x="126"
            y="34"
            width="28"
            height="28"
            rx="3"
            fill="#00E5FF"
            fillOpacity="0.22"
            stroke="#00E5FF"
            strokeWidth="1.5"
          />
          <rect
            x="86"
            y="74"
            width="28"
            height="28"
            rx="3"
            fill="#9B5CFF"
            fillOpacity="0.24"
            stroke="#9B5CFF"
            strokeWidth="1.5"
          />
          <rect
            x="126"
            y="74"
            width="28"
            height="28"
            rx="3"
            fill="#F5F3FF"
            fillOpacity="0.12"
            stroke="#F5F3FF"
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
          <polygon points="120,58 130,68 120,78 110,68" fill={secondaryColor} />
          <circle cx="100" cy="48" r="4" fill="#FF4FA3" />
          <circle cx="140" cy="48" r="4" fill="#00E5FF" />
          <circle cx="100" cy="88" r="4" fill="#9B5CFF" />
          <circle cx="140" cy="88" r="4" fill="#F5F3FF" />
        </g>
      )}

      {gameId === "tic-tac-toe" && (
        <g>
          <line
            x1="104"
            y1="26"
            x2="104"
            y2="110"
            stroke={accentColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="136"
            y1="26"
            x2="136"
            y2="110"
            stroke={accentColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="76"
            y1="54"
            x2="164"
            y2="54"
            stroke={accentColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="76"
            y1="82"
            x2="164"
            y2="82"
            stroke={accentColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M82 32L96 46M96 32L82 46"
            stroke="#00E5FF"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M113 61L127 75M127 61L113 75"
            stroke="#00E5FF"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M144 90L158 104M158 90L144 104"
            stroke="#00E5FF"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="150" cy="39" r="8" stroke="#FF4FA3" strokeWidth="3" />
          <circle cx="89" cy="97" r="8" stroke="#9B5CFF" strokeWidth="3" />
        </g>
      )}

      {gameId === "flappy-bird" && (
        <g>
          <rect
            x="58"
            y="14"
            width="24"
            height="42"
            rx="3"
            fill="#9B5CFF"
            fillOpacity="0.22"
            stroke="#9B5CFF"
            strokeWidth="2"
          />
          <rect
            x="58"
            y="84"
            width="24"
            height="38"
            rx="3"
            fill="#9B5CFF"
            fillOpacity="0.22"
            stroke="#9B5CFF"
            strokeWidth="2"
          />
          <rect
            x="162"
            y="14"
            width="24"
            height="28"
            rx="3"
            fill={accentColor}
            fillOpacity="0.2"
            stroke={accentColor}
            strokeWidth="2"
          />
          <rect
            x="162"
            y="72"
            width="24"
            height="50"
            rx="3"
            fill={accentColor}
            fillOpacity="0.2"
            stroke={accentColor}
            strokeWidth="2"
          />
          <path
            d="M40 68C64 68 86 58 108 62"
            stroke="#00E5FF"
            strokeDasharray="4 4"
            strokeWidth="1.5"
          />
          <polygon
            points="108,60 132,52 142,61 128,70"
            fill="#FF4FA3"
            stroke="#F5F3FF"
            strokeWidth="1.5"
          />
          <polygon points="142,61 151,58 144,65" fill="#00E5FF" />
        </g>
      )}

      {gameId === "snake" && (
        <g>
          <path
            d="M52 94H92V58H134V82H166"
            stroke={accentColor}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M52 94H92V58H134V82H166"
            stroke="#00E5FF"
            strokeOpacity="0.65"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="170" cy="82" r="7" fill="#00E5FF" />
          <circle cx="172" cy="80" r="1.8" fill="#090914" />
          <polygon points="188,42 196,50 188,58 180,50" fill="#FF4FA3" />
          <circle
            cx="188"
            cy="50"
            r="12"
            stroke="#FF4FA3"
            strokeOpacity="0.35"
            strokeDasharray="3 3"
          />
        </g>
      )}

      {gameId === "space-invaders" && (
        <g>
          {/* Invader pixel silhouette */}
          <g fill="#FF4FA3">
            <rect x="96" y="34" width="6" height="6" />
            <rect x="138" y="34" width="6" height="6" />
            <rect x="102" y="40" width="6" height="6" />
            <rect x="132" y="40" width="6" height="6" />
            <rect x="96" y="46" width="48" height="6" />
            <rect x="90" y="52" width="12" height="6" />
            <rect x="108" y="52" width="24" height="6" />
            <rect x="138" y="52" width="12" height="6" />
            <rect x="84" y="58" width="72" height="6" />
            <rect x="84" y="64" width="6" height="6" />
            <rect x="96" y="64" width="48" height="6" />
            <rect x="150" y="64" width="6" height="6" />
            <rect x="102" y="70" width="12" height="6" />
            <rect x="126" y="70" width="12" height="6" />
          </g>
          {/* Laser & defender */}
          <rect x="118" y="82" width="4" height="14" rx="2" fill="#00E5FF" />
          <polygon
            points="120,98 134,112 106,112"
            fill="#00E5FF"
            fillOpacity="0.85"
          />
        </g>
      )}

      {gameId === "tetris" && (
        <g>
          {/* T-block */}
          <rect x="74" y="34" width="16" height="16" rx="2" fill="#9B5CFF" />
          <rect x="92" y="34" width="16" height="16" rx="2" fill="#9B5CFF" />
          <rect x="110" y="34" width="16" height="16" rx="2" fill="#9B5CFF" />
          <rect x="92" y="52" width="16" height="16" rx="2" fill="#9B5CFF" />
          {/* I-block */}
          <rect x="148" y="28" width="16" height="16" rx="2" fill="#00E5FF" />
          <rect x="148" y="46" width="16" height="16" rx="2" fill="#00E5FF" />
          <rect x="148" y="64" width="16" height="16" rx="2" fill="#00E5FF" />
          <rect x="148" y="82" width="16" height="16" rx="2" fill="#00E5FF" />
          {/* Bottom cleared line preview */}
          <rect x="74" y="96" width="16" height="16" rx="2" fill="#FF4FA3" />
          <rect x="92" y="96" width="16" height="16" rx="2" fill="#FF4FA3" />
          <rect x="110" y="96" width="16" height="16" rx="2" fill="#FF4FA3" />
          <rect x="128" y="96" width="16" height="16" rx="2" fill="#FF4FA3" />
        </g>
      )}

      {gameId === "brick-breaker" && (
        <g>
          <rect x="52" y="28" width="30" height="10" rx="2" fill="#FF4FA3" />
          <rect x="86" y="28" width="30" height="10" rx="2" fill="#9B5CFF" />
          <rect x="120" y="28" width="30" height="10" rx="2" fill="#00E5FF" />
          <rect x="154" y="28" width="30" height="10" rx="2" fill="#FF4FA3" />
          <rect x="68" y="43" width="30" height="10" rx="2" fill="#00E5FF" />
          <rect x="102" y="43" width="30" height="10" rx="2" fill="#FF4FA3" />
          <rect x="136" y="43" width="30" height="10" rx="2" fill="#9B5CFF" />
          <path
            d="M120 100L148 70L116 55"
            stroke="#00E5FF"
            strokeDasharray="4 4"
            strokeWidth="1.5"
          />
          <circle cx="148" cy="70" r="6" fill="#F5F3FF" />
          <rect x="92" y="104" width="56" height="8" rx="4" fill="#00E5FF" />
        </g>
      )}

      {gameId === "memory-match" && (
        <g>
          <rect
            x="54"
            y="30"
            width="38"
            height="48"
            rx="5"
            fill="#17152A"
            stroke="#9B5CFF"
            strokeWidth="2"
          />
          <polygon points="73,44 82,54 73,64 64,54" fill="#00E5FF" />
          <rect
            x="101"
            y="24"
            width="38"
            height="48"
            rx="5"
            fill="#211D36"
            stroke="#FF4FA3"
            strokeWidth="2"
          />
          <circle cx="120" cy="48" r="9" stroke="#FF4FA3" strokeWidth="2.5" />
          <rect
            x="148"
            y="30"
            width="38"
            height="48"
            rx="5"
            fill="#17152A"
            stroke="#9B5CFF"
            strokeWidth="2"
          />
          <polygon points="167,44 176,54 167,64 158,54" fill="#00E5FF" />
          <line
            x1="73"
            y1="88"
            x2="167"
            y2="88"
            stroke="#00E5FF"
            strokeOpacity="0.6"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <circle cx="73" cy="88" r="3" fill="#00E5FF" />
          <circle cx="167" cy="88" r="3" fill="#00E5FF" />
        </g>
      )}
    </svg>
  );
}
