// Her world is real: each place is a film or a photograph. The scroll moves her from a night of rain to a sky of stars.
import { tint, glow } from './kit.js';

// at: the place on the walk (-1 is the start, 0 is the first station). eye: the point that she walks to.
const PLACES = [
  { at: -1, name: 'lights', film: 1, eye: '52% 55%' }, { at: -0.5, name: 'window', film: 1, eye: '68% 62%', far: 0.9 }, { at: 0, name: 'mug', film: 1, eye: '58% 68%', far: 0.7 }, { at: 1, name: 'rays', film: 1, eye: '45% 60%' }, { at: 1.5, name: 'sky', film: 1, eye: '45% 40%', far: 0.9 },
  { at: 2, name: 'dawn', film: 1, eye: '51% 36%' }, { at: 3, name: 'coffee', film: 1, eye: '50% 62%', far: 0.8 }, { at: 3.5, name: 'dusk', film: 1, eye: '49% 45%', far: 0.45 }, { at: 4, name: 'madinah', film: 1, eye: '55% 45%', far: 0.45 }, { at: 5, name: 'rutab', film: 1, eye: '58% 48%', far: 0.8 },
  { at: 5.5, name: 'lavender', film: 1, eye: '55% 55%', far: 1 }, { at: 6, name: 'touch', film: 1, eye: '50% 35%' }, { at: 7, name: 'lantern', film: 1, eye: '46% 56%', far: 0.8 }, { at: 8, name: 'stars', film: 1, eye: '45% 40%' },
];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function openWorld(root, { colors, still = false }) {
  const gate = Object.assign(new Image(), { src: 'walk/gate.jpg', alt: '', className: 'gate-photo' }), canvas = document.createElement('canvas'), dusk = document.createElement('div'); dusk.className = 'dusk';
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

  // Things in the air: rain that becomes lighter, then gold dust, then stars. Some drops of light pass close to her when she walks.
  const some = (n, f) => Array.from({ length: still ? 0 : n }, f), wet = some(64, () => ({ x: Math.random() * 1.2, y: Math.random(), v: 1.1 + Math.random() * 0.9, l: 14 + Math.random() * 22 }));
  const gold = some(24, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.012 + Math.random() * 0.03, k: i * 1.7, s: 4 + Math.random() * 9 })), far = Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), y: Math.random() ** 1.4 * 0.62, k: i * 2.1, s: 1.5 + Math.random() ** 3 * 7, c: ['#ffffff', '#ffe2ad', '#bcd6ff'][i % 3] })), burst = [];
  const pass = still ? [] : PLACES.slice(1).map((p, i) => ({ at: (PLACES[i].at + p.at) / 2 + (p.at - PLACES[i].at) * 0.08, side: i % 2 ? 1 : -1, y: 0.7, c: colors[(i * 2) % colors.length] }));
  const light = (px, py, s, c, a) => { x.globalAlpha = clamp(a); x.drawImage(glow(c), px - s, py - s, s * 2, s * 2); };
  function weather(t, dt) {
    const w = 1 - smooth(-0.2, 1.5, now), g = smooth(1.3, 2.2, now) * (1 - smooth(6.6, 7.6, now)), n = smooth(7, 7.9, now);
    if (w > 0.02) { x.globalAlpha = 1; x.strokeStyle = `rgba(214,230,255,${0.34 * w})`; x.lineWidth = 1.1; x.lineCap = 'round'; x.beginPath(); const count = Math.ceil(wet.length * w); for (let i = 0; i < count; i++) { const p = wet[i]; p.y += p.v * dt; p.x -= p.v * dt * 0.09; if (p.y > 1.04) { p.y = -0.06; p.x = Math.random() * 1.2; } x.moveTo(p.x * W, p.y * H); x.lineTo(p.x * W + p.l * 0.09, p.y * H - p.l); } x.stroke(); }
    if (g > 0.02) for (const p of gold) { p.y -= p.v * dt; if (p.y < -0.03) { p.y = 1.03; p.x = Math.random(); } light((p.x + Math.sin(t * 0.5 + p.k) * 0.04) * W, p.y * H, p.s, '#ffd98c', g * (0.35 + 0.35 * Math.sin(t * 1.4 + p.k))); }
    if (n > 0.02) { for (const p of far) light(p.x * W, p.y * H, p.s, p.c, n * (still ? 0.8 : 0.55 + 0.45 * Math.sin(t * 1.7 + p.k))); const q = (t % 7) / 0.9; if (!still && q < 1) { const sx = W * (0.9 - q * 0.75), sy = H * (0.05 + q * 0.17); const tail = x.createLinearGradient(sx, sy, sx + 90, sy - 24); tail.addColorStop(0, `rgba(255,255,255,${0.9 * n * Math.sin(q * Math.PI)})`); tail.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = 1; x.strokeStyle = tail; x.lineWidth = 2; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 90, sy - 24); x.stroke(); } }
    x.globalAlpha = 1;
  }

  // Her name: a thin line of light with stars on it.
  function write(text, font) {
    const w = Math.round(Math.min(W * 0.88, 520)), h = Math.round(w * 0.72), make = () => { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const y = c.getContext('2d', { willReadFrequently: true }); y.scale(2, 2); y.textAlign = 'center'; y.textBaseline = 'middle'; y.lineJoin = 'round'; return [c, y]; };
    const [c, y] = make(); let px = w * 0.55; do { y.font = `700 ${px}px ${font}, sans-serif`; px *= 0.95; } while (y.measureText(text).width > w * 0.88); y.fillText(text, w / 2, h / 2); const d = y.getImageData(0, 0, w * 2, h * 2).data, dots = [], gap = w / 44, solid = (i, j) => d[(Math.round(j * 2) * w * 2 + Math.round(i * 2)) * 4 + 3] > 120;
    for (let j = gap; j < h - gap; j += gap) for (let i = gap + (Math.round(j / gap) % 2) * gap / 2; i < w - gap; i += gap) if (solid(i, j)) dots.push({ x: i - w / 2 + (Math.random() - 0.5) * gap * 0.5, y: j - h / 2 + (Math.random() - 0.5) * gap * 0.5, r: gap * (Math.random() < 0.16 ? 1.7 : 0.62 + Math.random() * 0.4), wait: Math.random() * 0.5, k: Math.random() * 7, fx: (Math.random() - 0.5) * W * 1.6, fy: -H * (0.05 + Math.random() * 0.4), c: ['#ffffff', '#ffe0a3', '#cfe0ff'][dots.length % 3] });
    const [line, z] = make(); z.font = y.font; z.lineWidth = 3.4; z.strokeStyle = '#fff1cf'; z.strokeText(text, w / 2, h / 2); z.globalCompositeOperation = 'destination-out'; z.fillText(text, w / 2, h / 2); z.globalCompositeOperation = 'source-over'; z.fillStyle = 'rgba(255,226,166,.34)'; z.fillText(text, w / 2, h / 2);
    word = { text, font, dots, line, w, h };
  }
  function name(t) {
    const cx = W / 2, cy = H * 0.3, a = smooth(0.55, 1, up); if (a) { x.save(); x.globalAlpha = a; x.shadowColor = '#ffc864'; x.shadowBlur = 26; x.drawImage(word.line, cx - word.w / 2, cy - word.h / 2, word.w, word.h); x.restore(); }
    for (const o of word.dots) { const e = smooth(o.wait, o.wait + 0.5, up); if (!e) continue; const q = 1 - e; light(cx + o.x + o.fx * q, cy + o.y + o.fy * q, o.r * (still ? 1 : 1 + 0.25 * Math.sin(t * 2.2 + o.k)), o.c, Math.min(1, e * 2)); } x.globalAlpha = 1;
  }

  function frame(ms) {
    if (!run) return; const dt = Math.min(0.05, (ms - (old || ms)) / 1000), t = ms / 1000, was = now; old = ms; now += still ? goal - now : (goal - now) * (1 - Math.exp(-dt * 5.5)); speed += (Math.min(1, Math.abs(now - was) / Math.max(dt, 0.001) * 1.4) - speed) * 0.12;
    const bob = still ? 0 : speed; place();
    scenes.forEach((s, i) => {
      const next = scenes[i + 1], prev = scenes[i - 1], gap = next ? next.at - s.at : 1, a = next ? 1 - smooth(s.at + gap * 0.42, s.at + gap * 0.86, now) : 1, on = a > 0 && (!prev || now > prev.at + (s.at - prev.at) * 0.4); s.box.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      const d = now - s.at, z = still ? 1 : 1.1 * Math.exp(d < 0 ? Math.max(d, -0.6) * 0.14 : d * (s.far ?? 0.5)) + Math.sin(t * 0.35 + i) * 0.008; s.box.style.opacity = a; s.box.style.transform = `translate3d(${Math.sin(now * 21) * 4 * bob}px,${Math.abs(Math.sin(now * 21)) * -7 * bob}px,0) scale(${z.toFixed(4)})`;
    });
    dusk.style.opacity = smooth(6.6, 8, now) * 0.6; shade.style.opacity = 1 - smooth(-1, -0.6, now); x.clearRect(0, 0, W, H);
    if (inside) {
      weather(t, dt);
      for (const p of pass) { const d = p.at - now; if (d < 0.004 || d > 0.3) continue; const g = 0.05 / (d + 0.028), s = W * 0.13 * g; x.globalAlpha = smooth(0.3, 0.17, d) * 0.92; x.drawImage(tint(p.c, 180), W / 2 + p.side * W * (0.26 + g * 0.3) - s, H * (0.5 + (p.y - 0.5) * (0.7 + g * 0.6)) - s, s * 2, s * 2); } x.globalAlpha = 1;
      for (let i = burst.length - 1; i >= 0; i--) { const p = burst[i]; p.age += dt; if (p.age > 2.4) { burst.splice(i, 1); continue; } light(W / 2 + p.vx * p.age * (1.4 - p.age * 0.25), H * 0.66 - p.vy * p.age + 60 * p.age * p.age, p.s, p.c, 1 - smooth(1.3, 2.4, p.age)); } x.globalAlpha = 1;
      if (word && (lift || up > 0)) { up = still ? lift : clamp(up + (lift ? dt * 0.3 : -dt)); if (up > 0) name(t); }
    }
    requestAnimationFrame(frame);
  }
  const wake = (on) => { if (on && !run) { run = true; old = 0; place(true); requestAnimationFrame(frame); } else if (!on) { run = false; scenes.forEach((s) => s.video?.pause()); } };
  document.addEventListener('visibilitychange', () => wake(!document.hidden && !api.asleep));
  const api = {
    asleep: false, write,
    /** The gate opens: she walks through it. */
    enter(first) { inside = true; now = goal; place(true); if (first && !still) { gate.classList.add('through'); setTimeout(() => gate.remove(), 2100); } else gate.remove(); },
    walk(v) { goal = v; }, lift(on) { lift = on ? 1 : 0; },
    bloom(i, on, fast) { if (on && !fast && !still) for (let j = 0; j < 40; j++) burst.push({ age: 0, vx: (Math.random() - 0.5) * W * 0.9, vy: 60 + Math.random() * 260, s: 7 + Math.random() * 15, c: j % 3 ? colors[i] : '#ffe9bd' }); },
    /** The world stops while a room covers it. This saves the battery. */
    sleep(on) { api.asleep = on; wake(!on && !document.hidden); },
  };
  size(); place(true); requestAnimationFrame(frame); return api;
}
