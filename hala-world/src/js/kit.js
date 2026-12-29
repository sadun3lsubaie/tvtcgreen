// Small tools that all the rooms use.
export const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'class') n.className = v; else if (k === 'on') for (const [e, f] of Object.entries(v)) n.addEventListener(e, f); else if (k === 'css') for (const [a, b] of Object.entries(v)) n.style.setProperty(a, b); else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v); } n.append(...kids.flat().filter((x) => x !== null && x !== undefined)); return n; };
const KEY = 'garden_v1';
let data = {}; try { data = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private mode */ }
export const load = (name, base) => (typeof data[name] === typeof base && Array.isArray(data[name]) === Array.isArray(base) ? data[name] : base);
export const save = (name, value) => { data[name] = value; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* not essential */ } };
export const ar = (n) => String(n);
export const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
/** Makes a canvas sharp on each screen. "draw" gets the size in CSS pixels. */
export function board(canvas, height) { const k = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth || 340, h = height ?? canvas.clientHeight; canvas.width = w * k; canvas.height = h * k; canvas.style.height = `${h}px`; const x = canvas.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); return { x, w, h }; }
// The roses are real. They come from photographs, and "tint" gives them each colour.
const raw = {}; let asked = null;
const picture = (n) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { raw[n] = im; ok(); }; im.onerror = () => no(new Error(n)); im.src = `real/${n}.webp`; });
export const ready = () => (asked ??= Promise.all(['rose1', 'rose3', 'petal', 'wing'].map(picture)).catch((e) => { asked = null; throw e; }));
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, made = new Map();
function dye(im, w, h, color) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h), p = d.data, mid = rgb(color); let sum = 0, n = 0;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200) { sum += p[i] * 0.4 + p[i + 1] * 0.5 + p[i + 2] * 0.1; n++; } const mean = sum / (n || 1);
  for (let i = 0; i < p.length; i += 4) { const l = (p[i] * 0.4 + p[i + 1] * 0.5 + p[i + 2] * 0.1) / mean, low = Math.pow(Math.min(1, l), 1.35), up = Math.min(0.8, Math.max(0, l - 1) * 1.7); for (let k = 0; k < 3; k++) { const v = mid[k] * (0.12 + 0.88 * (k ? low : Math.sqrt(low))); p[i + k] = v + (255 - v) * up; } }
  x.putImageData(d, 0, 0); return c;
}
/** A real rose in a colour, as a canvas. Pale and pink roses use one flower, and the others use a second one. */
export function tint(color, px = 160) { const size = px <= 64 ? 64 : px <= 180 ? 180 : px <= 380 ? 380 : 740, k = color + size; if (!made.has(k)) { const [r, g, b] = rgb(color), im = raw[g > 200 && b > 190 || (r > 225 && b > 130 && b < 215 && g < 200) ? 'rose1' : 'rose3']; made.set(k, dye(im, size, size, color)); } return made.get(k); }
export function petal(color) { const k = `petal${color}`; if (!made.has(k)) made.set(k, dye(raw.petal, 100, Math.round(100 * raw.petal.height / raw.petal.width), color)); return made.get(k); }
export const wing = () => raw.wing;
/** Draws a rose. "open" goes from 0 to 1. */
export function rose(x, cx, cy, r, color, open = 1) { const s = r * 1.18 * (0.35 + 0.65 * open), k = x.getTransform?.().a ?? 1; if (s > 0.3) x.drawImage(tint(color, s * 2 * k), cx - s, cy - s, s * 2, s * 2); }
/** A picture of one rose, for buttons. */
const pictures = new Map();
export function rosePicture(color, px = 120) { const k = color + px; if (!pictures.has(k)) { const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(tint(color, px), 0, 0, px, px); pictures.set(k, c.toDataURL()); } return pictures.get(k); }
