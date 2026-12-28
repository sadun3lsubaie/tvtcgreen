// The things that fly past. Each field has no end: it goes around in the shader, so it costs almost nothing.
import { THREE, LIGHT, cloud, copies, detail, many, paint, rnd, sizes, strips, surface, wordPoints } from '../world/core';
import type { Uniforms } from '../world/core';
type Four = [number, number, number, number];

const WRAP = (depth: number, k = 1) => `p.z=mod(p.z+uTravel*${k.toFixed(2)},${depth.toFixed(1)})-${(depth - 1).toFixed(1)};lit*=smoothstep(-${(depth - 2).toFixed(1)},-${(depth * 0.6).toFixed(1)},p.z)*smoothstep(0.,-2.5,p.z);`;
const PULL = 'vec3 f=uFinger-p;float near=exp(-dot(f,f)*.16)*uPress;p+=f*near*.55+cross(f,vec3(0.,0.,1.))*near*.5;lit*=1.+near*1.8;';
const box = (n: number, x: number, y0: number, y1: number, depth: number) => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([rnd(-x, x), rnd(y0, y1), rnd(depth)], i * 3); return p; };
const motes = (u: Uniforms, n: number, colors: string[], { x = 9, y0 = -7, y1 = 9, a = 2, b = 8, depth = 34, drift = '', speed = 1 } = {}) => { n = many(n); return cloud({ positions: box(n, x, y0, y1, depth), colors: paint(n, colors), sizes: sizes(n, a, b), uniforms: u, move: `${WRAP(depth, speed)}${drift}${PULL}`, twinkle: 0.7 }); };

function roseShape() {
  const p: number[] = [], info: number[] = [], ix: number[] = []; // info: angle, ring, along, across
  const rings = [[5, 0.12], [6, 0.5], [7, 1]];
  rings.forEach(([count, ring], r) => { for (let k = 0; k < count; k++) { const a = (k + r * 0.5) / count * Math.PI * 2, base = p.length / 3; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { p.push(0, 0, 0); info.push(a, ring, i / 4, j / 2 - 1); } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = base + i * 5 + j; ix.push(q, q + 5, q + 1, q + 5, q + 6, q + 1); } } });
  const base = p.length / 3; for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) { p.push(0, 0, 0); info.push(0, -1, i / 5, s); } for (let i = 0; i < 5; i++) { const q = base + i * 2; ix.push(q, q + 2, q + 1, q + 2, q + 3, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4)); g.setIndex(ix); return g;
}
const garden = (u: Uniforms) => copies(roseShape(), many(240), () => { const side = rnd() < 0.5 ? -1 : 1; return [side * (0.6 + rnd() ** 1.4 * 9), rnd(-3.3, -1.7), rnd(38), rnd(0.55, 1.15)]; }, u, `attribute vec4 aInfo;varying vec3 vC;
  void main(){float z=mod(iAt.z+uTravel,38.)-37.;vec3 c=vec3(iAt.x,iAt.y,z);vec3 q=uFinger-c;q.z*=.4;float near=exp(-dot(q,q)*.12)*uPress;float open=clamp(smoothstep(-27.,-9.,z)*.8+near*.7,0.,1.15);
    float sway=sin(uTime*.9+iSeed.x*6.28+z*.3)*.12;float s=iAt.w*(.35+.65*open)*uAlpha*smoothstep(-37.,-31.,z)*(1.+near*.3);vec3 p;
    if(aInfo.y<0.){float t=aInfo.z;p=vec3(aInfo.w*.022+sway*t*t,-3.1*(1.-t),0.)*uAlpha;p.x-=sway;vC=mix(vec3(.02,.06,.06),vec3(.1,.28,.18),t);}
    else{float ring=aInfo.y,t=aInfo.z,w=aInfo.w;float lean=mix(.12,1.25,ring)*open+ring*.1;float wide=sin(min(1.,t*.86+.1)*3.14159*.78)*(.26+.24*ring);float r=.05+t*(.38+.42*ring)*sin(lean)*(1.-w*w*.22)+.1*ring;float up=t*(.62+.2*ring)*cos(lean*.92)-.25*ring*t*t*open+w*w*.07;
      float a=aInfo.x+iSeed.y*6.28+ring*.6;vec3 o=vec3(cos(a),0.,sin(a)),k=vec3(-sin(a),0.,cos(a));p=(o*(r-w*w*.12*(1.-ring*.6))+k*w*wide+vec3(0.,up,0.))*s;float tl=.72+iSeed.z*.3;p=vec3(p.x,p.y*cos(tl)-p.z*sin(tl),p.y*sin(tl)+p.z*cos(tl));
      vec3 deep=mix(vec3(.5,.02,.16),vec3(.36,.05,.42),step(.62,iSeed.x)),lite=mix(vec3(1.,.46,.52),vec3(.86,.55,1.),step(.62,iSeed.x));lite=mix(lite,vec3(1.,.82,.7),step(.84,iSeed.w));vC=mix(deep,lite,smoothstep(.15,1.,t)*(.55+.45*ring))*(.62+.38*(1.-w*w*.6));vC+=vec3(1.,.6,.4)*(1.-t)*.5*open*(1.-ring)+lite*near*.55;}
    p.x+=sway;vC=mix(vec3(.3,.1,.27),vC,smoothstep(-37.,-15.,z));gl_Position=projectionMatrix*modelViewMatrix*vec4(p+c,1.);}`, 'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}');

