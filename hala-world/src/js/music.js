// A small music box and a few birds. The browser makes all of it. It starts only after a touch.
let ctx, out, on = false, timer = 0, bar = 0;
const hz = (n) => 261.63 * 2 ** (n / 12), CHORDS = [[0, 4, 7, 12], [-3, 4, 9, 12], [-7, 5, 9, 12], [-5, 2, 7, 11]], TUNE = [[16, 19, 24, 23, 19], [21, 24, 21, 19, 16], [17, 21, 24, 21, 17], [19, 23, 26, 23, 19]];
function build() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (out) return;
  out = ctx.createGain(); out.gain.value = 0; const echo = ctx.createConvolver(), dry = ctx.createGain(), room = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate); dry.gain.value = 0.7;
  for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  echo.buffer = room; const wet = ctx.createGain(); wet.gain.value = 0.35; out.connect(dry).connect(ctx.destination); out.connect(echo).connect(wet).connect(ctx.destination);
}
function note(n, at, loud, long = 1.6) { const t = ctx.currentTime + 0.03 + at; for (const [k, v, d] of [[1, 1, 1], [4, 0.18, 0.3], [6.2, 0.05, 0.15]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(n) * k; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud * v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + long * d); o.connect(g).connect(out); o.start(t); o.stop(t + long * d + 0.05); } }
function bird(at) { const n = 2 + Math.floor(Math.random() * 3), f = 2300 + Math.random() * 1200; for (let i = 0; i < n; i++) { const t = ctx.currentTime + at + i * 0.15, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (1.15 + Math.random() * 0.3), t + 0.05); o.frequency.exponentialRampToValueAtTime(f * 0.92, t + 0.11); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.018, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g).connect(out); o.start(t); o.stop(t + 0.15); } }
function phrase() { const c = CHORDS[bar % 4]; [0, 1, 2, 3, 2, 1].forEach((k, i) => note(c[k], i * 0.62, 0.075, 2.2)); if (bar % 6 > 1) TUNE[bar % 4].forEach((n, i) => note(n, [0, 0.62, 1.24, 2.17, 2.79][i], 0.06)); if (Math.random() < 0.6) bird(Math.random() * 3); bar++; timer = setTimeout(phrase, 3720); }
const show = () => document.getElementById('music')?.setAttribute('aria-pressed', String(on));
export function startMusic(want = true) {
  try {
    if (want && !on) { build(); ctx.resume(); on = true; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0.7, ctx.currentTime, 0.6); clearTimeout(timer); phrase(); }
    else if (!want && on) { on = false; clearTimeout(timer); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.15); setTimeout(() => { if (!on) ctx.suspend(); }, 700); }
  } catch { on = false; } // the garden works without a sound
  show();
}
export const musicOn = () => on;
export const ding = (step = 0) => { if (on && ctx?.state === 'running') [0, 4, 7].forEach((n, i) => note(12 + ((step * 2) % 9) + n, i * 0.08, 0.07, 1)); };
export const cheer = () => { if (on && ctx?.state === 'running') [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => note(n, i * 0.13, 0.09, 2)); };
document.addEventListener('visibilitychange', () => { if (!on || !ctx) return; if (document.hidden) { clearTimeout(timer); ctx.suspend(); } else { ctx.resume(); clearTimeout(timer); phrase(); } });
