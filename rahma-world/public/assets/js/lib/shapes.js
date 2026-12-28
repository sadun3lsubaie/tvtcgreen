// The shapes that her stars make. Each function gives n points. The width is from -1 to 1.
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const TAU = Math.PI * 2;
const points = (n, fn) => { const out = new Float32Array(n * 3); for (let i = 0; i < n; i++) out.set(fn(i, n), i * 3); return out; };

/** Takes points from a drawing. The drawing is a square of 512. */
function drawn(n, paint, { depth = 0.1, wide = 512, high = 512 } = {}) {
  const c = document.createElement('canvas'); c.width = wide; c.height = high;
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  paint(g);
  const d = g.getImageData(0, 0, wide, high).data, on = [];
  for (let y = 0; y < high; y += 2) for (let x = 0; x < wide; x += 2) if (d[(y * wide + x) * 4 + 3] > 130) on.push(x, y);
  if (!on.length) return galaxy(n);
  return points(n, () => { const i = Math.floor(Math.random() * on.length / 2) * 2; return [((on[i] + rnd(2)) / wide - 0.5) * 2, (0.5 - (on[i + 1] + rnd(2)) / high) * 2 * (high / wide), rnd(depth, -depth)]; });
}
/** Words as stars. The font must be ready before the call. The word fills the full width. */
export const word = (n, text, font = 'Rakkas') => {
  const p = drawn(n, (g) => {
    let size = 330; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; if (/[\u0600-\u06ff]/.test(text)) g.direction = 'rtl';
    do { g.font = `${size -= 8}px "${font}"`; } while (g.measureText(text).width > 900 && size > 40);
    const m = g.measureText(text); g.fillText(text, 512, 300 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }, { wide: 1024, high: 600, depth: 0.05 });
  let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
  for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
  const k = Math.min(2 / (x1 - x0), 1.15 / (y1 - y0)), x = (x0 + x1) / 2, y = (y0 + y1) / 2;
  for (let i = 0; i < p.length; i += 3) { p[i] = (p[i] - x) * k; p[i + 1] = (p[i + 1] - y) * k; }
  return p;
};

export const heart = (n) => points(n, () => {
  // Points with the same density everywhere, and a few more at the edge.
  for (;;) {
    const x = rnd(1.2, -1.2), y = rnd(1.3, -1.1), v = (x * x + y * y - 1) ** 3 - x * x * y ** 3;
    if (v > 0) continue;
    const edge = Math.min(1, -v * 2.4); // 0 at the edge, 1 in the middle
    if (Math.random() < edge * 0.55) continue;
    return [x / 1.16, (y - 0.1) / 1.16, (Math.random() < 0.5 ? -1 : 1) * Math.sqrt(edge) * 0.36 + rnd(0.03, -0.03)];
  }
});
export const galaxy = (n) => points(n, () => {
  const r = Math.random() ** 0.6 * 1.5, arm = Math.floor(rnd(3)) * (TAU / 3), a = arm + r * 3.1 + rnd(0.5, -0.5) * (1.1 - r * 0.45);
  return [Math.cos(a) * r, Math.sin(a) * r * 0.62 + rnd(0.05, -0.05), Math.sin(a) * r * 0.7];
});
/** The known rose surface: one long spiral petal. */
export const rose = (n) => points(n, () => {
  const x = Math.sqrt(Math.random()), a = rnd(15 * Math.PI, -2 * Math.PI), phi = (Math.PI / 2) * Math.exp(-a / (8 * Math.PI));
  const y = 1.95653 * x * x * (1.27689 * x - 1) ** 2 * Math.sin(phi), m = (((3.6 * a) % TAU) + TAU) % TAU;
  const X = 1 - 0.5 * (1.25 * (1 - m / Math.PI) ** 2 - 0.25) ** 2, r = X * (x * Math.sin(phi) + y * Math.cos(phi)), h = X * (x * Math.cos(phi) - y * Math.sin(phi));
  const X1 = r * Math.sin(a), Z1 = r * Math.cos(a), tilt = 0.95;
  return [X1 * 0.98, (h - 0.35) * Math.cos(tilt) - Z1 * Math.sin(tilt) * -1 * 0.95, (h - 0.35) * Math.sin(tilt) + Z1 * Math.cos(tilt)];
});
export const infinity = (n) => points(n, () => {
  const t = rnd(TAU), k = 1 / (1 + Math.sin(t) ** 2), w = 0.085 * (0.6 + Math.random()), b = rnd(TAU);
  return [Math.cos(t) * k * 0.96 + Math.cos(b) * w, Math.sin(t) * Math.cos(t) * k * 1.15 + Math.sin(b) * w, Math.sin(t * 2) * 0.22];
});
export const crescent = (n) => drawn(n, (g) => {
  g.beginPath(); g.arc(270, 262, 205, 0, TAU); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(188, 214, 178, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
  const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, k = i % 2 ? r * 0.3 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); };
  star(186, 190, 74); star(92, 330, 34); star(262, 78, 22);
});
export const crown = (n) => drawn(n, (g) => {
  g.lineWidth = 22; g.beginPath(); g.moveTo(74, 372); g.lineTo(44, 176); g.lineTo(158, 268); g.lineTo(256, 104); g.lineTo(354, 268); g.lineTo(468, 176); g.lineTo(438, 372); g.closePath(); g.stroke();
  g.globalAlpha = 1; g.fillRect(84, 398, 344, 22); for (const [x, y, r] of [[44, 160, 22], [256, 84, 27], [468, 160, 22], [256, 320, 20], [160, 330, 12], [352, 330, 12]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
});
export const envelope = (n) => drawn(n, (g) => {
  g.lineWidth = 15; g.strokeRect(46, 128, 420, 280); g.beginPath(); g.moveTo(50, 134); g.lineTo(256, 296); g.lineTo(462, 134); g.moveTo(50, 404); g.lineTo(196, 252); g.moveTo(462, 404); g.lineTo(316, 252); g.stroke();
  g.save(); g.translate(256, 262); g.scale(5, 5); g.beginPath(); for (let t = 0; t < TAU; t += 0.05) g.lineTo(0.95 * 16 * Math.sin(t) ** 3 * 0.75, -0.75 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 5; g.stroke(); g.globalCompositeOperation = 'source-over'; g.fill(); g.restore();
});
export const gift = (n) => drawn(n, (g) => {
  g.lineWidth = 15; g.strokeRect(92, 246, 328, 214); g.strokeRect(66, 178, 380, 68); g.fillRect(236, 178, 40, 282);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256, 176); g.bezierCurveTo(256 + s * 40, 60, 256 + s * 170, 50, 256 + s * 130, 140); g.bezierCurveTo(256 + s * 110, 176, 256 + s * 50, 176, 256, 176); g.stroke(); }
});
