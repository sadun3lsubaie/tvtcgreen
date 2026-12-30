// A tour of Egypt: 12 real places on cards that she swipes, and a stamp for each one. Then a New Year card that she can send.
import { el, load, save, wrap, keeper, drop, pop } from './kit.js';
const src = (i) => `land/${String(i + 1).padStart(2, '0')}.jpg`, COLORS = ['#ffcf6b', '#7fb7ff', '#ff5f7e', '#8fe0c0', '#c9a2ff'];

/** Swiper moves the cards. It loads only when she opens this room. */
const swiper = () => (window.Swiper ? Promise.resolve(window.Swiper) : new Promise((ok) => { document.head.append(el('link', { rel: 'stylesheet', href: 'lib/swiper-bundle.min.css' })); const s = el('script', { src: 'lib/swiper-bundle.min.js' }); s.onload = () => ok(window.Swiper ?? null); s.onerror = () => { s.remove(); ok(null); }; document.head.append(s); }));

export function egypt(box, { gift: { egypt: w, name }, still, ding, cheer }) {
  const all = w.places.length, got = new Set(load('stamps', []).filter((i) => i < all)); let deck = null, alive = true, at = -1;
  const title = el('h3', { class: 'place-name' }), text = el('p', { class: 'say', 'aria-live': 'polite' }, w.start), slides = w.places.map(([n], i) => el('div', { class: 'swiper-slide' }, el('img', { src: i < 2 ? src(i) : '', 'data-src': src(i), alt: n }), el('i', { class: 'stamp', 'aria-hidden': 'true' }, el('b', {}, w.places[i][1]), n))), stack = el('div', { class: 'swiper', dir: 'rtl' }, el('div', { class: 'swiper-wrapper' }, slides));
  const pass = el('div', { class: 'passport', role: 'group', 'aria-label': 'جواز سفرك' }, w.places.map(([n, icon], i) => el('button', { type: 'button', 'aria-label': n, on: { click: () => go(i) } }, icon))), next = el('button', { type: 'button', class: 'btn', id: 'next-place', on: { click: () => go((at + 1) % all) } }, 'المكان اللي بعده'), done = el('p', { class: 'end', hidden: true }, w.end);
  const load2 = (i) => { const im = slides[i]?.firstChild; if (im && !im.getAttribute('src')) im.src = im.dataset.src; }, go = (i) => (deck ? deck.slideTo(i, still ? 0 : 350) : show(i));
  function show(i) {
    if (i === at || !alive) return; at = i; for (const k of [i, i + 1, i + 2, i - 1]) load2(k); title.textContent = w.places[i][0]; text.textContent = w.places[i][2]; pop(text); const first = !got.has(i); got.add(i); save('stamps', [...got]); slides[i].classList.add('stamped'); ding(i % 9);
    [...pass.children].forEach((b, k) => { b.classList.toggle('got', got.has(k)); if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); if (got.size === all) { done.hidden = false; if (first) cheer(); }
  }
  const card = el('section', { class: 'card-maker' }); box.append(stack, title, text, el('div', { class: 'row' }, next), pass, done, card, el('p', { class: 'small' }, w.credits)); postcard(card, w, name);
  swiper().then((S) => { if (!alive) return; if (S) { deck = new S(stack, { effect: 'cards', grabCursor: true, speed: still ? 0 : 350, cardsEffect: { perSlideOffset: 7, perSlideRotate: 2, slideShadows: false }, on: { slideChange: (s) => show(s.activeIndex) } }); } else stack.classList.add('flat'); show(0); });
  return () => { alive = false; deck?.destroy(true, false); };
}

function postcard(box, words, name) {
  // Each place has its own greeting. The other greetings are good for all places.
  let photo = 0, line = 0, turn = 0; const out = el('img', { class: 'postcard', id: 'postcard', alt: 'بطاقة رأس السنة' }), note = el('p', { class: 'small', 'aria-live': 'polite' }), k = keeper(out, note), next = (what) => { if (what) { photo = (photo + 1) % words.places.length; line = 0; } else line = (line + 1) % (words.lines.length + 1); make(); };
  async function make() {
    const mine = ++turn, im = new Image(); im.src = src(photo); try { await im.decode(); await document.fonts.load('700 40px Messiri', name); } catch { note.textContent = 'الصورة ما وصلت. جربي غيرها.'; return; } if (mine !== turn) return;
    const W = 1080, H = 1350, c = el('canvas', { width: W, height: H }), x = c.getContext('2d'), z = Math.max(W / im.width, H / im.height); x.drawImage(im, (W - im.width * z) / 2, (H - im.height * z) / 2, im.width * z, im.height * z); const g = x.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, 'rgba(30,5,18,0)'); g.addColorStop(0.55, 'rgba(30,5,18,.72)'); g.addColorStop(1, 'rgba(30,5,18,.94)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.textAlign = 'center'; x.direction = 'rtl'; x.font = '700 150px Messiri, sans-serif'; x.fillStyle = '#ffd27a'; x.fillText('2027', W / 2, 1030); x.font = '700 66px Messiri, sans-serif'; x.fillStyle = '#fff'; wrap(x, line ? words.lines[line - 1] : words.places[photo][3], 860).forEach((r, i) => x.fillText(r, W / 2, 1150 + i * 88)); COLORS.forEach((q, i) => drop(x, W / 2 + (i - 2) * 56, 1256, i === 2 ? 21 : 15, q)); x.strokeStyle = 'rgba(255,210,122,.7)'; x.lineWidth = 3; x.strokeRect(36, 36, W - 72, H - 72); k.set(c);
  }
  box.append(el('h3', {}, 'بطاقة رأس السنة'), out, el('div', { class: 'row' }, el('button', { type: 'button', class: 'plain', id: 'card-photo', on: { click: () => next(true) } }, 'صورة ثانية'), el('button', { type: 'button', class: 'plain', id: 'card-line', on: { click: () => next(false) } }, 'كلام ثاني')), el('button', { type: 'button', class: 'btn', id: 'card-keep', on: { click: () => k.keep() } }, 'احفظي البطاقة أو أرسليها'), note); make();
}
