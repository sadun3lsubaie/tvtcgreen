// The voice recording player.
import { text } from './env.js';
import { setDuck } from './music.js';

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const players = new Set();
const BARS = 44, LONGEST = 240; // a longer file keeps the plain line, because decoding it is heavy on a phone

/** Draws the real shape of the voice behind the seek bar. Without it, the plain line stays. */
async function wave(root, src, seconds) {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Offline || seconds > LONGEST) return;
  const file = await (await fetch(src, { credentials: 'same-origin' })).arrayBuffer();
  // 22050 Hz is the lowest rate that all browsers accept.
  const data = (await new Promise((ok, no) => { new Offline(1, 1, 22050).decodeAudioData(file, ok, no); })).getChannelData(0);
  const size = Math.floor(data.length / BARS), level = Array.from({ length: BARS }, (_, i) => {
    let sum = 0, n = 0;
    for (let k = i * size; k < (i + 1) * size; k += 8) { sum += data[k] * data[k]; n++; }
    return Math.sqrt(sum / Math.max(n, 1));
  });
  const top = Math.max(...level);
  if (!top) return;
  root.querySelector('.player-wave').replaceChildren(...level.map((v) => { const b = document.createElement('i'); b.style.height = `${Math.round(12 + 88 * (v / top) ** 0.7)}%`; return b; }));
  root.classList.add('has-wave');
}

export function mountPlayer(root) {
  if (root.dataset.ready) return;
  root.dataset.ready = '1';
  const [play, seek, time, replay, error] = ['play', 'seek', 'time', 'replay', 'error'].map((c) => root.querySelector(`.player-${c}`));
  const audio = new Audio();
  audio.preload = 'metadata';
  let dragging = false;
  const ready = () => Number.isFinite(audio.duration) && audio.duration > 0;
  const paint = () => {
    const p = ready() ? audio.currentTime / audio.duration : 0;
    if (!dragging) seek.value = Math.round(p * 1000);
    seek.style.setProperty('--p', `${seek.value / 10}%`);
    const bars = root.querySelector('.player-wave').children;
    for (let i = 0; i < bars.length; i++) bars[i].classList.toggle('on', (i + 0.5) / bars.length <= seek.value / 1000);
    time.textContent = clock(audio.currentTime || (ready() ? audio.duration : 0));
    seek.setAttribute('aria-valuetext', clock(audio.currentTime));
  };
  const state = () => {
    const on = !audio.paused && !audio.ended;
    root.classList.toggle('is-playing', on);
    play.setAttribute('aria-label', text(on ? 'pause' : 'play'));
    setDuck(on);
  };
  const failed = () => { error.textContent = text('audioError'); error.hidden = false; state(); };
  const begin = () => audio.play().then(() => { error.hidden = true; }).catch((e) => { if (e.name !== 'AbortError') failed(); });

  audio.addEventListener('error', failed);
  for (const e of ['play', 'pause', 'ended']) audio.addEventListener(e, state);
  for (const e of ['timeupdate', 'loadedmetadata', 'ended']) audio.addEventListener(e, paint);
  audio.addEventListener('loadedmetadata', () => { wave(root, root.dataset.src, audio.duration).then(paint).catch((e) => console.warn('The voice shape is not available:', e.message)); }, { once: true });
  play.addEventListener('click', () => (audio.paused ? begin() : audio.pause()));
  replay.addEventListener('click', () => { audio.currentTime = 0; begin(); });
  seek.addEventListener('input', () => { dragging = true; if (ready()) audio.currentTime = (seek.value / 1000) * audio.duration; paint(); });
  seek.addEventListener('change', () => { dragging = false; });
  audio.src = root.dataset.src;
  players.add(audio);
}
export function pausePlayers() { for (const a of players) a.pause(); }
