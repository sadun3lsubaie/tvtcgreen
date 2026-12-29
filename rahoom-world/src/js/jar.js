// The jar of joy: 100 drops of light. She lets each one fall into real glass, and each one has a sentence.
import { el, load, save, shuffle, drop, glow, physics } from './kit.js';
const COLORS = ['#ffc45e', '#8fb8ff', '#ff8fb8', '#6fd6b4', '#c79bff', '#ff9a62', '#ff7a6b', '#fff0cc'], ALL = 100;

export function jar(box, { gift: { jar: words }, still, ding, cheer }) {
  let order = load('jarOrder', []); if (new Set(order).size !== ALL) { order = shuffle(Array.from({ length: ALL }, (_, i) => i)); save('jarOrder', order); }
  let n = Math.min(ALL, load('jar', 0)), alive = true, M = null, engine, balls = [], held = null, old = 0, W, H, G, x, idle = 0, running = false, lit = -1;
  const c = el('canvas', { role: 'img' }), which = el('p', { class: 'which' }), text = el('p', { class: 'reason', 'aria-live': 'polite' }, words.start), one = el('button', { type: 'button', class: 'btn', id: 'one', disabled: true, on: { click: () => (n < ALL ? let_(G.x + G.w * (0.25 + Math.random() * 0.5)) : empty()) } }, 'نزّلي قطرة'), shake = el('button', { type: 'button', class: 'plain', id: 'shake', on: { click: rattle } }, 'هزّي المرطبان'), book = el('details', { class: 'book' }, el('summary', {}, ''), el('ol', { class: 'reasons' }));
  const stage = el('div', { class: 'jar' }, c); box.append(el('div', { class: 'saying' }, which, text), stage, el('div', { class: 'row' }, one, shake), book, el('p', { class: 'small' }, words.note));
  const color = (i) => COLORS[(order[i] * 7 + i) % COLORS.length];
  function size() { const k = Math.min(devicePixelRatio || 1, 2); W = stage.clientWidth; H = stage.clientHeight; c.width = W * k; c.height = H * k; x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); const w = Math.min(W * 0.74, 290), h = Math.min(H * 0.8, w * 1.22); G = { x: (W - w) / 2, y: H - h - 14, w, h, r: Math.sqrt((w - 20) * (h * 0.8) * 0.8 / (ALL * Math.PI)) }; }
  function shell() {
    const { Engine, Bodies, Composite } = M; engine = Engine.create({ enableSleeping: true }); engine.gravity.y = 1; const wall = { isStatic: true, friction: 0.2, restitution: 0.25 }, t = 60, { x: X, y: Y, w, h } = G;
    Composite.add(engine.world, [Bodies.rectangle(X + w / 2, Y + h + t / 2 - 9, w + 200, t, wall), Bodies.rectangle(X - t / 2 + 8, Y + h / 2 - 200, t, h + 700, wall), Bodies.rectangle(X + w + t / 2 - 8, Y + h / 2 - 200, t, h + 700, wall), Bodies.rectangle(X + 6, Y + h - 6, 46, 46, { ...wall, angle: Math.PI / 4 }), Bodies.rectangle(X + w - 6, Y + h - 6, 46, 46, { ...wall, angle: Math.PI / 4 })]);
  }
  function add(i, px, py) { const b = M.Bodies.circle(px, py, G.r, { restitution: 0.38, friction: 0.04, frictionAir: 0.006, density: 0.002 }); b.i = i; balls.push(b); M.Composite.add(engine.world, b); return b; }
  function fill() { balls = []; shell(); const per = Math.floor((G.w - 24) / (G.r * 2.1)); for (let i = 0; i < n; i++) add(i, G.x + 12 + G.r + (i % per) * G.r * 2.1 + (Math.floor(i / per) % 2) * 3, G.y + G.h - 24 - G.r - Math.floor(i / per) * G.r * 2.1); for (let k = 0; k < 90 && n; k++) M.Engine.update(engine, 16); }
  const wake = () => { idle = 0; if (!running && alive) { running = true; old = 0; requestAnimationFrame(frame); } };
  function let_(px, py = 26) { if (!M || n >= ALL) return; px = Math.max(G.x + G.r + 12, Math.min(G.x + G.w - G.r - 12, px)); const i = n++; save('jar', n); add(i, px, Math.min(py, G.y - G.r)); ding(i % 9); tell(i); if (n === ALL) { cheer(); text.textContent = words.end; } wake(); }
  function tell(i) { lit = i; which.textContent = `القطرة ${i + 1} من ${ALL}`; text.textContent = words.drops[order[i]]; text.classList.remove('pop'); void text.offsetWidth; text.classList.add('pop'); label(); }
  function label() { one.textContent = n < ALL ? 'نزّلي قطرة' : 'مرطبان جديد'; shake.disabled = !n; book.hidden = !n; book.firstChild.textContent = `اقري اللي جمعتيه (${n})`; c.setAttribute('aria-label', `مرطبان زجاج فيها ${n} قطرة`); if (book.open) list(); }
  function list() { book.lastChild.replaceChildren(...order.slice(0, n).map((k) => el('li', {}, words.drops[k]))); }
  book.addEventListener('toggle', () => book.open && list());
  function empty() { n = 0; lit = -1; save('jar', 0); order = shuffle(order); save('jarOrder', order); which.textContent = ''; text.textContent = words.start; fill(); label(); wake(); }
  function rattle() { if (!M) return; ding(5); for (const b of balls) { M.Sleeping.set(b, false); M.Body.setVelocity(b, { x: (Math.random() - 0.5) * 9, y: -3 - Math.random() * 8 }); } wake(); }

  function glass(front) {
    const { x: X, y: Y, w, h } = G, r = 34, neck = 14; x.beginPath(); x.moveTo(X + neck, Y - 10); x.lineTo(X + neck, Y + 6); x.quadraticCurveTo(X, Y + 14, X, Y + 40); x.lineTo(X, Y + h - r); x.quadraticCurveTo(X, Y + h, X + r, Y + h); x.lineTo(X + w - r, Y + h); x.quadraticCurveTo(X + w, Y + h, X + w, Y + h - r); x.lineTo(X + w, Y + 40); x.quadraticCurveTo(X + w, Y + 14, X + w - neck, Y + 6); x.lineTo(X + w - neck, Y - 10);
    if (!front) { const g = x.createLinearGradient(X, 0, X + w, 0); g.addColorStop(0, 'rgba(255,255,255,.26)'); g.addColorStop(0.12, 'rgba(255,255,255,.05)'); g.addColorStop(0.86, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(255,255,255,.22)'); x.fillStyle = g; x.fill(); return; }
    x.strokeStyle = 'rgba(255,255,255,.72)'; x.lineWidth = 2.4; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 7; x.stroke(); let g = x.createLinearGradient(X + 12, 0, X + 40, 0); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.roundRect(X + 12, Y + 44, 26, h - 96, 13); x.fill(); x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.roundRect(X + w - 20, Y + 60, 6, h * 0.42, 3); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.beginPath(); x.ellipse(X + w / 2, Y - 10, w / 2 - neck, 9, 0, 0, 7); x.stroke();
  }
  function draw(t) {
    x.clearRect(0, 0, W, H); const p = n / ALL; x.globalAlpha = 0.18 + p * 0.6; x.drawImage(glow('#ffc864'), 0, 0, W, H); x.globalAlpha = 1; glass(false);
    for (const b of balls) { if (b.i === lit) { x.globalAlpha = 0.85; const s = G.r * 2.9; x.drawImage(glow(color(b.i)), b.position.x - s, b.position.y - s, s * 2, s * 2); x.globalAlpha = 1; } x.save(); x.translate(b.position.x, b.position.y); x.rotate(b.angle * 0.25); drop(x, 0, 0, G.r, color(b.i)); x.restore(); }
    glass(true); if (held) { const s = G.r * (3 + Math.sin(t * 5) * 0.3); x.drawImage(glow(color(n)), held.x - s, held.y - s, s * 2, s * 2); drop(x, held.x, held.y, G.r * 1.1, color(n)); }
  }
  function frame(ms) { if (!alive) return; const dt = Math.min(33, ms - (old || ms - 16)); old = ms; for (let k = 0; k < 2; k++) M.Engine.update(engine, dt / 2); for (const b of balls) if (b.position.y > H + 80 || b.position.y < -400) M.Body.setPosition(b, { x: W / 2, y: G.y - 20 }); draw(ms / 1000); idle = !held && balls.every((b) => b.isSleeping) ? idle + 1 : 0; if (idle > 4) { running = false; return; } requestAnimationFrame(frame); }

  const at = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: Math.min(e.clientY - r.top, G.y - G.r - 12) }; };
  let press = null; // a touch on a drop reads it again, and a touch above the jar makes a new one
  c.addEventListener('pointerdown', (e) => { if (!M) return; const r = c.getBoundingClientRect(), q = { x: e.clientX - r.left, y: e.clientY - r.top }, hit = balls.find((b) => Math.hypot(b.position.x - q.x, b.position.y - q.y) < G.r * 1.2); if (hit) { tell(hit.i); ding(hit.i % 9); wake(); return; } if (n >= ALL) return; press = e.pointerId; c.setPointerCapture?.(press); held = at(e); wake(); });
  c.addEventListener('pointermove', (e) => { if (held && e.pointerId === press) held = at(e); });
  c.addEventListener('pointerup', (e) => { if (held && e.pointerId === press) { const q = held; held = null; let_(q.x, q.y); } }); c.addEventListener('pointercancel', () => { held = null; });
  size(); draw(0); label(); if (n) which.textContent = words.back; if (n === ALL) text.textContent = words.end;
  physics().then((m) => { if (!alive) return; if (!m) { text.textContent = 'ما وصل المرطبان. تأكدي من النت، وارجعي ادخلي.'; return; } M = m; fill(); one.disabled = false; stage.classList.add('ready'); draw(0); wake(); });
  const fit = () => { if (stage.clientWidth === W) return; size(); if (M) { fill(); wake(); } }; addEventListener('resize', fit); return () => { alive = false; removeEventListener('resize', fit); };
}
