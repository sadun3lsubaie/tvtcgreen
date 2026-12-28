// The sky of each place. Each one is its own small program, so the phone prepares only the places she visits.
import { THREE, uTime } from '../world/core';
import type { Uniforms } from '../world/core';

const LIB = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float stars(vec3 d,float k){vec2 q=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)))*k;vec2 id=floor(q);float s=h(id);vec2 f=fract(q)-.5-(vec2(h(id+7.),h(id+3.))-.5)*.7;return step(.9,s)*smoothstep(.11,0.,length(f))*(.55+.45*sin(uTime*(1.+s*2.)+s*90.));}
uniform sampler2D uMoon;float MD=1.;
float moon(vec3 d,vec3 m,out float g){float c=dot(d,m);g=pow(max(c,0.),420.)*.5+pow(max(c,0.),30.)*.3;vec3 r=normalize(cross(m,vec3(0.,1.,0.))),u=cross(r,m);vec2 q=vec2(dot(d,r),dot(d,u))/.082;float l=length(q);if(c<0.||l>1.)return 0.;float t=texture2D(uMoon,q*.487+.5).r;return MD*smoothstep(1.,.965,l)*(.1+t*.74);}
vec3 meteor(vec3 d){float a=uTime/6.5;float id=floor(a),t=fract(a)*6.5;if(t>1.3||h(vec2(id,3.))<.25)return vec3(0.);vec2 q=vec2(atan(d.x,-d.z),d.y);vec2 dir=normalize(vec2(h(vec2(id,1.))>.5?1.:-1.,-.55));vec2 o=vec2((h(vec2(id,5.))-.5)*.5-dir.x*.25,.5+h(vec2(id,7.))*.18);vec2 e=q-o-dir*t*.62;float x=dot(e,dir),y=abs(dot(e,vec2(-dir.y,dir.x)));float tail=smoothstep(-.3,0.,x)*step(x,0.);return vec3(1.,.93,.86)*(tail*tail*smoothstep(.0032*(.3+tail),0.,y)*1.1+smoothstep(.009,0.,length(e))*1.2)*smoothstep(1.3,.8,t)*smoothstep(0.,.1,t)*step(.05,d.y);}
`;
const SKY: Record<string, string> = {
  moonbridge: `vec3 sky(vec3 d){float y=d.y;vec3 c=mix(vec3(1.,.62,.55),vec3(.55,.28,.52),smoothstep(-.04,.2,y));c=mix(c,vec3(.1,.09,.28),smoothstep(.14,.75,y));float g;float m=moon(d,normalize(vec3(.16,.42,-1.)),g);c+=vec3(1.,.95,.87)*m*.62+vec3(1.,.72,.62)*g+stars(d,60.)*smoothstep(.2,.5,y);
  if(y<.02){float k=1./(.035-min(y,.02));vec2 p=vec2(d.x*k*1.3,k*1.3*-d.z)*.42+vec2(0.,uTravel*.13);float a=fbm(p+uTime*.02),b=fbm(p*2.1+a*1.6-uTime*.03);float t=a*.62+b*.55;vec3 lo=vec3(.24,.13,.33),hi=vec3(1.,.8,.72);vec3 q=mix(lo,vec3(.86,.45,.52),smoothstep(.25,.58,t));q=mix(q,hi,smoothstep(.52,.84,t));q+=vec3(1.,.6,.45)*pow(max(dot(normalize(vec3(d.x,0.,d.z)),vec3(.16,0.,-.987)),0.),18.)*.24*t;c=mix(q,c,smoothstep(-.11,.02,y));}return c;}`,
  island: `vec3 sky(vec3 d){float y=d.y;vec3 c=mix(vec3(.62,.2,.42),vec3(.16,.08,.3),smoothstep(-.02,.3,y));c=mix(c,vec3(.03,.03,.13),smoothstep(.2,.8,y));float g;float m=moon(d,normalize(vec3(-.13,.36,-1.)),g);c+=m*vec3(1.,.9,.86)+g*vec3(.95,.5,.72)*.8+stars(d,64.)*smoothstep(.1,.5,y);c+=vec3(.95,.42,.5)*exp(-abs(y)*22.)*.4;
  vec3 e=vec3(.035,.05,.085)+vec3(.05,.1,.08)*fbm(vec2(d.x/max(-y,.03)*2.,1./max(-y,.03)+uTravel*.45));return mix(e,c,smoothstep(-.09,.01,y));}`,
  whispers: `vec3 lights(vec3 d){float a=atan(d.x,-d.z);vec3 s=vec3(0.);for(int k=0;k<3;k++){float f=9.+float(k)*8.;vec2 q=vec2(a*f,d.y*f*1.05);vec2 id=vec2(floor(q.x),0.);float r=h(id+float(k)*13.);float up=.3+r*r*2.4;vec2 o=vec2(fract(q.x)-.5+(h(id+4.)-.5)*.4,q.y-up);float w=.2+.12*h(id+9.);vec3 t=mix(vec3(1.,.6,.28),r>.62?vec3(1.,.28,.42):vec3(.32,.75,1.),step(.42,r));s+=t*smoothstep(w,w-.06,length(o))*(.28+.12*sin(uTime*.6+r*40.));}return s;}
