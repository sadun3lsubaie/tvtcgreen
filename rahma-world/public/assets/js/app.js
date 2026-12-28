// Moves between the scenes. Each scene is a module that loads when she opens it.
import { cfg, $, api, gsap, lockText, motion, secs, text, toast } from './lib/env.js';
import { startStars } from './lib/stars.js';
import { openSky, theSky } from './lib/sky.js';
import { chime } from './lib/music.js';
import { fireworks, stopSparks } from './lib/sparks.js';
import { everySecond, left, parts as remaining } from './lib/clock.js';
import { musicOn, musicWanted, setMusic } from './lib/music.js';

const scenes = Object.fromEntries([...document.querySelectorAll('[data-scene]')].map((el) => [el.dataset.scene, el]));
const order = [...cfg.sections, ...(scenes.surprise ? ['surprise'] : [])];
const modules = {};
const visited = new Set(cfg.visited);
let current = null, turn = 0, surprise = null, scrollMap = 0;

const nameOf = (slug) => document.querySelector(`[data-go="${slug}"] .star-name`)?.textContent ?? '';

const ctx = {
  go, nameOf, get surprise() { return surprise; }, get visited() { return visited; },
  startMusic: () => { if (musicWanted() && !musicOn()) setMusic(true); },
};

async function load(slug) {
  if (slug === 'world') return null;
  modules[slug] ??= import(`./scenes/${slug}.js`);
  try { return await modules[slug]; } catch (e) { delete modules[slug]; throw e; }
}

/** She flies from one section to the next one: the page opens, the stars run, and the new page comes from far. */
function flight(from, origin) {
  const g = gsap(), sky = theSky(), speed = { v: 0 }, set = () => { if (sky) sky.flight = speed.v; };
  const x = origin?.x ?? innerWidth / 2, y = (origin?.y ?? innerHeight / 2) + scrollY;
  chime();
  return {
    away: () => {
      g.to(speed, { v: 1, duration: 0.6, ease: 'power2.in', onUpdate: set });
      if (!from) return Promise.resolve();
      g.set(from, { transformOrigin: `${x}px ${y}px` });
      return g.to(from, { scale: 1.5, autoAlpha: 0, duration: 0.55, ease: 'power2.in' }).then(() => g.set(from, { clearProps: 'all' }));
    },
    arrive: (to) => {
      g.to(speed, { v: 0, duration: 1.1, ease: 'power2.out', onUpdate: set, overwrite: true });
      g.fromTo(to, { scale: 0.86, autoAlpha: 0, transformOrigin: '50% 40vh' }, { scale: 1, autoAlpha: 1, duration: 0.95, ease: 'power3.out', clearProps: 'all' });
    },
    stop: () => { g.killTweensOf(speed); speed.v = 0; set(); },
  };
}

/** The colours of the sky and the shape of the stars for a section. */
function dress(slug) {
  const sky = theSky(), at = scenes[slug].querySelector('[data-form]');
  document.body.dataset.scene = slug;
  if (!sky) return;
  sky.mood(slug); sky.shape(at?.dataset.form, at);
}

/** Changes the scene. A newer request cancels an older one. */
async function go(slug, { origin = null, push = true, instant = false } = {}) {
  if (!scenes[slug]) slug = 'world';
  if (slug === current) return;
  const mine = ++turn, animated = !instant && motion() !== 'off' && gsap();
  const leaving = current, trip = animated ? flight(leaving && scenes[leaving], origin) : null;
  try {
    const [mod] = await Promise.all([load(slug), trip?.away()]);
    if (mine !== turn) { trip?.stop(); return; }
    if (leaving) {
      (await modules[leaving])?.leave?.();
      if (leaving === 'world') scrollMap = scrollY;
      scenes[leaving].hidden = true;
    }
    stopSparks();
    current = slug;
    scenes[slug].hidden = false;
    scrollTo(0, slug === 'world' ? scrollMap : 0);
    if (push) history[leaving ? 'pushState' : 'replaceState'](null, '', slug === 'entrance' ? location.pathname + location.search : `#${slug}`);
    frame(slug); dress(slug);
    trip?.arrive(scenes[slug]);
    if (leaving) scenes[slug].querySelector('[tabindex="-1"]')?.focus({ preventScroll: true });
    await mod?.enter?.(scenes[slug], ctx);
    if (cfg.sections.includes(slug)) visit(slug);
  } catch (e) {
    console.error(e); toast(e);
    if (!current) { current = 'world'; scenes.world.hidden = false; frame('world'); }
    trip?.stop();
  }
}

function frame(slug) {
  const inside = order.includes(slug);
  $('dock').hidden = !inside;
  if (inside) {
    const i = order.indexOf(slug);
    for (const [id, target] of [['dock-prev', order[i - 1]], ['dock-next', order[i + 1]]]) {
      const a = $(id);
      a.style.visibility = target ? '' : 'hidden';
      a.href = `#${target ?? 'world'}`; a.dataset.go = target ?? 'world'; a.textContent = target ? nameOf(target) : '';
    }
  }
  if (slug === 'world') paintMap();
}

