import * as THREE from 'three';
import { U, SUN, track, sstep, clamp, lerp } from './core.js';
import { buildShip, DECKS } from './ship.js';
import { buildSky, buildEnvs } from './sky.js';
import { buildSmoke, buildClouds, buildFloor } from './puffs.js';
import { buildCity } from './city.js';
import { buildSpace, buildMoon } from './space.js';
import { buildPost } from './post.js';
import { landTexture } from './land.js';

/* The flight plan. t is the timeline the scroll position maps to:
   0 harbour · 1 lift-off · 1.6 climb · 2.1 above the weather · 3 orbit · 4-8 the five decks
   9.3 Halfway · 10.8 the bright part · 12 landing · 13 the hotel · 14 ticket counter */
const JUMP = 11.05; // the ship changes worlds while the bright part hides everything
const D = (k) => DECKS[k] - 24 + 2.35;

const K = {
  shipA: track([[0, 0, 24, 0], [0.62, 0, 24, 0], [1, 0, 96, 0], [1.35, 0, 250, 0], [1.7, 0, 430, 0], [2.15, 0, 640, 0], [2.6, 0, 1050, 0], [3, 0, 1500, 0], [8.5, 0, 1500, 0], [9.3, 560, 1580, -470], [10, 560, 1610, -760], [11.05, 560, 1610, -900]]),
  shipB: track([[11.05, 0, 260, 60], [11.5, 0, 205, 40], [12.1, 0, 78, 6], [12.6, 0, 24, 0], [15, 0, 24, 0]]),
  rot: track([[0, 0, 0, 0], [2, 0, 0.5, 0], [2.6, 0.05, 0.9, -0.12], [3, 0.16, 1.05, -0.36], [3.55, 0, 0, 0], [8.5, 0, 0, 0], [9.3, -0.95, 0.25, -0.75], [10.1, -1.42, 0, 0], [11.04, -1.42, 0.6, 0], [11.06, 0, 0.6, 0.0], [12.6, 0, 0, 0], [15, 0, 0, 0]]),
  cam: track([[0, -7, -13.5, 108], [0.5, -15, -20.6, 84], [0.8, -19, -23, 72], [1.05, -26, -58, 66], [1.35, -52, 18, 78], [1.7, -44, 26, 74], [2.15, -30, 15, 88], [2.6, -34, -40, 74], [3, -34, 16, 96], [3.5, 0, 12, 34], [4, 0, D('lounge') + 1.2, 18.4], [5, 0, D('dining') + 1.1, 18.4], [6, 0, D('cabins') + 1.0, 18.4], [7, 0, D('hold') + 1.0, 18.4], [8, 0, D('engine') + 1.0, 18.4], [8.55, 12, -2, 72], [9.3, 62, 20, 150], [10, -34, 16, 74], [10.8, -44, 12, 66], [11.04, -40, 10, 70], [11.06, -40, 10, 70], [11.5, 20, 10, 96], [12.1, 46, -30, 104], [12.6, 62, -10, 128], [13, 74, 4, 142], [14, 60, -13, 132], [15, 58, -14, 130]]),
  tgt: track([[0, 0, 0.5, 0], [0.5, 0, 1, 0], [0.8, 0, 0, 0], [1.05, 0, 0, 0], [1.35, 0, 0, 0], [1.7, 0, 0, 0], [2.15, 0, 6, 0], [2.6, 0, 2, 0], [3, 0, -2, 0], [3.5, 0, 6, 0], [4, 0, D('lounge') + 0.15, 0], [5, 0, D('dining') + 0.1, 0], [6, 0, D('cabins') + 0.1, 0], [7, 0, D('hold') + 0.1, 0], [8, 0, D('engine') + 0.1, 0], [8.55, 0, 2, 0], [9.3, 74, 4, -90], [10, 0, 2, -8], [10.8, 0, 2, -4], [11.04, 0, 0, 0], [11.06, 0, 0, 0], [11.5, 0, -8, 0], [12.1, -16, -26, 0], [12.6, -34, 0, -20], [13, -44, 6, -30], [14, -34, 34, -40], [15, -34, 35, -40]]),
  fov: track([[0, 30], [1.05, 38], [1.7, 42], [2.6, 36], [3, 32], [3.5, 30], [4, 32], [8, 32], [9.3, 36], [10.8, 44], [11.5, 38], [12.6, 34], [15, 36]]),
  shift: track([[0, 0.37, -0.02], [0.8, 0.32, 0], [1.05, 0.33, 0], [1.4, 0.36, -0.13], [1.7, 0.36, -0.04], [2.15, 0.36, 0], [2.6, 0.32, 0], [3, 0.36, 0.05], [3.5, 0.32, 0], [4, 0.40, 0], [8, 0.40, 0], [8.55, 0.25, 0], [9.3, 0.2, 0], [10, 0.26, 0.04], [10.8, 0.32, 0.12], [11.5, 0.2, 0], [12.6, 0.12, 0], [15, 0.12, 0]]),
  thrust: track([[0, 0], [0.36, 0], [0.62, 1], [2.2, 1], [2.8, 0.45], [3.1, 0], [8.4, 0], [8.8, 0.35], [9.7, 0.2], [10.2, 0.7], [11.0, 0.8], [11.5, 0.5], [12.45, 0.55], [12.62, 0], [15, 0]]),
  cool: track([[0, 0], [2.2, 0], [2.9, 1], [11, 1], [15, 0.6]]),
  open: track([[0, 0], [3.3, 0], [3.85, 1], [8.05, 1], [8.45, 0], [15, 0]]),
  space: track([[0, 0], [1.3, 0], [1.8, 0.28], [2.15, 0.72], [2.6, 1], [15, 1]]),
  cross: track([[0, 0], [9.75, 0], [10.35, 1], [11.15, 1], [11.6, 0], [15, 0]]),
  tilt: track([[0, 0.8], [0.8, 0.35], [1.7, 0.6], [2.6, 0], [8.5, 0], [9.3, 0.55], [10, 0], [12.6, 0.5], [13, 0.8], [14, 0.35], [15, 0.35]]),
  bloom: track([[0, 0.14], [0.7, 0.24], [2.6, 0.26], [4, 0.2], [9.3, 0.26], [10.8, 0.13], [12, 0.22], [15, 0.24]]),
  exp: track([[0, 1.16], [1.2, 1.08], [2.6, 1.0], [4, 1.0], [10.4, 1.0], [15, 1.05]]),
  sun: track([[0, 2.7], [2.6, 2.9], [4, 1.1], [8, 1.1], [9.3, 3.0], [10.4, 1.6], [11.4, 3.0], [15, 3.3]]),
  env: track([[0, 0.8], [2, 0.75], [2.6, 0.7], [4, 0.36], [8, 0.36], [9.3, 0.55], [10.5, 0.7], [11.6, 0.5], [15, 0.5]]),
  deck: track([[0, D('lounge')], [4, D('lounge')], [5, D('dining')], [6, D('cabins')], [7, D('hold')], [8, D('engine')], [15, D('engine')]]),
  // portrait screens: ship centred, pulled back, copy above or below
  mpull: track([[0, 1.62], [0.8, 1.3], [1.4, 1.3], [3, 1.45], [3.5, 1.25], [4, 1.22], [8, 1.22], [8.55, 1.4], [9.3, 1.75], [10, 1.3], [12.6, 1.3], [13, 1.5], [15, 1.25]]),
  mshift: track([[0, -0.36], [0.8, -0.2], [1.05, 0.12], [1.4, 0.2], [2.15, 0.22], [3, 0.24], [3.5, 0.3], [4, 0.38], [8, 0.38], [8.55, 0.3], [9.3, 0.3], [10, 0.25], [11.5, 0.2], [13, 0.22], [15, 0.1]]),
};

