// A dinner on the Nile and five light questions. The answers stay on the page. She keeps the card or sends it herself.
import { el, drop, wrap, keeper } from './kit.js';

export function night(box, { gift: { cup: q, name }, ding, cheer }) {
  let at = 0, got = [], timer = 0;
  function ask() {
    const s = q.steps[at], reply = el('p', { class: 'reply', 'aria-live': 'polite' }), next = el('button', { type: 'button', class: 'btn', id: 'next-step', hidden: true, on: { click: forward } }, at === q.steps.length - 1 ? 'شوفي بطاقتك' : 'اللي بعده');
    const choose = (o, b) => { got[at] = o.name; [...list.children].forEach((k) => k.setAttribute('aria-pressed', String(k === b))); reply.textContent = o.say; reply.classList.remove('pop'); void reply.offsetWidth; reply.classList.add('pop'); next.hidden = false; ding(at * 2); next.scrollIntoView({ block: 'nearest' }); };
    const list = el('div', { class: 'options', role: 'group', 'aria-label': s.ask }, s.options.map((o) => el('button', { type: 'button', 'aria-pressed': 'false', on: { click: (e) => choose(o, e.currentTarget) } }, el('b', { 'aria-hidden': 'true' }, o.icon), o.name)));
    box.replaceChildren(el('div', { class: 'steps', 'aria-hidden': 'true' }, q.steps.map((_, i) => el('i', { class: i < at ? 'done' : i === at ? 'now' : '' }))), el('p', { class: 'say' }, s.ask), list, reply, el('div', { class: 'row' }, next, el('button', { type: 'button', class: 'plain', id: 'skip', on: { click: () => { got[at] = null; forward(); } } }, 'تخطّي')), at ? '' : el('p', { class: 'small' }, q.note)); box.closest('dialog').scrollTop = 0;
  }
  function forward() { at++; if (at < q.steps.length) ask(); else card(); }
  async function card() {
    const rows = q.steps.map((s, i) => [s.short, got[i]]).filter((r) => r[1]), again = el('button', { type: 'button', class: 'plain', id: 'again', on: { click: () => { at = 0; got = []; ask(); } } }, 'من جديد');
    if (!rows.length) { box.replaceChildren(el('p', { class: 'say' }, q.empty), el('div', { class: 'row' }, again)); return; }
    const out = el('img', { class: 'postcard', id: 'cup-card', alt: `بطاقتك: ${rows.map((r) => r.join(' ')).join('، ')}` }), note = el('p', { class: 'small', 'aria-live': 'polite' }), k = keeper(out, note); box.replaceChildren(el('p', { class: 'say' }, q.done), out, el('button', { type: 'button', class: 'btn', id: 'cup-keep', on: { click: () => k.keep() } }, 'احفظيها أو أرسليها'), note, el('p', { class: 'small' }, q.promise), el('div', { class: 'row' }, again)); box.closest('dialog').scrollTop = 0; cheer();
    const im = new Image(); im.src = 'walk/nile.jpg'; try { await im.decode(); await document.fonts.load('700 40px Messiri', name); } catch { note.textContent = 'الصورة ما وصلت. جربي بعد شوي.'; return; }
    const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; const z = W / im.width; x.drawImage(im, 0, -im.height * z * 0.14, W, im.height * z); let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(24,6,16,.12)'); g.addColorStop(0.34, 'rgba(24,6,16,.62)'); g.addColorStop(1, 'rgba(24,6,16,.94)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.textAlign = 'center'; x.direction = 'rtl'; x.fillStyle = '#ffd88f'; x.font = '700 92px Messiri, sans-serif'; x.fillText(q.card.replace('{name}', name), W / 2, 500); const gap = Math.min(150, 700 / rows.length); rows.forEach(([a, b], i) => { const y = 640 + i * gap; x.font = '400 40px Plex, sans-serif'; x.fillStyle = '#f0cfd2'; x.fillText(a, W / 2, y); x.font = '700 62px Messiri, sans-serif'; x.fillStyle = '#ffffff'; x.fillText(b, W / 2, y + 70); });
    ['#ffcf6b', '#7fb7ff', '#ff5f7e', '#8fe0c0', '#c9a2ff'].forEach((q2, i) => drop(x, 380 + i * 80, 372, 26 + (i === 2 ? 10 : 0), q2)); x.strokeStyle = 'rgba(255,216,143,.6)'; x.lineWidth = 3; x.strokeRect(36, 36, W - 72, H - 72); k.set(c);
  }
  ask(); return () => clearTimeout(timer);
}
