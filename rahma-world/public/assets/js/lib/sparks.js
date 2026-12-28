// Confetti and fireworks on one canvas. The loop runs only while there are particles.
import { cfg, motion, $ } from './env.js';

const canvas = $('sparks');
const g = canvas?.getContext('2d');
const palette = [cfg.colors?.gold, cfg.colors?.rose, cfg.colors?.blush, cfg.colors?.lavender, cfg.colors?.ivory];
const pick = () => palette[Math.floor(Math.random() * palette.length)];
let parts = [], raf = 0, last = 0, show = 0;

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function start() {
  if (raf) return;
  resize(); last = performance.now(); raf = requestAnimationFrame(tick);
}
function tick(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  g.clearRect(0, 0, innerWidth, innerHeight);
  const born = [];
  parts = parts.filter((p) => {
    p.t += dt;
    if (p.t >= p.life) { if (p.rocket) burst(p.x, p.y, p.c, born); return false; }
    p.vx *= 1 - p.drag * dt; p.vy = p.vy * (1 - p.drag * dt) + p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const k = 1 - p.t / p.life;
    g.fillStyle = p.c;
    if (p.petal) {
      p.a += p.spin * dt; p.vx = Math.sin(p.t * 1.4 + p.spin) * 38;
      g.globalAlpha = Math.min(1, k * 4) * 0.9;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, 0.45 + 0.4 * Math.abs(Math.cos(p.a)));
      g.beginPath(); g.moveTo(0, -p.r); g.quadraticCurveTo(p.r * 1.3, -p.r * 0.2, 0, p.r); g.quadraticCurveTo(-p.r * 1.3, -p.r * 0.2, 0, -p.r); g.fill(); g.restore();
    } else if (p.paper) {
      p.a += p.spin * dt;
      g.globalAlpha = Math.min(1, k * 3);
      g.save(); g.translate(p.x + Math.sin(p.t * 3 + p.a) * 6, p.y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 2));
      g.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); g.restore();
    } else {
      g.globalAlpha = k;
      g.strokeStyle = p.c; g.lineWidth = p.r; g.lineCap = 'round';
      g.beginPath(); g.moveTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); g.lineTo(p.x, p.y); g.stroke();
    }
    return true;
  });
  parts.push(...born);
  g.globalAlpha = 1;
  if (parts.length) raf = requestAnimationFrame(tick);
  else { raf = 0; g.clearRect(0, 0, innerWidth, innerHeight); }
}
function burst(x, y, c, into) {
  const n = motion() === 'light' ? 36 : 64, speed = 170 + Math.random() * 110, second = pick();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283, v = speed * (0.55 + Math.random() * 0.5);
    into.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 85, drag: 1.5, r: 2.1, c: i % 3 ? c : second, t: 0, life: 1.1 + Math.random() * 0.9 });
  }
}

export function confetti(count = 130) {
  if (motion() === 'off' || !g) return;
  const n = motion() === 'light' ? count / 2 : count;
  for (let i = 0; i < n; i++) {
    const left = i % 2;
    parts.push({ x: left ? -8 : innerWidth + 8, y: innerHeight * 0.62, vx: (left ? 1 : -1) * (120 + Math.random() * innerWidth * 0.85), vy: -(380 + Math.random() * 520), g: 520, drag: 0.95, r: 3 + Math.random() * 4, c: pick(), t: 0, life: 3 + Math.random() * 1.6, paper: true, a: Math.random() * 6, spin: 2 + Math.random() * 6 });
  }
  start();
}

/** Rose petals fall slowly from the top. */
export function petals(count = 40) {
  if (motion() === 'off' || !g) return;
  const n = motion() === 'light' ? count / 2 : count;
  for (let i = 0; i < n; i++) {
    parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.7, vx: 0, vy: 95 + Math.random() * 70, g: 0, drag: 0, r: 7 + Math.random() * 6, c: palette[1 + (i % 2)], t: 0, life: 9 + Math.random() * 3, petal: true, a: Math.random() * 6, spin: 0.5 + Math.random() * 1.4 });
  }
  start();
}

export function sparkle(x, y, count = 26) {
  if (motion() === 'off' || !g) return;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.283, v = 40 + Math.random() * 170;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 60, drag: 2, r: 1.8, c: pick(), t: 0, life: 0.5 + Math.random() * 0.8 });
  }
  start();
}

/** Launches rockets for a number of seconds. A new show stops the previous one. */
export function fireworks(seconds = 7) {
  if (motion() === 'off' || !g) return;
  const id = ++show, end = performance.now() + seconds * 1000;
  const next = () => {
    if (id !== show || performance.now() > end) return;
    if (!document.hidden) {
      const rise = innerHeight * (0.55 + Math.random() * 0.25), life = 0.95;
      parts.push({ x: innerWidth * (0.15 + Math.random() * 0.7), y: innerHeight, vx: (Math.random() - 0.5) * 50, vy: -rise / life, g: 0, drag: 0, r: 2.4, c: pick(), t: 0, life, rocket: true });
      start();
    }
    setTimeout(next, motion() === 'light' ? 900 : 330 + Math.random() * 420);
  };
  next();
}
export function stopSparks() { show++; parts = []; }
