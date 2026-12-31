// The rooms of the world. Each room gets an empty box, and can return a function that stops it.
import { el, pop, age, board, glow } from './kit.js';
import { hundred } from './hundred.js';
import { calendar } from './calendar.js';
import { games } from './games.js';
import { night } from './night.js';
import W from './world.js';

const lines = (list) => list.map((t) => el('p', {}, t));

function letter(box, { gift: { letter: l }, still, ding }) {
  const paper = el('article', { class: 'paper', hidden: true }, el('h3', {}, l.to), lines(l.body), el('p', { class: 'sign' }, l.sign));
  const seal = el('button', { type: 'button', class: 'shell', id: 'seal', 'aria-label': 'المسي اللؤلؤة، وتطلع الرسالة', on: { click: () => { seal.classList.add('open'); ding(2); setTimeout(() => { seal.hidden = true; paper.hidden = false; if (!still) [...paper.children].forEach((n, i) => n.style.setProperty('animation-delay', `${0.15 + i * 0.28}s`)); }, still ? 0 : 900); } } }, el('img', { src: 'walk/shell.jpg', alt: '' }), el('i'), el('span', {}, 'المسي اللؤلؤة'));
  box.append(seal, paper);
}

// The lights make a flower. The function gives a point for "u" from 0 to 1, about 170 wide.
const flower = (u) => { const a = u * 6.2832, r = 86 * (0.32 + 0.68 * Math.abs(Math.cos(2.5 * a))); return [r * Math.sin(a), -r * Math.cos(a)]; };

/** She writes a wish. A balloon takes it up to the dawn, and it becomes a flower of light. The words stay in this box only, and then they are gone. */
function wish(box, { gift: { wish: m, intro }, still, ding, cheer }) {
  let kind = 0, alive = true, rocket = null, old = 0, sent = 0; const until = el('div', { class: 'until' }), c = el('canvas', { class: 'sky', role: 'img', 'aria-label': 'سما الفجر ومنطاد' }), out = el('p', { class: 'say', 'aria-live': 'polite' }, m.kinds[0].ask), bits = [];
  const text = el('textarea', { id: 'wish', maxLength: 90, rows: 2, 'aria-label': 'اكتبي هنا', placeholder: m.kinds[0].hint, on: { input: () => { go.disabled = !!rocket || !text.value.trim(); } } }), go = el('button', { type: 'button', class: 'btn', id: 'fire', disabled: true, on: { click: launch } }, m.button);
  const tabs = el('div', { class: 'chips', role: 'group', 'aria-label': 'وش بتكتبين' }, m.kinds.map((k, i) => el('button', { type: 'button', 'aria-pressed': String(!i), on: { click: () => { kind = i; [...tabs.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); out.textContent = k.ask; text.placeholder = k.hint; } } }, k.name)));
  box.append(until, tabs, out, c, text, go, el('p', { class: 'small' }, m.note)); const stop = age(until, intro); let b = board(c, 260);
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 3, k: i }));
  function launch() { if (rocket || !text.value.trim()) return; text.value = ''; text.blur(); go.disabled = true; ding(3); out.textContent = ''; rocket = { x: b.w / 2, y: b.h * 1.08, top: b.h * 0.42, c: W.colors[sent % 4] }; if (still) burst(); }
  function burst() { const r = rocket; rocket = null; for (let i = 0; i < 110; i++) { const [px, py] = flower(i / 110), k = 1.18 * (0.97 + Math.random() * 0.06); bits.push({ x: r.x, y: r.top, vx: px * k, vy: py * k, a: 1, s: 5 + Math.random() * 5, c: i % 5 ? r.c : '#fff3d0' }); } const k = m.kinds[kind]; out.textContent = k.say[sent++ % k.say.length]; pop(out); cheer(); go.disabled = !text.value.trim(); if (still) draw(1000); }
  function draw(ms) {
    if (!alive) return; const dt = Math.min(0.04, (ms - (old || ms)) / 1000), { x, w, h } = b, t = ms / 1000; old = ms; x.clearRect(0, 0, w, h); const dot = (px, py, s, col, a) => { x.globalAlpha = Math.max(0, a); x.drawImage(glow(col), px - s, py - s, s * 2, s * 2); };
    for (const s of stars) dot(s.x * w, s.y * h, s.s, '#ffffff', 0.5 + 0.4 * Math.sin(t * 1.6 + s.k)); const hills = (y, k, c) => { x.globalAlpha = 1; x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, y + Math.sin(i * 0.013 * k + k) * 13 + Math.sin(i * 0.031 + k * 3) * 5); x.lineTo(w, h); x.fill(); }; hills(h * 0.86, 1, '#4a2a4c'); hills(h * 0.93, 1.7, '#2a1734');
    if (rocket) { const far = Math.max(0, (rocket.y - rocket.top) / (h - rocket.top)); rocket.y -= (h - rocket.top) * dt / 2.1; const s = 20 + far * 20, px = rocket.x + Math.sin(t * 1.4) * 7, py = rocket.y; dot(px, py + s * 0.5, s * 2, '#ffb347', 0.6); x.globalAlpha = 1; x.save(); x.translate(px, py); const hull = new Path2D(`M0 ${-s}C${s * 1.15} ${-s} ${s * 1.1} ${s * 0.35} ${s * 0.26} ${s}L${-s * 0.26} ${s}C${-s * 1.1} ${s * 0.35} ${-s * 1.15} ${-s} 0 ${-s}Z`); x.clip(hull); ['#ff7fae', '#ffe3a8', '#ff9f7a', '#ffe3a8', '#ff7fae'].forEach((c, i) => { x.fillStyle = c; x.fillRect(-s + i * s * 0.4, -s, s * 0.41, s * 2); }); const g = x.createRadialGradient(-s * 0.35, -s * 0.45, 0, 0, 0, s * 1.3); g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(90,20,60,.45)'); x.fillStyle = g; x.fillRect(-s, -s, s * 2, s * 2); x.restore(); x.strokeStyle = '#ffe9c8'; x.lineWidth = 1; x.beginPath(); for (const k of [-1, 1]) { x.moveTo(px + k * s * 0.22, py + s); x.lineTo(px + k * s * 0.16, py + s * 1.36); } x.stroke(); x.fillStyle = '#a86a34'; x.fillRect(px - s * 0.18, py + s * 1.34, s * 0.36, s * 0.26); if (rocket.y <= rocket.top) burst(); }
    for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i], drag = Math.exp(-dt * 1.1); p.x += p.vx * dt * 1.2; p.y += p.vy * dt * 1.2; p.vx *= drag; p.vy = p.vy * drag + 3 * dt; p.a -= dt * 0.33; if (p.a <= 0) { bits.splice(i, 1); continue; } dot(p.x, p.y, p.s, p.c, Math.min(1, p.a * 1.6)); } x.globalAlpha = 1; if (!still) requestAnimationFrame(draw);
  }
  draw(0); const fit = () => { b = board(c, 260); if (still) draw(0); }; addEventListener('resize', fit); return () => { alive = false; stop(); removeEventListener('resize', fit); };
}

function surprise(box, { gift: { surprise: s } }) { box.append(el('img', { class: 'sunrise', src: 'walk/dawn.jpg', alt: s.alt }), el('article', { class: 'paper' }, lines(s.body), el('p', { class: 'sign' }, s.sign))); }
export const rooms = { letter, hundred, calendar, games, night, wish, surprise };