function lanterns(u: Uniforms) {
  const n = many(110);
  const place = Array.from({ length: n }, (): Four => [rnd(-9, 9), rnd(-3.4, 9), rnd(44), rnd(0.32, 0.62)]);
  const up = 'float y=mod(iAt.y+uTime*(.1+iSeed.x*.16)+3.4,13.)-3.4;float z=mod(iAt.z+uTravel*.75,44.)-43.;vec3 c=vec3(iAt.x+sin(uTime*.4+iSeed.y*6.28)*.35,y,z);vec3 q=uFinger-c;float near=exp(-dot(q,q)*.1)*uPress;c+=vec3(-q.xy,0.)*near*.35;float show=uAlpha*smoothstep(-43.,-34.,z)*smoothstep(-3.4,-2.4,y);';
  const shell = copies(new THREE.CylinderGeometry(0.62, 0.42, 1.25, 14, 5, true), n, (i) => place[i], u, `varying float vH,vE,vF;varying vec2 vS;void main(){${up}vH=position.y/1.25+.5;vS=iSeed.xy;vF=smoothstep(-43.,-20.,z);vec3 p=position*iAt.w*show;float puff=1.+.16*sin(vH*3.14);p.xz*=puff;float a=sin(uTime*.7+iSeed.z*6.28)*.14;p.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xy;vE=abs(normalize((modelViewMatrix*vec4(normal,0.)).xyz).z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+c,1.);}`,
    'varying float vH,vE,vF;varying vec2 vS;void main(){float fl=.92+.08*sin(uTime*7.+vS.x*50.);vec3 c=mix(vec3(1.,.83,.46),vec3(.86,.25,.12),smoothstep(0.,1.05,vH));c=mix(c,c*vec3(1.05,.75,.95),step(.7,vS.y));c*=mix(.62,1.08,vE)*fl;c+=vec3(1.,.8,.5)*exp(-vH*5.)*.55;c=mix(vec3(.5,.22,.28),c,.35+.65*vF);gl_FragColor=vec4(c,1.);}');
  const halo = copies(new THREE.PlaneGeometry(1, 1), n, (i) => place[i], u, `varying vec2 vU;varying float vL;void main(){${up}vU=uv-.5;vL=show;vec4 mv=modelViewMatrix*vec4(c-vec3(0.,.1,0.),1.);mv.xy+=position.xy*iAt.w*5.6;gl_Position=projectionMatrix*mv;}`,
    'varying vec2 vU;varying float vL;void main(){float d=length(vU)*2.;gl_FragColor=vec4(vec3(1.,.5,.2)*pow(max(1.-d,0.),2.4)*.42*vL,1.);}', LIGHT);
  // Both must use the same places and the same random seeds.
  halo.geometry.setAttribute('iSeed', shell.geometry.attributes.iSeed); return [shell, halo];
}
const drops = (u: Uniforms) => copies(new THREE.PlaneGeometry(1, 1), many(420), () => [rnd(-9, 9), rnd(16), rnd(26), rnd(0.5, 1.3)], u,
  'varying vec2 vU;varying float vL;void main(){float z=mod(iAt.z+uTravel*.6,26.)-25.;float y=9.-mod(iAt.y+uTime*(9.+iSeed.x*4.),16.);vU=uv-.5;vL=uAlpha*smoothstep(-25.,-14.,z)*smoothstep(-1.,-3.,z);vec3 p=vec3(iAt.x+position.x*.028,y+position.y*iAt.w,z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  'varying vec2 vU;varying float vL;void main(){float a=(1.-abs(vU.x)*2.)*smoothstep(-.5,.45,vU.y)*step(vU.y,.49);a*=.6+.4*sin(vU.y*3.);gl_FragColor=vec4(vec3(.72,.86,1.)*a*.34*vL,1.);}', LIGHT);

function galaxy(u: Uniforms) {
  const n = many(7000), p = new Float32Array(n * 3), c = new Float32Array(n * 3), a = new THREE.Color('#ffd9b0'), b = new THREE.Color('#ff6f9c'), d = new THREE.Color('#5a8dff'), t = new THREE.Color();
  for (let i = 0; i < n; i++) { const r = rnd() ** 1.7 * 11, w = r * 0.62 + (i % 3) * Math.PI * 2 / 3, s = (rnd() ** 2.4) * (rnd() < 0.5 ? -1 : 1) * (0.5 + r * 0.13), q = (rnd() ** 2.4) * (rnd() < 0.5 ? -1 : 1) * (0.5 + r * 0.13); p.set([Math.cos(w) * r + s, rnd(-0.25, 0.25) * (1.8 - r * 0.1), Math.sin(w) * r + q], i * 3); t.copy(a).lerp(r < 4 ? b : d, Math.min(1, r / 8)).toArray(c, i * 3); }
  return cloud({ positions: p, colors: c, sizes: sizes(n, 1.6, 7), uniforms: u, twinkle: 0.4, move: 'float r=length(p.xz);float w=t*.32/(.6+r*.32);p.xz=mat2(cos(w),-sin(w),sin(w),cos(w))*p.xz;p.yz=mat2(.62,-.785,.785,.62)*p.yz;p+=vec3(0.,1.,-19.+uNear*9.);vec3 f=uFinger-p;f.z*=.25;float k=exp(-dot(f,f)*.22)*uPress;p.xy-=f.xy*k*.7;lit*=(1.+k)*(1.-uGather*.62);' });
}
function nameStars(u: Uniforms, name: string, { width = 4.6, y = 0.9, font = '"Aref Ruqaa"', count = 4400 } = {}) {
  const n = many(count), from = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) from.set([rnd(-15, 15), rnd(-13, 13), rnd(-14, 4)], i * 3);
  return cloud({ positions: wordPoints(name, n, width, font), colors: paint(n, ['#fff3df', '#ffd6a8', '#ffb3c2', '#ffffff']), sizes: sizes(n, 2, 5.6), uniforms: u, twinkle: 0.5, extra: { aFrom: from }, move: `float g=clamp(uGather*1.5-s*.5,0.,1.);g=g*g*(3.-2.*g);p=mix(aFrom,p+vec3(0.,${y.toFixed(2)},0.),g);p.xy+=vec2(sin(t*.8+s*30.),cos(t*.7+s*50.))*.018;p.z-=10.;vec3 f=uFinger-p;f.z*=.3;float k=exp(-dot(f,f)*1.6)*uPress*g;p.xy-=f.xy*k*.9;lit*=smoothstep(0.,.25,uGather);` });
}
function heart(u: Uniforms) {
  const n = many(7500), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const t = rnd(Math.PI * 2), r = i % 4 ? 0.86 + 0.14 * rnd() : rnd() ** 0.5, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t), a = rnd(-1, 1), k = Math.sqrt(1 - a * a); p.set([x * k * r * 0.125, (y * k * r + 1.5) * 0.125, a * r * 0.95], i * 3); }
  return cloud({ positions: p, colors: paint(n, ['#ff3f62', '#ff7b7b', '#ffb08f', '#ff5c93', '#ffe0cf']), sizes: sizes(n, 1.6, 5), uniforms: u, twinkle: 0.45, move: 'p*=1.+uBeat*.1+uHold*.18;float a=sin(t*.35)*.5;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;p+=normalize(p+.001)*(uBurst*(3.+s*14.)+sin(t*1.3+s*40.)*.035);p+=vec3(0.,.5,-9.5);lit*=(.42+uBeat*.3+uHold*.35)*(1.-uBurst*.75);' });
}

const WRAPZ = (depth: number, k = 1) => `float z=mod(iAt.z+uTravel*${k.toFixed(2)},${depth.toFixed(1)})-${(depth - 1).toFixed(1)};float show=uAlpha*smoothstep(-${(depth - 1).toFixed(1)},-${(depth * 0.6).toFixed(1)},z)*smoothstep(-.5,-3.,z);`;

