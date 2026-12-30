// The last night of 2026: each place is a real film or photograph. The scroll moves her from the last sunset to midnight.
import { tint, glow } from './kit.js';

// at: the place on the walk (-1 is the start, 0 is the first station). eye: the point that she walks to.
const PLACES = [
  { at: -1, name: 'sunset', film: 1, eye: '30% 45%' }, { at: -0.5, name: 'trio', eye: '60% 82%', far: 0.8 }, { at: 0, name: 'nile', film: 1, eye: '52% 80%' }, { at: 1, name: 'seats', film: 1, eye: '40% 60%', far: 0.4 }, { at: 2, name: 'khan', film: 1, eye: '60% 45%', far: 0.8 }, { at: 3, name: 'luxor', film: 1, eye: '56% 60%', far: 0.8 },
  { at: 4, name: 'giza', film: 1, eye: '48% 42%', far: 0.7 }, { at: 5, name: 'spark', film: 1, eye: '50% 28%', far: 0.9 }, { at: 6, name: 'sail', film: 1, eye: '50% 80%' }, { at: 7, name: 'clock', film: 1, eye: '56% 60%', far: 1 }, { at: 7.55, name: 'fire', film: 1, eye: '55% 38%' }, { at: 8, name: 'blaze', film: 1, eye: '50% 40%' },
];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function openWorld(root, { colors, still = false }) {
  const gate = document.createElement('div'), canvas = document.createElement('canvas'), dusk = document.createElement('div'); dusk.className = 'dusk'; gate.className = 'curtain'; gate.append(document.createElement('i'), document.createElement('i'));
  const scenes = PLACES.map((p, i) => { const box = document.createElement('div'), img = new Image(); box.className = 'place'; box.style.zIndex = PLACES.length - i; box.style.transformOrigin = p.eye; img.alt = ''; img.decoding = 'async'; box.append(img); root.append(box); return { ...p, box, img, video: null, busy: false }; });
  const shade = document.createElement('div'); shade.className = 'shade'; root.append(shade, dusk, canvas, gate); const x = canvas.getContext('2d'); let W, H, now = -1, goal = -1, run = true, old = 0, near = -1, lift = 0, up = 0, word = null, inside = false, speed = 0;
  const size = () => { const k = Math.min(devicePixelRatio || 1, 1.6); W = root.clientWidth; H = root.clientHeight; canvas.width = W * k; canvas.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); if (word) write(word.text, word.font); }; addEventListener('resize', () => { if (root.clientWidth !== W) size(); });

  /** A film comes as one file and plays from the memory of the phone. A server without "range" answers cannot stop it on an iPhone. */
  async function film(s) {
    if (s.video || s.busy || still || !s.film) return; s.busy = true;
    try {
      const r = await fetch(`walk/${s.name}.mp4`); if (!r.ok) throw new Error(s.name); const v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.loop = !s.once; v.preload = 'auto'; v.src = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'video/mp4' }));
      v.addEventListener('playing', () => { v.style.opacity = 1; }, { once: true }); s.video = v; s.box.append(v); place(true);
    } catch { /* the photograph stays */ } s.busy = false;
  }
  const drop = (s) => { if (!s.video) return; s.video.pause(); URL.revokeObjectURL(s.video.src); s.video.removeAttribute('src'); s.video.load(); s.video.remove(); s.video = null; };
  function place(force) {
    let i = 0; while (i < scenes.length - 1 && now > (scenes[i].at + scenes[i + 1].at) / 2) i++; if (i === near && !force) return; const moved = i !== near; near = i;
    scenes.forEach((s, j) => { const d = Math.abs(j - i); if (d < 3 && !s.img.src) s.img.src = `walk/${s.name}.jpg`; if (d < 2 && inside) film(s); if (d > 2) drop(s); if (s.video) { if (d < 2 && !api.asleep) { if (s.once && moved && j === i) s.video.currentTime = 0; if (s.once) s.video.playbackRate = 1.3; if (!(s.once && s.video.ended)) s.video.play().catch(() => {}); } else s.video.pause(); } });
  }

  // Things in the air: gold dust, then stars, then confetti and fireworks. Some glass balls pass close to her when she walks.
  const some = (n, f) => Array.from({ length: still ? 0 : n }, f), paper = some(46, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.07 + Math.random() * 0.1, k: i * 2.3, s: 3 + Math.random() * 4, c: colors[i % colors.length] })); let next = 0;
  const gold = some(24, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.012 + Math.random() * 0.03, k: i * 1.7, s: 4 + Math.random() * 9 })), far = Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), y: Math.random() ** 1.4 * 0.62, k: i * 2.1, s: 1.5 + Math.random() ** 3 * 7, c: ['#ffffff', '#ffe2ad', '#bcd6ff'][i % 3] })), burst = [];
  const pass = still ? [] : PLACES.slice(1).map((p, i) => ({ at: (PLACES[i].at + p.at) / 2 + (p.at - PLACES[i].at) * 0.08, side: i % 2 ? 1 : -1, y: 0.7, c: colors[(i * 2) % colors.length] }));
  const light = (px, py, s, c, a) => { x.globalAlpha = clamp(a); x.drawImage(glow(c), px - s, py - s, s * 2, s * 2); };
  function weather(t, dt) {
    const g = 1 - smooth(4.2, 5.4, now), n = smooth(3.2, 4.4, now) * (1 - smooth(7, 7.5, now)), c = smooth(7.2, 7.8, now);
    if (c > 0.02) for (const p of paper) { p.y += p.v * dt; if (p.y > 1.04) { p.y = -0.04; p.x = Math.random(); } x.save(); x.translate((p.x + Math.sin(t * 0.9 + p.k) * 0.03) * W, p.y * H); x.rotate(t * 1.6 + p.k); x.scale(1, Math.cos(t * 3 + p.k)); x.globalAlpha = c * 0.9; x.fillStyle = p.c; x.fillRect(-p.s, -p.s * 0.6, p.s * 2, p.s * 1.2); x.restore(); }
    if (c > 0.5 && !still && t > next) { next = t + (lift ? 0.45 : 1.3); shell(W * (0.12 + Math.random() * 0.76), H * (0.1 + Math.random() * 0.34)); }
    if (g > 0.02) for (const p of gold) { p.y -= p.v * dt; if (p.y < -0.03) { p.y = 1.03; p.x = Math.random(); } light((p.x + Math.sin(t * 0.5 + p.k) * 0.04) * W, p.y * H, p.s, '#ffd98c', g * (0.35 + 0.35 * Math.sin(t * 1.4 + p.k))); }
    if (n > 0.02) { for (const p of far) light(p.x * W, p.y * H, p.s, p.c, n * (still ? 0.8 : 0.55 + 0.45 * Math.sin(t * 1.7 + p.k))); const q = (t % 7) / 0.9; if (!still && q < 1) { const sx = W * (0.9 - q * 0.75), sy = H * (0.05 + q * 0.17); const tail = x.createLinearGradient(sx, sy, sx + 90, sy - 24); tail.addColorStop(0, `rgba(255,255,255,${0.9 * n * Math.sin(q * Math.PI)})`); tail.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = 1; x.strokeStyle = tail; x.lineWidth = 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 90, sy - 24); x.stroke(); } }
    x.globalAlpha = 1;
  }

  function shell(px, py) { const col = colors[Math.floor(Math.random() * colors.length)], power = 70 + Math.random() * 90, count = 34; for (let j = 0; j < count; j++) { const a = j / count * 6.283, v = power * (0.75 + Math.random() * 0.35); burst.push({ age: 0, ox: px, oy: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 3 + Math.random() * 4, c: j % 4 ? col : '#fff3d0' }); } }

  // Her name: a thin line of light with stars on it.
  function write(text, font) {
    const w = Math.round(Math.min(W * 0.88, 520)), h = Math.round(w * 0.72), make = () => { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const y = c.getContext('2d', { willReadFrequently: true }); y.scale(2, 2); y.textAlign = 'center'; y.textBaseline = 'middle'; y.lineJoin = 'round'; return [c, y]; };
    const [c, y] = make(); let px = w * 0.55; do { y.font = `700 ${px}px ${font}, sans-serif`; px *= 0.95; } while (y.measureText(text).width > w * 0.88); y.fillText(text, w / 2, h / 2); const d = y.getImageData(0, 0, w * 2, h * 2).data, dots = [], gap = w / 44, solid = (i, j) => d[(Math.round(j * 2) * w * 2 + Math.round(i * 2)) * 4 + 3] > 120;
    for (let j = gap; j < h - gap; j += gap) for (let i = gap + (Math.round(j / gap) % 2) * gap / 2; i < w - gap; i += gap) if (solid(i, j)) dots.push({ x: i - w / 2 + (Math.random() - 0.5) * gap * 0.5, y: j - h / 2 + (Math.random() - 0.5) * gap * 0.5, r: gap * (Math.random() < 0.16 ? 1.7 : 0.62 + Math.random() * 0.4), wait: Math.random() * 0.5, k: Math.random() * 7, fx: (Math.random() - 0.5) * W * 1.6, fy: -H * (0.05 + Math.random() * 0.4), c: ['#ffffff', '#ffe0a3', '#cfe0ff'][dots.length % 3] });
    const [line, z] = make(); z.font = y.font; z.lineWidth = 3.4; z.strokeStyle = '#fff1cf'; z.strokeText(text, w / 2, h / 2); z.globalCompositeOperation = 'destination-out'; z.fillText(text, w / 2, h / 2); z.globalCompositeOperation = 'source-over'; z.fillStyle = 'rgba(255,226,166,.34)'; z.fillText(text, w / 2, h / 2);
    word = { text, font, dots, line, w, h };
  }
  function name(t) {
    const cx = W / 2, cy = H * 0.3, a = smooth(0.55, 1, up); if (a) { x.save(); x.globalAlpha = a; x.shadowColor = '#ffc864'; x.shadowBlur = 26; x.drawImage(word.line, cx - word.w / 2, cy - word.h / 2, word.w, word.h); x.font = `700 ${Math.round(word.w * 0.2)}px ${word.font}, sans-serif`; x.textAlign = 'center'; x.fillStyle = '#ffe9b8'; x.fillText('2027', cx, cy + word.h * 0.62); x.restore(); }
    for (const o of word.dots) { const e = smooth(o.wait, o.wait + 0.5, up); if (!e) continue; const q = 1 - e; light(cx + o.x + o.fx * q, cy + o.y + o.fy * q, o.r * (still ? 1 : 1 + 0.25 * Math.sin(t * 2.2 + o.k)), o.c, Math.min(1, e * 2)); } x.globalAlpha = 1;
  }

  function frame(ms) {
    if (!run) return; const dt = Math.min(0.05, (ms - (old || ms)) / 1000), t = ms / 1000, was = now; old = ms; now += still ? goal - now : (goal - now) * (1 - Math.exp(-dt * 5.5)); speed += (Math.min(1, Math.abs(now - was) / Math.max(dt, 0.001) * 1.4) - speed) * 0.12;
    const bob = still ? 0 : speed; place();
    scenes.forEach((s, i) => {
      const next = scenes[i + 1], prev = scenes[i - 1], gap = next ? next.at - s.at : 1, a = next ? 1 - smooth(s.at + gap * 0.42, s.at + gap * 0.86, now) : 1, on = a > 0 && (!prev || now > prev.at + (s.at - prev.at) * 0.4); s.box.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      const d = now - s.at, z = still ? 1 : 1.1 * Math.exp(d < 0 ? Math.max(d, -0.6) * 0.14 : d * (s.far ?? 0.5)) + Math.sin(t * 0.35 + i) * 0.008; s.box.style.opacity = a; s.box.style.transform = `translate3d(${Math.sin(now * 21) * 4 * bob}px,${Math.abs(Math.sin(now * 21)) * -7 * bob}px,0) scale(${z.toFixed(4)})`;
    });
    dusk.style.opacity = lift ? 0.75 : 0; shade.style.opacity = 1 - smooth(-1, -0.6, now); x.clearRect(0, 0, W, H);
    if (inside) {
      weather(t, dt);
      for (const p of pass) { const d = p.at - now; if (d < 0.004 || d > 0.3) continue; const g = 0.05 / (d + 0.028), s = W * 0.13 * g; x.globalAlpha = smooth(0.3, 0.17, d) * 0.92; x.drawImage(tint(p.c, 180), W / 2 + p.side * W * (0.26 + g * 0.3) - s, H * (0.5 + (p.y - 0.5) * (0.7 + g * 0.6)) - s, s * 2, s * 2); } x.globalAlpha = 1;
      for (let i = burst.length - 1; i >= 0; i--) { const p = burst[i]; p.age += dt; if (p.age > 2.4) { burst.splice(i, 1); continue; } light((p.ox ?? W / 2) + p.vx * p.age * (1.4 - p.age * 0.25), (p.oy ?? H * 0.66) - p.vy * p.age * (p.ox ? 1.4 - p.age * 0.25 : 1) + (p.ox ? 26 : 60) * p.age * p.age, p.s, p.c, 1 - smooth(1.2, 2.4, p.age)); } x.globalAlpha = 1;
      if (word && (lift || up > 0)) { up = still ? lift : clamp(up + (lift ? dt * 0.3 : -dt)); if (up > 0) name(t); }
    }
    requestAnimationFrame(frame);
  }
  const wake = (on) => { if (on && !run) { run = true; old = 0; place(true); requestAnimationFrame(frame); } else if (!on) { run = false; scenes.forEach((s) => s.video?.pause()); } };
  document.addEventListener('visibilitychange', () => wake(!document.hidden && !api.asleep));
  const api = {
    asleep: false, write,
    /** The gate opens: she walks through it. */
    enter(first) { inside = true; now = goal; place(true); if (first && !still) { gate.classList.add('through'); setTimeout(() => gate.remove(), 3300); } else gate.remove(); },
    walk(v) { goal = v; }, lift(on) { lift = on ? 1 : 0; },
    bloom(i, on, fast) { if (on && !fast && !still) for (let j = 0; j < 40; j++) burst.push({ age: 0, vx: (Math.random() - 0.5) * W * 0.9, vy: 60 + Math.random() * 260, s: 7 + Math.random() * 15, c: j % 3 ? colors[i] : '#ffe9bd' }); },
    /** The world stops while a room covers it. This saves the battery. */
    sleep(on) { api.asleep = on; wake(!on && !document.hidden); },
  };
  size(); place(true); requestAnimationFrame(frame); return api;
}
