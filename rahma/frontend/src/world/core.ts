// Shared tools: time, soft light, points in the shape of a word, surfaces.
import * as THREE from 'three';
export { THREE };
export type Uniforms = Record<string, { value: any }>;
export type V3 = [number, number, number];

export const uTime = { value: 0 }, uPx = { value: 1 };
export const detail = { value: 1 }; // 1 on strong devices, less on weak ones: the number of particles
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
let seed = 7;
export const rnd = (a = 1, b?: number) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
export const many = (n: number) => Math.max(12, Math.round(n * detail.value));

let soft: THREE.CanvasTexture | undefined;
export function glow(color: string, size: number, opacity = 1) {
  if (!soft) {
    const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of [[0, 1], [0.12, 0.62], [0.35, 0.2], [0.7, 0.04], [1, 0]]) r.addColorStop(at, `rgba(255,255,255,${a})`);
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); soft = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); return s;
}
const declare = (u: Uniforms) => Object.entries(u).map(([k, x]) => `uniform ${typeof x.value === 'number' ? 'float' : 'vec3'} ${k};`).join('');

interface Cloud { positions: Float32Array; colors: Float32Array; sizes: Float32Array; move?: string; uniforms?: Uniforms; twinkle?: number; extra?: Record<string, Float32Array> }
/** Points of light. `move` is GLSL that changes p (vec3). It can use s (seed), t (time) and lit (light). */
export function cloud({ positions, colors, sizes, move = '', uniforms = {}, twinkle = 0.35, extra = {} }: Cloud) {
  const n = positions.length / 3, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: n }, () => rnd()), 1));
  for (const [k, a] of Object.entries(extra)) g.setAttribute(k, new THREE.BufferAttribute(a, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime, uPx, uAlpha: { value: 0 }, ...uniforms },
    vertexShader: `uniform float uTime,uPx,uAlpha;${declare(uniforms)}${Object.keys(extra).map((k) => `attribute vec3 ${k};`).join('')}
      attribute vec3 aColor;attribute float aSize,aSeed;varying vec3 vC;varying float vA;
      void main(){vec3 p=position;float s=aSeed,t=uTime,lit=1.;${move}
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(64.,aSize*uPx*(10./max(.5,-mv.z)));vC=aColor;
        vA=uAlpha*lit*(1.-${twinkle.toFixed(2)}*(.5+.5*sin(t*(1.+s*2.5)+s*40.)));}`,
    fragmentShader: 'varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);a=a*a*.75+smoothstep(.3,0.,d)*.6;gl_FragColor=vec4(vC*a*vA,1.);}',
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}
export const paint = (n: number, list: string[]) => { const out = new Float32Array(n * 3), cs = list.map((c) => new THREE.Color(c)); for (let i = 0; i < n; i++) cs[Math.floor(rnd(cs.length))].toArray(out, i * 3); return out; };
export const sizes = (n: number, a: number, b: number) => Float32Array.from({ length: n }, () => rnd(a, b));

/** Random places inside the shape of a word, centred, with the given width. */
export function wordPoints(text: string, count: number, width: number, font = '"Aref Ruqaa"') {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
  c.width = 720; c.height = 420; g.font = `190px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const wide = g.measureText(text).width; if (wide > 620) g.font = `${190 * 620 / wide}px ${font}`;
  g.fillText(text, 360, 210);
  const px = g.getImageData(0, 0, 720, 420).data, on: [number, number][] = []; let x0 = 720, x1 = 0, y0 = 420, y1 = 0;
  for (let y = 0; y < 420; y += 2) for (let x = 0; x < 720; x += 2) if (px[(y * 720 + x) * 4 + 3] > 120) { on.push([x, y]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const k = width / Math.max(1, x1 - x0), out = new Float32Array(count * 3);
  if (on.length) for (let i = 0; i < count; i++) { const [x, y] = on[Math.floor(rnd(on.length))]; out.set([(x + rnd(2) - (x0 + x1) / 2) * k, -(y + rnd(2) - (y0 + y1) / 2) * k, rnd(-0.06, 0.06)], i * 3); }
  return out;
}
/** A surface made from a function (u, v) => [x, y, z]. */
export function surface(nu: number, nv: number, fn: (u: number, v: number) => V3) {
  const g = new THREE.BufferGeometry(), p: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...fn(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** One shape, many copies. `place` gives x, y, z and size for each copy. */
export function copies(shape: THREE.BufferGeometry, n: number, place: (i: number) => [number, number, number, number], u: Uniforms, vertex: string, fragment: string, extra: THREE.ShaderMaterialParameters = {}) {
  const g = new THREE.InstancedBufferGeometry(); g.index = shape.index; for (const [k, v] of Object.entries(shape.attributes)) g.setAttribute(k, v as THREE.BufferAttribute);
  const at = new Float32Array(n * 4), tint = new Float32Array(n * 4); for (let i = 0; i < n; i++) { at.set(place(i), i * 4); tint.set([rnd(), rnd(), rnd(), rnd()], i * 4); }
  g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('iSeed', new THREE.InstancedBufferAttribute(tint, 4)); g.instanceCount = n;
  const names = `uniform float uTime,uAlpha;${declare(u)}`;
  // Solid shapes are in the transparent list too, so they are always drawn after the sky.
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { uTime, uAlpha: { value: 0 }, ...u }, vertexShader: `${names}attribute vec4 iAt,iSeed;${vertex}`, fragmentShader: `precision highp float;${names}${fragment}`, ...extra }));
  m.frustumCulled = false; return m;
}
export const LIGHT = { depthWrite: false, blending: THREE.AdditiveBlending } as const;
/** Many separate strips in one shape. aK is the number of the strip. */
export function strips(count: number, nu: number, nv: number, fn: (u: number, v: number) => V3 = (u, v) => [u, v, 0]) {
  const p: number[] = [], uv: number[] = [], k: number[] = [], ix: number[] = [];
  for (let s = 0; s < count; s++) { const base = p.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...fn(i / nu, j / nv)); uv.push(i / nu, j / nv); k.push(s); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1)); g.setIndex(ix); return g;
}
