import type { Metadata } from "next";
import { AchievementsView } from "@/components/achievements/AchievementsView";

export const metadata: Metadata = {
  title: "Achievements",
  description:
    "View ARCADEVERSE platform achievements, unlock requirements, and XP rewards.",
};

export default function AchievementsPage() {
  return <AchievementsView />;
}
