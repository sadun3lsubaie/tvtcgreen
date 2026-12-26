// Ten small games. Each one gets a stage and a kit, and calls kit.win() at the end. Nobody can lose.
// The kit stops its timers and listeners when the level ends.
const el = (cls, label = '', tag = 'div') => { const n = document.createElement(tag); n.className = cls; n.textContent = label; if (tag === 'button') n.type = 'button'; return n; };
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const mix = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

function hearts(stage, kit) {
  const basket = el('g-basket', '🧺'), need = 12, items = [];
  let x = 0.5, got = 0, wait = 0;
  stage.append(basket);
  kit.count(0, need);
  kit.on(stage, 'pointermove', (e) => { const b = stage.getBoundingClientRect(); x = Math.min(0.94, Math.max(0.06, (e.clientX - b.x) / b.width)); });
  kit.on(stage, 'pointerdown', (e) => { const b = stage.getBoundingClientRect(); x = Math.min(0.94, Math.max(0.06, (e.clientX - b.x) / b.width)); });
  kit.on(window, 'keydown', (e) => { const d = { ArrowRight: 0.08, ArrowLeft: -0.08 }[e.key]; if (d) x = Math.min(0.94, Math.max(0.06, x + d)); });
  kit.frame((dt) => {
    const H = stage.clientHeight, W = stage.clientWidth;
    basket.style.transform = `translate(${x * W - 28}px, 0)`;
    if ((wait -= dt) < 0) {
      wait = 0.62;
      const bad = Math.random() < 0.24, n = el('g-drop', bad ? '🧅' : pick(['❤️', '💜', '💛', '🩷']));
      stage.append(n); items.push({ n, bad, x: 0.08 + Math.random() * 0.84, y: -40, v: 135 + got * 9 });
    }
    for (const i of [...items]) {
      i.y += i.v * dt; i.n.style.transform = `translate(${i.x * W - 18}px, ${i.y}px)`;
      const caught = i.y > H - 78 && i.y < H - 24 && Math.abs(i.x - x) * W < 46;
      if (!caught && i.y < H) continue;
      i.n.remove(); items.splice(items.indexOf(i), 1);
      if (!caught) continue;
      if (i.bad) { got = Math.max(0, got - 1); kit.say(pick(['بصلة! عشان كذا تدمعين.', 'هذي مو قلب، هذي سلطة.', 'البصل لا، ريحته تفضحنا.'])); } else { got++; kit.pop(i.n, i.x * W, H - 60); }
      kit.count(got, need);
      if (got >= need) { kit.win(); return; }
    }
  });
}

function runaway(stage, kit) {
  const yes = el('btn btn-gold g-yes', 'إيه، أحبك', 'button'), no = el('btn btn-line g-no', 'لا', 'button');
  const lines = ['وين رايح؟ لحظة!', 'الزر يستحي من السؤال.', 'هذا الزر مدفوع له.', 'حاولي، عنده لياقة.', 'خلاص، تعب وغيّر رايه.'];
  let n = 0;
  stage.append(el('g-ask', 'تحبيني؟'), yes, no);
  const flee = (e) => {
    if (n >= lines.length) return;
    e.preventDefault(); kit.say(lines[n]); n++;
    if (n === lines.length) { no.textContent = 'إيه بعد!'; no.style.cssText = ''; no.classList.add('is-tired'); return; }
    no.style.cssText = `inset-inline-start:${8 + Math.random() * 60}%;top:${14 + Math.random() * 70}%;transform:rotate(${Math.random() * 30 - 15}deg)`;
  };
  kit.on(no, 'pointerdown', flee);
  kit.on(no, 'click', (e) => { if (no.classList.contains('is-tired') && n++ > lines.length) kit.win(); else if (!e.detail) flee(e); });
  kit.on(no, 'pointerup', () => { if (no.classList.contains('is-tired') && n > lines.length) kit.win(); });
  kit.on(yes, 'click', () => kit.win());
}

