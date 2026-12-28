// The last star. Its content comes from the server only after it is unlocked.
import { $, api, cfg, gsap, lockText, motion, toast } from '../lib/env.js';
import { confetti, fireworks, petals } from '../lib/sparks.js';
import { theSky } from '../lib/sky.js';
import { heartbeat, melody } from '../lib/music.js';

let opened = false, busy = false;

/** The stars say it first, and then they become a heart and her name. */
let timers = [];
function tell() {
  const sky = theSky(), at = document.querySelector('#scene-surprise .form');
  if (!sky) return;
  heartbeat(); sky.shape('word:أحبك', at, 1.6);
  if (motion() === 'off') return;
  timers = [['heart', 5200], ['name', 10400], ['heart', 16000]].map(([k, t]) => setTimeout(() => sky.shape(k, at, 2), t));
}
export function leave() { timers.forEach(clearTimeout); timers = []; }

async function open() {
  if (busy) return;
  busy = true;
  try {
    const d = await api('surprise');
    $('surprise-title').textContent = d.title;
    // The server escapes this text and adds only a few safe tags.
    $('surprise-text').innerHTML = d.html;
    if (!d.html && !d.photo) $('surprise-text').textContent = $('surprise-body').dataset.empty;
    if (d.photo) { const i = $('surprise-photo'); i.src = d.photo; i.hidden = false; }
    opened = true;
    const show = () => { $('surprise-open').hidden = true; $('surprise-body').hidden = false; $('surprise-body').focus({ preventScroll: true }); petals(80); fireworks(6); melody(); tell(); };
    if (!gsap() || motion() === 'off') { show(); return; }
    gsap().timeline()
      .to('#surprise-open .seal', { scale: 1.3, autoAlpha: 0, duration: 0.45 })
      .to('#surprise-open .env-flap', { rotateX: 180, duration: 0.7, ease: 'power2.inOut' })
      .to('#surprise-open', { scale: 1.25, autoAlpha: 0, duration: 0.5 })
      .add(show)
      .from('#surprise-body > *:not([hidden])', { autoAlpha: 0, y: 24, duration: 1, stagger: 0.35, ease: 'power3.out' });
  } catch (e) { toast(e); } finally { busy = false; }
}
export async function enter(el, ctx) {
  if (opened) { tell(); return; }
  const s = ctx.surprise ?? (await api('visit', { section: '' })).surprise;
  $('surprise-locked').hidden = s.unlocked;
  $('surprise-open').hidden = !s.unlocked;
  $('surprise-hint').textContent = s.unlocked ? '' : lockText(s);
  // The stars that she did not visit. One touch opens the section.
  const missing = !s.unlocked && s.mode !== 'date' ? cfg.sections.filter((x) => !ctx.visited.has(x)) : [];
  $('surprise-left').replaceChildren(...missing.map((x) => { const a = document.createElement('a'); a.href = `#${x}`; a.dataset.go = x; a.textContent = ctx.nameOf(x); return a; }));
  $('surprise-open').onclick = open;
  $('surprise-fire').onclick = () => fireworks(8);
}
