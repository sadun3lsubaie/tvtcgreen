// The music and the small sounds. All of it is made here, in the browser. It starts only after she touches a button.
import { cfg, $, store } from './env.js';

let ctx, out, dry, wet, file, timer = 0, on = false, bar = 0;
const LEVEL = 0.6;
// Four soft chords, and a slow song above them. The numbers are half steps from the D below the middle C.
const CHORDS = [[-12, 0, 7, 12, 16], [-15, -3, 4, 9, 12], [-19, -7, 5, 9, 12], [-17, -5, 2, 7, 11]];
const SONG = [[12, 16, 19, 16, 23, 19], [21, 19, 16, 12, 16, null], [17, 21, 24, 21, 19, 17], [19, 16, 14, 11, 14, 19]];
const hz = (n) => 146.83 * 2 ** (n / 12);

function build() {
  const AC = window.AudioContext || window.webkitAudioContext;
  ctx ??= new AC();
  if (out) return;
  out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  const room = ctx.createBuffer(2, ctx.sampleRate * 2.6, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  const echo = ctx.createConvolver(), soft = ctx.createBiquadFilter(), g = ctx.createGain(); echo.buffer = room; soft.type = 'lowpass'; soft.frequency.value = 2600; g.gain.value = 0.7;
  wet = ctx.createGain(); wet.connect(echo).connect(soft).connect(g).connect(out); dry = ctx.createGain(); dry.connect(out);
}
/** One string of a soft harp. */
function pluck(n, at = 0, loud = 0.11, long = 2.6) {
  const t = ctx.currentTime + 0.03 + at, f = hz(n);
  for (const [k, v, d] of [[1, 1, 1], [2, 0.32, 0.55], [3.01, 0.1, 0.3]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = k === 1 ? 'triangle' : 'sine'; o.frequency.value = f * k;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long * d);
    o.connect(g); g.connect(dry); g.connect(wet); o.start(t); o.stop(t + long * d + 0.05);
  }
}
function breath(n, long, loud) {
  const t = ctx.currentTime + 0.03;
  for (const d of [-5, 5]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(n); o.detune.value = d;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + long * 0.35); g.gain.linearRampToValueAtTime(0, t + long);
    o.connect(g); g.connect(wet); g.connect(dry); o.start(t); o.stop(t + long + 0.1);
  }
}
function phrase() {
  const chord = CHORDS[bar % 4], song = SONG[bar % 4], quiet = bar % 8 < 2; bar++;
  chord.slice(0, 4).forEach((n, i) => breath(n, 7.4, i ? 0.018 : 0.034));
  [0, 1, 2, 3, 4, 3, 2, 3].forEach((k, i) => pluck(chord[k], i * 0.8, 0.05 + (i ? 0 : 0.02)));
  if (!quiet) song.forEach((n, i) => { if (n !== null) pluck(n + 12, [0, 1.2, 1.6, 3.2, 4.4, 4.8][i], 0.07, 3.2); });
  timer = setTimeout(phrase, 6400);
}
const level = (v, time = 0.8) => { if (file) file.volume = v; else { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v, ctx.currentTime, time / 3); } };

export async function setMusic(want) {
  if (cfg.music === 'off') return;
  try {
    if (want && !on) {
      if (cfg.music === 'upload') { file ??= Object.assign(new Audio(cfg.musicUrl), { loop: true, preload: 'none' }); file.volume = LEVEL; await file.play(); }
      else { build(); await ctx.resume(); level(LEVEL, 2); clearTimeout(timer); phrase(); }
      on = true;
    } else if (!want && on) {
      on = false; clearTimeout(timer);
      if (file) file.pause(); else { level(0); setTimeout(() => { if (!on) ctx.suspend(); }, 1200); }
    }
  } catch { on = false; } // a blocked or missing file must not stop the experience
  store.set('rahma_music', want);
  $('music')?.setAttribute('aria-pressed', String(on));
}
export const musicOn = () => on;
export const musicWanted = () => store.get('rahma_music', true);

// Small sounds. They are silent when the music is off.
const play = (fn) => { if (on && ctx?.state === 'running' && out) try { fn(); } catch { /* a missing sound is not a problem */ } };
/** A short run of notes, for a win or a rose. */
export const chime = (step = 0) => play(() => [0, 4, 7].forEach((n, i) => pluck(24 + ((step * 2) % 10) + n, i * 0.09, 0.05, 1.6)));
export const melody = () => play(() => [12, 16, 19, 23, 24, 28].forEach((n, i) => pluck(n, i * 0.2, 0.09, 3)));
export const heartbeat = () => play(() => { for (const [at, v] of [[0, 0.5], [0.24, 0.34]]) { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(68, t); o.frequency.exponentialRampToValueAtTime(36, t + 0.3); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36); o.connect(g).connect(dry); o.start(t); o.stop(t + 0.4); } });

document.addEventListener('visibilitychange', () => {
  if (!on) return;
  if (document.hidden) { if (file) file.pause(); else { clearTimeout(timer); ctx.suspend(); } }
  else if (file) file.play().catch(() => {}); else { ctx.resume(); clearTimeout(timer); phrase(); }
});
