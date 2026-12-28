// Seven real 3D roses. Each touch opens one bud, and the rose says a line.
import { $, gsap, motion, store, text } from '../lib/env.js';
import { petals, sparkle } from '../lib/sparks.js';
import { chime, melody } from '../lib/music.js';

const KEY = 'rahma_garden', PETALS = 34;
// The place of each rose: x, y, z, size.
const PLACES = [[0, 1.12, 0.35, 1.12], [-1.02, 0.62, 0.1, 0.95], [1.02, 0.66, 0.12, 0.95], [-0.52, 1.92, -0.35, 0.86], [0.56, 1.98, -0.4, 0.86], [-0.6, -0.08, 0.5, 0.8], [0.62, -0.04, 0.48, 0.8]];
let stage = null, opened = new Set(), roses = [], buds = [], drag = null, turnTo = 0, turnNow = 0, frames = 0;

async function build() {
  const { Stage, THREE } = await import('../lib/stage.js');
  const s = new Stage($('garden-canvas'), 32), group = new THREE.Group(); s.scene.add(group);
  s.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const total = buds.length, base = new THREE.PlaneGeometry(1, 1, 9, 10), g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); g.instanceCount = total * PETALS;
  const at = new Float32Array(total * PETALS * 4), own = new Float32Array(total * PETALS * 4), open = new Float32Array(total * PETALS);
  roses = PLACES.slice(0, total).map(([x, y, z, k], i) => ({ x, y, z, k, open: opened.has(i) ? 1 : 0, lean: [-x * 0.32, x * 0.0 + (y - 0.9) * 0.18] }));
  roses.forEach((r, i) => { for (let p = 0; p < PETALS; p++) { at.set([r.x, r.y, r.z, r.k], (i * PETALS + p) * 4); own.set([p / (PETALS - 1), p * 2.39996 + i * 1.7, Math.random(), i], (i * PETALS + p) * 4); } });
  g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('own', new THREE.InstancedBufferAttribute(own, 4)); g.setAttribute('open', new THREE.InstancedBufferAttribute(open, 1).setUsage(THREE.DynamicDrawUsage));
  const u = { uT: { value: 0 } };
  const flower = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: `uniform float uT;attribute vec4 at,own;attribute float open;varying vec2 vU;varying vec3 vN,vP;varying float vK,vO,vI;
      vec3 leaf(vec2 q){float k=own.x,o=open;float u=q.x*2.,v=q.y+.5;
        float inner=pow(k,.8);float turn=mix(mix(-.10,.10,k),mix(.0,1.28,pow(k,1.75)),o);          // how far the petal leans out
        float len=mix(.44,.60,k)*mix(.90,1.,o),wide=mix(.26,.86,inner)*mix(.74,1.,o)*pow(sin(3.14159*min(1.,v*.74+.10)),.62);
        float rad=mix(.026+.085*k,.03+.15*k,o);
        float lean=turn*(.55+.45*v)+o*.75*k*smoothstep(.7,1.,v);                                   // the edge folds back
        float along=v*len;vec3 c=vec3(0.,cos(lean)*along,sin(lean)*along+rad*(.55+.45*smoothstep(0.,.5,v)));
        float bend=mix(6.4,1.75,mix(k*.62,inner,o));float a=u*wide*bend*.5;float R=1./bend;                    // a petal goes around the heart of the rose
        vec3 p=c+vec3(sin(a)*R,0.,(cos(a)-1.)*R);p.y+=-.045*u*u*v+.010*sin(u*5.+own.z*20.)*v*k*o;p.z+=.014*sin(u*4.+own.z*40.)*v*o;return p;}
      mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
      void main(){vU=uv;vK=own.x;vO=open;vI=own.w;vec2 q=position.xy;vec3 p=leaf(q),dx=leaf(q+vec2(.02,0.))-p,dy=leaf(q+vec2(0.,.02))-p;
        mat3 r=rz(-at.x*.34+sin(uT*.7+at.x*3.)*.03)*rx(.92-at.y*.16+sin(uT*.6+at.y*4.)*.025)*ry(own.y);
        vec4 w=modelViewMatrix*vec4(r*p*at.w+at.xyz,1.);vN=normalMatrix*(r*normalize(cross(dx,dy)));vP=w.xyz;gl_Position=projectionMatrix*w;}`,
    fragmentShader: `varying vec2 vU;varying vec3 vN,vP;varying float vK,vO,vI;void main(){vec3 n=normalize(vN),e=normalize(-vP);if(dot(n,e)<0.)n=-n;
        vec3 l=normalize(vec3(.35,.8,.6)),l2=normalize(vec3(-.8,.1,.35));float d=dot(n,l)*.5+.5,d2=max(0.,dot(n,l2));float tone=mod(floor(vI+.5),3.);
        vec3 deep=tone<.5?vec3(.30,.008,.055):tone<1.5?vec3(.42,.03,.13):vec3(.36,.02,.03),fair=tone<.5?vec3(.86,.07,.17):tone<1.5?vec3(.95,.36,.47):vec3(.90,.20,.14);
        vec3 c=mix(deep,fair,d*d*(.35+.65*vU.y));c*=mix(.2,1.,smoothstep(.05,.8,vU.y))*mix(.5,1.,vK*.5+.5*vU.y);c+=vec3(1.,.55,.45)*pow(1.-max(0.,dot(n,e)),3.)*.28;c+=vec3(1.,.62,.42)*d2*.16;
        c+=fair*smoothstep(.86,1.,vU.y)*.18;vec3 h=normalize(l+e);c+=vec3(1.,.85,.8)*pow(max(0.,dot(n,h)),26.)*.14;c+=.018*fair*sin(vU.x*46.)*smoothstep(.1,.6,vU.y);gl_FragColor=vec4(c,1.);}` });
  const mesh = new THREE.Mesh(g, flower); mesh.frustumCulled = false; group.add(mesh);
  // The stems and the leaves.
  const green = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 vN,vP;varying float vY;void main(){vec4 w=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vP=w.xyz;vY=position.y;gl_Position=projectionMatrix*w;}', fragmentShader: 'varying vec3 vN,vP;varying float vY;void main(){vec3 n=normalize(vN),e=normalize(-vP);if(dot(n,e)<0.)n=-n;float d=dot(n,normalize(vec3(.3,.8,.6)))*.5+.5;vec3 c=mix(vec3(.02,.07,.05),vec3(.24,.44,.22),d*d);c+=vec3(1.,.5,.4)*pow(1.-max(0.,dot(n,e)),4.)*.2;c*=smoothstep(-2.6,-1.1,vY)*.85+.15;gl_FragColor=vec4(c,1.);}' });
  const leafShape = (() => { const l = new THREE.PlaneGeometry(1, 1, 6, 8), p = l.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, x = p.getX(i); p.setXYZ(i, x * 0.62 * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.06)) ** 0.8, v, -Math.abs(x) * 0.42 * -1 - v * v * 0.4); } l.computeVertexNormals(); return l; })();
  for (const [i, r] of roses.entries()) {
    const top = new THREE.Vector3(r.x, r.y + 0.02, r.z), curve = new THREE.QuadraticBezierCurve3(top, new THREE.Vector3(r.x * 0.75, r.y - 1.2, r.z * 0.3 - 0.35), new THREE.Vector3(r.x * 0.12, -2.5, -0.1));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.035, 7), green));
    for (let k = 0; k < 3; k++) { const p = curve.getPoint(0.17 + k * 0.17), l = new THREE.Mesh(leafShape, green); l.position.copy(p); l.scale.setScalar(0.62 - k * 0.05); l.rotation.set(0.35, i * 1.9 + k * 2.4, 0.9 * (k % 2 ? 1 : -1)); group.add(l); }
    for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(leafShape, green); l.position.copy(top).y -= 0.02; l.scale.set(0.16 * r.k, 0.4 * r.k, 0.3); l.rotation.set(1.15, (k * Math.PI * 2) / 5, 0, 'YXZ'); group.add(l); }
  }
  s.fit = (aspect) => { s.camera.position.set(0, 0.62, aspect < 1 ? 8.6 / Math.max(0.72, aspect) * 0.86 : 8.4); s.camera.lookAt(0, 0.55, 0); };
  const v = new THREE.Vector3();
  s.update = (t, dt) => {
    u.uT.value = t; turnNow += (turnTo - turnNow) * Math.min(1, (dt || 1) * 5); if (!drag) turnTo *= 1 - Math.min(1, dt * 0.5);
    group.rotation.y = turnNow + Math.sin(t * 0.3) * 0.12;
    roses.forEach((r, i) => { for (let p = 0; p < PETALS; p++) open[i * PETALS + p] = r.open; }); g.attributes.open.array.set(open); g.attributes.open.needsUpdate = true;
    // The buttons follow their roses. They are the touch areas, also for a screen reader.
    if (frames++ % 2 === 0) { group.updateMatrixWorld(); roses.forEach((r, i) => { v.set(r.x, r.y + 0.12, r.z).applyMatrix4(group.matrixWorld).project(s.camera); buds[i].style.left = `${(v.x * 0.5 + 0.5) * 100}%`; buds[i].style.top = `${(0.5 - v.y * 0.5) * 100}%`; }); }
  };
  s.resize();
  return s;
}

