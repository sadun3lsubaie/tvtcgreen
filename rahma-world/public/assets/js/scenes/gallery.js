// Masonry wall, filters and lightbox.
import { $, gsap, motion } from '../lib/env.js';

let ready = false, frames = [], index = 0, triggers = [];

function layout() {
  const wall = $('wall');
  if (!wall?.clientWidth) return;
  wall.classList.add('is-grid');
  const width = wall.clientWidth, cols = getComputedStyle(wall).gridTemplateColumns.split(' ').length;
  const col = (width - 12 * (cols - 1)) / cols;
  // Each frame goes to the shortest column. Before a wide frame, the frame above it grows, so no gap stays.
  const ends = Array(cols).fill(1), last = Array(cols).fill(null);
  const put = (f, c, span, start, rows) => { f.el.style.gridColumn = `${c + 1} / span ${span}`; f.el.style.gridRow = `${start} / span ${rows}`; Object.assign(f, { start, rows }); };
  const grow = (c, end) => { const f = last[c]; if (f && !f.wide && ends[c] < end) { put(f, c, 1, f.start, end - f.start); ends[c] = end; } };
  for (const f of shown().filter((x) => !x.reel)) {
    // A favourite is wide. A tall photograph is cut to a calm shape. The full photograph opens on a touch.
    const span = f.wide ? 2 : 1, tall = f.ratio > 1.2;
    const h = f.wide ? (tall ? (cols === 2 ? (col * 2 + 12) * 1.2 : col * 1.6) : (col * 2 + 12) * Math.min(f.ratio, 0.8)) : col * Math.min(f.ratio, 1.6);
    const top = (c) => Math.max(...ends.slice(c, c + span)), rows = Math.max(1, Math.round((h + 12) / 4));
    let c = 0;
    for (let i = 1; i <= cols - span; i++) if (top(i) < top(c)) c = i;
    const start = top(c);
    for (let i = c; i < c + span; i++) grow(i, start);
    put(f, c, span, start, rows);
    for (let i = c; i < c + span; i++) { ends[i] = start + rows; last[i] = f; }
  }
}
const shown = () => frames.filter((f) => !f.el.hidden);

// The journey: each photograph stays for some seconds, as in a phone story.
const STAY = 6500;
let playing = false, paused = false, timer = 0;
function tick() {
  clearTimeout(timer);
  const box = $('lightbox'), n = shown().length, bars = $('lb-bars'), stop = $('lb-pause');
  box.classList.toggle('is-playing', playing); box.classList.toggle('is-paused', paused);
  stop.hidden = !playing; stop.textContent = paused ? stop.dataset.off : stop.dataset.on;
  if (!playing) { bars.replaceChildren(); return; }
  bars.replaceChildren(...Array.from({ length: n }, (_, i) => { const s = document.createElement('i'); s.className = i < index ? 'past' : i === index ? 'now' : ''; return s; }));
  if (!paused) timer = setTimeout(() => { if (index + 1 < n) move(1); else { playing = false; tick(); } }, STAY);
}
function play() { index = 0; playing = true; paused = false; $('lightbox').showModal(); paint(); }

function paint(direction = 0) {
  const list = shown(), f = list[index], b = f.button, img = $('lb-img');
  // A tall photograph fills a phone screen. Any other photograph is shown complete.
  $('lightbox').classList.toggle('is-full', f.ratio > 1.55 && innerHeight > innerWidth * 1.2);
  tick();
  $('lightbox').style.setProperty('--glow', `url("${new URL(b.querySelector('img').src, document.baseURI).href}")`);
  img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
  img.src = b.dataset.full; img.alt = b.querySelector('img').alt;
  $('lb-caption').textContent = b.dataset.caption; $('lb-note').textContent = b.dataset.note; $('lb-date').textContent = b.dataset.date; $('lb-credit').textContent = b.dataset.credit;
  $('lb-prev').style.visibility = $('lb-next').style.visibility = list.length > 1 ? '' : 'hidden';
  if (gsap() && motion() !== 'off') {
    gsap().fromTo(img, { autoAlpha: 0, x: direction * 40, scale: direction ? 1 : 0.94 }, { autoAlpha: 1, x: 0, scale: 1, duration: 0.55, ease: 'power3.out', overwrite: true });
    gsap().fromTo('#lb-caption, #lb-note, #lb-date', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7, delay: 0.35, stagger: 0.25, overwrite: true });
  }
}
function move(step) {
  const n = shown().length; index = (index + step + n) % n;
  paint(step * (document.dir === 'rtl' ? -1 : 1));
}