function memory(stage, kit) {
  const faces = ['☕', '🌹', '🍕', '🐈', '🌙', '✈️'], grid = el('g-cards');
  let open = [], found = 0, busy = false, turns = 0;
  kit.count(0, faces.length); stage.append(grid);
  for (const f of mix([...faces, ...faces])) {
    const b = el('g-card', '', 'button'); b.setAttribute('aria-label', 'كرت مقلوب');
    grid.append(b);
    kit.on(b, 'click', () => {
      if (busy || b.classList.contains('is-up')) return;
      b.classList.add('is-up'); b.textContent = f; b.setAttribute('aria-label', f); open.push([b, f]);
      if (open.length < 2) return;
      const [[a, x], [c, y]] = open; open = []; turns++;
      if (x === y) {
        a.classList.add('is-pair'); c.classList.add('is-pair'); kit.count(++found, faces.length);
        kit.say(pick(['لقوا بعض، مثلنا.', 'ثنائي محترم.', 'هذول مكتوبين لبعض.']));
        if (found === faces.length) kit.after(700, kit.win);
        return;
      }
      busy = true;
      if (turns % 4 === 0) kit.say(pick(['ذاكرتك قوية بس في الزعل، صح؟', 'هالكرت شفتيه قبل شوي!', 'ركزي، ولا تفكرين فيني؟']));
      kit.after(750, () => { for (const k of [a, c]) { k.classList.remove('is-up'); k.textContent = ''; k.setAttribute('aria-label', 'كرت مقلوب'); } busy = false; });
    });
  }
}

function wake(stage, kit) {
  const face = el('g-sleeper', '😴', 'button'), bar = el('g-bar'), fill = el('g-fill');
  const lines = [[20, 'خمس دقايق بس…'], [45, 'اليوم جمعة، صح؟'], [70, 'مين يناديني؟ أمي؟'], [90, 'فطوم؟! صاحي، صاحي!']];
  let v = 0, said = 0;
  face.setAttribute('aria-label', 'صحّيه'); bar.append(fill); stage.append(face, bar);
  kit.on(face, 'click', () => {
    v += 5; face.classList.toggle('is-hit');
    face.textContent = v > 88 ? '😍' : v > 60 ? '😳' : v > 30 ? '🥱' : '😴';
    while (said < lines.length && v >= lines[said][0]) kit.say(lines[said++][1]);
    if (v >= 100) kit.win();
  });
  kit.frame((dt) => { v = Math.max(0, v - 5 * dt); fill.style.width = `${Math.min(100, v)}%`; });
}

function moods(stage, kit) {
  const words = ['زعل', 'جوع', 'ملل', 'أرق', 'طفش', 'دوام', 'زحمة', 'واي فاي بطيء', 'شحن 2%', 'حذاء ضيق'];
  let left = words.length;
  kit.count(0, words.length);
  mix([...words, 'حب', 'دلع']).forEach((w, i) => {
    const love = w === 'حب' || w === 'دلع', b = el(`g-bubble${love ? ' is-love' : ''}`, w, 'button');
    b.style.cssText = `left:${2 + (i % 3) * 32 + Math.random() * 4}%;top:${2 + Math.floor(i / 3) * 24.5 + Math.random() * 3}%;animation-delay:${-Math.random() * 4}s`;
    stage.append(b);
    kit.on(b, 'click', () => {
      if (love) { b.classList.remove('is-shy'); void b.offsetWidth; b.classList.add('is-shy'); kit.say(w === 'حب' ? 'لا! هذا ما ينفقع، جرّبت قبلك.' : 'الدلع يبقى، هذا حق مكتسب.'); return; }
      kit.pop(b, b.offsetLeft + b.offsetWidth / 2, b.offsetTop + b.offsetHeight / 2);
      b.remove(); kit.count(words.length - --left, words.length);
      if (left === 5) kit.say('الجو صار أحسن، كمّلي.');
      if (!left) kit.win();
    });
  });
}

function words(stage, kit) {
  const right = ['أحبك', 'أكثر', 'من', 'الكبسة', 'يوم', 'الجمعة'], line = el('g-line'), bank = el('g-bank');
  let at = 0;
  stage.append(line, bank); kit.count(0, right.length);
  for (const w of mix(right)) {
    const b = el('g-word', w, 'button'); bank.append(b);
    kit.on(b, 'click', () => {
      if (w !== right[at]) { b.classList.remove('is-shy'); void b.offsetWidth; b.classList.add('is-shy'); kit.say(pick(['كذا الكبسة تحبني أنا!', 'الجملة زعلت، رتبيها صح.', 'قريبة، بس الرز ينتظر.'])); return; }
      b.disabled = true; line.append(el('g-said', w, 'span')); kit.count(++at, right.length);
      if (at === right.length) { kit.say('وهذا اعتراف خطير من سعودي.'); kit.after(900, kit.win); }
    });
  }
}

