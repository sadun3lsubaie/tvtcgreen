// Optional background music. It starts only after she presses a button.
import { cfg, $, store } from './env.js';

let ctx, gain, file, timer = 0, on = false, ducked = false, step = 0;
const LEVEL = 0.5;
// A slow progression. Each row is a chord in hertz.
const CHORDS = [[174.61, 220, 261.63, 329.63], [146.83, 220, 261.63, 349.23], [116.54, 174.61, 233.08, 293.66], [130.81, 196, 261.63, 329.63]];

function note(freq, at, length, level, type = 'sine') {
  const o = ctx.createOscillator(), v = ctx.createGain();
  o.type = type; o.frequency.value = freq; o.detune.value = (Math.random() - 0.5) * 8;
  v.gain.setValueAtTime(0, at);
  v.gain.linearRampToValueAtTime(level, at + length * 0.35);
  v.gain.linearRampToValueAtTime(0, at + length);
  o.connect(v).connect(gain); o.start(at); o.stop(at + length + 0.1);
}
function bell(freq, at) {
  const o = ctx.createOscillator(), v = ctx.createGain();
  o.frequency.value = freq;
  v.gain.setValueAtTime(0, at);
  v.gain.linearRampToValueAtTime(0.05, at + 0.02);
  v.gain.exponentialRampToValueAtTime(0.0001, at + 3);
  o.connect(v).connect(gain); o.start(at); o.stop(at + 3.1);
}
function phrase() {
  const chord = CHORDS[step++ % CHORDS.length], now = ctx.currentTime + 0.05;
  chord.forEach((f, i) => { note(f, now, 9, 0.055, i ? 'sine' : 'triangle'); note(f * 1.003, now, 9, 0.03); });
  for (let i = 0; i < 3; i++) bell(chord[Math.floor(Math.random() * 4)] * (Math.random() < 0.5 ? 2 : 4), now + 0.8 + i * 2 + Math.random());
  timer = setTimeout(phrase, 7000);
}
function level(value, time = 0.8) {
  if (file) { file.volume = value; return; } // iOS ignores this. setDuck pauses the file there.
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setTargetAtTime(value, ctx.currentTime, time / 3);
}

export async function setMusic(want) {
  if (cfg.music === 'off') return;
  try {
    if (want && !on) {
      if (cfg.music === 'upload') {
        file ??= Object.assign(new Audio(cfg.musicUrl), { loop: true, preload: 'none' });
        file.volume = LEVEL;
        await file.play();
      } else {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx ??= new AC();
        if (!gain) {
          gain = ctx.createGain(); gain.gain.value = 0;
          const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1500;
          gain.connect(soft).connect(ctx.destination);
        }
        await ctx.resume();
        level(LEVEL, 2); phrase();
      }
      on = true;
    } else if (!want && on) {
      on = false; clearTimeout(timer);
      if (file) file.pause(); else { level(0); setTimeout(() => { if (!on) ctx.suspend(); }, 1200); }
    }
  } catch { on = false; } // a blocked or missing file must not stop the experience
  store.set('fatoom_music', want);
  $('music')?.setAttribute('aria-pressed', String(on));
}
export const musicOn = () => on;
export const musicWanted = () => store.get('fatoom_music', true);

/** Lowers the music while a voice recording plays. */
export function setDuck(value) {
  if (!on || ducked === value) return;
  ducked = value;
  if (file) { if (value) file.pause(); else file.play().catch(() => {}); } else level(value ? 0.03 : LEVEL);
}
document.addEventListener('visibilitychange', () => {
  if (!on || ducked) return;
  if (document.hidden) { if (file) file.pause(); else { clearTimeout(timer); ctx.suspend(); } }
  else if (file) file.play().catch(() => {}); else { ctx.resume(); phrase(); }
});
