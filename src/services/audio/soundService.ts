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

  dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => { });
      this.ctx = null;
    }
  }
}

export const soundService = new RetroSoundService();