async function visit(slug) {
  visited.add(slug);
  try { surprise = (await api('visit', { section: slug })).surprise; } catch { /* the next visit tries again */ }
  if (current === 'world') paintMap();
}

/** Each star owns the part of the letter around it. A visited star lights its part. */
let parts = null;
/** Puts the sections on the heart, from the top right, with the same space to both sides. */
function placeStars() {
  const at = { 1: [180], 2: [90, 270], 3: [60, 180, 300], 4: [52, 122, 238, 308], 5: [0, 62, 122, 238, 298], 6: [50, 92, 131, 229, 268, 310], 7: [0, 50, 92, 131, 229, 268, 310] }[cfg.sections.length];
  document.querySelectorAll('.star[data-i]').forEach((el, i, all) => {
    const t = ((at?.[i] ?? ((i + 0.5) * 360) / all.length) * Math.PI) / 180;
    const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    el.style.left = `${50 + 2.6 * x}%`; el.style.top = `${8 + (12.5 - y) * 2.72}%`;
  });
}
function mapLine() {
  const path = $('map-lit'), length = path.getTotalLength();
  const box = document.querySelector('.map').getBoundingClientRect(), points = [];
  for (let i = 0; i <= 200; i++) points.push(path.getPointAtLength((length * i) / 200));
  parts ??= cfg.sections.map((slug) => {
    const d = document.querySelector(`.star[data-go="${slug}"] .star-dot`).getBoundingClientRect();
    const x = ((d.x + d.width / 2 - box.x) / box.width) * 100, y = ((d.y + d.height / 2 - box.y) / box.height) * 100;
    const far = points.map((p) => (p.x - x) ** 2 + (p.y - y) ** 2);
    return { slug, at: far.indexOf(Math.min(...far)) / 2 };
  }).sort((a, b) => a.at - b.at);
  let from = 0;
  return parts.map((p, i) => {
    const to = i < parts.length - 1 ? (p.at + parts[i + 1].at) / 2 : 100, size = (to - from).toFixed(2);
    from = to;
    return visited.has(p.slug) ? `${size} 0` : `0 ${size}`;
  }).join(' ');
}

/** Lights the visited stars and their parts of the letter. */
function paintMap() {
  const total = cfg.sections.length, n = cfg.sections.filter((s) => visited.has(s)).length;
  for (const a of document.querySelectorAll('.star[data-go]')) a.classList.toggle('is-lit', visited.has(a.dataset.go));
  if (total) {
    const line = mapLine();
    if (gsap()) gsap().to('#map-lit', { strokeDasharray: line, duration: secs(1.4), ease: 'power2.inOut', overwrite: true });
    else $('map-lit').style.strokeDasharray = line;
  }
  const last = document.querySelector('.star-last'), open = Boolean(surprise?.enabled && surprise.unlocked);
  last?.classList.toggle('is-open', open);
  if (!n && !open) return;
  let line = n === total ? text('allLit') : text('progress', { n, total });
  if (last && surprise) {
    line += '. ' + (open ? text('surpriseReady') : lockText(surprise));
  }
  $('map-status').textContent = line;
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-go]');
  if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  const r = a.getBoundingClientRect();
  go(a.dataset.go, { origin: { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 24) } });
});
addEventListener('popstate', () => go(location.hash.slice(1) || 'world', { push: false }));

const musicButton = $('music');
if (cfg.music !== 'off') {
  musicButton.hidden = false;
  musicButton.addEventListener('click', () => setMusic(!musicOn()));
}

// The live countdown on the map. It also greets her when the year changes in another scene.
if (scenes.newyear) {
  const chip = $('chip-time'), two = (n) => String(n).padStart(2, '0');
  let waiting = null;
  everySecond(() => {
    const p = remaining(), here = left() <= 0;
    if (here && waiting && current !== 'newyear') { toast(text('arrived')); fireworks(9); }
    waiting = !here;
    $('year-chip').classList.toggle('is-here', here);
    chip.textContent = here ? text('chipNow') : `${p.days ? `${p.days}:` : ''}${two(p.hours)}:${two(p.minutes)}:${two(p.seconds)}`;
    chip.dir = here ? 'auto' : 'ltr';
  });
}

placeStars();
const sky = await openSky($('sky'), { motion: motion(), name: cfg.name, year: cfg.year });
if (!sky) startStars($('stars'), motion() !== 'off');
if (window.gsap && window.ScrollTrigger) gsap().registerPlugin(window.ScrollTrigger);
visit('');
visited.delete('');
const wanted = location.hash.slice(1);
go(wanted && scenes[wanted] ? wanted : cfg.entrance ? 'entrance' : 'world', { instant: true });
