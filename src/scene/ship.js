import * as THREE from 'three';
import { C, U, NOISE, Kit, kitMat, lathe, cyl, ball, dome, torus, box, sstep } from './core.js';

/* The ship. Local origin is the middle of the hull; the fins touch down at y = -24. */

const PROFILE = [[1.7, 5.2], [2.7, 6.4], [3.7, 9.5], [4.35, 14], [4.62, 20], [4.55, 26], [4.05, 32], [3.1, 37.2], [1.95, 41.5], [0.85, 45], [0.22, 47.6]];
const curve = new THREE.SplineCurve(PROFILE.map(([r, y]) => new THREE.Vector2(r, y)));
const PTS = curve.getPoints(150);
export const hullR = (y) => { for (let i = 1; i < PTS.length; i++) if (PTS[i].y >= y) { const a = PTS[i - 1], b = PTS[i]; return a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y)); } return 0.2; };

/* Decks, top to bottom: floor height of each */
export const DECKS = { lounge: 30.2, dining: 24.6, cabins: 19.0, hold: 13.4, engine: 7.6 };

const CUT = /* glsl */`
uniform float uOpen; varying vec3 vObj;
float cutEdge(vec3 p){           // >0 keeps the hull, <0 is cut away
  float a=abs(atan(p.x,p.z)); float f=1.-pow(abs((p.y-21.8)/14.9),7.);
  return a - uOpen*1.32*pow(max(f,0.),.143) + (f<=0.?1.:0.);
}`;

function liveryTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 160;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 160); g.fillStyle = '#fff';
  g.font = '600 118px "Science Gothic"'; g.fontStretch = 'expanded'; g.letterSpacing = '10px'; g.textBaseline = 'middle'; g.textAlign = 'center';
  const s = 'ATLANTIC & LUNAR', w = g.measureText(s).width; g.save(); g.translate(1024, 86); g.scale(1960 / w, 1); g.fillText(s, 0, 0); g.restore();
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; return t;
}

function hullMaterial(open) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.32, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.08 });
  const tex = { value: liveryTexture() };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uOpen = open; s.uniforms.uTex = tex; s.uniforms.uTime = U.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CUT}
      uniform sampler2D uTex; uniform float uTime; float pMetal, pRough; vec3 pGlow;
      float ln(float d,float w){ float a=fwidth(d); return 1.-smoothstep(w-a,w+a,abs(d)); }
      float under(float d){ float a=fwidth(d)+1e-4; return 1.-smoothstep(-a,a,d); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float cE=cutEdge(vObj); if(uOpen>.002 && cE<0.) discard;`)
      .replace('#include <color_fragment>', `
      float a=atan(vObj.x,vObj.z), y=vObj.y, R=length(vObj.xz);
      vec3 ivory=vec3(.90,.83,.70), red=vec3(.76,.075,.035), teal=vec3(.035,.24,.27), chrome=vec3(.80,.83,.84), gold=vec3(.88,.42,.04);
      vec3 col=ivory; pMetal=0.; pRough=.34; pGlow=vec3(0.);
      // painted scallops running up from the fins
      float sc=15.2+4.6*pow(abs(cos(a*2.+.7854)),.85)-3.2;
      float inPaint=under(y-sc); col=mix(col,red,inPaint);
      float pin=ln(y-sc-.62,.13); col=mix(col,teal,pin);
      // chrome skirt and nose
      float skirt=under(y-8.6); col=mix(col,chrome,skirt); pMetal=skirt; pRough=mix(pRough,.16,skirt);
      col=mix(col,gold,ln(y-8.9,.16)*(1.-skirt));
      float nose=1.-under(y-38.2); col=mix(col,red,nose);
      float tip=1.-under(y-43.4); col=mix(col,chrome,tip); pMetal=max(pMetal,tip); pRough=mix(pRough,.1,tip);
      col=mix(col,gold,ln(y-43.3,.14)); col=mix(col,ivory,ln(y-37.95,.18));
      // plate seams
      float seam=ln(abs(fract(y/2.8)-.5)*2.8,.022)+ln(abs(fract(a*12./6.2832+.5)-.5)*R*.52,.018);
      col*=1.-.22*clamp(seam,0.,1.);
      // observation gallery: one ring of tall glass
      float gy=abs(y-33.3)-1.35; float ga=(abs(fract(a*18./6.2832)-.5)-.40)*R*.349;
      float gl=under(max(gy,ga)); float fr=under(abs(y-33.3)-1.62)*(1.-gl);
      col=mix(col,chrome,fr); pMetal=max(pMetal,fr); pRough=mix(pRough,.18,fr);
      // portholes on the passenger decks, clear of the lettering
      float hole=0., rim=0.;
      for(int i=0;i<2;i++){ float hy=i==0?27.4:21.9; float seg=6.2832/14.; float la=(mod(a+seg*.5,seg)-seg*.5)*R; float d=length(vec2(la,y-hy));
        float ok=step(.42,abs(a)); hole=max(hole,under(d-.46)*ok); rim=max(rim,under(d-.66)*ok); }
      rim*=1.-hole; col=mix(col,chrome,rim); pMetal=max(pMetal,rim); pRough=mix(pRough,.15,rim);
      float glass=max(gl,hole); col=mix(col,vec3(.03,.10,.12),glass); pRough=mix(pRough,.05,glass); pGlow=vec3(1.,.66,.30)*glass*.55;
      // the name, reading down the hull
      vec2 tuv=vec2((30.6-y)/15.2, .5-a*R/1.3*.5); // 15.2 long
      if(tuv.x>0.&&tuv.x<1.&&tuv.y>0.&&tuv.y<1.){ float tx=texture2D(uTex,vec2(tuv.x,1.-tuv.y)).r; col=mix(col,mix(teal,ivory,inPaint),tx); }
      // the painted lip of the cutaway
      if(uOpen>.002){ float lip=1.-smoothstep(.045,.055,cE*R*.25); col=mix(col,red*1.2,lip); pMetal*=1.-lip; pGlow*=1.-lip; pGlow+=red*.25*lip; }
      diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=pRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=pMetal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=pGlow;');
  };
  return mat;
}

