// Ten small games. Each one gets a stage and a kit, and calls kit.win() at the end. Nobody can lose.
// The kit stops its timers and listeners when the level ends.
import { chime, heartbeat } from '../lib/music.js';

const el = (cls, label = '', tag = 'div') => { const n = document.createElement(tag); n.className = cls; n.textContent = label; if (tag === 'button') n.type = 'button'; return n; };
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const mix = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
const svg = (html, box = '0 0 100 100') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', box); s.innerHTML = html; return s; };
/** The place of a finger in the stage, from 0 to 1. */
const spot = (stage, e) => { const b = stage.getBoundingClientRect(); return [(e.clientX - b.x) / b.width, (e.clientY - b.y) / b.height]; };

/** 1. She holds to pour the coffee, and stops at the gold line. */
function coffee(stage, kit) {
  const cup = el('k-cup'), fill = el('k-coffee'), line = el('k-mark'), pot = el('k-pot', '🫖'), flow = el('k-flow'), pour = el('btn btn-gold k-hold', 'صبّي', 'button');
  let v = 0, on = false, round = 0, aim = 62, wait = 0;
  cup.append(fill, line); stage.append(pot, flow, cup, pour); kit.count(0, 3);
  const next = () => { v = 0; aim = 45 + Math.random() * 38; line.style.bottom = `${aim}%`; wait = 0; };
  const start = (e) => { e.preventDefault(); if (!wait) on = true; };
  const stop = () => {
    if (!on) return;
    on = false; wait = 1; const d = v - aim;
    if (Math.abs(d) <= 7) { kit.count(++round, 3); chime(round); kit.pop(cup, stage.clientWidth / 2, stage.clientHeight * 0.6); kit.say(pick(['يا سلام! هذي قهوة أهل الكرم.', 'مضبوطة. الفنجال يسلم عليك.', 'وش هالدقة؟ مهندسة دلال.'])); }
    else kit.say(d > 0 ? pick(['فاض! القهوة طلعت تتمشى.', 'كثير، هذا فنجال مو مسبح.']) : pick(['بخيلة! الضيف بيزعل.', 'هذي قطرة، مو قهوة.']));
    kit.after(1000, () => { if (round === 3) kit.win(); else next(); });
  };
  kit.on(pour, 'pointerdown', start); for (const n of ['pointerup', 'pointercancel', 'blur']) kit.on(window, n, stop);
  kit.on(pour, 'keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); }); kit.on(pour, 'keyup', stop); kit.on(pour, 'contextmenu', (e) => e.preventDefault());
  kit.frame((dt) => { if (on) v = Math.min(108, v + (34 + round * 13) * dt); fill.style.height = `${Math.min(100, v)}%`; pot.classList.toggle('is-on', on); flow.classList.toggle('is-on', on); cup.classList.toggle('is-over', v > 101); if (v >= 108) stop(); });
  next();
}

/** 2. She joins the stars with one finger. They make a crown. */
function stars(stage, kit) {
  const P = [[14, 74], [10, 34], [31, 53], [50, 18], [69, 53], [90, 34], [86, 74], [14, 74]], s = svg('<polyline class="k-thread" points=""/><line class="k-live"/>'), dots = [];
  let at = 0, down = false;
  s.classList.add('k-sky'); s.setAttribute('preserveAspectRatio', 'none'); stage.append(s); stage.classList.add('is-drag');
  P.slice(0, 7).forEach(([x, y], i) => { const b = el('k-star', String(i + 1), 'button'); b.style.cssText = `left:${x}%;top:${y}%`; b.setAttribute('aria-label', `نجمة ${i + 1}`); stage.append(b); dots.push(b); kit.on(b, 'click', (e) => { if (!e.detail) take(i); }); });
  const thread = s.querySelector('.k-thread'), live = s.querySelector('.k-live');
  const paint = () => { thread.setAttribute('points', P.slice(0, at).map((p) => p.join()).join(' ')); dots.forEach((d, i) => { d.classList.toggle('is-on', i < at); d.classList.toggle('is-next', i === at % 7); }); kit.count(Math.min(at, 8), 8); };
  const take = (i) => {
    if (i !== at % 7 || at > 7) return false;
    at++; chime(at); paint(); kit.pop(dots[i], (P[i][0] / 100) * stage.clientWidth, (P[i][1] / 100) * stage.clientHeight);
    if (at === 4) kit.say('كأنها بدت تشبه شي يلبسونه الملكات…');
    if (at === 8) { live.style.display = 'none'; s.classList.add('is-done'); kit.say('تاج! وصاحبته معروفة.'); kit.after(1500, kit.win); }
    return true;
  };
  const move = (e) => {
    if (!down || at > 7) return;
    const [x, y] = spot(stage, e).map((v) => v * 100), [nx, ny] = P[at], w = stage.clientWidth / 100, h = stage.clientHeight / 100;
    if (Math.hypot((x - nx) * w, (y - ny) * h) < 30) take(at % 7);
    if (at) { const [a, b] = P[at - 1]; live.setAttribute('x1', a); live.setAttribute('y1', b); live.setAttribute('x2', x); live.setAttribute('y2', y); }
  };
  kit.on(stage, 'pointerdown', (e) => { down = true; move(e); }); kit.on(window, 'pointermove', move);
  for (const n of ['pointerup', 'pointercancel']) kit.on(window, n, () => { down = false; live.setAttribute('x2', live.getAttribute('x1') ?? 0); live.setAttribute('y2', live.getAttribute('y1') ?? 0); });
  paint();
}

/** 3. She drops the floors of the house, one on another. */
function house(stage, kit) {
  const need = 7, high = 11.6, faces = ['🛋️ الصالة', '🍳 المطبخ', '☕ ركن القهوة', '📺 المسلسل', '🪴 البلكونة', '🛏️ غرفة النوم', '🏠 السطح'], done = [];
  let x = 0, dir = 1, wide = 52, left = 24, n = 0, block = null, rest = 0;
  stage.classList.add('k-site'); stage.append(el('k-ground')); kit.count(0, need);
  const make = () => { block = el('k-floor', faces[n]); block.style.cssText = `width:${wide}%;bottom:${8 + n * high}%;--h:${345 + n * 9}`; x = dir > 0 ? 0 : 100 - wide; stage.append(block); };
  const drop = (e) => {
    e?.preventDefault?.();
    if (!block || rest > 0) return;
    const off = x - left;
    if (Math.abs(off) > wide * 0.62) { kit.say(pick(['الدور طار للجيران!', 'المقاول يقول: ركزي شوي.', 'هذا بيت، مو طيارة ورق.'])); const b = block; b.classList.add('is-lost'); block = null; rest = 0.6; kit.after(600, () => { b.remove(); make(); }); return; }
    const good = Math.abs(off) < 3.2;
    if (good) { x = left; kit.say(pick(['مضبوط بالمسطرة!', 'هندسة على أصولها.'])); } else { const cut = Math.abs(off) * 0.45; wide = Math.max(24, wide - cut); x = off > 0 ? x : x + cut; kit.say(pick(['مايل شوي، بس بيتنا وراضين فيه.', 'فيه ميلان بسيط، نسميه ديكور.'])); }
    left = x; block.style.left = `${x}%`; block.style.width = `${wide}%`; block.classList.add('is-set'); done.push(block); block = null; chime(n); kit.pop(null, ((left + wide / 2) / 100) * stage.clientWidth, stage.clientHeight * (1 - (8 + n * high) / 100));
    n++; dir *= -1; kit.count(n, need); if (n === need) { kit.after(900, kit.win); return; } rest = 0.25; kit.after(250, make);
  };
  kit.on(stage, 'pointerdown', drop); kit.on(window, 'keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') drop(e); });
  kit.frame((dt) => { rest -= dt; if (!block) return; x += dir * (44 + n * 7) * dt; if (x < 0 || x > 100 - wide) { dir *= -1; x = Math.max(0, Math.min(100 - wide, x)); } block.style.left = `${x}%`; });
  make();
}

