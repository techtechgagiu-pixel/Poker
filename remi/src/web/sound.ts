/** Original synthesized sound effects and ambience (WebAudio). No third-party audio assets. */
import { useStore } from './store';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambientNode: { stop: () => void; gain: GainNode } | null = null;
function ac() {
  if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.connect(ctx.destination); }
  if (ctx.state === 'suspended') ctx.resume().catch(() => null);
  return ctx;
}
// unlock on first gesture (autoplay policies)
['pointerdown', 'keydown'].forEach((e) => window.addEventListener(e, () => { ac(); updateAmbient(); }, { once: true, passive: true }));

/** Shared audio graph for the music engine. */
export function audioOut() { const c = ac(); return { ctx: c, master: master! }; }
export function audioReady() { return !!ctx; }

function vol(kind: 'sfx' | 'notif') { const s = useStore.getState().settings; return s.mute ? 0 : s.master * s[kind]; }

function noiseBuffer(c: AudioContext, seconds: number) {
  const b = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function click(freq: number, dur: number, v: number, type: 'noise' | 'tone' = 'noise', delay = 0) {
  const c = ac(); const t = c.currentTime + delay; const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (type === 'noise') {
    const src = c.createBufferSource(); src.buffer = noiseBuffer(c, dur + 0.02);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 2.5;
    src.connect(f).connect(g).connect(master!); src.start(t); src.stop(t + dur + 0.02);
  } else {
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(freq, t);
    o.connect(g).connect(master!); o.start(t); o.stop(t + dur + 0.02);
  }
}

export type Sfx = 'draw' | 'discard' | 'move' | 'snap' | 'turn' | 'pass' | 'atu' | 'joker' | 'win' | 'match' | 'error' | 'achievement' | 'notify';
export function sfx(name: Sfx) {
  const v = vol(name === 'notify' || name === 'turn' ? 'notif' : 'sfx');
  if (v <= 0.001) return;
  try {
    switch (name) {
      case 'draw': click(1800, 0.06, 0.5 * v); click(900, 0.08, 0.35 * v, 'noise', 0.04); break;
      case 'discard': click(700, 0.09, 0.8 * v); click(2400, 0.03, 0.3 * v, 'noise', 0.01); break;
      case 'move': click(3000, 0.025, 0.18 * v); break;
      case 'snap': click(1200, 0.035, 0.35 * v); break;
      case 'turn': click(880, 0.18, 0.25 * v, 'tone'); click(1320, 0.22, 0.2 * v, 'tone', 0.12); break;
      case 'pass': [523, 659, 784].forEach((f, i) => click(f, 0.25, 0.25 * v, 'tone', i * 0.09)); break;
      case 'atu': [784, 988].forEach((f, i) => click(f, 0.2, 0.25 * v, 'tone', i * 0.1)); break;
      case 'joker': [659, 880, 1175].forEach((f, i) => click(f, 0.25, 0.25 * v, 'tone', i * 0.07)); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => click(f, 0.3, 0.25 * v, 'tone', i * 0.11)); break;
      case 'match': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => click(f, 0.4, 0.22 * v, 'tone', i * 0.12)); break;
      case 'achievement': [988, 1319, 1568].forEach((f, i) => click(f, 0.3, 0.2 * v, 'tone', i * 0.08)); break;
      case 'notify': click(1046, 0.15, 0.2 * v, 'tone'); break;
      case 'error': click(220, 0.15, 0.2 * v, 'tone'); break;
    }
  } catch { /* audio unavailable */ }
}