export async function createWorld(canvas, { quality, step = () => {}, onSlow = () => {} }) {
  const hi = quality === 'high', q = { reflect: hi, msaa: hi ? 4 : 2, cars: hi ? 26 : 12, moonGrid: hi ? 340 : 190 };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.8, 7000); scene.fog = new THREE.FogExp2(0x000000, 0.00145);
  const idle = () => new Promise((r) => setTimeout(r, 0));

  const sky = buildSky(); scene.add(sky); const envs = buildEnvs(renderer); step(0.16); await idle();
  const ship = buildShip(); scene.add(ship.ship); step(0.32); await idle();
  const city = buildCity(q); scene.add(city.group); step(0.52); await idle();
  const smoke = buildSmoke(hi ? 260 : 120, hi ? 11 : 6); scene.add(smoke.mesh); const clouds = buildClouds(hi ? 760 : 360, hi ? 8 : 5); const floor = buildFloor(); scene.add(clouds, floor); step(0.6); await idle();
  const land = landTexture();
  const space = buildSpace(land); space.group.position.set(0, 1500, 0); space.earth.position.set(0, -1764, 0); space.air.position.copy(space.earth.position); space.station.position.set(690, 92, -620); space.station.rotation.set(0.22, -0.62, 0.1); scene.add(space.group); step(0.72); await idle();
  const moon = buildMoon(land, q); scene.add(moon.group); step(0.86); await idle();

  const sun = new THREE.DirectionalLight('#ffe7c2', 4); sun.castShadow = true; sun.shadow.mapSize.set(hi ? 3072 : 1536, hi ? 3072 : 1536); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06; sun.shadow.radius = 3; scene.add(sun, sun.target);
  const fill = new THREE.HemisphereLight('#bfe3e6', '#6d5c4a', 0.35); scene.add(fill);
  const post = buildPost(renderer, scene, camera, q);

  let W = 1, H = 1, dpr = 1, t = 0, mx = 0, my = 0, px = 0, py = 0, port = 0, shR = 0, curEnv = null;
  const S = new THREE.Vector3(), cp = new THREE.Vector3(), tg = new THREE.Vector3(), sph = new THREE.Spherical();
  function resize(w, h, ratio) { W = w; H = h; dpr = ratio; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); post.size(w, h, dpr); camera.aspect = w / h; port = 1 - sstep(0.75, 1.15, w / h); }

  function pose(time) {
    const s = t < JUMP ? K.shipA(t) : K.shipB(t); S.set(s[0], s[1], s[2]); ship.ship.position.copy(S); const r = K.rot(t); const thrust = K.thrust(t), open = K.open(t), cross = K.cross(t), spc = K.space(t);
    const calm = 1 - sstep(3.2, 3.6, t) * (1 - sstep(8.3, 8.7, t)); ship.ship.rotation.set(r[0] + Math.sin(time * 0.5) * 0.012 * spc * calm, r[1] + (t > 9.8 && t < 11.05 ? time * 0.1 : 0), r[2] + Math.sin(time * 0.37) * 0.02 * spc * calm * (t < 12.4 ? 1 : 0), 'ZXY');
    const c = K.cam(t), g = K.tgt(t), sh = K.shift(t), pull = lerp(1, K.mpull(t), port);
    cp.set(c[0], c[1], c[2]); tg.set(g[0], g[1], g[2]); if (port) { const st = sstep(8.7, 9.2, t) * (1 - sstep(9.5, 9.95, t)); tg.x += port * st * 26; cp.x += port * st * 26; cp.x *= 1 - 0.72 * port * sstep(9.9, 10.3, t) * (1 - sstep(11.3, 11.5, t)); } cp.sub(tg).multiplyScalar(pull);
    sph.setFromVector3(cp); const amp = open > 0.5 ? 0.13 : 0.05; sph.theta -= px * amp; sph.phi = clamp(sph.phi - py * amp * 0.55, 0.05, 3.09); cp.setFromSpherical(sph).add(tg).add(S); tg.add(S);
    if (t < 2.05) cp.y = Math.max(cp.y, 2.6); if (t > 12.2) cp.y = Math.max(cp.y, 6);
    const q1 = thrust * (1 - sstep(1.2, 2.2, t)) * sstep(0.4, 0.6, t) * 0.24 + cross * 0.1; cp.x += Math.sin(time * 61) * q1; cp.y += Math.sin(time * 53 + 2) * q1; 
    camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(tg); camera.rotateZ((1 - sstep(1.0, 1.5, t)) * 0 + sstep(2.4, 3, t) * (1 - sstep(3, 3.5, t)) * 0.05);
    camera.fov = K.fov(t) * lerp(1, 1.12, port); camera.updateProjectionMatrix(); const sx = sh[0] * (1 - port), sy = lerp(sh[1], K.mshift(t), port); camera.projectionMatrix.elements[8] -= sx; camera.projectionMatrix.elements[9] -= sy; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    U.time.value = time; U.space.value = spc; U.cross.value = cross; U.moonSky.value = 1 - sstep(1.1, 1.9, t); U.rush.value = time * 0.36 + t * 1.4; U.axis.value.set(0, 0, -1);
    const inCity = t < 1.86, deckA = sstep(1.42, 1.74, t) * (1 - sstep(2.35, 2.62, t)); floor.visible = deckA > 0.002; floor.material.uniforms.uA.value = deckA; const inSpace = t > 2.05 && t < 10.36, inMoon = t >= JUMP; city.group.visible = inCity && cross < 0.99; clouds.visible = t > 0.9 && t < 2.62; space.group.visible = inSpace; space.group.position.y = Math.min(S.y, 1500); space.station.visible = t > 8.05; moon.group.visible = inMoon;
    space.setFade(sstep(2.3, 2.75, t), sstep(1744.5, 1750, Math.hypot(cp.x, cp.y - space.group.position.y + 1764, cp.z))); // no haze shell while we are still inside it scene.fog.density = 0.00145 * (1 - sstep(1.9, 2.4, t)); scene.fog.color.r = sstep(1.35, 2.5, t) * 0.93;
    if (inCity) { city.update(time, scene.fog.color.r);  } if (inSpace) space.update(time); if (inMoon) moon.update(time);
    smoke.update(t, S.y - 24, time, thrust * (1 - sstep(1.0, 1.7, t)));
    ship.update(time, { thrust, openAmt: open, deckY: K.deck(t), cool: K.cool(t) });

    const e = cross > 0.5 && t < 11.3 ? 'bright' : t < 1.75 ? 'day' : t < 2.35 ? 'high' : t < 11.05 ? 'orbit' : 'moon'; if (e !== curEnv) { scene.environment = envs[e]; curEnv = e; } scene.environmentIntensity = K.env(t);
    sun.color.set(cross > 0.5 ? '#ffb46a' : inMoon ? '#fff0da' : '#ffe4bd'); sun.intensity = K.sun(t); fill.intensity = t < 2.2 ? 0.25 : open > 0.3 ? 0.5 : 0.08;
    const wantR = open > 0.02 ? 15 : inMoon ? 150 : t > 8.8 && t < 10.2 ? 120 : t < 1.2 ? 96 : 40; if (wantR !== shR) { shR = wantR; const cam = sun.shadow.camera; cam.left = cam.bottom = -shR; cam.right = cam.top = shR; cam.near = 1; cam.far = 700; cam.updateProjectionMatrix(); }
    if (inMoon) sun.target.position.set(-30, 10, -24); else if (open > 0.02) sun.target.position.set(S.x, S.y + K.deck(t), S.z); else if (t > 8.8 && t < 10.2) sun.target.position.set(690, 1592, -620); else sun.target.position.copy(S);
    sun.position.copy(sun.target.position).addScaledVector(open > 0.02 ? SUN2 : SUN, 320); sun.target.updateMatrixWorld();
    post.bloom.strength = K.bloom(t); post.lens.uniforms.uTilt.value = hi ? K.tilt(t) : 0; post.lens.uniforms.uExp.value = K.exp(t); post.lens.uniforms.uTime.value = time;
  }
  const SUN2 = new THREE.Vector3(-0.42, 0.42, 0.8).normalize();

  return {
    renderer, scene, camera, post, resize, get t() { return t; }, get dpr() { return dpr; },
    pointer(x, y) { mx = x; my = y; },
    frame(nt, time, dt) { t = nt; const k = 1 - Math.exp(-dt * 3); px += (mx - px) * k; py += (my - py) * k; pose(time); post.comp.render(dt); },
    async warm() { // compile everything before the curtain goes up, so nothing hitches mid-flight
      const vis = []; scene.traverse((o) => { vis.push([o, o.visible, o.frustumCulled]); o.visible = true; }); scene.environment = envs.day; await renderer.compileAsync(scene, camera); vis.forEach(([o, v]) => { o.visible = v; });
      for (const s of [0, 1, 1.8, 2.4, 4, 9.3, 10.8, 13]) { t = s; pose(1); post.comp.render(0.016); await idle(); } step(1); },
  };
}
