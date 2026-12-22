/** Noise beds, generated once at start-up and looped. */
type Fill = (rate: number, n: number) => (i: number) => number;

function build(ctx: BaseAudioContext, seconds: number, fill: Fill): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * seconds), buffer = ctx.createBuffer(2, n, ctx.sampleRate), fade = Math.floor(ctx.sampleRate * 0.25);
  for (let ch = 0; ch < 2; ch++) {
    const next = fill(ctx.sampleRate, n), d = buffer.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = next(i);
    // Fold the tail into the head so the loop has no seam.
    for (let i = 0; i < fade; i++) { const t = i / fade; d[i] = d[i] * Math.sqrt(t) + d[n - fade + i] * Math.sqrt(1 - t); }
  }
  return buffer;
}
export const LOOP_FADE = 0.25;

export function createPinkNoiseBuffer(ctx: BaseAudioContext, seconds = 6): AudioBuffer {
  return build(ctx, seconds, () => {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    return () => {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      const out = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; return out;
    };
  });
}

export function createBrownNoiseBuffer(ctx: BaseAudioContext, seconds = 6): AudioBuffer {
  return build(ctx, seconds, () => { let last = 0; return () => { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; return last * 3.5; }; });
}

/** Separate drops ringing on a steel roof, rather than a wash of noise. */
export function createPatterBuffer(ctx: BaseAudioContext, seconds = 7, perSecond = 150): AudioBuffer {
  return build(ctx, seconds, (rate) => {
    const voices: { p: number; w: number; a: number; d: number }[] = [];
    return () => {
      if (Math.random() < perSecond / rate) { const big = Math.random() ** 5; voices.push({ p: 0, w: (2 * Math.PI * (500 + Math.random() * 2600 * (1 - big * 0.7))) / rate, a: 0.03 + big * 0.26, d: Math.exp(-1 / (rate * (0.0025 + big * 0.012))) }); }
      let s = 0;
      for (let k = voices.length - 1; k >= 0; k--) { const v = voices[k]; s += Math.sin(v.p) * v.a; v.p += v.w; v.a *= v.d; if (v.a < 0.0006) voices.splice(k, 1); }
      return s;
    };
  });
}

/** The inside of a rock tunnel. */
export function createTunnelImpulse(ctx: BaseAudioContext, seconds = 2.2): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - 0.42 * t); d[i] = lp * Math.pow(1 - t, 3.2); } }
  return b;
}