/** Ambient: generated crackling fireplace / soft lounge pad / quiet room tone. Disabled by default (music volume 0). */
export function updateAmbient() {
  const s = useStore.getState().settings;
  const v = s.mute ? 0 : s.master * s.music;
  if (v <= 0.001 || s.ambient === 'none' || s.musicTrack !== 'none') { if (ambientNode) { ambientNode.stop(); ambientNode = null; } return; }
  if (!ctx) return; // wait for a gesture
  if (ambientNode && (ambientNode as any).kind === s.ambient) { ambientNode.gain.gain.value = v * 0.25; return; }
  if (ambientNode) ambientNode.stop();
  const c = ac(); const g = c.createGain(); g.gain.value = v * 0.25; g.connect(master!);
  const stops: (() => void)[] = [];
  if (s.ambient === 'waves') {
    // surf: low-passed noise whose level and brightness swell slowly, like waves reaching the shore
    const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 6); src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    const ng = c.createGain(); ng.gain.value = 0.35;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.09; const lg = c.createGain(); lg.gain.value = 0.32; lfo.connect(lg).connect(ng.gain);
    const lfo2 = c.createOscillator(); lfo2.frequency.value = 0.09; const lf = c.createGain(); lf.gain.value = 450; lfo2.connect(lf).connect(f.frequency);
    src.connect(f).connect(ng).connect(g); src.start(); lfo.start(); lfo2.start();
    stops.push(() => { src.stop(); lfo.stop(); lfo2.stop(); });
  } else if (s.ambient === 'rain') {
    // steady rain bed (band-passed noise) plus random droplets
    const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 4); src.loop = true;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    const ng = c.createGain(); ng.gain.value = 0.28;
    src.connect(hp).connect(lp).connect(ng).connect(g); src.start(); stops.push(() => src.stop());
    const iv = window.setInterval(() => { for (let k = 0; k < 3; k++) if (Math.random() < 0.7) click(3000 + Math.random() * 5000, 0.008 + Math.random() * 0.02, 0.06 * v, 'noise', Math.random() * 0.1); }, 110);
    stops.push(() => clearInterval(iv));
  } else if (s.ambient === 'lounge') {
    for (const f of [130.8, 196, 246.9]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const lfo = c.createOscillator(); lfo.frequency.value = 0.07 + Math.random() * 0.05; const lg = c.createGain(); lg.gain.value = 0.3;
      const og = c.createGain(); og.gain.value = 0.25; lfo.connect(lg).connect(og.gain); o.connect(og).connect(g); o.start(); lfo.start();
      stops.push(() => { o.stop(); lfo.stop(); });
    }
  } else {
    const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 4); src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = s.ambient === 'fire' ? 500 : 250;
    const ng = c.createGain(); ng.gain.value = s.ambient === 'fire' ? 0.5 : 0.25;
    src.connect(f).connect(ng).connect(g); src.start(); stops.push(() => src.stop());
    if (s.ambient === 'fire') {
      const iv = window.setInterval(() => { if (Math.random() < 0.6) click(2000 + Math.random() * 3000, 0.02 + Math.random() * 0.03, 0.15 * v); }, 180);
      stops.push(() => clearInterval(iv));
    }
  }
  ambientNode = { gain: g, stop: () => { stops.forEach((x) => x()); g.disconnect(); } };
  (ambientNode as any).kind = s.ambient;
}
useStore.subscribe((st, prev) => { if (st.settings !== prev.settings) updateAmbient(); });

