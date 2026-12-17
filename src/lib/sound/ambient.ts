// ============ Ambient soundscapes, made in the browser ============
//
// Wind, desert, water, a market's murmur, a night with crickets: all synthesized with the Web
// Audio API (filtered noise and a few oscillators), so there are no recordings to license or load.
// Off until someone turns it on (and browsers only allow sound after a tap anyway); the choice is
// remembered. Fades in and out; can pan left and right as a scene moves.

import type { Soundscape } from '@/lib/timewalk/stage';

const PREF = 'wl-timewalk-sound';

export function soundOn(): boolean {
  try {
    return localStorage.getItem(PREF) === '1';
  } catch {
    return false;
  }
}
export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(PREF, on ? '1' : '0');
  } catch {
    /* it just isn't remembered */
  }
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let panner: StereoPannerNode | null = null;
let current: { kind: Soundscape; stop: () => void } | null = null;

function context() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    panner = ctx.createStereoPanner();
    master.connect(panner).connect(ctx.destination);
  }
  return ctx;
}

/** A few seconds of noise, looped: pink-ish (softer highs) or white */
function noise(c: AudioContext, pink = true): AudioBufferSourceNode {
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (!pink) {
        d[i] = w * 0.5;
        continue;
      }
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.12;
    }
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  return src;
}

/** A slow wobble on an AudioParam (gusts, lapping) */
function lfo(c: AudioContext, param: AudioParam, rate: number, depth: number) {
  const o = c.createOscillator();
  o.frequency.value = rate;
  const g = c.createGain();
  g.gain.value = depth;
  o.connect(g).connect(param);
  o.start();
  return o;
}

function build(kind: Soundscape, c: AudioContext, out: AudioNode): () => void {
  const nodes: (AudioScheduledSourceNode)[] = [];
  const timers: number[] = [];
  const bed = (freq: number, q: number, type: BiquadFilterType, level: number, wobble?: { rate: number; depth: number; on: 'freq' | 'gain' }) => {
    const n = noise(c, true);
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.value = level;
    n.connect(f).connect(g).connect(out);
    n.start();
    nodes.push(n);
    if (wobble) nodes.push(lfo(c, wobble.on === 'freq' ? f.frequency : g.gain, wobble.rate, wobble.depth));
  };

  if (kind === 'wind' || kind === 'desert') {
    // A low, breathing wind; the desert is drier and emptier, with a faint high hiss of sand
    bed(kind === 'desert' ? 380 : 520, 0.7, 'lowpass', 0.9, { rate: 0.07, depth: 260, on: 'freq' });
    bed(900, 0.5, 'bandpass', 0.18, { rate: 0.11, depth: 0.12, on: 'gain' });
    if (kind === 'desert') bed(5200, 0.8, 'bandpass', 0.05, { rate: 0.05, depth: 0.04, on: 'gain' });
  } else if (kind === 'water') {
    // Water lapping on a shore, with a soft breeze over it
    bed(700, 0.9, 'bandpass', 0.55, { rate: 0.32, depth: 0.45, on: 'gain' });
    bed(1600, 1.2, 'bandpass', 0.12, { rate: 0.21, depth: 0.1, on: 'gain' });
    bed(420, 0.7, 'lowpass', 0.35, { rate: 0.06, depth: 120, on: 'freq' });
  } else if (kind === 'market') {
    // The murmur of a crowd (voices are noise in the bands speech lives in), and the odd clink
    for (const [f, lvl, rate] of [[350, 0.35, 0.9], [800, 0.25, 1.3], [1700, 0.12, 1.7]] as const) bed(f, 2.2, 'bandpass', lvl, { rate, depth: lvl * 0.6, on: 'gain' });
    const clink = () => {
      const o = c.createOscillator();
      o.frequency.value = 1800 + Math.random() * 1600;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.35);
      o.connect(g).connect(out);
      o.start();
      o.stop(c.currentTime + 0.4);
      timers.push(window.setTimeout(clink, 1500 + Math.random() * 4500));
    };
    timers.push(window.setTimeout(clink, 1200));
  } else if (kind === 'night') {
    // A still night: a faint breeze and crickets
    bed(300, 0.7, 'lowpass', 0.35, { rate: 0.05, depth: 90, on: 'freq' });
    const cricket = () => {
      const t0 = c.currentTime;
      const o = c.createOscillator();
      o.frequency.value = 4300 + Math.random() * 600;
      const g = c.createGain();
      g.gain.value = 0;
      const pulses = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < pulses; i++) {
        g.gain.setValueAtTime(0.0001, t0 + i * 0.06);
        g.gain.linearRampToValueAtTime(0.02, t0 + i * 0.06 + 0.012);
        g.gain.linearRampToValueAtTime(0.0001, t0 + i * 0.06 + 0.04);
      }
      const p = c.createStereoPanner();
      p.pan.value = Math.random() * 1.6 - 0.8;
      o.connect(g).connect(p).connect(out);
      o.start(t0);
      o.stop(t0 + pulses * 0.06 + 0.05);
      timers.push(window.setTimeout(cricket, 400 + Math.random() * 1400));
    };
    cricket();
  }
  return () => {
    timers.forEach(clearTimeout);
    nodes.forEach(n => {
      try {
        n.stop();
      } catch {
        /* already stopped */
      }
    });
  };
}

const FADE = 1.6;

/** Play a soundscape (crossfading from whatever was playing). Only call after a tap. */
export function playAmbient(kind: Soundscape, volume = 0.5) {
  const c = context();
  if (c.state === 'suspended') c.resume();
  if (current?.kind === kind) return;
  const prev = current;
  const g = c.createGain();
  g.gain.value = 0;
  g.connect(master!);
  const stop = build(kind, c, g);
  g.gain.linearRampToValueAtTime(1, c.currentTime + FADE);
  master!.gain.cancelScheduledValues(c.currentTime);
  master!.gain.linearRampToValueAtTime(volume, c.currentTime + FADE);
  current = {
    kind,
    stop: () => {
      g.gain.cancelScheduledValues(c.currentTime);
      g.gain.setValueAtTime(g.gain.value, c.currentTime);
      g.gain.linearRampToValueAtTime(0, c.currentTime + FADE);
      window.setTimeout(() => (stop(), g.disconnect()), FADE * 1000 + 100);
    },
  };
  prev?.stop();
}

export function stopAmbient() {
  if (!ctx || !master) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0, ctx.currentTime + FADE);
  current?.stop();
  current = null;
}

/** Shift the sound left or right (-1..1), e.g. as a scene pans across a landscape */
export function panAmbient(x: number) {
  if (panner && ctx) panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, x)) * 0.6, ctx.currentTime, 0.8);
}
