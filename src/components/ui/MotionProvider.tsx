"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { useHydrated } from "@/hooks/useHydrated";
import { useSettingsStore } from "@/store/settingsStore";

interface MotionProviderProps {
  children: ReactNode;
}

export function MotionProvider({ children }: MotionProviderProps) {
  const hydrated = useHydrated();
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);

  const policy = hydrated && reducedMotion ? "always" : "user";

  return <MotionConfig reducedMotion={policy}>{children}</MotionConfig>;
}