function linerMaterial(open) {
  const mat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.75, side: THREE.BackSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uOpen = open;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CUT}\nfloat gW;`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(uOpen<.002||cutEdge(vObj)<0.) discard;')
      .replace('#include <color_fragment>', `
      float a=atan(vObj.x,vObj.z), y=vObj.y, R=length(vObj.xz); gW=0.;
      vec3 c; float rib=smoothstep(.40,.44,abs(fract(a*20./6.2832)-.5));
      if(y>${DECKS.lounge.toFixed(1)}) { c=vec3(.045,.23,.26); float w=step(abs(y-33.3),1.3)*step(abs(fract(a*18./6.2832)-.5),.40); gW=w; c=mix(c*(1.-.3*rib),vec3(.01,.03,.05),w); }
      else if(y>${DECKS.dining.toFixed(1)}) { c=vec3(.80,.50,.20); c*=1.-.12*rib; }
      else if(y>${DECKS.cabins.toFixed(1)}) { c=vec3(.20,.42,.42); c=mix(c,vec3(.80,.72,.56),step(${(DECKS.cabins + 2.2).toFixed(1)},y)); }
      else if(y>${DECKS.hold.toFixed(1)}) { c=mix(vec3(.62,.60,.52),vec3(.50,.47,.40),step(.5,fract(y*1.4))); }
      else { c=vec3(.70,.16,.06)*(1.-.25*rib); }
      if(y<${DECKS.lounge.toFixed(1)}){ float hy=y>24.6?27.4:21.9; float seg=6.2832/14.; float la=(mod(a+seg*.5,seg)-seg*.5)*R; float d=length(vec2(la,y-hy)); if(y>19.){ c=mix(c,vec3(.9,.86,.74),step(d,.68)); c=mix(c,vec3(.008,.02,.04),step(d,.48)); } }
      diffuseColor.rgb=c;`);
  };
  return mat;
}

/* ---------- People, small and well dressed ---------- */
export function person(k, x, y, z, ry, { top = C.red, legs = C.deep, skin = '#c98d63', hair = '#2a1a14', sit = false, s = 1 } = {}) {
  k.push(x, y, z, ry, s);
  const b = sit ? -0.42 : 0;
  if (sit) { k.add(cyl(0.13, 0.12, 0.62, 10), { c: legs, r: 0.8 }, -0.13, 0.52, 0.28, Math.PI / 2); k.add(cyl(0.13, 0.12, 0.62, 10), { c: legs, r: 0.8 }, 0.13, 0.52, 0.28, Math.PI / 2); k.add(cyl(0.1, 0.09, 0.52, 10), { c: legs, r: 0.8 }, -0.13, 0.26, 0.58); k.add(cyl(0.1, 0.09, 0.52, 10), { c: legs, r: 0.8 }, 0.13, 0.26, 0.58); }
  else { k.add(cyl(0.13, 0.09, 0.9, 10), { c: legs, r: 0.8 }, -0.12, 0.45, 0); k.add(cyl(0.13, 0.09, 0.9, 10), { c: legs, r: 0.8 }, 0.12, 0.45, 0); }
  k.add(lathe([[0.17, 0], [0.24, 0.12], [0.25, 0.4], [0.3, 0.68], [0.16, 0.82], [0.08, 0.86]], 14, 10), { c: top, r: 0.75 }, 0, 0.84 + b, 0, 0, 0, 0, 1, 1, 0.72);
  k.add(cyl(0.075, 0.06, 0.66, 8), { c: top, r: 0.75 }, -0.33, 1.3 + b, 0.06, sit ? -0.7 : -0.1, 0, -0.16);
  k.add(cyl(0.075, 0.06, 0.66, 8), { c: top, r: 0.75 }, 0.33, 1.3 + b, 0.06, sit ? -0.9 : -0.25, 0, 0.16);
  k.add(ball(0.19, 16, 12), { c: skin, r: 0.6 }, 0, 1.9 + b, 0, 0, 0, 0, 0.92, 1.1, 0.96);
  k.add(ball(0.205, 16, 10), { c: hair, r: 0.7 }, 0, 1.955 + b, -0.035, -0.35, 0, 0, 0.98, 0.98, 0.98);
  k.pop();
}

const tulip = (k, x, y, z, ry, c) => { k.push(x, y, z, ry); k.add(lathe([[0.36, 0], [0.33, 0.04], [0.06, 0.12], [0.05, 0.42], [0.2, 0.46]], 18, 14), { c: C.cream, r: 0.3 }); k.add(new THREE.SphereGeometry(0.46, 20, 12, 0.15 * Math.PI, 1.7 * Math.PI, 0.42 * Math.PI, 0.5 * Math.PI), { c, r: 0.8 }, 0, 0.86, 0, 0, Math.PI * 0.5 - 0.0, 0, 1, 1, 1); k.add(cyl(0.38, 0.34, 0.12, 20), { c, r: 0.85 }, 0, 0.5, 0); k.pop(); };
const table = (k, x, y, z, r, c = C.cream) => { k.add(lathe([[r * 0.6, 0], [r * 0.55, 0.04], [0.06, 0.12], [0.06, 0.7], [r * 0.5, 0.76], [r, 0.78], [r, 0.84], [0, 0.84]], 28), { c, r: 0.25 }, x, y, z); };
const globe = (k, x, y, z, r, drop, c = '#ffcf80') => { k.add(cyl(0.02, 0.02, drop, 6), { c: C.chrome, m: 1, r: 0.2 }, x, y + drop / 2, z); k.add(ball(r, 20, 14), { c, e: 1.5, r: 0.5 }, x, y, z); };

/* ---------- Everything you see when the hull opens ---------- */
function interior() {
  const k = new Kit(), S = kitMat({ side: THREE.DoubleSide });
  const D = DECKS;
  for (const [n, y] of Object.entries(D)) {
    const r = hullR(y) - 0.12;
    k.add(cyl(r, r, 0.34, 64), { c: n === 'engine' ? C.steel : C.ivory, r: 0.5 }, 0, y - 0.17, 0);
    k.add(torus(r - 0.02, 0.17, 8, 72), { c: C.chrome, m: 1, r: 0.16 }, 0, y - 0.17, 0, Math.PI / 2);
    const cl = { lounge: '#0f4a50', dining: '#b8452c', cabins: '#e9c987', hold: '#8d9a94', engine: '#33464a' }[n];
    k.add(cyl(r - 0.25, r - 0.25, 0.05, 64), { c: cl, r: 0.9 }, 0, y + 0.02, 0);
  }
  k.add(cyl(hullR(36.1) - 0.1, hullR(36.1) - 0.1, 0.3, 48), { c: C.ivory }, 0, 36.2, 0);
  // elevator tube through every floor
  k.add(cyl(0.72, 0.72, 28, 32, true), { c: C.chrome, m: 0.9, r: 0.22 }, 0, 22.2, -2.6);
  for (const y of Object.values(D)) { k.add(box(0.95, 2.3, 0.06), { c: C.marigold, r: 0.4, e: 0.12 }, 0, y + 1.2, -1.87); k.add(box(0.03, 2.3, 0.08), { c: C.deep }, 0, y + 1.2, -1.86); }

  /* The lounge */
  let y = D.lounge;
  k.add(torus(2.75, 0.34, 12, 40, 1.9), { c: C.red, r: 0.85 }, 0, y + 0.5, 0, Math.PI / 2, 0, Math.PI + 0.72 + 0.0);
  k.add(torus(3.0, 0.3, 12, 40, 1.9), { c: C.red, r: 0.85 }, 0, y + 0.98, 0, Math.PI / 2, 0, Math.PI + 0.72, 1, 1, 2);
  table(k, -1.75, y, 0.35, 0.62); tulip(k, -2.5, y, 0.95, 2.3, C.marigold); tulip(k, -1.0, y, 1.15, -2.6, C.marigold);
  k.add(cyl(0.06, 0.05, 0.22, 10), { c: '#ff9a4a', e: 0.8 }, -1.9, y + 0.95, 0.4); k.add(cyl(0.06, 0.05, 0.22, 10), { c: '#7fd6d0', e: 0.5 }, -1.55, y + 0.95, 0.2);
  // bar
  k.add(new THREE.CylinderGeometry(1.25, 1.1, 1.05, 32, 1, false, -0.9, 1.9), { c: C.ivory, r: 0.35 }, 2.05, y + 0.53, -1.0); k.add(new THREE.CylinderGeometry(1.42, 1.42, 0.08, 32, 1, false, -0.95, 2.0), { c: C.chrome, m: 1, r: 0.15 }, 2.05, y + 1.09, -1.0);
  ['#e4452a', '#f2a62c', '#5fb6b0', '#f8d684', '#7b8a4e'].forEach((c, i) => k.add(lathe([[0.09, 0], [0.1, 0.3], [0.035, 0.42], [0.035, 0.6]], 12, 8), { c, r: 0.15, e: 0.35 }, 1.45 + i * 0.27, y + 1.12, 0.1 - Math.abs(i - 2) * 0.12));
  [-1.7, 0, 1.7].forEach((x, i) => globe(k, x, y + 4.1 - (i % 2) * 0.35, 0.3, 0.27 + (i % 2) * 0.08, 1.7));
  person(k, -2.5, y, 0.95, 1.4, { top: '#2f8288', legs: C.ivory, sit: true, hair: '#7a3b1c' }); person(k, 0.55, y, -1.0, 0.25, { top: C.marigold, legs: C.plum, skin: '#8a5636' });

  /* The dining room */
  y = D.dining;
  [[-2.3, 0.9], [0, 1.7], [2.3, 0.9]].forEach(([x, z], i) => {
    table(k, x, y, z, 0.72, C.cream); globe(k, x, y + 3.35, z, 0.3, 1.9, '#ffc877');
    k.add(cyl(0.24, 0.3, 0.05, 18), { c: '#fff', r: 0.2 }, x - 0.28, y + 0.87, z + 0.15); k.add(cyl(0.24, 0.3, 0.05, 18), { c: '#fff', r: 0.2 }, x + 0.28, y + 0.87, z + 0.15); k.add(ball(0.1, 12, 8), { c: [C.red, C.olive, C.marigold][i], r: 0.4 }, x, y + 0.95, z);
    tulip(k, x - 1.02, y, z - 0.05, 1.57, C.teal); tulip(k, x + 1.02, y, z - 0.05, -1.57, C.teal);
  });
  person(k, -3.32, y, 0.85, 1.57, { top: C.butter, legs: C.teal, sit: true, hair: '#1b1b22', skin: '#e0ab86' }); person(k, 1.02, y, 1.65, -1.57, { top: C.ivory, legs: C.red, sit: true, skin: '#6e452c' }); person(k, -1.02, y, 1.65, 1.57, { top: C.plum, legs: C.deep, sit: true, hair: '#c7773a' }); person(k, 3.32, y, 0.85, -1.57, { top: C.teal, legs: C.ink, sit: true, hair: '#d9d3c6' });

  /* The cabins: two storeys of berths */
  y = D.cabins;
  for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) {
    const by = y + 0.35 + i * 2.25;
    k.add(box(2.6, 0.22, 1.35), { c: C.ivory, r: 0.5 }, sx * 2.35, by, -0.35); k.add(box(2.45, 0.24, 1.2), { c: i ? C.coral : C.teal, r: 0.95 }, sx * 2.35, by + 0.22, -0.35);
    k.add(new THREE.CapsuleGeometry(0.17, 0.62, 6, 12), { c: C.cream, r: 0.95 }, sx * 3.25, by + 0.44, -0.35, Math.PI / 2);
    k.add(cyl(0.035, 0.035, 2.6, 8), { c: C.chrome, m: 1, r: 0.2 }, sx * 2.35, by + 1.75, 0.4, 0, 0, Math.PI / 2);
    for (let j = 0; j < 7; j++) k.add(cyl(0.085, 0.1, 1.5, 8), { c: i ? C.marigold : C.red, r: 0.95 }, sx * (1.12 + j * 0.13), by + 1.0, 0.4 + (j % 2) * 0.05);
    k.add(ball(0.13, 14, 10), { c: '#ffd48a', e: 2.6 }, sx * 3.35, by + 1.35, -0.75);
  }
  k.add(cyl(0.04, 0.04, 4.6, 8), { c: C.chrome, m: 1, r: 0.2 }, -0.42, y + 2.3, 0.6); k.add(cyl(0.04, 0.04, 4.6, 8), { c: C.chrome, m: 1, r: 0.2 }, 0.42, y + 2.3, 0.6); for (let i = 0; i < 9; i++) k.add(cyl(0.03, 0.03, 0.84, 6), { c: C.chrome, m: 1, r: 0.2 }, 0, y + 0.4 + i * 0.48, 0.6, 0, 0, Math.PI / 2);
  k.add(new THREE.CapsuleGeometry(0.2, 1.0, 6, 14), { c: '#6d3b2c', r: 0.9 }, 2.2, y + 3.02, -0.35, 0, 0, Math.PI / 2); k.add(ball(0.18, 14, 10), { c: '#d49a72' }, 3.12, y + 3.18, -0.35);
  person(k, -1.05, y, 1.5, 0.5, { top: '#e9a8a0', legs: '#e9a8a0', hair: '#e0c070', skin: '#e3b190' });

  /* The hold: somebody brought the car */
  y = D.hold;
  k.push(0.1, y + 0.62, 0.75, 1.32, 0.72); carParts(k, C.marigold); k.pop();
  [[-3.0, 0, 0.2, 0.9, C.red], [-3.05, 0.9, 0.2, 0.7, C.teal], [-2.5, 0, 1.55, 0.6, C.ivory], [3.0, 0, -0.9, 1.0, C.teal], [3.05, 1.0, -0.9, 0.75, C.butter], [3.2, 0, 0.6, 0.62, C.coral]].forEach(([x, h, z, s, c]) => { k.add(box(s * 1.2, s, s * 0.8), { c, r: 0.6 }, x, y + h + s / 2, z); k.add(box(s * 0.1, s * 1.02, s * 0.83), { c: C.chrome, m: 1, r: 0.25 }, x - s * 0.3, y + h + s / 2, z); k.add(box(s * 0.1, s * 1.02, s * 0.83), { c: C.chrome, m: 1, r: 0.25 }, x + s * 0.3, y + h + s / 2, z); });
  k.add(box(5.5, 0.12, 0.5), { c: '#fff1cf', e: 1.8 }, 0, y + 4.95, 0.3);
  person(k, 2.35, y, 1.75, -1.1, { top: C.teal, legs: C.teal, hair: C.red, skin: '#d8a27c' });

  /* The engine room */
  y = D.engine;
  k.add(lathe([[0.9, 0], [1.25, 0.3], [0.7, 1.0], [0.62, 1.2]], 32, 16), { c: C.chrome, m: 1, r: 0.18 }, 0, y, 0.1); k.add(lathe([[0.62, 0], [0.7, 0.2], [1.25, 0.9], [0.9, 1.3]], 32, 16), { c: C.chrome, m: 1, r: 0.18 }, 0, y + 4.0, 0.1);
  [[-2.5, C.teal], [-1.95, C.marigold], [2.0, C.teal], [2.55, C.red]].forEach(([x, c], i) => { k.add(cyl(0.16, 0.16, 4.9, 14), { c, r: 0.35 }, x, y + 2.6, -0.6 + (i % 2) * 0.2); k.add(torus(0.2, 0.06, 8, 18), { c: C.chrome, m: 1, r: 0.2 }, x, y + 1.6 + i * 0.4, -0.6 + (i % 2) * 0.2, Math.PI / 2); });
  k.add(torus(0.42, 0.06, 10, 28), { c: C.red, r: 0.3 }, -2.2, y + 2.1, -0.25); k.add(box(1.3, 1.15, 0.5), { c: C.ivory, r: 0.4 }, 2.15, y + 0.6, 0.75, 0, -0.35); k.add(box(1.3, 0.5, 0.08), { c: C.deep, r: 0.4 }, 2.1, y + 1.35, 0.78, -0.6, -0.35);
  for (let i = 0; i < 8; i++) k.add(ball(0.055, 8, 6), { c: [C.red, C.marigold, '#7fe0d6', C.butter][i % 4], e: 2.2 }, 1.68 + (i % 4) * 0.26, y + 1.42 - Math.floor(i / 4) * 0.14, 0.98 - (i % 4) * -0.09 + Math.floor(i / 4) * 0.1);
  person(k, -1.7, y, 1.35, 0.9, { top: C.marigold, legs: C.marigold, hair: '#3a3a40', skin: '#b07a52' });
  return k.mesh(S);
}

/* ---------- Bubble car, also used by every car in the city ---------- */
export function carParts(k, c) {
  const body = lathe([[0.02, -3.1], [0.75, -2.9], [1.15, -1.8], [1.25, 0], [1.1, 1.6], [0.7, 2.7], [0.02, 3.05]], 24, 26);
  k.add(body, { c, r: 0.22, m: 0.05 }, 0, 0, 0, Math.PI / 2, 0, 0, 1.18, 1, 0.42);
  k.add(torus(1.0, 0.1, 8, 40), { c: C.chrome, m: 1, r: 0.12 }, 0, -0.03, 0, Math.PI / 2, 0, 0, 1.44, 3.0, 1);
  k.add(new THREE.SphereGeometry(0.92, 24, 12, 0, 6.2832, 0, 1.65), { c: '#8fd0d2', m: 0.6, r: 0.04 }, 0, 0.28, -0.15, 0, 0, 0, 0.98, 0.98, 1.45);
  k.add(torus(0.92, 0.05, 6, 32), { c: C.chrome, m: 1, r: 0.12 }, 0, 0.33, -0.15, Math.PI / 2, 0, 0, 1.0, 1.47, 1);
  const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.quadraticCurveTo(1.4, 0.15, 2.3, 1.15); fin.lineTo(2.45, 1.1); fin.quadraticCurveTo(2.1, 0.3, 2.2, -0.15); fin.lineTo(0, -0.1);
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.1, bevelEnabled: false });
  k.add(fg, { c, r: 0.22 }, 1.05, 0.1, 0.35, 0, -Math.PI / 2, 0, 1); k.add(fg, { c, r: 0.22 }, -0.95, 0.1, 0.35, 0, -Math.PI / 2, 0, 1);
  for (const s of [-1, 1]) { k.add(lathe([[0.22, 0], [0.3, 0.2], [0.18, 0.8], [0.02, 1.3]], 14, 10), { c: C.chrome, m: 1, r: 0.14 }, s * 1.0, 0.12, 2.35, Math.PI / 2 * -1); k.add(ball(0.21, 12, 8), { c: '#ff5a2a', e: 2.4 }, s * 1.0, 0.12, 2.45); k.add(ball(0.19, 12, 8), { c: '#fff0c4', e: 2.2 }, s * 0.62, 0.02, -2.78); }
  k.add(cyl(0.75, 0.55, 0.14, 24), { c: '#9ff0ea', e: 1.6 }, 0, -0.5, 0, 0, 0, 0, 1, 1, 2.6);
}

/* ---------- Walter ---------- */
function steward() {
  const k = new Kit();
  k.add(lathe([[0.3, 0], [0.34, 0.1], [0.26, 0.22]], 24, 8), { c: C.deep, r: 0.4 }); k.add(lathe([[0.24, 0.2], [0.42, 0.5], [0.5, 0.95], [0.4, 1.32], [0.14, 1.44]], 28, 20), { c: C.cream, r: 0.25 });
  k.add(torus(0.47, 0.035, 8, 36), { c: C.red, r: 0.3 }, 0, 0.82, 0, Math.PI / 2); k.add(cyl(0.09, 0.09, 0.14, 14), { c: C.chrome, m: 1, r: 0.2 }, 0, 1.48, 0);
  k.add(ball(0.36, 28, 18), { c: C.cream, r: 0.25 }, 0, 1.76, 0, 0, 0, 0, 1.12, 0.82, 1); k.add(ball(0.33, 28, 18), { c: '#06181d', r: 0.06 }, 0, 1.76, 0.09, 0, 0, 0, 1.0, 0.6, 0.95);
  k.add(ball(0.05, 12, 8), { c: '#ffc04a', e: 4 }, -0.13, 1.78, 0.385); k.add(ball(0.05, 12, 8), { c: '#ffc04a', e: 4 }, 0.13, 1.78, 0.385);
  k.add(cyl(0.015, 0.015, 0.36, 6), { c: C.chrome, m: 1, r: 0.2 }, 0, 2.2, 0); k.add(ball(0.06, 12, 8), { c: C.red, e: 1.2 }, 0, 2.4, 0);
  k.add(cyl(0.05, 0.05, 0.62, 8), { c: C.chrome, m: 1, r: 0.2 }, 0.5, 1.12, 0.22, 1.1, 0, -0.35); k.add(cyl(0.05, 0.05, 0.55, 8), { c: C.chrome, m: 1, r: 0.2 }, -0.52, 0.98, 0, 0, 0, -0.35);
  k.add(cyl(0.4, 0.36, 0.04, 28), { c: C.chrome, m: 1, r: 0.12 }, 0.6, 1.3, 0.52); [[0.45, C.red], [0.62, C.marigold], [0.76, '#7fd6d0']].forEach(([x, c], i) => k.add(lathe([[0.05, 0], [0.012, 0.03], [0.012, 0.12], [0.085, 0.24]], 12), { c, e: 0.7, r: 0.1 }, x, 1.32, 0.48 + (i % 2) * 0.12));
  return k.mesh();
}

export function buildShip() {
  const ship = new THREE.Group(), body = new THREE.Group(); body.position.y = -24; ship.add(body);
  const open = { value: 0 };
  const geo = new THREE.LatheGeometry(PTS.map((p) => new THREE.Vector2(p.x, p.y)), 128);
  const hull = new THREE.Mesh(geo, hullMaterial(open)); hull.castShadow = hull.receiveShadow = true; body.add(hull);
  const liner = new THREE.Mesh(new THREE.LatheGeometry(PTS.filter((p) => p.y < 37.5).map((p) => new THREE.Vector2(Math.max(p.x - 0.14, 0.1), p.y)), 96), linerMaterial(open)); body.add(liner);
  const inside = interior(); body.add(inside);
  const walter = steward(); body.add(walter);

  /* Reactor: rings that turn around a warm heart */
  const core = new THREE.Group(); core.position.set(0, DECKS.engine + 2.6, 0.1); body.add(core);
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, 0.9) })); core.add(heart);
  const rings = [1.0, 1.28, 1.55].map((r, i) => { const k = new Kit(); k.add(torus(r, 0.055, 10, 64), { c: [C.chrome, C.marigold, C.chrome][i], m: 1, r: 0.15 }); k.add(ball(0.13, 14, 10), { c: '#9ff0ea', e: 3 }, r, 0, 0); const m = k.mesh(); core.add(m); return m; });

  /* Trim that lives outside the cut */
  const k = new Kit();
  k.add(cyl(0.05, 0.09, 6, 12), { c: C.chrome, m: 1, r: 0.12 }, 0, 50, 0); [48.4, 49.6, 50.6].forEach((y, i) => k.add(torus(0.62 - i * 0.16, 0.06, 8, 32), { c: C.chrome, m: 1, r: 0.12 }, 0, y, 0, Math.PI / 2)); k.add(ball(0.22, 16, 12), { c: C.red, e: 1.4 }, 0, 53.1, 0);
  k.add(lathe([[1.5, 6.2], [1.75, 5.4], [2.3, 4.0], [3.0, 2.7]], 48, 20), { c: C.chrome, m: 1, r: 0.2 }); k.add(torus(3.0, 0.14, 10, 64), { c: C.marigold, m: 1, r: 0.2 }, 0, 2.7, 0, Math.PI / 2);
  /* Four swept fins, each ending in a pod that is also a foot */
  const f = new THREE.Shape(); f.moveTo(1.16, 21.6); f.bezierCurveTo(2.2, 18.6, 5.7, 13.6, 7.6, 7.2); f.bezierCurveTo(8.25, 4.9, 8.3, 3.2, 8.2, 1.5); f.lineTo(7.2, 1.5); f.bezierCurveTo(6.8, 4.6, 5.2, 7.2, 2.4, 7.5); f.lineTo(hullR(7.7) - 3.4, 7.7); for (let y = 9; y < 21.5; y += 1.25) f.lineTo(hullR(y) - 3.4, y);
  const fg = new THREE.ExtrudeGeometry(f, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.17, bevelSize: 0.2, bevelSegments: 4, curveSegments: 28 }); fg.translate(0, 0, -0.12);
  const edge = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.25, 21.3], [2.15, 18.3], [4.3, 14.7], [6.4, 10.7], [7.75, 7.2], [8.3, 3.8]].map(([x, y]) => new THREE.Vector3(x + 0.12, y + 0.1, 0))), 40, 0.17, 10);
  const front = new Kit(), rear = k;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, k = Math.sin(a) < 0 ? front : rear; k.push(Math.cos(a) * 3.3, 0, -Math.sin(a) * 3.3, a);
    k.add(fg, { c: C.red, r: 0.24 }); k.add(edge, { c: C.chrome, m: 1, r: 0.12 });
    k.add(lathe([[0.05, 9.4], [0.34, 8.0], [0.62, 5.8], [0.66, 3.4], [0.5, 1.5], [0.5, 0.75], [1.0, 0.12], [1.02, 0]], 28, 40), { c: C.ivory, r: 0.28 }, 7.9, 0, 0); k.add(cyl(0.68, 0.68, 0.5, 28), { c: C.marigold, r: 0.3 }, 7.9, 4.4, 0); k.add(lathe([[0.36, 8.0], [0.2, 8.9], [0.02, 9.9]], 20, 10), { c: C.chrome, m: 1, r: 0.12 }, 7.9, 0, 0);
    k.pop();
  }
  const trim = k.mesh(), fins = front.mesh(kitMat({ cut: open })); body.add(trim, fins);

  /* Exhaust */
  const flameU = { uThrust: { value: 0 }, uTime: U.time, uCool: { value: 0 } };
  const flame = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 48, true).translate(0, -0.5, 0), new THREE.ShaderMaterial({
    uniforms: flameU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `uniform float uThrust,uTime; varying vec2 vU; varying float vF; ${NOISE}
      void main(){ vec3 p=position; float d=max(-p.y,0.); vU=vec2(uv.x,clamp(d,0.,1.)); float L=(9.+26.*uThrust);
        float r=mix(2.35,.15,pow(d,.62))*(1.+.10*sin(d*26.-uTime*38.)*(1.-d)); r*=(.92+.16*vn2(vec2(d*7.-uTime*16.,uTime*3.)));
        p.xz*=r; p.y=-d*L; vec4 mv=modelViewMatrix*vec4(p,1.); vec3 n=normalize(normalMatrix*vec3(position.x,0.,position.z)); vF=abs(dot(n,normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uThrust,uTime,uCool; varying vec2 vU; varying float vF; ${NOISE}
      void main(){ float d=clamp(vU.y,0.,1.); float n=vn2(vec2(vU.x*18.,d*9.-uTime*22.)); float a=pow(max(vF,0.),1.6)*(1.-smoothstep(.12,1.,d))*(.65+.6*n);
        float dia=.5+.5*cos(d*46.); a*=mix(1.,.6+.9*dia*dia,smoothstep(.02,.12,d)*(1.-smoothstep(.3,.7,d)));
        vec3 hot=mix(vec3(6.,3.6,1.5),vec3(3.4,.62,.10),smoothstep(0.,.5,d)); hot=mix(hot,vec3(1.6,.14,.05),smoothstep(.45,1.,d));
        vec3 cool=mix(vec3(3.6,4.2,3.6),vec3(.25,1.5,1.55),smoothstep(0.,.45,d)); gl_FragColor=vec4(mix(hot,cool,uCool)*a*smoothstep(0.,.25,uThrust),1.); }`,
  })); flame.position.y = 3.4; flame.frustumCulled = false; body.add(flame);
  const glow = new THREE.PointLight('#ff9a4a', 0, 140, 1.6); glow.position.y = -1; body.add(glow);
  const lamp = new THREE.PointLight('#ffd9a0', 0, 13, 1.3); lamp.position.set(0, 30, 2.6); body.add(lamp);

  return {
    ship, body, open,
    update(time, { thrust, openAmt, deckY, cool }) {
      open.value = openAmt; const vis = openAmt > 0.002; inside.visible = liner.visible = walter.visible = core.visible = vis;
      flame.visible = thrust > 0.003; flameU.uThrust.value = thrust; flameU.uCool.value = cool;
      glow.intensity = thrust * (1 - cool) * (420 + 70 * Math.sin(time * 41) + 60 * Math.sin(time * 67));
      lamp.intensity = openAmt * 15; lamp.position.y = deckY + 24 + 1.0;
      if (vis) {
        walter.position.set(0.75 + Math.sin(time * 0.5) * 0.85, DECKS.lounge + Math.abs(Math.sin(time * 2)) * 0.015, 1.75); walter.rotation.y = Math.cos(time * 0.5) * 0.55; walter.rotation.z = Math.sin(time * 0.5 + 1.2) * 0.03;
        rings[0].rotation.set(time * 1.3, time * 0.7, 0); rings[1].rotation.set(time * -0.6, 0.4, time * 1.1); rings[2].rotation.set(1.2 + time * 0.4, time * 0.9, 0);
        heart.scale.setScalar(1 + 0.05 * Math.sin(time * 5));
      }
    },
  };
}