vec3 sky(vec3 d){vec3 r=d;float w=0.;if(d.y<0.){vec2 p=d.xz/max(-d.y,.02)*1.7;p.y-=uTravel*.35;vec2 g=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(1.1+float(k)*.7)+float(k)*5.;vec2 id=floor(q);float s=h(id+float(k));float t=fract(uTime*.55+s);vec2 f=fract(q)-.5-(vec2(h(id+2.),h(id+8.))-.5)*.4;float l=length(f);float z=sin((l-t*.5)*52.)*smoothstep(.09,0.,abs(l-t*.42))*(1.-t);g+=f/max(l,.02)*z;}
    for(int i=0;i<5;i++){vec2 f=p-uDrops[i].xy;float l=length(f),t=uTime-uDrops[i].z;float z=sin((l-t*1.4)*13.)*smoothstep(.75,0.,abs(l-t*1.4))*exp(-t*.9)*step(t,5.);g+=f/max(l,.05)*z*1.6;w+=abs(z);}
    r=normalize(vec3(d.x+g.x*.05,-d.y+g.y*.045,d.z));}
  float y=r.y;vec3 c=mix(vec3(.2,.17,.4),vec3(.02,.035,.12),smoothstep(0.,.5,y));c+=vec3(.75,.35,.4)*exp(-y*11.)*.3;c+=lights(r);c+=fbm(vec2(atan(r.x,-r.z)*3.,y*5.+uTime*.02))*vec3(.09,.09,.18)*smoothstep(.1,.5,y);
  if(d.y<0.)c=c*.82*mix(.55,1.,smoothstep(-.9,-.0,d.y))+vec3(.55,.8,1.)*w*.22;return c;}`,
  unspoken: `vec3 sky(vec3 d){vec2 q=d.xy/max(-d.z,.2);vec2 f=uTouch.xy/max(-uTouch.z,.2);vec2 v=q-f*uPress*.35;float r=length(v),a=atan(v.y,v.x);float z=.55/(r+.09)+uTravel*.085;
  float t=a*2.+sin(z*1.25)*1.3+uTime*.12;vec2 p=vec2(cos(t),sin(t))*.75+vec2(z*1.25,z*.4);float w=fbm(p),k=fbm(p*1.25+w*2.3+uTime*.05);float fold=.5+.5*sin((k*3.1+w*2.+a*1.)*6.2831);fold=pow(fold,1.6);
  vec3 c=mix(vec3(.16,.03,.2),vec3(.78,.12,.36),smoothstep(.2,.62,k));c=mix(c,vec3(1.,.56,.42),fold*smoothstep(.35,.75,w+.16));c=mix(c,vec3(.24,.13,.62),(.5+.5*sin(z*.9+a))*.55*(1.-fold));c+=vec3(1.,.86,.76)*pow(fold,9.)*.42;
  c*=smoothstep(.0,.62,r)*.9+.1;c+=vec3(1.,.74,.6)*exp(-r*r*22.)*.85+vec3(1.,.4,.5)*exp(-r*4.)*.4;return c;}`,
  thousand: `vec3 sky(vec3 d){float y=d.y;vec3 c=mix(vec3(1.,.5,.25),vec3(.42,.16,.34),smoothstep(-.02,.17,y));c=mix(c,vec3(.05,.06,.2),smoothstep(.1,.6,y));c+=stars(d,58.)*smoothstep(.12,.4,y)+stars(d,110.)*.5*smoothstep(.2,.5,y);float a=atan(d.x,-d.z);
  for(int i=0;i<3;i++){float k=float(i);float s=a*(2.2+k*1.1)+k*7.+uTravel*.0016*(k+1.);float e=.01-k*.075+.05*sin(s*1.7+k)+.035*n(vec2(s*2.4,k));float lit=smoothstep(-.35,.9,cos(s*1.7+k));vec3 q=mix(vec3(.13,.055,.14),vec3(.62,.25,.2),lit*.7)*(1.-k*.27);q+=.03*sin((y-e)*190.+n(vec2(s*9.,y*30.))*5.)*lit;c=mix(c,q,smoothstep(.003,-.003,y-e));}return c;}`,
  galaxy: `vec3 sky(vec3 d){float a=fbm(d.xy*2.1+vec2(uTime*.008,3.)),b=fbm(d.xy*3.6+a*2.2+7.);vec3 c=vec3(.012,.012,.05);c+=vec3(.42,.1,.5)*smoothstep(.36,.9,a+b*.3)*.62;c+=vec3(.08,.4,.62)*smoothstep(.45,1.,b)*.6;c+=vec3(1.,.45,.4)*pow(smoothstep(.45,1.05,a*b*2.1),2.)*.5;c+=stars(d,62.)*1.1+stars(d.yxz,95.)*.7;return c;}`,
  heart: `vec3 sky(vec3 d){vec2 q=d.xy/max(-d.z,.2);float r=length(q);float a=fbm(q*2.2+uTime*.05);vec3 c=mix(vec3(.4,.045,.13),vec3(.055,.008,.05),smoothstep(.0,.95,r));c+=vec3(.9,.2,.26)*exp(-r*3.4)*(.22+.42*uBeat)+a*vec3(.16,.02,.07)*.7;return c;}`,
  shore: `const vec3 MOON=vec3(.139,.378,-.915);
