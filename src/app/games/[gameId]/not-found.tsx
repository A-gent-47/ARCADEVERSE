import Link from "next/link";
import { ArrowLeft, AlertOctagon } from "lucide-react";
import { HudBadge } from "@/components/ui/HudBadge";
import { NeonPanel } from "@/components/ui/NeonPanel";

export default function GameNotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <NeonPanel accent="pink" className="max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-neon-pink/50 bg-neon-pink/15 text-neon-pink">
          <AlertOctagon className="h-6 w-6" />
        </div>
        <HudBadge tone="pink">ERROR 404 // UNKNOWN CABINET</HudBadge>
        <h1 className="mt-3 font-display text-2xl font-bold text-text-primary">
          Machine Not Found
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          The requested cabinet ID is not registered in the ARCADEVERSE
          corridor manifest.
        </p>
        <Link
          href="/lobby"
          className="mt-6 inline-flex items-center gap-2 rounded-md border border-neon-cyan/55 bg-neon-cyan/15 px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-neon-cyan hover:bg-neon-cyan/25"
        >
          <ArrowLeft className="h-4 w-4" />
          Return to Arcade Lobby
        </Link>
      </NeonPanel>
    </div>
  );
}
