"use client";

import { useSettingsStore } from "@/store/settingsStore";

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

class RetroSoundService {
  private ctx: AudioContext | null = null;

  private isAudioAllowed(): boolean {
    if (typeof window === "undefined") return false;
    const { masterSound, sfxEnabled } = useSettingsStore.getState();
    return masterSound && sfxEnabled;
  }

  private getContext(): AudioContext | null {
    if (!this.isAudioAllowed()) return null;

    if (!this.ctx) {
      const win = window as WindowWithWebkitAudio;
      const AudioCtx = window.AudioContext ?? win.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => { });
    }

    return this.ctx;
  }

  private scheduleTone(
    ctx: AudioContext,
    options: {
      type: OscillatorType;
      freqStart: number;
      freqEnd?: number;
      startTime: number;
      duration: number;
      gainPeak: number;
    }
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = options.type;
    osc.frequency.setValueAtTime(options.freqStart, options.startTime);
    if (options.freqEnd && options.freqEnd !== options.freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, options.freqEnd),
        options.startTime + options.duration
      );
    }

    gain.gain.setValueAtTime(0.0001, options.startTime);
    gain.gain.exponentialRampToValueAtTime(
      options.gainPeak,
      options.startTime + Math.min(0.012, options.duration * 0.25)
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      options.startTime + options.duration
    );

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(options.startTime);
    osc.stop(options.startTime + options.duration + 0.015);
  }

  playClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 620,
      freqEnd: 880,
      startTime: now,
      duration: 0.045,
      gainPeak: 0.06,
    });
  }

  playMove(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 320,
      freqEnd: 460,
      startTime: now,
      duration: 0.055,
      gainPeak: 0.065,
    });
  }

  playMatch(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 523.25,
      startTime: now,
      duration: 0.08,
      gainPeak: 0.08,
    });
    this.scheduleTone(ctx, {
      type: "sine",
      freqStart: 783.99,
      freqEnd: 1046.5,
      startTime: now + 0.06,
      duration: 0.14,
      gainPeak: 0.09,
    });
  }

  playMismatch(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "sawtooth",
      freqStart: 215,
      freqEnd: 135,
      startTime: now,
      duration: 0.16,
      gainPeak: 0.055,
    });
  }

  playWin(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, index) => {
      this.scheduleTone(ctx, {
        type: "triangle",
        freqStart: freq,
        startTime: now + index * 0.07,
        duration: index === notes.length - 1 ? 0.24 : 0.09,
        gainPeak: 0.085,
      });
    });
  }

  playLoss(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [349.23, 293.66, 220.0];
    notes.forEach((freq, index) => {
      this.scheduleTone(ctx, {
        type: "sawtooth",
        freqStart: freq,
        freqEnd: freq * 0.92,
        startTime: now + index * 0.09,
        duration: 0.14,
        gainPeak: 0.05,
      });
    });
  }

  playDraw(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "sine",
      freqStart: 440,
      startTime: now,
      duration: 0.09,
      gainPeak: 0.07,
    });
    this.scheduleTone(ctx, {
      type: "sine",
      freqStart: 440,
      startTime: now + 0.11,
      duration: 0.13,
      gainPeak: 0.07,
    });
  }

  playCabinetZoom(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Warm CRT power-on sub-hum + ascending arcade synth shimmer
    this.scheduleTone(ctx, {
      type: "sine",
      freqStart: 98,
      freqEnd: 220,
      startTime: now,
      duration: 0.34,
      gainPeak: 0.075,
    });
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 220,
      freqEnd: 660,
      startTime: now + 0.04,
      duration: 0.28,
      gainPeak: 0.055,
    });
    this.scheduleTone(ctx, {
      type: "sine",
      freqStart: 880,
      startTime: now + 0.24,
      duration: 0.14,
      gainPeak: 0.045,
    });
  }

  playEat(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "square",
      freqStart: 540,
      freqEnd: 920,
      startTime: now,
      duration: 0.065,
      gainPeak: 0.045,
    });
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 880,
      freqEnd: 1240,
      startTime: now + 0.045,
      duration: 0.08,
      gainPeak: 0.06,
    });
  }

  playFlap(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 260,
      freqEnd: 580,
      startTime: now,
      duration: 0.075,
      gainPeak: 0.065,
    });
  }

  playScore(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "square",
      freqStart: 987.77, // B5
      startTime: now,
      duration: 0.065,
      gainPeak: 0.045,
    });
    this.scheduleTone(ctx, {
      type: "square",
      freqStart: 1318.51, // E6
      startTime: now + 0.065,
      duration: 0.14,
      gainPeak: 0.05,
    });
  }

  playCrash(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "sawtooth",
      freqStart: 185,
      freqEnd: 48,
      startTime: now,
      duration: 0.24,
      gainPeak: 0.085,
    });
    this.scheduleTone(ctx, {
      type: "square",
      freqStart: 120,
      freqEnd: 42,
      startTime: now + 0.02,
      duration: 0.2,
      gainPeak: 0.055,
    });
  }

  playRotate(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 780,
      freqEnd: 1120,
      startTime: now,
      duration: 0.036,
      gainPeak: 0.05,
    });
  }

  playHardDrop(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 190,
      freqEnd: 58,
      startTime: now,
      duration: 0.11,
      gainPeak: 0.095,
    });
    this.scheduleTone(ctx, {
      type: "square",
      freqStart: 110,
      freqEnd: 46,
      startTime: now,
      duration: 0.085,
      gainPeak: 0.055,
    });
  }

  playLineClear(lines: number): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (lines >= 4) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        this.scheduleTone(ctx, {
          type: "triangle",
          freqStart: freq,
          startTime: now + idx * 0.055,
          duration: idx === 3 ? 0.26 : 0.09,
          gainPeak: 0.085,
        });
      });
      return;
    }

    const chord =
      lines >= 2 ? [440, 587.33, 783.99] : [440, 659.25];
    chord.forEach((freq, idx) => {
      this.scheduleTone(ctx, {
        type: "triangle",
        freqStart: freq,
        startTime: now + idx * 0.045,
        duration: 0.12,
        gainPeak: 0.075,
      });
    });
  }

  playLaser(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const jitter = 0.94 + Math.random() * 0.12;
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 1320 * jitter,
      freqEnd: 330 * jitter,
      startTime: now,
      duration: 0.068,
      gainPeak: 0.031,
    });
  }

  playAlienHit(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "square",
      freqStart: 420,
      freqEnd: 95,
      startTime: now,
      duration: 0.11,
      gainPeak: 0.055,
    });
    this.scheduleTone(ctx, {
      type: "sawtooth",
      freqStart: 280,
      freqEnd: 75,
      startTime: now + 0.025,
      duration: 0.09,
      gainPeak: 0.04,
    });
  }

  playUfo(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const steps = [680, 860, 660, 880];
    steps.forEach((freq, idx) => {
      this.scheduleTone(ctx, {
        type: "sine",
        freqStart: freq,
        freqEnd: idx % 2 === 0 ? 860 : 660,
        startTime: now + idx * 0.055,
        duration: 0.06,
        gainPeak: 0.045,
      });
    });
  }

  playLevelUp(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 987.77];
    notes.forEach((freq, idx) => {
      this.scheduleTone(ctx, {
        type: "triangle",
        freqStart: freq,
        startTime: now + idx * 0.075,
        duration: idx === 2 ? 0.22 : 0.095,
        gainPeak: 0.08,
      });
    });
  }

  playPowerUp(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 783.99, 1174.66];
    notes.forEach((freq, idx) => {
      this.scheduleTone(ctx, {
        type: "triangle",
        freqStart: freq,
        startTime: now + idx * 0.05,
        duration: idx === 2 ? 0.18 : 0.08,
        gainPeak: 0.075,
      });
    });
  }

  playEmp(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep sub-bass thump
    this.scheduleTone(ctx, {
      type: "sine",
      freqStart: 125,
      freqEnd: 34,
      startTime: now,
      duration: 0.36,
      gainPeak: 0.12,
    });
    // Sweeping cyan discharge whoosh
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 1480,
      freqEnd: 190,
      startTime: now + 0.02,
      duration: 0.32,
      gainPeak: 0.085,
    });
  }

  playArmorHit(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 1120,
      freqEnd: 820,
      startTime: now,
      duration: 0.06,
      gainPeak: 0.06,
    });
    this.scheduleTone(ctx, {
      type: "square",
      freqStart: 1620,
      freqEnd: 1280,
      startTime: now + 0.015,
      duration: 0.05,
      gainPeak: 0.032,
    });
  }

  playBossDefeat(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Layered multi-burst explosion rumble
    const booms = [
      { delay: 0, start: 190, end: 42, dur: 0.24 },
      { delay: 0.14, start: 230, end: 48, dur: 0.24 },
      { delay: 0.28, start: 260, end: 38, dur: 0.32 },
    ];
    booms.forEach((b) => {
      this.scheduleTone(ctx, {
        type: "sawtooth",
        freqStart: b.start,
        freqEnd: b.end,
        startTime: now + b.delay,
        duration: b.dur,
        gainPeak: 0.085,
      });
    });

    // Triumphant victory fanfare
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    fanfare.forEach((freq, idx) => {
      this.scheduleTone(ctx, {
        type: "triangle",
        freqStart: freq,
        startTime: now + 0.4 + idx * 0.075,
        duration: idx === fanfare.length - 1 ? 0.32 : 0.1,
        gainPeak: 0.085,
      });
    });
  }

  playPaddleHit(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 220,
      freqEnd: 340,
      startTime: now,
      duration: 0.065,
      gainPeak: 0.075,
    });
  }

  playBrickHit(comboStep = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const clampedCombo = Math.min(12, Math.max(0, comboStep));
    const baseFreq = 460 * Math.pow(1.06, clampedCombo);
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: baseFreq,
      freqEnd: baseFreq * 1.18,
      startTime: now,
      duration: 0.075,
      gainPeak: 0.065,
    });
  }

  playBrickExplode(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "sawtooth",
      freqStart: 240,
      freqEnd: 52,
      startTime: now,
      duration: 0.22,
      gainPeak: 0.09,
    });
    this.scheduleTone(ctx, {
      type: "square",
      freqStart: 150,
      freqEnd: 42,
      startTime: now + 0.02,
      duration: 0.18,
      gainPeak: 0.055,
    });
  }

  playDiceRoll(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const ticks = [0, 0.05, 0.105, 0.165, 0.23];
    ticks.forEach((offset, idx) => {
      const freq = 520 + (idx % 3) * 140;
      this.scheduleTone(ctx, {
        type: "triangle",
        freqStart: freq,
        freqEnd: freq * 0.72,
        startTime: now + offset,
        duration: 0.032,
        gainPeak: 0.05,
      });
    });
  }

  playTokenHop(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, {
      type: "sine",
      freqStart: 560,
      freqEnd: 740,
      startTime: now,
      duration: 0.045,
      gainPeak: 0.055,
    });
  }

  playCapture(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Dramatic descending zap + victory accent
    this.scheduleTone(ctx, {
      type: "sawtooth",
      freqStart: 640,
      freqEnd: 130,
      startTime: now,
      duration: 0.16,
      gainPeak: 0.075,
    });
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 660,
      startTime: now + 0.14,
      duration: 0.08,
      gainPeak: 0.075,
    });
    this.scheduleTone(ctx, {
      type: "triangle",
      freqStart: 987.77,
      startTime: now + 0.21,
      duration: 0.16,
      gainPeak: 0.085,
    });
  }

  dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => { });
      this.ctx = null;
    }
  }
}

export const soundService = new RetroSoundService();

