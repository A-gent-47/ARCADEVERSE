import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameLaunchView } from "@/components/games/GameLaunchView";
import { GameRegistry } from "@/games/registry/gameRegistry";

export function generateStaticParams() {
  return GameRegistry.getAll().map((game) => ({
    gameId: game.id,
  }));
}

export async function generateMetadata({
  params,
}: PageProps<"/games/[gameId]">): Promise<Metadata> {
  const { gameId } = await params;
  const game = GameRegistry.getById(gameId);

  if (!game) {
    return { title: "Cabinet Not Found" };
  }

  return {
    title: game.title,
    description: `${game.title} — ${game.tagline}. ${game.description}`,
  };
}

export default async function GameLaunchPage({
  params,
}: PageProps<"/games/[gameId]">) {
  const { gameId } = await params;
  const game = GameRegistry.getById(gameId);

  if (!game) {
    notFound();
  }

  return <GameLaunchView game={game} />;
}
