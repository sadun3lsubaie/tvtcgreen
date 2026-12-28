import { startStars } from './lib/stars.js';

const off = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
// The words of the page do not wait for the sky.
import('./lib/sky.js').then(async ({ openSky }) => {
  const sky = await openSky(document.getElementById('sky'), { motion: off ? 'off' : document.documentElement.dataset.motion });
  if (!sky) { startStars(document.getElementById('stars'), !off); return; }
  sky.mood('gate'); sky.shape('heart', document.getElementById('gate-heart'));
}).catch(() => startStars(document.getElementById('stars'), !off));

const input = document.getElementById('password');
document.getElementById('reveal').addEventListener('click', (e) => {
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  e.currentTarget.setAttribute('aria-pressed', String(show));
  input.focus();
});
document.querySelector('.gate-form').addEventListener('submit', (e) => { e.target.querySelector('.btn').disabled = true; });
addEventListener('pageshow', () => { document.querySelector('.gate-form .btn').disabled = false; });
