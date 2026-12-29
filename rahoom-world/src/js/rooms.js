// The rooms of the world, and the last message. Each room gets an empty box, and can return a function that stops it.
import { el, load, save, board, drop, shade, glow } from './kit.js';
import { games } from './games.js';
import { madinah } from './madinah.js';
import { jar } from './jar.js';
import { cup } from './cup.js';

const lines = (list) => list.map((t) => el('p', {}, t));
const say = (text = '') => el('p', { class: 'say', 'aria-live': 'polite' }, text);
const pop = (n) => { n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); };

function letter(box, { gift: { letter: l }, still, ding }) {
  const paper = el('article', { class: 'paper', hidden: true }, el('h3', {}, l.to), lines(l.body), el('p', { class: 'sign' }, l.sign));
  const seal = el('button', { type: 'button', class: 'envelope', id: 'seal', on: { click: () => { seal.classList.add('open'); ding(2); setTimeout(() => { seal.hidden = true; paper.hidden = false; if (!still) [...paper.children].forEach((n, i) => n.style.setProperty('animation-delay', `${0.15 + i * 0.28}s`)); }, still ? 0 : 700); } } }, el('span', { class: 'flap' }), el('span', { class: 'wax', 'aria-hidden': 'true' }), el('span', { class: 'to' }, 'المسي الختم، وينفتح الظرف'));
  box.append(seal, paper);
}

/** She says how she feels, or she does not. The page answers. It keeps nothing. */
function mood(box, { gift: { mood: m }, still, ding, cheer }) {
  const out = el('div', { class: 'answer', hidden: true, 'aria-live': 'polite' }), used = {}; let stop = null;
  const shelf = el('div', { class: 'moods', role: 'group', 'aria-label': 'مزاجك' }, m.list.map((k, i) => el('button', { type: 'button', 'aria-pressed': 'false', css: { '--tone': k.color }, on: { click: () => choose(k, i) } }, el('b', { 'aria-hidden': 'true' }, k.icon), k.name)));
  function choose(k, i) {
    stop?.(); stop = null; [...shelf.children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); const n = used[i] = ((used[i] ?? -1) + 1) % k.say.length, act = el('div', { class: 'act' });
    out.hidden = false; out.style.setProperty('--tone', k.color); out.replaceChildren(el('p', {}, k.say[n]), act); pop(out); ding(i * 2); if (k.act) stop = ACTS[k.act](act) ?? null; out.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }
  const ACTS = {
    breathe(act) {
      const word = el('span', {}, 'جاهزة؟'), ring = el('div', { class: 'ring' }, word), go = el('button', { type: 'button', class: 'btn', id: 'breathe', on: { click: start } }, 'تنفسي معي 3 مرات'), timers = []; act.append(ring, go);
      function start() { go.disabled = true; for (let k = 0; k < 3; k++) [['شهيق', 'in', 0], ['خليه شوي', 'in', 4000], ['زفير', 'out', 6000]].forEach(([t, c, at]) => timers.push(setTimeout(() => { word.textContent = t; ring.className = `ring ${c}`; }, k * 12000 + at))); timers.push(setTimeout(() => { word.textContent = 'حلو'; go.disabled = false; go.textContent = 'مرة ثانية'; cheer(); }, 36000)); }
      return () => timers.forEach(clearTimeout);
    },
    dare(act) { let i = Math.floor(Math.random() * m.dares.length); const t = el('p', { class: 'dare' }, m.dares[i]); act.append(t, el('button', { type: 'button', class: 'btn', id: 'dare', on: { click: () => { i = (i + 1) % m.dares.length; t.textContent = m.dares[i]; pop(t); ding(i); } } }, 'غيره')); },
    party(act) {
      const c = el('canvas', { class: 'party', 'aria-hidden': 'true' }); act.append(c, el('button', { type: 'button', class: 'btn', id: 'party', on: { click: fire } }, 'احتفال صغير')); const b = board(c, 210), bits = [], COLORS = ['#ffc45e', '#ff8fb8', '#8fb8ff', '#6fd6b4', '#c79bff']; let run = false, alive = true, old = 0;
      function fire() { cheer(); for (let i = 0; i < 70; i++) bits.push({ x: b.w / 2, y: b.h, vx: (Math.random() - 0.5) * 340, vy: -170 - Math.random() * 260, r: 3 + Math.random() * 9, c: COLORS[i % 5], a: 1 }); if (!run) { run = true; old = 0; requestAnimationFrame(step); } }
      function step(ms) { if (!alive) return; const dt = Math.min(0.04, (ms - (old || ms)) / 1000); old = ms; b.x.clearRect(0, 0, b.w, b.h); for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i]; p.vy += 330 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 0.45; if (p.a <= 0 || p.y > b.h + 30) { bits.splice(i, 1); continue; } if (i % 2) drop(b.x, p.x, p.y, p.r, p.c); else { b.x.globalAlpha = p.a; b.x.drawImage(glow(p.c), p.x - p.r * 2, p.y - p.r * 2, p.r * 4, p.r * 4); b.x.globalAlpha = 1; } } run = bits.length > 0; if (run) requestAnimationFrame(step); } if (!still) fire(); return () => { alive = false; };
    },
  };
  box.append(say(m.ask), shelf, out, el('p', { class: 'small' }, m.note)); return () => stop?.();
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
    const { x, w, h } = b, cx = w / 2, bw = 122, top = 92, bh = 172, L = cx - bw / 2; x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(cx, top + bh + 8, 74, 9, 0, 0, 7); x.fill();
    const body = () => { x.beginPath(); x.moveTo(cx - 20, top); x.quadraticCurveTo(L, top + 4, L, top + 48); x.lineTo(L, top + bh - 26); x.quadraticCurveTo(L, top + bh, L + 28, top + bh); x.lineTo(L + bw - 28, top + bh); x.quadraticCurveTo(L + bw, top + bh, L + bw, top + bh - 26); x.lineTo(L + bw, top + 48); x.quadraticCurveTo(L + bw, top + 4, cx + 20, top); x.closePath(); };
    x.save(); body(); x.fillStyle = 'rgba(255,255,255,.16)'; x.fill(); x.clip(); let y = top + bh;
    chosen.forEach((n, i) => { level[i] = still ? 46 : Math.min(46, (level[i] ?? 0) + 1.1); const t = y - level[i], g = x.createLinearGradient(0, t - 8, 0, y); g.addColorStop(0, shade(n.color, 0.3)); g.addColorStop(1, n.color); x.fillStyle = g; x.beginPath(); x.moveTo(L, y + 8); for (let q = 0; q <= bw; q += 6) x.lineTo(L + q, t + Math.sin(q * 0.07 + ms * 0.002 + i * 2) * 3.4); x.lineTo(L + bw, y + 8); x.fill(); y = t; });
    x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(L + 12, top + 40, 9, bh - 70); x.restore(); body(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2.5; x.stroke();
    x.fillStyle = '#e9b95c'; x.fillRect(cx - 19, top - 16, 38, 18); drop(x, cx, top - 36, 24, '#a97bff'); mist = mist.filter((p) => ms - p.t < 1400); for (const p of mist) { const k = Math.max(0, (ms - p.t) / 1400); x.globalAlpha = (1 - k) * 0.6; x.fillStyle = p.c; x.beginPath(); x.arc(cx + 24 + Math.cos(p.a) * p.v * k * 1.3, top - 20 + Math.sin(p.a) * p.v * k, p.r * (1 + k), 0, 7); x.fill(); } x.globalAlpha = 1;
    if (alive && !still) requestAnimationFrame(draw);
  }
  draw(performance.now()); const fit = () => { b = board(c, 290); if (still) draw(0); }; addEventListener('resize', fit); return () => { alive = false; removeEventListener('resize', fit); };
}

