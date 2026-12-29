// The garden is real: each place is a film or a photograph. The scroll moves her through them, like steps on a path.
import { tint, petal, rose } from './kit.js';

// at: the place on the walk (-1 is the start, 0 is the first station). eye: the point that she walks to.
const PLACES = [
  { at: -1, name: 'start', film: 1, eye: '50% 40%' }, { at: -0.5, name: 'path', film: 1, eye: '49% 50%', far: 1.2 }, { at: 0, name: 'plane', film: 1, eye: '50% 50%', far: 1.6 }, { at: 1, name: 'bloom', film: 1, once: 1, eye: '50% 45%' },
  { at: 2, name: 'clouds', film: 1, eye: '55% 45%' }, { at: 2.5, name: 'drive', film: 1, eye: '45% 72%', far: 1.3 }, { at: 3, name: 'rain', film: 1, eye: '70% 75%' }, { at: 4, name: 'palm', film: 1, eye: '60% 66%' }, { at: 4.5, name: 'mosque', film: 1, eye: '50% 55%' },
  { at: 5, name: 'sunroad', film: 1, eye: '62% 72%', far: 0.9 }, { at: 6, name: 'riyadh', film: 1, eye: '50% 35%' }, { at: 7, name: 'lights', film: 1, eye: '50% 50%' }, { at: 8, name: 'sunset', film: 1, eye: '68% 38%' },
];
const PINKS = ['#f6a5bb', '#ee6f92', '#fbd3dc', '#e0476f'];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function openGarden(root, { colors, still = false }) {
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

  // Things in the air: real petals, and roses that pass close to her when she walks.
  const air = Array.from({ length: still ? 0 : 9 }, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.035 + Math.random() * 0.05, k: i * 1.7, s: 8 + Math.random() * 9, c: PINKS[i % 4] })), burst = [];
  const pass = still ? [] : PLACES.slice(1).flatMap((p, i) => { const m = (PLACES[i].at + p.at) / 2, g = p.at - PLACES[i].at; return [[m + g * 0.08, i % 2 ? 1 : -1, 0.72]].map(([at, side, y], j) => ({ at, side, y, c: colors[(i * 2 + j) % colors.length] })); });
  function leaf(px, py, s, t, k, c, a) { const im = petal(c); x.save(); x.globalAlpha = a; x.translate(px, py); x.rotate(t * 0.6 + k); x.scale(Math.cos(t * 1.3 + k) || 0.1, 1); x.drawImage(im, -s, -s * im.height / im.width, s * 2, s * 2 * im.height / im.width); x.restore(); }

  function write(text, font) {
    const w = Math.min(W * 0.86, 520), c = document.createElement('canvas'), y = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = w * 0.7; let px = w * 0.5; y.textAlign = 'center'; y.textBaseline = 'middle'; do { y.font = `700 ${px}px ${font}, sans-serif`; px *= 0.94; } while (y.measureText(text).width > w * 0.92); y.fillText(text, w / 2, c.height / 2); const d = y.getImageData(0, 0, w, c.height).data, dots = [], gap = w / 40;
    for (let j = 0; j < c.height; j += gap) for (let i = (Math.round(j / gap) % 2) * gap / 2; i < w; i += gap) if (d[((j | 0) * (w | 0) + (i | 0)) * 4 + 3] > 120) dots.push({ x: i - w / 2, y: j - c.height / 2, r: gap * (0.8 + Math.random() * 0.3), wait: Math.random() * 0.45, fx: (Math.random() - 0.5) * W * 1.4, fy: H * (0.4 + Math.random() * 0.7), c: ['#e8305f', '#f4577e', '#d81f50'][dots.length % 3] });
    word = { text, font, dots, px: px / 0.94 };
  }
  function name(t) {
    const cx = W / 2, cy = H * 0.27; x.save(); x.globalAlpha = smooth(0.6, 1, up) * 0.95; x.fillStyle = '#c2184f'; x.shadowColor = '#fff'; x.shadowBlur = 34; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,255,255,.9)'; x.font = `700 ${word.px}px ${word.font}, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText(word.text, cx, cy); x.font = `700 ${word.px}px ${word.font}, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word.text, cx, cy); x.restore();
    for (const o of word.dots) { const e = smooth(o.wait, o.wait + 0.55, up); if (!e) continue; const q = 1 - e, px = cx + o.x + o.fx * q * Math.cos(q * 3), py = cy + o.y + o.fy * q + (still ? 0 : Math.sin(t * 1.3 + o.x * 0.05) * 1.5); x.globalAlpha = Math.min(1, e * 2); rose(x, px, py, o.r, o.c); } x.globalAlpha = 1;
  }

  function frame(ms) {
    if (!run) return; const dt = Math.min(0.05, (ms - (old || ms)) / 1000), t = ms / 1000, was = now; old = ms; now += still ? goal - now : (goal - now) * (1 - Math.exp(-dt * 5.5)); speed += (Math.min(1, Math.abs(now - was) / Math.max(dt, 0.001) * 1.4) - speed) * 0.12;
    const bob = still ? 0 : speed; place();
    scenes.forEach((s, i) => {
      const next = scenes[i + 1], prev = scenes[i - 1], gap = next ? next.at - s.at : 1, a = next ? 1 - smooth(s.at + gap * 0.42, s.at + gap * 0.86, now) : 1, on = a > 0 && (!prev || now > prev.at + (s.at - prev.at) * 0.4); s.box.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      const d = now - s.at, z = still ? 1 : 1.1 * Math.exp(d < 0 ? Math.max(d, -0.6) * 0.14 : d * (s.far ?? 0.5)) + Math.sin(t * 0.35 + i) * 0.008; s.box.style.opacity = a; s.box.style.transform = `translate3d(${Math.sin(now * 21) * 4 * bob}px,${Math.abs(Math.sin(now * 21)) * -7 * bob}px,0) scale(${z.toFixed(4)})`;
    });
    dusk.style.opacity = smooth(5, 8, now) * 0.55; shade.style.opacity = 1 - smooth(-1, -0.6, now); x.clearRect(0, 0, W, H);
    if (inside) {
      for (const p of pass) { const far = p.at - now; if (far < 0.004 || far > 0.3) continue; const g = 0.05 / (far + 0.028), s = W * 0.2 * g, im = tint(p.c, 64); x.globalAlpha = smooth(0.3, 0.17, far) * 0.96; x.drawImage(im, W / 2 + p.side * W * (0.26 + g * 0.3) - s, H * (0.5 + (p.y - 0.5) * (0.7 + g * 0.6)) - s, s * 2, s * 2); }
      for (const p of air) { p.y += p.v * dt; if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); } leaf((p.x + Math.sin(t * 0.7 + p.k) * 0.05) * W, p.y * H, p.s, t, p.k, p.c, 0.92); }
      for (let i = burst.length - 1; i >= 0; i--) { const p = burst[i]; p.age += dt; if (p.age > 2.6) { burst.splice(i, 1); continue; } leaf(W / 2 + p.vx * p.age * (1.4 - p.age * 0.2), H * 0.62 - p.vy * p.age + 120 * p.age * p.age, p.s, t * 2, p.k, p.c, 1 - smooth(1.7, 2.6, p.age)); }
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
    bloom(i, on, fast) { if (on && !fast && !still) for (let j = 0; j < 26; j++) burst.push({ age: 0, vx: (Math.random() - 0.5) * W * 0.9, vy: 90 + Math.random() * 230, s: 9 + Math.random() * 12, k: Math.random() * 7, c: j % 3 ? colors[i] : '#ffffff' }); },
    /** The garden stops while a room covers it. This saves the battery. */
    sleep(on) { api.asleep = on; wake(!on && !document.hidden); },
  };
  size(); place(true); requestAnimationFrame(frame); return api;
}
