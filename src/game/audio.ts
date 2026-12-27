export type MusicMood = 'title' | 'explore' | 'battle' | 'boss' | 'victory';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private currentMood: MusicMood = 'title';
  private musicTimer: number | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else {
      this.startMusic(this.currentMood);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public unlock(): void {
    this.ensureContext();
    if (this.enabled && !this.musicTimer) {
      this.startMusic(this.currentMood);
    }
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public startMusic(mood: MusicMood): void {
    this.currentMood = mood;
    this.stopMusic();
    if (!this.enabled) return;

    const tempoMs =
      mood === 'boss' ? 185 : mood === 'battle' ? 210 : mood === 'victory' ? 240 : 420;

    // Original pleasant pentatonic / heroic progressions
    const scales: Record<MusicMood, number[]> = {
      title: [261.63, 329.63, 392.0, 493.88, 523.25, 392.0, 329.63, 293.66],
      explore: [293.66, 369.99, 440.0, 587.33, 440.0, 369.99, 329.63, 392.0],
      battle: [220.0, 261.63, 329.63, 261.63, 293.66, 349.23, 329.63, 246.94],
      boss: [196.0, 233.08, 293.66, 261.63, 207.65, 293.66, 311.13, 233.08],
      victory: [392.0, 493.88, 587.33, 783.99, 587.33, 659.25, 783.99, 1046.5],
    };

    const bassLine: Record<MusicMood, number[]> = {
      title: [130.81, 130.81, 146.83, 146.83],
      explore: [146.83, 164.81, 130.81, 110.0],
      battle: [110.0, 110.0, 130.81, 98.0],
      boss: [98.0, 103.83, 116.54, 92.5],
      victory: [196.0, 196.0, 261.63, 261.63],
    };

    this.step = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const melody = scales[this.currentMood];
      const bass = bassLine[this.currentMood];
      const freq = melody[this.step % melody.length];
      const bassFreq = bass[Math.floor(this.step / 2) % bass.length];
      const t = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.currentMood === 'battle' || this.currentMood === 'boss' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(this.currentMood === 'title' ? 0.028 : 0.036, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tempoMs * 0.0012);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + tempoMs * 0.0013);

      if (this.step % 2 === 0) {
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bassFreq, t);
        bGain.gain.setValueAtTime(0.0001, t);
        bGain.gain.linearRampToValueAtTime(0.032, t + 0.04);
        bGain.gain.exponentialRampToValueAtTime(0.0001, t + tempoMs * 0.0019);
        bOsc.connect(bGain).connect(this.ctx.destination);
        bOsc.start(t);
        bOsc.stop(t + tempoMs * 0.002);
      }

      this.step += 1;
    }, tempoMs);
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    vol = 0.09
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  public sfxClick(): void {
    this.playTone(620, 480, 0.06, 'sine', 0.05);
  }

  public sfxJump(): void {
    this.playTone(210, 420, 0.14, 'triangle', 0.06);
  }

  public sfxStep(): void {
    this.playTone(110 + Math.random() * 25, 65, 0.045, 'triangle', 0.025);
  }

  public sfxHit(superEffective = false): void {
    if (superEffective) {
      this.playTone(300, 75, 0.22, 'sawtooth', 0.1);
      window.setTimeout(() => this.playTone(540, 140, 0.18, 'triangle', 0.08), 55);
    } else {
      this.playTone(200, 70, 0.15, 'triangle', 0.08);
    }
  }

  public sfxThrow(): void {
    this.playTone(320, 680, 0.18, 'sine', 0.07);
  }

  public sfxShake(): void {
    this.playTone(420, 340, 0.09, 'sine', 0.06);
  }

  public sfxCatch(): void {
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.09);
    window.setTimeout(() => this.playTone(659.25, 659.25, 0.12, 'triangle', 0.09), 110);
    window.setTimeout(() => this.playTone(783.99, 1046.5, 0.28, 'triangle', 0.1), 220);
  }

  public sfxEscape(): void {
    this.playTone(360, 160, 0.2, 'sawtooth', 0.06);
  }

  public sfxHeal(): void {
    this.playTone(440, 554.37, 0.14, 'sine', 0.08);
    window.setTimeout(() => this.playTone(554.37, 659.25, 0.14, 'sine', 0.08), 110);
    window.setTimeout(() => this.playTone(659.25, 880, 0.24, 'sine', 0.09), 220);
  }

  public sfxLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.playTone(n, n * 1.01, 0.16, 'triangle', 0.09), i * 90);
    });
  }

  public sfxEncounter(): void {
    this.playTone(330, 660, 0.18, 'sawtooth', 0.06);
    window.setTimeout(() => this.playTone(440, 880, 0.2, 'sawtooth', 0.06), 110);
  }
}

export const audio = new AudioEngine();