/** 4. The lie detector. She decides for each sentence. */
function lies(stage, kit) {
  const Q = mix([['«أنا ما أغار أبد»', 0, 'كذاب! أغار من المخدة.'], ['«شفت رسالتك بس كنت أسوق»', 0, 'كذاب، كنت أكتب الرد وأمسحه.'], ['«ضحكتك تصلح يومي»', 1, 'صدق، والجهاز صفّر من الفرح.'], ['«خمس دقايق وأوصل»', 0, 'كذاب! توّه يدور الشراب.'], ['«ما نسيت ولا كلمة قلتيها»', 1, 'صدق، مسجلة ومختومة.'], ['«أكلتك أطعم من أكل أمي»', 0, 'لا تعليق. نحتاج محامي.'], ['«أنتِ أول من يخطر على بالي»', 1, 'صدق، وبدون منافسة.']]);
  const box = el('k-machine'), light = el('k-lamp'), wave = svg('<path class="k-wave" d="M0 20H100"/>', '0 0 100 40'), say = el('k-claim'), row = el('k-two'), yes = el('btn btn-gold', 'صادق', 'button'), no = el('btn btn-line', 'كذاب', 'button');
  let at = 0, busy = false, t = 0, wild = 1;
  row.append(yes, no); box.append(light, wave, say); stage.append(box, row); kit.count(0, Q.length); say.textContent = Q[0][0];
  const answer = (v) => {
    if (busy) return; busy = true;
    const [, truth, line] = Q[at], ok = v === truth; wild = truth ? 1.6 : 5; light.className = `k-lamp is-${truth ? 'true' : 'lie'}`; box.classList.toggle('is-shaking', !truth);
    kit.say(ok ? line : `الجهاز يعترض: ${line}`); if (ok) chime(at);
    kit.after(1700, () => { busy = false; wild = 1; light.className = 'k-lamp'; box.classList.remove('is-shaking'); kit.count(++at, Q.length); if (at === Q.length) { kit.win(); return; } say.textContent = Q[at][0]; });
  };
  kit.on(yes, 'click', () => answer(1)); kit.on(no, 'click', () => answer(0));
  const path = wave.querySelector('path');
  kit.frame((dt) => { t += dt * (3 + wild * 2); let d = 'M0 20'; for (let x = 2; x <= 100; x += 2) d += `L${x} ${(20 - Math.sin(x * 0.35 + t * 2) * 3 * wild * Math.sin(x * 0.11 + t) - (((x + t * 14) % 34) < 3 ? 9 : 0)).toFixed(1)}`; path.setAttribute('d', d); });
}

