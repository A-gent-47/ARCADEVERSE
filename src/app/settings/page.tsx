import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/SettingsView";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Configure ARCADEVERSE sound channels, reduced motion, 3D visual quality, and local storage.",
};

export default function SettingsPage() {
  return <SettingsView />;
}
