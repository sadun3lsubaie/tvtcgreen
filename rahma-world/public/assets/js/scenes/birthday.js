// A 3D cake with candles. She blows them out.
import { $, cfg, gsap, motion, secs } from '../lib/env.js';
import { confetti, fireworks, sparkle } from '../lib/sparks.js';

let stage = null, lit = true, token = 0;

async function build(canvas) {
  const [{ Stage, THREE }] = await Promise.all([import('../lib/stage.js'), document.fonts?.load('700 80px "El Messiri"', 'رحمة').catch(() => {})]);
  const s = new Stage(canvas, 32), c = cfg.colors, cake = new THREE.Group();
  s.scene.add(cake);
  const mat = (color, rough = 0.62, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const ivory = mat(c.ivory), blush = mat(c.blush), rose = mat(c.rose), gold = mat(c.gold, 0.34, 0.45), cream = mat('#fffdf8', 0.45);
  const add = (geo, m, y, parent = cake) => { const o = new THREE.Mesh(geo, m); o.position.y = y; parent.add(o); return o; };
  const dummy = new THREE.Object3D();
  const many = (geo, m, n, place) => {
    const o = new THREE.InstancedMesh(geo, m, n);
    for (let i = 0; i < n; i++) { dummy.position.set(0, 0, 0); dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); place(i, dummy); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); }
    cake.add(o); return o;
  };

  add(new THREE.CylinderGeometry(2.05, 1.9, 0.1, 72), gold, -0.05);
  add(new THREE.CylinderGeometry(0.55, 0.95, 0.42, 48), gold, -0.3);
  const tiers = [{ r: 1.62, h: 0.92, y: 0, m: ivory }, { r: 1.14, h: 0.78, y: 0.92, m: blush }, { r: 0.72, h: 0.62, y: 1.7, m: rose }];
  for (const t of tiers) {
    add(new THREE.CylinderGeometry(t.r, t.r, t.h, 72), t.m, t.y + t.h / 2);
    const top = t.y + t.h;
    const rim = add(new THREE.TorusGeometry(t.r - 0.03, 0.075, 12, 72), cream, top); rim.rotation.x = Math.PI / 2;
    const disc = add(new THREE.CircleGeometry(t.r - 0.02, 64), cream, top + 0.03); disc.rotation.x = -Math.PI / 2;
    const drips = Math.round(t.r * 15);
    many(new THREE.CapsuleGeometry(0.062, 0.2, 4, 10), cream, drips, (i, d) => {
      const a = (i / drips) * 6.2832, len = 0.55 + 0.85 * Math.abs(Math.sin(i * 2.4 + t.r * 9));
      d.position.set(Math.cos(a) * (t.r + 0.01), top - 0.1 * len - 0.02, Math.sin(a) * (t.r + 0.01)); d.scale.set(1, len, 1);
    });
    const pearls = Math.round(t.r * 30);
    many(new THREE.SphereGeometry(0.052, 14, 10), gold, pearls, (i, d) => {
      const a = (i / pearls) * 6.2832; d.position.set(Math.cos(a) * (t.r + 0.03), t.y + 0.05, Math.sin(a) * (t.r + 0.03));
    });
  }
  // Roses on the step between the first tier and the second tier
  const petals = 7 * 6;
  many(new THREE.SphereGeometry(0.1, 12, 8), mat(c.rose, 0.7), petals, (i, d) => {
    const flower = Math.floor(i / 6), p = i % 6, a = 0.75 + (flower / 7) * 6.2832, k = (p / 5) * 6.2832;
    const x = Math.cos(a) * 1.38, z = Math.sin(a) * 1.38;
    if (p === 5) { d.position.set(x, 1.06, z); d.scale.setScalar(0.8); return; }
    d.position.set(x + Math.cos(k) * 0.085, 1.0, z + Math.sin(k) * 0.085); d.scale.set(1, 0.7, 1);
  });

  if (cfg.birthday.cakeText) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256;
    const g = cv.getContext('2d');
    g.fillStyle = '#8a5a2b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = /[\u0600-\u06ff]/.test(cfg.birthday.cakeText) ? 'rtl' : 'ltr';
    let size = 170;
    do { g.font = `700 ${size}px "El Messiri","Cormorant Garamond",serif`; size -= 8; } while (g.measureText(cfg.birthday.cakeText).width > 940 && size > 30);
    g.fillText(cfg.birthday.cakeText, 512, 128);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const arc = 1.5, band = new THREE.Mesh(new THREE.CylinderGeometry(1.635, 1.635, 0.61, 48, 1, true, -arc / 2, arc), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.5 }));
    band.position.y = 0.41; cake.add(band);
  }

  // Candles
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = glowCanvas.height = 64;
  const gg = glowCanvas.getContext('2d'), grad = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,225,150,.95)'); grad.addColorStop(0.3, 'rgba(255,180,90,.4)'); grad.addColorStop(1, 'rgba(255,150,80,0)');
  gg.fillStyle = grad; gg.fillRect(0, 0, 64, 64);
  const glowMap = new THREE.CanvasTexture(glowCanvas);
  const n = cfg.birthday.candles, flames = [];
  const flameGeo = new THREE.SphereGeometry(0.055, 12, 12); flameGeo.scale(1, 2, 1); flameGeo.translate(0, 0.1, 0);
  const wax = [c.gold, c.lavender, c.ivory].map((x) => mat(x, 0.5)), wick = mat('#33222b', 1);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832 + 1.57, r = n === 1 ? 0 : n < 7 ? 0.42 : 0.54, holder = new THREE.Group();
    holder.position.set(Math.cos(a) * r, 2.35, Math.sin(a) * r); cake.add(holder);
    add(new THREE.CylinderGeometry(0.045, 0.045, 0.52, 14), wax[i % 3], 0.24, holder);
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6), wick, 0.53, holder);
    const flame = add(flameGeo, new THREE.MeshBasicMaterial({ color: '#fff0c0' }), 0.54, holder);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.position.y = 0.65; glow.scale.setScalar(0.85); holder.add(glow);
    const smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: '#b9aebf', transparent: true, opacity: 0, depthWrite: false }));
    smoke.position.y = 0.6; smoke.scale.setScalar(0.25); holder.add(smoke);
    flames.push({ flame, glow, smoke, power: 1, phase: i * 1.7 });
  }
  s.scene.add(new THREE.HemisphereLight('#fff1f5', '#3a2650', 1.5));
  const key = new THREE.DirectionalLight('#ffe9cf', 2.1); key.position.set(3, 5, 5); s.scene.add(key);
  const rim = new THREE.DirectionalLight(c.lavender, 1.6); rim.position.set(-4, 3, -3); s.scene.add(rim);
  const candle = new THREE.PointLight('#ffb765', 9, 6, 1.7); candle.position.set(0, 3.25, 0.4); s.scene.add(candle);

  s.fit = (aspect) => { const z = aspect < 1.05 ? 10.6 / Math.max(aspect, 0.55) * 0.97 : 9.6; s.camera.position.set(0, 3.5 + z * 0.09, z); s.camera.lookAt(0, 1.32, 0); };
  let turn = 0, speed = 0, drag = null;
  canvas.onpointerdown = (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = (e) => { if (drag === null) return; speed = (e.clientX - drag) * 0.35; turn += (e.clientX - drag) * 0.01; drag = e.clientX; if (motion() === 'off') { s.still(); } };
  canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
  s.update = (t, dt) => {
    if (drag === null) { turn += speed * dt; speed *= 1 - Math.min(1, 2.2 * dt); }
    cake.rotation.y = turn + (motion() === 'off' ? 0 : Math.sin(t * 0.4) * 0.28);
    let sum = 0;
    for (const f of flames) {
      const w = 0.88 + 0.12 * Math.sin(t * 11 + f.phase) + 0.06 * Math.sin(t * 23 + f.phase * 2);
      f.flame.visible = f.glow.visible = f.power > 0.01;
      f.flame.scale.set(f.power, f.power * w, f.power); f.flame.rotation.z = Math.sin(t * 5 + f.phase) * 0.1;
      f.glow.material.opacity = f.power * w; sum += f.power * w;
    }
    candle.intensity = (9 * sum) / flames.length;
  };
  s.flames = flames;
  s.resize();
  return s;
}