function count() {
  const n = opened.size, total = buds.length;
  $('garden-count').textContent = n ? text('gardenCount', { n, total }) : '';
  $('garden-final').hidden = n < total;
  return n === total;
}
function bloom(i) {
  const b = buds[i], first = !opened.has(i), line = $('garden-line');
  opened.add(i); store.set(KEY, [...opened]); b.setAttribute('aria-pressed', 'true');
  $('garden-hint').hidden = true; line.hidden = false; line.textContent = b.dataset.line; chime(i);
  const g = gsap(), move = g && motion() !== 'off';
  if (move) {
    g.fromTo(line, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', overwrite: true });
    if (roses[i] && first) g.to(roses[i], { open: 1, duration: 2.4, ease: 'elastic.out(1,.75)' });
  } else if (roses[i]) { roses[i].open = 1; stage?.still(); }
  const box = b.getBoundingClientRect(); sparkle(box.left + box.width / 2, box.top + box.height / 2, first ? 34 : 12);
  if (count() && first) { petals(90); setTimeout(melody, 400); }
}
function again() {
  opened.clear(); store.set(KEY, []); $('garden-line').hidden = true; $('garden-hint').hidden = false;
  buds.forEach((b) => b.setAttribute('aria-pressed', 'false')); count();
  if (gsap() && motion() !== 'off') gsap().to(roses, { open: 0, duration: 1.4, stagger: 0.08, ease: 'power2.inOut' }); else { roses.forEach((r) => { r.open = 0; }); stage?.still(); }
  $('garden').scrollIntoView({ block: 'center', behavior: motion() === 'off' ? 'auto' : 'smooth' });
}

export async function enter(el) {
  buds = [...document.querySelectorAll('#garden-buds button')].slice(0, 7);
  opened = new Set(store.get(KEY, []).filter((i) => i < buds.length));
  buds.forEach((b, i) => { b.setAttribute('aria-pressed', String(opened.has(i))); b.onclick = () => bloom(i); });
  $('garden-again').onclick = again; count();
  const area = $('garden');
  area.onpointerdown = (e) => { drag = { x: e.clientX, from: turnTo }; };
  area.onpointermove = (e) => { if (drag) turnTo = Math.max(-1.1, Math.min(1.1, drag.from + (e.clientX - drag.x) * 0.008)); };
  area.onpointerup = area.onpointercancel = area.onpointerleave = () => { drag = null; };
  try {
    const s = await build();
    if (el.hidden) { s.dispose(); return; }
    stage = s; s.lost = () => el.classList.add('is-flat');
    if (motion() === 'off') s.still(); else s.play();
  } catch (e) { console.warn('The flat garden is used', e.message); el.classList.add('is-flat'); }
}
export function leave() { stage?.dispose(); stage = null; drag = null; }
