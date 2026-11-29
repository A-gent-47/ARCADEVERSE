import type { AvatarId } from "@/lib/avatars";
import { cn } from "@/lib/utils";

interface AvatarGlyphProps {
  avatarId: AvatarId;
  size?: number;
  className?: string;
}

export function AvatarGlyph({
  avatarId,
  size = 40,
  className,
}: AvatarGlyphProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="8"
        fill="#11111F"
        stroke="rgba(155, 92, 255, 0.45)"
        strokeWidth="1.5"
      />
      {avatarId === "cyber-prism" && (
        <>
          <polygon
            points="24,8 39,20 33,38 15,38 9,20"
            stroke="#00E5FF"
            strokeWidth="2"
            fill="rgba(0,229,255,0.1)"
          />
          <polygon
            points="24,14 31,24 24,34 17,24"
            fill="#9B5CFF"
            fillOpacity="0.8"
          />
          <circle cx="24" cy="24" r="2.5" fill="#F5F3FF" />
        </>
      )}
      {avatarId === "neon-visor" && (
        <>
          <circle
            cx="24"
            cy="24"
            r="14"
            stroke="#9B5CFF"
            strokeWidth="2"
            fill="rgba(155,92,255,0.1)"
          />
          <rect
            x="12"
            y="19"
            width="24"
            height="8"
            rx="4"
            fill="#00E5FF"
            fillOpacity="0.88"
          />
          <line
            x1="16"
            y1="23"
            x2="32"
            y2="23"
            stroke="#090914"
            strokeWidth="2"
          />
        </>
      )}
      {avatarId === "pixel-core" && (
        <>
          <rect x="12" y="12" width="8" height="8" fill="#FF4FA3" />
          <rect x="28" y="12" width="8" height="8" fill="#00E5FF" />
          <rect x="20" y="20" width="8" height="8" fill="#F5F3FF" />
          <rect x="12" y="28" width="8" height="8" fill="#9B5CFF" />
          <rect x="28" y="28" width="8" height="8" fill="#FF4FA3" />
        </>
      )}
      {avatarId === "vector-crown" && (
        <>
          <path
            d="M10 33L13 15L20 23L24 12L28 23L35 15L38 33H10Z"
            stroke="#00E5FF"
            strokeWidth="2"
            fill="rgba(0,229,255,0.14)"
            strokeLinejoin="round"
          />
          <rect x="11" y="35" width="26" height="3" rx="1.5" fill="#FF4FA3" />
        </>
      )}
      {avatarId === "pulse-orbit" && (
        <>
          <circle cx="24" cy="24" r="5" fill="#9B5CFF" />
          <ellipse
            cx="24"
            cy="24"
            rx="16"
            ry="7"
            transform="rotate(-28 24 24)"
            stroke="#00E5FF"
            strokeWidth="2"
          />
          <ellipse
            cx="24"
            cy="24"
            rx="16"
            ry="7"
            transform="rotate(28 24 24)"
            stroke="#FF4FA3"
            strokeWidth="2"
          />
        </>
      )}
      {avatarId === "synth-grid" && (
        <>
          <circle
            cx="24"
            cy="21"
            r="10"
            fill="rgba(255,79,163,0.22)"
            stroke="#FF4FA3"
            strokeWidth="2"
          />
          <line
            x1="9"
            y1="29"
            x2="39"
            y2="29"
            stroke="#00E5FF"
            strokeWidth="2"
          />
          <line
            x1="12"
            y1="34"
            x2="36"
            y2="34"
            stroke="#9B5CFF"
            strokeWidth="2"
          />
          <line
            x1="16"
            y1="39"
            x2="32"
            y2="39"
            stroke="#00E5FF"
            strokeWidth="1.5"
          />
        </>
      )}
    </svg>
  );
}
