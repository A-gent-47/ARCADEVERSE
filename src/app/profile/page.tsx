import type { Metadata } from "next";
import { ProfileView } from "@/components/profile/ProfileView";

export const metadata: Metadata = {
  title: "Player Profile",
  description:
    "Manage your ARCADEVERSE nickname, geometric avatar, progression telemetry, favourites, and personal bests.",
};

export default function ProfilePage() {
  return <ProfileView />;
}
