// The voice recording player.
import { text } from './env.js';
import { setDuck } from './music.js';

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const players = new Set();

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
  play.addEventListener('click', () => (audio.paused ? begin() : audio.pause()));
  replay.addEventListener('click', () => { audio.currentTime = 0; begin(); });
  seek.addEventListener('input', () => { dragging = true; if (ready()) audio.currentTime = (seek.value / 1000) * audio.duration; paint(); });
  seek.addEventListener('change', () => { dragging = false; });
  audio.src = root.dataset.src;
  players.add(audio);
}
export function pausePlayers() { for (const a of players) a.pause(); }
