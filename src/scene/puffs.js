import * as THREE from 'three';
import { U, NOISE, SUN, rng, sstep, clamp } from './core.js';

/* Cotton-wool vapour: instanced balls with soft, wrapped light. Launch smoke and clouds share it. */
function puffMaterial(uni) {
  return new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.time, uSun: { value: SUN }, ...uni }, fog: true, transparent: true,
    vertexShader: `attribute vec4 aP; varying vec3 vN; varying vec3 vW; varying float vA; varying float vS; uniform float uTime; ${NOISE}
      float B(vec3 n){ vec3 q=n*1.9+aP.x*31.+uTime*.05; float a=abs(vn3(q)*2.-1.); float b=abs(vn3(q*2.3+4.)*2.-1.); float c=abs(vn3(q*5.1+9.)*2.-1.); return a*.46+b*.20+c*.055; }
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vec3 n=normalize(position); vec3 tx=normalize(cross(n,abs(n.y)>.9?vec3(1,0,0):vec3(0,1,0))),ty=cross(n,tx); float w=B(n); vec3 p=n*(.70+w*.62); vec3 a1=normalize(n+tx*.09),b1=normalize(n+ty*.09); vec3 pa=a1*(.70+B(a1)*.62),pb=b1*(.70+B(b1)*.62); vec3 nn=normalize(cross(pa-p,pb-p)); if(dot(nn,n)<0.) nn=-nn; vec4 wp=modelMatrix*instanceMatrix*vec4(p,1.); vW=wp.xyz; vS=w;
        vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*mix(n,nn,.8)); vA=aP.y; vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uNear; uniform vec3 uSun; uniform vec3 uLit,uShade,uUnder; uniform float uHeat; uniform vec3 uHeatPos; varying vec3 vN,vW; varying float vA,vS;
      #include <common>
      #include <fog_pars_fragment>
      void main(){ vec3 n=normalize(vN); vec3 v=normalize(cameraPosition-vW); float l=dot(n,uSun)*.5+.5; l=smoothstep(.18,.92,l); vec3 c=mix(uShade,uLit,l); c=mix(c,uUnder,smoothstep(.15,-.9,n.y)*.55); c*=.80+.62*vS;
        float rim=pow(1.-max(dot(n,v),0.),2.5); c+=uLit*rim*.12*(l+.2);
        if(uHeat>0.){ float d=length(vW-uHeatPos); c+=vec3(1.,.34,.07)*uHeat*exp(-d*.05)*(1.-.5*max(n.y,0.))*1.5; }
        float a=vA*smoothstep(.0,.34,max(dot(n,v),0.))*smoothstep(uNear*.45,uNear,length(cameraPosition-vW)); if(a<.01) discard; gl_FragColor=vec4(c,a);
        #include <fog_fragment>
      }`,
  });
}

/* Launch smoke is a pure function of the timeline, so scrolling back un-launches the rocket. */
export function buildSmoke(n, detail) {
  const g = new THREE.IcosahedronGeometry(1, detail), r = rng(8), aP = new Float32Array(n * 4), seeds = [];
  const m = new THREE.InstancedMesh(g, puffMaterial({ uLit: { value: new THREE.Color(0.80, 0.73, 0.61) }, uShade: { value: new THREE.Color(0.22, 0.32, 0.36) }, uUnder: { value: new THREE.Color(0.34, 0.25, 0.21) }, uHeat: { value: 0 }, uNear: { value: 46 }, uHeatPos: { value: new THREE.Vector3(0, 6, 0) } }), n);
  for (let i = 0; i < n; i++) seeds.push({ a: r() * 6.283, b: r(), c: r(), d: r(), col: i < n * 0.3 });
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); m.frustumCulled = false; m.renderOrder = 3;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  return { mesh: m, update(t, shipBase, time, heat) {
    m.visible = t > 0.3 && t < 2.1; if (!m.visible) return;
    m.material.uniforms.uHeat.value = heat; m.material.uniforms.uHeatPos.value.set(0, Math.min(shipBase, 60) + 2, 0);
    for (let i = 0; i < n; i++) {
      const k = seeds[i];
      if (k.col) { // the column hanging under the ship
        const h = k.b, y = 6 + h * Math.max(shipBase - 22, 0); const age = clamp((shipBase - y) / 160); const born = shipBase > 24 ? 1 : 0; const sc = (3.4 + age * 13) * (0.7 + k.c * 0.6) * born;
        p.set(Math.cos(k.a + time * 0.1) * (1 + age * 9) * k.d, y, Math.sin(k.a + time * 0.1) * (1 + age * 9) * k.d); s.setScalar(Math.max(sc, 0.0001)); aP[i * 4 + 1] = clamp(age * 9) * (1 - age * 0.35);
      } else { // the roll across the pad
        const birth = 0.36 + k.b * 0.5, age = clamp((t - birth) / 0.9); const e = 1 - Math.pow(1 - age, 2.4), rad = 5 + e * (34 + k.c * 64);
        const sc = (2.2 + e * 16) * (0.65 + k.d * 0.7); p.set(Math.cos(k.a) * rad, 2.0 + sc * 0.34 + e * e * 12 * k.d, Math.sin(k.a) * rad); s.setScalar(age > 0 ? sc : 0.0001); aP[i * 4 + 1] = age > 0 ? clamp(age * 14) * 0.98 * (1 - sstep(0.75, 1, age) * 0.5) : 0;
      }
      aP[i * 4] = k.c; q.setFromAxisAngle(p.clone().normalize(), k.a + time * 0.06 * (k.d - 0.5)); m.setMatrixAt(i, M.compose(p, q, s));
    }
    m.instanceMatrix.needsUpdate = true; g.attributes.aP.needsUpdate = true;
  } };
}

