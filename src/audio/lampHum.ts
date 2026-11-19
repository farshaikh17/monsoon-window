// Procedural electrical berth lamp hum & brass pull-cord click
export class LampHumGenerator {
  private ctx: AudioContext;
  private humGain: GainNode;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0.0;
    this.humGain.connect(destination);
    this.initOscillators();
  }

  private initOscillators() {
    // 50Hz mains hum (Indian standard frequency) with 100Hz overtone
    this.osc1 = this.ctx.createOscillator();
    this.osc1.type = 'sine';
    this.osc1.frequency.value = 50;

    this.osc2 = this.ctx.createOscillator();
    this.osc2.type = 'sine';
    this.osc2.frequency.value = 100;

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.35;

    this.osc1.connect(this.humGain);
    this.osc2.connect(osc2Gain);
    osc2Gain.connect(this.humGain);

    this.osc1.start();
    this.osc2.start();
  }

  public setGain(targetGain: number, duration: number = 0.4) {
    const now = this.ctx.currentTime;
    this.humGain.gain.cancelScheduledValues(now);
    this.humGain.gain.linearRampToValueAtTime(targetGain, now + duration);
  }

  public playPullClick() {
    const now = this.ctx.currentTime;
    // Mechanical bead-chain pull transient
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(250, now + 0.04);

    filter.type = 'highpass';
    filter.frequency.setValueAtTime(800, now);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.humGain.context.destination);

    osc.start(now);
    osc.stop(now + 0.06);
  }
}
