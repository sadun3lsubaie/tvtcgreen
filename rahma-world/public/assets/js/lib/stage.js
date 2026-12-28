// A small Three.js stage: size, frame loop, visibility and cleanup.
import * as THREE from '../vendor/three.module.min.js';
import { motion } from './env.js';

export { THREE };

export class Stage {
  /** Throws an error when WebGL is not available. The caller then shows the fallback. */
  constructor(canvas, fov = 40) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: (devicePixelRatio || 1) < 2, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, motion() === 'light' ? 1.25 : 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
    this.clock = 0; this.last = 0; this.raf = 0; this.dead = false;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.running = false; // a still picture must stay still when she returns to the page
    this.onHide = () => (document.hidden ? this.pause() : this.running && this.play());
    document.addEventListener('visibilitychange', this.onHide);
    this.onLost = (e) => { e.preventDefault(); if (!this.dead) { this.pause(); this.lost?.(); } };
    canvas.addEventListener('webglcontextlost', this.onLost);
    this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h || this.dead) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.fit?.(w / h);
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }
  play() {
    if (this.raf || this.dead) return;
    this.running = true;
    this.last = performance.now();
    const frame = (now) => {
      this.raf = requestAnimationFrame(frame);
      const dt = Math.min((now - this.last) / 1000, 0.05); this.last = now; this.clock += dt;
      this.update?.(this.clock, dt);
      this.renderer.render(this.scene, this.camera);
    };
    this.raf = requestAnimationFrame(frame);
  }
  /** Draws one frame. Used when motion is off. */
  still() { this.update?.(this.clock, 0); this.renderer.render(this.scene, this.camera); }
  pause() { cancelAnimationFrame(this.raf); this.raf = 0; }
  dispose() {
    this.pause(); this.dead = true;
    this.observer.disconnect();
    document.removeEventListener('visibilitychange', this.onHide);
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat().filter(Boolean)) { m.map?.dispose(); m.dispose(); }
      o.dispose?.();
    });
    // The context stays with the canvas, so the same canvas works on the next visit.
    this.renderer.dispose();
  }
}
