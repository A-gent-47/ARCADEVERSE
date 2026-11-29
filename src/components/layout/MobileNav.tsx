"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cpu } from "lucide-react";
import { PlayerHudBadge } from "@/components/navigation/PlayerHudBadge";
import { isNavItemActive, NAV_ITEMS } from "@/components/navigation/navItems";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-neon-purple/20 bg-bg-secondary/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-neon-cyan/45 bg-neon-cyan/10 text-neon-cyan">
            <Cpu className="h-4 w-4" />
          </div>
          <span className="font-display text-base font-bold tracking-wider text-text-primary">
            ARCADEVERSE
          </span>
        </Link>
        <div className="w-40">
          <PlayerHudBadge compact />
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-neon-purple/25 bg-bg-secondary/95 backdrop-blur-md lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(pathname, item);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                    active
                      ? "text-neon-cyan"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="font-mono text-[10px] uppercase tracking-wider">
                    {item.shortLabel}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
