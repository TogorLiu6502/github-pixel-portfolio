export type AudioCue =
  | 'introReveal'
  | 'footstep'
  | 'jump'
  | 'land'
  | 'cassettePickup'
  | 'cardOpen'
  | 'cardClose'
  | 'hydrantHit1'
  | 'hydrantHit2'
  | 'hydrantHit3'
  | 'hydrantBreak'
  | 'waterBurst'
  | 'waterLoop'
  | 'waterSplash'
  | 'wellEnter'
  | 'fallWind'
  | 'crtDistortion'
  | 'caveImpact'
  | 'dizzy'
  | 'candleIgnite'
  | 'finalCardPickup';

export class AudioSystem {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambience: OscillatorNode | null = null;
  private ambienceGain: GainNode | null = null;
  private lastFootstep = 0;

  unlock(): void {
    if (typeof window === 'undefined' || !('AudioContext' in window)) return;
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  play(cue: AudioCue): void {
    this.unlock();
    const ctx = this.context;
    const master = this.master;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const settings = this.settingsFor(cue);
    if (cue === 'footstep' && now - this.lastFootstep < 0.13) return;
    if (cue === 'footstep') this.lastFootstep = now;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = settings.wave;
    oscillator.frequency.setValueAtTime(settings.frequency, now);
    if (settings.slideTo) oscillator.frequency.exponentialRampToValueAtTime(settings.slideTo, now + settings.duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(settings.volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + settings.duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(now);
    oscillator.stop(now + settings.duration + 0.02);
  }

  startAmbience(kind: 'surface' | 'cave'): void {
    this.unlock();
    const ctx = this.context;
    const master = this.master;
    if (!ctx || !master) return;
    this.stopAmbience();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = kind === 'surface' ? 72 : 48;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(kind === 'surface' ? 0.018 : 0.028, ctx.currentTime + 1.1);
    oscillator.connect(gain).connect(master);
    oscillator.start();
    this.ambience = oscillator;
    this.ambienceGain = gain;
  }

  stopAmbience(): void {
    if (!this.context || !this.ambience || !this.ambienceGain) return;
    const now = this.context.currentTime;
    this.ambienceGain.gain.cancelScheduledValues(now);
    this.ambienceGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    this.ambience.stop(now + 0.3);
    this.ambience = null;
    this.ambienceGain = null;
  }

  private settingsFor(cue: AudioCue): { frequency: number; slideTo?: number; duration: number; volume: number; wave: OscillatorType } {
    const table: Partial<Record<AudioCue, { frequency: number; slideTo?: number; duration: number; volume: number; wave: OscillatorType }>> = {
      introReveal: { frequency: 116, slideTo: 220, duration: 0.42, volume: 0.06, wave: 'sine' },
      footstep: { frequency: 78, slideTo: 54, duration: 0.08, volume: 0.025, wave: 'square' },
      jump: { frequency: 180, slideTo: 360, duration: 0.16, volume: 0.04, wave: 'triangle' },
      land: { frequency: 88, slideTo: 44, duration: 0.14, volume: 0.055, wave: 'square' },
      cassettePickup: { frequency: 480, slideTo: 760, duration: 0.22, volume: 0.05, wave: 'square' },
      cardOpen: { frequency: 240, slideTo: 420, duration: 0.34, volume: 0.04, wave: 'sine' },
      cardClose: { frequency: 220, slideTo: 90, duration: 0.28, volume: 0.035, wave: 'triangle' },
      hydrantHit1: { frequency: 98, slideTo: 70, duration: 0.16, volume: 0.07, wave: 'square' },
      hydrantHit2: { frequency: 110, slideTo: 56, duration: 0.2, volume: 0.08, wave: 'square' },
      hydrantHit3: { frequency: 180, slideTo: 42, duration: 0.34, volume: 0.1, wave: 'sawtooth' },
      hydrantBreak: { frequency: 72, slideTo: 22, duration: 0.5, volume: 0.11, wave: 'sawtooth' },
      waterBurst: { frequency: 180, slideTo: 660, duration: 0.55, volume: 0.055, wave: 'sine' },
      waterLoop: { frequency: 120, slideTo: 95, duration: 0.5, volume: 0.018, wave: 'sine' },
      waterSplash: { frequency: 280, slideTo: 110, duration: 0.2, volume: 0.04, wave: 'triangle' },
      wellEnter: { frequency: 88, slideTo: 28, duration: 0.7, volume: 0.07, wave: 'sine' },
      fallWind: { frequency: 520, slideTo: 120, duration: 0.5, volume: 0.035, wave: 'sawtooth' },
      crtDistortion: { frequency: 46, slideTo: 32, duration: 0.5, volume: 0.025, wave: 'square' },
      caveImpact: { frequency: 72, slideTo: 25, duration: 0.52, volume: 0.1, wave: 'square' },
      dizzy: { frequency: 440, slideTo: 660, duration: 0.42, volume: 0.035, wave: 'sine' },
      candleIgnite: { frequency: 280, slideTo: 620, duration: 0.22, volume: 0.04, wave: 'sine' },
      finalCardPickup: { frequency: 300, slideTo: 900, duration: 0.64, volume: 0.06, wave: 'triangle' },
    };
    return table[cue] ?? { frequency: 120, duration: 0.12, volume: 0.03, wave: 'sine' };
  }
}
