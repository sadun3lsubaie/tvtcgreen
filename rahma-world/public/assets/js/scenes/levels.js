// The level map, and the frame around each small game. The progress stays on her phone.
import { $, cfg, gsap, motion, store } from '../lib/env.js';
import { confetti, sparkle, stopSparks } from '../lib/sparks.js';
import { levels } from './levels-play.js';

let done = 0, at = 0, stops = [], panel;

export function stopLevel() { for (const s of stops) s(); stops = []; $('level-stage').replaceChildren(); }

function map() {
  stopLevel();
  done = Math.min(levels.length, Number(store.get('rahma_levels', 0)) || 0);
  $('level-map').replaceChildren(...levels.map(([title, , icon], i) => {
    const li = document.createElement('li'), b = document.createElement('button'), face = document.createElement('span'), name = document.createElement('b');
    b.type = 'button'; b.className = i < done ? 'is-done' : i === done ? 'is-now' : ''; b.disabled = i > done;
    face.textContent = i > done ? '🔒' : icon; face.setAttribute('aria-hidden', 'true');
    name.textContent = `${i + 1}. ${title}`;
    b.append(face, name); b.onclick = () => open(i); li.append(b);
    return li;
  }));
  $('level-all').hidden = done < levels.length;
  panel('intro');
}

function open(i) {
  stopLevel(); stopSparks();
  at = i;
  const [title, how, , play] = levels[i], stage = $('level-stage');
  $('level-title').textContent = `${i + 1}. ${title}`; $('level-how').textContent = how;
  $('level-say').textContent = ''; $('level-count').textContent = ''; $('level-win').hidden = true; $('level-skip').hidden = false;
  stage.hidden = false; stage.className = 'level-stage'; panel('level');
  $('level-title').focus({ preventScroll: true });
  document.querySelector('[data-panel=level]').scrollIntoView({ block: 'start', behavior: motion() === 'off' ? 'auto' : 'smooth' });
  let over = false;
  const kit = {
    say(line) { $('level-say').textContent = line; },
    count(n, total) { $('level-count').textContent = `${n} من ${total}`; },
    on(target, type, fn) { const f = (e) => { if (!over) fn(e); }; target.addEventListener(type, f); stops.push(() => target.removeEventListener(type, f)); },
    after(ms, fn) { const t = setTimeout(() => { if (!over) fn(); }, ms); stops.push(() => clearTimeout(t)); },
    frame(fn) {
      let id = 0, last = performance.now();
      const loop = (now) => { if (over) return; fn(Math.min(0.05, (now - last) / 1000)); last = now; if (!over) id = requestAnimationFrame(loop); };
      id = requestAnimationFrame(loop); stops.push(() => { over = true; cancelAnimationFrame(id); });
    },
    pop(_, x, y) { const b = stage.getBoundingClientRect(); sparkle(b.x + x, b.y + y, 12); },
    win() { if (over) return; over = true; won(); },
  };
  stops.push(() => { over = true; });
  play(stage, kit);
}

function won() {
  stopLevel();
  if (at >= done) { done = at + 1; store.set('rahma_levels', done); }
  const last = at === levels.length - 1;
  $('level-stage').hidden = true; $('level-skip').hidden = true; $('level-say').textContent = ''; $('level-count').textContent = '';
  $('level-icon').textContent = levels[at][2];
  $('level-line').textContent = cfg.levels.lines[at];
  $('level-final').textContent = cfg.levels.final; $('level-final').hidden = !last;
  $('level-next').hidden = last; $('level-win').hidden = false;
  confetti(last ? 190 : 70);
  if (gsap() && motion() !== 'off') gsap().from('#level-win > *', { autoAlpha: 0, y: 18, duration: 0.5, stagger: 0.09, ease: 'power2.out' });
  $('level-line').focus({ preventScroll: true });
}

export function setupLevels(show) {
  panel = show;
  $('level-next').onclick = () => open(at + 1);
  $('level-back').onclick = map;
  $('level-skip').onclick = won;
  map();
}
export { map as levelMap };