// The best photographs stand in a row with depth. The side ones turn to her while she moves the row.
let reel = null;
function setupReel() {
  reel = document.createElement('ul'); reel.className = 'reel'; $('reel-place').append(reel);
  for (const f of frames.filter((x) => x.wide)) { f.reel = true; f.wide = false; reel.append(f.el); }
  reel.hidden = !reel.children.length;
  reel.addEventListener('scroll', () => requestAnimationFrame(turnReel), { passive: true });
}
function turnReel() {
  if (!reel || reel.hidden || motion() === 'off') return;
  const middle = innerWidth / 2;
  for (const li of reel.children) {
    if (li.hidden) continue;
    const b = li.getBoundingClientRect(), d = Math.max(-1.6, Math.min(1.6, (b.left + b.width / 2 - middle) / b.width)), s = li.firstElementChild.style;
    s.setProperty('--r', `${-d * 34}deg`); s.setProperty('--k', 1 - Math.abs(d) * 0.1); s.setProperty('--x', `${-d * 9}%`); s.setProperty('--d', Math.min(0.55, Math.abs(d) * 0.42));
  }
}

function setup() {
  frames = [...document.querySelectorAll('.frame')].map((el) => ({ el, button: el.querySelector('button'), wide: el.classList.contains('is-fav'), ratio: el.dataset.h / el.dataset.w || 1 }));
  if (!frames.length) return;
  setupReel();
  const box = $('lightbox');
  for (const f of frames) f.button.addEventListener('click', () => { index = shown().indexOf(f); playing = false; box.showModal(); paint(); });
  $('lb-next').onclick = () => move(1);
  $('lb-prev').onclick = () => move(-1);
  $('lb-close').onclick = () => box.close();
  $('lb-pause').onclick = () => { paused = !paused; tick(); };
  $('gallery-play')?.addEventListener('click', play);
  box.addEventListener('close', () => { playing = false; clearTimeout(timer); $('lb-img').removeAttribute('src'); shown()[index]?.button.focus(); });
  box.addEventListener('keydown', (e) => {
    const rtl = document.dir === 'rtl' ? -1 : 1;
    if (e.key === 'ArrowRight') move(rtl);
    if (e.key === 'ArrowLeft') move(-rtl);
  });
  let x = null;
  box.addEventListener('touchstart', (e) => { x = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener('touchend', (e) => {
    if (x === null || shown().length < 2) return;
    const d = e.changedTouches[0].clientX - x; x = null;
    if (Math.abs(d) > 50) move((d < 0 ? 1 : -1) * (document.dir === 'rtl' ? -1 : 1));
  }, { passive: true });
  for (const chip of document.querySelectorAll('.chip')) {
    chip.addEventListener('click', () => {
      for (const c of document.querySelectorAll('.chip')) c.setAttribute('aria-pressed', String(c === chip));
      const k = chip.dataset.filter;
      for (const f of frames) f.el.hidden = !(k === '*' || (k === 'fav' ? f.el.classList.contains('is-fav') : f.el.dataset.cat === k.slice(2)));
      reel.hidden = !shown().some((f) => f.reel); reel.scrollLeft = 0; turnReel();
      layout();
      gsap()?.set(frames.map((f) => f.el), { clearProps: 'opacity,visibility,transform' });
      window.ScrollTrigger?.refresh();
    });
  }
  addEventListener('resize', layout);
}

export function enter() {
  if (!ready) { setup(); ready = true; }
  if (!frames.length) return;
  layout(); turnReel();
  if (window.ScrollTrigger && motion() !== 'off') {
    const els = frames.filter((f) => !f.reel).map((f) => f.el);
    gsap().set(els, { autoAlpha: 0, y: 36, rotate: (i) => (i % 2 ? 1.5 : -1.5) });
    triggers = window.ScrollTrigger.batch(els, { start: 'top 96%', once: true, onEnter: (b) => gsap().to(b, { autoAlpha: 1, y: 0, rotate: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out' }) });
    window.ScrollTrigger.refresh();
  }
}
export function leave() {
  $('lightbox')?.close?.();
  for (const t of triggers) t.kill();
  triggers = [];
}
