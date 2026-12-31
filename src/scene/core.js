import * as THREE from 'three';

/* Shared palette, uniforms, shader chunks and the geometry kit every set is built from. */

export const C = {
  ivory: '#f5ead3', cream: '#fff4dc', sky: '#a5d2d8', teal: '#2f8288', deep: '#0f3440',
  red: '#e4452a', marigold: '#f2a62c', butter: '#f8d684', coral: '#f28d6c', steel: '#a9bcbf',
  chrome: '#e6eced', ink: '#0c2831', plum: '#5b2f4c', olive: '#7b8a4e',
};

export const U = {
  time: { value: 0 },
  space: { value: 0 },   // 0 morning over the harbour, 1 black sky
  cross: { value: 0 },   // the bright part
  rush: { value: 0 },    // travel through the bright part
  axis: { value: new THREE.Vector3(0, 0, -1) },
  moonSky: { value: 1 }, // the pale morning Moon
};

export const SUN = new THREE.Vector3(-0.74, 0.36, 0.42).normalize();
const v3 = (v) => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;

export const NOISE = /* glsl */`
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm3(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
float vn2(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm2(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }
`;

export const SKY = /* glsl */`
const vec3 AL_SUN = ${v3(SUN)};
vec3 skyDay(vec3 d){
  float h = max(d.y, 0.);
  float s = max(dot(normalize(vec3(d.x,max(d.y,-.02),d.z)), AL_SUN), 0.);
  vec3 col = mix(vec3(.53,.67,.65), vec3(.32,.565,.605), smoothstep(-.02,.24,h));
  col = mix(col, vec3(.075,.30,.40), smoothstep(.14,.85,h));
  col = mix(col, vec3(.86,.56,.33), .52*exp(-h*10.)*(.18+.82*s*s));
  col += vec3(1.,.76,.44)*(pow(s,5.)*.13 + pow(s,40.)*.4);
  return col;
}
`;

/* Aerial perspective: distance fades into the actual sky behind it, thicker near the water.
   fogColor is repurposed as (darkening, unused, unused) so haze follows the sky as it turns black. */
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
  varying vec3 vFogView;
#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
  vFogView = mvPosition.xyz;
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying vec3 vFogView;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
  ${SKY}
  vec3 alFog(vec3 col){
    #ifdef FOG_EXP2
      float fd = length(vFogView); vec3 fv = vFogView/fd;
      vec3 wd = (vec4(fv,0.)*viewMatrix).xyz;
      float k=.0085; float a=fogDensity*exp(-k*max(cameraPosition.y,0.)); float b=k*wd.y;
      float od = a*(abs(b)<1e-5 ? fd : (1.-exp(-b*fd))/b);
      float f = 1.-exp(-od);
      vec3 fc = mix(skyDay(normalize(vec3(wd.x, max(wd.y,.015), wd.z))), vec3(.17,.40,.46), fogColor.r)*(1.-.45*fogColor.r);
      return mix(col, fc, clamp(f,0.,1.));
    #else
      return col;
    #endif
  }
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  gl_FragColor.rgb = alFog(gl_FragColor.rgb);
#endif`;

/* ---------- Seeded randomness, so the city is the same city for everyone ---------- */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------- Kit: many small parts, one draw call ----------
   Every part carries its own colour and finish: metal, rough, glow, windows. */
const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
export class Kit {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.fin = []; this.kuv = []; this.idx = []; this.n = 0; this.base = new THREE.Matrix4(); this.stack = []; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    this.stack.push(this.base.clone());
    this.base.multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(s, s, s)));
    return this;
  }
  pop() { this.base = this.stack.pop(); return this; }
  add(geo, f = {}, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const { c = C.ivory, m = 0, r = 0.5, e = 0, w = 0, us = 1, vs = 1 } = f;
    const mat = new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)).premultiply(this.base);
    _n.getNormalMatrix(mat);
    const P = geo.attributes.position, N = geo.attributes.normal, T = geo.attributes.uv, col = new THREE.Color(c);
    const flip = mat.determinant() < 0;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(mat); this.pos.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.nor.push(_v.x, _v.y, _v.z);
      this.col.push(col.r, col.g, col.b); this.fin.push(m, r, e, w);
      this.kuv.push(T ? T.getX(i) * us : 0, T ? T.getY(i) * vs : 0);
    }
    const I = geo.index, cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i += 3) {
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2;
      flip ? this.idx.push(this.n + a, this.n + d, this.n + b) : this.idx.push(this.n + a, this.n + b, this.n + d);
    }
    this.n += P.count;
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aFin', new THREE.Float32BufferAttribute(this.fin, 4));
    g.setAttribute('aKuv', new THREE.Float32BufferAttribute(this.kuv, 2));
    g.setIndex(this.idx); g.computeBoundingSphere();
    return g;
  }
  mesh(mat = kitMat(), shadow = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}

