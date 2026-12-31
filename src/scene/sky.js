import * as THREE from 'three';
import { U, SKY, NOISE } from './core.js';

export const BRIGHT = /* glsl */`/* The bright part: ink clusters over printed colour, falling past you. */
vec3 bright(vec3 d){
  vec3 ax=uAxis; vec3 up=abs(ax.y)>.9?vec3(1,0,0):vec3(0,1,0); vec3 sx=normalize(cross(ax,up)), sy=cross(sx,ax);
  float z=dot(d,ax); vec2 q=vec2(dot(d,sx),dot(d,sy)); float r=length(q)/max(1.+z,.05); float a=atan(q.y,q.x);
  float lr=log(max(r,.002)); float T=uRush;
  // colour: slow ribbons wound around the direction of travel
  float w=fbm2(vec2(cos(a),sin(a))*1.7+vec2(lr*.55+T*.35,T*.12)); float w2=fbm2(vec2(cos(a+w*2.),sin(a+w*2.))*2.6-vec2(lr*.9+T*.7,1.3));
  float v=lr*.8+T*.9+w*3.6+a*.49736; float s=fract(v*.32); 
  vec3 c0=vec3(.80,.055,.025),c1=vec3(1.,.36,.03),c2=vec3(1.,.80,.42),c3=vec3(.06,.46,.47),c4=vec3(.012,.10,.17),c5=vec3(.42,.05,.16);
  float k=s*6.; vec3 c=c0; c=mix(c,c1,smoothstep(.85,1.,k)); c=mix(c,c2,smoothstep(1.85,2.,k)); c=mix(c,c3,smoothstep(2.6,2.75,k)); c=mix(c,c4,smoothstep(3.85,4.,k)); c=mix(c,c5,smoothstep(4.8,4.95,k)); c=mix(c,c0,smoothstep(5.6,5.75,k));
  // printed dots
  vec2 g=vec2(a*22./6.2832*6.,lr*19.+T*5.); vec2 gf=fract(g)-.5; float dt=length(gf); float shade=smoothstep(.2,.8,w2); c=mix(c,c*c*.55,smoothstep(.02,-.02,dt-.44*shade)*.8);
  // ink clusters
  float ink=0.; for(int i=0;i<2;i++){ float f=float(i); float sc=7.+f*6.; vec2 p=vec2(a*sc/6.2832*(3.+f),lr*(1.6+f*.8)*1.9+T*(2.2+f*1.6)); vec2 gi=floor(p),ff=fract(p);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); vec2 cell=gi+o; cell.x=mod(cell.x,sc*(3.+f)); vec2 h=h22(cell+f*9.); float fld=fbm2(vec2(cell.x*.23,cell.y*.21+f*5.)); float rad=.95*smoothstep(.47,.74,fld)*(.55+.6*h.x); float dd=length(o+.5+.5*(h-.5)-ff); ink=max(ink,1.-smoothstep(rad-.03,rad+.03,dd)*1.-step(rad,.02)); } }
  c=mix(c,vec3(.004,.010,.016),clamp(ink,0.,1.));
  // where you are going
  float core=exp(-r*13.); c=mix(c,vec3(1.,.88,.62)*1.9,smoothstep(.12,.62,core)); c+=vec3(1.,.42,.12)*exp(-r*7.)*.28;
  float spoke=pow(vn2(vec2(a*14.,T*.6)),4.); c+=vec3(1.,.7,.36)*spoke*exp(-r*5.)*.9*(1.-.85*clamp(ink,0.,1.));
  return c*mix(.80,.42,smoothstep(.7,2.4,r));
}
`;

