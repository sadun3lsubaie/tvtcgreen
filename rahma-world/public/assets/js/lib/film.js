// The look of a film: soft light around bright things, and streaks of light during a flight.
// One small chain made for phones: the light is calculated on a picture of 1/4 and 1/9 of the size.
import * as THREE from '../vendor/three.module.min.js';

const VERT = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (uniforms, code) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: `varying vec2 vU;${code}`, depthTest: false, depthWrite: false });
const target = (options = { depthBuffer: false }) => new THREE.WebGLRenderTarget(4, 4, options);

export class Film {
  constructor(renderer) {
    this.r = renderer;
    this.eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    this.full = target({ samples: 2 }); [this.a, this.a2, this.b, this.b2] = [target(), target(), target(), target()];
    this.bright = pass({ t: { value: this.full.texture }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform vec2 px;vec3 g(vec2 o){vec3 c=texture2D(t,vU+o*px).rgb;float m=max(c.r,max(c.g,c.b));return c*smoothstep(.52,1.,m);}void main(){gl_FragColor=vec4((g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.)))*.25,1.);}');
    this.blur = pass({ t: { value: null }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,vU).rgb*.227;c+=(texture2D(t,vU+px*1.385).rgb+texture2D(t,vU-px*1.385).rgb)*.316;c+=(texture2D(t,vU+px*3.231).rgb+texture2D(t,vU-px*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
    this.end = pass({ t: { value: this.full.texture }, a: { value: this.a.texture }, b: { value: this.b.texture }, warp: { value: 0 } }, `uniform sampler2D t,a,b;uniform float warp;
      vec3 at(vec2 u){return texture2D(t,u).rgb+texture2D(a,u).rgb*.42+texture2D(b,u).rgb*.62;}
      void main(){vec2 q=vU-.5;vec3 c=at(vU);float s=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);
        if(warp>.01){vec3 z=c;for(int i=0;i<8;i++){float k=(float(i)+s)/8.;z+=at(.5+q*(1.-warp*.42*k));}c=mix(c,z/8.2,min(1.,warp*3.));c+=vec3(1.,.72,.66)*warp*warp*.3*exp(-dot(q,q)*8.);}
        c*=1.-dot(q,q)*.55;c+=(s-.5)*.012;gl_FragColor=vec4(c,1.);}`);
  }
  size(w, h) {
    this.full.setSize(w, h);
    for (const [t, d] of [[this.a, 4], [this.a2, 4], [this.b, 9], [this.b2, 9]]) t.setSize(Math.max(2, Math.floor(w / d)), Math.max(2, Math.floor(h / d)));
    this.bright.uniforms.px.value.set(1 / w, 1 / h);
  }
  run(material, to) { this.quad.material = material; this.r.setRenderTarget(to); this.r.render(this.scene, this.eye); }
  soften(from, by, to) {
    const u = this.blur.uniforms;
    u.t.value = from.texture; u.px.value.set(1.3 / to.width, 0); this.run(this.blur, by);
    u.t.value = by.texture; u.px.value.set(0, 1.3 / to.height); this.run(this.blur, to);
  }
  draw(scene, camera, warp) {
    this.r.setRenderTarget(this.full); this.r.render(scene, camera);
    this.run(this.bright, this.a); this.soften(this.a, this.a2, this.a); this.soften(this.a, this.b2, this.b); this.soften(this.b, this.b2, this.b);
    this.end.uniforms.warp.value = warp; this.run(this.end, null);
  }
  dispose() { for (const t of [this.full, this.a, this.a2, this.b, this.b2]) t.dispose(); for (const m of [this.bright, this.blur, this.end]) m.dispose(); this.quad.geometry.dispose(); }
}
