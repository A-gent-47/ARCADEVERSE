"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cpu } from "lucide-react";
import { PlayerHudBadge } from "@/components/navigation/PlayerHudBadge";
import { isNavItemActive, NAV_ITEMS } from "@/components/navigation/navItems";
import { HudBadge } from "@/components/ui/HudBadge";
import { GameRegistry } from "@/games/registry/gameRegistry";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const machineCount = GameRegistry.getCount();

  return (
    <aside
      aria-label="Primary navigation"
      className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-neon-purple/20 lg:bg-bg-secondary/95"
    >
      <div className="flex h-full flex-col justify-between overflow-y-auto p-5">
        <div className="space-y-6">
          <Link href="/" className="group block space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-neon-cyan/45 bg-neon-cyan/10 text-neon-cyan shadow-[0_0_18px_-6px_rgba(0,229,255,0.7)]">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <span className="block font-display text-lg font-bold tracking-wider text-text-primary group-hover:text-neon-cyan">
                  ARCADEVERSE
                </span>
                <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-text-secondary">
                  SYS // V1.0
                </span>
              </div>
            </div>
          </Link>

          <HudBadge tone="cyan" pulseDot className="w-full justify-center">
            {machineCount} MACHINES READY
          </HudBadge>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-sm font-medium transition-all duration-150",
                    active
                      ? "border-neon-cyan/45 bg-neon-cyan/10 text-text-primary shadow-[0_0_20px_-8px_rgba(0,229,255,0.65)]"
                      : "border-transparent text-text-secondary hover:border-neon-purple/30 hover:bg-surface/80 hover:text-text-primary"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-neon-cyan"
                        : "text-text-secondary group-hover:text-neon-purple"
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="ml-auto h-1.5 w-1.5 rounded-full bg-neon-cyan shadow-[0_0_8px_#00E5FF]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 shrink-0 space-y-3 border-t border-white/10 pt-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-text-secondary">
            Active Operator
          </p>
          <PlayerHudBadge />
        </div>
      </div>
    </aside>
  );
}