/** Jellyfish: a bell that beats, and long arms. They are light, so they mix with the water. */
function jellies(u: Uniforms) {
  const n = many(15), at = Array.from({ length: n }, (_, i): Four => [(i % 2 ? 1 : -1) * rnd(0.7, 6.5), rnd(-3.6, 5), rnd(36), rnd(0.55, 1.25)]);
  const pose = `${WRAPZ(36, 0.8)}float b=uTime*(1.1+iSeed.x*.5)+iSeed.y*6.28;float beat=sin(b);vec3 c=vec3(iAt.x+sin(uTime*.2+iSeed.z*6.28)*.5,iAt.y+sin(b-1.)*.18+sin(uTime*.13+iSeed.w*6.28)*.6,z);vec3 q=uFinger-c;float near=exp(-dot(q,q)*.09)*uPress;c+=vec3(q.xy,0.)*near*.2;`;
  const tint = 'vec3 tone=mix(vec3(.35,.95,1.),vec3(1.,.5,.75),step(.45,iSeed.z));tone=mix(tone,vec3(.75,.6,1.),step(.75,iSeed.z));';
  const bell = copies(surface(12, 28, (a, k) => { const r = Math.sin(a * 1.75) * 0.62, y = Math.cos(a * 1.75) * 0.5, w = k * Math.PI * 2; return [Math.cos(w) * r, y, Math.sin(w) * r]; }), n, (i) => at[i], u,
    `varying vec3 vN,vV,vT;varying vec2 vU;varying float vL;void main(){${pose}${tint}vec3 p=position;float edge=uv.x*uv.x;p.xz*=1.+beat*.16*edge;p.y*=1.-beat*.1;p.xz*=1.+.05*edge*sin(uv.y*6.2831*9.);p*=iAt.w;float l=sin(uTime*.3+iSeed.x*9.)*.3;p.xy=mat2(cos(l),-sin(l),sin(l),cos(l))*p.xy;vU=uv;vT=tone;vL=show*(1.+near);vec4 mv=modelViewMatrix*vec4(p+c,1.);vN=normalMatrix*normal;vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
    'varying vec3 vN,vV,vT;varying vec2 vU;varying float vL;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.8);float ribs=pow(.5+.5*cos(vU.y*6.2831*16.),8.)*vU.x*.22;float heart=exp(-vU.x*5.)*.4;gl_FragColor=vec4(vT*(f*.62+ribs+heart+.05)*vL,1.);}', LIGHT);
  const arms = copies(strips(8, 20, 1), n, (i) => at[i], u,
    `attribute float aK;varying vec3 vT;varying float vL,vA;void main(){${pose}${tint}float side=uv.y*2.-1.;float arm=aK;float a=arm*.785+iSeed.x*6.28;float r=.16+.2*mod(arm,2.);float y=uv.x*(1.7+iSeed.y);vec3 p=vec3(cos(a)*r,-y-.02,sin(a)*r);float w=uv.x*uv.x;p.x+=sin(y*2.6-b*1.2+arm)*.24*uv.x+side*.026*(1.-w);p.z+=cos(y*2.1-b+arm*2.)*.2*uv.x;p*=iAt.w;vA=1.-uv.x;vT=tone;vL=show*(1.+near);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+c,1.);}`,
    'varying vec3 vT;varying float vL,vA;void main(){gl_FragColor=vec4(vT*vA*.34*vL,1.);}', LIGHT);
  arms.geometry.setAttribute('iSeed', bell.geometry.getAttribute('iSeed')); return [bell, arms];
}
/** A school of fish. Each fish follows a slow river of water and turns away from the finger. */
const fish = (u: Uniforms) => copies(surface(10, 2, (a, k) => { const body = Math.sin(Math.min(1, a * 1.18) * Math.PI) * 0.13 + (a > 0.8 ? (a - 0.8) * 0.75 : 0); return [a - 0.5, (k - 0.5) * 2 * body, 0]; }), many(170), () => { const g = Math.floor(rnd(5)); return [rnd(-2.6, 2.6) + (g - 2) * 3, rnd(-1.1, 1.1) + [1.8, -1.6, 3.4, 0.4, -2.6][g], rnd(6) + g * 6.4, rnd(0.24, 0.5)]; }, u,
  `varying float vA,vL,vS;void main(){${WRAPZ(32, 0.7)}float t=uTime*(.35+.1*iSeed.x);float side=step(.5,fract(iAt.z*.078))*2.-1.;vec3 c=vec3(iAt.x+side*sin(t*.5+iAt.z)*2.6,iAt.y+sin(t+iAt.x)*.35,z);vec3 q=c-uFinger;float near=exp(-dot(q,q)*.22)*uPress;c+=normalize(q+.001)*near*1.7;float dir=cos(t*.5+iAt.z)*side;float turn=smoothstep(-.35,.35,dir)*2.-1.;vec3 p=position;p.y+=0.;p.z=sin(p.x*5.-uTime*(7.+iSeed.y*4.))*.1*(p.x+.55);p.x*=-turn;p*=iAt.w*(1.+near*.4);vA=uv.x;vS=iSeed.z;vL=show*(.75+near);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+c,1.);}`,
  'varying float vA,vL,vS;void main(){vec3 c=mix(vec3(.5,.95,1.),vec3(1.,.72,.55),step(.72,vS));gl_FragColor=vec4(c*(.75-.45*vA)*vL*.62,1.);}', LIGHT);
/** Coral: bushes of round fingers with light at the tips. Some are thin and long, like an anemone. */
const coral = (u: Uniforms) => copies(strips(9, 9, 6), many(120), () => [(rnd() < 0.5 ? -1 : 1) * rnd(0.9, 9), rnd(-5, -4.1), rnd(36), rnd(0.8, 1.9)], u,
  `attribute float aK;varying vec3 vC,vN;varying float vL,vY;float r1(float x){return fract(sin(x*12.9+iSeed.y*78.2)*43758.5);}void main(){${WRAPZ(36)}float soft=step(.62,iSeed.z);float a=aK*2.4+iSeed.x*6.28;float y=uv.x;float lean=(.18+.62*r1(aK));float tall=(.7+.7*r1(aK+4.))*(1.+soft*.35);
    vec3 p=vec3(cos(a)*lean*(y*.45+y*y*.6),y*tall,sin(a)*lean*(y*.45+y*y*.6));p.xz+=vec2(sin(y*7.+aK*3.),cos(y*6.+aK*5.))*.045*y;float sw=sin(uTime*(.8+soft*.5)+iSeed.w*6.28+y*2.2+aK*.4)*(.05+.13*soft)*y*y;p.x+=sw;
    float q=uv.y*6.2831;float rad=mix(.105,.05,soft)*(1.-y*.45)*(1.+.18*sin(y*26.+aK))*sqrt(max(1.-pow(y,9.),0.));vec3 nn=vec3(cos(q),.25*y,sin(q));p+=vec3(nn.x,0.,nn.z)*rad;p*=iAt.w;
    vec3 c=vec3(iAt.x,iAt.y,z);vec3 f=uFinger-c;f.z*=.5;float near=exp(-dot(f,f)*.08)*uPress;vec3 base=mix(vec3(.38,.05,.2),vec3(.04,.16,.32),step(.5,iSeed.x));vec3 tip=mix(vec3(1.,.47,.42),vec3(.25,.85,.85),step(.5,iSeed.x));tip=mix(tip,vec3(.75,.5,1.),step(.78,iSeed.x));tip=mix(tip,vec3(1.,.75,.45),step(.9,iSeed.w));
    vC=mix(base,tip,pow(y,1.4))*(1.+near*.9);vC=mix(vec3(.02,.13,.21),vC,smoothstep(-35.,-8.,z));vN=normalMatrix*nn;vY=y;vL=show;gl_Position=projectionMatrix*modelViewMatrix*vec4(p*min(1.,show*1.6)+c,1.);}`,
  'varying vec3 vC,vN;varying float vL,vY;void main(){if(vL<.01)discard;vec3 N=normalize(vN);float l=.38+.5*max(dot(N,normalize(vec3(-.25,.85,.5))),0.)+.55*pow(1.-abs(N.z),2.)*vY;gl_FragColor=vec4(vC*l*1.25+vC*pow(vY,6.)*.6,min(1.,vL*1.5));}');
/** A whale of light. It crosses the ocean once in each visit. */
function whale(u: Uniforms) {
  const n = many(6500), p = new Float32Array(n * 3), c = new Float32Array(n * 3), pale = new THREE.Color('#f2fffb'), aqua = new THREE.Color('#5fe3ea'), deep = new THREE.Color('#5a8cff'), k = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const w = rnd(); let v: [number, number, number], tone: number;
    if (w < 0.76) { const a = rnd() ** 0.85, r = 0.27 * Math.sin(Math.PI * Math.min(1, a ** 0.58)) ** 0.75 * (1 - a * 0.25) + 0.03, q = rnd(Math.PI * 2), under = Math.sin(q) < -0.15 && a < 0.5, line = under ? Math.round(q * 9) / 9 : q; v = [1 - a * 2, Math.sin(line) * r * 0.85 + a * a * 0.12, Math.cos(line) * r]; tone = under ? 0.9 : 0.25 + 0.4 * Math.max(0, Math.sin(q)); }
    else if (w < 0.89) { const s = rnd(-1, 1), d = rnd(), x = Math.abs(s); v = [-1 - 0.42 * x ** 0.8 + d * 0.2 * (1 - x * 0.8) + (x < 0.12 ? 0.08 : 0), 0.13 + x * 0.05, s * 0.62]; tone = 0.8; }
    else { const s = rnd() < 0.5 ? -1 : 1, d = rnd(), t = rnd(-1, 1); v = [0.42 - d * 0.42 + t * 0.09 * (1 - d * 0.6), -0.16 - d * 0.24, s * (0.28 + d * 0.62)]; tone = 0.7; }
    p.set(v, i * 3); (tone > 0.55 ? k.copy(aqua).lerp(pale, (tone - 0.55) * 2) : k.copy(deep).lerp(aqua, tone * 1.8)).toArray(c, i * 3);
  }
  return cloud({ positions: p, colors: c, sizes: sizes(n, 2.6, 7.5), uniforms: u, twinkle: 0.35, move: 'float b=t*.75;p.y+=sin(b+p.x*1.7)*.1*(1.4-p.x);if(p.x<-.95)p.y+=sin(b-2.)*.1*(-.6-p.x)*2.;p*=5.2;float w=.5;p.xz=mat2(cos(w),sin(w),-sin(w),cos(w))*p.xz;float go=(uLocal-88.)/30.;p+=vec3(go*13.,.6+sin(go*2.)*1.2,-15.+go*3.);p+=(vec3(fract(s*91.),fract(s*37.),fract(s*53.))-.5)*.16;lit*=1.25*smoothstep(1.35,.85,abs(go));' });
}
const bubbles = (u: Uniforms, n: number, big = 1) => copies(new THREE.PlaneGeometry(1, 1), many(n), () => [rnd(-7, 7), rnd(16), rnd(28), rnd(0.06, 0.3) * big], u,
  `varying vec2 vU;varying float vL,vS;void main(){${WRAPZ(28)}float y=mod(iAt.y+uTime*(.35+iSeed.x*.5),16.)-8.;vec3 c=vec3(iAt.x+sin(uTime*1.3+iSeed.y*6.28)*.2,y,z);vec3 q=c-uFinger;float near=exp(-dot(q,q)*.3)*uPress;c+=normalize(q+.001)*near*.8;vU=uv-.5;vL=show;vS=iSeed.z;vec4 mv=modelViewMatrix*vec4(c,1.);mv.xy+=position.xy*iAt.w*2.*(1.+near*.5);gl_Position=projectionMatrix*mv;}`,
  `varying vec2 vU;varying float vL,vS;void main(){float d=length(vU)*2.;if(d>1.)discard;float rim=pow(d,5.)*smoothstep(1.,.93,d);float spot=smoothstep(.22,0.,length(vU-vec2(-.18,.2)));vec3 c=vec3(.7,.85,.95)+.3*cos(6.28*(d+vS+vec3(0.,.33,.66)));gl_FragColor=vec4((c*rim*.75+spot*.8)*vL*${big > 1 ? '.42' : '1.'},1.);}`, LIGHT);

/** Blossom trees on both sides of the way: a bent trunk, and hundreds of small flower heads. */
function trees(u: Uniforms) {
  const n = 9, each = Math.round(72 * Math.max(0.6, detail.value)), spots = Array.from({ length: n }, (_, i) => [(i % 2 ? 1 : -1) * rnd(3.6, 6.4), i * (44 / n) + rnd(1.5), rnd(0.95, 1.3), rnd(-0.5, 0.5)]);
  const wood = 'varying float vY,vL;varying vec3 vN;', at = (i: number): Four => [spots[i % n][0], -3.6, spots[i % n][1], spots[i % n][2]];
  const trunk = copies(strips(4, 9, 7), n, at, u,
    `attribute float aK;${wood}void main(){float z=mod(iAt.z+uTravel,44.)-43.;float s=uAlpha*smoothstep(-43.,-34.,z);float y=uv.x,a=uv.y*6.2831;float br=step(.5,aK);float q=aK*2.1+iSeed.y*6.;vec3 mid=vec3(sin(y*3.+iSeed.x*6.)*.3,y*4.4,cos(y*2.6+iSeed.x*5.)*.2);vec3 st=vec3(sin(1.8+iSeed.x*6.)*.3,2.65,cos(1.56+iSeed.x*5.)*.2);vec3 arm=st+vec3(cos(q)*1.5*y,1.5*y+.2*sin(y*3.),sin(q)*1.1*y);vec3 c=mix(mid,arm,br);float r=mix(.25*(1.-y*.7)+.15*pow(1.-y,6.),.11*(1.-y*.7),br);vec3 nn=vec3(cos(a),0.,sin(a));vec3 p=(c+nn*r)*iAt.w*s;vY=y;vN=nn;vL=smoothstep(-43.,-14.,z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(iAt.xy,z),1.);}`,
    `${wood}void main(){float l=.35+.65*max(dot(normalize(vN),normalize(vec3(-.5,.2,.8))),0.);vec3 c=mix(vec3(.2,.09,.13),vec3(.5,.26,.3),vY)*l;gl_FragColor=vec4(mix(vec3(.32,.11,.28),c,vL),1.);}`);
  const bloom = copies(new THREE.PlaneGeometry(1, 1), n * each, (i) => { const [x, z, s] = spots[i % n], a = rnd(6.283), e = rnd(-0.75, 1), r = rnd(0.55, 1), k = Math.sqrt(1 - e * e); return [x + Math.cos(a) * k * r * 2.1 * s, -3.6 + (4.5 + e * r * 1.35) * s, z + Math.sin(a) * k * r * 1.5 * s, rnd(0.75, 1.25) * s]; }, u,
    'varying vec2 vU;varying vec3 vS;varying float vL,vH;void main(){float z=mod(iAt.z+uTravel,44.)-43.;vec3 c=vec3(iAt.x+sin(uTime*.8+iAt.y*2.+iSeed.x*6.)*.05,iAt.y,z);vec4 mv=modelViewMatrix*vec4(c,1.);float a=iSeed.y*6.28;mv.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy*iAt.w*1.15*uAlpha*smoothstep(-43.,-34.,z);vU=position.xy*2.;vS=iSeed.xyz;vL=smoothstep(-40.,-9.,z);vH=clamp((iAt.y+.2)/3.4,0.,1.);gl_Position=projectionMatrix*mv;}',
    'varying vec2 vU;varying vec3 vS;varying float vL,vH;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec2 q=vU*2.1+vS.xy*9.;vec2 id=floor(q);float best=9.;vec3 c=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 g=id+vec2(i,j);vec2 o=g+.5+(vec2(h(g),h(g+9.))-.5)*.7;if(length((o-vS.xy*9.)/2.1)>.86)continue;vec2 e=q-o;float l=length(e),a=atan(e.y,e.x)+h(g+3.)*6.;float pet=.36+.22*abs(cos(a*2.5));float d=l/pet;if(d<1.&&h(g+5.)<best){best=h(g+5.);float k=h(g+7.);vec3 lo=mix(vec3(.82,.25,.47),vec3(.95,.45,.62),vH),hi=mix(vec3(1.,.62,.75),vec3(1.,.88,.92),vH);c=mix(lo,hi,d*.75+k*.25);c=mix(vec3(1.,.8,.5),c,smoothstep(.14,.24,l));}}if(best>8.)discard;c*=.72+.4*vH;gl_FragColor=vec4(mix(vec3(.55,.2,.42),c,vL),1.);}');
  return [trunk, bloom];
}
const butterflies = (u: Uniforms) => copies(surface(5, 5, (a, k) => [a * 2 - 1, k - 0.5, 0]), many(34), () => [rnd(-4.5, 4.5), rnd(-1.8, 3.2), rnd(30), rnd(0.14, 0.27)], u,
  `varying vec2 vU;varying vec3 vC;varying float vL;void main(){${WRAPZ(30, 0.8)}float t=uTime*.7+iSeed.x*30.;vec3 c=vec3(iAt.x+sin(t)*.9,iAt.y+sin(t*1.7)*.5,z+cos(t)*.6);vec3 q=uFinger-c;float near=exp(-dot(q,q)*.07)*uPress;c+=q*near*.45;float flap=sin(uTime*(9.+iSeed.y*4.)+iSeed.z*6.)*.95;vec3 p=position;float w=abs(p.x);p=vec3(sign(p.x)*w*cos(flap),p.y*1.2*(.6+w*.7),w*sin(flap));float l=.7*sin(t);p.xy=mat2(cos(l),-sin(l),sin(l),cos(l))*p.xy;vU=vec2(position.x,position.y*2.);vC=mix(vec3(1.,.72,.4),vec3(.55,.75,1.),step(.5,iSeed.z));vC=mix(vC,vec3(1.,.6,.85),step(.78,iSeed.w));vL=show;gl_Position=projectionMatrix*modelViewMatrix*vec4(p*iAt.w*2.+c,1.);}`,
  'varying vec2 vU;varying vec3 vC;varying float vL;void main(){float x=abs(vU.x);float up=length((vec2(x,vU.y)-vec2(.5,.36))/vec2(.5,.55)),dn=length((vec2(x,vU.y)-vec2(.36,-.45))/vec2(.36,.45));float d=min(up,dn);if(d>1.&&x>.05)discard;gl_FragColor=vec4(vC*(.35+.75*(1.-d)+.6*smoothstep(.75,1.,d))*vL,1.);}', LIGHT);
/** The heart fountain: drops go up and make a heart in the air. It stands at one place on the way. */
function fountain(u: Uniforms) {
  const n = many(2600), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([rnd(-1, 1), rnd(), rnd(-1, 1)], i * 3);
  return cloud({ positions: p, colors: paint(n, ['#bff3ff', '#ffd0dc', '#ffffff', '#ff9fb8']), sizes: sizes(n, 3, 9), uniforms: u, twinkle: 0.25, move: 'float z=(uLocal-66.)*.3-11.;float q=fract(p.y+t*(.16+s*.05));float side=p.x>0.?1.:-1.;float a=q*3.14159;vec3 o=p;float hx=16.*pow(sin(a),3.),hy=13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a);p=vec3(side*hx*.15+o.x*.09,hy*.15+1.3+o.z*.05,o.z*.14);float stem=step(.8,s);p=mix(p,vec3(o.x*.06,-3.4+q*2.2,o.z*.06),stem);p.z+=z;lit*=smoothstep(-22.,-15.,z)*smoothstep(-2.,-5.,z)*(.4+.35*sin(a));' });
}
/** Islands in the air, with water that falls from them. */
function isles(u: Uniforms) {
  const at: Four[] = [[-7.5, 3.6, 8, 1.9], [8.5, 5.2, 26, 2.3], [-10, 6.4, 44, 2.6], [7, 2.8, 58, 1.7]];
  const pose = 'float z=mod(iAt.z+uTravel*.35,70.)-72.;vec3 c=vec3(iAt.x,iAt.y+sin(uTime*.3+iAt.x)*.25,z);float show=uAlpha*smoothstep(-72.,-56.,z)*smoothstep(-3.,-10.,z);';
  return [copies(new THREE.SphereGeometry(1, 18, 14), 4, (i) => at[i], u, `varying vec3 vN;varying float vY,vL;void main(){${pose}vec3 p=position;float a=atan(p.z,p.x);float r=1.+.13*sin(a*5.+iAt.z)+.08*sin(a*11.);p.xz*=r;p.y=p.y>0.?p.y*.17:p.y*(1.25+.3*sin(a*7.)*sin(p.y*6.));vY=position.y;vN=normal;vL=show;gl_Position=projectionMatrix*modelViewMatrix*vec4(p*iAt.w+c,1.);}`,
      'varying vec3 vN;varying float vY,vL;void main(){float l=.5+.5*dot(normalize(vN),normalize(vec3(-.4,.7,.5)));float cr=.85+.15*sin(vN.x*17.+vY*9.)*sin(vN.z*13.);vec3 c=vY>-.02?mix(vec3(.16,.3,.27),vec3(.62,.72,.5),l):mix(vec3(.2,.09,.26),vec3(.82,.42,.5),l*(1.+vY*.5))*cr;gl_FragColor=vec4(c,vL*.95);}'),
    copies(new THREE.PlaneGeometry(1, 1, 1, 1), 4, (i) => at[i], u, `varying vec2 vU;varying float vL;void main(){${pose}vU=uv;vL=show;vec3 p=vec3(position.x*.3*(1.6-uv.y*.6)+.25,(uv.y-1.)*3.4,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p*iAt.w+c,1.);}`,
      'varying vec2 vU;varying float vL;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){float x=floor(vU.x*16.);float s=fract(vU.y*2.2+uTime*(.5+h(vec2(x,1.))*.35)+h(vec2(x,2.)));float a=(.35+.65*s)*sin(vU.x*3.14)*smoothstep(0.,.55,vU.y);gl_FragColor=vec4(vec3(.8,.85,1.)*a*.55*vL,1.);}', LIGHT)];
}
/** Two planets far away. */
function planets(u: Uniforms) {
  return [copies(new THREE.SphereGeometry(1, 40, 28), 2, (i): Four => i ? [-4.7, 5.9, 0, 1.6] : [6.8, -7.4, 0, 3.2], u, 'varying vec3 vN,vP;varying float vS;void main(){vN=normalize(normal);vP=position;vS=iAt.y;vec3 c=vec3(iAt.xy,-24.+uLocal*.05);gl_Position=projectionMatrix*modelViewMatrix*vec4(position*iAt.w+c,1.);}',
      'varying vec3 vN,vP;varying float vS;void main(){float l=max(dot(vN,normalize(vec3(.35,.5,.8))),0.);float b=.5+.5*sin(vP.y*13.+sin(vP.x*4.+uTime*.1)*1.3);vec3 c=vS>0.?mix(vec3(1.,.62,.5),vec3(.85,.35,.55),b):mix(vec3(.45,.4,.95),vec3(.85,.5,.9),b);float rim=pow(1.-max(vN.z,0.),3.);gl_FragColor=vec4(c*(l*.95+.06)+c*rim*.5*(l+.25),uAlpha);}'),
    copies(new THREE.RingGeometry(1.45, 2.3, 72, 1), 1, (): Four => [-4.7, 5.9, 0, 1.6], u, 'varying float vR;void main(){vR=length(position.xy);vec3 p=position*iAt.w;p=vec3(p.x*.95-p.y*.12,p.x*.32+p.y*.26,p.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(iAt.xy,-24.+uLocal*.05),1.);}', 'varying float vR;void main(){float b=.5+.5*sin(vR*34.);float a=smoothstep(1.45,1.6,vR)*smoothstep(2.3,2.05,vR);gl_FragColor=vec4(vec3(1.,.82,.7)*a*(.25+.45*b)*uAlpha*.7,1.);}', LIGHT)];
}
/** The palace: glass towers with golden light, and the same towers in the water. */
function palace(u: Uniforms) {
  const g: THREE.BufferGeometry[] = [], put = (x: THREE.BufferGeometry, a: number, b: number, c: number) => g.push(x.translate(a, b, c));
  const tower = (r: number, h: number) => { const pts: THREE.Vector2[] = [[r * 1.18, 0], [r * 1.18, 0.25], [r, 0.4], [r * 0.94, h * 0.62], [r * 1.12, h * 0.64], [r * 1.12, h * 0.67], [r * 0.9, h * 0.69], [r * 0.88, h * 0.8], [r * 1.08, h * 0.82]].map(([x, y]) => new THREE.Vector2(x, y)); for (let i = 0; i <= 14; i++) { const k = i / 14; pts.push(new THREE.Vector2(r * (1.05 + 0.28 * Math.sin(k * Math.PI * 0.9)) * (1 - k) ** 0.62, h * 0.82 + k * r * 2.5)); } pts.push(new THREE.Vector2(0.02, h * 0.82 + r * 3.3)); return new THREE.LatheGeometry(pts, 22); };
  put(tower(1.25, 7.2), 0, 0, -1.8); for (const s of [-1, 1]) { put(tower(0.72, 5.6), s * 2.25, 0, -0.7); put(tower(0.5, 4), s * 3.7, 0, 0.1); put(tower(0.36, 2.7), s * 4.75, 0, 0.7); }
  put(new THREE.BoxGeometry(4.2, 2.5, 1.6), 0, 1.25, -0.5); for (const s of [-1, 1]) put(new THREE.BoxGeometry(3, 1.5, 1), s * 3.2, 0.75, 0);
  const arch = new THREE.Shape(); arch.moveTo(-1.02, 0); arch.lineTo(-1.02, 1.5); arch.quadraticCurveTo(-1, 2.35, 0, 2.95); arch.quadraticCurveTo(1, 2.35, 1.02, 1.5); arch.lineTo(1.02, 0);
  const hole = new THREE.Path(); hole.moveTo(-0.72, 0); hole.lineTo(-0.72, 1.45); hole.quadraticCurveTo(-0.7, 2.1, 0, 2.55); hole.quadraticCurveTo(0.7, 2.1, 0.72, 1.45); hole.lineTo(0.72, 0); arch.holes.push(hole);
  put(new THREE.ExtrudeGeometry(arch, { depth: 0.35, bevelEnabled: false, curveSegments: 14 }), 0, 0, 0.35);
  for (let i = 0; i < 7; i++) put(new THREE.BoxGeometry(2.3 + i * 0.32, 0.09, 0.42), 0, -0.04 - i * 0.03, 0.9 + i * 0.4);
  const all: number[] = [], nor: number[] = []; for (const x of g) { const y = x.index ? x.toNonIndexed() : x; y.computeVertexNormals(); all.push(...(y.getAttribute('position').array as Float32Array)); nor.push(...(y.getAttribute('normal').array as Float32Array)); x.dispose(); }
  const one = new THREE.BufferGeometry(); one.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); one.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const pose = 'float z=mix(-52.,-12.5,smoothstep(0.,112.,uLocal)*.55+min(uLocal/112.,1.)*.45);z+=uDoor*7.;float base=-2.1;', flip = (y: number) => `float f=${y.toFixed(1)};`;
  const walls = (f: number) => copies(one, 1, (): Four => [0, 0, 0, 1], u, `varying vec3 vN,vP,vV;void main(){${pose}${flip(f)}vP=position;vN=normalize(normal);vec3 p=position;p.y*=f;p.y+=base;if(f<0.)p.x+=sin(p.y*7.+uTime*1.6)*.07;vec3 w=p+vec3(0.,0.,z);vV=normalize(-w);gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);}`,
    `varying vec3 vN,vP,vV;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec3 N=normalize(vN);float fr=pow(1.-abs(dot(N,vV)),2.);vec3 c=mix(vec3(.38,.13,.3),vec3(.98,.55,.52),clamp(vP.y*.11+.1+.28*N.y,0.,1.));c+=vec3(1.,.76,.62)*fr*.62;c+=vec3(1.,.8,.55)*max(dot(N,normalize(vec3(-.5,.5,.6))),0.)*.22;
      float a=abs(N.x)<.99?atan(vP.x-sign(vP.x)*0.,1.):0.;vec2 q=vec2((abs(N.z)>.3?vP.x*3.2:vP.z*3.2)+a*0.,vP.y*1.6);vec2 id=floor(q),f=fract(q)-.5;float on=step(.38,h(id))*step(.5,vP.y)*step(vP.y,5.6)*step(abs(N.y),.4);float win=smoothstep(.2,.13,abs(f.x))*smoothstep(.36,.28,abs(f.y+.05*cos(f.x*9.)));c+=vec3(1.,.72,.34)*win*on*(.75+.25*sin(uTime*.8+h(id)*20.));
      float gold=smoothstep(.0,.25,fract(vP.y*.5)*0.+step(5.8,vP.y));c=mix(c,vec3(1.,.8,.5)*(.55+fr*.8),gold*.35);gl_FragColor=vec4(c*${f < 0 ? '.55' : '1.'},uAlpha*${f < 0 ? '.42*smoothstep(-.2,.6,vP.y+.2)*smoothstep(6.,0.,vP.y)' : '1.'});}`, f < 0 ? { depthWrite: false } : {});
  const door = copies(new THREE.PlaneGeometry(1.44, 2.6, 24, 1), 1, (): Four => [0, 0, 0, 1], u, `varying vec2 vU;void main(){${pose}vU=uv;vec3 p=position+vec3(0.,1.3+base,.42);gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(0.,0.,z),1.);}`,
    'varying vec2 vU;void main(){vec2 q=vec2((vU.x-.5)*1.44,vU.y*2.6);float top=q.y<1.45?1.:step(abs(q.x)/.72+pow((q.y-1.45)/1.1,1.5),1.);if(top<.5)discard;float gap=uDoor*.72;float leaf=smoothstep(gap,gap+.015,abs(q.x));vec3 light=vec3(1.,.84,.6)*(1.05+.25*sin(uTime*1.4))*(1.25-abs(q.x));float bars=smoothstep(.035,.0,abs(fract(q.x*4.)-.5)*.25)+smoothstep(.03,0.,abs(fract(q.y*1.7)-.5)*.35);vec3 wood=mix(vec3(.42,.12,.26),vec3(1.,.76,.45),min(bars,1.)*.75);wood+=light*exp(-abs(abs(q.x)-gap)*26.)*(.35+uOpen*.75);gl_FragColor=vec4(mix(light,wood,leaf),uAlpha);}');
  const beam = copies(new THREE.PlaneGeometry(1, 1), 1, (): Four => [0, 0, 0, 1], u, `varying vec2 vU;void main(){${pose}vU=uv-.5;vec4 mv=modelViewMatrix*vec4(0.,-.7,z+1.4,1.);mv.xy+=position.xy*vec2(9.,9.);gl_Position=projectionMatrix*mv;}`, 'varying vec2 vU;void main(){float d=length(vU)*2.;gl_FragColor=vec4(vec3(1.,.72,.45)*pow(max(1.-d,0.),2.6)*(.12+uOpen*.4+uDoor*1.2)*uAlpha,1.);}', LIGHT);
  return [walls(-1), walls(1), door, beam];
}
/** Steps of light above the clouds. */
const steps = (u: Uniforms) => copies(new THREE.BoxGeometry(2.1, 0.07, 0.62), 40, (i) => [0, 0, i * 1.1, 1], u, 'varying vec3 vP;varying float vL;void main(){float z=mod(iAt.z+uTravel*.6,44.)-43.;float far=-z;float show=uAlpha*smoothstep(-43.,-30.,z);vP=position;vL=show;vec3 p=position;float y=-2.2+far*far*.0052+sin(uTime*.8+far*.4)*.05;p.x+=sin(far*.11)*far*.05;gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(0.,y,z),1.);}',
  'varying vec3 vP;varying float vL;void main(){float e=smoothstep(.72,1.05,abs(vP.x))+smoothstep(.2,.31,abs(vP.z));e=min(e,1.);gl_FragColor=vec4(mix(vec3(.78,.4,.52),vec3(1.,.86,.74),e),vL*(.3+.5*e));}', { depthWrite: false });

/** Lotus flowers with a small light inside. They float on the water, and the water shows their light. */
function lotus(u: Uniforms, wide = 7.5) {
  const n = many(46), at = Array.from({ length: n }, (_, i): Four => [(i % 2 ? 1 : -1) * rnd(0.55, 1) * rnd(0.8, wide), -2.1, i * (46 / n) + rnd(1), rnd(0.3, 0.52)]);
  const pose = `${WRAPZ(46, 0.36)}vec3 c=vec3(iAt.x,iAt.y+sin(uTime*.9+iAt.x*2.+z)*.035,z);vec3 f=uFinger-c;f.y*=.5;float near=exp(-dot(f,f)*.12)*uPress;float open=.62+.16*sin(uTime*.5+iSeed.x*6.)+near*.3;`;
  const flower = copies(strips(18, 6, 4, (a, k) => [k * 2 - 1, a, 0]), n, (i) => at[i], u,
    `attribute float aK;varying vec3 vC;varying float vL,vT;void main(){${pose}float ring=floor(aK/6.);float a=mod(aK,6.)*1.0472+ring*.52+iSeed.y*6.;float t=uv.x;float w=sin(pow(t,.75)*3.14159)*.3*position.x;float lean=(.35+ring*.42)*open*1.25;float r=.06+t*sin(lean)*(.72+ring*.2);float y=t*cos(lean)*.85-ring*.02+position.x*position.x*.05*t;vec3 p=vec3(cos(a)*r-sin(a)*w,y,sin(a)*r+cos(a)*w)*iAt.w*1.5;vec3 hue=mix(vec3(1.,.55,.68),vec3(1.,.8,.62),step(.5,iSeed.z));hue=mix(hue,vec3(.8,.68,1.),step(.8,iSeed.z));vC=mix(vec3(1.,.86,.6)*1.25,hue,smoothstep(0.,.75,t))*(1.-.16*ring)*(.85+.3*t+near*.5);vT=t;vL=show;gl_Position=projectionMatrix*modelViewMatrix*vec4(p*min(1.,show*1.5)+c,1.);}`,
    'varying vec3 vC;varying float vL,vT;void main(){if(vL<.02)discard;gl_FragColor=vec4(vC*.95,min(1.,vL*1.3));}');
  const light = copies(new THREE.PlaneGeometry(1, 1), n, (i) => at[i], u, `varying vec2 vU;varying float vL,vS;void main(){${pose}vU=uv-.5;vL=show*(.8+.2*sin(uTime*2.+iSeed.x*30.)+near);vS=iSeed.z;vec4 mv=modelViewMatrix*vec4(c+vec3(0.,-.1,.15),1.);mv.xy+=position.xy*iAt.w*vec2(4.2,8.)+vec2(sin(position.y*9.+uTime*2.)*.03,-iAt.w*1.2);gl_Position=projectionMatrix*mv;}`,
    'varying vec2 vU;varying float vL,vS;void main(){vec2 q=vU*2.;float up=q.y-.3;float halo=pow(max(1.-length(vec2(q.x*1.,up*1.9)),0.),2.2);float streak=exp(-q.x*q.x*40.)*smoothstep(-1.,.2,q.y)*step(q.y,.3)*(.6+.4*sin(q.y*38.+vS*9.));vec3 c=mix(vec3(1.,.62,.5),vec3(1.,.8,.55),step(.5,vS));gl_FragColor=vec4(c*(halo*.42+streak*.3)*vL,1.);}', { ...LIGHT, depthTest: false });
  light.geometry.setAttribute('iSeed', flower.geometry.getAttribute('iSeed')); return [light, flower];
}
/** The glass bottle of the opening. uBurst moves it to her, and it opens the way. */
function bottle(u: Uniforms) {
  const outline = [[0, 0], [0.42, 0.01], [0.5, 0.08], [0.52, 0.2], [0.52, 1.05], [0.47, 1.28], [0.3, 1.5], [0.19, 1.66], [0.175, 2.05], [0.215, 2.08], [0.215, 2.18], [0.165, 2.2]].map(([x, y]) => new THREE.Vector2(x, y - 1)), glass = new THREE.LatheGeometry(new THREE.SplineCurve(outline).getPoints(44), 40);
  const pose = 'float go=uBurst*uBurst*(3.-2.*uBurst);vec3 c=mix(vec3(0.,-1.02+sin(uTime*.9)*.07,-5.4),vec3(0.,.1,.4),go);float l=.42+sin(uTime*.7)*.07-go*.4,q=uTime*.25;mat2 R=mat2(cos(l),-sin(l),sin(l),cos(l));mat2 Q=mat2(cos(q),-sin(q),sin(q),cos(q));', vary = 'varying vec3 vN,vV,vP;varying float vL;', out = 'vN=normalMatrix*nn;vP=position;vec4 mv=modelViewMatrix*vec4(p+c,1.);vV=-mv.xyz;vL=uAlpha*(1.-smoothstep(.4,.8,go));gl_Position=projectionMatrix*mv;', one = (): Four => [0, 0, 0, 1];
  const turn = 'vec3 p=position,nn=normal;p.xz=Q*p.xz;nn.xz=Q*nn.xz;p.xy=R*p.xy;nn.xy=R*nn.xy;p*=.92;';
  const paper = new THREE.CylinderGeometry(0.2, 0.2, 1.05, 22, 1, true); paper.translate(0, -0.28, 0); const cork = new THREE.CylinderGeometry(0.19, 0.155, 0.36, 18); cork.translate(0, 1.2, 0);
  const g = copies(glass, 1, one, u, `${vary}void main(){${pose}${turn}${out}}`, `${vary}void main(){vec3 N=normalize(vN),V=normalize(vV);float f=pow(1.-abs(dot(N,V)),2.4);vec3 r=reflect(-V,N);float hi=pow(max(dot(r,normalize(vec3(.25,.75,.6))),0.),60.)*1.4+pow(max(dot(r,normalize(vec3(-.8,.25,.5))),0.),26.)*.5;vec3 tint=mix(vec3(.4,.95,.95),vec3(1.,.75,.85),.5+.5*sin(vP.y*2.2+N.x*2.+uTime*.4));gl_FragColor=vec4((tint*(f*.62+.04)+hi*.7)*vL,1.);}`, LIGHT);
  const w = copies(paper, 1, one, u, `${vary}void main(){${pose}${turn}${out}}`, `${vary}void main(){if(vL<.02)discard;float l=.55+.45*max(dot(normalize(vN)*sign(dot(vN,vV)),normalize(vec3(-.3,.5,.8))),0.);vec3 c=mix(vec3(.98,.86,.68),vec3(1.,.95,.84),.5+.5*sin(vP.y*40.))*l;c=mix(c,vec3(.86,.2,.34),smoothstep(.05,.04,abs(vP.y+.28)));gl_FragColor=vec4(c*.82,vL);}`);
  const k = copies(cork, 1, one, u, `${vary}void main(){${pose}${turn}${out}}`, `${vary}void main(){if(vL<.02)discard;float l=.4+.6*max(dot(normalize(vN),normalize(vec3(-.3,.6,.7))),0.);gl_FragColor=vec4(vec3(.74,.48,.31)*l*(.9+.1*sin(vP.y*60.)*sin(vP.x*50.)),vL);}`);
  const halo = copies(new THREE.PlaneGeometry(1, 1), 1, one, u, `varying vec2 vU;varying float vL;void main(){${pose}vU=uv*2.-1.;vL=uAlpha*(1.-smoothstep(.4,.8,go));vec4 mv=modelViewMatrix*vec4(c-vec3(0.,.1,.6),1.);mv.xy+=position.xy*6.2;gl_Position=projectionMatrix*mv;}`, 'varying vec2 vU;varying float vL;void main(){float d=max(1.-length(vU),0.);gl_FragColor=vec4(vec3(1.,.76,.55)*(pow(d,3.)*.26+pow(d,9.)*.16)*(.85+.15*sin(uTime*1.7))*vL,1.);}', LIGHT);
  return [halo, w, k, g];
}

export interface Shared { uTravel: { value: number }; uLocal: { value: number }; uFinger: { value: THREE.Vector3 }; uPress: { value: number }; uGather: { value: number }; uNear: { value: number }; uBeat: { value: number }; uHold: { value: number }; uBurst: { value: number }; uDoor: { value: number }; uOpen: { value: number } }
type Part = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
/** The things in one place. */
export function makeThings(kind: string, s: Shared, names: { ar: string; en: string }): Part[] {
  const f = { uTravel: s.uTravel, uFinger: s.uFinger, uPress: s.uPress }, l = { ...f, uLocal: s.uLocal }, g = { ...f, uGather: s.uGather };
  switch (kind) {
    case 'shore': return [...lotus(f), ...bottle({ uBurst: s.uBurst }), motes(f, 420, ['#ffe3d3', '#ffd59a', '#9ff5ea', '#ffffff'], { a: 2, b: 9, y0: -2.2, y1: 7, drift: 'p.x+=sin(t*.5+s*40.)*.5;p.y+=sin(t*.7+s*70.)*.35;' })];
    case 'ocean': return [whale(l), coral(f), ...jellies(f), fish(f), bubbles(f, 60), motes(f, 620, ['#8ff5ea', '#d9fff8', '#7cc4ff', '#ffd9c9'], { a: 1.6, b: 7, drift: 'p.y+=sin(t*.3+s*50.)*.5;' })];
    case 'island': return [...isles(f), ...trees(f), garden(f), butterflies(f), fountain(l), motes(f, 340, ['#ffb3cc', '#ffd6e2', '#ff8fb4'], { y0: -3.5, y1: 6, a: 4, b: 11, drift: 'p.y=mod(p.y+3.5-t*(.3+s*.4),9.5)-3.5;p.x+=sin(t*.7+s*40.)*.8;' })];
    case 'galaxy': return [...planets(l), galaxy({ ...g, uNear: s.uNear }), nameStars(g, names.ar), nameStars(g, names.en, { width: 3.1, y: -1.35, font: '"Cormorant Garamond", serif', count: 1300 }), motes(f, 260, ['#ffffff', '#ffc9dd', '#a9c8ff'], { a: 1.5, b: 6 })];
    case 'palace': return [...lotus(f, 6), ...palace({ ...l, uDoor: s.uDoor, uOpen: s.uOpen }), motes(f, 460, ['#ffd9a0', '#ffb3b0', '#fff1e0'], { a: 2, b: 9, y0: -2, y1: 8, drift: 'p.y+=sin(t*.5+s*60.)*.4;' })];
    case 'moonbridge': return [steps(f), motes(f, 420, ['#ffe3d3', '#ffb9a8', '#ffffff', '#ffc9dd'], { a: 2, b: 9 })];
    case 'whispers': return [drops(f), motes(f, 160, ['#9fd0ff', '#ffc08a'], { a: 2, b: 6 })];
    case 'happypearl': return [bubbles(f, 90, 2.6), motes(f, 240, ['#ffffff', '#ffe0ee', '#d8f4ff'], { a: 2, b: 8 })];
    case 'thousand': return lanterns(f);
    case 'unspoken': return [motes(f, 620, ['#ffe6d2', '#ff9fb4', '#c6a6ff'], { a: 2, b: 7, speed: 1.6, drift: 'float w=t*.25+p.z*.12;p.xy=mat2(cos(w),-sin(w),sin(w),cos(w))*p.xy;' })];
    case 'secret': return [nameStars(g, names.ar, { width: 4.4, y: 1.3 }), motes(f, 420, ['#a8ffdf', '#ffffff', '#ffb0d8'], { a: 2, b: 7 })];
    default: return [heart({ uBeat: s.uBeat, uHold: s.uHold, uBurst: s.uBurst }), motes(f, 260, ['#ff8f9b', '#ffc4ae'], { a: 2, b: 7 })];
  }
}
