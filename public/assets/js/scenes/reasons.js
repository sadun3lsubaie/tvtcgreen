// The numbered cards.
import { $, api, gsap, motion, secs, store, text } from '../lib/env.js';
import { confetti, sparkle } from '../lib/sparks.js';

const KEY = 'fatoom_reasons';
let list = [], seen = new Set(), at = -1, open = false, loaded = false, turning = null;

function progress() {
  const n = list.filter((r) => seen.has(r.id)).length;
  $('reasons-progress').textContent = text('reasonsProgress', { n, total: list.length });
  if (n === list.length && list.final) {
    const f = $('reasons-final');
    if (f.hidden) { f.textContent = list.final; f.hidden = false; }
    return true;
  }
  return false;
}
function flip(to) {
  open = to;
  const inner = document.querySelector('.card-inner');
  document.querySelector('.card-front').setAttribute('aria-hidden', String(!to));
  document.querySelector('.card-back').setAttribute('aria-hidden', String(to));
  if (gsap()) { turning?.kill(); turning = gsap().to(inner, { rotateY: to ? 180 : 0, duration: secs(0.85), ease: 'power3.inOut' }); } else inner.style.transform = to ? 'rotateY(180deg)' : '';
}
function choose(i) {
  at = i;
  const r = list[i], card = $('card');
  const fill = () => {
    card.classList.toggle('gold', r.gold);
    $('card-number').textContent = i + 1;
    $('card-label').textContent = text('reason', { n: i + 1 });
    $('card-text').textContent = r.text;
    $('card-text').classList.toggle('is-long', r.text.length > 140);
  };
  [...$('grid100').children].forEach((b, n) => b.classList.toggle('now', n === i));
  open = false;
  if (gsap() && motion() !== 'off') {
    turning?.kill();
    const inner = document.querySelector('.card-inner');
    document.querySelector('.card-front').setAttribute('aria-hidden', 'true');
    document.querySelector('.card-back').setAttribute('aria-hidden', 'false');
    turning = gsap().timeline()
      .to(card, { x: 60, autoAlpha: 0, duration: 0.22, ease: 'power2.in' })
      .add(() => { gsap().set(inner, { rotateY: 0 }); fill(); })
      .fromTo(card, { x: -60 }, { x: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out' });
  } else { flip(false); fill(); }
}
function reveal() {
  if (at < 0) return;
  if (open) { flip(false); return; }
  flip(true);
  const r = list[at], isNew = !seen.has(r.id);
  seen.add(r.id); store.set(KEY, [...seen]);
  $('grid100').children[at].classList.add('seen');
  const finished = progress();
  if (r.gold && isNew) { const b = $('card').getBoundingClientRect(); sparkle(b.left + b.width / 2, b.top + b.height / 2, 60); }
  if (finished && isNew) confetti(180);
}
const nextUnseen = () => {
  for (let k = 1; k <= list.length; k++) { const i = (at + k) % list.length; if (!seen.has(list[i].id)) return i; }
  return (at + 1) % list.length;
};
const random = () => {
  let pool = list.map((_, i) => i).filter((i) => i !== at && !seen.has(list[i].id));
  if (!pool.length) pool = list.map((_, i) => i).filter((i) => i !== at);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : 0;
};

export async function enter() {
  if (loaded) return;
  const data = await api('reasons');
  loaded = true;
  list = data.reasons; list.final = data.final;
  $('reasons-empty').hidden = list.length > 0;
  $('reasons').hidden = !list.length;
  if (!list.length) return;
  const ids = new Set(list.map((r) => r.id));
  seen = new Set(store.get(KEY, []).filter((id) => ids.has(id)));
  $('grid100').replaceChildren(...list.map((r, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = i + 1; b.setAttribute('aria-label', text('reason', { n: i + 1 }));
    b.className = `${r.gold ? 'gold ' : ''}${seen.has(r.id) ? 'seen' : ''}`;
    b.onclick = () => { choose(i); $('card').scrollIntoView({ block: 'center', behavior: motion() === 'off' ? 'auto' : 'smooth' }); };
    return b;
  }));
  $('card').onclick = reveal;
  $('reason-next').onclick = () => choose(nextUnseen());
  $('reason-random').onclick = () => choose(random());
  choose(nextUnseen()); progress();
}
