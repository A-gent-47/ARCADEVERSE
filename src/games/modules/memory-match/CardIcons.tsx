"use client";

export type CardGlyphId =
  | "nova"
  | "circuit"
  | "prism"
  | "bolt"
  | "orb"
  | "crown"
  | "shield"
  | "helix"
  | "comet"
  | "vortex"
  | "pulsar"
  | "core";

export interface GlyphMeta {
  id: CardGlyphId;
  label: string;
  color: string;
}

export const CARD_GLYPHS: readonly GlyphMeta[] = [
  { id: "nova", label: "Nova Star", color: "#00E5FF" },
  { id: "circuit", label: "Cyber Node", color: "#FF4FA3" },
  { id: "prism", label: "Prism Core", color: "#9B5CFF" },
  { id: "bolt", label: "Arc Bolt", color: "#FCD34D" },
  { id: "orb", label: "Horizon Orb", color: "#38BDF8" },
  { id: "crown", label: "Apex Crown", color: "#F472B6" },
  { id: "shield", label: "Aegis Shield", color: "#34D399" },
  { id: "helix", label: "Bio Helix", color: "#A78BFA" },
  { id: "comet", label: "Warp Comet", color: "#FB923C" },
  { id: "vortex", label: "Singularity", color: "#22D3EE" },
  { id: "pulsar", label: "Pulsar Cross", color: "#E879F9" },
  { id: "core", label: "Hex Reactor", color: "#60A5FA" },
] as const;

export function CardGlyphIcon({
  glyph,
  color,
  className = "h-7 w-7 sm:h-8 sm:w-8",
}: {
  glyph: CardGlyphId;
  color: string;
  className?: string;
}) {
  const common = {
    viewBox: "0 0 40 40",
    fill: "none",
    className,
    style: { filter: `drop-shadow(0 0 6px ${color})` },
    "aria-hidden": true as const,
  };

  switch (glyph) {
    case "nova":
      return (
        <svg {...common}>
          <path
            d="M20 4L23.5 16.5L36 20L23.5 23.5L20 36L16.5 23.5L4 20L16.5 16.5L20 4Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={`${color}24`}
          />
          <circle cx="20" cy="20" r="3" fill={color} />
        </svg>
      );
    case "circuit":
      return (
        <svg {...common}>
          <rect
            x="13"
            y="13"
            width="14"
            height="14"
            rx="3"
            stroke={color}
            strokeWidth="2.4"
            fill={`${color}24`}
          />
          <path
            d="M20 5V13M20 27V35M5 20H13M27 20H35"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="20" cy="5" r="2" fill={color} />
          <circle cx="35" cy="20" r="2" fill={color} />
          <circle cx="5" cy="20" r="2" fill={color} />
          <circle cx="20" cy="35" r="2" fill={color} />
        </svg>
      );
    case "prism":
      return (
        <svg {...common}>
          <polygon
            points="20,5 34,31 6,31"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={`${color}22`}
          />
          <polygon
            points="20,14 27,27 13,27"
            stroke={color}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "bolt":
      return (
        <svg {...common}>
          <path
            d="M23 4L9 22H19L16 36L31 18H21L23 4Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={`${color}26`}
          />
        </svg>
      );
    case "orb":
      return (
        <svg {...common}>
          <circle
            cx="20"
            cy="20"
            r="9"
            stroke={color}
            strokeWidth="2.4"
            fill={`${color}26`}
          />
          <ellipse
            cx="20"
            cy="20"
            rx="16"
            ry="6"
            transform="rotate(-24 20 20)"
            stroke={color}
            strokeWidth="2"
          />
        </svg>
      );
    case "crown":
      return (
        <svg {...common}>
          <path
            d="M6 29L9 13L15.5 20L20 10L24.5 20L31 13L34 29H6Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={`${color}24`}
          />
          <line
            x1="8"
            y1="33"
            x2="32"
            y2="33"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path
            d="M20 5L32 10V19C32 27 26.8 32.5 20 35C13.2 32.5 8 27 8 19V10L20 5Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={`${color}22`}
          />
          <path
            d="M15 20L18.5 23.5L25.5 16"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "helix":
      return (
        <svg {...common}>
          <path
            d="M12 6C12 13 28 13 28 20C28 27 12 27 12 34"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M28 6C28 13 12 13 12 20C12 27 28 27 28 34"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <line x1="14" y1="10" x2="26" y2="10" stroke={color} strokeWidth="1.8" />
          <line x1="14" y1="30" x2="26" y2="30" stroke={color} strokeWidth="1.8" />
        </svg>
      );
    case "comet":
      return (
        <svg {...common}>
          <circle
            cx="26"
            cy="14"
            r="6.5"
            stroke={color}
            strokeWidth="2.4"
            fill={`${color}28`}
          />
          <path
            d="M20 18L7 31M17 14L6 25M24 22L13 33"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "vortex":
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="4" fill={color} />
          <path
            d="M20 7C27.2 7 33 12.8 33 20"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M20 33C12.8 33 7 27.2 7 20"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M11.5 11.5C16.2 6.8 23.8 6.8 28.5 11.5"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case "pulsar":
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="12" stroke={color} strokeWidth="2" strokeDasharray="4 3" />
          <path
            d="M20 5V35M5 20H35"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="20" cy="20" r="4.5" fill={color} />
        </svg>
      );
    case "core":
      return (
        <svg {...common}>
          <polygon
            points="20,5 32,12.5 32,27.5 20,35 8,27.5 8,12.5"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={`${color}22`}
          />
          <circle cx="20" cy="20" r="4.5" stroke={color} strokeWidth="2.2" />
        </svg>
      );
  }
}
