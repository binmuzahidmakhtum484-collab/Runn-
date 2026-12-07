export class RaceAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engOsc: OscillatorNode | null = null;
  private engGain: GainNode | null = null;
  private squealGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(next ? 0 : 1, this.ctx.currentTime, 0.02);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 1;
      master.connect(ctx.destination);
      this.masterGain = master;

      const eng = ctx.createOscillator();
      eng.type = 'sawtooth';
      const engGain = ctx.createGain();
      engGain.gain.value = 0;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 700;

      eng.connect(lp);
      lp.connect(engGain);
      engGain.connect(master);
      eng.start();

      this.engOsc = eng;
      this.engGain = engGain;

      const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = nb.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = nb;

      const sq = ctx.createBufferSource();
      sq.buffer = nb;
      sq.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      bp.Q.value = 4;

      const sqGain = ctx.createGain();
      sqGain.gain.value = 0;

      sq.connect(bp);
      bp.connect(sqGain);
      sqGain.connect(master);
      sq.start();

      this.squealGain = sqGain;
    } catch {
      // Ignore audio initialization failures in restricted environments
    }
  }

  public updateDrive(
    speed: number,
    active: boolean,
    accelerating: boolean,
    boosting: boolean,
    skidding: boolean
  ): void {
    if (!this.ctx || !this.engOsc || !this.engGain || !this.squealGain) return;
    const now = this.ctx.currentTime;
    const gear = Math.min(6, 1 + Math.floor(speed / 40));
    const rpm = (speed % 40) / 40;
    this.engOsc.frequency.setTargetAtTime(55 + rpm * 90 + gear * 14 + (boosting ? 30 : 0), now, 0.05);
    this.engGain.gain.setTargetAtTime(active ? 0.04 + 0.03 * (accelerating ? 1 : 0) : 0.008, now, 0.1);
    this.squealGain.gain.setTargetAtTime(active && skidding ? 0.12 : 0, now, 0.05);
  }

  public silenceEngine(): void {
    if (!this.ctx || !this.engGain || !this.squealGain) return;
    const now = this.ctx.currentTime;
    this.engGain.gain.setTargetAtTime(0, now, 0.05);
    this.squealGain.gain.setTargetAtTime(0, now, 0.05);
  }

  public thump(): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const fl = this.ctx.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = 500;

    const gn = this.ctx.createGain();
    gn.gain.setValueAtTime(0.5, now);
    gn.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    src.connect(fl);
    fl.connect(gn);
    gn.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.42);
  }

  public tone(type: OscillatorType, freq: number, volume: number, duration: number, delay = 0): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gn = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gn.gain.setValueAtTime(volume, t);
    gn.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gn);
    gn.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  public playCountdownTick(go: boolean): void {
    if (go) {
      this.tone('triangle', 880, 0.14, 0.28);
    } else {
      this.tone('triangle', 440, 0.1, 0.14);
    }
  }

  public playRecoveryChime(): void {
    this.tone('sine', 587.33, 0.09, 0.11, 0);
    this.tone('sine', 880, 0.11, 0.18, 0.07);
  }

  public playFinishFanfare(rank: number): void {
    const notes = rank === 1 ? [523.25, 659.25, 783.99, 1046.5] : [440, 523.25, 659.25];
    notes.forEach((f, idx) => {
      this.tone('triangle', f, 0.1, 0.22, idx * 0.09);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.engOsc = null;
      this.engGain = null;
      this.squealGain = null;
    }
  }
}
