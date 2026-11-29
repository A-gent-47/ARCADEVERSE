import Link from "next/link";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { HudBadge } from "@/components/ui/HudBadge";
import { NeonPanel } from "@/components/ui/NeonPanel";

export default function GlobalNotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <NeonPanel accent="purple" className="max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-neon-purple/50 bg-neon-purple/15 text-neon-purple">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <HudBadge tone="purple">SIGNAL LOST // 404</HudBadge>
        <h1 className="mt-3 font-display text-2xl font-bold text-text-primary">
          Sector Not Found
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          This route does not exist in ARCADEVERSE. Return to the corridor
          gateway or open the Arcade Lobby.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-bg-secondary px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-text-primary hover:border-neon-purple/50"
          >
            <ArrowLeft className="h-4 w-4" />
            Corridor Home
          </Link>
          <Link
            href="/lobby"
            className="inline-flex items-center gap-2 rounded-md border border-neon-cyan/55 bg-neon-cyan/15 px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-neon-cyan hover:bg-neon-cyan/25"
          >
            Arcade Lobby
          </Link>
        </div>
      </NeonPanel>
    </div>
  );
}