vec3 air(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.42,.36,.56),vec3(.1,.17,.36),smoothstep(0.,.24,y));c=mix(c,vec3(.018,.04,.13),smoothstep(.18,.75,y));c+=vec3(1.,.55,.5)*exp(-y*13.)*.26;float g;float m=moon(d,MOON,g);c+=vec3(1.,.95,.86)*m*.92+vec3(.95,.8,.8)*g*.8;c+=stars(d,60.)*smoothstep(.1,.4,y)+stars(d,105.)*.5*smoothstep(.2,.5,y);
  float w=fbm(vec2(d.x*2.6+uTime*.006,d.y*9.));return mix(c,c*.7+vec3(.36,.26,.36)*.55,smoothstep(.5,.85,w)*smoothstep(.7,.05,y));}
vec3 water(vec3 d,vec3 deep,float calm){vec2 p=d.xz/max(-d.y,.012)*1.3;p.y-=uTravel*.22;float far=length(p);float t=uTime*.5;vec2 e=vec2(.12,0.);
  float a=n(p*.9+t)+.5*n(p*2.3-t*1.3);vec2 g=vec2(a-n((p+e)*.9+t)-.5*n((p+e)*2.3-t*1.3),a-n((p+e.yx)*.9+t)-.5*n((p+e.yx)*2.3-t*1.3))*calm/(1.+far*.05);float ring=0.;
  for(int i=0;i<5;i++){vec2 f=p-uDrops[i].xy;float l=length(f),q=uTime-uDrops[i].z;float z=sin((l-q*1.6)*9.)*smoothstep(1.,0.,abs(l-q*1.6))*exp(-q*.8)*step(q,6.);g+=f/max(l,.05)*z*.22;ring+=abs(z);}
  vec3 r=normalize(vec3(d.x+g.x*.55,-d.y+abs(g.y)*.35,d.z+g.y*.5));float f=pow(1.-clamp(-d.y,0.,1.),3.);MD=0.;vec3 c=mix(deep,air(r),.16+.72*f);
  float az=atan(d.x,-d.z)-atan(MOON.x,-MOON.z);float w=.03+.2*smoothstep(0.,-.75,d.y);float lane=exp(-az*az/(w*w));float fine=1./(1.+far*.06);float sp=smoothstep(.5,.78,n(vec2(p.x*3.4,p.y*8.)+vec2(t,t*1.7)))+smoothstep(.62,.86,n(vec2(p.x*8.,p.y*17.)-vec2(t*1.4,t)));c+=vec3(1.,.88,.76)*lane*(.1+mix(.42,sp*.72,fine));c+=vec3(.3,1.,.9)*ring*.32;
  float s=smoothstep(.93,.99,n(p*7.+vec2(t*.6,0.)))*smoothstep(26.,2.,far);c+=vec3(.25,.95,.9)*s*.5;c=mix(c,air(vec3(d.x,.004,d.z)),smoothstep(-.035,.0,d.y)*.8);MD=1.;return c;}
