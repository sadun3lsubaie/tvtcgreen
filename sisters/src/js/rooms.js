// The rooms of the world. Each room gets an empty box, and can return a function that stops it.
import { el, pop, countdown, board, glow } from './kit.js';
import { hundred } from './hundred.js';
import { calendar } from './calendar.js';
import { games } from './games.js';
import { night } from './night.js';
import W from './world.js';

const lines = (list) => list.map((t) => el('p', {}, t));

function letter(box, { gift: { letter: l }, still, ding }) {
  const paper = el('article', { class: 'paper', hidden: true }, el('h3', {}, l.to), lines(l.body), el('p', { class: 'sign' }, l.sign));
  const seal = el('button', { type: 'button', class: 'envelope', id: 'seal', on: { click: () => { seal.classList.add('open'); ding(2); setTimeout(() => { seal.hidden = true; paper.hidden = false; if (!still) [...paper.children].forEach((n, i) => n.style.setProperty('animation-delay', `${0.15 + i * 0.28}s`)); }, still ? 0 : 700); } } }, el('span', { class: 'flap' }), el('span', { class: 'wax', 'aria-hidden': 'true' }), el('span', { class: 'to' }, 'المسي الختم، وينفتح الظرف'));
  box.append(seal, paper);
}

// The shape that a wish makes in the sky. Each function gives a point for "u" from 0 to 1, about 100 wide.
const SHAPES = {
  star: (u) => { const s = u * 10, i = Math.floor(s), f = s - i, at = (k) => { const a = k * Math.PI / 5, r = k % 2 ? 36 : 88; return [Math.sin(a) * r, -Math.cos(a) * r]; }, p = at(i), q = at(i + 1); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; },
  train: (u) => { const P = [[-84, 26], [-84, -4], [-62, -4], [-62, -36], [-44, -36], [-44, -4], [14, -4], [14, -46], [84, -46], [84, 26], [-84, 26]]; if (u < 0.64) { const s = u / 0.64 * 10, i = Math.min(9, Math.floor(s)), f = s - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; } const s = (u - 0.64) / 0.36 * 3, k = Math.min(2, Math.floor(s)), a = (s - k) * 6.283; return [[-54, -4, 50][k] + Math.cos(a) * 17, 46 + Math.sin(a) * 17]; },
  moon: (u) => { const s = u * 2, f = s % 1; if (s < 1) { const a = -2.2 + f * 4.4; return [-Math.cos(a) * 80 + 6, Math.sin(a) * 80]; } const a = -1.62 + f * 3.24; return [-Math.cos(a) * 65 + 50, Math.sin(a) * 65]; },
};

/** She writes a wish, and it becomes a firework. The words stay in this box only, and then they are gone. */
function wish(box, { gift: { wish: m, intro }, still, ding, cheer }) {
  let kind = 0, alive = true, rocket = null, old = 0, sent = 0; const until = el('div', { class: 'until' }), c = el('canvas', { class: 'sky', role: 'img', 'aria-label': 'سما الليل' }), out = el('p', { class: 'say', 'aria-live': 'polite' }, m.kinds[0].ask), bits = [];
  const text = el('textarea', { id: 'wish', maxLength: 90, rows: 2, 'aria-label': 'اكتبي هنا', placeholder: m.kinds[0].hint, on: { input: () => { go.disabled = !!rocket || !text.value.trim(); } } }), go = el('button', { type: 'button', class: 'btn', id: 'fire', disabled: true, on: { click: launch } }, m.button);
  const tabs = el('div', { class: 'chips', role: 'group', 'aria-label': 'وش بتكتبين' }, m.kinds.map((k, i) => el('button', { type: 'button', 'aria-pressed': String(!i), on: { click: () => { kind = i; [...tabs.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); out.textContent = k.ask; text.placeholder = k.hint; } } }, k.name)));
  box.append(until, tabs, out, c, text, go, el('p', { class: 'small' }, m.note)); const stop = countdown(until, intro); let b = board(c, 260);
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 3, k: i }));
  function launch() { if (rocket || !text.value.trim()) return; text.value = ''; text.blur(); go.disabled = true; ding(3); out.textContent = ''; rocket = { x: b.w / 2 + (Math.random() - 0.5) * b.w * 0.16, y: b.h, top: b.h * 0.42, c: W.colors[sent % 4] }; if (still) burst(); }
  function burst() { const r = rocket; rocket = null; for (let i = 0; i < 110; i++) { const [px, py] = SHAPES[W.shape](i / 110), k = 1.18 * (0.97 + Math.random() * 0.06); bits.push({ x: r.x, y: r.top, vx: px * k, vy: py * k, a: 1, s: 5 + Math.random() * 5, c: i % 5 ? r.c : '#fff3d0' }); } const k = m.kinds[kind]; out.textContent = k.say[sent++ % k.say.length]; pop(out); cheer(); go.disabled = !text.value.trim(); if (still) draw(1000); }
  function draw(ms) {
    if (!alive) return; const dt = Math.min(0.04, (ms - (old || ms)) / 1000), { x, w, h } = b, t = ms / 1000; old = ms; x.clearRect(0, 0, w, h); const dot = (px, py, s, col, a) => { x.globalAlpha = Math.max(0, a); x.drawImage(glow(col), px - s, py - s, s * 2, s * 2); };
    for (const s of stars) dot(s.x * w, s.y * h, s.s, '#ffffff', 0.5 + 0.4 * Math.sin(t * 1.6 + s.k)); if (rocket) { rocket.y -= (h - rocket.top) * dt / 0.95; for (let i = 0; i < 7; i++) dot(rocket.x + Math.sin(i + t * 20) * 1.5, rocket.y + i * 9, 9 - i, '#ffcf6b', 1 - i / 8); if (rocket.y <= rocket.top) burst(); }
    for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i], drag = Math.exp(-dt * 1.1); p.x += p.vx * dt * 1.2; p.y += p.vy * dt * 1.2; p.vx *= drag; p.vy = p.vy * drag + 3 * dt; p.a -= dt * 0.33; if (p.a <= 0) { bits.splice(i, 1); continue; } dot(p.x, p.y, p.s, p.c, Math.min(1, p.a * 1.6)); } x.globalAlpha = 1; if (!still) requestAnimationFrame(draw);
  }
  draw(0); const fit = () => { b = board(c, 260); if (still) draw(0); }; addEventListener('resize', fit); return () => { alive = false; stop(); removeEventListener('resize', fit); };
}

function surprise(box, { gift: { surprise: s } }) { box.append(el('img', { class: 'sunrise', src: 'walk/dawn.jpg', alt: s.alt }), el('article', { class: 'paper' }, lines(s.body), el('p', { class: 'sign' }, s.sign))); }
export const rooms = { letter, hundred, calendar, games, night, wish, surprise };
