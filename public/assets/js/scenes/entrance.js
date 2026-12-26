// A portal of light. About 2600 points in a ring. She flies through it.
import { $, gsap, motion } from '../lib/env.js';
import { cfg } from '../lib/env.js';

let stage = null, intro = null, done = false;

const vertex = `
attribute vec4 seed; uniform float t, grow, px; varying float mixer; varying float glow;
void main(){
  float a = seed.x * 6.28318 + t * (0.10 + seed.y * 0.22);
  float spread = (seed.z - 0.5) * (0.16 + 0.9 * pow(seed.w, 3.0));
  float r = (1.62 + spread + 0.05 * sin(a * 5.0 + t)) * grow;
  vec3 p = vec3(cos(a) * r, sin(a) * r * 1.12, (seed.w - 0.5) * 0.9 + 0.12 * sin(t + seed.x * 40.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  mixer = seed.y; glow = 0.5 + 0.6 * (1.0 - abs(spread) * 1.6);
  gl_PointSize = px * (3.5 + seed.w * 7.0) / -mv.z * 3.4;
  gl_Position = projectionMatrix * mv;
}`;
const fragment = `
uniform vec3 a, b, c; uniform float fade; varying float mixer; varying float glow;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float k = smoothstep(0.5, 0.0, d);
  vec3 col = mixer < 0.55 ? mix(a, b, mixer / 0.55) : mix(b, c, (mixer - 0.55) / 0.45);
  gl_FragColor = vec4(col, k * k * glow * fade);
}`;

async function portal() {
  const { Stage, THREE } = await import('../lib/stage.js');
  const s = new Stage($('portal'), 45);
  const n = motion() === 'light' ? 1100 : 2600, seed = new Float32Array(n * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const color = (hex) => ({ value: new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace) });
  const mat = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, grow: { value: motion() === 'off' ? 1 : 0.05 }, fade: { value: motion() === 'off' ? 1 : 0 }, px: { value: s.renderer.getPixelRatio() }, a: color(cfg.colors.gold), b: color(cfg.colors.rose), c: color(cfg.colors.lavender) },
  });
  const ring = new THREE.Points(geo, mat);
  ring.frustumCulled = false; s.scene.add(ring);
  s.fit = (aspect) => { s.camera.position.z = aspect < 0.8 ? 8.6 : 5.6; s.home = s.camera.position.z; };
  s.update = (t) => { mat.uniforms.t.value = t; };
  s.resize();
  s.mat = mat;
  return s;
}

function finish(ctx, fly) {
  if (done) return;
  done = true;
  ctx.startMusic();
  intro?.kill();
  const next = () => ctx.go('world');
  if (!fly || motion() === 'off' || !gsap()) { next(); return; }
  const tl = gsap().timeline({ onComplete: next });
  tl.to('.entrance-text, .entrance-skip', { autoAlpha: 0, duration: 0.5 }, 0);
  if (stage) {
    tl.to(stage.camera.position, { z: 0.6, duration: 1.5, ease: 'power3.in' }, 0)
      .to(stage.mat.uniforms.grow, { value: 1.5, duration: 1.5, ease: 'power2.in' }, 0);
  }
}

export async function enter(el, ctx) {
  done = false;
  $('discover').onclick = () => finish(ctx, true);
  $('skip').onclick = () => finish(ctx, false);
  const g = gsap();
  if (g && motion() !== 'off') {
    g.set('.entrance-text, .entrance-skip', { autoAlpha: 1 });
    intro = g.timeline()
      .from('#scene-entrance .wordmark', { autoAlpha: 0, scale: 1.18, letterSpacing: '0.4em', duration: 1.9, ease: 'power3.out' }, 1.1)
      .from('.entrance-en', { autoAlpha: 0, duration: 1.1 }, 2.6)
      .from('.entrance-ar', { autoAlpha: 0, y: 10, duration: 1.1 }, 3.4)
      .from('#discover', { autoAlpha: 0, duration: 0.9 }, 4.2);
  }
  try {
    const s = await portal();
    if (done || el.hidden) { s.dispose(); return; }
    stage = s;
    s.lost = () => el.classList.add('no-webgl');
    if (motion() === 'off') { s.still(); return; }
    s.play();
    g?.to(s.mat.uniforms.fade, { value: 1, duration: 1.6 });
    g?.to(s.mat.uniforms.grow, { value: 1, duration: 2.6, ease: 'expo.out' });
  } catch { el.classList.add('no-webgl'); }
}
export function leave() { done = true; intro?.kill(); intro = null; stage?.dispose(); stage = null; }
