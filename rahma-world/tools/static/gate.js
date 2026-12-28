// The static version of the gift. All words are in gift.bin. The browser opens it with her password.
import { startStars } from './lib/stars.js';
import { openSky } from './lib/sky.js';

const $ = (id) => document.getElementById(id), KEY = 'rahma_key', VISITED = 'rahma_visited';
const off = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
const sky = openSky($('sky'), { motion: off ? 'off' : document.documentElement.dataset.motion }).then((s) => {
  if (s) { s.mood('gate'); s.shape('heart', $('gate-heart')); } else startStars($('stars'), !off);
  return s;
}).catch(() => null);

let packed = null;
const pack = () => (packed ??= fetch('gift.bin').then((r) => { if (!r.ok) throw new Error('gift.bin'); return r.arrayBuffer(); }).catch((e) => { packed = null; throw e; }));
pack().catch(() => {});

async function keyFrom(password) {
  const salt = (await pack()).slice(0, 16), text = new TextEncoder().encode(password.normalize('NFKC').trim());
  const base = await crypto.subtle.importKey('raw', text, 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, base, 256));
}
/** Returns null when the key is wrong. */
async function unlock(raw) {
  const data = await pack(), key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(16, 28) }, key, data.slice(28)))); } catch { return null; }
}
const script = (src) => new Promise((done, fail) => { document.head.append(Object.assign(document.createElement('script'), { src, onload: done, onerror: fail })); });

/** Answers the requests that the PHP server answers in the full version. */
async function serve(gift) {
  const read = () => { try { return JSON.parse(localStorage.getItem(VISITED)) ?? []; } catch { return []; } };
  const seen = new Set(read().filter((s) => gift.sections.includes(s))), picks = new Map(), real = window.fetch.bind(window), all = gift.sections.length;
  const state = () => ({ enabled: true, unlocked: seen.size >= all, mode: 'explore', visited: seen.size, required: all, at: null });
  // The host sends its own time. It is correct to one second, so use it only when the clock of the phone is wrong.
  const now = async () => {
    const res = await real('robots.txt', { method: 'HEAD', cache: 'no-store' }), server = Date.parse(res.headers.get('Date')), phone = Date.now();
    return Math.abs(server + 500 - phone) > 2500 ? server + 500 : phone;
  };
  const answers = {
    time: async () => ({ now: await now().catch(() => Date.now()) }),
    visit: (b) => {
      const s = b.get('section');
      if (gift.sections.includes(s)) { seen.add(s); try { localStorage.setItem(VISITED, JSON.stringify([...seen])); } catch { /* not essential */ } }
      return { surprise: state() };
    },
    reasons: () => gift.reasons,
    'game/start': () => { picks.clear(); return { questions: gift.questions }; },
    'game/answer': (b) => { const q = Number(b.get('question')), correctId = gift.right[q], correct = Number(b.get('answer')) === correctId; if (!picks.has(q)) picks.set(q, correct); return { correct, correctId }; },
    'game/finish': () => { const score = [...picks.values()].filter(Boolean).length, total = gift.questions.length; return { score, total, reward: gift.reward, message: gift.messages[score === total ? 'high' : score * 2 >= total ? 'mid' : 'low'] }; },
    surprise: () => gift.surprise,
  };
  window.fetch = async (url, options = {}) => {
    const name = String(url).match(/^\/api\/(.+)$/)?.[1];
    if (!answers[name]) return real(url, options);
    return new Response(JSON.stringify({ ok: true, ...await answers[name](options.body ?? new URLSearchParams()) }), { headers: { 'Content-Type': 'application/json' } });
  };
  return { visited: [...seen], now: (await answers.time()).now };
}
async function start(gift, first) {
  const site = await serve(gift);
  (await sky)?.dispose(); // the page of the gift opens its own sky
  document.body.className = 'world-body';
  document.body.innerHTML = gift.html;
  const config = $('config');
  config.textContent = JSON.stringify({ ...JSON.parse(config.textContent), ...site, entrance: first });
  await script('js/vendor/gsap.min.js'); await script('js/vendor/ScrollTrigger.min.js');
  await import('./app.js');
}

// Some page frames refuse history changes. The scenes must still open.
for (const name of ['pushState', 'replaceState']) {
  const real = history[name].bind(history);
  history[name] = (...args) => { try { real(...args); } catch { /* the frame refused it */ } };
}

const input = $('password'), form = document.querySelector('.gate-form'), error = $('gate-error'), button = form.querySelector('.btn');
$('reveal').addEventListener('click', (e) => {
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  e.currentTarget.setAttribute('aria-pressed', String(show));
  input.focus();
});
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  button.disabled = true; error.hidden = true;
  try {
    const raw = await keyFrom(input.value), gift = await unlock(raw);
    if (gift) { try { sessionStorage.setItem(KEY, [...raw].join()); } catch { /* she types it again after a reload */ } await start(gift, true); return; }
    error.textContent = error.dataset.wrong;
  } catch (x) { console.error(x); error.textContent = error.dataset.net; }
  error.hidden = false; button.disabled = false;
});
// A reload in the same tab opens the same place again.
let saved = null;
try { saved = sessionStorage.getItem(KEY); } catch { /* private mode */ }
if (saved) unlock(new Uint8Array(saved.split(',').map(Number))).then((gift) => gift && start(gift, false)).catch(() => {});
