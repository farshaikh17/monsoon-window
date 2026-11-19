// Procedural rhythmic track clatter generator ("ta-tak ta-tak" steel wheel over rail joints)
export class TrackRhythmGenerator {
  private ctx: AudioContext;
  private outputNode: GainNode;
  private isRunning: boolean = false;
  private timerId: number | null = null;
  private bpm: number = 75;
  private nextBeatTime: number = 0;

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;
    this.outputNode = ctx.createGain();
    this.outputNode.gain.value = 0.45;
    this.outputNode.connect(destination);
  }

  public setBpm(bpm: number) {
    this.bpm = bpm;
    if (bpm <= 0) {
      this.stop();
    } else if (!this.isRunning) {
      this.start();
    }
  }

  public start() {
    if (this.isRunning || this.bpm <= 0) return;
    this.isRunning = true;
    this.nextBeatTime = this.ctx.currentTime + 0.05;
    this.scheduleLoop();
  }

  public stop() {
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private scheduleLoop = () => {
    if (!this.isRunning || this.bpm <= 0) return;

    const lookahead = 0.2; // seconds
    const interval = 60 / this.bpm;

    while (this.nextBeatTime < this.ctx.currentTime + lookahead) {
      // Characteristic Indian train wheel rhythm: "ta-tak ... ta-tak"
      // Front bogie joint click (beat 1), rear bogie joint click (beat 1 + offset)
      this.triggerClick(this.nextBeatTime, 1.0, 160);
      this.triggerClick(this.nextBeatTime + 0.12, 0.75, 210);

      // Trailing carriage bogies half-beat later
      this.triggerClick(this.nextBeatTime + interval * 0.45, 0.85, 175);
      this.triggerClick(this.nextBeatTime + interval * 0.45 + 0.12, 0.65, 230);

      this.nextBeatTime += interval;
    }

    this.timerId = window.setTimeout(this.scheduleLoop, 50);
  };

  private triggerClick(time: number, strength: number, baseFreq: number) {
    if (time < this.ctx.currentTime) time = this.ctx.currentTime;

    // Resonant bandpass filter over noise + metallic transient click
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.4, time + 0.08);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq * 2.5, time);
    filter.Q.setValueAtTime(3.0, time);

    oscGain.gain.setValueAtTime(0, time);
    oscGain.gain.linearRampToValueAtTime(0.35 * strength, time + 0.005);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);

    osc.connect(filter);
    filter.connect(oscGain);
    oscGain.connect(this.outputNode);

    osc.start(time);
    osc.stop(time + 0.1);
  }
}
