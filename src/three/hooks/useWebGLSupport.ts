"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

function detectWebGL(): boolean {
  if (typeof window === "undefined") {
    return true;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function useWebGLSupport(): { supported: boolean; checked: boolean } {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) {
    return { supported: true, checked: false };
  }

  return { supported: detectWebGL(), checked: true };
}
