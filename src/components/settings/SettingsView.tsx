"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Music,
  Sliders,
  Sparkles,
  User,
  Volume2,
} from "lucide-react";
import { HudBadge } from "@/components/ui/HudBadge";
import { NeonPanel } from "@/components/ui/NeonPanel";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { useHydrated } from "@/hooks/useHydrated";
import { cn } from "@/lib/utils";
import { clearAllArcadeverseStorage } from "@/services/storage/localStorage";
import { useGameStore } from "@/store/gameStore";
import { usePlayerStore } from "@/store/playerStore";
import {
  useSettingsStore,
  type VisualQuality,
} from "@/store/settingsStore";

const QUALITY_OPTIONS: readonly {
  value: VisualQuality;
  label: string;
  description: string;
}[] = [
  {
    value: "low",
    label: "Low",
    description:
      "Flat floor shading, minimal glow bloom, and zero ambient particles for maximum frame stability.",
  },
  {
    value: "medium",
    label: "Medium",
    description:
      "Balanced cabinet emissives, subtle floor reflections, and moderate neon dust particles.",
  },
  {
    value: "high",
    label: "High",
    description:
      "Full 3D reflective corridor floor, dynamic cabinet bloom, and dense atmospheric particles.",
  },
] as const;

export function SettingsView() {
  const hydrated = useHydrated();

  const masterSound = useSettingsStore((state) => state.masterSound);
  const musicEnabled = useSettingsStore((state) => state.musicEnabled);
  const sfxEnabled = useSettingsStore((state) => state.sfxEnabled);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const visualQuality = useSettingsStore((state) => state.visualQuality);
  const toggleMasterSound = useSettingsStore((state) => state.toggleMasterSound);
  const toggleMusic = useSettingsStore((state) => state.toggleMusic);
  const toggleSfx = useSettingsStore((state) => state.toggleSfx);
  const toggleReducedMotion = useSettingsStore(
    (state) => state.toggleReducedMotion
  );
  const setVisualQuality = useSettingsStore((state) => state.setVisualQuality);
  const resetSettings = useSettingsStore((state) => state.resetSettings);

  const nickname = usePlayerStore((state) => state.nickname);
  const setNickname = usePlayerStore((state) => state.setNickname);
  const resetProfile = usePlayerStore((state) => state.resetProfile);
  const resetGameData = useGameStore((state) => state.resetGameData);

  const [nicknameInput, setNicknameInput] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const currentMasterSound = hydrated ? masterSound : true;
  const currentMusic = hydrated ? musicEnabled : true;
  const currentSfx = hydrated ? sfxEnabled : true;
  const currentReducedMotion = hydrated ? reducedMotion : false;
  const currentQuality = hydrated ? visualQuality : "high";
  const currentNickname = hydrated ? nickname : "PLAYER_01";
  const displayedInput = nicknameInput ?? currentNickname;

  function handleSaveNickname(event: React.FormEvent) {
    event.preventDefault();
    setNickname(displayedInput);
    setNicknameInput(null);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2000);
  }

  function handleConfirmResetAll() {
    resetSettings();
    resetProfile();
    resetGameData();
    clearAllArcadeverseStorage();
    setNicknameInput(null);
    setConfirmingReset(false);
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1.5 border-b border-white/10 pb-5">
        <HudBadge tone="cyan" pulseDot>
          LOCAL SYSTEM CONFIG
        </HudBadge>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
          Settings
        </h1>
        <p className="text-sm text-text-secondary">
          Audio, accessibility, 3D rendering quality, and operator profile
          preferences persisted locally in your browser.
        </p>
      </header>

      {/* Audio Settings */}
      <NeonPanel accent="cyan" className="p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-neon-cyan" />
          <h2 className="font-display text-lg font-bold text-text-primary">
            Audio Controls
          </h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded-md border border-white/10 bg-bg-secondary/60 p-4">
            <div>
              <label
                htmlFor="master-sound-toggle"
                className="block text-sm font-semibold text-text-primary"
              >
                Master Sound
              </label>
              <p className="text-xs text-text-secondary">
                Global audio output switch synced with every cabinet CRT stage.
              </p>
            </div>
            <ToggleSwitch
              id="master-sound-toggle"
              checked={currentMasterSound}
              onChange={toggleMasterSound}
              label="Toggle Master Sound"
            />
          </div>

          <div
            className={cn(
              "flex items-center justify-between gap-4 rounded-md border border-white/10 bg-bg-secondary/60 p-4 transition-opacity",
              !currentMasterSound && "opacity-55"
            )}
          >
            <div className="flex items-start gap-2.5">
              <Music className="mt-0.5 h-4 w-4 shrink-0 text-neon-purple" />
              <div>
                <label
                  htmlFor="music-toggle"
                  className="block text-sm font-semibold text-text-primary"
                >
                  Synthwave Music
                </label>
                <p className="text-xs text-text-secondary">
                  {currentMasterSound
                    ? "Ambient corridor & cabinet soundtrack channels."
                    : "Disabled while Master Sound is muted."}
                </p>
              </div>
            </div>
            <ToggleSwitch
              id="music-toggle"
              checked={currentMasterSound && currentMusic}
              onChange={toggleMusic}
              disabled={!currentMasterSound}
              label="Toggle Music"
            />
          </div>

          <div
            className={cn(
              "flex items-center justify-between gap-4 rounded-md border border-white/10 bg-bg-secondary/60 p-4 transition-opacity",
              !currentMasterSound && "opacity-55"
            )}
          >
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-neon-pink" />
              <div>
                <label
                  htmlFor="sfx-toggle"
                  className="block text-sm font-semibold text-text-primary"
                >
                  Sound Effects (SFX)
                </label>
                <p className="text-xs text-text-secondary">
                  {currentMasterSound
                    ? "UI clicks, arcade chimes, and in-game synthesized feedback."
                    : "Disabled while Master Sound is muted."}
                </p>
              </div>
            </div>
            <ToggleSwitch
              id="sfx-toggle"
              checked={currentMasterSound && currentSfx}
              onChange={toggleSfx}
              disabled={!currentMasterSound}
              label="Toggle Sound Effects"
            />
          </div>
        </div>
      </NeonPanel>

      {/* Visual Quality & Motion */}
      <NeonPanel accent="purple" className="p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2">
          <Sliders className="h-4 w-4 text-neon-purple" />
          <h2 className="font-display text-lg font-bold text-text-primary">
            Visual Quality & Accessibility
          </h2>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 rounded-md border border-white/10 bg-bg-secondary/60 p-4">
            <div>
              <label
                htmlFor="reduced-motion-toggle"
                className="block text-sm font-semibold text-text-primary"
              >
                Reduced Motion
              </label>
              <p className="text-xs text-text-secondary">
                Minimizes UI transitions and Framer Motion spring animations
                across the platform.
              </p>
            </div>
            <ToggleSwitch
              id="reduced-motion-toggle"
              checked={currentReducedMotion}
              onChange={toggleReducedMotion}
              label="Toggle Reduced Motion"
            />
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-text-primary">
                3D Corridor Visual Quality
              </p>
              <p className="text-xs text-text-secondary">
                Configures reflection passes, bloom intensity, and particle
                density for Pass 1B&apos;s walkable 3D corridor.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {QUALITY_OPTIONS.map((option) => {
                const selected = currentQuality === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setVisualQuality(option.value)}
                    aria-pressed={selected}
                    className={cn(
                      "rounded-md border p-4 text-left transition-all",
                      selected
                        ? "border-neon-cyan bg-neon-cyan/10 shadow-[0_0_20px_-8px_rgba(0,229,255,0.65)]"
                        : "border-white/10 bg-bg-secondary/60 hover:border-neon-purple/40"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-text-primary">
                        {option.label}
                      </span>
                      {selected && (
                        <HudBadge
                          tone="cyan"
                          className="px-1.5 py-0.5 text-[9px]"
                        >
                          ACTIVE
                        </HudBadge>
                      )}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                      {option.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </NeonPanel>

      {/* Operator Nickname Sync */}
      <NeonPanel className="p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <User className="h-4 w-4 text-neon-cyan" />
          <h2 className="font-display text-lg font-bold text-text-primary">
            Operator Nickname
          </h2>
        </div>

        <form
          onSubmit={handleSaveNickname}
          className="flex flex-wrap items-center gap-3"
        >
          <input
            type="text"
            value={displayedInput}
            onChange={(event) => setNicknameInput(event.target.value)}
            maxLength={18}
            aria-label="Operator nickname"
            className="w-full max-w-xs rounded-md border border-white/15 bg-bg-secondary px-3.5 py-2 font-mono text-sm text-text-primary focus:border-neon-cyan focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-md border border-neon-cyan/50 bg-neon-cyan/15 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-neon-cyan hover:bg-neon-cyan/25"
          >
            <Check className="h-3.5 w-3.5" />
            Save Nickname
          </button>
          {savedBanner && (
            <span className="font-mono text-xs text-neon-cyan">
              Saved to local profile.
            </span>
          )}
        </form>
      </NeonPanel>

      {/* Reset All Local Data */}
      <NeonPanel accent="pink" className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-neon-pink" />
              <h2 className="font-display text-lg font-bold text-text-primary">
                Reset All Local Data
              </h2>
            </div>
            <p className="max-w-xl text-xs leading-relaxed text-text-secondary">
              Clears your saved nickname, avatar selection, favourites, recently
              visited history, and audio/visual preferences from{" "}
              <code className="font-mono text-text-primary">localStorage</code>.
            </p>
          </div>

          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="rounded-md border border-neon-pink/55 bg-neon-pink/15 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-neon-pink hover:bg-neon-pink/25"
            >
              Reset All Local Data
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-neon-pink">
                Confirm permanent wipe?
              </span>
              <button
                type="button"
                onClick={handleConfirmResetAll}
                className="rounded-md border border-neon-pink bg-neon-pink px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-bg-primary hover:opacity-90"
              >
                Yes, Wipe Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="rounded-md border border-white/15 bg-bg-secondary px-3.5 py-2 font-mono text-xs uppercase tracking-wider text-text-secondary hover:text-text-primary"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {resetDone && (
          <p className="mt-3 font-mono text-xs text-neon-cyan">
            All ARCADEVERSE local storage keys have been cleared and defaults
            restored.
          </p>
        )}
      </NeonPanel>
    </div>
  );
}
