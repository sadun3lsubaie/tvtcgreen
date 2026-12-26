// The envelope opens, then the letter writes itself word by word.
import { $, cfg, gsap, motion, store, text } from '../lib/env.js';
import { petals } from '../lib/sparks.js';

let opened = false, tl = null;

/** Wraps each word. Arabic letters stay joined because words are never split. */
function words(root) {
  const out = [], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    const parts = n.textContent.split(/(\s+)/), box = document.createDocumentFragment();
    for (const p of parts) {
      if (!p.trim()) { box.append(p); continue; }
      const s = document.createElement('span'); s.textContent = p; box.append(s); out.push(s);
    }
    n.replaceWith(box);
  }
  return out;
}
function open() {
  if (opened) return;
  opened = true;
  const paper = $('paper'), env = $('envelope'), show = () => { env.hidden = true; paper.hidden = false; paper.focus({ preventScroll: true }); scrollTo(0, 0); };
  if (!gsap() || motion() === 'off') { show(); return; }
  const list = words($('paper-body'));
  const each = Math.min(0.09, 24 / Math.max(list.length, 1)); // a long letter does not make her wait
  tl = gsap().timeline()
    .to('#envelope .seal', { scale: 1.25, autoAlpha: 0, duration: 0.45, ease: 'power2.in' })
    .to('#envelope .env-flap', { rotateX: 180, duration: 0.7, ease: 'power2.inOut' })
    .to(env, { y: 60, autoAlpha: 0, duration: 0.45 })
    .add(show)
    .add(() => petals(46))
    .from(paper, { autoAlpha: 0, y: 90, rotateX: 25, transformPerspective: 1100, transformOrigin: 'top', duration: 1.1, ease: 'power3.out' })
    .from('#paper h3, .paper-photo', { autoAlpha: 0, duration: 0.8 }, '-=0.4')
    .addLabel('write', '-=0.3')
    .from(list, { autoAlpha: 0.0, duration: 0.6, stagger: each }, 'write')
    .from('.paper-sign', { autoAlpha: 0, duration: 0.8 }, `write+=${Math.min(list.length * each, 5)}`);
  // One touch on the paper shows all the text.
  paper.addEventListener('click', () => tl.progress(1), { once: true });
}
/** At the end she puts her seal on the letter. The seal stays on this phone. */
function seal() {
  const b = $('letter-seal');
  if (!b) return;
  const paint = (done) => { b.setAttribute('aria-pressed', String(done)); $('seal-label').textContent = done ? text('sealed') : (b.dataset.label ??= $('seal-label').textContent); $('seal-line').textContent = cfg.sealLine; $('seal-line').hidden = !done || !cfg.sealLine; };
  b.dataset.label ??= $('seal-label').textContent;
  paint(store.get('fatoom_sealed', false));
  b.onclick = (e) => {
    e.stopPropagation();
    if (b.getAttribute('aria-pressed') === 'true') return;
    store.set('fatoom_sealed', true); paint(true);
    if (gsap() && motion() !== 'off') gsap().fromTo('#letter-seal .seal', { scale: 3.2, rotate: -24, autoAlpha: 0 }, { scale: 1, rotate: 0, autoAlpha: 1, duration: 0.5, ease: 'power4.in', onComplete: () => petals(60) });
  };
}
export function enter() {
  seal();
  const b = $('envelope'); if (b) b.onclick = open;
}
export function leave() { if (opened) tl?.progress(1); }