/* One dome for the whole flight: harbour morning, black space, and the bright part. */
const FRAG = /* glsl */`
uniform float uTime,uSpace,uCross,uRush,uMoonSky; uniform vec3 uAxis; varying vec3 vD;
${NOISE}${SKY}
float craters(vec2 p){ float s=0.; for(int i=0;i<3;i++){ float k=2.2*pow(2.1,float(i)); vec2 g=floor(p*k),f=fract(p*k); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); vec2 r=h22(g+o+float(i)*17.); float d=length(o+r-f)/(.18+.32*r.x); s+=(smoothstep(1.,.86,d)*-.5+smoothstep(.75,.98,d)*smoothstep(1.18,1.,d))*(.6/float(i+1)); } } return s; }
vec3 stars(vec3 d){
  vec3 c=vec3(0.);
  for(int i=0;i<3;i++){ float k=60.+float(i)*55.; vec3 p=d*k; vec3 g=floor(p); vec3 r=h33(g+float(i)*31.); vec3 q=g+.25+.5*r; float dd=length(cross(q,d)); 
    float m=pow(r.x,7.)*1.6+.06; float tw=.8+.2*sin(uTime*(1.+r.y*3.)+r.z*40.); c+=mix(vec3(1.,.78,.55),vec3(.62,.86,1.),r.z)*m*tw*exp(-dd*dd*(90.-float(i)*22.))*step(.93,r.y)*2.0; }
  return c;
}
vec3 night(vec3 d){
  vec3 c=mix(vec3(.004,.013,.019),vec3(.002,.005,.009),smoothstep(-.3,.6,d.y));
  float b=exp(-pow(dot(d,normalize(vec3(.42,.72,-.32))),2.)*9.); float n=fbm3(d*3.1+4.); float n2=fbm3(d*7.+n*2.);
  c+=b*n*n*mix(vec3(.02,.085,.095),vec3(.16,.055,.035),smoothstep(.35,.65,n2))*.9;
  return c+stars(d)*(1.+b*.8)*smoothstep(.45,1.,uSpace);
}
${BRIGHT}void main(){
  vec3 d=normalize(vD); vec3 col=vec3(0.);
  if(uCross<.999){
    if(uSpace<.999){ col=skyDay(d);
      float ci=fbm2(d.xz/(d.y+.12)*vec2(1.1,3.4)+uTime*.004); col=mix(col,vec3(.92,.87,.76),smoothstep(.50,.86,ci)*smoothstep(.05,.3,d.y)*.34);
      // the Moon, out early
      if(uMoonSky>0.){ vec3 md=normalize(vec3(.015,.235,-.97)); vec3 mx=normalize(cross(md,vec3(0,1,0))),my=cross(mx,md); vec2 p=vec2(dot(d,mx),dot(d,my))/.122; float r=length(p);
        if(dot(d,md)>0.&&r<1.05){ float nz=sqrt(max(1.-r*r,0.)); vec3 n=vec3(p,nz); float li=smoothstep(-.35,.75,dot(n,normalize(vec3(-.75,.32,.42)))); vec2 sp=p/(1.+nz*.7)*1.5; float mar=smoothstep(.42,.62,fbm2(sp*1.9+7.3)); float cr=craters(sp+3.);
          vec3 mc=mix(vec3(.90,.87,.78),vec3(.42,.56,.58),mar*.8)+cr*.10; float al=smoothstep(1.,.985,r)*li*.80*uMoonSky; col=mix(col,mc,al); } }
    }
    if(uSpace>.001){ vec3 st=mix(vec3(.26,.50,.55),vec3(.012,.075,.115),smoothstep(-.06,.34,d.y)); col=mix(col,st,smoothstep(0.,.55,uSpace)); col=mix(col,night(d),smoothstep(.55,1.,uSpace)); }
  }
  if(uCross>.001){ vec3 b=bright(d); float z=dot(d,uAxis); float th=mix(1.25,-1.05,uCross); float e=smoothstep(th-.02,th+.16,z+.10*sin(atan(d.y,d.x)*9.+uTime)); col=mix(col,b,e); }
  gl_FragColor=vec4(col,1.);
}`;

export function buildSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { uTime: U.time, uSpace: U.space, uCross: U.cross, uRush: U.rush, uAxis: U.axis, uMoonSky: U.moonSky },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position*10.,1.); gl_Position=p.xyww; }', fragmentShader: FRAG,
  }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

/* Reflections for chrome and enamel: small painted rooms, one per part of the flight. */
export function buildEnvs(renderer) {
  const pm = new THREE.PMREMGenerator(renderer), out = {};
  const mk = (frag) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vD; ${NOISE}${SKY} float card(vec3 d,vec3 c,float a,float b){ return smoothstep(a,b,dot(d,normalize(c))); } void main(){ vec3 d=normalize(vD); vec3 col; ${frag} gl_FragColor=vec4(col,1.); }` }))); const r = pm.fromScene(s, 0.012, 0.1, 100).texture; return r; };
  const day = `col=skyDay(d); float land=smoothstep(.10,.0,d.y+.05*vn2(vec2(atan(d.x,d.z)*14.,1.))-.02); col=mix(col,vec3(.10,.22,.24),land*.75*step(0.,d.y)); if(d.y<0.){ col=mix(vec3(.30,.38,.36),vec3(.07,.19,.21),smoothstep(0.,-.5,d.y)); } col+=vec3(1.,.86,.62)*card(d,AL_SUN,.93,.985)*14.;`;
  out.day = mk(day);
  out.high = mk(`vec3 a; {${day} a=col;} col=a*mix(vec3(.8),vec3(.12,.2,.28),smoothstep(-.05,.5,d.y)); if(d.y<0.) col=mix(vec3(.85,.80,.72),vec3(.55,.62,.62),-d.y);`);
  out.orbit = mk(`col=vec3(.006,.012,.018); col+=vec3(1.,.90,.74)*card(d,AL_SUN,.90,.975)*6.; float e=smoothstep(-.18,-.42,d.y); col+=vec3(.10,.40,.46)*e*.6+vec3(.5,.62,.6)*e*fbm3(d*6.)*.4; col+=vec3(.35,.8,.9)*exp(-pow((d.y+.2)*16.,2.))*.7; col+=vec3(.9,.5,.3)*card(d,vec3(.8,.1,.5),.86,.97)*1.2; col+=vec3(.5,.7,.75)*card(d,vec3(.2,.6,.8),.9,.99)*.9;`);
  out.bright = mk(`float a=atan(d.y,d.x); float s=fract(a*.9+d.z*2.+fbm3(d*3.)*1.6); col=mix(vec3(.9,.07,.03),vec3(1.,.42,.05),smoothstep(.2,.25,s)); col=mix(col,vec3(1.,.82,.48),smoothstep(.45,.5,s)); col=mix(col,vec3(.05,.45,.46),smoothstep(.62,.66,s)); col=mix(col,vec3(.01,.05,.09),smoothstep(.82,.86,s)); col*=1.6; col+=vec3(1.,.8,.5)*card(d,vec3(0,0,-1),.8,.98)*8.;`);
  out.moon = mk(`col=vec3(.004,.008,.012); if(d.y<0.02) col=vec3(.42,.39,.35)*(.5+.5*smoothstep(-.8,0.,d.y)); col+=vec3(1.,.92,.78)*card(d,vec3(-.78,.36,.42),.92,.98)*7.; col+=vec3(.25,.65,.75)*card(d,vec3(.1,.55,-.8),.95,.985)*3.; col+=vec3(.4,.5,.52)*card(d,vec3(.7,.5,.6),.86,.98)*.7;`);
  pm.dispose(); return out;
}
