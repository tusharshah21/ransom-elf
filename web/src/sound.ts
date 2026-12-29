// Every sound is synthesised here. No samples, so nothing to license.
import { clamp } from './felt.ts';

let ctx: AudioContext | null = null, out: GainNode, bus: GainNode, still = false, noise: AudioBuffer, muted = false;
export const unlocked = () => !!ctx;
export function unlock() {
  if (ctx) { void ctx.resume(); return; }
  ctx = new AudioContext();
  const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.7; out.connect(comp).connect(ctx.destination); bus = ctx.createGain(); bus.gain.value = still ? 0 : 1; bus.connect(out);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // room tone: mains hum plus boiler
  hiss(0, 1e6, 170, 0.6, 0.018, 'lowpass'); tone('sine', 50, 0, 1e6, 0.014); tone('triangle', 100, 0, 1e6, 0.005);
  carol();
}
export const mute = (m: boolean) => { muted = m; if (ctx) out.gain.setTargetAtTime(m ? 0 : 0.7, ctx.currentTime, 0.03); };
export const isMuted = () => muted;
/** Silences everything but his voice, also what is already on its way. For distress, and while nobody knows yet what was said. */
export const calm = (on: boolean) => { still = on; if (ctx) bus.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, on ? 0.02 : 0.3); };

function tone(type: OscillatorType, f: number, at: number, dur: number, vol: number, to = f, dest: AudioNode = bus) {
  if (!ctx || (still && dur < 1e5)) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(g).connect(dest); o.start(t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 4)); if (dur < 1e5) { g.gain.setTargetAtTime(0.0001, t + dur * 0.4, dur * 0.2); o.stop(t + dur + 0.2); }
}
function hiss(at: number, dur: number, f: number, q: number, vol: number, type: BiquadFilterType = 'bandpass', dest: AudioNode = bus) {
  if (!ctx || (still && dur < 1e5 && dest === bus)) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q;
  s.connect(b).connect(g).connect(dest); s.start(t, Math.random());
  g.gain.setValueAtTime(vol, t); if (dur < 1e5) { g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.stop(t + dur); }
}
// "Carol of the Bells" motif (Leontovych, 1914, public domain), detuned like a dying music box. Rare on purpose.
function carol() {
  const play = () => { for (let r = 0; r < 3; r++) [[0, 0], [0.62, -1], [0.93, 0], [1.24, -3]].forEach(([t, n]) => { const f = 932 * 2 ** (n / 12); tone('triangle', f, r * 1.86 + t, 0.8, 0.012); tone('sine', f * 2.013, r * 1.86 + t, 0.5, 0.005); }); setTimeout(play, 48000); };
  setTimeout(play, 9000);
}

export const fx = {
  ring() { for (const k of [0, 0.55]) for (let i = 0; i < 9; i++) { tone('square', 1240, k + i * 0.045, 0.04, 0.025); tone('square', 990, k + 0.02 + i * 0.045, 0.04, 0.025); } },
  lift() { hiss(0, 0.05, 1800, 2, 0.3); tone('sine', 180, 0, 0.09, 0.2, 90); hiss(0.08, 0.5, 2600, 0.7, 0.03); },
  drop() { tone('sine', 140, 0, 0.12, 0.35, 60); hiss(0, 0.06, 900, 1.5, 0.35); tone('triangle', 1240, 0.03, 0.4, 0.02); },
  tape() { hiss(0, 0.03, 2400, 3, 0.4); hiss(0.11, 0.04, 1200, 3, 0.4); tone('sawtooth', 90, 0.16, 0.5, 0.03, 480); },
  sew(i = 0) { hiss(i * 0.45, 0.12, 5200, 4, 0.05); tone('sine', 1500, i * 0.45 + 0.1, 0.07, 0.04, 2300); },
  pop() { tone('sine', 260, 0, 0.14, 0.3, 900); },
  sting() { [196, 207.6, 293.7].forEach(f => tone('sawtooth', f, 0, 1.5, 0.05, f * 0.985)); tone('sine', 55, 0, 1.4, 0.4, 38); },
  tick() { hiss(0, 0.02, 3800, 6, 0.25); },
  fizz() { hiss(0, 0.35, 6200, 1, 0.03); },
  bell() { for (let i = 0; i < 9; i++) { tone('sine', 2650 + (i % 3) * 210, i * 0.115, 0.22, 0.05); tone('sine', 5400 + (i % 2) * 300, i * 0.115, 0.12, 0.02); } },
  good() { [392, 523, 659].forEach((f, i) => tone('triangle', f, i * 0.09, 0.35, 0.09)); },
  coal() { tone('sine', 90, 0, 0.35, 0.5, 40); hiss(0, 0.18, 320, 1, 0.5); },
  wind() { for (let i = 0; i < 12; i++) hiss(i * 0.07, 0.03, 1500 + i * 130, 5, 0.18); tone('sawtooth', 60, 0, 0.9, 0.05, 330); },
  glass() { tone('sine', 2100, 0, 0.7, 0.05); tone('sine', 3170, 0.01, 0.5, 0.03); },
  lever() { tone('sine', 120, 0, 0.5, 0.6, 30); hiss(0, 0.2, 500, 1, 0.6); hiss(0.25, 1.2, 180, 0.7, 0.4, 'lowpass'); },
  cannon() { tone('sine', 150, 0, 0.6, 0.8, 28); hiss(0, 0.5, 900, 0.5, 0.7, 'lowpass'); [523, 659, 784, 1046, 1318].forEach((f, i) => tone('triangle', f, 0.25 + i * 0.08, 0.6, 0.08)); },
  curtain() { hiss(0, 1.8, 700, 0.6, 0.12); [220, 207, 196, 164].forEach((f, i) => tone('triangle', f, i * 0.4, 0.8, 0.09)); },
  crunch() { for (let i = 0; i < 4; i++) hiss(i * 0.23, 0.09, 1700, 1.2, 0.35); },
};

