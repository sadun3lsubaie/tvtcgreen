// Her sky. It stays behind all the sections: coloured clouds, stars, falling petals, and thousands of
// small lights that change their shape in each section. Between two sections she flies through it.
import * as THREE from '../vendor/three.module.min.js';
import { Film } from './film.js';
import * as shapes from './shapes.js';

const FAR = 6, FOV = 50, HIGH = 2 * FAR * Math.tan((FOV * Math.PI) / 360);
const V = 'uniform float uT,uTravel,uPx;';

/** The three colours of the clouds, the amount of petals and the light of the clouds. */
const MOODS = {
  gate: ['#2a0716', '#7a1d3f', '#d98a5a', 0.35, 0.8], entrance: ['#2a0716', '#8c2148', '#e8a06a', 0.55, 1],
  world: ['#260822', '#7c1f55', '#e0806c', 0.3, 0.95], gallery: ['#170a26', '#4b2360', '#c8687a', 0.15, 0.75],
  game: ['#24071f', '#7c1f5e', '#f08a6b', 0.2, 0.9], reasons: ['#22060f', '#7d1a2f', '#e6a45c', 0.2, 0.85],
  garden: ['#1a0a10', '#6a1534', '#f29a9a', 1, 0.95], letter: ['#1e0a0a', '#6e2a22', '#eab06c', 0.35, 0.8],
  birthday: ['#23071b', '#7a2050', '#f0a57a', 0.4, 0.9], newyear: ['#120718', '#432056', '#e9b36a', 0.1, 0.8], surprise: ['#2b0616', '#7d1b40', '#c9705e', 0.7, 0.72],
};

