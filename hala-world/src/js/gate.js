// The gate. The garden behind it has no private words. The words are in gift.bin, and the password opens them.
import { openGarden } from './walk.js';
import { ready } from './kit.js';
import { startMusic } from './music.js';
import { begin } from './app.js';

const $ = (id) => document.getElementById(id), KEY = 'garden_key', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = ['#f48fb1', '#ffa384', '#f4577e', '#b794f0', '#ffcf4d', '#fff1ee', '#7cc3ec', '#e5304f', '#ff8fb8'];
const garden = openGarden($('garden'), { colors: COLORS, still });
ready().catch(() => {});

let packed = null;
const pack = () => (packed ??= fetch('gift.bin').then((r) => { if (!r.ok) throw new Error('gift.bin'); return r.arrayBuffer(); }).catch((e) => { packed = null; throw e; }));
pack().catch(() => {});
async function keyFrom(password) {
  const salt = (await pack()).slice(0, 16), base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFKC').trim()), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, base, 256));
}
/** Returns null when the key is wrong. */
async function unlock(raw) {
  const data = await pack(), key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(16, 28) }, key, data.slice(28)))); } catch { return null; }
}

const input = $('password'), error = $('gate-error'), button = $('enter');
$('reveal').addEventListener('click', (e) => { const show = input.type === 'password'; input.type = show ? 'text' : 'password'; e.currentTarget.textContent = show ? 'إخفاء' : 'إظهار'; e.currentTarget.setAttribute('aria-pressed', String(show)); input.focus(); });
$('gate-form').addEventListener('submit', async (e) => {
  e.preventDefault(); button.disabled = true; button.textContent = 'لحظة…'; error.hidden = true;
  startMusic(); // her touch permits the sound, so ask for it here
  try {
    const raw = await keyFrom(input.value), gift = await unlock(raw);
    if (gift) { await ready(); try { sessionStorage.setItem(KEY, [...raw].join()); } catch { /* she types it again after a reload */ } input.blur(); begin(gift, garden, still, true); return; }
    error.textContent = 'مو هذي الكلمة. جربي مرة ثانية.';
  } catch (x) { console.error(x); error.textContent = 'الاتصال ضعيف. جربي بعد شوي.'; }
  error.hidden = false; button.disabled = false; button.textContent = 'افتحي الباب'; startMusic(false);
});
let saved = null; try { saved = sessionStorage.getItem(KEY); } catch { /* private mode */ }
if (saved) Promise.all([unlock(new Uint8Array(saved.split(',').map(Number))), ready()]).then(([gift]) => gift && begin(gift, garden, still, false)).catch(() => {});
