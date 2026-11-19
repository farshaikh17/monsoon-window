import { CompartmentState, WindowState, LampState, TrainSpeed } from '../types';
import { createPinkNoiseBuffer, createBrownNoiseBuffer } from './noise';
import { TrackRhythmGenerator } from './trackRhythm';
import { LampHumGenerator } from './lampHum';
import { playCompartmentChime } from './chime';

export function calculateWindowFilterCutoff(windowState: WindowState): number {
  switch (windowState) {
    case 'closed':
      return 650;
    case 'half':
      return 3500;
    case 'open':
      return 12000;
  }
}

export function getTrackRhythmBpm(speed: TrainSpeed): number {
  switch (speed) {
    case 'idle':
      return 0;
    case 'cruising':
      return 75;
    case 'express':
      return 120;
  }
}

export function calculateLampHumGain(lampState: LampState): number {
  return lampState === 'on' ? 0.08 : 0.0;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windowFilter: BiquadFilterNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private trackRhythm: TrackRhythmGenerator | null = null;
  private lampHum: LampHumGenerator | null = null;
  private isInitialized: boolean = false;
  private isMuted: boolean = false;
  private volume: number = 0.75;

  public async init(): Promise<boolean> {
    if (this.isInitialized && this.ctx) {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return true;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }

      // Master output node
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Window acoustic lowpass filter (simulates interior vs exterior acoustic barrier)
      this.windowFilter = this.ctx.createBiquadFilter();
      this.windowFilter.type = 'lowpass';
      this.windowFilter.frequency.setValueAtTime(650, this.ctx.currentTime);
      this.windowFilter.connect(this.masterGain);

      // Procedural rain (pink noise)
      const rainBuffer = createPinkNoiseBuffer(this.ctx, 6);
      this.rainSource = this.ctx.createBufferSource();
      this.rainSource.buffer = rainBuffer;
      this.rainSource.loop = true;

      const rainGain = this.ctx.createGain();
      rainGain.gain.value = 0.5;
      this.rainSource.connect(rainGain);
      rainGain.connect(this.windowFilter);
      this.rainSource.start();

      // Procedural wind/rumble (brown noise)
      const windBuffer = createBrownNoiseBuffer(this.ctx, 6);
      this.windSource = this.ctx.createBufferSource();
      this.windSource.buffer = windBuffer;
      this.windSource.loop = true;

      const windGain = this.ctx.createGain();
      windGain.gain.value = 0.25;
      this.windSource.connect(windGain);
      windGain.connect(this.windowFilter);
      this.windSource.start();

      // Track rhythm clatter
      this.trackRhythm = new TrackRhythmGenerator(this.ctx, this.windowFilter);
      this.trackRhythm.setBpm(75);

      // Lamp hum
      this.lampHum = new LampHumGenerator(this.ctx, this.masterGain);

      this.isInitialized = true;
      return true;
    } catch (err) {
      console.warn('AudioContext failed to initialize:', err);
      return false;
    }
  }

  public updateState(state: CompartmentState) {
    if (!this.ctx || !this.isInitialized) return;

    const now = this.ctx.currentTime;

    // Smooth filter cutoff transition when window is moved
    if (this.windowFilter) {
      const targetCutoff = calculateWindowFilterCutoff(state.window);
      this.windowFilter.frequency.cancelScheduledValues(now);
      this.windowFilter.frequency.exponentialRampToValueAtTime(
        Math.max(20, targetCutoff),
        now + 0.35
      );
    }

    // Update track rhythm
    if (this.trackRhythm) {
      const bpm = getTrackRhythmBpm(state.speed);
      this.trackRhythm.setBpm(bpm);
    }

    // Update lamp hum
    if (this.lampHum) {
      const humGain = calculateLampHumGain(state.lamp);
      this.lampHum.setGain(humGain);
    }

    // Update volume / mute
    this.setMuted(state.muted);
    this.setVolume(state.volume);
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : this.volume, now + 0.08);
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.05);
  }

  public playPullClick() {
    if (this.lampHum) {
      this.lampHum.playPullClick();
    }
  }

  public playChime() {
    if (this.ctx && this.masterGain) {
      playCompartmentChime(this.ctx, this.masterGain);
    }
  }
}