export function buildClouds(n, detail) {
  const g = new THREE.IcosahedronGeometry(1, detail), r = rng(21), aP = new Float32Array(n * 4);
  const m = new THREE.InstancedMesh(g, puffMaterial({ uLit: { value: new THREE.Color(0.86, 0.80, 0.70) }, uShade: { value: new THREE.Color(0.20, 0.38, 0.44) }, uUnder: { value: new THREE.Color(0.26, 0.36, 0.40) }, uHeat: { value: 0 }, uNear: { value: 40 }, uHeatPos: { value: new THREE.Vector3() } }), n);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); let i = 0;
  while (i < n) { // cumulus heaps: a big flat-bottomed heart with smaller billows on top
    const a = r() * 6.283, near = i < n * 0.32, d = near ? 34 + r() * 120 : 160 + Math.pow(r(), 0.7) * 1500, cx = Math.cos(a) * d, cz = Math.sin(a) * d - 60, cy = near ? 390 + r() * 90 : 415 + r() * 40, S = near ? 9 + r() * 9 : 22 + d * 0.045 * (0.6 + r()), cnt = 9 + Math.floor(r() * 9);
    for (let j = 0; j < cnt && i < n; j++, i++) { const u = r() * 6.283, v = Math.sqrt(r()); const h = (1 - v) * S * (0.5 + r() * 0.9); p.set(cx + Math.cos(u) * v * S * 2.3, cy + h, cz + Math.sin(u) * v * S * 1.5); s.setScalar(S * (0.42 + (1 - v) * 0.62) * (0.8 + r() * 0.4)); s.y *= 0.82; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.283); m.setMatrixAt(i, M.compose(p, q, s)); aP[i * 4] = r(); aP[i * 4 + 1] = 0.97; }
  }
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); m.frustumCulled = false; m.renderOrder = 4; return m;
}

/* The weather: a white floor the ship breaks through on the way up */
export function buildFloor() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(4200, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.time, uA: { value: 0 }, uSun: { value: SUN } }, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vW;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime,uA; uniform vec3 uSun; varying vec3 vW; ${NOISE}
      #include <common>
      #include <fog_pars_fragment>
      float F(vec2 p){ float a=1.-abs(fbm2(p*.0048+uTime*.004)*2.-1.); float b=1.-abs(vn2(p*.022+3.)*2.-1.); return a*.80+b*.13+vn2(p*.07)*.03; }
      void main(){ vec2 p=vW.xz; float h=F(p); vec2 e=vec2(9.,0.); vec3 n=normalize(vec3(-(F(p+e)-h)*5.,1.,-(F(p+e.yx)-h)*5.)); float l=smoothstep(-.1,.95,dot(n,uSun));
        vec3 c=mix(vec3(.20,.40,.47),vec3(.88,.82,.72),l); c*=.72+.42*h; float a=uA*smoothstep(4200.,2600.,length(p)); a*=mix(smoothstep(.36,.62,h+uA*.45),1.,uA*uA);
        gl_FragColor=vec4(c,a);
        #include <fog_fragment>
      }`,
  }));
  m.position.y = 404; m.renderOrder = 2; m.frustumCulled = false; return m;
}
