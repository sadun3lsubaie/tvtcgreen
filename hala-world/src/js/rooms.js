// The rooms of the garden, and the last message. Each room gets an empty box, and can return a function that stops it.
import { el, load, save, board, rose, rosePicture, petal, shade } from './kit.js';
import { games } from './games.js';
import { riyadh } from './riyadh.js';

const lines = (list) => list.map((t) => el('p', {}, t));
const say = (text = '') => el('p', { class: 'say', 'aria-live': 'polite' }, text);

function letter(box, { gift: { letter: l }, ding }) {
  const paper = el('article', { class: 'paper', hidden: true }, el('h3', {}, l.to), lines(l.body), el('p', { class: 'sign' }, l.sign));
  const seal = el('button', { type: 'button', class: 'envelope', id: 'seal', on: { click: () => { seal.classList.add('open'); ding(2); setTimeout(() => { seal.hidden = true; paper.hidden = false; }, 700); } } }, el('span', { class: 'flap' }), el('img', { src: rosePicture('#e5304f', 160), alt: '' }), el('span', { class: 'to' }, 'المسي الوردة عشان ينفتح الظرف'));
  box.append(seal, paper);
}

function plant(box, { gift, still, ding }) {
  const kinds = gift.meanings, c = el('canvas', { class: 'bed', role: 'img' }), out = say('اختاري لون، والمسي الشجيرة في أي مكان.'), LIMIT = 40;
  const bush = new Image(); bush.onload = () => draw(); bush.src = 'real/bed.jpg'; let now = 0, list = load('bed', []).filter((p) => kinds[p[2]]), alive = true, moving = false;
  const swatches = el('div', { class: 'swatches', role: 'group', 'aria-label': 'لون الوردة' }, kinds.map((k, i) => el('button', { type: 'button', 'aria-pressed': String(!i), on: { click: (e) => { now = i; [...swatches.children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); out.textContent = `${k.name}: ${k.means}.`; } } }, el('img', { src: rosePicture(k.color, 100), alt: '' }), k.name)));
  const middle = el('button', { type: 'button', class: 'btn', on: { click: () => add(0.08 + Math.random() * 0.84, 0.12 + Math.random() * 0.76) } }, 'ازرعي وحدة'), undo = el('button', { type: 'button', class: 'plain', on: { click: () => { list.pop(); save('bed', list.map((p) => p.slice(0, 3))); draw(); label(); } } }, 'شيلي آخر وردة');
  box.append(out, c, swatches, el('div', { class: 'row' }, middle, undo));
  let b = board(c, 340); const label = () => { undo.disabled = !list.length; c.setAttribute('aria-label', `شجيرة فيها ${list.length} وردة`); };
  function draw() {
    const { x, w, h } = b, z = Math.max(w / bush.width, h / bush.height) || 1; x.fillStyle = '#1d3b22'; x.fillRect(0, 0, w, h); if (bush.width) x.drawImage(bush, (w - bush.width * z) / 2, (h - bush.height * z) / 2, bush.width * z, bush.height * z); let grow = false; const t = performance.now();
    for (const [px, py, k, born] of [...list].sort((p, q) => p[1] - q[1])) {
      const g = born && !still ? Math.min(1, (t - born) / 1500) : 1; if (g < 1) grow = true; const X = px * w, Y = py * h, s = 0.8 + ((px * 97) % 1) * 0.45; x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 14; x.shadowOffsetY = 6; x.translate(X, Y); x.rotate(((px * 53) % 1 - 0.5) * 0.9 - (1 - g) * 1.2); rose(x, 0, 0, 34 * s * g * (2 - g), kinds[k].color, g); x.restore();
    }
    moving = grow; if (grow && alive) requestAnimationFrame(draw);
  }
  function add(px, py) { if (list.length >= LIMIT) { out.textContent = 'الشجيرة مليانة ورد. شيلي وحدة عشان تزرعين غيرها.'; return; } list.push([px, py, now, performance.now()]); save('bed', list.map((p) => p.slice(0, 3))); out.textContent = `${kinds[now].name} انزرعت. ${kinds[now].say}`; ding(list.length); label(); if (!moving) draw(); }
  c.addEventListener('click', (e) => { const r = c.getBoundingClientRect(), y = (e.clientY - r.top) / r.height; add((e.clientX - r.left) / r.width, y); });
  const fit = () => { b = board(c, 340); draw(); }; addEventListener('resize', fit); label(); draw(); return () => { alive = false; removeEventListener('resize', fit); };
}

