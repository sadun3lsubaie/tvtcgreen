// One hundred lines, one at each touch. They are drops of dew on a leaf.
import { el, load, save, shuffle, pop, glow, picture, fill } from './kit.js';
const ALL = 100, noise = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }, ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

/** Points that make her name. */
function spell(name, w, h, count) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d', { willReadFrequently: true }); let px = h; y.textAlign = 'center'; y.textBaseline = 'middle'; do { y.font = `700 ${px}px Messiri, sans-serif`; px *= 0.94; } while (y.measureText(name).width > w * 0.84); y.fillText(name, w / 2, h / 2);
  const d = y.getImageData(0, 0, w, h).data, on = []; for (let j = 1; j < h - 1; j += 2) for (let i = 1; i < w - 1; i += 2) if (d[(j * w + i) * 4 + 3] > 120) on.push([i, j]); if (!on.length) return { list: [], font: y.font };
  const list = [on[0]], far = on.map((p) => (p[0] - on[0][0]) ** 2 + (p[1] - on[0][1]) ** 2); while (list.length < count) { let k = 0; far.forEach((v, i) => { if (v > far[k]) k = i; }); const q = on[k]; list.push(q); on.forEach((p, i) => { far[i] = Math.min(far[i], (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2); }); } return { list, font: y.font };
}

