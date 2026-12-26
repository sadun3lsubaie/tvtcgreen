// One clock for the whole site. The server time is the reference, not the phone clock.
import { api, cfg } from './env.js';

let base = cfg.now, mark = performance.now(), wall = Date.now(), timer = 0;
const listeners = new Set();
export const RIYADH = 3 * 3600 * 1000; // Riyadh is UTC+3 all year
export const now = () => base + (performance.now() - mark);
export const left = () => cfg.target - now();

async function sync() {
  try {
    const sent = performance.now(), { now: server } = await api('time'), back = performance.now();
    base = server + (back - sent) / 2; mark = back; wall = Date.now();
  } catch { /* keep the previous time */ }
}
/** Parts of the time that is left. It shows 00:00:00 only at the real moment. */
export function parts(ms = left()) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return { total: s, days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}
function tick() {
  clearTimeout(timer);
  for (const f of listeners) f();
  // The next tick comes when the number of seconds changes, not 1000 ms later. So the counter does not drift.
  if (!document.hidden) timer = setTimeout(tick, ((left() % 1000) + 1000) % 1000 + 12);
}
/** Calls the function now and then each second. */
export function everySecond(f) { listeners.add(f); f(); }
export function stopSecond(f) { listeners.delete(f); }

document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  // An iPhone stops performance.now() while it sleeps. Add the lost time first, then ask the server.
  const slept = (Date.now() - wall) - (performance.now() - mark);
  if (slept > 1000) { base += slept; wall += slept; }
  tick(); sync().then(tick);
});
tick(); sync().then(tick);
setInterval(() => { if (!document.hidden) sync(); }, 10 * 60 * 1000);
