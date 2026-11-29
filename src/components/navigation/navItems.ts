import type { LucideIcon } from "lucide-react";
import { Compass, Settings, Trophy, User } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  matchPrefix?: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/",
    label: "Arcade Corridor",
    shortLabel: "Corridor",
    icon: Compass,
  },
  {
    href: "/profile",
    label: "Player Profile",
    shortLabel: "Profile",
    icon: User,
  },
  {
    href: "/achievements",
    label: "Achievements",
    shortLabel: "Badges",
    icon: Trophy,
  },
  {
    href: "/settings",
    label: "Settings",
    shortLabel: "Settings",
    icon: Settings,
  },
] as const;

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/") {
    return pathname === "/";
  }
  if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
    return true;
  }
  if (item.matchPrefix && pathname.startsWith(item.matchPrefix)) {
    return true;
  }
  return false;
}
