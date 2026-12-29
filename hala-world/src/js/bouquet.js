// The gift: a real bouquet with 100 roses. She pulls a rose out by its stem, and its reason opens on a card.
import { el, load, save, petal } from './kit.js';

const W = 1080, H = 1074, STEM = 2.7, SHADES = [[0.3, 0.5, 1.34], [0.06, 0.24, 1.14], [0.52, 0.64, 1.52]];
const picture = (n) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = `real/${n}.webp`; });
/** Matter.js gives each rose a weight, so the roses push each other. The file is part of this site. */
const physics = () => (window.Matter ? Promise.resolve(window.Matter) : new Promise((ok) => { const s = el('script', { src: 'lib/matter.min.js' }); s.onload = () => ok(window.Matter ?? null); s.onerror = () => { s.remove(); ok(null); }; document.head.append(s); }));
const mix = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k), noise = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); };

/** One rose head in a softer pink, with its own shadow below it. The light and the folds stay as in the photograph. */
function head(im, [g, b, light]) {
  const c = document.createElement('canvas'); c.width = c.height = 280; const x = c.getContext('2d'); x.drawImage(im, 20, 16, 240, 240); const d = x.getImageData(0, 0, 280, 280), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const r = p[i]; p[i] = r * light + 6; p[i + 1] = (p[i + 1] + (r - p[i + 1]) * g) * light; p[i + 2] = (p[i + 2] + (r - p[i + 2]) * b) * light; }
  x.putImageData(d, 0, 0); const out = document.createElement('canvas'); out.width = out.height = 280; const y = out.getContext('2d'); y.shadowColor = 'rgba(38,4,16,.75)'; y.shadowBlur = 16; y.shadowOffsetY = 9; y.drawImage(c, 0, 0); return out;
}

/** 100 places that fill the paper as a dome. The far roses are smaller and come first. */
const places = Array.from({ length: 100 }, (_, i) => { const r = Math.sqrt((i + 0.6) / 100), a = i * 2.39996 + 0.5, x = Math.cos(a) * r, y = Math.sin(a) * r; return { i, x: 543 + x * 372 * (y > 0.35 ? 1 - (y - 0.35) * 0.62 : 1), y: 306 + y * 232 - (1 - r * r) * 34, s: 128 + y * 20 + noise(i, 1) * 14, turn: x * 0.34 + (noise(i, 2) - 0.5) * 0.4, kind: i % 5, tone: [0, 0, 1, 0, 2, 1][Math.floor(noise(i, 3) * 6)] }; }).sort((p, q) => p.y - q.y);

