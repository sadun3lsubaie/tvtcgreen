// The night sky. It draws slowly (12 frames per second) and stops when the page is hidden.
export function startStars(canvas, animate) {
  const g = canvas.getContext('2d');
  if (!g) return;
  let stars = [], w = 0, h = 0, timer = 0;
  const css = getComputedStyle(document.documentElement);
  const colors = ['--ivory', '--lavender', '--blush', '--gold'].map((c) => css.getPropertyValue(c).trim() || '#fff');

  function size() {
    if (innerWidth === w && Math.abs(innerHeight - h) < 120) return; // the Safari toolbar changes the height
    w = innerWidth; h = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * dpr; canvas.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(190, Math.round((w * h) / 4200));
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() ** 1.25 * h, r: Math.random() ** 3 * 1.5 + 0.35,
      c: colors[Math.random() < 0.7 ? 0 : 1 + Math.floor(Math.random() * 3)], p: Math.random() * 6.3, s: 0.3 + Math.random() * 1.1,
    }));
    draw(0);
  }
  function draw(t) {
    g.clearRect(0, 0, w, h);
    for (const s of stars) {
      g.globalAlpha = 0.45 + 0.4 * Math.sin(s.p + (t / 1000) * s.s);
      g.fillStyle = s.c;
      g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.2832); g.fill();
    }
  }
  function loop() { draw(performance.now()); timer = setTimeout(loop, 83); }
  function toggle() { clearTimeout(timer); if (animate && !document.hidden) loop(); }
  size();
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', toggle);
  toggle();
}