/** 5. She touches the heart when the ring meets it. */
function beat(stage, kit) {
  const need = 10, heart = el('k-beat', '♥', 'button'), rings = []; heart.setAttribute('aria-label', 'اضغطي مع النبض'); stage.append(heart); kit.count(0, need);
  let hits = 0, wait = 0.6, run = 0;
  const hit = (e) => {
    e.preventDefault(); const r = rings.find((k) => k.t < 1.16); if (!r) return;
    const off = Math.abs(r.t - 1);
    if (off < 0.16) { rings.splice(rings.indexOf(r), 1); r.n.classList.add('is-hit'); kit.after(400, () => r.n.remove()); hits++; run++; heartbeat(); if (hits % 3 === 0) chime(hits); heart.classList.remove('is-hit'); void heart.offsetWidth; heart.classList.add('is-hit'); kit.pop(null, stage.clientWidth / 2, stage.clientHeight / 2); kit.count(hits, need); kit.say(off < 0.06 ? pick(['بالضبط!', 'هذا نبضي أنا!', 'دقة سويسرية.']) : run > 4 ? 'على نفس الإيقاع، تمام!' : pick(['حلو!', 'قريبة من قلبي.'])); if (hits >= need) kit.after(500, kit.win); }
    else { run = 0; kit.say(pick(['بدري! خلي الحلقة توصل.', 'اهدي، قلبي مو طبلة.'])); }
  };
  kit.on(heart, 'pointerdown', hit); kit.on(heart, 'keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') hit(e); });
  kit.frame((dt) => {
    if ((wait -= dt) < 0 && hits < need) { wait = Math.max(0.78, 1.35 - hits * 0.055); const n = el('k-ring'); stage.append(n); rings.push({ n, t: 0 }); }
    for (const r of [...rings]) { r.t += dt / 1.35; r.n.style.transform = `translate(-50%,-50%) scale(${Math.max(0.2, 2.7 - 1.7 * r.t)})`; r.n.style.opacity = Math.min(1, r.t * 2.4); if (r.t > 1.2) { r.n.remove(); rings.splice(rings.indexOf(r), 1); run = 0; kit.say(pick(['فاتتك نبضة، عادي عندي غيرها.', 'هذي راحت، الجاية لك.'])); } }
  });
}