function petals(box, { gift, still, ding, cheer }) {
  const all = gift.petals, TOTAL = all.length, COLOR = '#f4577e', c = el('canvas', { class: 'big-rose', role: 'img' }), out = say('المسي الوردة، وكل مرة تطيح بتلة.'), count = el('p', { class: 'count' });
  let gone = Math.min(TOTAL, load('petals', 0)), alive = true, falls = [], moving = false;
  const go = el('button', { type: 'button', class: 'btn', id: 'pull', on: { click: pull } }), kept = el('ol', { class: 'reasons' }), book = el('details', { class: 'book' }, el('summary', {}, 'الأسباب اللي فتحتيها'), kept), b0 = () => board(c, Math.min(350, c.clientWidth)); box.append(out, c, count, go, book); let b = b0();
  // A real rose. It gets smaller, and real petals fall from its edge.
  function draw() {
    const { x, w, h } = b, r = Math.min(w, h) * 0.44, left = 1 - gone / TOTAL, t = performance.now(); x.clearRect(0, 0, w, h); if (left > 0) rose(x, w / 2, h / 2 - 6, r * (0.24 + 0.76 * Math.sqrt(left)), COLOR);
    falls = falls.filter((f) => t - f.t < 1900); const im = petal('#f9a9bc'); for (const f of falls) { const k = (t - f.t) / 1900, s = r * 0.23; x.save(); x.globalAlpha = Math.min(1, (1 - k) * 2); x.translate(w / 2 + Math.cos(f.a) * r * 0.75 + Math.sin(k * 7) * 26, h / 2 + Math.sin(f.a) * r * 0.6 + k * k * h * 0.6); x.rotate(f.a - 1.57 + k * 2.6); x.scale(1, 0.76 + 0.24 * Math.cos(k * 8)); x.drawImage(im, -s, -s * im.height / im.width, s * 2, s * 2 * im.height / im.width); x.restore(); }
    moving = falls.length > 0; if (moving && alive) requestAnimationFrame(draw);
  }
  const label = () => { count.textContent = gone ? `السبب ${gone} من ${TOTAL}` : `${TOTAL} سبب`; book.hidden = !gone; if (kept.children.length > gone) kept.replaceChildren(); while (kept.children.length < gone) kept.append(el('li', {}, all[kept.children.length])); go.textContent = gone >= TOTAL ? 'خليها تتفتح من جديد' : 'اسحبي بتلة'; c.setAttribute('aria-label', `وردة باقي فيها ${TOTAL - gone} بتلة`); };
  function pull() {
    if (gone >= TOTAL) { gone = 0; out.textContent = 'رجعت كاملة، ومستعدة لك.'; } else { if (!still) falls.push({ a: gone * 2.4, t: performance.now() }); out.textContent = all[gone]; out.classList.remove('pop'); void out.offsetWidth; out.classList.add('pop'); gone++; if (gone >= TOTAL) { cheer(); box.insertBefore(el('p', { class: 'end' }, gift.petalsEnd), go); } else ding(gone); }
    if (gone < TOTAL) box.querySelector('.end')?.remove(); save('petals', gone); label(); if (!moving) draw();
  }
  c.addEventListener('click', pull); const fit = () => { b = b0(); draw(); }; addEventListener('resize', fit); if (gone) out.textContent = gone >= TOTAL ? gift.petalsEnd : 'كملي من وين ما وقفتي.'; label(); draw(); return () => { alive = false; removeEventListener('resize', fit); };
}