/** Synthesized sound reactions (👏 😂 🐔 🥁 🎺 🎉 💥 😘). */
function voice(o: { f: number; f2?: number; dur: number; v: number; delay?: number; type?: OscillatorType; lp?: number; vib?: number }) {
  const c = ac(); const t = c.currentTime + (o.delay ?? 0);
  const osc = c.createOscillator(); osc.type = o.type ?? 'sawtooth';
  osc.frequency.setValueAtTime(o.f, t); if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v, t + 0.02);
  g.gain.setValueAtTime(o.v, t + Math.max(0.03, o.dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  let node: AudioNode = osc;
  if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; node.connect(f); node = f; }
  if (o.vib) { const l = c.createOscillator(); l.frequency.value = o.vib; const lg = c.createGain(); lg.gain.value = o.f * 0.03; l.connect(lg).connect(osc.frequency); l.start(t); l.stop(t + o.dur + 0.05); }
  node.connect(g).connect(master!); osc.start(t); osc.stop(t + o.dur + 0.05);
}
function burst(o: { dur: number; v: number; delay?: number; hp?: number; lp?: number }) {
  const c = ac(); const t = c.currentTime + (o.delay ?? 0);
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c, o.dur + 0.05);
  let node: AudioNode = src;
  if (o.hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; node.connect(f); node = f; }
  if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; node.connect(f); node = f; }
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  node.connect(g).connect(master!); src.start(t); src.stop(t + o.dur + 0.05);
}
export function playReaction(id: string) {
  const v = vol('sfx'); if (v <= 0.001) return;
  try {
    switch (id) {
      case 'clap': for (let i = 0; i < 26; i++) burst({ dur: 0.05, v: (0.25 + Math.random() * 0.3) * v, delay: Math.random() * 1.6, hp: 900 + Math.random() * 600, lp: 3500 }); break;
      case 'laugh': [0, 0.18, 0.36, 0.54, 0.72].forEach((d, i) => voice({ f: 420 - i * 25, f2: 330 - i * 25, dur: 0.14, v: 0.22 * v, delay: d, lp: 1600, vib: 30 })); break;
      case 'chicken': [0, 0.12, 0.24].forEach((d) => voice({ f: 700, f2: 950, dur: 0.09, v: 0.18 * v, delay: d, type: 'square', lp: 2200 })); voice({ f: 900, f2: 520, dur: 0.5, v: 0.2 * v, delay: 0.4, type: 'square', lp: 2000, vib: 14 }); break;
      case 'drum': voice({ f: 160, f2: 50, dur: 0.18, v: 0.6 * v, type: 'sine' }); voice({ f: 200, f2: 60, dur: 0.2, v: 0.6 * v, type: 'sine', delay: 0.22 }); burst({ dur: 0.9, v: 0.35 * v, delay: 0.5, hp: 6000 }); voice({ f: 160, f2: 50, dur: 0.2, v: 0.5 * v, type: 'sine', delay: 0.5 }); break;
      case 'sad': [[311, 0], [294, 0.45], [277, 0.9]].forEach(([f, d]) => voice({ f, dur: 0.42, v: 0.25 * v, delay: d, lp: 1100 })); voice({ f: 262, f2: 240, dur: 1.3, v: 0.25 * v, delay: 1.35, lp: 1100, vib: 6 }); break;
      case 'fanfare': [[523, 0, 0.14], [523, 0.16, 0.14], [523, 0.32, 0.14], [659, 0.48, 0.3], [784, 0.82, 0.7]].forEach(([f, d, du]) => { voice({ f, dur: du, v: 0.22 * v, delay: d, lp: 2600 }); voice({ f: f * 1.5, dur: du, v: 0.08 * v, delay: d, lp: 2600 }); }); break;
      case 'boom': voice({ f: 120, f2: 28, dur: 1.2, v: 0.8 * v, type: 'sine' }); burst({ dur: 1.4, v: 0.6 * v, lp: 600 }); break;
      case 'kiss': burst({ dur: 0.05, v: 0.5 * v, hp: 1500 }); voice({ f: 900, f2: 1900, dur: 0.18, v: 0.15 * v, type: 'sine', delay: 0.03 }); break;
    }
  } catch { /* audio unavailable */ }
}

/** Hammer hit + breaking glass. */
export function playSmash() {
  const v = vol('sfx'); if (v <= 0.001) return;
  try {
    voice({ f: 140, f2: 35, dur: 0.5, v: 0.9 * v, type: 'sine', delay: 0.45 });
    burst({ dur: 0.25, v: 0.7 * v, lp: 900, delay: 0.45 });
    burst({ dur: 0.9, v: 0.45 * v, hp: 3500, delay: 0.47 });
    for (let i = 0; i < 18; i++) voice({ f: 2500 + Math.random() * 4500, dur: 0.05 + Math.random() * 0.12, v: 0.08 * v, type: 'sine', delay: 0.5 + Math.random() * 0.8 });
  } catch { /* audio unavailable */ }
}
