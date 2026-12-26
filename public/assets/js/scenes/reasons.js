// The numbered cards.
import { $, api, gsap, motion, secs, store, text } from '../lib/env.js';
import { confetti, sparkle } from '../lib/sparks.js';

const KEY = 'fatoom_reasons', KEPT = 'fatoom_reasons_kept', STEPS = [10, 25, 50, 75, 90];
let list = [], seen = new Set(), kept = new Set(), moved = false, at = -1, open = false, loaded = false, turning = null;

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
/** A short line after 10, 25, 50, 75 and 90 cards. */
function milestone(n) {
  const line = list.notes?.[STEPS.indexOf(n)], el = $('reasons-note');
  el.hidden = !line;
  if (!line) return;
  el.textContent = line;
  const b = el.getBoundingClientRect(); sparkle(b.left + b.width / 2, b.top, 46);
}
/** Places n points in the shape of a heart. The buttons are the points. */
function heart(buttons) {
  const n = buttons.length;
  for (let cols = 3; cols < 60; cols++) {
    const cells = [];
    for (let row = 0; row < cols; row++) for (let col = 0; col < cols; col++) {
      const x = ((col + 0.5) / cols - 0.5) * 2.5, y = (0.5 - (row + 0.5) / cols) * 2.5 + 0.12;
      const v = (x * x + y * y - 1) ** 3 - x * x * y ** 3;
      if (v <= 0) cells.push({ row, col, v });
    }
    if (cells.length < n) continue;
    cells.sort((a, b) => a.v - b.v).length = n; // the points at the edge go first
    const top = Math.min(...cells.map((c) => c.row)), side = Math.min(...cells.map((c) => c.col));
    cells.sort((a, b) => a.row - b.row || a.col - b.col).forEach((c, i) => { buttons[i].style.gridArea = `${c.row - top + 1} / ${c.col - side + 1}`; });
    $('grid100').style.setProperty('--cols', Math.max(...cells.map((c) => c.col)) - side + 1);
    return;
  }
}
function paintKept() {
  const mine = list.filter((r) => kept.has(r.id));
  $('reason-save').setAttribute('aria-pressed', String(at >= 0 && kept.has(list[at].id)));
  $('reason-save').disabled = !open;
  $('reasons-saved').hidden = !mine.length;
  $('saved-title').textContent = text('savedTitle', { n: mine.length });
  $('saved-list').replaceChildren(...mine.map((r) => { const li = document.createElement('li'); li.dir = 'auto'; li.textContent = r.text; return li; }));
}
function keep() {
  const id = list[at].id;
  if (kept.has(id)) kept.delete(id); else {
    kept.add(id);
    const b = $('reason-save').getBoundingClientRect(); sparkle(b.left + b.width / 2, b.top + b.height / 2, 24);
  }
  store.set(KEPT, [...kept]); paintKept();
}
/** She can also swipe the card to the side. */
function swipe(card) {
  let from = null, dx = 0;
  const end = () => {
    if (from === null) return;
    from = null;
    if (Math.abs(dx) > 70) { choose(nextUnseen(), Math.sign(dx)); return; }
    if (gsap()) gsap().to(card, { x: 0, rotate: 0, duration: secs(0.4), ease: 'back.out(2)' });
  };
  card.onpointerdown = (e) => { if (e.button === 0) { from = e.clientX; dx = 0; moved = false; } };
  card.onpointermove = (e) => {
    if (from === null) return;
    dx = e.clientX - from;
    if (Math.abs(dx) < 8) return;
    if (!moved) card.setPointerCapture(e.pointerId);
    moved = true;
    if (gsap() && motion() !== 'off') gsap().set(card, { x: dx * 0.8, rotate: dx * 0.04 });
  };
  card.onpointerup = end; card.onpointercancel = end;
}
function flip(to) {
  open = to;
  const inner = document.querySelector('.card-inner');
  document.querySelector('.card-front').setAttribute('aria-hidden', String(!to));
  document.querySelector('.card-back').setAttribute('aria-hidden', String(to));
  if (gsap()) { turning?.kill(); turning = gsap().to(inner, { rotateY: to ? 180 : 0, duration: secs(0.85), ease: 'power3.inOut' }); } else inner.style.transform = to ? 'rotateY(180deg)' : '';
}
function choose(i, side = 1) {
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
  open = false; paintKept();
  $('reasons-note').hidden = true;
  if (gsap() && motion() !== 'off') {
    turning?.kill();
    const inner = document.querySelector('.card-inner');
    document.querySelector('.card-front').setAttribute('aria-hidden', 'true');
    document.querySelector('.card-back').setAttribute('aria-hidden', 'false');
    turning = gsap().timeline()
      .to(card, { x: 150 * side, rotate: 8 * side, autoAlpha: 0, duration: 0.24, ease: 'power2.in' })
      .add(() => { gsap().set(inner, { rotateY: 0 }); fill(); })
      .fromTo(card, { x: 0, y: -14, rotate: 0, scale: 0.94 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.45, ease: 'power3.out' });
  } else { flip(false); fill(); }
}
function reveal() {
  if (at < 0) return;
  if (moved) { moved = false; return; } // this touch was a swipe
  if (open) { flip(false); paintKept(); return; }
  flip(true); paintKept();
  const r = list[at], isNew = !seen.has(r.id);
  seen.add(r.id); store.set(KEY, [...seen]);
  $('grid100').children[at].classList.add('seen');
  const finished = progress();
  if (r.gold && isNew) { const b = $('card').getBoundingClientRect(); sparkle(b.left + b.width / 2, b.top + b.height / 2, 60); }
  if (isNew) milestone(seen.size);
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
  list = data.reasons; list.final = data.final; list.notes = data.notes;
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
  kept = new Set(store.get(KEPT, []).filter((id) => ids.has(id)));
  heart([...$('grid100').children]);
  $('card').onclick = reveal; swipe($('card'));
  $('reason-save').onclick = keep;
  $('reason-next').onclick = () => choose(nextUnseen());
  $('reason-random').onclick = () => choose(random());
  choose(nextUnseen()); progress();
}