function setFlames(on) {
  $('cake').classList.toggle('is-out', !on);
  if (!stage) return;
  stage.flames.forEach((f, i) => {
    if (!gsap() || motion() === 'off') { f.power = on ? 1 : 0; return; }
    gsap().to(f, { power: on ? 1 : 0, duration: on ? 0.6 : 0.25, delay: i * 0.12, ease: 'power2.inOut' });
    if (!on) gsap().fromTo(f.smoke.material, { opacity: 0.55 }, { opacity: 0, duration: 1.9, delay: i * 0.12 + 0.15 });
    if (!on) gsap().fromTo(f.smoke.position, { y: 0.6 }, { y: 1.7, duration: 1.9, delay: i * 0.12 + 0.15, ease: 'power1.out' });
  });
  if (motion() === 'off') stage.still();
}

/** Each balloon hides one line. */
function balloons() {
  const all = [...document.querySelectorAll('#balloons button')], say = $('birthday-say');
  let popped = 0;
  say.textContent = say.dataset.hint ??= say.textContent;
  all.forEach((b) => {
    b.classList.remove('is-popped'); b.disabled = false;
    b.onclick = () => {
      const r = b.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height / 2, 34);
      b.classList.add('is-popped'); b.disabled = true;
      const lines = cfg.birthday.balloons; say.textContent = lines[popped] ?? ''; popped++;
      if (gsap() && motion() !== 'off') gsap().fromTo(say, { scale: 0.8, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, ease: 'back.out(2)' });
      if (popped === all.length) confetti(90);
    };
  });
}