vec3 sky(vec3 d){return d.y>0.?air(d):water(d,vec3(.01,.06,.12),1.);}`,
  ocean: `vec3 sky(vec3 d){float y=d.y*.5+.5,k=.38+.12*sin(uTravel*.02);vec3 top=mix(vec3(.2,.78,.8),vec3(.05,.4,.56),k),low=mix(vec3(.01,.15,.27),vec3(.004,.05,.13),k);vec3 c=mix(low,top,pow(y,2.7));
  float r=d.x/max(d.y+1.15,.2);float ray=n(vec2(r*8.+uTime*.13,uTime*.09))*n(vec2(r*19.-uTime*.1,4.));c+=vec3(.6,1.,.92)*ray*smoothstep(-.35,.85,d.y)*.8;
  float up=smoothstep(.35,1.,d.y);if(up>0.){vec2 p=d.xz/d.y*3.+uTime*.12;float a=n(p*2.+n(p*3.)*2.);c+=vec3(.7,1.,.95)*pow(1.-abs(a*2.-1.),7.)*up*.9;}
  float a=atan(d.x,-d.z);for(int i=0;i<4;i++){float s=float(i);float x=a-(-.85+s*.56);float hgt=.1+.12*fract(s*.37);float t=smoothstep(.07,.0,abs(x)*(1.+max(0.,d.y+.26)*5.))*smoothstep(hgt,-.2,d.y)*smoothstep(-.5,-.2,d.y);c+=vec3(.25,.8,.85)*t*.2;}
  float f=fbm(vec2(a*3.,d.y*4.)+vec2(uTravel*.01,0.));c=mix(c,c*.55+vec3(.0,.03,.06),smoothstep(-.18,-.55,d.y-f*.18));return c;}`,
  palace: `const vec3 MOON=vec3(.17,.36,-.917);