/** 6. One picture is different. */
function odd(stage, kit) {
  const R = [['🌹', '🥀', 3], ['🙂', '😍', 4], ['🌝', '🌚', 4], ['💗', '💖', 5], ['🐑', '🐐', 5], ['😴', '😪', 6]], grid = el('k-grid'); stage.append(grid); let at = 0; kit.count(0, R.length);
  const show = () => {
    const [same, one, size] = R[at], n = size * size, there = Math.floor(Math.random() * n); grid.style.setProperty('--n', size); grid.replaceChildren();
    for (let i = 0; i < n; i++) { const b = el('k-cell', i === there ? one : same, 'button'); grid.append(b); kit.on(b, 'click', () => {
      if (i !== there) { b.classList.remove('is-shy'); void b.offsetWidth; b.classList.add('is-shy'); kit.say(pick(['لا، هذي من الجمهور.', 'هذي عادية، دوري على اللي مثلك.', 'قريبة… يمكن.'])); return; }
      b.classList.add('is-found'); chime(at); kit.pop(b, grid.offsetLeft + b.offsetLeft + b.offsetWidth / 2, grid.offsetTop + b.offsetTop + b.offsetHeight / 2); kit.say(pick(['لقيتيها! المميز يبان.', 'كذا لقيتك بين الناس كلهم.', 'عين صقر.'])); kit.count(++at, R.length); kit.after(750, () => { if (at === R.length) kit.win(); else show(); });
    }); }
  };
  show();
}