function perfume(box, { gift, still, ding, cheer }) {
  const out = say('اختاري 3 روايح.'), c = el('canvas', { class: 'bottle', role: 'img', 'aria-label': 'زجاجة العطر' }), result = el('div', { class: 'result', hidden: true, 'aria-live': 'polite' }); let chosen = [], level = [], alive = true, mist = [];
  const shelf = el('div', { class: 'shelf', role: 'group', 'aria-label': 'الروايح' }, gift.notes.map((n) => el('button', { type: 'button', 'aria-pressed': 'false', css: { '--tone': n.color }, on: { click: () => toggle(n) } }, el('i'), n.name)));
  const again = el('button', { type: 'button', class: 'btn', hidden: true, on: { click: () => { chosen = []; level = []; done(); out.textContent = 'اختاري 3 روايح.'; } } }, 'اخلطي عطر ثاني'), spray = el('button', { type: 'button', class: 'plain', hidden: true, on: { click: puff } }, 'رشّة'); box.append(out, c, result, shelf, el('div', { class: 'row' }, again, spray));
  let b = board(c, 290);
  function toggle(n) { if (chosen.includes(n)) chosen = chosen.filter((x) => x !== n); else if (chosen.length < 3) { chosen.push(n); ding(chosen.length * 2); } level.length = chosen.length; out.textContent = chosen.length === 3 ? 'انخلط العطر.' : `باقي ${3 - chosen.length === 1 ? 'ريحة وحدة' : `${3 - chosen.length} روايح`}.`; done(); }
  function done() { const full = chosen.length === 3; [...shelf.children].forEach((e, i) => { const on = chosen.includes(gift.notes[i]); e.setAttribute('aria-pressed', String(on)); e.disabled = full && !on; }); result.hidden = again.hidden = spray.hidden = !full; if (full) { const [p, q, r] = chosen; result.replaceChildren(el('h3', {}, `${p.first} ${q.last}`), el('p', {}, `${p.say}، و${q.say}، و${r.say}.`), el('p', {}, gift.perfumeEnd)); cheer(); puff(); result.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); } if (still) draw(0); }
  function puff() { if (still || !chosen.length) return; for (let i = 0; i < 46; i++) mist.push({ a: -0.15 - Math.random() * 0.7, v: 40 + Math.random() * 110, t: performance.now() + Math.random() * 250, c: chosen[i % chosen.length].color, r: 2 + Math.random() * 5 }); ding(3); }
  function draw(ms) {
    const { x, w, h } = b, cx = w / 2, bw = 122, top = 92, bh = 172, L = cx - bw / 2; x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(70,30,60,.1)'; x.beginPath(); x.ellipse(cx, top + bh + 8, 74, 9, 0, 0, 7); x.fill();
    const body = () => { x.beginPath(); x.moveTo(cx - 20, top); x.quadraticCurveTo(L, top + 4, L, top + 48); x.lineTo(L, top + bh - 26); x.quadraticCurveTo(L, top + bh, L + 28, top + bh); x.lineTo(L + bw - 28, top + bh); x.quadraticCurveTo(L + bw, top + bh, L + bw, top + bh - 26); x.lineTo(L + bw, top + 48); x.quadraticCurveTo(L + bw, top + 4, cx + 20, top); x.closePath(); };
    x.save(); body(); x.fillStyle = 'rgba(255,255,255,.75)'; x.fill(); x.clip(); let y = top + bh;
    chosen.forEach((n, i) => { level[i] = still ? 46 : Math.min(46, (level[i] ?? 0) + 1.1); const t = y - level[i], g = x.createLinearGradient(0, t - 8, 0, y); g.addColorStop(0, shade(n.color, 0.3)); g.addColorStop(1, n.color); x.fillStyle = g; x.beginPath(); x.moveTo(L, y + 8); for (let q = 0; q <= bw; q += 6) x.lineTo(L + q, t + Math.sin(q * 0.07 + ms * 0.002 + i * 2) * 3.4); x.lineTo(L + bw, y + 8); x.fill(); y = t; });
    x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(L + 12, top + 40, 9, bh - 70); x.restore(); body(); x.strokeStyle = 'rgba(150,80,120,.45)'; x.lineWidth = 2.5; x.stroke();
    x.fillStyle = '#e9b95c'; x.fillRect(cx - 19, top - 16, 38, 18); rose(x, cx, top - 38, 30, '#f27a9d'); mist = mist.filter((p) => ms - p.t < 1400); for (const p of mist) { const k = Math.max(0, (ms - p.t) / 1400); x.globalAlpha = (1 - k) * 0.6; x.fillStyle = p.c; x.beginPath(); x.arc(cx + 24 + Math.cos(p.a) * p.v * k * 1.3, top - 20 + Math.sin(p.a) * p.v * k, p.r * (1 + k), 0, 7); x.fill(); } x.globalAlpha = 1;
    if (alive && !still) requestAnimationFrame(draw);
  }
  draw(performance.now()); const fit = () => { b = board(c, 290); if (still) draw(0); }; addEventListener('resize', fit); return () => { alive = false; removeEventListener('resize', fit); };
}