vec3 air(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(1.,.52,.5),vec3(.5,.22,.5),smoothstep(0.,.2,y));c=mix(c,vec3(.09,.06,.25),smoothstep(.15,.7,y));float g;float m=moon(d,MOON,g);c+=vec3(1.,.95,.88)*m*.85+vec3(1.,.7,.65)*g*.7+stars(d,62.)*smoothstep(.12,.45,y);float w=fbm(vec2(d.x*3.+uTime*.008,d.y*11.));return mix(c,vec3(1.,.66,.62),smoothstep(.48,.85,w)*smoothstep(.55,.04,y)*.42);}
vec3 water(vec3 d,vec3 deep,float calm){vec2 p=d.xz/max(-d.y,.012)*1.3;p.y-=uTravel*.22;float far=length(p);float t=uTime*.5;vec2 e=vec2(.12,0.);
  float a=n(p*.9+t)+.5*n(p*2.3-t*1.3);vec2 g=vec2(a-n((p+e)*.9+t)-.5*n((p+e)*2.3-t*1.3),a-n((p+e.yx)*.9+t)-.5*n((p+e.yx)*2.3-t*1.3))*calm/(1.+far*.05);float ring=0.;
  for(int i=0;i<5;i++){vec2 f=p-uDrops[i].xy;float l=length(f),q=uTime-uDrops[i].z;float z=sin((l-q*1.6)*9.)*smoothstep(1.,0.,abs(l-q*1.6))*exp(-q*.8)*step(q,6.);g+=f/max(l,.05)*z*.22;ring+=abs(z);}
  vec3 r=normalize(vec3(d.x+g.x*.55,-d.y+abs(g.y)*.35,d.z+g.y*.5));float f=pow(1.-clamp(-d.y,0.,1.),3.);MD=0.;vec3 c=mix(deep,air(r),.16+.72*f);
  float az=atan(d.x,-d.z)-atan(MOON.x,-MOON.z);float w=.03+.2*smoothstep(0.,-.75,d.y);float lane=exp(-az*az/(w*w));float fine=1./(1.+far*.06);float sp=smoothstep(.5,.78,n(vec2(p.x*3.4,p.y*8.)+vec2(t,t*1.7)))+smoothstep(.62,.86,n(vec2(p.x*8.,p.y*17.)-vec2(t*1.4,t)));c+=vec3(1.,.88,.76)*lane*(.1+mix(.42,sp*.72,fine));c+=vec3(.3,1.,.9)*ring*.32;
  float s=smoothstep(.93,.99,n(p*7.+vec2(t*.6,0.)))*smoothstep(26.,2.,far);c+=vec3(.25,.95,.9)*s*.5;c=mix(c,air(vec3(d.x,.004,d.z)),smoothstep(-.035,.0,d.y)*.8);MD=1.;return c;}
vec3 sky(vec3 d){return d.y>0.?air(d):water(d,vec3(.09,.04,.14),.75);}`,
  happypearl: `vec3 sky(vec3 d){vec2 q=d.xy/max(-d.z,.35);vec2 f=uTouch.xy/max(-uTouch.z,.35);float a=fbm(q*1.1+uTime*.04+uTravel*.006);float b=fbm(q*1.7+a*2.2-uTime*.05);float e=length(q-f)*uPress;float k=b*1.5+a*.6+length(q)*.35+exp(-e*3.)*uPress*.35;
  vec3 c=vec3(.84,.64,.76)+vec3(.09,.09,.1)*cos(6.2831*(k*.8+vec3(0.,.12,.45)));c=mix(c,vec3(1.,.88,.86),pow(smoothstep(.4,.9,b),2.)*.5);c=mix(c,vec3(.27,.17,.36),smoothstep(.35,1.75,length(q))*.85);c*=.86;c+=vec3(1.,.9,.85)*pow(max(1.-length(q-vec2(-.3,.75))*.9,0.),3.)*.3;return c;}`,
  secret: `const vec3 MOON=vec3(.0,.5,-.866);