/** She writes something, and the lantern takes it away. The words stay in this box only, and then they are gone. */
function lantern(box, { gift: { lantern: l }, still, ding, cheer }) {
  let kind = 0, flying = false; const timers = [], sky = el('div', { class: 'sky' }), small = el('div', { class: 'gone', 'aria-hidden': 'true' }), words = el('p', { class: 'on-lantern' }), body = el('div', { class: 'lantern' }, el('img', { src: 'real/lantern.webp', alt: '' }), words), text = el('textarea', { id: 'worry', maxLength: 90, rows: 2, 'aria-label': 'اكتبي هنا', on: { input: () => { words.textContent = text.value; go.disabled = !text.value.trim(); } } }), out = say(l.kinds[0].ask);
  const go = el('button', { type: 'button', class: 'btn', id: 'fly', disabled: true, on: { click: fly } }, 'طيّري الفانوس'), tabs = el('div', { class: 'chips', role: 'group', 'aria-label': 'وش بتكتبين' }, l.kinds.map((k, i) => el('button', { type: 'button', 'aria-pressed': String(!i), on: { click: () => { kind = i; [...tabs.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); out.textContent = k.ask; text.placeholder = k.hint; } } }, k.name)));
  text.placeholder = l.kinds[0].hint; sky.append(small, body); box.append(tabs, out, sky, text, go, el('p', { class: 'small' }, l.note));
  function fly() {
    if (flying || !text.value.trim()) return; flying = true; go.disabled = true; text.blur(); text.value = ''; ding(4); body.classList.add('away'); out.textContent = ''; const k = l.kinds[kind];
    timers.push(setTimeout(() => { words.textContent = ''; const dot = el('i', { css: { left: `${8 + Math.random() * 84}%`, top: `${6 + Math.random() * 46}%`, '--s': 0.6 + Math.random() * 0.9 } }); small.append(dot); out.textContent = k.say[(small.children.length - 1) % k.say.length]; pop(out); cheer(); body.classList.remove('away'); body.classList.add('fresh'); timers.push(setTimeout(() => { body.classList.remove('fresh'); flying = false; go.disabled = !text.value.trim(); }, still ? 0 : 900)); }, still ? 60 : 4200));
  }
  return () => timers.forEach(clearTimeout);
}

function surprise(box, { gift: { surprise: s } }) { box.append(el('article', { class: 'paper' }, lines(s.body), el('p', { class: 'sign' }, s.sign))); }
export const rooms = { letter, mood, jar, cup, madinah, games, perfume, lantern, surprise };
