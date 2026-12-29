// The walk: the page scrolls, the world moves, and each station opens a room.
import { el, load, save } from './kit.js';
import { startMusic, musicOn, ding, cheer, rain } from './music.js';
import { rooms } from './rooms.js';

const BACK = { letter: 'mug', mood: 'rays', jar: 'dawn', cup: 'coffee', madinah: 'dusk', games: 'rutab', perfume: 'lavender', lantern: 'stars', surprise: 'stars' };

export function begin(gift, world, still, first) {
  const names = gift.stations.map((s) => s.id), all = names.length, seen = new Set(load('seen', []).filter((s) => names.includes(s)));
  document.title = gift.intro.title; document.getElementById('gate').remove(); document.body.className = 'at-world';
  const last = gift.gate, tops = [];

  // The greeting knows the time of day from her phone, and it changes when she comes back.
  const hour = new Date().getHours(), part = hour < 4 ? 4 : hour < 11 ? 0 : hour < 16 ? 1 : hour < 20 ? 2 : 3, visits = load('visits', 0) + (first ? 1 : 0); save('visits', visits);
  const today = gift.jar.drops[Math.floor(Date.now() / 864e5) % gift.jar.drops.length], hello = visits > 1 ? el('p', { class: 'today' }, `${gift.intro.again} كلمة اليوم: ${today}`) : el('p', {}, gift.intro.text);
  const intro = el('section', { class: 'stop first', id: 'start' }, el('div', { class: 'hello' }, el('h1', {}, gift.intro.title), el('p', { class: 'hour' }, gift.intro.hours[part]), hello, el('p', { class: 'hint' }, 'اسحبي لفوق، وامشي مع المطر')));
  const cards = gift.stations.map((s, i) => { const button = el('button', { class: 'btn', type: 'button', id: `open-${s.id}`, on: { click: () => open(s.id) } }, s.button), mark = el('p', { class: 'mark' }); return { button, mark, node: el('section', { class: 'stop', id: `stop-${s.id}` }, el('div', { class: 'card', css: { '--tone': s.color } }, el('h2', {}, s.title), el('p', {}, s.text), button, mark)) }; });
  const heart = el('button', { class: 'btn', type: 'button', id: 'open-heart', on: { click: finale } }, last.button), heartText = el('p', {}), dots = el('div', { class: 'lamps', 'aria-hidden': 'true' }, gift.stations.map((s) => el('i', { css: { '--tone': s.color } })));
  const end = el('section', { class: 'stop last', id: 'stop-heart' }, el('div', { class: 'card', css: { '--tone': last.color } }, el('h2', {}, last.title), dots, heartText, heart));
  const main = el('main', { id: 'walk' }, intro, cards.map((c) => c.node), end);
  const map = el('nav', { class: 'map', 'aria-label': 'محطات العالم' }, [...gift.stations, { id: 'heart', ...last }].map((s) => el('a', { href: `#stop-${s.id}`, 'aria-label': s.title, css: { '--tone': s.color }, on: { click: (e) => { e.preventDefault(); document.getElementById(`stop-${s.id}`).scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); } } }, el('i'))));
  const music = el('button', { id: 'music', class: 'music', type: 'button', 'aria-label': 'الموسيقى', 'aria-pressed': String(musicOn()), on: { click: () => startMusic(!musicOn()) } }, el('i'), el('i'), el('i'));
  document.body.append(main, map, music);
  document.fonts?.load('700 120px Messiri', gift.name).then(() => world.write(gift.name, 'Messiri')).catch(() => {});

  function paint(fast) {
    gift.stations.forEach((s, i) => { const on = seen.has(s.id); world.bloom(i, on, fast); cards[i].mark.textContent = on ? 'نوّرت' : ''; cards[i].node.classList.toggle('done', on); map.children[i].classList.toggle('done', on); dots.children[i].classList.toggle('done', on); });
    const ready = seen.size === all; heart.disabled = !ready; heartText.textContent = ready ? last.ready : `${last.wait} نوّر منها ${seen.size} من ${all}.`; world.bloom(all, ready, fast); map.lastChild.classList.toggle('done', ready);
  }
  // The place of the camera comes from the scroll. The page keeps its normal scroll.
  const stops = [...main.children], measure = () => { tops.length = 0; for (const s of stops) tops.push(s.offsetTop + s.offsetHeight - innerHeight); };
  function walk() {
    const y = scrollY; let i = 0; while (i < tops.length - 1 && y >= tops[i + 1]) i++;
    const f = i < tops.length - 1 ? (y - tops[i]) / (tops[i + 1] - tops[i]) : 0, at = i + Math.max(0, Math.min(1, f)) - 1; world.walk(at); rain(Math.max(0, Math.min(1, 1 - (at + 0.2) / 1.7)));
    const near = Math.round(at); [...map.children].forEach((a, k) => (k === near ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }
  addEventListener('scroll', walk, { passive: true }); new ResizeObserver(() => { measure(); walk(); }).observe(main); addEventListener('resize', () => { measure(); walk(); });

  // The rooms.
  const title = el('h2', { id: 'room-title', tabIndex: -1 }), body = el('div', { class: 'room-body' }), close = el('button', { class: 'close', type: 'button', on: { click: () => shut() } }, 'رجوع'), back = el('img', { class: 'back', alt: '' }), room = el('dialog', { class: 'room', 'aria-labelledby': 'room-title' }, back, el('header', {}, title, close), body);
  document.body.append(room); let leave = null, current = null, pushed = false;
  room.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  function open(id) {
    const s = gift.stations.find((x) => x.id === id) ?? { id, title: gift.surprise.title, color: last.color }; if (current || !rooms[id]) return; current = id;
    title.textContent = s.title; body.replaceChildren(); room.className = `room room-${id}`; back.src = `bg/${BACK[id]}.jpg`; room.style.setProperty('--tone', s.color); room.showModal(); room.scrollTop = 0; title.focus({ preventScroll: true }); document.body.classList.add('covered');
    leave = rooms[id](body, { gift, still, ding, cheer }) ?? null; world.sleep(true);
    try { history.pushState({ room: id }, ''); pushed = true; } catch { pushed = false; }
  }
  function shut(fromBack) {
    if (!current) return; const id = current, i = names.indexOf(id); current = null; leave?.(); leave = null; room.close(); body.replaceChildren(); document.body.classList.remove('covered'); world.sleep(false);
    if (pushed && !fromBack) { pushed = false; history.back(); }
    if (i >= 0 && !seen.has(id)) { seen.add(id); save('seen', [...seen]); setTimeout(() => { paint(); ding(i); }, 350); }
    if (id === 'surprise') { world.lift(false); end.classList.remove('up'); }
    document.getElementById(i >= 0 ? `open-${id}` : 'open-heart')?.focus({ preventScroll: true });
  }
  addEventListener('popstate', () => { if (current) { pushed = false; shut(true); } });
  let busy = false;
  function finale() {
    if (busy || seen.size < all) return; busy = true; end.scrollIntoView({ block: 'end' }); end.classList.add('up'); world.lift(true); cheer();
    const read = el('button', { class: 'btn read', type: 'button', id: 'read', on: { click: () => { read.remove(); busy = false; open('surprise'); } } }, 'اقري المكتوب');
    setTimeout(() => { document.body.append(read); read.focus({ preventScroll: true }); }, !still ? 4300 : 300);
  }
  world.enter(first); paint(true); measure(); try { history.scrollRestoration = 'manual'; } catch { /* old browser */ } if (first) scrollTo(0, 0); walk();
}
