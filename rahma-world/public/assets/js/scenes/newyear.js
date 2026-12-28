// The countdown to the new year. The time comes from lib/clock.js.
import { $, cfg, gsap, motion, store, text } from '../lib/env.js';
import { RIYADH, everySecond, left, now, parts, stopSecond } from '../lib/clock.js';
import { fireworks, sparkle } from '../lib/sparks.js';
import { theSky } from '../lib/sky.js';
import { chime, melody } from '../lib/music.js';

const KEY = 'rahma_amen';
let scene = null, arrived = null, last = null;
const pad = (n) => String(n).padStart(2, '0');
const time = new Intl.DateTimeFormat(document.documentElement.lang === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });

/** Changes only the digits that are different. Each new digit falls into its place. */
function digits(el, value) {
  if (el.textContent === value) return;
  if (el.children.length !== value.length) el.replaceChildren(...[...value].map(() => document.createElement('i')));
  [...value].forEach((c, i) => {
    const d = el.children[i];
    if (d.textContent === c) return;
    d.textContent = c;
    if (motion() !== 'off') d.animate([{ transform: 'translateY(-.32em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}
const dayWord = (n) => text(n === 1 ? 'day1' : n === 2 ? 'day2' : n >= 3 && n % 100 >= 3 && n % 100 <= 10 ? 'dayFew' : 'dayMany');

function tick() {
  if (!scene || scene.hidden) return;
  const ms = left();
  if (ms <= 0) { if (arrived !== true) celebrate(last !== null); last = 0; return; }
  if (arrived !== false) before();
  const p = parts(ms);
  digits($('c-days'), pad(p.days)); $('u-days').textContent = dayWord(p.days);
  for (const k of ['hours', 'minutes', 'seconds']) digits($(`c-${k}`), pad(p[k]));
  const stage = p.total > 86400 ? 0 : p.total > 3600 ? 1 : p.total > 60 ? 2 : 3, line = cfg.stages[stage] ?? '';
  if ($('ny-stage').textContent !== line) $('ny-stage').textContent = line;
  const t = now(), year = new Date(t + RIYADH).getUTCFullYear();
  const from = Date.UTC(year, 0, 1) - RIYADH, to = Date.UTC(year + 1, 0, 1) - RIYADH, passed = ((t - from) / (to - from)) * 100;
  $('ny-clock').textContent = time.format(t);
  $('ny-passed').textContent = `${(Math.floor(passed * 1e5) / 1e5).toFixed(5)}%`;
  $('ny-bar').style.width = `${passed}%`;
  $('ny-beats').textContent = Math.round(p.total * 1.2).toLocaleString('en-US'); // 72 beats in one minute
  if (motion() !== 'off') $('ny-heart').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: 0.2 }, { transform: 'scale(1)' }], 520);
  // The last 10 seconds fill the screen.
  const ten = $('ny-ten'), end = p.total <= 10;
  ten.hidden = !end; scene.classList.toggle('is-ten', end);
  if (end && last !== p.total) {
    ten.textContent = p.total;
    if (motion() !== 'off') ten.animate([{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.25 }, { transform: 'scale(.94)', opacity: 0.85 }], { duration: 980, easing: 'ease-out' });
  }
  if (last !== p.total) theSky()?.pulse(end ? 1.4 : 0.28);
  last = p.total;
}
function before() {
  arrived = false;
  scene.classList.remove('is-new');
  $('ny-before').hidden = false; $('ny-after').hidden = true;
}
function celebrate(live) {
  arrived = true;
  scene.classList.remove('is-ten'); $('ny-ten').hidden = true;
  scene.classList.add('is-new');
  $('ny-before').hidden = true; $('ny-after').hidden = false;
  if (live) scrollTo(0, 0);
  if (gsap() && motion() !== 'off' && live) {
    gsap().timeline().fromTo('.ny-year', { scale: 0.7 }, { scale: 1, duration: 1.6, ease: 'elastic.out(1,.6)' }).from('#ny-after', { autoAlpha: 0, y: 16, duration: 0.8 }, 0.5);
  }
  fireworks(live ? 16 : 9);
  if (live) { melody(); theSky()?.pulse(2); }
}

/** A lantern takes the wish up to the sky. */
function lantern(x, y) {
  if (motion() === 'off') return;
  const n = document.createElement('i'); n.className = 'lantern'; n.setAttribute('aria-hidden', 'true');
  n.style.cssText = `left:${x}px;top:${y}px;--w:${Math.round(Math.random() * 160 - 50)}px`;
  document.body.append(n); n.addEventListener('animationend', () => n.remove());
}
/** She says "amen" to each wish. */
function wishes() {
  const items = [...document.querySelectorAll('.wishes li')], said = new Set(store.get(KEY, []));
  if (!items.length) return;
  const paint = () => {
    items.forEach((li) => { const yes = said.has(li.firstElementChild.textContent); li.classList.toggle('is-said', yes); li.querySelector('.amen').setAttribute('aria-pressed', String(yes)); });
    $('amen-all').hidden = !items.every((li) => said.has(li.firstElementChild.textContent));
  };
  items.forEach((li) => {
    li.querySelector('.amen').onclick = () => {
      const wish = li.firstElementChild.textContent, all = $('amen-all').hidden;
      if (said.has(wish)) said.delete(wish); else {
        said.add(wish);
        const b = li.querySelector('.amen').getBoundingClientRect(); sparkle(b.left + b.width / 2, b.top + b.height / 2, 14); lantern(b.left + b.width / 2, b.top); chime(said.size);
      }
      store.set(KEY, [...said]); paint();
      if (all && !$('amen-all').hidden) { for (let i = 0; i < 14; i++) setTimeout(() => lantern(Math.random() * innerWidth, innerHeight + 40), i * 170); melody(); }
    };
  });
  paint();
}
export function enter(el) {
  scene = el; arrived = null; last = null;
  $('celebrate').onclick = () => fireworks(8);
  wishes();
  everySecond(tick);
}
export function leave() { stopSecond(tick); }
