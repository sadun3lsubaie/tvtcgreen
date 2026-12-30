// The rooms of the world. Each room gets an empty box, and can return a function that stops it.
import { el, pop, countdown, board, glow } from './kit.js';
import { cinema } from './cinema.js';
import { cover } from './cover.js';
import { wall } from './wall.js';
import { egypt } from './egypt.js';
import { games } from './games.js';
import { night } from './night.js';

const lines = (list) => list.map((t) => el('p', {}, t));

function letter(box, { gift: { letter: l }, still, ding }) {
  const paper = el('article', { class: 'paper', hidden: true }, el('h3', {}, l.to), lines(l.body), el('p', { class: 'sign' }, l.sign));
  const seal = el('button', { type: 'button', class: 'envelope', id: 'seal', on: { click: () => { seal.classList.add('open'); ding(2); setTimeout(() => { seal.hidden = true; paper.hidden = false; if (!still) [...paper.children].forEach((n, i) => n.style.setProperty('animation-delay', `${0.15 + i * 0.28}s`)); }, still ? 0 : 700); } } }, el('span', { class: 'flap' }), el('span', { class: 'wax', 'aria-hidden': 'true' }), el('span', { class: 'to' }, 'المسي الختم، وينفتح الظرف'));
  box.append(seal, paper);
}

/** She writes a wish, and it becomes a firework in the shape of a heart. The words stay in this box only, and then they are gone. */
function midnight(box, { gift: { midnight: m, intro }, still, ding, cheer }) {
  let kind = 0, alive = true, rocket = null, old = 0, sent = 0; const until = el('div', { class: 'until' }), c = el('canvas', { class: 'sky', role: 'img', 'aria-label': 'سما الليل' }), out = el('p', { class: 'say', 'aria-live': 'polite' }, m.kinds[0].ask), bits = [];
  const text = el('textarea', { id: 'wish', maxLength: 90, rows: 2, 'aria-label': 'اكتبي هنا', placeholder: m.kinds[0].hint, on: { input: () => { go.disabled = !!rocket || !text.value.trim(); } } }), go = el('button', { type: 'button', class: 'btn', id: 'fire', disabled: true, on: { click: launch } }, 'أطلقيها');
  const tabs = el('div', { class: 'chips', role: 'group', 'aria-label': 'وش بتكتبين' }, m.kinds.map((k, i) => el('button', { type: 'button', 'aria-pressed': String(!i), on: { click: () => { kind = i; [...tabs.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); out.textContent = k.ask; text.placeholder = k.hint; } } }, k.name)));
  box.append(until, tabs, out, c, text, go, el('p', { class: 'small' }, m.note)); const stop = countdown(until, intro); let b = board(c, 260);
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 3, k: i }));
  function launch() { if (rocket || !text.value.trim()) return; text.value = ''; text.blur(); go.disabled = true; ding(3); out.textContent = ''; rocket = { x: b.w / 2 + (Math.random() - 0.5) * b.w * 0.3, y: b.h, top: b.h * 0.36, c: ['#ff5f7e', '#ffcf6b', '#c9a2ff', '#7fb7ff'][sent % 4] }; if (still) burst(); }
  function burst() { const r = rocket; rocket = null; for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, k = 5.4 * (0.93 + Math.random() * 0.14); bits.push({ x: r.x, y: r.top, vx: 16 * Math.sin(a) ** 3 * k, vy: -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * k, a: 1, s: 5 + Math.random() * 5, c: i % 5 ? r.c : '#fff3d0' }); } const k = m.kinds[kind]; out.textContent = k.say[sent++ % k.say.length]; pop(out); cheer(); go.disabled = !text.value.trim(); if (still) draw(1000); }
  function draw(ms) {
    if (!alive) return; const dt = Math.min(0.04, (ms - (old || ms)) / 1000), { x, w, h } = b, t = ms / 1000; old = ms; x.clearRect(0, 0, w, h); const dot = (px, py, s, col, a) => { x.globalAlpha = Math.max(0, a); x.drawImage(glow(col), px - s, py - s, s * 2, s * 2); };
    for (const s of stars) dot(s.x * w, s.y * h, s.s, '#ffffff', 0.5 + 0.4 * Math.sin(t * 1.6 + s.k)); if (rocket) { rocket.y -= (h - rocket.top) * dt / 0.95; for (let i = 0; i < 7; i++) dot(rocket.x + Math.sin(i + t * 20) * 1.5, rocket.y + i * 9, 9 - i, '#ffcf6b', 1 - i / 8); if (rocket.y <= rocket.top) burst(); }
    for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i], drag = Math.exp(-dt * 1.1); p.x += p.vx * dt * 1.5; p.y += p.vy * dt * 1.5; p.vx *= drag; p.vy = p.vy * drag + 5 * dt; p.a -= dt * 0.36; if (p.a <= 0) { bits.splice(i, 1); continue; } dot(p.x, p.y, p.s, p.c, Math.min(1, p.a * 1.6)); } x.globalAlpha = 1; if (!still) requestAnimationFrame(draw);
  }
  draw(0); const fit = () => { b = board(c, 260); if (still) draw(0); }; addEventListener('resize', fit); return () => { alive = false; stop(); removeEventListener('resize', fit); };
}

function surprise(box, { gift: { surprise: s } }) { box.append(el('img', { class: 'sunrise', src: 'walk/dawn.jpg', alt: 'مناطيد الأقصر مع أول ضي' }), el('article', { class: 'paper' }, lines(s.body), el('p', { class: 'sign' }, s.sign))); }
export const rooms = { letter, cinema, cover, wall, egypt, games, night, midnight, surprise };