// Recorded sound: NIBS's real voice, and a visitor's own old excuse.
let playing: AudioBufferSourceNode | null = null, mumble: GainNode | null = null;
export const hush = () => { try { playing?.stop(); } catch { /* it had finished */ } playing = null; mumble?.disconnect(); mumble = null; };
/** The first recording a page decodes takes a moment. Better behind the loading picture. */
export const prime = (data: ArrayBuffer | null) => data && ctx ? ctx.decodeAudioData(data).catch(() => {}) : null;
/** Starts at once. Resolves with how long it lasts and how loud it is every 40 ms, so a mouth can follow it. Null if something newer has begun while it was being decoded. */
export async function playSound(data: ArrayBuffer, old = false, live = () => true) {
  unlock(); const b = await ctx!.decodeAudioData(data); if (!live()) return null; const src = ctx!.createBufferSource(), ch = b.getChannelData(0), n = Math.floor(b.sampleRate * 0.04), env: number[] = []; let top = 0.02;
  for (let i = 0; i < ch.length; i += n) { let s = 0; const end = Math.min(ch.length, i + n); for (let j = i; j < end; j++) s += ch[j] * ch[j]; const v = Math.sqrt(s / (end - i)); env.push(v); top = Math.max(top, v); }
  hush(); src.buffer = b; playing = src; const g = ctx!.createGain(); g.gain.value = Math.min(6, (old ? 0.3 : 0.36) / top); // a quiet microphone is brought up to match him
  if (old) { const lo = ctx!.createBiquadFilter(), hi = ctx!.createBiquadFilter(); lo.type = 'highpass'; lo.frequency.value = 380; hi.type = 'lowpass'; hi.frequency.value = 3000; src.connect(lo).connect(hi).connect(g).connect(out); hiss(0, b.duration, 5200, 0.6, 0.03); } else src.connect(g).connect(out); // a worn cassette
  src.start(); return { dur: b.duration, env: env.map(v => clamp(v / top * 1.25)) };
}

// MOCK VOICE: a synthetic mumble with real syllable timing, so his mouth has something honest to follow until Deepgram arrives.
export interface Line { text: string; start: number; dur: number; syl: { t: number; d: number; a: number }[]; env?: number[] }
const FORM: Record<string, [number, number]> = { a: [760, 1250], e: [520, 1850], i: [330, 2250], o: [500, 900], u: [360, 780] };
export function say(text: string, now: number, soft = false): Line {
  const syl: Line['syl'] = []; let t = 0.12; hush(); if (ctx) { mumble = ctx.createGain(); mumble.connect(out); }
  const parts = text.toLowerCase().match(/[aeiouy]+|[.!?]+|[,;:]|[^aeiouy.,!?;: ]+/g) ?? [];
  let k = 0;
  for (const p of parts) {
    if (/[.!?]/.test(p)) t += 0.34; else if (/[,;:]/.test(p)) t += 0.17;
    else if (/[aeiouy]/.test(p)) {
      const d = (soft ? 0.15 : 0.112) + Math.min(p.length, 3) * 0.018, a = 0.55 + 0.45 * Math.abs(Math.sin(++k * 2.4));
      syl.push({ t, d, a });
      if (ctx) voice(t, d, a, FORM[p[0] === 'y' ? 'i' : p[0]], (soft ? 128 : 178) * (1 + 0.16 * Math.sin(k * 0.9) - 0.1 * (k / 40)), soft);
      t += d;
    } else t += 0.026 * Math.min(p.length, 3);
  }
  return { text, start: now, dur: Math.max(t + 0.3, 1.2), syl };
}
function voice(at: number, d: number, a: number, [f1, f2]: [number, number], pitch: number, soft: boolean) {
  const t = ctx!.currentTime + at, o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch * 1.06, t); o.frequency.linearRampToValueAtTime(pitch, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * (soft ? 0.14 : 0.24), t + d * 0.3); g.gain.linearRampToValueAtTime(0, t + d * 0.98);
  const tel = ctx!.createBiquadFilter(); tel.type = 'highpass'; tel.frequency.value = 330; g.connect(tel).connect(mumble!);
  for (const [f, v] of [[f1, 1], [f2, 0.6], [2900, 0.15]]) { const b = ctx!.createBiquadFilter(), bg = ctx!.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 7; bg.gain.value = v; o.connect(b).connect(bg).connect(g); }
  o.start(t); o.stop(t + d + 0.05);
  if (Math.random() < 0.35) hiss(at - 0.03, 0.035, 4200, 1.5, 0.05, 'bandpass', mumble!);
}
export function mouthAt(l: Line | null, now: number) {
  if (!l) return 0; const t = now - l.start; if (l.env) return l.env[Math.floor(t / 0.04)] ?? 0;
  for (const s of l.syl) if (t >= s.t && t < s.t + s.d) return clamp(Math.sin((t - s.t) / s.d * Math.PI) * s.a);
  return 0;
}
