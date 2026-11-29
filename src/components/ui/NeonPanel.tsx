import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PanelAccent = "purple" | "cyan" | "pink" | "subtle";

const ACCENT_CLASSES: Record<PanelAccent, string> = {
  subtle: "border-white/10 hover:border-neon-purple/35",
  purple:
    "border-neon-purple/35 shadow-[0_0_28px_-12px_rgba(155,92,255,0.45)]",
  cyan: "border-neon-cyan/35 shadow-[0_0_28px_-12px_rgba(0,229,255,0.42)]",
  pink: "border-neon-pink/35 shadow-[0_0_28px_-12px_rgba(255,79,163,0.42)]",
};

interface NeonPanelProps {
  children: ReactNode;
  accent?: PanelAccent;
  elevated?: boolean;
  className?: string;
}

export function NeonPanel({
  children,
  accent = "subtle",
  elevated = false,
  className,
}: NeonPanelProps) {
  return (
    <div
      className={cn(
        "relative rounded-lg border transition-colors duration-200",
        elevated ? "bg-surface-elevated" : "bg-surface",
        ACCENT_CLASSES[accent],
        className
      )}
    >
      {children}
    </div>
  );
}