/** 7. The road is full. She changes the lane with a touch on the right or on the left. */
function road(stage, kit) {
  const car = el('k-car', '🚗'), way = el('g-bar'), fill = el('g-fill'), lanes = el('k-lanes'), cars = []; way.append(fill); stage.classList.add('k-road'); stage.append(lanes, car, way);
  let lane = 1, x = 1, far = 0, wait = 0.8, safe = 0, home = null;
  const go = (d) => { lane = Math.max(0, Math.min(2, lane + d)); };
  kit.on(stage, 'pointerdown', (e) => go(spot(stage, e)[0] > 0.5 ? 1 : -1)); kit.on(window, 'keydown', (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
  kit.say('جاي لك من طريق الملك فهد… ادعي لي.');
  kit.frame((dt) => {
    const W = stage.clientWidth, H = stage.clientHeight - 26, at = (l) => W * (1 / 6 + l / 3); x += (lane - x) * Math.min(1, dt * 11); far += dt * 4.6; safe -= dt;
    car.style.transform = `translate(${at(x) - 24}px,${H - 74}px) rotate(${(lane - x) * 22 + 90}deg)`; lanes.style.backgroundPositionY = `${far * 60}px`;
    if ((wait -= dt) < 0 && far < 86) { wait = Math.max(0.72, 1.15 - far * 0.004); const l = Math.floor(Math.random() * 3), n = el('k-other', pick(['🚕', '🚙', '🚚', '🚌', '🐪', '🚧'])); stage.append(n); cars.push({ n, l, y: -60 }); }
    for (const c of [...cars]) { c.y += (H * 0.52 + far * 1.4) * dt; c.n.style.transform = `translate(${at(c.l) - 24}px,${c.y}px)`; if (c.y > H + 40) { c.n.remove(); cars.splice(cars.indexOf(c), 1); } else if (safe <= 0 && Math.abs(c.l - x) < 0.55 && c.y > H - 122 && c.y < H - 34) { safe = 1.5; far = Math.max(0, far - 6); car.classList.add('is-hit'); kit.after(500, () => car.classList.remove('is-hit')); kit.say(pick(['نجم في الطريق… خير إن شاء الله.', 'السواق كان يفكر فيك. مخالفة تستاهل.', 'الناقة لها حق الأولوية!', 'خدش بسيط، والقلب سليم.'])); } }
    if (far > 88 && !home) { home = el('k-home', '🏡'); stage.append(home); } if (home) home.style.transform = `translate(${W / 2 - 34}px,${Math.min(H * 0.3, (far - 88) * H * 0.035 - 70)}px)`;
    fill.style.width = `${Math.min(100, far)}%`; if (far >= 100) kit.win();
  });
}

/** 8. She carries his heart along a small road. */
function carry(stage, kit) {
  const d = 'M88 88C60 98 40 84 58 70C82 52 96 46 74 34C52 24 34 48 22 60C10 70 4 48 14 32C20 20 30 14 40 12', s = svg(`<path class="k-path-wide" d="${d}"/><path class="k-path" d="${d}"/><path class="k-walked" d="${d}" pathLength="100"/>`), heart = el('k-carry', '❤️'), house = el('k-goal', '🏡');
  s.setAttribute('preserveAspectRatio', 'none'); stage.classList.add('is-drag'); stage.append(s, house, heart);
  const path = s.querySelector('.k-path'), walked = s.querySelector('.k-walked'), long = path.getTotalLength(); let at = 0, down = false, last = 0, said = 0;
  const lines = [[0.2, 'شوي شوي، القلب مليان.'], [0.45, 'نص الطريق، ولا نقطة طاحت.'], [0.72, 'انتبهي من اللفة هذي!'], [0.9, 'البيت بان!']];
  const place = () => { const p = path.getPointAtLength(at * long); heart.style.left = `${p.x}%`; heart.style.top = `${p.y}%`; walked.style.strokeDasharray = `${at * 100} 200`; while (said < lines.length && at >= lines[said][0]) kit.say(lines[said++][1]); if (at >= 0.995) { chime(4); kit.win(); } };
  const near = (e) => { const [x, y] = spot(stage, e), w = stage.clientWidth, h = stage.clientHeight; let best = at, far = 1e9; for (let t = Math.max(0, at - 0.03); t <= Math.min(1, at + 0.07); t += 0.004) { const p = path.getPointAtLength(t * long), k = Math.hypot((p.x / 100 - x) * w, (p.y / 100 - y) * h); if (k < far) { far = k; best = t; } } return [best, far]; };
  kit.on(stage, 'pointerdown', (e) => { const p = path.getPointAtLength(at * long), [x, y] = spot(stage, e); down = Math.hypot((p.x / 100 - x) * stage.clientWidth, (p.y / 100 - y) * stage.clientHeight) < 54; if (!down) kit.say('امسكي القلب أول.'); heart.classList.toggle('is-held', down); });
  kit.on(window, 'pointermove', (e) => {
    if (!down) return; const [t, far] = near(e);
    if (far > 46) { down = false; heart.classList.remove('is-held'); const now = performance.now(); if (now - last > 600) { last = now; at = Math.max(0, at - 0.05); place(); kit.say(pick(['طلعتي عن الطريق! قلبي دايخ.', 'امسكيه زين، هو أصلًا دايخ فيك.'])); } return; }
    at = Math.max(at, t); place();
  });
  for (const n of ['pointerup', 'pointercancel']) kit.on(window, n, () => { down = false; heart.classList.remove('is-held'); });
  kit.on(window, 'keydown', (e) => { if (e.key.startsWith('Arrow')) { e.preventDefault(); at = Math.min(1, at + 0.03); place(); } });
  place(); house.style.cssText = 'left:42%;top:7%';
}

/** 9. A chat. All the answers are correct, and he always falls in love. */
function chat(stage, kit) {
  const T = [['صحيتي؟', ['توّني', 'لا، أكلمك وأنا نايمة'], ['صباح الورد اللي صحى وكلمني 🌹', 'حتى وأنتِ نايمة تكتبين أحلى مني.']], ['وش تبين على الغدا؟', ['عادي أي شي', 'كبسة'], ['«أي شي» هذي أصعب أكلة بالتاريخ.', 'هذا هو الحب الحقيقي. جاي.']], ['اشتقتي لي؟', ['شوي', 'مين معي؟'], ['«شوي» حقتك بمية من غيرك.', 'المتيّم رقم واحد، تشرفنا.']], ['زعلانة؟', ['لا، عادي', 'إيه، وتعرف ليش'], ['«عادي»… يا رب استر. لبست وجاي.', 'ما أعرف، بس آسف مقدمًا ومؤخرًا.']], ['طيب آخر سؤال: تحبيني؟', ['إيه 🙈', 'فكرة'], ['سكّرت الجوال وفتحته أتأكد. قلتيها!', 'فكرة حلوة، وأنا موافق عليها.']]];
  const list = el('k-chat'), row = el('k-two'); stage.append(list, row); let at = 0; kit.count(0, T.length);
  const put = (side, words) => { const b = el(`k-msg is-${side}`, words); list.append(b); list.scrollTop = list.scrollHeight; return b; };
  const type = (words, then) => { const b = put('him', ''); b.classList.add('is-typing'); b.append(el('', '', 'i'), el('', '', 'i'), el('', '', 'i')); list.scrollTop = list.scrollHeight; kit.after(850, () => { b.classList.remove('is-typing'); b.textContent = words; list.scrollTop = list.scrollHeight; then(); }); };
  const ask = () => type(T[at][0], () => { row.replaceChildren(...T[at][1].map((w, i) => { const b = el('btn btn-line', w, 'button'); kit.on(b, 'click', () => { row.replaceChildren(); put('her', w); kit.after(450, () => type(T[at][2][i], () => { chime(at); kit.count(++at, T.length); kit.after(1000, () => (at === T.length ? kit.win() : ask())); })); }); return b; })); });
  ask();
}

/** 10. She draws a heart with her finger. The machine is not neutral. */
function draw(stage, kit) {
  const c = el('k-paper', '', 'canvas'), g = c.getContext('2d'), tip = el('k-tip', '♥'), dpr = Math.min(devicePixelRatio || 1, 2); let pts = [], down = false, over = false, tries = 0;
  stage.classList.add('is-drag'); stage.append(tip, c); c.width = stage.clientWidth * dpr; c.height = stage.clientHeight * dpr; g.scale(dpr, dpr); g.lineCap = g.lineJoin = 'round'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'ارسمي قلب بإصبعك');
  const paint = () => { g.clearRect(0, 0, c.width, c.height); if (pts.length < 2) return; for (const [w, s] of [[26, 'rgba(240,127,156,.16)'], [13, 'rgba(240,127,156,.4)'], [5, '#ffe9e4']]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.stroke(); } };
  const end = () => {
    if (!down || over) return; down = false;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    if (pts.length < 8 || w < 60 || h < 60) { kit.say(pick(['أكبر شوي، قلبي مو حبة رز.', 'هذي نقطة. أبغى قلب كامل!'])); pts = []; paint(); return; }
    over = true; const closed = Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < Math.max(w, h) * 0.45;
    if (!closed && tries++ < 1) { kit.say('سكّري القلب، لا يطلع منه الحب!'); kit.after(1100, () => { over = false; pts = []; paint(); }); return; }
    const box = el('k-scan'); box.style.cssText = `left:${Math.min(...xs) - 18}px;top:${Math.min(...ys) - 18}px;width:${w + 36}px;height:${h + 36}px`; stage.append(box);
    [['جاري تحليل الرسمة…', 0], ['الشكل: قلب. الحجم: ما يوسعه صدري.', 1100], ['نسبة الحب: 100%… لا لحظة، الجهاز علّق.', 2400]].forEach(([l, t]) => kit.after(t, () => { kit.say(l); chime(t / 500); })); heartbeat();
    kit.after(3000, () => { for (let i = 0; i < pts.length; i += Math.ceil(pts.length / 14)) kit.pop(null, ...pts[i]); }); kit.after(3900, kit.win);
  };
  kit.on(c, 'pointerdown', (e) => { if (over) return; e.preventDefault(); down = true; const [x, y] = spot(stage, e); pts = [[x * stage.clientWidth, y * stage.clientHeight]]; tip.classList.add('is-gone'); });
  kit.on(window, 'pointermove', (e) => { if (!down || over) return; const [x, y] = spot(stage, e), p = [x * stage.clientWidth, y * stage.clientHeight], q = pts.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 4) { pts.push(p); paint(); } });
  for (const n of ['pointerup', 'pointercancel']) kit.on(window, n, end);
}

