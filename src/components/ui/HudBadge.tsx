import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type HudTone = "neutral" | "purple" | "cyan" | "pink" | "emerald";

const TONE_CLASSES: Record<HudTone, string> = {
  neutral: "border-white/15 bg-white/[0.04] text-text-secondary",
  purple:
    "border-neon-purple/40 bg-neon-purple/10 text-neon-purple shadow-[0_0_16px_-6px_rgba(155,92,255,0.65)]",
  cyan: "border-neon-cyan/40 bg-neon-cyan/10 text-neon-cyan shadow-[0_0_16px_-6px_rgba(0,229,255,0.65)]",
  pink: "border-neon-pink/40 bg-neon-pink/10 text-neon-pink shadow-[0_0_16px_-6px_rgba(255,79,163,0.65)]",
  emerald:
    "border-emerald-400/55 bg-emerald-400/15 text-emerald-300 shadow-[0_0_18px_-4px_rgba(52,211,153,0.85)]",
};

interface HudBadgeProps {
  children: ReactNode;
  tone?: HudTone;
  pulseDot?: boolean;
  className?: string;
}

export function HudBadge({
  children,
  tone = "neutral",
  pulseDot = false,
  className,
}: HudBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em]",
        TONE_CLASSES[tone],
        className
      )}
    >
      {pulseDot && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-current shadow-[0_0_8px_currentColor]"
        />
      )}
      {children}
    </span>
  );
}
