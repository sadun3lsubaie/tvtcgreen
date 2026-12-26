// The last star. Its content comes from the server only after it is unlocked.
import { $, api, gsap, lockText, motion, toast } from '../lib/env.js';
import { confetti, fireworks } from '../lib/sparks.js';
import { mountPlayer } from '../lib/player.js';

let opened = false, busy = false;

async function open() {
  if (busy) return;
  busy = true;
  try {
    const d = await api('surprise');
    $('surprise-title').textContent = d.title;
    // The server escapes this text and adds only a few safe tags.
    $('surprise-text').innerHTML = d.html;
    if (!d.html && !d.photo && !d.audio) $('surprise-text').textContent = $('surprise-body').dataset.empty;
    if (d.photo) { const i = $('surprise-photo'); i.src = d.photo; i.hidden = false; }
    if (d.audio) {
      const p = $('surprise-player').content.cloneNode(true), root = p.querySelector('[data-player]');
      root.dataset.src = d.audio; $('surprise-audio').replaceChildren(p); mountPlayer(root);
    }
    opened = true;
    const show = () => { $('surprise-open').hidden = true; $('surprise-body').hidden = false; $('surprise-body').focus({ preventScroll: true }); confetti(140); fireworks(6); };
    if (!gsap() || motion() === 'off') { show(); return; }
    gsap().timeline()
      .to('#surprise-open .seal', { scale: 1.3, autoAlpha: 0, duration: 0.45 })
      .to('#surprise-open .env-flap', { rotateX: 180, duration: 0.7, ease: 'power2.inOut' })
      .to('#surprise-open', { scale: 1.25, autoAlpha: 0, duration: 0.5 })
      .add(show)
      .from('#surprise-body > *:not([hidden],template)', { autoAlpha: 0, y: 24, duration: 1, stagger: 0.35, ease: 'power3.out' });
  } catch (e) { toast(e); } finally { busy = false; }
}
export async function enter(el, ctx) {
  if (opened) return;
  const s = ctx.surprise ?? (await api('visit', { section: '' })).surprise;
  $('surprise-locked').hidden = s.unlocked;
  $('surprise-open').hidden = !s.unlocked;
  $('surprise-hint').textContent = s.unlocked ? '' : lockText(s);
  $('surprise-open').onclick = open;
}