export function bouquet(box, { gift, still, ding, cheer }) {
  const all = gift.petals, TOTAL = all.length, c = el('canvas', { role: 'img' }), count = el('p', { class: 'count' }), hint = el('p', { class: 'say' }, `هذي 100 وردة لك يا ${gift.name}، وكل وردة وراها سبب.`);
  const pullOne = el('button', { type: 'button', class: 'btn', id: 'pull', on: { click: () => { if (held) finish(); else if (gone.length >= TOTAL) again(); else auto(); } } });
  const number = el('p', { class: 'which' }), reason = el('p', { class: 'reason' }), next = el('button', { type: 'button', class: 'btn', id: 'next-rose', on: { click: putAway } }), card = el('div', { class: 'gift-card', hidden: true, 'aria-live': 'polite' }, number, reason, next);
  const kept = el('ol', { class: 'reasons' }), book = el('details', { class: 'book' }, el('summary', {}, 'الأسباب اللي فتحتيها'), kept);
  const intro = el('div', { class: 'for-you' }, el('h3', {}, 'اسحبي وردتك يا وردتي'), hint), stage = el('div', { class: 'bouquet' }, c, intro, el('div', { class: 'under' }, count, pullOne), card); box.append(stage, book);
  let gone = load('bouquet', []).filter((n, i, a) => Number.isInteger(n) && n >= 0 && n < TOTAL && a.indexOf(n) === i), alive = true, art = null, x, w, h, z, left, top, held = null, falls = [], moving = false, last = 0, dim = 0, M = null, engine = null, thorn = null;
  const roses = places.map((p) => ({ ...p, body: null, out: gone.includes(p.i) }));

  function fit() { const k = Math.min(devicePixelRatio || 1, 2); w = stage.clientWidth; h = stage.clientHeight; c.width = w * k; c.height = h * k; x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); z = Math.min((w * 1.13) / W, (h - 178) / H); left = (w - W * z) / 2; top = h - 88 - H * z; if (held?.stage === 'shown') [held.x, held.y, held.size] = pose(); else if (held) { held = null; intro.classList.remove('quiet'); } plant(); draw(); }
  const spot = (r) => [left + r.x * z, top + r.y * z], home = (r) => (r.body ? [r.body.position.x, r.body.position.y] : spot(r));
  /** Each rose is a soft round weight on a spring. They stand close, so they close the gap when one leaves. */
  function add(r) { const [X, Y] = spot(r); r.body = M.Bodies.circle(X, Y, r.s * z * 0.238, { frictionAir: 0.13, friction: 0, restitution: 0.1, inertia: Infinity }); M.Composite.add(engine.world, [r.body, M.Constraint.create({ pointA: { x: X, y: Y }, bodyB: r.body, stiffness: 0.012, damping: 0.02, length: 0 })]); }
  function plant() { if (!M) return; engine = M.Engine.create({ gravity: { x: 0, y: 0 } }); thorn = null; for (const r of roses) { r.body = null; if (!r.out) add(r); } for (let i = 0; i < 90; i++) M.Engine.update(engine, 1000 / 60); }
  function pluck(r) { if (!r.body) return; M.Composite.remove(engine.world, [r.body, ...engine.world.constraints.filter((k) => k.bodyB === r.body)]); r.body = null; }
  /** The stem is a thin weight that slides between the other roses. */
  function stem(X, Y) { if (!thorn) { thorn = M.Bodies.circle(X, Y, 18 * z, { isStatic: true }); M.Composite.add(engine.world, thorn); } M.Body.setPosition(thorn, { x: X, y: Y }); }
  function heal() { if (thorn) M.Composite.remove(engine.world, thorn); thorn = null; }
  const flower = (r, px, py, size, turn, stem) => {
    x.save(); if (stem && held && (!held.free || held.stage === 'shown')) { x.beginPath(); x.rect(0, 0, w, held.free ? h - 60 : held.Y + held.r.s * z * 0.62); x.clip(); } x.translate(px, py); x.rotate(turn);
    if (stem) { const l = size * STEM, sw = l * art.stem.width / art.stem.height; x.drawImage(art.stem, -sw * 0.475, size * 0.12, sw, l); }
    x.drawImage(art.heads[r.kind][r.tone], -size * 0.58, -size * 0.58, size * 1.16, size * 1.16); x.restore();
  };
  function draw() {
    if (!art) return; x.clearRect(0, 0, w, h); x.imageSmoothingQuality = 'high';
    x.save(); x.filter = 'none'; const g = x.createRadialGradient(w / 2, top + H * z * 0.4, 10, w / 2, top + H * z * 0.4, w * 0.75); g.addColorStop(0, 'rgba(255,190,205,.34)'); g.addColorStop(1, 'rgba(255,190,205,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
    x.drawImage(art.wrap, left, top, W * z, H * z);
    for (const r of roses) { const [X, Y] = home(r); if (held?.r === r) { if (!held.free) flower(r, held.x, held.y, held.size, held.turn, true); } else if (!r.out) flower(r, X, Y, r.s * z, r.turn + (X - spot(r)[0]) * 0.035, false); }
    x.drawImage(art.paper, left, top, W * z, H * z);
    x.save(); x.globalCompositeOperation = 'destination-out'; const end = x.createLinearGradient(0, top + H * z * 0.86, 0, top + H * z); end.addColorStop(0, 'rgba(0,0,0,0)'); end.addColorStop(1, '#000'); x.fillStyle = end; x.fillRect(0, top + H * z * 0.86, w, h); x.restore();
    const now = performance.now(), im = petal('#f48fb1'); falls = falls.filter((f) => now - f.t < 2300);
    for (const f of falls) { const k = (now - f.t) / 2300, s = 7 + f.n * 4; x.save(); x.globalAlpha = Math.min(1, (1 - k) * 3); x.translate(f.x + Math.sin(k * 6 + f.n * 6) * 22 + f.v * k * 60, f.y + k * k * h * 0.7); x.rotate(f.n * 6 + k * 4); x.scale(1, 0.5 + 0.5 * Math.abs(Math.cos(k * 7 + f.n))); x.drawImage(im, -s, -s, s * 2, s * 2 * im.height / im.width); x.restore(); }
    if (dim > 0) { x.fillStyle = `rgba(28,4,14,${0.6 * dim})`; x.fillRect(0, 0, w, h); }
    if (held?.free) flower(held.r, held.x, held.y, held.size, held.turn, true);
  }
  /** The near roses move when a stem slides between them. */
  function shake(X, Y, power) { for (const r of roses) { if (!r.body || r === held?.r) continue; const [a, b] = home(r), q = Math.hypot(a - X, b - Y) || 1, k = Math.max(0, 1 - q / 92); if (k) M.Body.setVelocity(r.body, { x: r.body.velocity.x + ((a - X) / q) * power * k, y: r.body.velocity.y + ((b - Y) / q) * power * k * 0.7 - power * k * 0.35 }); } }
  function step(now) {
    if (!alive) return; const dt = Math.min(0.034, (now - last) / 1000 || 0.016); last = now; let busy = falls.length > 0;
    M.Engine.update(engine, Math.min(16.6, dt * 1000)); if (roses.some((r) => r.body && r.body.speed > 0.02)) busy = true;
    if (held) { busy = true; move(now, dt); } dim += ((held?.stage === 'fly' || held?.stage === 'shown' ? 1 : 0) - dim) * Math.min(1, dt * 6); if (dim > 0.01 && dim < 0.99) busy = true; else dim = Math.round(dim);
    draw(); moving = busy && held?.stage !== 'rest'; if (moving) requestAnimationFrame(step);
  }
  const go = () => { if (!moving && alive) { moving = true; last = performance.now(); requestAnimationFrame(step); } };

  /** Stages: grip (the stem resists), slide (it is loose and follows the finger), up, fly, shown. */
  function grab(r, fx, fy, own) { const [X, Y] = home(r); held = { r, X, Y, x: X, y: Y, fx, fy, px: fx, py: fy, size: r.s * z, turn: r.turn, stage: 'grip', own, t: performance.now(), free: false }; intro.classList.add('quiet'); go(); }
  function loose() { held.stage = 'slide'; pluck(held.r); shake(held.X, held.Y, 3.2); ding(gone.length % 12); for (let i = 0; i < 5; i++) falls.push({ x: held.x + (Math.random() - 0.5) * 30, y: held.y + 10, t: performance.now() + i * 40, n: Math.random(), v: Math.random() * 2 - 1 }); }
  function move(now, dt) {
    const p = held, long = p.size * STEM; if (p.own) { const k = (now - p.t) / 1000; p.py = p.fy - (k < 0.55 ? 70 * ease(k / 0.55) : 70 + (k - 0.55) * 420); p.px = p.fx + Math.sin(k * 9) * 5; }
    const mx = p.px - p.fx, my = p.py - p.fy, was = p.x;
    if (p.stage === 'grip') {
      const pull = Math.max(0, -my); p.x += (p.X + mx * 0.16 - p.x) * Math.min(1, dt * 18); p.y += (p.Y - pull * 0.36 - p.y) * Math.min(1, dt * 18); p.turn += (p.r.turn + mx * 0.004 - p.turn) * Math.min(1, dt * 12); shake(p.X, p.Y, pull * dt * 0.12); if (p.r.body) { M.Body.setPosition(p.r.body, { x: p.x, y: p.y }); M.Body.setVelocity(p.r.body, { x: 0, y: 0 }); } if (pull > 62) loose();
    } else if (p.stage === 'slide') {
      const side = Math.min(1, (p.Y - p.y) / long); p.x += (p.X + mx * (0.25 + 0.75 * side) - p.x) * Math.min(1, dt * 14); p.y += (p.Y + Math.min(0, my) - p.y) * Math.min(1, dt * 14); stem(mix(p.X, p.x, 0.25), p.Y + Math.sin(now / 45) * 1.5); if ((p.own || p.dropped) && p.Y - p.y > long * (p.own ? 0.9 : 0)) lift(now); else if (p.Y - p.y > long * 1.15) lift(now);
    } else if (p.stage === 'up') { p.y -= dt * 520; if (p.Y - p.y >= long * 1.02) { heal(); p.free = true; p.stage = 'fly'; p.t = now; p.from = [p.x, p.y, p.size, p.turn]; } }
    else if (p.stage === 'fly') { const k = Math.min(1, (now - p.t) / 850), e = ease(k), [a, b, s, q] = p.from, [ex, ey, es] = pose(); p.x = mix(a, ex, e) + Math.sin(k * 3.14) * 26 * (a < w / 2 ? -1 : 1); p.y = mix(b, ey, e); p.size = mix(s, es, e); p.turn = mix(q, -0.13, e) + Math.sin(k * 6.28) * 0.12; if (k >= 1) show(); return; }
    if (p.stage === 'back') { p.x += (p.X - p.x) * Math.min(1, dt * 12); p.y += (p.Y - p.y) * Math.min(1, dt * 12); p.turn += (p.r.turn - p.turn) * Math.min(1, dt * 12); if (Math.hypot(p.x - p.X, p.y - p.Y) < 0.6) held = null; return; }
    if (p.stage === 'slide' || p.stage === 'up') p.turn += (Math.max(-0.5, Math.min(0.5, (p.x - was) * 0.09)) - p.turn) * Math.min(1, dt * 8);
  }
  const pose = () => { const s = Math.min(176, h * 0.29); return [w / 2, Math.max(s * 0.6, h * 0.2), s]; };
  function lift() { held.stage = 'up'; }
  function show() {
    const p = held, n = gone.length; [p.x, p.y, p.size] = pose(); p.turn = -0.13; p.free = true; p.stage = 'shown'; dim = 1; p.r.out = true; pluck(p.r); heal(); gone.push(p.r.i); save('bouquet', gone); number.textContent = `الوردة ${n + 1} من ${TOTAL}`; reason.textContent = all[n];
    next.textContent = gone.length >= TOTAL ? 'شوفي الباقة' : 'اسحبي وردة ثانية'; card.hidden = false; label(); if (gone.length >= TOTAL) cheer(); draw(); next.focus({ preventScroll: true });
  }
  function putAway() { card.hidden = true; held = null; if (still) dim = 0; label(); if (gone.length >= TOTAL) { hint.textContent = gift.petalsEnd; hint.classList.add('end'); } intro.classList.remove('quiet'); go(); draw(); }
  function finish() { if (held.stage === 'shown') putAway(); else show(); }
  function auto() { const free = roses.filter((r) => !r.out), r = free[Math.floor(free.length * (0.25 + Math.random() * 0.75))] ?? free[0]; const [X, Y] = home(r); grab(r, X, Y, true); if (still) show(); }
  function again() { gone = []; save('bouquet', gone); for (const r of roses) r.out = false; plant(); for (const r of roses) M.Body.setVelocity(r.body, { x: Math.random() * 4 - 2, y: -2 - Math.random() * 4 }); hint.classList.remove('end'); hint.textContent = 'رجعت الباقة كاملة، ومستعدة لك.'; label(); go(); draw(); }
  function label() { count.textContent = gone.length >= TOTAL ? 'صارت الـ100 كلها معك' : gone.length ? `باقي في الباقة ${TOTAL - gone.length}` : 'المسي وردة واسحبيها لفوق'; pullOne.textContent = gone.length >= TOTAL ? 'رتبي الباقة من جديد' : 'اسحبي لي وردة'; book.hidden = !gone.length; if (kept.children.length > gone.length) kept.replaceChildren(); while (kept.children.length < gone.length) kept.append(el('li', {}, all[kept.children.length])); c.setAttribute('aria-label', `باقة فيها ${TOTAL - gone.length} وردة`); }

  // A finger on a rose pulls the rose. A finger next to the roses still scrolls the page.
  const at = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const near = ([a, b]) => { let best = null, low = 34; for (const r of roses) { if (r.out) continue; const [X, Y] = home(r), q = Math.hypot(X - a, Y - b) - r.y * z * 0.02; if (q < low) { low = q; best = r; } } return best; };
  c.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && !held && near(at(e.touches[0]))) e.preventDefault(); }, { passive: false });
  c.addEventListener('pointerdown', (e) => { if (held || !art || !e.isPrimary) return; const q = at(e), r = near(q); if (!r) return; if (still) { grab(r, ...q, true); show(); return; } try { c.setPointerCapture(e.pointerId); } catch { /* the pointer already left */ } grab(r, ...q, false); });
  c.addEventListener('pointermove', (e) => { if (held && !held.own && !held.dropped) [held.px, held.py] = at(e); });
  const drop = () => { const p = held; if (!p || p.own || p.dropped) return; const far = Math.hypot(p.px - p.fx, p.py - p.fy); if (p.stage === 'grip') { if (far < 9) { p.own = true; p.t = performance.now(); } else p.stage = 'back'; } else p.dropped = true; };
  c.addEventListener('pointerup', drop); c.addEventListener('pointercancel', () => { if (held && !held.own && held.stage === 'grip') held.stage = 'back'; else drop(); });
  addEventListener('resize', fit); label(); if (gone.length >= TOTAL) { hint.textContent = gift.petalsEnd; hint.classList.add('end'); } else if (gone.length) hint.textContent = 'كملي من وين ما وقفتي. اسحبي وردة لفوق.';
  Promise.all([physics(), ...['wrap', 'paper', 'stem', 'bud1', 'bud2', 'bud3', 'bud4', 'bud5'].map(picture)]).then(([matter, wrap, paper, stem, ...buds]) => { if (!alive) return; if (!matter || !wrap || !paper || !stem || buds.includes(null)) { hint.textContent = 'ما انفتحت الباقة. تأكدي من النت، وارجعي ادخلي.'; pullOne.disabled = true; return; } M = matter; art = { wrap, paper, stem, heads: buds.map((b) => SHADES.map((s) => head(b, s))) }; stage.classList.add('ready'); fit(); });
  return () => { alive = false; removeEventListener('resize', fit); };
}
