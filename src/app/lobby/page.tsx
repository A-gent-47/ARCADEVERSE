import type { Metadata } from "next";
import { LobbyView } from "@/components/lobby/LobbyView";

export const metadata: Metadata = {
  title: "Arcade Lobby",
  description:
    "Browse all 8 ARCADEVERSE cabinets, filter by genre, manage favourites, and inspect machine standby bays.",
};

export default function LobbyPage() {
  return <LobbyView />;
}
