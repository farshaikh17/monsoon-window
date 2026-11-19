// Soothing brass railway compartment chime for study timer completion
export function playCompartmentChime(ctx: AudioContext, destination: AudioNode) {
  const now = ctx.currentTime;

  // Harmonious metallic bell tones: 528 Hz (Miracle tone / brass bell) + 1056 Hz + 1584 Hz
  const partials = [
    { freq: 528, gain: 0.35, decay: 3.5 },
    { freq: 1056, gain: 0.18, decay: 2.8 },
    { freq: 1584, gain: 0.08, decay: 1.9 },
  ];

  partials.forEach((p) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.freq, now);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(p.gain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + p.decay + 0.1);
  });
}
