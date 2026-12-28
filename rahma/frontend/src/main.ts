// Keep this file separate from the journey: PHP adds a version to its address, so a chunk that imports it would run it twice.
import { lockedSource, serverSource } from './messages/source';
import type { Config, Source } from './messages/source';

const config = JSON.parse(document.getElementById('config')!.textContent!) as Config;
async function enter(source: Source) {
  const world = await source.world(), { Journey } = await import('./world/journey');
  await Promise.all(['60px "Aref Ruqaa"', '20px "IBM Plex Sans Arabic"', '60px "Cormorant Garamond"'].map((f) => document.fonts.load(f, f.includes('Corm') ? 'RAHMA' : world.settings.name_ar)));
  const j = new Journey(world, source, location.hash === '#letter'); if (config.preview || new URLSearchParams(location.search).has('test')) Object.assign(window, { rahma: j.test });
}
const fail = (e: unknown) => { console.error(e); const p = document.createElement('p'); p.className = 'plain'; p.textContent = 'ما فتح العالم. تأكدي من النت، ثم حدثي الصفحة.'; document.body.append(p); };
if (!config.locked) enter(serverSource(config)).catch(fail);
else {
  // The version without a server. The password makes the key here, on her phone. It is not sent anywhere.
  const g = document.getElementById('gate') as HTMLFormElement, pass = document.getElementById('pass') as HTMLInputElement, wrong = document.getElementById('wrong')!, b = g.querySelector('button')!; import('./world/journey').catch(() => { /* enter() tries again and shows the error. */ });
  g.addEventListener('submit', async (e) => {
    e.preventDefault(); if (b.disabled) return; b.disabled = true; wrong.textContent = '';
    try { const s = await lockedSource(config.locked!, pass.value.trim()); if (!s) { wrong.textContent = 'مو هذي الكلمة. جربي مرة ثانية.'; pass.select(); } else { pass.blur(); await enter(s); g.classList.add('gone'); setTimeout(() => g.remove(), 1300); } } catch (err) { console.error(err); wrong.textContent = 'ما فتح العالم. تأكدي من النت، ثم حدثي الصفحة.'; } finally { b.disabled = false; }
  });
}
