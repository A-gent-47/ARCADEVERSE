"use client";

import Link from "next/link";
import { AvatarGlyph } from "@/components/ui/AvatarGlyph";
import { useHydrated } from "@/hooks/useHydrated";
import { DEFAULT_AVATAR_ID } from "@/lib/avatars";
import { usePlayerStore } from "@/store/playerStore";

interface PlayerHudBadgeProps {
  compact?: boolean;
}

export function PlayerHudBadge({ compact = false }: PlayerHudBadgeProps) {
  const hydrated = useHydrated();
  const nickname = usePlayerStore((state) => state.nickname);
  const avatarId = usePlayerStore((state) => state.avatarId);
  const level = usePlayerStore((state) => state.level);

  const displayNickname = hydrated ? nickname : "PLAYER_01";
  const displayAvatar = hydrated ? avatarId : DEFAULT_AVATAR_ID;
  const displayLevel = hydrated ? level : 1;

  return (
    <Link
      href="/profile"
      className="group flex items-center gap-3 rounded-lg border border-neon-purple/25 bg-surface-elevated/80 px-3 py-2.5 transition-colors hover:border-neon-cyan/50 hover:bg-surface-elevated"
    >
      <AvatarGlyph avatarId={displayAvatar} size={compact ? 32 : 38} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-xs font-semibold tracking-wider text-text-primary group-hover:text-neon-cyan">
          {displayNickname}
        </p>
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-text-secondary">
          LVL {String(displayLevel).padStart(2, "0")}
        </p>
      </div>
    </Link>
  );
}