/** One drop of water: it shows the leaf upside down, a dark edge above and the light below. */
function drip(im, warm) {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), m = n / 2, r = n * 0.44; x.fillStyle = 'rgba(0,20,14,.5)'; x.beginPath(); x.ellipse(m + 3, m + 7, r, r * 0.97, 0, 0, 7); x.filter = 'blur(3px)'; x.fill(); x.filter = 'none'; x.save(); x.beginPath(); x.ellipse(m, m, r, r * 0.95, 0, 0, 7); x.clip(); x.translate(m, m); x.rotate(Math.PI); x.drawImage(im, im.width * 0.2, im.height * 0.2, im.width * 0.6, im.width * 0.6, -r, -r, r * 2, r * 2); x.rotate(-Math.PI); x.translate(-m, -m);
  let g = x.createRadialGradient(m + r * 0.3, m + r * 0.45, 0, m, m, r * 1.05); g.addColorStop(0, warm ? 'rgba(255,236,186,.95)' : 'rgba(214,255,240,.7)'); g.addColorStop(0.55, warm ? 'rgba(255,214,140,.35)' : 'rgba(140,230,200,.15)'); g.addColorStop(1, 'rgba(0,30,22,.62)'); x.fillStyle = g; x.fillRect(0, 0, n, n); x.fillStyle = 'rgba(255,255,255,.96)'; x.beginPath(); x.ellipse(m - r * 0.36, m - r * 0.42, r * 0.22, r * 0.13, -0.7, 0, 7); x.fill(); x.restore(); return c;
}
/** She touches a drop, it grows and takes the light. When all of them shine, they run together and write her name. */
const LEAF = {
  picture: 'walk/lotus.jpg', high: 1.24,
  build(s) { s.at = Array.from({ length: ALL }, (_, i) => [((i % 10) + 0.5 + (noise(i) - 0.5) * 0.62) * s.W / 10, (Math.floor(i / 10) + 0.5 + (noise(i + 200) - 0.5) * 0.62) * s.H / 10]); const box = Math.round(s.W * 0.62); const word = spell(s.name, Math.round(s.W), box, ALL); s.font = word.font; s.word = word.list.map(([a, b]) => [a, b + (s.H - box) / 2]); s.drips = null; },
  draw(s, x, t) {
    s.drips ??= [drip(s.im, false), drip(s.im, true)]; fill(x, s.im, s.W, s.H, 0.5); const m = ease(s.finish); if (m) { x.fillStyle = `rgba(2,26,20,${0.5 * m})`; x.fillRect(0, 0, s.W, s.H); x.save(); x.globalAlpha = m * 0.55; x.font = s.font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ffe0a0'; x.shadowBlur = 24; x.fillStyle = '#ffeec2'; x.fillText(s.name, s.W / 2, s.H / 2); x.restore(); }
    for (let i = 0; i < ALL; i++) { const on = s.has.has(i), w = s.word[i] ?? s.at[i], sway = s.still ? 0 : Math.sin(t * 1.2 + i) * 0.6, px = s.at[i][0] + (w[0] - s.at[i][0]) * m + sway, py = s.at[i][1] + (w[1] - s.at[i][1]) * m - Math.sin(m * Math.PI) * 26 * noise(i + 7), k = i === s.last ? s.light : 0, r = on ? s.W * (0.034 + noise(i + 40) * 0.012 + k * 0.03) * (1 - m * 0.3) : s.W * (0.015 + noise(i + 40) * 0.008); if (on) { x.globalAlpha = 0.5 + 0.2 * Math.sin(t * 2 + i); x.drawImage(glow('#ffe0a0'), px - r * 2, py - r * 2, r * 4, r * 4); } x.globalAlpha = on ? 1 : 0.85; x.drawImage(s.drips[on ? 1 : 0], px - r, py - r, r * 2, r * 2); }
    if (s.last >= 0 && s.light > 0 && !m) { const [px, py] = s.at[s.last]; for (let j = 0; j < 2; j++) { const q = 1 - s.light + j * 0.18; if (q > 1) continue; x.globalAlpha = (1 - q) * 0.8; x.strokeStyle = '#f2fff8'; x.lineWidth = 1.6; x.beginPath(); x.arc(px, py, 12 + q * s.W * 0.15, 0, 7); x.stroke(); } } x.globalAlpha = 1;
  },
  find: (s, px, py, free) => near(free, (i) => s.at[i], px, py),
};
const near = (free, at, px, py) => { let best = -1, far = 48 ** 2; for (const i of free) { const [a, b] = at(i), d = (a - px) ** 2 + (b - py) ** 2; if (d < far) { far = d; best = i; } } return best; };

export function hundred(box, { gift: { hundred: h, name }, still, ding, cheer }) {
  const look = LEAF; let order = load('order', []); if (new Set(order).size !== ALL) { order = shuffle(Array.from({ length: ALL }, (_, i) => i)); save('order', order); }
  let got = load('hundred', []).filter((v, i, a) => v >= 0 && v < ALL && a.indexOf(v) === i), alive = true, x, old = 0; const s = { name, still, im: null, has: new Set(got), last: -1, light: 0, finish: got.length === ALL ? 2 : 0 };
  const which = el('p', { class: 'which' }), text = el('p', { class: 'reason', 'aria-live': 'polite' }, h.start), c = el('canvas', { class: 'hundred', role: 'img' }), one = el('button', { type: 'button', class: 'btn', id: 'one', disabled: true, on: { click: () => { if (got.length === ALL) { restart(); return; } const free = rest(); take(free[Math.floor(Math.random() * free.length)]); } } }), book = el('details', { class: 'book' }, el('summary', {}, ''), el('ol', { class: 'reasons' }));
  box.append(el('div', { class: 'saying' }, which, text), c, el('div', { class: 'row' }, one), book, el('p', { class: 'small' }, h.note)); const rest = () => Array.from({ length: ALL }, (_, i) => i).filter((i) => !s.has.has(i));
  function size() { const k = Math.min(devicePixelRatio || 1, 2); s.W = c.clientWidth; s.H = Math.round(s.W * look.high); c.style.height = `${s.H}px`; c.width = s.W * k; c.height = s.H * k; x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); look.build(s); }
  const draw = (t) => { if (!s.im) return; x.clearRect(0, 0, s.W, s.H); look.draw(s, x, t); };
  function frame(ms) { if (!alive) return; const dt = Math.min(0.05, (ms - (old || ms)) / 1000); old = ms; s.light = Math.max(0, s.light - dt * 1.5); if (got.length === ALL) s.finish = Math.min(2, s.finish + dt * 0.6); draw(ms / 1000); requestAnimationFrame(frame); }
  const show = () => { if (still) { s.light = 0; s.finish = got.length === ALL ? 2 : 0; draw(1); } };
  function tell(k) { which.textContent = `${k + 1} من ${ALL}`; text.textContent = h.lines[order[k]]; pop(text); ding(k % 9); }
  function take(i) { if (!s.im || s.has.has(i)) return; got.push(i); s.has.add(i); save('hundred', got); s.last = i; s.light = 1; tell(got.length - 1); if (got.length === ALL) { cheer(); which.textContent = h.end; } label(); show(); }
  function restart() { got = []; s.has.clear(); s.last = -1; s.finish = 0; save('hundred', got); order = shuffle(order); save('order', order); which.textContent = ''; text.textContent = h.start; size(); label(); show(); }
  function label() { const n = got.length; one.textContent = n === ALL ? h.restart : n ? h.more : h.first; book.hidden = !n; book.firstChild.textContent = `اقري كل اللي طلع (${n})`; c.setAttribute('aria-label', `${h.what}. طلع ${n} من ${ALL}.`); if (book.open) list(); }
  const list = () => book.lastChild.replaceChildren(...got.map((_, k) => el('li', {}, h.lines[order[k]]))); book.addEventListener('toggle', () => book.open && list());
  c.addEventListener('click', (e) => { const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; const i = look.find(s, px, py, rest()); if (i >= 0) take(i); });
  label(); if (got.length) which.textContent = got.length === ALL ? h.end : h.back;
  Promise.all([picture(look.picture), document.fonts.load('700 60px Messiri', name)]).then(([im]) => { if (!alive) return; size(); s.im = im; one.disabled = false; if (still) draw(1); else requestAnimationFrame(frame); }).catch(() => { text.textContent = 'الصورة ما وصلت. تأكدي من النت، وارجعي ادخلي.'; });
  const fit = () => { if (s.im && c.clientWidth !== s.W) { size(); if (still) draw(1); } }; addEventListener('resize', fit); return () => { alive = false; removeEventListener('resize', fit); };
}