/** title, how to play, picture on the map, game */
export const levels = [
  ['فنجال مضبوط', 'اضغطي مطوّلًا عشان تصبين، واتركي عند الخط الذهبي.', '☕', coffee],
  ['وصّلي النجوم', 'مرري إصبعك من نجمة لنجمة بالترتيب، وشوفي وش يطلع.', '✨', stars],
  ['ابني بيتنا', 'المسي الشاشة لما يصير الدور فوق أخوه. 7 أدوار.', '🏗️', house],
  ['كاشف الكذب', 'أنا على الجهاز، وأنتِ القاضية: صادق ولا كذاب؟', '🚨', lies],
  ['على نبضي', 'المسي القلب لما توصل له الحلقة. 10 نبضات.', '💓', beat],
  ['المختلفة', 'وحدة بس مو مثل الباقي. طلعيها.', '🔎', odd],
  ['زحمة الطريق', 'المسي يمين أو يسار، ووصّليني لك قبل ما يبرد العشا.', '🚗', road],
  ['قلبي بين يدينك', 'امسكي القلب، وامشي فيه على الطريق لين البيت.', '🫶', carry],
  ['يكتب الآن…', 'ردّي علي. كل الإجابات صح، وكلها تذبحني.', '💬', chat],
  ['ارسمي قلب', 'بإصبعك، وعلى راحتك. التحكيم مو محايد أبد.', '🎨', draw],
];
