// Small tools that all the rooms use.
export const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'class') n.className = v; else if (k === 'on') for (const [e, f] of Object.entries(v)) n.addEventListener(e, f); else if (k === 'css') for (const [a, b] of Object.entries(v)) n.style.setProperty(a, b); else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v); } n.append(...kids.flat().filter((x) => x !== null && x !== undefined)); return n; };
const KEY = 'simo_v1';
let data = {}; try { data = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private mode */ }
export const load = (name, base) => (typeof data[name] === typeof base && Array.isArray(data[name]) === Array.isArray(base) ? data[name] : base);
export const save = (name, value) => { data[name] = value; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* not essential */ } };
export const ar = (n) => String(n);
export const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
/** Makes a canvas sharp on each screen. "draw" gets the size in CSS pixels. */
export function board(canvas, height) { const k = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth || 340, h = height ?? canvas.clientHeight; canvas.width = w * k; canvas.height = h * k; canvas.style.height = `${h}px`; const x = canvas.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); return { x, w, h }; }
// The glass balls hold a small photograph of the sunset at the pyramids, upside down, like real glass does.
const raw = {}; let asked = null;
const picture = (n) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { raw[n] = im; ok(); }; im.onerror = () => no(new Error(n)); im.src = `real/${n}`; });
export const ready = () => (asked ??= Promise.all(['inside.jpg'].map(picture)).catch((e) => { asked = null; throw e; }));
const made = new Map();
const mix = (hex, a) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;
function paint(color, n) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), m = n / 2, r = n * 0.43; x.imageSmoothingQuality = 'high';
  x.save(); x.beginPath(); x.arc(m, m, r, 0, 7); x.clip(); x.translate(m, m); x.scale(-1, -1); x.drawImage(raw['inside.jpg'], -r, -r, r * 2, r * 2); x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'color'; x.fillStyle = color; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'soft-light'; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'source-over'; x.fillStyle = mix(color, 0.42); x.fillRect(0, 0, n, n);
  let g = x.createRadialGradient(m, m * 1.25, r * 0.1, m, m, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(0.8, mix(shadeHex(color, -0.45), 0.25)); g.addColorStop(1, mix(shadeHex(color, -0.6), 0.85)); x.fillStyle = g; x.fillRect(0, 0, n, n);
  g = x.createLinearGradient(0, n * 0.08, 0, n * 0.4); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(m * 0.86, n * 0.22, r * 0.5, r * 0.24, -0.35, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(m * 1.34, n * 0.74, r * 0.1, r * 0.06, -0.7, 0, 7); x.fill(); x.restore();
  x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = n * 0.012; x.beginPath(); x.arc(m, m, r * 0.985, 0, 7); x.stroke(); return c;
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
/** Her films and pictures are locked files. The password opens the gift, the gift has their key, and they open here only. */
let box = null; const opened = new Map();
export const unlockOwn = (own) => { box = own; };
export function own(name) {
  if (!opened.has(name)) opened.set(name, (async () => { const [file, type] = box.files[name], r = await fetch(`m/${file}`); if (!r.ok) throw new Error(name); const d = await r.arrayBuffer(), key = await crypto.subtle.importKey('raw', Uint8Array.from(atob(box.key), (c) => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']); return URL.createObjectURL(new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, key, d.slice(12))], { type })); })().catch((e) => { opened.delete(name); throw e; }));
  return opened.get(name);
}
/** An image element of hers. */
export const face = (name, props = {}) => { const im = el('img', { alt: 'نجمة الليلة', ...props }); own(name).then((u) => { im.src = u; }).catch(() => { im.alt = 'الصورة ما وصلت'; }); return im; };
export const pop = (n) => { n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); };
/** The real time that is left until 2027, on the clock of her phone. Returns a function that stops it. */
export function countdown(box, words) {
  const goal = new Date(2027, 0, 1).getTime(), cells = ['يوم', 'ساعة', 'دقيقة', 'ثانية'].map((t) => { const b = el('b', {}, '0'); return [b, el('span', {}, b, t)]; }), row = el('div', { class: 'left', role: 'timer' }, cells.map((c) => c[1])), head = el('p', { class: 'left-head' }, words.count); box.append(head, row); let timer = 0;
  const tick = () => { const s = Math.ceil((goal - Date.now()) / 1000); if (s <= 0) { row.remove(); head.textContent = words.new; clearInterval(timer); return; } [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => { cells[i][0].textContent = String(v).padStart(2, '0'); }); };
  timer = setInterval(tick, 1000); tick(); return () => clearInterval(timer);
}