function cups(stage, kit) {
  const list = [0, 1, 2].map(() => el('g-cup', '🥤', 'button')), heart = el('g-hidden', '❤️');
  let at = [0, 1, 2], home = 1, round = 0, locked = true;
  const spot = (i) => `${17 + i * 33}%`;
  const place = () => { list.forEach((c, i) => { c.style.left = spot(at[i]); }); heart.style.left = spot(at[home]); };
  stage.append(heart, ...list); list.forEach((c, i) => c.setAttribute('aria-label', `كوب ${i + 1}`)); kit.count(0, 3);
  const lift = (i, up) => list[i].classList.toggle('is-lifted', up);
  const go = () => {
    locked = true; heart.hidden = false; place(); lift(home, true);
    kit.after(1000, () => {
      lift(home, false);
      kit.after(350, () => {
        heart.hidden = true;
        const steps = 4 + round * 2, speed = 430 - round * 80; let n = 0;
        stage.style.setProperty('--swap', `${speed - 60}ms`);
        const swap = () => {
          if (n++ === steps) { locked = false; kit.say('وين قلبي؟'); return; }
          const [a, b] = mix([0, 1, 2]); [at[a], at[b]] = [at[b], at[a]]; place(); kit.after(speed, swap);
        };
        swap();
      });
    });
  };
  list.forEach((c, i) => kit.on(c, 'click', () => {
    if (locked) return;
    locked = true; heart.hidden = false; place(); lift(i, true); lift(home, true);
    const ok = i === home;
    if (ok) kit.count(++round, 3);
    kit.say(ok ? pick(['لقيتيه! أصلًا هو عندك من زمان.', 'عينك ما تغلط على قلبي.']) : pick(['هذا كوب عصير، قلبي جنبه.', 'لا، بس عادي، كلي لك.']));
    kit.after(1300, () => { lift(i, false); lift(home, false); if (round === 3) kit.win(); else kit.after(350, go); });
  }));
  go();
}

function meter(stage, kit) {
  const dial = el('g-dial'), zone = el('g-zone'), pin = el('g-pin'), stop = el('btn btn-gold', 'وقّفي!', 'button');
  let t = 0, hits = 0, size = 26, from = 40, pos = 0, held = 0;
  const target = () => { from = 8 + Math.random() * (84 - size); zone.style.cssText = `left:${from}%;width:${size}%`; };
  dial.append(zone, pin); stage.append(el('g-ask', 'كم تحبيني؟'), dial, stop); target(); kit.count(0, 3);
  kit.frame((dt) => {
    if ((held -= dt) > 0) return;
    t += dt * (1.5 + hits * 0.35); pos = 50 - 50 * Math.cos(t * 1.6); pin.style.left = `${pos}%`;
  });
  kit.on(stop, 'click', () => {
    if (held > 0) return;
    held = 0.9;
    if (pos < from - 1.5 || pos > from + size + 1.5) { kit.say(pick([`${Math.round(pos)}%؟ المقياس خربان، مو أنتِ.`, 'المقياس متوتر، جربي مرة ثانية.', 'لا يسمعك قلبي، يزعل.'])); return; }
    kit.count(++hits, 3); size -= 5;
    kit.say(['بداية محترمة.', 'المقياس بدأ يعرق.', '1000%! انكسر المقياس.'][hits - 1]);
    if (hits === 3) { dial.classList.add('is-broken'); kit.after(1000, kit.win); } else kit.after(850, target);
  });
}

