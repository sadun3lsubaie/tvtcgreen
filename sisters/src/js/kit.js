// Small tools that all the rooms use.
import W from './world.js';
export const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'class') n.className = v; else if (k === 'on') for (const [e, f] of Object.entries(v)) n.addEventListener(e, f); else if (k === 'css') for (const [a, b] of Object.entries(v)) n.style.setProperty(a, b); else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v); } n.append(...kids.flat().filter((x) => x !== null && x !== undefined)); return n; };
const KEY = W.store;
let data = {}; try { data = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private mode */ }
export const load = (name, base) => (typeof data[name] === typeof base && Array.isArray(data[name]) === Array.isArray(base) ? data[name] : base);
export const save = (name, value) => { data[name] = value; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* not essential */ } };
export const ar = (n) => String(n);
export const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
/** Makes a canvas sharp on each screen. "draw" gets the size in CSS pixels. */
export function board(canvas, height) { const k = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth || 340, h = height ?? canvas.clientHeight; canvas.width = w * k; canvas.height = h * k; canvas.style.height = `${h}px`; const x = canvas.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); return { x, w, h }; }
export const ready = () => Promise.resolve();
const made = new Map();
const mix = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;
/** A pearl or a lamp of glass, from light only. */
function paint(color, n) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), m = n / 2, r = n * 0.43, pearl = W.ball === 'pearl'; x.save(); x.beginPath(); x.arc(m, m, r, 0, 7); x.clip(); x.fillStyle = color; x.fillRect(0, 0, n, n);
  let g = x.createRadialGradient(m * 0.72, m * 0.64, r * 0.05, m, m, r * 1.05); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(pearl ? 0.3 : 0.18, 'rgba(255,255,255,.4)'); g.addColorStop(0.6, mix(shadeHex(color, -0.12), 0.2)); g.addColorStop(1, mix(shadeHex(color, -0.62), 0.9)); x.fillStyle = g; x.fillRect(0, 0, n, n);
  g = x.createRadialGradient(m * 1.3, m * 1.42, 0, m * 1.3, m * 1.42, r * 0.7); g.addColorStop(0, pearl ? 'rgba(255,226,236,.55)' : 'rgba(255,240,200,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n);
  x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(m * 0.7, m * 0.6, r * 0.2, r * 0.13, -0.6, 0, 7); x.fill(); x.restore(); return c;
}
function shadeHex(hex, k) { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(v * (1 + k)).toString(16).padStart(2, '0'); return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`; }
/** A glass ball in a colour, as a canvas. */
export function tint(color, px = 160) { const size = px <= 64 ? 64 : px <= 180 ? 180 : 400, k = color + size; if (!made.has(k)) made.set(k, paint(color, size)); return made.get(k); }
/** Draws a glass ball. "r" is its radius. */
export function drop(x, cx, cy, r, color) { const s = r * 1.16, k = x.getTransform?.().a ?? 1; if (s > 0.3) x.drawImage(tint(color, s * 2 * Math.abs(k)), cx - s, cy - s, s * 2, s * 2); }
/** A picture of one glass ball, for buttons. */
const pictures = new Map();
export function dropPicture(color, px = 120) { const k = color + px; if (!pictures.has(k)) { const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(tint(color, 400), 0, 0, px, px); pictures.set(k, c.toDataURL()); } return pictures.get(k); }
/** A soft light, for stars and for the gold in the air. */
export function glow(color) { const k = `glow${color}`; if (!made.has(k)) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(0.14, mix(color, 0.95)); g.addColorStop(0.4, mix(color, 0.28)); g.addColorStop(1, mix(color, 0)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); made.set(k, c); } return made.get(k); }
/** Breaks a sentence into lines for a picture. */
export function wrap(x, text, width) { const rows = ['']; for (const word of text.split(' ')) { const t = `${rows.at(-1)} ${word}`.trim(); if (x.measureText(t).width > width && rows.at(-1)) rows.push(word); else rows[rows.length - 1] = t; } return rows; }
/** Gives her the finished picture. Nothing goes out before she asks. */
export function keeper(out, note) {
  let file = null;
  return { set(canvas) { const url = canvas.toDataURL('image/jpeg', 0.9), bin = atob(url.split(',')[1]); out.src = url; file = new File([Uint8Array.from(bin, (q) => q.charCodeAt(0))], 'card.jpg', { type: 'image/jpeg' }); note.textContent = 'أو اضغطي مطوّل على البطاقة واحفظيها.'; },
    async keep() { if (!file) return; if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') note.textContent = 'اضغطي مطوّل على البطاقة واحفظيها.'; } } else el('a', { href: out.src, download: 'card.jpg' }).click(); } };
}
export const pop = (n) => { n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); };
/** The real time that is left until 2027, on the clock of her phone. Returns a function that stops it. */
export function countdown(box, words) {
  const goal = new Date(2027, 0, 1).getTime(), cells = ['يوم', 'ساعة', 'دقيقة', 'ثانية'].map((t) => { const b = el('b', {}, '0'); return [b, el('span', {}, b, t)]; }), row = el('div', { class: 'left', role: 'timer' }, cells.map((c) => c[1])), head = el('p', { class: 'left-head' }, words.count); box.append(head, row); let timer = 0;
  const tick = () => { const s = Math.ceil((goal - Date.now()) / 1000); if (s <= 0) { row.remove(); head.textContent = words.new; clearInterval(timer); return; } [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => { cells[i][0].textContent = String(v).padStart(2, '0'); }); };
  timer = setInterval(tick, 1000); tick(); return () => clearInterval(timer);
}
/** A picture that is ready to draw. */
export const picture = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };
/** Fills a box with a picture, like "cover" in CSS. "at" is the part of the height that stays in view. */
export function fill(x, im, w, h, at = 0.5) { const z = Math.max(w / im.width, h / im.height); x.drawImage(im, (w - im.width * z) / 2, (h - im.height * z) * at, im.width * z, im.height * z); }
