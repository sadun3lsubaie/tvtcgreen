// The cinema: her own films on a real screen, one by one, with written lines under them. They have no sound.
import { el, own, face, pop } from './kit.js';

export function cinema(box, { gift: { cinema: c }, still, ding, cheer }) {
  let turn = 0, video = null, now = -1, timer = 0, paused = false, at = 0; const timers = [];
  const picture = el('div', { class: 'picture' }, el('img', { class: 'closed', src: 'walk/curtain.jpg', alt: '' })), screen = el('div', { class: 'screen' }, picture), line = el('p', { class: 'subtitle', 'aria-live': 'polite' }, c.start), bar = el('i'), hold = el('button', { type: 'button', class: 'plain', id: 'pause', hidden: true, on: { click: toggle } }, 'وقفي'), next = el('button', { type: 'button', class: 'btn', id: 'next-film', hidden: true, on: { click: () => play((now + 1) % c.films.length) } }, 'الفيلم اللي بعده');
  const posters = el('div', { class: 'posters', role: 'group', 'aria-label': 'الأفلام' }, c.films.map((f, i) => el('button', { type: 'button', 'aria-pressed': 'false', 'data-film': String(i), on: { click: () => play(i) } }, face(f.poster, { alt: '' }), el('span', {}, f.name))));
  box.append(el('div', { class: 'hall' }, el('div', { class: 'beam', 'aria-hidden': 'true' }), screen, el('div', { class: 'progress', 'aria-hidden': 'true' }, bar)), line, el('div', { class: 'row' }, next, hold), posters, el('p', { class: 'small' }, c.note));
  const later = (f, t) => timers.push(setTimeout(f, t));
  function clear() { turn++; timers.splice(0).forEach(clearTimeout); clearInterval(timer); video?.pause(); video?.removeAttribute('src'); video = null; paused = false; at = 0; }
  function say(f, t, length) { const k = f.lines.filter((l) => l[0] <= t).at(-1)?.[1] ?? ''; if (k && line.textContent !== k) { line.textContent = k; pop(line); } bar.style.width = `${Math.min(100, t / length * 100)}%`; }
  function finish() { clearInterval(timer); screen.classList.remove('on'); line.textContent = c.end; pop(line); cheer(); hold.hidden = true; next.hidden = false; next.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); }
  async function play(i) {
    clear(); const mine = turn, f = c.films[i]; now = i; [...posters.children].forEach((p, j) => p.setAttribute('aria-pressed', String(j === i))); next.hidden = hold.hidden = true; hold.textContent = 'وقفي'; bar.style.width = 0; screen.classList.remove('on'); line.textContent = f.name; screen.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    const lead = el('div', { class: 'leader' }, el('b', {}, '3')); picture.replaceChildren(lead); const step = still ? 60 : 750; ['3', '2', '1'].forEach((n, k) => later(() => { lead.firstChild.textContent = n; lead.classList.remove('turn'); void lead.offsetWidth; lead.classList.add('turn'); ding(k * 2); }, k * step));
    let url; try { [url] = await Promise.all([own(f.photo ?? f.file), new Promise((ok) => later(ok, step * 3))]); } catch { if (mine === turn) line.textContent = 'الفيلم ما وصل. تأكدي من النت، وجربي ثانية.'; return; }
    if (mine !== turn) return; screen.classList.add('on'); hold.hidden = false;
    if (f.photo) { const length = 14; picture.replaceChildren(el('img', { src: url, class: 'slow', alt: 'نجمة الليلة في المراية، وحولها قلب' })); timer = setInterval(() => { if (paused) return; at += 0.1; say(f, at, length); if (at >= length) finish(); }, 100); say(f, 0, length); return; }
    const v = video = el('video', { class: 'film', src: url, playsInline: true, preload: 'auto', 'aria-label': `فيلم: ${f.name}` }); v.muted = v.defaultMuted = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.addEventListener('timeupdate', () => mine === turn && say(f, v.currentTime, v.duration || 1)); v.addEventListener('ended', () => mine === turn && finish()); picture.replaceChildren(v); say(f, 0, 1); v.play().catch(() => { paused = true; hold.textContent = 'شغلي الفيلم'; });
  }
  function toggle() { paused = !paused; hold.textContent = paused ? 'كملي' : 'وقفي'; picture.firstChild?.classList.toggle('held', paused); if (video) { if (paused) video.pause(); else video.play().catch(() => {}); } }
  return clear;
}