const mats = new Map();
export function kitMat({ side = THREE.FrontSide, lit = 0, cut = null } = {}) {
  const key = side + '|' + lit + (cut ? '|cut' : '');
  if (mats.has(key)) return mats.get(key);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.time; if (cut) s.uniforms.uCut = cut;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vKp;
      attribute vec4 aFin; attribute vec2 aKuv; varying vec4 vFin; varying vec2 vKuv;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vFin=aFin; vKuv=aKuv; vKp=position;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vFin; varying vec2 vKuv; varying vec3 vKp; uniform float uTime, uCut; float gGlass; float gGlow;
      float kh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float boxw(float x,float w){ float d=fwidth(x)+1e-4; float f=abs(fract(x)-.5); return 1.-smoothstep(w-d,w+d,f); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      ${cut ? 'if(uCut>.002 && vKp.z>mix(13.5,1.6,uCut)) discard;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      gGlass=0.; gGlow=0.;
      if(vFin.w>.5){
        vec2 q=vKuv; float aa=max(fwidth(q.x),fwidth(q.y)); float fade=1.-smoothstep(.35,1.1,aa);
        float win;
        if(vFin.w<1.5) win=boxw(q.y,.24);                         // ribbon glazing
        else if(vFin.w<2.5) win=boxw(q.x,.30)*boxw(q.y,.29);      // punched windows
        else win=boxw(q.x,.26)*(.9);                              // tall fins of glass
        win=mix(.42,win,fade);
        gGlass=win; float lit=step(.80,kh(floor(q)+3.)); gGlow=win*lit*fade;
        diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.055,.17,.20), win);
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vFin.y, .12, gGlass);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(vFin.x, .55, gGlass);')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb*vFin.z + vec3(1.,.72,.36)*gGlow*.55 + diffuseColor.rgb*${lit.toFixed(3)};`);
  };
  mat.customProgramCacheKey = () => 'kit' + key;
  mats.set(key, mat);
  return mat;
}

/* ---------- Shapes ---------- */
export const lathe = (pts, seg = 32, smooth = 0) => {
  let p = pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y));
  if (smooth) p = new THREE.SplineCurve(p).getPoints(smooth).map((q) => new THREE.Vector2(Math.max(q.x, 0.0001), q.y));
  return new THREE.LatheGeometry(p, seg);
};
export const cyl = (r1, r2, h, seg = 24, open = false) => new THREE.CylinderGeometry(r1, r2, h, seg, 1, open);
export const ball = (r = 1, a = 24, b = 16) => new THREE.SphereGeometry(r, a, b);
export const dome = (r = 1, a = 32) => new THREE.SphereGeometry(r, a, 14, 0, Math.PI * 2, 0, Math.PI / 2);
export const torus = (R, r, a = 10, b = 48, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, a, b, arc);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

/* A flat-topped strip following a curve: monorail beams, sky roads. */
export function ribbon(curve, w, h, n = 160) {
  const pos = [], nor = [], idx = [], uv = [], up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3();
  const L = curve.getLength();
  const sec = [[-w / 2, 0], [w / 2, 0], [w * 0.28, -h], [-w * 0.28, -h]], sn = [[0, 1], [0.85, -0.5], [0, -1], [-0.85, -0.5]];
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n); side.crossVectors(t, up).normalize();
    for (let f = 0; f < 4; f++) for (let k = 0; k < 2; k++) {
      const s = sec[(f + k) % 4]; pos.push(p.x + side.x * s[0], p.y + s[1], p.z + side.z * s[0]);
      nor.push(side.x * sn[f][0], sn[f][1], side.z * sn[f][0]); uv.push(i / n * L, k);
    }
    if (i < n) for (let f = 0; f < 4; f++) { const a = i * 8 + f * 2, b = a + 1, c = a + 8, d = a + 9; idx.push(a, b, c, b, d, c); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

/* ---------- Keyframe tracks: monotone cubic, so nothing overshoots between keys ---------- */
export function track(keys) {
  const n = keys.length, d = keys[0].length - 1, T = keys.map((k) => k[0]), out = new Array(d).fill(0);
  const tang = [];
  for (let c = 1; c <= d; c++) {
    const s = []; for (let i = 0; i < n - 1; i++) s.push((keys[i + 1][c] - keys[i][c]) / (T[i + 1] - T[i]));
    const m = [s[0] ?? 0];
    for (let i = 1; i < n - 1; i++) { if (s[i - 1] * s[i] <= 0) m.push(0); else { const a = T[i] - T[i - 1], b = T[i + 1] - T[i], w1 = 2 * b + a, w2 = b + 2 * a; m.push((w1 + w2) / (w1 / s[i - 1] + w2 / s[i])); } }
    m.push(0); m[0] = 0; tang.push(m);
  }
  return (t) => {
    let i = 0; if (t <= T[0]) { for (let c = 0; c < d; c++) out[c] = keys[0][c + 1]; return d === 1 ? out[0] : out; }
    if (t >= T[n - 1]) { for (let c = 0; c < d; c++) out[c] = keys[n - 1][c + 1]; return d === 1 ? out[0] : out; }
    while (t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
    for (let c = 0; c < d; c++) out[c] = (2 * u3 - 3 * u2 + 1) * keys[i][c + 1] + (u3 - 2 * u2 + u) * h * tang[c][i] + (-2 * u3 + 3 * u2) * keys[i + 1][c + 1] + (u3 - u2) * h * tang[c][i + 1];
    return d === 1 ? out[0] : out;
  };
}
export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
