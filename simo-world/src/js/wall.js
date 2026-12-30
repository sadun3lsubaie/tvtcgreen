// The wall: 100 old stones in front of her picture. Each stone that falls says one reason, and shows more of her.
import { el, load, save, shuffle, own, pop } from './kit.js';
const N = 10, ALL = 100;

export function wall(box, { gift: { wall: w }, still, ding, cheer }) {
  let order = load('order', []); if (new Set(order).size !== ALL) { order = shuffle(Array.from({ length: ALL }, (_, i) => i)); save('order', order); }
  let gone = load('wall', []).filter((v, i, a) => v >= 0 && v < ALL && a.indexOf(v) === i), alive = true, face = null, stone = null, x, W, H, falling = [], lit = -1, running = false, old = 0, light = 0;
  const which = el('p', { class: 'which' }), text = el('p', { class: 'reason', 'aria-live': 'polite' }, w.start), c = el('canvas', { class: 'stones', role: 'img' }), one = el('button', { type: 'button', class: 'btn', id: 'one', disabled: true, on: { click: () => { if (gone.length === ALL) { rebuild(); return; } const free = Array.from({ length: ALL }, (_, i) => i).filter((i) => !gone.includes(i)); take(free[Math.floor(Math.random() * free.length)]); } } }), book = el('details', { class: 'book' }, el('summary', {}, ''), el('ol', { class: 'reasons' }));
  box.append(el('div', { class: 'saying' }, which, text), c, el('div', { class: 'row' }, one), book, el('p', { class: 'small' }, w.note));
  function size() { const k = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = Math.round(W * 1.26); c.style.height = `${H}px`; c.width = W * k; c.height = H * k; x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); }
  const cell = (i) => { const row = Math.floor(i / N); return [(i % N) * W / N, row * H / N, W / N, H / N]; };
  function block(i, px, py, bw, bh) { const s = stone.width / N, sx = (i % N) * s, sy = Math.floor(i / N) * s; x.drawImage(stone, sx, sy, s, s, px, py, bw, bh); x.fillStyle = `rgba(120,62,20,${0.2 + ((i * 37) % 11) / 60})`; x.fillRect(px, py, bw, bh); x.fillStyle = 'rgba(255,236,200,.34)'; x.fillRect(px, py, bw, 1.6); x.fillRect(px, py, 1.6, bh); x.fillStyle = 'rgba(30,10,4,.55)'; x.fillRect(px, py + bh - 1.8, bw, 1.8); x.fillRect(px + bw - 1.8, py, 1.8, bh); }
  function draw() {
    x.clearRect(0, 0, W, H); if (!face || !stone) return; const z = Math.max(W / face.width, H / face.height); x.drawImage(face, (W - face.width * z) / 2, 0, face.width * z, face.height * z); const out = new Set(gone);
    for (let i = 0; i < ALL; i++) if (!out.has(i)) block(i, ...cell(i)); if (lit >= 0 && out.has(lit) && gone.length < ALL) { const [px, py, bw, bh] = cell(lit); x.globalAlpha = 0.5 + light * 0.5; x.strokeStyle = '#ffd27a'; x.lineWidth = 2; x.strokeRect(px + 1, py + 1, bw - 2, bh - 2); x.globalAlpha = 1; }
    for (const f of falling) { x.save(); x.translate(f.x, f.y); x.rotate(f.r); x.scale(f.s, f.s); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 12; block(f.i, -W / N / 2, -H / N / 2, W / N, H / N); x.restore(); }
  }
  function frame(ms) { if (!alive) return; const dt = Math.min(0.04, (ms - (old || ms)) / 1000); old = ms; light = Math.max(0, light - dt); for (const f of falling) { f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.w * dt; f.s += dt * 0.7; } falling = falling.filter((f) => f.y < H + 90); draw(); running = falling.length > 0 || light > 0; if (running) requestAnimationFrame(frame); }
  const wake = () => { light = 1; if (still) { falling = []; light = 0; draw(); } else if (!running) { running = true; old = 0; requestAnimationFrame(frame); } };
  function tell(k) { lit = gone[k]; which.textContent = `السبب ${k + 1} من ${ALL}`; text.textContent = w.reasons[order[k]]; pop(text); ding(k % 9); }
  function take(i) { if (!stone || gone.includes(i)) return; gone.push(i); save('wall', gone); const [px, py, bw, bh] = cell(i); falling.push({ i, x: px + bw / 2, y: py + bh / 2, vx: (Math.random() - 0.5) * 170, vy: -230, r: 0, w: (Math.random() - 0.5) * 9, s: 1.12 }); tell(gone.length - 1); if (gone.length === ALL) { cheer(); which.textContent = w.end; } label(); wake(); }
  function rebuild() { gone = []; lit = -1; save('wall', gone); order = shuffle(order); save('order', order); which.textContent = ''; text.textContent = w.start; label(); wake(); }
  function label() { const n = gone.length; one.textContent = n === ALL ? 'ابني الجدار من جديد' : n ? 'شيلي حجر ثاني' : 'شيلي حجر'; book.hidden = !n; book.firstChild.textContent = `اقري كل اللي طلع (${n})`; c.setAttribute('aria-label', n === ALL ? 'صورة نجمة الليلة كاملة' : `جدار حجر وراه صورة. باقي ${ALL - n} حجر.`); if (book.open) list(); }
  const list = () => book.lastChild.replaceChildren(...gone.map((_, k) => el('li', {}, w.reasons[order[k]]))); book.addEventListener('toggle', () => book.open && list());
  c.addEventListener('click', (e) => { const r = c.getBoundingClientRect(), i = Math.floor((e.clientY - r.top) / r.height * N) * N + Math.floor((e.clientX - r.left) / r.width * N); if (i < 0 || i >= ALL) return; const k = gone.indexOf(i); if (k >= 0) { tell(k); wake(); } else take(i); });
  size(); label(); if (gone.length) which.textContent = gone.length === ALL ? w.end : w.back;
  const get = (src) => { const im = new Image(); im.src = src; return im.decode().then(() => im); }; Promise.all([own('p2').then(get), get('real/wall.jpg')]).then(([a, b]) => { if (!alive) return; face = a; stone = b; one.disabled = false; draw(); }).catch(() => { text.textContent = 'الجدار ما وصل. تأكدي من النت، وارجعي ادخلي.'; });
  const fit = () => { if (c.clientWidth === W) return; size(); draw(); }; addEventListener('resize', fit); return () => { alive = false; removeEventListener('resize', fit); };
}
