// The sound is made here, in the browser. The owner can also give a sound file for each place.
const SCALE = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392, 440, 523.25, 587.33, 698.46];
const CHORDS = [[73.42, 110, 174.61, 220], [58.27, 116.54, 174.61, 233.08], [87.31, 130.81, 220, 261.63], [65.41, 98, 164.81, 196]];
// How deep the water or the wind is in each place (0 is open air, 1 is deep).
const DEEP: Record<string, number> = { shore: 0.12, ocean: 0.78, island: 0.3, galaxy: 0.62, palace: 0.45, whispers: 0.05, unspoken: 0.7, happypearl: 0.5, lastenvelope: 0.85 };
let ctx: AudioContext | null = null, master: GainNode, own: GainNode, wet: ConvolverNode, low: BiquadFilterNode, pad: OscillatorNode[] = [], deep = 0.1, next = 0, step = 0, bar = 0;
let on = true, volume = 0.8, place = 'shore', files: Record<string, { url: string; volume: number }> = {}, playing: { url: string; el: HTMLAudioElement; gain: GainNode } | null = null;
try { const s = JSON.parse(localStorage.getItem('rahma-sound') ?? 'null'); if (s) { on = s.on; volume = s.volume; } } catch { /* The default is used. */ }
const save = () => { try { localStorage.setItem('rahma-sound', JSON.stringify({ on, volume })); } catch { /* Private mode. */ } };
export const setup = (f: typeof files, first: boolean) => { files = f; try { if (!localStorage.getItem('rahma-sound')) on = first; } catch { on = first; } };

/** Call it from a touch. iPhone permits sound only after that. */
export function start() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; } // No sound on this device. The journey continues.
  master = ctx.createGain(); master.gain.value = on ? volume : 0; master.connect(ctx.destination); own = ctx.createGain(); own.connect(master);
  const rate = ctx.sampleRate, echo = ctx.createBuffer(2, rate * 3, rate), noise = ctx.createBuffer(1, rate * 6, rate);
  for (let c = 0; c < 2; c++) { const d = echo.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
  const n = noise.getChannelData(0); let last = 0; for (let i = 0; i < n.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; n[i] = last * 3.2; }
  for (let i = 0; i < rate; i++) n[i] = n[i] * (i / rate) + n[n.length - rate + i] * (1 - i / rate); // no click where the loop closes
  wet = ctx.createConvolver(); wet.buffer = echo; const g = ctx.createGain(); g.gain.value = 0.55; wet.connect(g).connect(own);
  const air = ctx.createBufferSource(); air.buffer = noise; air.loop = true; air.loopEnd = noise.duration - 1; low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 900;
  const swell = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain(); swell.gain.value = 0.22; lfo.frequency.value = 0.11; depth.gain.value = 0.12; lfo.connect(depth).connect(swell.gain); lfo.start(); air.connect(low).connect(swell).connect(own); air.start();
  pad = CHORDS[0].map((f, i) => { const o = ctx!.createOscillator(), v = ctx!.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = i * 3 - 4; v.gain.value = i ? 0.035 : 0.05; o.connect(v); v.connect(wet); v.connect(own); o.start(); return o; });
  go(place);
}
export const state = () => ({ on, volume });
export function toggle() { on = !on; apply(); return on; }
export function setVolume(v: number) { volume = v; on = v > 0; apply(); }
const apply = () => { save(); if (ctx) master.gain.setTargetAtTime(on ? volume : 0, ctx.currentTime, 0.15); };
export const sleep = (v: boolean) => { if (ctx) (v ? ctx.suspend() : ctx.resume()).catch(() => { /* The next touch starts it. */ }); };
/** Lowers the world while her voice recording plays. */
export const quiet = (v: boolean) => { if (ctx) master.gain.setTargetAtTime(on ? volume * (v ? 0.12 : 1) : 0, ctx.currentTime, 0.4); };

/** Changes the sound for a place. */
export function go(slug: string) {
  place = slug; deep = DEEP[slug] ?? 0.2; if (!ctx) return;
  const t = ctx.currentTime, f = files[slug] ?? files.all; low.frequency.setTargetAtTime(1100 * (1 - deep) ** 2 + 120, t, 1.4); own.gain.setTargetAtTime(f ? 0.35 : 1, t, 1.5);
  if (playing && playing.url !== f?.url) { const old = playing; playing = null; old.gain.gain.setTargetAtTime(0, t, 0.8); setTimeout(() => old.el.pause(), 4000); }
  if (f && !playing) { const el = new Audio(f.url), gain = ctx.createGain(); el.loop = true; gain.gain.value = 0; ctx.createMediaElementSource(el).connect(gain).connect(master); el.play().then(() => gain.gain.setTargetAtTime(f.volume, ctx!.currentTime, 1.5)).catch(() => { own.gain.setTargetAtTime(1, ctx!.currentTime, 1); }); playing = { url: f.url, el, gain }; }
}
function tone(f: number, { at = 0, long = 2.4, loud = 0.16, to = f, rise = 0.012, type = 'sine' as OscillatorType } = {}) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + long * 0.8);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g); g.connect(own); g.connect(wet); o.start(t); o.stop(t + long + 0.1);
}
export const note = (i: number, at = 0, loud = 0.14) => { const f = SCALE[((i % 12) + 12) % 12] * 2; tone(f, { at, loud }); tone(f * 2.01, { at, loud: loud * 0.3, long: 1.1 }); };
export const melody = () => [0, 2, 4, 5, 7, 5, 8, 7, 9].forEach((n, i) => note(n, i * 0.3, 0.12));
export const secret = () => [2, 5, 7, 9, 11].forEach((n, i) => note(n, i * 0.13, 0.12));
export const beat = (loud = 0.5) => { tone(62, { long: 0.32, loud, to: 38 }); tone(54, { at: 0.24, long: 0.4, loud: loud * 0.7, to: 34 }); };
export const drop = () => { for (let i = 0; i < 4; i++) tone(320 + Math.random() * 500, { at: i * 0.07, long: 0.13, loud: 0.04, to: 900 + Math.random() * 600 }); };
export const gate = () => { tone(55, { long: 3.6, loud: 0.3, to: 82, rise: 1.2, type: 'triangle' }); [0, 4, 7, 9, 11].forEach((n, i) => note(n, 0.6 + i * 0.35, 0.12)); };
export function music(t: number) {
  if (!ctx || !on || t < next) return; next = t + 1.1 + deep * 0.8 + Math.random() * 0.8;
  if (Math.random() < 0.72) note(Math.floor(Math.random() * 7) + (deep < 0.5 ? 3 : 0), 0, 0.045);
  if (++step % 6 === 0) { bar = (bar + 1) % CHORDS.length; pad.forEach((o, i) => o.frequency.setTargetAtTime(CHORDS[bar][i], ctx!.currentTime, 1.4)); }
}
/** The far song of the whale. */
export const whale = () => { tone(92, { long: 4.2, loud: 0.13, to: 148, rise: 1.1 }); tone(148, { at: 3.1, long: 4.6, loud: 0.11, to: 78, rise: 1 }); tone(296, { at: 3.4, long: 3.4, loud: 0.025, to: 180, rise: 0.9 }); };
export const dive = () => { tone(70, { long: 3.2, loud: 0.12, to: 210, rise: 1.4 }); tone(420, { at: 0.4, long: 2.6, loud: 0.03, to: 880, rise: 1.2 }); };
