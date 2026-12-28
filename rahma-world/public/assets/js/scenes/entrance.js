// The stars make a beating heart. One touch: the heart opens, writes her name, and she flies through it.
import { $, gsap, motion } from '../lib/env.js';
import { theSky } from '../lib/sky.js';
import { heartbeat, melody } from '../lib/music.js';

let done = false, intro = null, exit = null;

function finish(ctx, show) {
  if (done) return;
  done = true; intro?.kill();
  ctx.startMusic();
  const sky = theSky(), g = gsap(), next = () => ctx.go('world');
  if (!show || motion() === 'off' || !g || !sky) { next(); return; }
  heartbeat(); setTimeout(melody, 500);
  const open = { v: 0 };
  exit = g.timeline({ onComplete: next })
    .to('.entrance-text, .entrance-skip', { autoAlpha: 0, y: 14, duration: 0.45 }, 0)
    .to(open, { v: 0.55, duration: 0.45, ease: 'power3.out', onUpdate: () => sky.burst(open.v) }, 0.1)
    .add(() => sky.shape('name', $('form-entrance'), 1.7), 0.5)
    .to(open, { v: 0, duration: 1.1, ease: 'power2.inOut', onUpdate: () => sky.burst(open.v) }, 0.5)
    .to({}, { duration: 1.5 });
}

export async function enter(el, ctx) {
  done = false;
  $('discover').onclick = () => finish(ctx, true);
  $('skip').onclick = () => finish(ctx, false);
  const g = gsap();
  if (g && motion() !== 'off') {
    g.set('.entrance-text, .entrance-skip', { autoAlpha: 1, y: 0 });
    intro = g.timeline().from('.entrance-ar', { autoAlpha: 0, y: 16, duration: 1.1, ease: 'power3.out' }, 1.7).from('#discover', { autoAlpha: 0, scale: 0.9, duration: 0.8, ease: 'back.out(1.8)' }, 2.3).from('#skip', { autoAlpha: 0, duration: 0.6 }, 2.7);
  }
}
export function leave() { done = true; intro?.kill(); exit?.kill(); theSky()?.burst(0); }
