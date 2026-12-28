// Draws the world. It prepares a place only when she goes there, and frees the memory of old places.
import { THREE, detail, glow, mix, uPx, uTime } from './core';
import { makeSky } from '../scenes/skies';
import { makeThings } from '../scenes/things';
import type { Shared } from '../scenes/things';

import { Film } from './film';

export type Quality = 'high' | 'auto' | 'light';
interface Loaded { sky: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; parts: ReturnType<typeof makeThings>; used: number }
const v = <T>(value: T) => ({ value });

export class Engine {
  readonly camera = new THREE.PerspectiveCamera(66, 1, 0.1, 900);
  readonly s: Shared = { uTravel: v(0), uLocal: v(0), uFinger: v(new THREE.Vector3(0, 0, -9)), uPress: v(0), uGather: v(0), uNear: v(0), uBeat: v(0), uHold: v(0), uBurst: v(0), uDoor: v(0), uOpen: v(0) };
  readonly touch = v(new THREE.Vector3(0, 0, -1)); readonly dim = v(0); readonly drops = v(Array.from({ length: 5 }, () => new THREE.Vector3(0, 0, -99)));
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private loaded = new Map<string, Loaded>(); private scale: number; private min: number; private slow = 0; private changed = 0; private skip = false;
  private sparks: { s: THREE.Sprite; at: number; big: number }[] = []; private dropAt = 0; private tmp = new THREE.Vector3(); private film: Film | null = null; private kick = 0; private stale = false;

  constructor(private canvas: HTMLCanvasElement, private quality: Quality, private names: { ar: string; en: string }, onLost: () => void) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    const weak = (navigator.hardwareConcurrency ?? 4) <= 2; detail.value = quality === 'light' ? 0.45 : weak && quality === 'auto' ? 0.65 : 1;
    this.scale = quality === 'light' ? 1 : quality === 'high' ? 2 : 1.7; this.min = quality === 'high' ? 1.3 : 0.75;
    if (quality !== 'light') this.film = new Film(this.renderer);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost(); });
    this.size(); addEventListener('resize', () => { this.stale = true; });
  }
  private size() {
    // The canvas is as tall as the largest view of Safari, so the address bar does not make it jump.
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.scale)); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.fov = w < h ? 66 : 52; this.camera.updateProjectionMatrix(); this.film?.size(w * this.renderer.getPixelRatio(), h * this.renderer.getPixelRatio()); uPx.value = h * this.renderer.getPixelRatio() / 800;
  }
  load(slug: string) {
    let l = this.loaded.get(slug);
    if (!l) {
      l = { sky: makeSky(slug === 'lastenvelope' ? 'heart' : slug, { uTravel: this.s.uTravel, uBeat: this.s.uBeat, uPress: this.s.uPress, uTouch: this.touch, uDrops: this.drops, uDim: this.dim }), parts: makeThings(slug, this.s, this.names), used: 0 };
      l.sky.visible = false; for (const m of l.parts) m.visible = false; this.scene.add(l.sky, ...l.parts); this.loaded.set(slug, l); this.renderer.compileAsync(this.scene, this.camera).catch(() => { /* It is compiled at the first draw. */ });
    }
    l.used = uTime.value;
    if (this.loaded.size > 4) { const [old, o] = [...this.loaded].sort((a, b) => a[1].used - b[1].used)[0]; for (const m of [o.sky, ...o.parts]) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } this.loaded.delete(old); }
    return l;
  }
  look(yaw: number, pitch: number, sway: number) { const t = uTime.value; this.camera.rotation.set(pitch + Math.sin(t * 0.31) * 0.022 * sway, yaw + Math.sin(t * 0.23) * 0.04 * sway, yaw * 0.35 + Math.sin(t * 0.19) * 0.03 * sway, 'YXZ'); this.camera.updateMatrixWorld(); }
  point(x: number, y: number, k: number) { this.tmp.set(x, y, 0.5).unproject(this.camera).normalize(); this.touch.value.lerp(this.tmp, k).normalize(); this.s.uFinger.value.copy(this.touch.value).multiplyScalar(9); }
  spark(big = 1) { const s = glow(['#ffd9c0', '#ffa3b5', '#bfe6ff'][this.sparks.length % 3], 0.4, 0.9); s.position.copy(this.s.uFinger.value); this.scene.add(s); this.sparks.push({ s, at: 0, big }); }
  ripple() { const d = this.touch.value; if (d.y > -0.03) return false; this.drops.value[this.dropAt].set(d.x / -d.y * 1.5, d.z / -d.y * 1.5 - this.s.uTravel.value * 0.25, uTime.value); this.dropAt = (this.dropAt + 1) % 5; return true; }
  /** x and y are part of the half screen. The answer is in pixels. */
  project(x: number, y: number, d: number): [number, number] {
    const hh = Math.tan(this.camera.fov * Math.PI / 360) * d; this.tmp.set(x * hh * this.camera.aspect, y * hh, -d).project(this.camera); return [(this.tmp.x + 1) / 2 * innerWidth, (1 - this.tmp.y) / 2 * innerHeight];
  }
  /** warp (0 to 1) is the dive between two places, wave (0 to 1) is the movement of water in front of the eyes. */
  draw(cur: string, next: string | null, k: number, dt: number, real: number, warp = 0, wave = 0) {
    if (this.quality === 'light' && (this.skip = !this.skip)) return;
    // A new size empties the canvas, so it happens just before a picture is drawn. In this way nothing flickers.
    if (this.stale) { this.stale = false; this.size(); }
    const a = this.load(cur), b = next ? this.load(next) : null;
    for (const l of this.loaded.values()) { const w = l === a ? (b ? Math.max(0, 1 - k * 1.7) : 1) : l === b ? Math.max(0, k * 1.7 - 0.7) : 0; l.sky.visible = l === a || l === b; for (const m of l.parts) { m.visible = w > 0.002; m.material.uniforms.uAlpha.value = w; } }
    a.sky.renderOrder = -10; a.sky.material.uniforms.uShow.value = 1; if (b) { b.sky.renderOrder = -9; b.sky.material.uniforms.uShow.value = k; }
    for (const s of [...this.sparks]) { s.at += dt; const q = s.at / 1.5; s.s.scale.setScalar((0.4 + q * 2.6) * s.big); s.s.material.opacity = Math.max(0, 0.75 * (1 - q) ** 2); if (q >= 1) { this.scene.remove(s.s); s.s.material.dispose(); this.sparks.splice(this.sparks.indexOf(s), 1); } }
    if (Math.abs(warp - this.kick) > 0.004) { this.kick = warp; this.camera.fov = (this.camera.aspect < 1 ? 66 : 52) + warp * 13; this.camera.updateProjectionMatrix(); }
    if (this.film) this.film.draw(this.scene, this.camera, warp, wave); else this.renderer.render(this.scene, this.camera);
    // A slow phone gets a softer picture, and the movement stays smooth.
    this.slow = real > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 40 && this.scale > this.min && uTime.value - this.changed > 2.5) { this.scale = Math.max(this.min, this.scale - 0.3); this.slow = 0; this.changed = uTime.value; this.stale = true; }
  }
  info() { return { scale: this.scale, calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, loaded: [...this.loaded.keys()], geometries: this.renderer.info.memory.geometries }; }
}
export const follow = (now: number, goal: number, speed: number, dt: number) => mix(now, goal, 1 - Math.exp(-dt * speed));
