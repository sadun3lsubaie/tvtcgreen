// The soft water of the Nile and a small night tune. The browser makes all of it. It starts only after a touch.
let ctx, out, on = false, timer = 0, bar = 0, shower = null, wet0 = 1;
const hz = (n) => 261.63 * 2 ** (n / 12), CHORDS = [[-3, 4, 9, 12], [-7, 0, 5, 9], [-10, 2, 5, 9], [-8, -1, 4, 8]], TUNE = [[16, 17, 16, 12, 9], [17, 16, 14, 12, 9], [14, 17, 21, 17, 14], [16, 20, 23, 20, 16]];
function build() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (out) return;
  out = ctx.createGain(); out.gain.value = 0; const echo = ctx.createConvolver(), dry = ctx.createGain(), room = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate); dry.gain.value = 0.7;
  for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  echo.buffer = room; const wet = ctx.createGain(); wet.gain.value = 0.35; out.connect(dry).connect(ctx.destination); out.connect(echo).connect(wet).connect(ctx.destination);
  // The water is a soft noise. It fades when she leaves the river.
  const wash = ctx.createBufferSource(), low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter(), hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = hiss.getChannelData(0); for (let i = 0, b = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.96 * b + 0.04 * w; d[i] = b * 1.6 + w * 0.22; }
  wash.buffer = hiss; wash.loop = true; low.type = 'lowpass'; low.frequency.value = 900; high.type = 'highpass'; high.frequency.value = 160; shower = ctx.createGain(); shower.gain.value = wet0 * 0.2; wash.connect(low).connect(high).connect(shower).connect(out); wash.start();
}
/** 1 is near the river, and 0 is far. */
export function river(v) { wet0 = v; if (shower) shower.gain.setTargetAtTime(v * 0.2, ctx.currentTime, 0.4); }
function note(n, at, loud, long = 1.6) { const t = ctx.currentTime + 0.03 + at; for (const [k, v, d] of [[1, 1, 1], [4, 0.18, 0.3], [6.2, 0.05, 0.15]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(n) * k; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud * v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + long * d); o.connect(g).connect(out); o.start(t); o.stop(t + long * d + 0.05); } }
function phrase() { const c = CHORDS[bar % 4]; [0, 1, 2, 3, 2, 1].forEach((k, i) => note(c[k], i * 0.62, 0.075, 2.2)); if (bar % 6 > 1) TUNE[bar % 4].forEach((n, i) => note(n, [0, 0.62, 1.24, 2.17, 2.79][i], 0.06)); bar++; timer = setTimeout(phrase, 3720); }
const show = () => document.getElementById('music')?.setAttribute('aria-pressed', String(on));
export function startMusic(want = true) {
  try {
    if (want && !on) { build(); ctx.resume(); on = true; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0.7, ctx.currentTime, 0.6); clearTimeout(timer); phrase(); }
    else if (!want && on) { on = false; clearTimeout(timer); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.15); setTimeout(() => { if (!on) ctx.suspend(); }, 700); }
  } catch { on = false; } // the world works without a sound
  show();
}
export const musicOn = () => on;
export const ding = (step = 0) => { if (on && ctx?.state === 'running') [0, 4, 7].forEach((n, i) => note(12 + ((step * 2) % 9) + n, i * 0.08, 0.07, 1)); };
export const cheer = () => { if (on && ctx?.state === 'running') [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => note(n, i * 0.13, 0.09, 2)); };
document.addEventListener('visibilitychange', () => { if (!on || !ctx) return; if (document.hidden) { clearTimeout(timer); ctx.suspend(); } else { ctx.resume(); clearTimeout(timer); phrase(); } });
