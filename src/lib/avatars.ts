export type AvatarId =
  | "cyber-prism"
  | "neon-visor"
  | "pixel-core"
  | "vector-crown"
  | "pulse-orbit"
  | "synth-grid";

export interface AvatarPreset {
  id: AvatarId;
  label: string;
  accent: string;
}

export const AVATAR_PRESETS: readonly AvatarPreset[] = [
  { id: "cyber-prism", label: "Cyber Prism", accent: "#00E5FF" },
  { id: "neon-visor", label: "Neon Visor", accent: "#9B5CFF" },
  { id: "pixel-core", label: "Pixel Core", accent: "#FF4FA3" },
  { id: "vector-crown", label: "Vector Crown", accent: "#00E5FF" },
  { id: "pulse-orbit", label: "Pulse Orbit", accent: "#9B5CFF" },
  { id: "synth-grid", label: "Synth Grid", accent: "#FF4FA3" },
] as const;

export const DEFAULT_AVATAR_ID: AvatarId = "cyber-prism";

export function isAvatarId(value: string): value is AvatarId {
  return AVATAR_PRESETS.some((preset) => preset.id === value);
}