export async function enter(el) {
  const mine = ++token, button = $('blow'), message = $('birthday-message');
  const labels = [button.dataset.label ??= button.textContent, button.dataset.relight];
  lit = true; button.textContent = labels[0]; message.hidden = true;
  setFlames(true); balloons(); el.classList.remove('is-wishing');
  button.onclick = async () => {
    if (lit && motion() !== 'off') { // a quiet moment for her wish
      button.disabled = true; button.textContent = button.dataset.wish; el.classList.add('is-wishing');
      await new Promise((r) => { setTimeout(r, 2600); });
      el.classList.remove('is-wishing'); button.disabled = false;
      if (mine !== token) return;
    }
    lit = !lit;
    button.textContent = labels[lit ? 0 : 1];
    setFlames(lit);
    if (lit) { message.hidden = true; return; }
    const wait = secs(cfg.birthday.candles * 0.12 + 0.5) * 1000;
    button.disabled = true;
    setTimeout(() => {
      button.disabled = false;
      if (mine !== token) return;
      if (cfg.birthday.confetti) confetti(170);
      if (cfg.birthday.fireworks) fireworks(7);
      message.hidden = false;
      if (gsap() && motion() !== 'off') gsap().fromTo(message, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 1.1, ease: 'power3.out' });
      message.focus({ preventScroll: true });
      message.scrollIntoView({ block: 'nearest', behavior: motion() === 'off' ? 'auto' : 'smooth' });
    }, wait);
  };
  const flat = () => { $('cake-canvas').hidden = true; $('cake-flat').removeAttribute('hidden'); };
  // The scene opens at once. The cake follows when the 3D library is ready.
  build($('cake-canvas')).then((s) => {
    if (mine !== token) { s.dispose(); return; }
    stage = s; s.lost = flat;
    if (!lit) setFlames(false);
    if (motion() === 'off') s.still(); else s.play();
  }).catch(flat);
}
export function leave() { token++; stage?.dispose(); stage = null; }
