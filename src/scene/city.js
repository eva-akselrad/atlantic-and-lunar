import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C, U, SKY, NOISE, Kit, kitMat, lathe, cyl, ball, dome, torus, box, ribbon, rng } from './core.js';
import { carParts, person } from './ship.js';

/* New York harbour, one hundred years from today. */

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function saucer(k, y, R, c = C.ivory, trim = C.red) {
  k.add(lathe([[0.02, -0.34], [0.35, -0.3], [0.78, -0.12], [1, 0], [0.98, 0.05], [0.9, 0.08]], 56, 30), { c, r: 0.35 }, 0, y, 0, 0, 0, 0, R);
  k.add(lathe([[0.9, 0.08], [0.86, 0.2]], 56), { c, w: 2, us: Math.max(18, Math.round(R * 2.4)), vs: 1 }, 0, y, 0, 0, 0, 0, R);
  k.add(lathe([[0.93, 0.2], [0.94, 0.225], [0.6, 0.33], [0.25, 0.4], [0.02, 0.42]], 56, 24), { c: trim, r: 0.35 }, 0, y, 0, 0, 0, 0, R);
}
export function spindle(k, x, z, h, r, c = C.ivory, trim = C.red) {
  k.push(x, 0, z);
  k.add(lathe([[r * 1.7, 0], [r * 0.95, h * 0.16], [r * 0.52, h * 0.42], [r * 0.5, h * 0.62], [r * 0.85, h * 0.8]], 28, 40), { c, w: 3, us: 14, vs: 1, r: 0.4 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(r * 3.1, 0, 0), V(r * 1.5, h * 0.2, 0), V(r * 0.8, h * 0.46, 0), V(r * 1.6, h * 0.8, 0)]), 28, r * 0.13, 8), { c: C.cream, r: 0.3 }, 0, 0, 0, 0, a, 0); }
  saucer(k, h * 0.82, r * 3.3, c, trim); saucer(k, h * 0.64, r * 1.75, c, C.marigold);
  k.add(cyl(r * 0.05, r * 0.22, h * 0.34, 12), { c: C.chrome, m: 1, r: 0.2 }, 0, h * 1.05, 0); for (let i = 0; i < 3; i++) k.add(torus(r * (0.8 - i * 0.2), r * 0.06, 8, 30), { c: C.chrome, m: 1, r: 0.2 }, 0, h * (0.98 + i * 0.06), 0, Math.PI / 2); k.add(ball(r * 0.17, 14, 10), { c: C.red, e: 1.6 }, 0, h * 1.225, 0);
  k.pop();
}
export function bullet(k, x, z, h, r, c = C.ivory, cap = C.teal) {
  k.push(x, 0, z);
  k.add(lathe([[r * 1.25, 0], [r * 1.25, h * 0.1], [r * 1.1, h * 0.12]], 36), { c: C.cream, r: 0.5 });
  k.add(lathe([[r, h * 0.12], [r * 1.03, h * 0.4], [r * 0.93, h * 0.68]], 36, 24), { c, w: 1, vs: h * 0.56 / 4.2, us: 1, r: 0.45 }); k.add(torus(r * 0.95, r * 0.07, 8, 40), { c: C.marigold, r: 0.3 }, 0, h * 0.685, 0, Math.PI / 2);
  k.add(lathe([[r * 0.86, h * 0.69], [r * 0.74, h * 0.8], [r * 0.46, h * 0.91], [r * 0.1, h * 0.985]], 36, 24), { c: cap, r: 0.28, w: 3, us: 18 }); k.add(cyl(r * 0.02, r * 0.08, h * 0.17, 10), { c: C.chrome, m: 1, r: 0.2 }, 0, h * 1.06, 0); k.add(ball(r * 0.12, 12, 8), { c: C.butter, e: 1.4 }, 0, h * 1.145, 0);
  for (let i = 0; i < 4; i++) k.add(box(r * 0.5, h * 0.66, r * 0.1), { c: C.cream, r: 0.4 }, Math.cos(i * 1.571 + 0.4) * r * 1.12, h * 0.36, -Math.sin(i * 1.571 + 0.4) * r * 1.12, 0, i * 1.571 + 0.4);
  k.pop();
}
function corn(k, x, z, h, r, c = C.ivory) {
  k.push(x, 0, z); const n = Math.round(h / 5), p = []; for (let i = 0; i < n; i++) { const y = (i / n) * h * 0.92 + h * 0.06, f = 1 - 0.18 * Math.pow(i / n, 3); p.push([r * 0.8 * f, y], [r * 1.05 * f, y + 0.25], [r * 1.08 * f, y + 1.3], [r * 0.8 * f, y + 1.5]); }
  k.add(lathe(p, 32), { c, r: 0.5 }); k.add(cyl(r * 1.4, r * 1.6, h * 0.06, 36), { c: C.cream }, 0, h * 0.03, 0); k.add(dome(r * 0.8, 32), { c: '#9fd6d6', m: 0.5, r: 0.08 }, 0, h * 0.97, 0); k.add(cyl(0.15, 0.4, h * 0.14, 8), { c: C.chrome, m: 1, r: 0.2 }, 0, h * 1.12, 0); k.pop();
}
function slab(k, x, z, h, w, d, ry, c = C.sky, trim = C.ivory) {
  k.push(x, 0, z, ry); k.add(new RoundedBoxGeometry(w, h, d, 5, Math.min(w, d) * 0.3), { c, w: 1, vs: h / 4.4, r: 0.4 }, 0, h / 2, 0);
  const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(0, h * 1.12); f.quadraticCurveTo(w * 0.24, h * 0.94, w * 0.27, h * 0.5); f.quadraticCurveTo(w * 0.3, h * 0.1, w * 0.52, 0); const g = new THREE.ExtrudeGeometry(f, { depth: d * 0.12, bevelEnabled: false, curveSegments: 16 });
  k.add(g, { c: trim, r: 0.35 }, w * 0.49, 0, -d * 0.06); k.add(g, { c: trim, r: 0.35 }, -w * 0.49, 0, d * 0.06, 0, Math.PI); k.pop();
}
export function halo(k, x, z, h, r, c = C.ivory, ring = C.coral) {
  k.push(x, 0, z); k.add(lathe([[r * 1.2, 0], [r * 0.62, h * 0.1], [r * 0.5, h * 0.5], [r * 0.42, h * 0.95], [r * 0.05, h * 1.08]], 28, 30), { c, w: 1, vs: h / 5, r: 0.4 });
  [0.42, 0.62, 0.8].forEach((y, i) => { const R = r * (2.5 - i * 0.45); k.add(torus(R, r * 0.27, 14, 56), { c: i === 1 ? ring : C.ivory, r: 0.35, w: 0 }, 0, h * y, 0, Math.PI / 2, 0, 0, 1, 1, 0.7); k.add(torus(R + r * 0.2, r * 0.13, 8, 56), { c: '#12363c', m: 0.6, r: 0.1 }, 0, h * y, 0, Math.PI / 2); for (let j = 0; j < 4; j++) k.add(cyl(r * 0.06, r * 0.06, R, 8), { c: C.chrome, m: 1, r: 0.2 }, Math.cos(j * 1.571 + i) * R / 2, h * y, -Math.sin(j * 1.571 + i) * R / 2, 0, j * 1.571 + i, Math.PI / 2); });
  k.add(cyl(0.1, 0.35, h * 0.22, 8), { c: C.chrome, m: 1, r: 0.2 }, 0, h * 1.16, 0); k.add(ball(r * 0.14, 12, 8), { c: C.red, e: 1.5 }, 0, h * 1.27, 0); k.pop();
}
/* A roof like a bird about to leave */
function swoop(k, w, d, h, c) {
  const n = 48, pos = [], idx = [], nor = [], F = (u, v) => { const s = Math.abs(u); return V(u * w, 1.6 + h * (0.24 + 0.95 * Math.pow(s, 1.7)) * (1 - 0.5 * v * v) - 1.9 * Math.pow(1 - s, 6) * h * 0.12 + v * h * 0.12, v * d * (1 - 0.72 * Math.pow(s, 1.5))); };
  for (const o of [0, -0.55]) for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = i / n * 2 - 1, v = j / n * 2 - 1, p = F(u, v), a = F(u + 0.01, v).sub(p), b = F(u, v + 0.01).sub(p), q = b.cross(a).normalize(); if (o) q.negate(); pos.push(p.x, p.y + o, p.z); nor.push(q.x, q.y, q.z); }
  const N = (n + 1) * (n + 1); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b, N + a, N + b, N + a + 1, N + a + 1, N + b, N + b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); k.add(g, { c, r: 0.45 });
}

