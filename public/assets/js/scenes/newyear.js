// Countdown to the new year. The server clock is the reference, not the phone clock.
import { $, api, cfg, gsap, motion } from '../lib/env.js';
import { mountPlayer } from '../lib/player.js';
import { fireworks } from '../lib/sparks.js';

let base = cfg.now, mark = performance.now(), timer = 0, arrived = false, scene = null;
const now = () => base + (performance.now() - mark);
const RIYADH = 3 * 3600 * 1000; // Riyadh is UTC+3 all year

async function sync() {
  try {
    const sent = performance.now(), { now: server } = await api('time'), back = performance.now();
    base = server + (back - sent) / 2; mark = back;
  } catch { /* keep the previous time */ }
}
function tick() {
  clearTimeout(timer);
  const t = now(), left = cfg.target - t;
  if (left <= 0) { celebrate(true); return; }
  const s = Math.ceil(left / 1000);
  const parts = { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
  for (const [k, v] of Object.entries(parts)) { const el = $(`c-${k}`), x = String(v).padStart(2, '0'); if (el.textContent !== x) el.textContent = x; }
  const d = new Date(t + RIYADH), sec = d.getUTCSeconds(), min = d.getUTCMinutes() + sec / 60, hour = (d.getUTCHours() % 12) + min / 60;
  for (const [id, a] of [['s-hand', sec * 6], ['m-hand', min * 6], ['h-hand', hour * 30]]) $(id).setAttribute('transform', `rotate(${a} 100 100)`);
  timer = setTimeout(tick, (left % 1000) + 15 || 1000);
}
function celebrate(live) {
  arrived = true;
  scene.classList.add('is-new');
  $('ny-before').hidden = true; $('ny-after').hidden = false;
  if (gsap() && motion() !== 'off' && live) {
    gsap().timeline().fromTo('.ny-year', { scale: 0.7 }, { scale: 1, duration: 1.6, ease: 'elastic.out(1,.6)' }).from('#ny-after, .wishes li, #ny-final', { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.22 }, 0.5);
  }
  fireworks(10);
}
const wake = () => { if (!document.hidden && !arrived) sync().then(() => { if (scene && !scene.hidden) tick(); }); };

export function enter(el) {
  scene = el;
  el.querySelectorAll('[data-player]').forEach(mountPlayer);
  $('celebrate').onclick = () => fireworks(8);
  if (arrived || now() >= cfg.target) { celebrate(true); return; }
  tick();
  sync().then(() => { if (!el.hidden && !arrived) tick(); });
  document.addEventListener('visibilitychange', wake);
}
export function leave() { clearTimeout(timer); document.removeEventListener('visibilitychange', wake); }