function plane(stage, kit) {
  const jet = el('g-jet', '✈️'), home = el('g-home', '👸🏻'), road = el('g-bar'), fill = el('g-fill'), clouds = [];
  let y = 0.5, v = 0, up = false, far = 0, wait = 0, safe = 0;
  road.append(fill); stage.append(jet, home, road);
  kit.on(stage, 'pointerdown', () => { up = true; });
  for (const n of ['pointerup', 'pointercancel']) kit.on(window, n, () => { up = false; });
  kit.on(window, 'keydown', (e) => { if (e.key === 'ArrowUp' || e.key === ' ') { e.preventDefault(); up = true; } });
  kit.on(window, 'keyup', () => { up = false; });
  kit.frame((dt) => {
    const H = stage.clientHeight - 30, W = stage.clientWidth, JX = W * 0.72;
    v += (up ? -1.9 : 1.5) * dt; v = Math.max(-0.75, Math.min(0.75, v)); y += v * dt;
    if (y < 0.07 || y > 0.9) { y = Math.max(0.07, Math.min(0.9, y)); v = 0; }
    jet.style.transform = `translate(${JX - 22}px, ${y * H - 22}px) rotate(${-135 - v * 30}deg)`;
    far += dt * 5; safe -= dt;
    // She waits on the left. The plane flies in the reading direction.
    home.style.transform = `translate(${far > 88 ? (far - 88) / 12 * (W * 0.3) - 50 : -80}px, ${y * H - 24}px)`;
    if ((wait -= dt) < 0 && far < 86) { wait = 1.5; const n = el('g-cloud', pick(['☁️', '🌧️', '☁️', '🐦'])); stage.append(n); clouds.push({ n, x: -60, y: 0.08 + Math.random() * 0.8 }); }
    for (const c of [...clouds]) {
      c.x += W * 0.34 * dt; c.n.style.transform = `translate(${c.x}px, ${c.y * H - 24}px)`;
      if (c.x > W + 60) { c.n.remove(); clouds.splice(clouds.indexOf(c), 1); } else if (safe <= 0 && Math.abs(c.x + 20 - JX) < 34 && Math.abs(c.y - y) * H < 34) {
        safe = 1.6; far = Math.max(0, far - 7); jet.classList.add('is-hit'); kit.after(500, () => jet.classList.remove('is-hit'));
        kit.say(pick(['مطب هوائي! تمسّكي بيدي.', 'الغيمة غيرانة منك.', 'الكابتن يعتذر، كان يفكر فيك.']));
      }
    }
    fill.style.width = `${Math.min(100, far)}%`;
    if (far >= 100) kit.win();
  });
}

function hold(stage, kit) {
  const big = el('g-heart', '', 'button'), fill = el('g-heart-fill'), num = el('g-heart-num', '0%');
  const lines = [[100, 'كملت 100%؟ لا، توّنا بدينا.'], [300, 'هذا فوق المسموح طبيًا.'], [550, 'القلب يطلب زيادة مساحة.'], [800, 'وزارة الحب تراقب الوضع.']];
  let v = 0, on = false, said = 0;
  big.append(fill, num); big.setAttribute('aria-label', 'اضغطي مطوّلًا'); stage.append(big);
  kit.on(big, 'pointerdown', () => { on = true; });
  for (const n of ['pointerup', 'pointercancel', 'blur']) kit.on(window, n, () => { on = false; });
  kit.on(big, 'keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); on = true; } });
  kit.on(big, 'keyup', () => { on = false; });
  kit.on(big, 'contextmenu', (e) => e.preventDefault());
  kit.frame((dt) => {
    v = Math.max(0, v + (on ? 170 : -60) * dt);
    fill.style.height = `${Math.min(100, v / 10)}%`; num.textContent = `${Math.floor(Math.min(1000, v))}%`;
    big.style.scale = 1 + Math.min(0.22, v / 4500);
    while (said < lines.length && v >= lines[said][0]) kit.say(lines[said++][1]);
    if (v >= 1000) kit.win();
  });
}

/** title, how to play, picture on the map, game */
export const levels = [
  ['صيد القلوب', 'حرّكي السلة، واجمعي 12 قلب. وانتبهي من البصل!', '🧺', hearts],
  ['السؤال الصعب', 'سؤال واحد بس. جاوبي بصراحة، إذا قدرتي.', '🙈', runaway],
  ['ذاكرة القلب', 'اقلبي الكروت، ولقي كل اثنين لبعض.', '🃏', memory],
  ['صحّيه من النوم', 'نايم وعنده موعد معك! اضغطي عليه بسرعة.', '😴', wake],
  ['فقّعي الزعل', 'فقّعي كل شي مزعج، واتركي الحلو.', '🫧', moods],
  ['رتّبي الاعتراف', 'الكلام تلخبط من الربكة. رتبيه بالترتيب.', '💬', words],
  ['وين قلبي؟', 'راقبي الكوب اللي تحته قلبي. لا ترمشين.', '🥤', cups],
  ['مقياس الحب', 'وقّفي المؤشر على اللون الذهبي 3 مرات.', '🌡️', meter],
  ['طيارتي لك', 'اضغطي مطوّلًا عشان ترتفع الطيارة، واتركيها تنزل.', '✈️', plane],
  ['القلب الأخير', 'حطي إصبعك على القلب، ولا ترفعينه لين يمتلي.', '❤️‍🔥', hold],
];