export function buildCity(q) {
  const g = new THREE.Group(), k = new Kit(), R = rng(1964 ^ 77);

  const cols = [C.ivory, C.cream, '#dfe7e2', '#a7ced0', '#e9a184', C.butter, '#cfe0dc'], trims = [C.red, C.teal, C.marigold, C.coral];

  /* Skyline: placed by hand where it shows, by dice where it does not.
     Kept low on the horizon so the sky stays clear for the headline and the ship. */
  const far = (f) => (k, x, z, h, ...r) => f(k, x * 1.5 - 20, z * 1.4 - 80, h * (x < -40 ? 0.43 : 0.54), ...r);
  { const [sp, bu, co, sl, ha] = [spindle, bullet, corn, slab, halo].map(far);
  sp(k, -128, -250, 168, 8.5, C.ivory, C.red); bu(k, -84, -300, 150, 14, '#dfe7e2', C.teal); ha(k, -178, -300, 190, 13, C.ivory, C.coral); co(k, -52, -245, 92, 11, C.cream); sl(k, -220, -240, 118, 34, 18, 0.35, '#9cc9cc', C.ivory); bu(k, -262, -330, 178, 17, C.butter, C.red); sp(k, -20, -380, 206, 10, '#e7efe9', C.marigold);
  sl(k, -148, -360, 158, 38, 20, -0.25, '#e9a184', C.ivory); ha(k, 62, -420, 176, 12, C.ivory, C.teal); bu(k, 118, -380, 128, 13, '#cfe0dc', C.coral); co(k, 166, -330, 104, 12, C.butter); sp(k, 226, -400, 172, 9, C.ivory, C.teal); sl(k, 96, -300, 74, 30, 16, 0.2, '#a7ced0', C.cream); co(k, -300, -260, 112, 13, C.ivory); sp(k, -345, -350, 190, 10, C.ivory, C.coral);
  for (let i = 0; i < 95; i++) { const a = -0.5 + R() * 2.0 - 0.5, d = 420 + R() * 620, x = Math.sin(a) * d - 60, z = -Math.cos(a) * d; if (z > -330) continue; const h = 50 + Math.pow(R(), 1.6) * 210 * (1.1 - Math.abs(x + 80) / 1100), c = cols[Math.floor(R() * cols.length)], t = trims[Math.floor(R() * 4)], s = R(); if (s < 0.2) sp(k, x, z, h * 1.15, 6 + R() * 5, c, t); else if (s < 0.5) bu(k, x, z, h, 10 + R() * 8, c, t); else if (s < 0.68) co(k, x, z, h * 0.8, 9 + R() * 6, c); else if (s < 0.9) sl(k, x, z, h * 0.9, 26 + R() * 18, 14 + R() * 8, R() * 3, c); else ha(k, x, z, h, 9 + R() * 5, c, t); }
  }
  // low waterfront
  for (let i = 0; i < 46; i++) { const x = -520 + i * 22 + R() * 10, z = -262 - R() * 34, r = 6 + R() * 8, s = R(); if (s < 0.4) { k.add(dome(r, 28), { c: R() < 0.5 ? '#9fd6d6' : C.ivory, m: 0.1, r: 0.2 }, x, 2, z); k.add(torus(r, 0.5, 8, 32), { c: C.cream }, x, 2.2, z, Math.PI / 2); } else if (s < 0.75) { k.add(cyl(r, r * 0.92, 9, 28), { c: cols[i % 7], w: 1, vs: 2 }, x, 5, z); k.add(cyl(r * 1.15, r * 1.15, 0.8, 28), { c: trims[i % 4], r: 0.4 }, x, 9.8, z); } else k.add(new RoundedBoxGeometry(r * 2, 16, r, 4, 2.4), { c: cols[i % 7], w: 2, us: 7, vs: 4 }, x, 9, z); }
  const isles = [[-60, -640, 560, 370], [-560, -600, 380, 300], [470, -700, 400, 330], [-260, -1120, 620, 330], [330, -1150, 560, 320]]; isles.forEach(([x, z, a, b], i) => { k.add(cyl(1, 1.01, 3, 100), { c: '#a7ad86', r: 0.95 }, x, 0.4 - i * 0.05, z, 0, 0, 0, a, 1, b); k.add(torus(1, 0.012, 4, 100), { c: C.cream, r: 0.9 }, x, 1.9, z, Math.PI / 2, 0, 0, a * 0.985, b * 0.985, 40); k.add(torus(0.62, 0.012, 4, 90), { c: C.cream, r: 0.9 }, x, 1.9, z, Math.PI / 2, 0, 0, a, b, 40); });
  for (let i = 0; i < 520; i++) { const L = isles[Math.floor(R() * 3)], a = R() * 6.283, d = Math.sqrt(R()) * 0.93, x = L[0] + Math.cos(a) * d * L[2], z = L[1] + Math.sin(a) * d * L[3], r = 5 + R() * 9, h = 5 + R() * 20; if (R() < 0.45) k.add(lathe([[0.9, 0], [1.5, 0.35], [0.9, 0.85], [0.02, 1]], 7), { c: R() < 0.5 ? '#5d8a68' : '#7c9a58', r: 0.95 }, x, 1.6, z, 0, 0, 0, r * 0.8, 6 + r * 0.6, r * 0.8); else { k.add(cyl(r, r * 1.06, h, 14), { c: cols[i % 7], w: 1, vs: h / 4, r: 0.5 }, x, h / 2 + 1.5, z); k.add(cyl(r * 1.12, r * 1.12, 0.9, 14), { c: trims[i % 4], r: 0.5 }, x, h + 1.9, z); } }
  for (let i = 0; i < 90; i++) k.add(lathe([[0.02, 0], [0.5, 0.2], [2.2, 2.2], [2.4, 4], [1.2, 6], [0.02, 6.6]], 10, 10), { c: R() < 0.5 ? '#5d8a68' : '#7c9a58', r: 0.9 }, -430 + R() * 760, 1.6, -262 - R() * 16, 0, 0, 0, 0.7 + R() * 0.6);

  /* The pad */
  k.add(lathe([[42, -3], [42, 0.4], [41, 0.9], [34, 1.0], [33.4, 1.5], [24, 1.6], [23.6, 2.0], [0, 2.0]], 96), { c: '#ddd3bd', r: 0.7 }); k.add(torus(37.5, 0.35, 8, 120), { c: C.red, r: 0.4 }, 0, 1.0, 0, Math.PI / 2, 0, 0, 1, 1, 0.5); k.add(torus(19, 0.5, 6, 100), { c: C.marigold, r: 0.5 }, 0, 1.92, 0, Math.PI / 2, 0, 0, 1, 1, 0.3); k.add(torus(12.8, 0.35, 6, 90), { c: C.deep, r: 0.6 }, 0, 1.92, 0, Math.PI / 2, 0, 0, 1, 1, 0.35);
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; k.add(ball(0.36, 10, 8), { c: '#ffe2a6', e: 1.9 }, Math.cos(a) * 32.6, 1.75, Math.sin(a) * 32.6); }
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; k.add(cyl(2.0, 2.3, 0.35, 28), { c: C.chrome, m: 1, r: 0.25 }, Math.cos(a) * 11.2, 1.98, Math.sin(a) * 11.2); }
  // gantry with a lounge on top
  k.push(17.5, 2, -7, 0.38); for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]) k.add(cyl(0.2, 0.26, 40, 10), { c: C.ivory, r: 0.35 }, x, 20, z); for (let i = 0; i < 13; i++) { k.add(box(3.0, 0.16, 3.0), { c: C.chrome, m: 1, r: 0.3 }, 0, 1.5 + i * 3.05, 0); for (const s of [-1, 1]) { k.add(cyl(0.08, 0.08, 4.0, 6), { c: C.red, r: 0.4 }, 0, 3 + i * 3.05, s * 1.3, 0, 0, s * (i % 2 ? 0.7 : -0.7)); k.add(cyl(0.08, 0.08, 4.0, 6), { c: C.red, r: 0.4 }, s * 1.3, 3 + i * 3.05, 0, s * (i % 2 ? 0.7 : -0.7)); } }
  saucer(k, 42, 6.6, C.ivory, C.teal); k.add(cyl(0.08, 0.2, 9, 8), { c: C.chrome, m: 1, r: 0.2 }, 0, 49, 0); k.add(ball(0.42, 12, 8), { c: C.red, e: 2 }, 0, 53.6, 0); k.pop();
  // people waving, luggage
  [[-24, 9, 0.6, C.red], [-25.2, 10.2, 0.8, C.teal], [-22.6, 11, 0.4, C.marigold], [-27, 8, 1.1, C.plum], [-20.6, 13.2, 0.5, C.ivory], [-12, 21, 0.2, C.teal], [-10.8, 21.8, 0.0, C.coral]].forEach(([x, z, ry, c], i) => person(k, x, 1.65, z, ry + Math.PI * 0.6, { top: c, legs: i % 2 ? C.deep : C.ivory }));

  /* The terminal, on its own island */
  k.push(-86, 0, -66, 0.42); k.add(lathe([[50, -3], [50, 0.6], [49, 1.2], [0, 1.2]], 80), { c: '#d9cfb8', r: 0.8 }, 0, 0, 0, 0, 0, 0, 1, 1, 0.62); swoop(k, 40, 21, 21, C.ivory); k.add(lathe([[17, 0], [18, 7]], 48), { c: C.ivory, w: 3, us: 40, r: 0.3 }, 0, 1.2, 0, 0, 0, 0, 1, 1, 0.7); saucer(k, 20, 6.5, C.ivory, C.red); k.add(lathe([[2.4, 0], [1.2, 9], [2, 19]], 24, 16), { c: C.cream, r: 0.4 }, 0, 1, 0); k.pop();

  /* Monorail and sky roads */
  const rail = new THREE.CatmullRomCurve3([V(-420, 24, -120), V(-250, 21, -20), V(-140, 17, 8), V(-70, 14, -8), V(-34, 13, -62), V(30, 15, -110), V(140, 20, -100), V(300, 26, -190), V(420, 30, -330), V(200, 40, -520), V(-200, 44, -500), V(-520, 34, -340)], true, 'catmullrom', 0.6);
  k.add(ribbon(rail, 2.2, 1.6, 420), { c: C.ivory, r: 0.5 }); for (let i = 0; i < 64; i++) { const p = rail.getPointAt(i / 64); k.add(lathe([[1.5, 0], [0.55, 0.35], [0.6, 0.7], [1.6, 1]], 14, 12), { c: C.ivory, r: 0.5 }, p.x, 0, p.z, 0, 0, 0, 1, p.y - 1.4, 1); }
  const road1 = new THREE.CatmullRomCurve3([V(-620, 40, -470), V(-360, 34, -345), V(-170, 46, -330), V(-60, 38, -335), V(60, 32, -380), V(230, 42, -400), V(520, 36, -340)]), road2 = new THREE.CatmullRomCurve3([V(-560, 60, -360), V(-300, 54, -372), V(-120, 64, -430), V(20, 50, -420), V(170, 55, -440), V(480, 64, -560)]);
  k.add(ribbon(road1, 9, 1.5, 220), { c: '#e8dfc9', r: 0.6 }); k.add(ribbon(road2, 8, 1.5, 220), { c: '#e8dfc9', r: 0.6 }); for (const r of [road1, road2]) for (let i = 1; i < 22; i++) { const p = r.getPointAt(i / 22); k.add(cyl(0.7, 1.3, p.y, 10), { c: C.ivory }, p.x, p.y / 2 - 0.5, p.z); }
  const city = k.mesh(kitMat({ side: THREE.DoubleSide })); city.frustumCulled = false; g.add(city);

  /* Trains */
  const tk = new Kit(); tk.add(new THREE.CapsuleGeometry(1.75, 8, 10, 24), { c: C.ivory, r: 0.25 }, 0, 1.9, 0, Math.PI / 2, 0, 0, 1, 1, 1.05); tk.add(new RoundedBoxGeometry(3.62, 0.95, 8.8, 4, 0.4), { c: '#0f343c', m: 0.6, r: 0.06 }, 0, 2.45, 0); tk.add(new RoundedBoxGeometry(3.66, 0.4, 10, 3, 0.16), { c: C.red, r: 0.25 }, 0, 1.45, 0); tk.add(box(1.2, 1, 7), { c: C.chrome, m: 1, r: 0.3 }, 0, 0.1, 0);
  const cars = 7, trains = 3, train = new THREE.InstancedMesh(tk.geometry(), kitMat(), cars * trains); train.castShadow = true; train.frustumCulled = false; g.add(train);

  /* Air traffic */
  const lanes = [road1, road2, new THREE.CatmullRomCurve3([V(-420, 26, -190), V(-200, 38, -190), V(-40, 42, -210), V(120, 36, -220), V(420, 48, -240)]), new THREE.CatmullRomCurve3([V(420, 60, -270), V(150, 50, -265), V(-60, 58, -262), V(-240, 50, -270), V(-460, 62, -280)]), new THREE.CatmullRomCurve3([V(-320, 30, -10), V(-120, 24, -46), V(-38, 28, -84), V(70, 27, -70), V(170, 36, 20), V(320, 50, 70)]), new THREE.CatmullRomCurve3([V(330, 24, -40), V(110, 27, -48), V(20, 22, -90), V(-90, 25, -130), V(-330, 34, -100)])];
  const perCol = q.cars, fleet = [C.red, C.marigold, C.ivory, C.teal].map((c) => { const ck = new Kit(); carParts(ck, c); const m = new THREE.InstancedMesh(ck.geometry(), kitMat(), perCol); m.frustumCulled = false; m.castShadow = true; g.add(m); return m; });
  const plan = []; fleet.forEach((m, ci) => { for (let i = 0; i < perCol; i++) { const l = i % lanes.length; plan.push({ m, i, l, u: R(), v: (0.010 + R() * 0.006) * (l > 3 ? 1.5 : 1), ox: (R() - 0.5) * 6, oy: l < 2 ? 2.2 + R() * 5 : (R() - 0.5) * 9, s: 1.0 + R() * 0.25 }); } });

  /* An airship, because the sky was going to waste */
  const ak = new Kit(); ak.add(lathe([[0.05, -34], [5, -28], [9.4, -12], [10, 0], [8.8, 14], [5, 26], [0.6, 33]], 36, 40), { c: C.ivory, r: 0.4 }, 0, 0, 0, 0, 0, Math.PI / 2); ak.add(lathe([[9.75, -9], [10.12, 0], [9.9, 4]], 36, 12), { c: C.red, r: 0.4 }, 0, 0, 0, 0, 0, Math.PI / 2, 1.005); ak.add(new RoundedBoxGeometry(15, 3, 4, 4, 1.2), { c: C.teal, w: 1, vs: 1, r: 0.3 }, -2, -10.4, 0);
  const af = new THREE.Shape(); af.moveTo(0, 0); af.quadraticCurveTo(6, 3, 11, 12); af.lineTo(15, 12); af.quadraticCurveTo(13, 4, 13, 0); const afg = new THREE.ExtrudeGeometry(af, { depth: 0.6, bevelEnabled: false }); for (let i = 0; i < 4; i++) { ak.add(afg, { c: C.red, r: 0.4 }, 0, 0, 0, i * 1.571, 0, 0); }
  const airship = ak.mesh(kitMat({ side: THREE.DoubleSide }), false); airship.scale.setScalar(0.62); g.add(airship);

  /* Water */
  const wsh = { name: 'Harbour', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uMir: { value: q.reflect ? 1 : 0 }, uDark: { value: 0 } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime,uMir,uDark; varying vec4 vUv; varying vec3 vW; ${NOISE}${SKY}
      float H(vec2 p){ return vn2(p*.16+uTime*.22)*1.1+vn2(p*vec2(.42,.5)-uTime*.33)*.45+vn2(p*1.3+uTime*.7)*.16; }
      void main(){ vec3 toC=cameraPosition-vW; float D=length(toC); vec3 v=toC/D; float e=.12+D*.002; vec2 p=vW.xz; float h=H(p); vec2 gr=vec2(H(p+vec2(e,0.))-h,H(p+vec2(0.,e))-h)/e; float at=1./(1.+D*.012); vec3 n=normalize(vec3(-gr.x*.34*at,1.,-gr.y*.34*at));
        float fr=.03+.97*pow(1.-max(dot(n,v),0.),4.2); vec3 r=reflect(-v,n); r.y=abs(r.y); vec3 sky=skyDay(r); vec3 mir=sky;
        if(uMir>.5){ vec2 s=vUv.xy/vUv.w; s+=n.xz*vec2(.30,.55)*(.35+.65*at); mir=texture2D(tDiffuse,clamp(s,.002,.998)).rgb; }
        vec3 deep=mix(vec3(.018,.155,.18),vec3(.05,.27,.29),h*.55); vec3 c=mix(deep,mir,clamp(fr*.95+.06,0.,1.)); float gl=pow(max(dot(r,AL_SUN),0.),220.); c+=vec3(1.,.82,.55)*gl*3.5;
        float k=.0085,a=.00145*exp(-k*cameraPosition.y),b=-k*v.y; float od=a*(abs(b)<1e-5?D:(1.-exp(-b*D))/b); vec3 fc=skyDay(normalize(vec3(-v.x,.015,-v.z))); c=mix(c,fc*(1.-uDark),1.-exp(-od)); gl_FragColor=vec4(c,1.); }` };
  const wg = new THREE.PlaneGeometry(5200, 5200); let water;
  if (q.reflect) water = new Reflector(wg, { shader: wsh, textureWidth: 1024, textureHeight: 576, clipBias: 0.02, multisample: 0 });
  else water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([wsh.uniforms, { textureMatrix: { value: new THREE.Matrix4() } }]), vertexShader: wsh.vertexShader, fragmentShader: wsh.fragmentShader }));
  water.rotation.x = -Math.PI / 2; water.position.y = -0.4; g.add(water);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), up = V(0, 1, 0), L = new THREE.Matrix4(), O = new THREE.Vector3(), rl = rail.getLength();
  const place = (m, i, c, u, ox, oy, s) => { c.getPointAt(u, P); c.getTangentAt(u, T); L.lookAt(O.set(0, 0, 0), T, up); Q.setFromRotationMatrix(L); O.crossVectors(T, up).normalize(); P.addScaledVector(O, ox); P.y += oy; m.setMatrixAt(i, M.compose(P, Q, S.setScalar(s))); };
  return { group: g, water, update(time, dark) {
    for (const p of plan) place(p.m, p.i, lanes[p.l], (p.u + time * p.v) % 1, p.ox, p.oy, p.s); fleet.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    for (let t = 0; t < trains; t++) for (let i = 0; i < cars; i++) place(train, t * cars + i, rail, (((t / trains + 0.055 + time * 0.011 - (i * 11.4) / rl) % 1) + 1) % 1, 0, 0, 1); train.instanceMatrix.needsUpdate = true;
    airship.position.set(128 + Math.sin(time * 0.03) * 34, 112 + Math.sin(time * 0.3) * 1.5, -340); airship.rotation.y = 0.35 + Math.PI;
    water.material.uniforms.uTime.value = time; water.material.uniforms.uDark.value = dark;
  } };
}