function album(box, { gift, still }) {
  const all = gift.photos.map((p, i) => ({ ...p, node: el('figure', {}, el('img', { src: `photos/${String(i + 1).padStart(2, '0')}.jpg`, alt: p.title, loading: i < 2 ? 'eager' : 'lazy', decoding: 'async' }), el('figcaption', {}, el('h3', {}, p.title), el('p', {}, p.text))) })); let list = all;
  const strip = el('div', { class: 'strip', tabIndex: 0, role: 'group', 'aria-label': 'صور المدن' }), cities = ['الكل', ...new Set(all.map((p) => p.city))], chips = el('div', { class: 'chips', role: 'group', 'aria-label': 'اختاري مدينة' }, cities.map((c, i) => el('button', { type: 'button', 'aria-pressed': String(!i), on: { click: () => { [...chips.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); fill(i ? all.filter((p) => p.city === c) : all); } } }, c)));
  const at = () => { const m = strip.getBoundingClientRect(), mid = m.left + m.width / 2; let best = 0, d = 1e9; [...strip.children].forEach((f, i) => { const r = f.getBoundingClientRect(), q = Math.abs(r.left + r.width / 2 - mid); if (q < d) { d = q; best = i; } }); return best; };
  const go = (n) => strip.children[Math.max(0, Math.min(list.length - 1, at() + n))].scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' }), count = el('p', { class: 'count' }), back = el('button', { type: 'button', class: 'plain', on: { click: () => go(-1) } }, 'السابقة'), next = el('button', { type: 'button', class: 'btn', id: 'next-photo', on: { click: () => go(1) } }, 'الصورة التالية');
  const show = () => { const i = at(); count.textContent = `${i + 1} من ${list.length}`; back.disabled = !i; next.disabled = i === list.length - 1; }, fill = (l) => { list = l; strip.replaceChildren(...l.map((p) => p.node)); strip.scrollLeft = 0; show(); };
  strip.addEventListener('scroll', () => requestAnimationFrame(show), { passive: true }); box.append(chips, strip, count, el('div', { class: 'row' }, next, back), el('p', { class: 'small' }, 'الصور من مصورين في موقع Pexels.')); fill(all);
}

function year(box, { gift, still, ding, cheer }) {
  const y = gift.year, target = new Date(2027, 0, 1).getTime(), title = el('h3', {}), nums = ['يوم', 'ساعة', 'دقيقة', 'ثانية'].map((n) => { const b = el('b', {}, '0'); return { b, node: el('span', {}, b, n) }; }), clock = el('div', { class: 'clock', role: 'timer' }, nums.map((n) => n.node)), out = say('المسي برعم.'), opened = new Set(load('months', []));
  const tick = () => { const left = Math.max(0, Math.ceil((target - Date.now()) / 1000)); title.textContent = left ? y.before : y.after; clock.hidden = !left; [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].forEach((v, i) => { nums[i].b.textContent = String(v).padStart(i ? 2 : 1, '0'); }); };
  const end = el('p', { class: 'end', hidden: opened.size < 12 }, y.end), colors = gift.meanings.map((m) => m.color), wreath = el('div', { class: 'wreath' }, y.months.map(([m, w], i) => { const b = el('button', { type: 'button', class: opened.has(i) ? 'open' : '', on: { click: () => { out.textContent = `${m}: ${w}`; out.classList.remove('pop'); void out.offsetWidth; out.classList.add('pop'); if (opened.has(i)) return; opened.add(i); save('months', [...opened]); b.classList.add('open'); ding(i); if (opened.size === 12) { end.hidden = false; cheer(); } } } }, el('img', { src: rosePicture(colors[i % colors.length], 140), alt: '' }), m); return b; }));
  box.append(title, clock, out, wreath, end); tick(); const timer = setInterval(tick, 500); return () => clearInterval(timer);
}

function surprise(box, { gift: { surprise: s } }) { box.append(el('article', { class: 'paper' }, lines(s.body), el('p', { class: 'sign' }, s.sign))); }
export const rooms = { letter, plant, petals, perfume, games, album, riyadh, year, surprise };
