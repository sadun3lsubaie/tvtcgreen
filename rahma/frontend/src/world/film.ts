// The look of a film: soft light around bright things, smooth edges, a dive between places, water in front of the eyes.
// It is one small chain made for phones: the light is calculated on a picture of 1/4 and 1/8 of the size.
import { THREE, uTime } from './core';

const VERT = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (uniforms: Record<string, { value: unknown }>, fragmentShader: string) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: `precision highp float;varying vec2 vU;${fragmentShader}`, depthTest: false, depthWrite: false });

export class Film {
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private scene = new THREE.Scene();
  private full = new THREE.WebGLRenderTarget(4, 4, { samples: 4 }); private a = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); private a2 = this.a.clone(); private b = this.a.clone(); private b2 = this.a.clone();
  private bright = pass({ t: { value: this.full.texture }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform vec2 px;vec3 g(vec2 o){vec3 c=texture2D(t,vU+o*px).rgb;float m=max(c.r,max(c.g,c.b));return c*smoothstep(.66,1.05,m);}void main(){gl_FragColor=vec4((g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.)))*.25,1.);}');
  private blur = pass({ t: { value: null }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,vU).rgb*.227;c+=(texture2D(t,vU+px*1.385).rgb+texture2D(t,vU-px*1.385).rgb)*.316;c+=(texture2D(t,vU+px*3.231).rgb+texture2D(t,vU-px*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
  private end = pass({ t: { value: this.full.texture }, a: { value: this.a.texture }, b: { value: this.b.texture }, uTime, warp: { value: 0 }, wave: { value: 0 } }, `uniform sampler2D t,a,b;uniform float uTime,warp,wave;
    vec3 at(vec2 u){return texture2D(t,u).rgb+texture2D(a,u).rgb*.2+texture2D(b,u).rgb*.34;}
    void main(){vec2 u=vU,q=vU-.5;u+=vec2(sin(vU.y*17.+uTime*1.1),cos(vU.x*13.+uTime*.9))*.0026*wave;vec3 c=at(u);
      if(warp>.01){float s=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);vec3 z=c;for(int i=0;i<7;i++){float k=(float(i)+s)/7.;z+=at(.5+(u-.5)*(1.-warp*.34*k));}c=mix(c,z/8.,min(1.,warp*3.));c.r+=texture2D(t,.5+(u-.5)*(1.-warp*.02)).r*.12*warp;c+=vec3(1.,.78,.7)*warp*warp*.22*exp(-dot(q,q)*9.);}
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.07);c*=1.-dot(q,q)*.5;gl_FragColor=vec4(c,1.);}`);
  constructor(private r: THREE.WebGLRenderer) { this.quad.frustumCulled = false; this.scene.add(this.quad); }
  size(w: number, h: number) { this.full.setSize(Math.floor(w), Math.floor(h)); for (const [t, d] of [[this.a, 4], [this.a2, 4], [this.b, 9], [this.b2, 9]] as const) t.setSize(Math.max(2, Math.floor(w / d)), Math.max(2, Math.floor(h / d))); (this.bright.uniforms.px.value as THREE.Vector2).set(1 / w, 1 / h); }
  private run(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.eye); }
  private soften(from: THREE.WebGLRenderTarget, by: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget) { const u = this.blur.uniforms; u.t.value = from.texture; (u.px.value as THREE.Vector2).set(1.3 / to.width, 0); this.run(this.blur, by); u.t.value = by.texture; (u.px.value as THREE.Vector2).set(0, 1.3 / to.height); this.run(this.blur, to); }
  draw(scene: THREE.Scene, camera: THREE.Camera, warp: number, wave: number) {
    this.r.setRenderTarget(this.full); this.r.render(scene, camera); this.run(this.bright, this.a); this.soften(this.a, this.a2, this.a); this.soften(this.a, this.b2, this.b); this.soften(this.b, this.b2, this.b);
    this.end.uniforms.warp.value = warp; this.end.uniforms.wave.value = wave; this.run(this.end, null);
  }
}