vec3 air(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.07,.2,.27),vec3(.01,.03,.1),smoothstep(0.,.45,y));c+=stars(d,62.)*smoothstep(.03,.3,y)+stars(d,100.)*.6;for(int i=0;i<3;i++){float k=float(i);float x=d.x*(2.4+k)+k*4.;float a=n(vec2(x+uTime*.09,uTime*.06+k))*.6+n(vec2(x*2.7-uTime*.12,k))*.3;float lo=.06+a*.38+k*.06;float s=smoothstep(lo,lo+.04,y)*exp(-max(y-lo,0.)*(4.2-k*.5));c+=mix(vec3(.15,1.,.72),vec3(.95,.35,.7),smoothstep(lo,lo+.45,y))*s*(.4+.6*n(vec2(x*13.+uTime*.35,k)))*.72;}return c;}
vec3 water(vec3 d,vec3 deep,float calm){vec2 p=d.xz/max(-d.y,.012)*1.3;p.y-=uTravel*.22;float far=length(p);float t=uTime*.5;vec2 e=vec2(.12,0.);
  float a=n(p*.9+t)+.5*n(p*2.3-t*1.3);vec2 g=vec2(a-n((p+e)*.9+t)-.5*n((p+e)*2.3-t*1.3),a-n((p+e.yx)*.9+t)-.5*n((p+e.yx)*2.3-t*1.3))*calm/(1.+far*.05);float ring=0.;
  for(int i=0;i<5;i++){vec2 f=p-uDrops[i].xy;float l=length(f),q=uTime-uDrops[i].z;float z=sin((l-q*1.6)*9.)*smoothstep(1.,0.,abs(l-q*1.6))*exp(-q*.8)*step(q,6.);g+=f/max(l,.05)*z*.22;ring+=abs(z);}
  vec3 r=normalize(vec3(d.x+g.x*.55,-d.y+abs(g.y)*.35,d.z+g.y*.5));float f=pow(1.-clamp(-d.y,0.,1.),3.);MD=0.;vec3 c=mix(deep,air(r),.16+.72*f);
  float az=atan(d.x,-d.z)-atan(MOON.x,-MOON.z);float w=.03+.2*smoothstep(0.,-.75,d.y);float lane=exp(-az*az/(w*w));float fine=1./(1.+far*.06);float sp=smoothstep(.5,.78,n(vec2(p.x*3.4,p.y*8.)+vec2(t,t*1.7)))+smoothstep(.62,.86,n(vec2(p.x*8.,p.y*17.)-vec2(t*1.4,t)));c+=vec3(1.,.88,.76)*lane*(.1+mix(.42,sp*.72,fine));c+=vec3(.3,1.,.9)*ring*.32;
  float s=smoothstep(.93,.99,n(p*7.+vec2(t*.6,0.)))*smoothstep(26.,2.,far);c+=vec3(.25,.95,.9)*s*.5;c=mix(c,air(vec3(d.x,.004,d.z)),smoothstep(-.035,.0,d.y)*.8);MD=1.;return c;}
vec3 sky(vec3 d){return d.y>0.?air(d):water(d,vec3(.01,.05,.08),.5);}`,
};
const FALLING = new Set(['shore', 'island', 'galaxy', 'palace', 'secret', 'thousand']);
let moon: THREE.Texture | undefined;
export function makeSky(kind: string, u: Uniforms) {
  moon ??= new THREE.TextureLoader().load(new URL('../images/moon.webp', import.meta.url).href);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 20, 14), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, transparent: true, uniforms: { uTime, uShow: { value: 0 }, uMoon: { value: moon }, ...u },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;uniform float uTime,uTravel,uBeat,uPress,uDim,uShow;uniform vec3 uTouch;uniform vec3 uDrops[5];varying vec3 vD;${LIB}${SKY[kind] ?? SKY.shore}
      void main(){vec3 d=normalize(vD);float a=uShow;if(a<1.){float e=fbm(d.xy*3.+3.);a=smoothstep(0.,1.,clamp(uShow*1.8-.4+(e-.45)*1.2*(1.-abs(uShow*2.-1.)),0.,1.));if(a<=0.)discard;}
      vec3 c=sky(d);${FALLING.has(kind) ? 'c+=meteor(d);' : ''}c+=vec3(1.,.72,.6)*pow(max(dot(d,uTouch),0.),240.)*uPress*.35;c*=uDim;c+=(h(gl_FragCoord.xy+fract(uTime))-.5)/140.;gl_FragColor=vec4(c,a);}`,
  }));
  mesh.frustumCulled = false; return mesh;
}