export class Sky {
  /** It throws an error when WebGL is not available. The caller then shows the simple stars. */
  constructor(canvas, { motion = 'full', name = 'رحمة', year = '2027' } = {}) {
    this.canvas = canvas; this.name = name; this.year = year; this.still = motion === 'off'; this.light = motion === 'light';
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.ratio = Math.min(devicePixelRatio || 1, this.light ? 1.2 : 1.75);
    this.film = new Film(this.renderer);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 90);
    this.u = { uT: { value: 0 }, uTravel: { value: 0 }, uPx: { value: 1 }, uPetals: { value: 0 }, uGlow: { value: 1 }, uTilt: { value: new THREE.Vector2() }, c1: { value: new THREE.Color('#1f0618') }, c2: { value: new THREE.Color('#6b1b45') }, c3: { value: new THREE.Color('#d2745f') } };
    this.warp = 0; this.speed = 0.25; this.last = 0; this.raf = 0; this.slow = 0; this.count = 0; this.anchor = null; this.goal = { x: 0, y: 0 };
    this.makeClouds(); this.makeStars(); this.makePetals(); this.makeLights();
    this.onSize = () => this.size(); this.onHide = () => (document.hidden ? this.pause() : this.play());
    this.onMove = (e) => { this.goal.x = (e.clientX / innerWidth - 0.5) * 2; this.goal.y = (e.clientY / innerHeight - 0.5) * 2; };
    this.onScroll = () => { if (this.still) this.draw(); };
    addEventListener('resize', this.onSize); addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('scroll', this.onScroll, { passive: true });
    document.addEventListener('visibilitychange', this.onHide);
    this.onLost = (e) => { e.preventDefault(); this.pause(); this.dead = true; canvas.style.visibility = 'hidden'; };
    canvas.addEventListener('webglcontextlost', this.onLost);
    this.size(true); this.play();
  }

  makeClouds() {
    // The clouds are calculated on a small picture, then made large. They are soft, so nobody sees the difference.
    this.small = new THREE.WebGLRenderTarget(144, 288, { depthBuffer: false });
    this.cloudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.cloudScene = new THREE.Scene();
    const m = new THREE.ShaderMaterial({ uniforms: { ...this.u, uShape: (this.uShape = { value: 2 }) }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 vU;uniform float uT,uTravel,uGlow,uShape;uniform vec2 uTilt;uniform vec3 c1,c2,c3;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float f(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
      void main(){vec2 p=(vU-.5)*vec2(1.,uShape)*2.1+uTilt*.05;float t=uT*.03+uTravel*.05;
        vec2 q=vec2(f(p+t),f(p+vec2(5.2,1.3)-t*.8));float a=f(p*1.1+q*1.9+t*.5),b=f(p*.8-q*1.3+vec2(3.1,t));
        vec3 c=mix(c1*.8,c2*1.05,smoothstep(.25,.78,a));c+=c3*pow(smoothstep(.40,.92,a*.65+b*.55),2.)*.95;c+=c2*.5*smoothstep(.45,.85,b);
        c*=uGlow*(.95+.75*smoothstep(-.1,.9,abs(vU.y-.46)*1.5));gl_FragColor=vec4(c,1.);}` });
    this.cloudScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m));
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: this.small.texture } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 vU;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vU);}' }));
    back.frustumCulled = false; back.renderOrder = -10; this.scene.add(back);
  }
  makeStars() {
    const n = this.light ? 500 : 1100, at = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) at.set([(Math.random() - 0.5) * 34, (Math.random() - 0.5) * 40, Math.random() * 60, Math.random()], i * 4);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('at', new THREE.BufferAttribute(at, 4));
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader: `${V}uniform vec2 uTilt;attribute vec4 at;varying float a;varying float w;void main(){vec3 p=at.xyz;p.z=mod(p.z+uTravel,60.)-60.;p.xy+=uTilt*vec2(-.02,.02)*p.z*.2;vec4 v=viewMatrix*vec4(p,1.);
        a=(.4+.6*sin(uT*(.6+at.w*2.)+at.w*90.))*smoothstep(-60.,-44.,p.z)*smoothstep(-.6,-3.,p.z);w=at.w;gl_PointSize=min(uPx*(1.+pow(at.w,6.)*3.2)*26./-v.z,uPx*9.);gl_Position=projectionMatrix*v;}`,
      fragmentShader: 'varying float a;varying float w;void main(){float d=length(gl_PointCoord-.5);float k=smoothstep(.5,0.,d);gl_FragColor=vec4(mix(vec3(1.,.93,.9),vec3(1.,.72,.62),step(.72,w)),k*k*a);}' });
    const stars = new THREE.Points(g, m); stars.frustumCulled = false; stars.renderOrder = -5; this.scene.add(stars);
  }
  makePetals() {
    const n = this.light ? 30 : 64, base = new THREE.PlaneGeometry(1, 1, 4, 5), g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4);
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); g.instanceCount = n;
    for (let i = 0; i < n; i++) at.set([(Math.random() - 0.5) * 2, Math.random(), Math.random(), i / n], i * 4);
    g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `${V}uniform float uPetals;uniform vec2 uTilt;attribute vec4 at;varying vec2 vU;varying float vL,vA,vK;
        mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
        void main(){vU=uv;vK=at.y;float z=-2.2-mod(at.z*14.-uTravel*.8,14.);float fall=fract(at.y-uT*(.018+.02*at.z));float wide=-z*.55;
          vec3 q=position;q.x*=.72;q.z=dot(position.xy,position.xy)*.75-.1;float s=.13+.1*at.z;mat3 r=rz(at.x*9.+uT*.5*(at.z-.3))*rx(uT*(.5+at.z)+at.y*20.)*ry(uT*.4+at.x*8.);
          vec3 no=r*normalize(vec3(-position.x*1.4,-position.y*1.4,1.));vec3 p=r*q*s;p+=vec3(at.x*wide+sin(uT*.6+at.y*30.)*.35,(fall-.5)*-z*1.25,z);p.xy+=uTilt*vec2(.05,-.05)*(-4./z);
          vL=.45+.55*abs(dot(no,normalize(vec3(.4,.7,.6))));vA=step(at.w,uPetals)*smoothstep(0.,.08,fall)*smoothstep(1.,.92,fall)*smoothstep(-16.,-12.,z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 vU;varying float vL,vA,vK;uniform vec3 c3;void main(){vec2 p=(vU-.5)*2.;float e=1.-smoothstep(.72,.8,length(vec2(p.x*(1.05+.45*p.y*-1.),p.y+.06*cos(p.x*5.))));if(e*vA<.02)discard;
        vec3 c=mix(vec3(.55,.04,.16),vec3(1.,.5,.56),smoothstep(-1.,1.,p.y+vK-.4))*vL;c+=.12*smoothstep(.15,0.,abs(p.x))*vec3(1.,.6,.6)*vL;gl_FragColor=vec4(c,e*vA*.92);}` });
    this.petals = new THREE.Mesh(g, m); this.petals.frustumCulled = false; this.petals.renderOrder = 5; this.scene.add(this.petals);
  }
  makeLights() {
    const n = (this.n = this.light ? 2600 : 7200), seed = new Float32Array(n * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    this.seed = seed; this.from = shapes.galaxy(n); this.to = this.from.slice();
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(this.from, 3)); g.setAttribute('to', new THREE.BufferAttribute(this.to, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
    this.f = { ...this.u, mixer: { value: 1 }, beat: { value: 0 }, spin: { value: 0.3 }, fade: { value: 0 }, gain: { value: 1 }, burst: { value: 0 }, at: { value: new THREE.Vector3(0, 0, -FAR) }, size: { value: 1 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.f, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader: `${V}uniform float mixer,beat,spin,fade,burst,size,gain;uniform vec3 at;uniform vec2 uTilt;attribute vec3 to;attribute vec4 seed;varying float a,k;varying vec3 vP;
        void main(){float e=smoothstep(0.,1.,clamp(mixer*1.55-seed.x*.55,0.,1.));float mid=sin(e*3.14159);vec3 p=mix(position,to,e);vP=p;
          p+=vec3(sin(seed.y*40.+uT),cos(seed.z*40.+uT*.9),sin(seed.w*50.+uT*.7))*(.008+mid*.34*seed.w);float w=mid*(1.4*(seed.y-.3));p.xy=mat2(cos(w),sin(w),-sin(w),cos(w))*p.xy;
          float r=length(p.xy);p*=1.+beat*.1*(1.-.35*r);p+=normalize(vec3(seed.yzw-.5)+.001)*burst*(.6+seed.x*3.4);
          float s=sin(uT*.45)*spin+uTilt.x*.22,c=cos(s);s=sin(s);p.xz=mat2(c,-s,s,c)*p.xz;float y=uTilt.y*.12;p.yz=mat2(cos(y),sin(y),-sin(y),cos(y))*p.yz;
          vec4 v=viewMatrix*vec4(p*size+at,1.);k=seed.y;float tw=.62+.38*sin(uT*(1.+seed.z*3.)+seed.x*60.);a=fade*gain*tw*(1.-smoothstep(.0,1.,burst)*.85);
          gl_PointSize=clamp(uPx*(1.5+pow(seed.w,9.)*7.+mid*1.2)*${FAR.toFixed(1)}/-v.z*(.75+.25*size),1.,uPx*16.);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying float a,k;varying vec3 vP;void main(){float d=length(gl_PointCoord-.5);float s=smoothstep(.5,0.,d);
        vec3 c=mix(vec3(1.,.36,.5),vec3(1.,.74,.45),smoothstep(-.7,.8,vP.y+(k-.5)*.7));c=mix(c,vec3(1.,.93,.88),step(.8,k));gl_FragColor=vec4(c,s*s*a*.95);}` });
    this.lights = new THREE.Points(g, m); this.lights.frustumCulled = false; this.lights.renderOrder = 2; this.scene.add(this.lights);
  }

  points(kind) {
    const n = this.n;
    if (kind === 'name') return shapes.word(n, this.name);
    if (kind === 'year') return shapes.word(n, this.year, 'Cormorant Garamond');
    if (kind.startsWith('word:')) return shapes.word(n, kind.slice(5));
    return (shapes[kind] ?? shapes.galaxy)(n);
  }
  /** Moves the lights to a new shape. The box of the element gives the place and the size. */
  shape(kind, element = this.anchor, seconds = 2.2) {
    this.anchor = element ?? null;
    if (!kind) { this.fadeTo = 0; return; }
    // The lights start from the place where they are now, also in the middle of a change.
    const m = this.f.mixer.value;
    if (m > 0) for (let i = 0; i < this.n; i++) {
      const x = Math.min(1, Math.max(0, m * 1.55 - this.seed[i * 4] * 0.55)), e = x * x * (3 - 2 * x);
      for (let k = i * 3; k < i * 3 + 3; k++) this.from[k] += (this.to[k] - this.from[k]) * e;
    }
    this.to.set(this.points(kind)); this.kind = kind;
    this.geo.attributes.position.needsUpdate = this.geo.attributes.to.needsUpdate = true;
    this.f.mixer.value = this.still ? 1 : 0; this.morph = seconds; this.fadeTo = 1;
    this.spinTo = { heart: 0.55, rose: 0.5, galaxy: 0.25, infinity: 0.5 }[kind] ?? 0.2;
    // The points of a small shape are close together, so each one gives less light.
    this.gainTo = { name: 0.85, year: 0.8 }[kind] ?? (kind.startsWith('word') ? 0.6 : 1);
    if (this.still) { this.f.fade.value = 1; this.f.gain.value = this.gainTo; this.draw(); }
  }
  mood(slug) {
    const m = MOODS[slug] ?? MOODS.world;
    this.moodTo = { c1: new THREE.Color(m[0]), c2: new THREE.Color(m[1]), c3: new THREE.Color(m[2]), petals: m[3], glow: m[4] };
    if (this.still) { this.ease(1); this.draw(); }
  }
  ease(k) {
    const t = this.moodTo; if (!t) return;
    for (const c of ['c1', 'c2', 'c3']) this.u[c].value.lerp(t[c], k);
    this.u.uPetals.value += (t.petals - this.u.uPetals.value) * k; this.u.uGlow.value += (t.glow - this.u.uGlow.value) * k;
  }
  /** The stars run to her. Give a value from 0 to 1, for example from a tween. */
  set flight(v) { this.warp = v; }
  get flight() { return this.warp; }
  burst(v) { this.f.burst.value = v; }
  pulse(v = 1) { this.beating = v; }

  size(first = false) {
    const w = innerWidth, h = this.canvas.clientHeight || innerHeight;
    if (!first && w === this.w && Math.abs(h - this.h) < 2) return;
    this.w = w; this.h = h; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false);
    this.film.size(Math.round(w * this.ratio), Math.round(h * this.ratio));
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.uShape.value = h / w; this.u.uPx.value = this.ratio;
    this.draw();
  }
  place() {
    const box = this.anchor?.isConnected ? this.anchor.getBoundingClientRect() : null, unit = HIGH / this.h;
    if (!box || !box.width) return;
    const at = this.f.at.value, x = (box.left + box.width / 2 - this.w / 2) * unit, y = (this.h / 2 - box.top - box.height / 2) * unit;
    at.x = x; at.y = y; this.f.size.value = Math.min(box.width, box.height * 1.9) / 2 * unit;
    this.lights.visible = box.bottom > -80 && box.top < this.h + 80;
  }
  draw() {
    if (this.dead) return;
    this.place();
    this.renderer.setRenderTarget(this.small); this.renderer.render(this.cloudScene, this.cloudCam);
    this.film.draw(this.scene, this.camera, this.warp);
  }
  play() {
    if (this.raf || this.dead) return;
    if (this.still) { this.draw(); return; }
    this.last = performance.now();
    const loop = (now) => {
      this.raf = requestAnimationFrame(loop);
      const gap = now - this.last, dt = Math.min(gap / 1000, 0.05); this.last = now;
      const f = this.f;
      this.u.uT.value += dt; this.u.uTravel.value += dt * (this.speed + this.warp * 46);
      if (f.mixer.value < 1) f.mixer.value = Math.min(1, f.mixer.value + dt / (this.morph || 2));
      f.fade.value += ((this.fadeTo ?? 0) - f.fade.value) * Math.min(1, dt * 2.6); f.spin.value += ((this.spinTo ?? 0.2) - f.spin.value) * Math.min(1, dt * 2);
      f.gain.value += ((this.gainTo ?? 1) - f.gain.value) * Math.min(1, dt * 1.5);
      this.beating = Math.max(0, (this.beating ?? 0) - dt * 2.2);
      const b = (this.u.uT.value * 0.95) % 1, own = this.kind === 'heart' ? Math.exp(-((b - 0.12) ** 2) * 160) + 0.6 * Math.exp(-((b - 0.34) ** 2) * 160) : 0;
      f.beat.value = own + this.beating * 1.6;
      const t = this.u.uTilt.value; t.x += (this.goal.x - t.x) * Math.min(1, dt * 2.5); t.y += (this.goal.y - t.y) * Math.min(1, dt * 2.5);
      this.ease(Math.min(1, dt * 1.6));
      this.draw(); this.care(gap);
    };
    this.raf = requestAnimationFrame(loop);
  }
  /** On a slow phone the picture becomes a little smaller, so the movement stays smooth. */
  care(gap) {
    if (gap > 200) return;
    this.slow += gap; if (++this.count < 50) return;
    const mean = this.slow / this.count; this.slow = this.count = 0;
    if (mean > 23 && this.ratio > 0.8) { this.ratio = Math.max(0.8, this.ratio * 0.8); this.size(true); }
  }
  pause() { cancelAnimationFrame(this.raf); this.raf = 0; }
  dispose() {
    this.pause(); this.dead = true;
    removeEventListener('resize', this.onSize); removeEventListener('pointermove', this.onMove); removeEventListener('scroll', this.onScroll);
    document.removeEventListener('visibilitychange', this.onHide); this.canvas.removeEventListener('webglcontextlost', this.onLost);
    for (const s of [this.scene, this.cloudScene]) s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    this.small.dispose(); this.film.dispose(); this.renderer.dispose();
  }
}

let sky = null;
/** Starts the sky, or returns null on a phone without WebGL. */
export async function openSky(canvas, options) {
  if (!canvas) return null;
  try { await Promise.all(['300px Rakkas', '300px "Cormorant Garamond"'].map((f, i) => document.fonts?.load(f, i ? '2027' : options?.name ?? 'رحمة'))); } catch { /* another font is used */ }
  try { sky = new Sky(canvas, options); } catch (e) { console.warn('The simple sky is used', e.message); sky = null; document.documentElement.classList.add('no-webgl'); }
  return sky;
}
export const theSky = () => sky;
