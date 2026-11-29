"use client";

import { cn } from "@/lib/utils";

interface ToggleSwitchProps {
  id?: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: string;
}

export function ToggleSwitch({
  id,
  checked,
  onChange,
  disabled = false,
  label,
}: ToggleSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan",
        disabled
          ? "cursor-not-allowed border-white/10 bg-bg-secondary/60 opacity-40"
          : checked
            ? "cursor-pointer border-neon-cyan/60 bg-neon-cyan/20 shadow-[0_0_16px_-4px_rgba(0,229,255,0.7)]"
            : "cursor-pointer border-white/15 bg-bg-secondary hover:border-neon-purple/40"
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block h-5 w-5 rounded-full transition-transform duration-200",
          checked
            ? "translate-x-5 bg-neon-cyan shadow-[0_0_10px_#00E5FF]"
            : "translate-x-0.5 bg-text-secondary"
        )}
      />
    </button>
  );
}
