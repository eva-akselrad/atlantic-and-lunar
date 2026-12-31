import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C, U, NOISE, SUN, Kit, kitMat, lathe, cyl, ball, dome, torus, box, rng } from './core.js';
import { person, carParts } from './ship.js';

export function earthMaterial(tex, sun = SUN, detail = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { uTex: { value: tex }, uTime: U.time, uSun: { value: sun.clone() }, uFade: { value: 1 }, uDet: { value: detail } }, transparent: true,
    vertexShader: 'varying vec2 vU; varying vec3 vN,vW,vO; void main(){ vU=uv; vO=normalize(position); vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D uTex; uniform float uTime,uFade,uDet; uniform vec3 uSun; varying vec2 vU; varying vec3 vN,vW,vO; ${NOISE}
      void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vW); float fr=1.-max(dot(n,v),0.);
        float w=fbm3(vO*42.); float w2=fbm3(vO*170.); float land=smoothstep(.47,.53,texture2D(uTex,vU).r+(w-.5)*.30+(w2-.5)*.12); float shelf=smoothstep(.02,.5,texture2D(uTex,vU).r);
        vec3 sea=mix(vec3(.012,.115,.155),vec3(.04,.33,.35),shelf); float dry=fbm3(vO*9.+3.)+(w2-.5)*.25; vec3 gr=mix(vec3(.20,.30,.12),vec3(.74,.44,.18),smoothstep(.42,.70,dry)); gr*=.78+.5*w2; gr=mix(gr,vec3(.86,.80,.66),smoothstep(.80,.93,abs(vO.y)+w*.1)); vec3 c=mix(sea,gr,land);
        vec3 q=vO*vec3(4.2,8.5,4.2); q.x+=uTime*.012; vec3 wq=q*1.9; float wr=fbm3(wq+2.); float cl=fbm3(wq*2.1+wr*2.6)*.72+mix(.5,fbm3(vO*95.+wr*3.),uDet)*.28; float cd=smoothstep(.50,.66,cl); float sh=smoothstep(.50,.66,fbm3((wq+uSun*.035)*2.1+wr*2.6)*.72+fbm3(vO*95.+wr*3.)*.30); c*=1.-.45*sh*(1.-cd); c=mix(c,vec3(.96,.92,.84),cd*(.80+.2*w2));
        float d=dot(n,uSun); float day=smoothstep(-.10,.42,d); vec3 col=c*(day*.82+.008); col+=vec3(1.,.36,.12)*smoothstep(-.12,.05,d)*smoothstep(.24,.05,d)*.22*(.4+cd);
        float city=smoothstep(.62,.80,fbm3(vO*60.))*land*smoothstep(.45,.62,fbm3(vO*9.+9.)); col+=vec3(1.,.62,.25)*city*(1.-smoothstep(-.16,.02,d))*(1.-cd)*1.5;
        col+=vec3(.22,.72,.82)*pow(max(fr,0.),3.4)*(day*.75+.03); gl_FragColor=vec4(col,uFade); }`,
  });
}
const airMat = (sun = SUN) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { uSun: { value: sun.clone() }, uFade: { value: 1 } },
  vertexShader: 'varying vec3 vN,vW; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: 'uniform vec3 uSun; uniform float uFade; varying vec3 vN,vW; void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vW); float k=max(-dot(n,v),0.); float a=pow(clamp(k*3.1,0.,1.6),2.4); float d=smoothstep(-.25,.5,dot(n,uSun)); gl_FragColor=vec4(vec3(.16,.62,.74)*a*(d*.7+.015)*uFade,1.); }' });

/* Halfway: a wheel with a town on the inside of the rim */
function station() {
  const g = new THREE.Group(), k = new Kit(), R = 62;
  k.add(torus(R, 7.2, 28, 160), { c: C.ivory, r: 0.38 }); k.add(torus(R - 6.4, 2.2, 14, 160), { c: '#8fd6d2', m: 0.5, r: 0.06, e: 0.12 }); k.add(torus(R + 6.6, 1.5, 10, 160), { c: C.red, r: 0.35 });
  for (const s of [-1, 1]) { k.add(torus(R, 0.6, 8, 160), { c: C.chrome, m: 1, r: 0.18 }, 0, 0, s * 7.3); k.add(torus(R + 3.6, 0.32, 8, 160), { c: C.teal, r: 0.3 }, 0, 0, s * 6.4); }
  for (let i = 0; i < 144; i++) { const a = i / 144 * 6.283; if (i % 12 === 0) { k.push(0, 0, 0); k.add(torus(7.5, 0.34, 8, 36), { c: C.chrome, m: 1, r: 0.2 }, Math.cos(a) * R, Math.sin(a) * R, 0, Math.PI / 2, a, 0); k.pop(); } else for (const s of [-1, 1]) k.add(new RoundedBoxGeometry(1.9, 1.7, 0.5, 2, 0.2), { c: '#ffc468', e: (i * 7) % 5 ? 2.4 : 0.15, r: 0.3 }, Math.cos(a) * (R - 1.4), Math.sin(a) * (R - 1.4), s * 7.2, 0, 0, a + Math.PI / 2); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.push(0, 0, 0); const m = new Kit(); k.add(cyl(1.7, 2.3, R - 18, 24), { c: C.ivory, r: 0.4 }, Math.cos(a) * (R + 6) / 2, Math.sin(a) * (R + 6) / 2, 0, 0, 0, a - Math.PI / 2); for (let j = 0; j < 5; j++) k.add(torus(2.35, 0.24, 8, 28), { c: j % 2 ? C.marigold : C.chrome, m: j % 2 ? 0 : 1, r: 0.2 }, Math.cos(a) * (17 + j * 8.6), Math.sin(a) * (17 + j * 8.6), 0, -Math.PI / 2, Math.PI / 2 - a, 0); k.pop(); }
  const wheel = k.mesh(); g.add(wheel);
  const h = new Kit(); h.add(lathe([[0.05, -24], [2.4, -22], [3, -16], [8.5, -12], [11.5, -5], [12, 0], [11.5, 5], [8.5, 12], [4.2, 15], [3.8, 24], [5.2, 26], [5.2, 28], [0.05, 28]], 56, 80), { c: C.ivory, r: 0.35 }, 0, 0, 0, Math.PI / 2); h.add(torus(12.1, 0.7, 10, 72), { c: C.red, r: 0.3 }); for (const z of [-3.4, 3.4]) h.add(torus(11.75, 0.5, 8, 72), { c: '#ffd28a', e: 1.2 }, 0, 0, z); h.add(torus(5.4, 0.35, 8, 48), { c: '#9ff0ea', e: 2 }, 0, 0, 28.2);
  h.add(cyl(0.18, 0.18, 26, 8), { c: C.chrome, m: 1, r: 0.2 }, 0, 0, -34, Math.PI / 2); h.add(lathe([[0.1, 0], [4, 0.8], [7, 3], [7.2, 3.1], [4, 1.1], [0.1, 0.3]], 44), { c: C.ivory, r: 0.3 }, 0, 0, -46, -Math.PI / 2); h.add(ball(0.5, 12, 8), { c: C.red, e: 2 }, 0, 0, -51);
  const hub = h.mesh(); g.add(hub); return { g, wheel, hub };
}

export function buildSpace(tex) {
  const g = new THREE.Group(), R = 1700;
  const em = earthMaterial(tex, new THREE.Vector3(-0.72, 0.52, 0.16).normalize()), earth = new THREE.Mesh(new THREE.SphereGeometry(R, 160, 100), em); earth.rotation.set(0.72, 1.35, 0.2); g.add(earth); const am = airMat(new THREE.Vector3(-0.72, 0.52, 0.16).normalize()), air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.026, 160, 100), am); g.add(air);
  const st = station(); g.add(st.g);
  // tenders fussing around the wheel
  const tk = new Kit(); tk.add(lathe([[0.02, -2.4], [0.8, -1.4], [1.1, 0], [0.9, 1.4], [0.3, 1.9]], 20, 20), { c: C.marigold, r: 0.25 }, 0, 0, 0, Math.PI / 2); tk.add(dome(0.72, 20), { c: '#8fd0d2', m: 0.6, r: 0.05 }, 0, 0.55, -0.6); tk.add(ball(0.5, 12, 8), { c: '#9ff0ea', e: 3 }, 0, 0, 2.0); tk.add(torus(1.25, 0.14, 8, 28), { c: C.chrome, m: 1, r: 0.2 });
  const N = 16, tenders = new THREE.InstancedMesh(tk.geometry(), kitMat(), N); tenders.frustumCulled = false; st.g.add(tenders); const M = new THREE.Matrix4(), O = new THREE.Vector3(), T = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
  // New York goes straight under the ship, coast running up the picture
  const la = 40.7 * Math.PI / 180, ph = (180 - 73.9) / 180 * Math.PI, ny = new THREE.Vector3(-Math.cos(ph) * Math.cos(la), Math.sin(la), Math.sin(ph) * Math.cos(la)), north = new THREE.Vector3(0, 1, 0).addScaledVector(ny, -ny.y).normalize(), east = new THREE.Vector3().crossVectors(north, ny);
  const X = new THREE.Vector3(1, 0, 0), spin = new THREE.Quaternion(), base = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, ny, north.clone().negate()).transpose()).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.5));
  return { group: g, earth, air, station: st.g, setFade(f, a) { em.uniforms.uFade.value = f; am.uniforms.uFade.value = f * a; earth.visible = f > 0.002; air.visible = f * a > 0.002; em.depthWrite = true; },
    update(time) { st.wheel.rotation.z = time * 0.075; st.hub.rotation.z = time * 0.075; earth.quaternion.copy(base).premultiply(spin.setFromAxisAngle(X, 0.045 + time * 0.0007));
      for (let i = 0; i < N; i++) { const a = time * (0.05 + (i % 5) * 0.012) * (i % 2 ? 1 : -1) + i * 1.7, r = 24 + (i * 13) % 70, z = Math.sin(a * 1.3 + i) * 26; O.set(Math.cos(a) * r, Math.sin(a) * r, z); const b = a + 0.02 * (i % 2 ? 1 : -1); T.set(Math.cos(b) * r, Math.sin(b) * r, Math.sin(b * 1.3 + i) * 26); M.lookAt(O, T, up); Q.setFromRotationMatrix(M); tenders.setMatrixAt(i, M.compose(O, Q, S)); } tenders.instanceMatrix.needsUpdate = true; } };
}

/* ---------- The Moon ---------- */
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g; };
const fb = (x, y) => vn(x, y) * 0.5 + vn(x * 2.1, y * 2.1) * 0.25 + vn(x * 4.3, y * 4.3) * 0.125 + vn(x * 8.9, y * 8.9) * 0.06;
export function moonHeight(x, z) {
  const d = Math.hypot(x, z), flat = Math.min(1, Math.max(0, (Math.hypot((x + 40) * 0.8, z + 30) - 95) / 90)); let h = (fb(x * 0.011 + 5, z * 0.011) - 0.45) * 26 + (fb(x * 0.05, z * 0.05) - 0.45) * 3.2;
  for (let s = 0; s < 3; s++) { const c = [150, 62, 24][s], a = [15, 6.5, 2.4][s], gx = Math.floor(x / c), gz = Math.floor(z / c); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const X = gx + i, Z = gz + j; if (hash(X + s * 9, Z) < 0.42) continue; const cx = (X + hash(X, Z + s * 7)) * c, cz = (Z + hash(X + 5, Z + s)) * c, r = c * (0.18 + 0.26 * hash(X + 2, Z + 9)), e = Math.hypot(x - cx, z - cz) / r; if (e < 1.7) h += e < 1 ? a * (e * e * 1.35 - 1.0) * (r / c) * 2.4 : a * 0.35 * Math.exp(-(e - 1) * 6) * (r / c) * 2.4; } }
  const mt = Math.max(0, (d - 470) / 300); h += Math.min(mt * mt, 2.2) * 62 * (0.3 + fb(x * 0.008 + 9, z * 0.008)) * (z < 100 ? 1 : 0.2); return h * (0.08 + 0.92 * flat);
}
export function buildMoon(tex, q) {
  const g = new THREE.Group(), n = q.moonGrid, W = 1500, geo = new THREE.PlaneGeometry(W, W, n, n); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const f = (v) => Math.sign(v) * Math.pow(Math.abs(v) / (W / 2), 1.55) * (W / 2); x = f(x); z = f(z); p.setXYZ(i, x, moonHeight(x, z), z); } geo.computeVertexNormals();
  const mm = new THREE.MeshStandardMaterial({ color: '#d3cabb', roughness: 0.96 }); mm.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;\n${NOISE}`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat mn=fbm2(vP.xz*.021+4.); float mg=fbm2(vP.xz*.9); diffuseColor.rgb*=mix(vec3(.60,.60,.60),vec3(1.08,1.02,.94),smoothstep(.3,.65,mn))*(.80+.4*mg);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 e=vec2(.12,0.); vec2 q=vP.xz*1.4; float a=vn2(q)+.5*vn2(q*2.7); float bx=vn2(q+e)+.5*vn2((q+e)*2.7); float bz=vn2(q+e.yx)+.5*vn2((q+e.yx)*2.7); float fa=1./(1.+length(vViewPosition)*.02); vec3 wn=vec3(-(bx-a),0.,-(bz-a))*1.6*fa; normal=normalize(normal+(viewMatrix*vec4(wn,0.)).xyz); }'); };
  const ground = new THREE.Mesh(geo, mm); ground.receiveShadow = true; ground.castShadow = true; g.add(ground);
  const k = new Kit(), R = rng(5);
  /* landing pad, twin of the one at home */
  k.add(lathe([[30, -2], [30, 0.8], [29, 1.3], [22, 1.4], [21.5, 2], [0, 2]], 90), { c: '#ded4be', r: 0.65 }); k.add(torus(26, 0.4, 8, 100), { c: C.red, r: 0.4 }, 0, 1.35, 0, Math.PI / 2, 0, 0, 1, 1, 0.5); k.add(torus(17, 0.45, 6, 90), { c: C.marigold, r: 0.5 }, 0, 1.94, 0, Math.PI / 2, 0, 0, 1, 1, 0.3); for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; k.add(ball(0.34, 10, 8), { c: '#ffdf9a', e: 2.4 }, Math.cos(a) * 21.2, 2.15, Math.sin(a) * 21.2); }
  /* the hotel: a saucer on a stem over a glass garden */
  const hx = -78, hz = -58; k.push(hx, 0, hz); k.add(lathe([[9, 0], [5.4, 6], [3.6, 20], [4.4, 36]], 40, 30), { c: C.ivory, w: 3, us: 16, r: 0.35 }); for (let i = 0; i < 5; i++) { k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(27, 0, 0), new THREE.Vector3(15, 14, 0), new THREE.Vector3(9.4, 27, 0), new THREE.Vector3(16, 41, 0)]), 36, 0.75, 10), { c: C.cream, r: 0.3 }, 0, 0, 0, 0, i * 1.2566 + 0.3, 0); }
  k.add(lathe([[0.1, 33], [12, 34.5], [25, 39], [30.5, 43], [31, 44], [30, 44.6]], 96, 50), { c: C.ivory, r: 0.35 }); k.add(lathe([[29.4, 44.6], [28.6, 48.6]], 96), { c: C.ivory, w: 2, us: 72, vs: 1 }); k.add(torus(30.6, 0.35, 8, 120), { c: '#ffce82', e: 2.2 }, 0, 44.3, 0, Math.PI / 2); k.add(lathe([[30.6, 48.6], [30.8, 49.3], [22, 52.4], [15, 53.4]], 96, 24), { c: C.red, r: 0.35 }); k.add(lathe([[14.4, 53.2], [13.9, 56.4]], 72), { c: C.ivory, w: 2, us: 36, vs: 1 }); k.add(lathe([[15.4, 56.4], [15.5, 57], [8, 59.4], [1, 60.4]], 72, 20), { c: C.teal, r: 0.35 }); k.add(cyl(0.12, 0.6, 20, 12), { c: C.chrome, m: 1, r: 0.15 }, 0, 70, 0); for (let i = 0; i < 3; i++) k.add(torus(2.6 - i * 0.7, 0.14, 8, 40), { c: C.chrome, m: 1, r: 0.15 }, 0, 66 + i * 3.4, 0, Math.PI / 2); k.add(ball(0.7, 14, 10), { c: C.red, e: 2.4 }, 0, 80.4, 0); k.pop();
  /* smaller neighbours */
  const domes = [[-34, -52, 15], [-120, -16, 12], [-22, -88, 9], [-132, -86, 17], [46, -74, 12], [70, -100, 18], [-66, -4, 7.5]];
  domes.forEach(([x, z, r], i) => { const y = moonHeight(x, z) * 0.6; k.add(cyl(r * 1.06, r * 1.14, 2.4, 56), { c: C.ivory, w: 0, r: 0.4 }, x, y + 1.0, z); k.add(torus(r * 1.04, 0.36, 8, 72), { c: [C.red, C.marigold, C.teal][i % 3], r: 0.3 }, x, y + 2.3, z, Math.PI / 2); for (let j = 0; j < 6; j++) k.add(torus(r, 0.13, 6, 40, Math.PI), { c: C.cream, r: 0.3 }, x, y + 2.2, z, 0, j * Math.PI / 6, 0); k.add(torus(r * 0.72, 0.11, 6, 60), { c: C.cream, r: 0.3 }, x, y + 2.2 + r * 0.694, z, Math.PI / 2);
    k.add(cyl(r * 0.98, r * 0.98, 0.3, 48), { c: i % 2 ? '#5f8c57' : '#d9c79c', r: 0.9 }, x, y + 2.2, z); if (i % 2 === 0) { k.add(cyl(r * 0.5, r * 0.5, 0.2, 40), { c: '#3fc3c4', r: 0.05, e: 0.55 }, x + r * 0.1, y + 2.4, z + r * 0.2); k.add(torus(r * 0.52, 0.2, 8, 48), { c: C.ivory }, x + r * 0.1, y + 2.45, z + r * 0.2, Math.PI / 2); }
    for (let j = 0; j < 9; j++) { const a = R() * 6.28, d = r * (0.58 + R() * 0.24), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, h = r * (0.24 + R() * 0.2); k.add(cyl(0.09, 0.16, h, 8), { c: '#9b6b43', r: 0.9 }, px, y + 2.2 + h / 2, pz); for (let l = 0; l < 7; l++) k.add(ball(1, 10, 6), { c: l % 2 ? '#4f8a56' : '#79a552', r: 0.8 }, px + Math.cos(l * 0.9) * 0.62, y + 2.2 + h - 0.05, pz + Math.sin(l * 0.9) * 0.62, 0, -l * 0.9, -0.5, 0.85, 0.09, 0.24); } });
  // covered walks between them
  [[0, -28, -34, -52], [-34, -52, -78, -58], [-78, -58, -120, -16], [-78, -58, -132, -86], [-34, -52, -22, -88], [46, -74, -22, -88], [46, -74, 70, -100], [-66, -4, -78, -58]].forEach(([a, b, c, d]) => { const L = Math.hypot(c - a, d - b); k.add(cyl(1.7, 1.7, L, 18), { c: C.ivory, r: 0.35, w: 1, vs: L / 3.2 }, (a + c) / 2, 2.2, (b + d) / 2, Math.PI / 2, 0, -Math.atan2(c - a, d - b)); });
  // parked cars and guests
  [[23, 34, 0.7, C.teal], [33, 29, 0.9, C.marigold], [43, 22, 1.1, C.red]].forEach(([x, z, ry, c]) => { k.push(x, moonHeight(x, z) + 1.1, z, ry); carParts(k, c); k.pop(); }); 
  for (let i = 0; i < 60; i++) { const a = R() * 6.28, d = 45 + R() * 230, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - hx, z - hz) < 40) continue; k.add(new THREE.IcosahedronGeometry(1, 1), { c: '#b5a68f', r: 1 }, x, moonHeight(x, z), z, R() * 3, R() * 3, 0, 0.4 + R() * R() * 3.4, 0.3 + R() * 1.6, 0.5 + R() * 2); }
  const town = k.mesh(kitMat({ side: THREE.DoubleSide })); town.frustumCulled = false; g.add(town);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#bfeef0', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.2, clearcoat: 1, depthWrite: false, envMapIntensity: 1.6 }); domes.forEach(([x, z, r]) => { const d = new THREE.Mesh(dome(r * 0.985, 48), glass); d.position.set(x, moonHeight(x, z) * 0.6 + 2.2, z); d.renderOrder = 5; g.add(d); });
  // Earth, which never sets here
  const sun = new THREE.Vector3(-0.78, 0.36, 0.42).normalize(), e = new THREE.Mesh(new THREE.SphereGeometry(150, 96, 64), earthMaterial(tex, new THREE.Vector3(-0.8, 0.45, 0.35).normalize(), 0.25)); e.position.set(-560, 480, -1400); e.rotation.set(0.45, 0.4, 0.25); e.renderOrder = -5; g.add(e); const ea = new THREE.Mesh(new THREE.SphereGeometry(156, 96, 64), airMat(new THREE.Vector3(-0.8, 0.45, 0.35).normalize())); ea.position.copy(e.position); g.add(ea);
  // buggies on the scenic route
  const bk = new Kit(); carParts(bk, C.coral); const bug = new THREE.InstancedMesh(bk.geometry(), kitMat(), 5); bug.castShadow = true; bug.frustumCulled = false; g.add(bug); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), O = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(0.9, 0.9, 0.9), up = new THREE.Vector3(0, 1, 0);
  return { group: g, sun, earth: e, update(time) { e.rotation.y = 0.4 + time * 0.01; for (let i = 0; i < 5; i++) { const a = time * 0.045 + i * 1.257, f = (b) => [Math.cos(b) * 62 - 8, Math.sin(b) * 44 + 34]; const [x, z] = f(a), [x2, z2] = f(a + 0.02); O.set(x, moonHeight(x, z) + 1.6, z); T.set(x2, moonHeight(x2, z2) + 1.6, z2); M.lookAt(O, T, up); Q.setFromRotationMatrix(M); bug.setMatrixAt(i, M.compose(O, Q, S)); } bug.instanceMatrix.needsUpdate = true; } };
}
