import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/* Lens and grade: bloom, soft miniature focus top and bottom, a little halation, fine grain. */
export function buildPost(renderer, scene, camera, q) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.msaa }), comp = new EffectComposer(renderer, rt);
  comp.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.35, 0.6, 1.15); comp.addPass(bloom);
  const lens = new ShaderPass({ name: 'Lens', uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2() }, uTime: { value: 0 }, uTilt: { value: 0 }, uFocus: { value: 0.5 }, uExp: { value: 1 }, uFade: { value: 0 }, uShake: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTime,uTilt,uFocus,uExp,uFade; varying vec2 vUv;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      vec3 neutral(vec3 c){ const float s=.76,d=.15; float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<s) return c; float k=1.-s; float n=1.-k*k/(p+k-s); c*=n/p; float g=1.-1./(d*(p-n)+1.); return mix(c,vec3(n),g); }
      vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); }
      void main(){ vec2 u=vUv; vec2 c=u-.5; float r2=dot(c,c); float asp=uRes.x/uRes.y;
        float ca=.0011*r2*4.; vec3 col; float b=uTilt*smoothstep(.24,.72,abs(u.y-uFocus)); 
        if(b>.003){ vec3 s=vec3(0.); float w=0.; float j=h(gl_FragCoord.xy)*6.28; for(int i=0;i<20;i++){ float f=float(i)+.5; float a=f*2.39996+j; float rr=sqrt(f/20.)*b*.0105; vec3 t=min(texture2D(tDiffuse,u+vec2(cos(a)/asp,sin(a))*rr).rgb,vec3(6.)); float ww=1.+dot(t,vec3(.2)); s+=t*ww; w+=ww; } col=s/w; }
        else col=vec3(texture2D(tDiffuse,u+c*ca).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-c*ca).b);
        col*=uExp; col*=1.-.42*smoothstep(.18,.85,r2*1.5); col=neutral(col); 
        float l=dot(col,vec3(.25,.6,.15)); col=mix(col,col*vec3(.90,1.0,1.03)+vec3(0.,.0035,.006),1.-smoothstep(0.,.4,l)); col=mix(vec3(l),col,1.07);
        col=srgb(clamp(col,0.,1.)); float g=h(gl_FragCoord.xy+fract(uTime*7.)*917.)-.5; col+=g*mix(.022,.012,l); col=mix(col,vec3(.047,.157,.192),uFade); gl_FragColor=vec4(col,1.); }` });
  comp.addPass(lens);
  return { comp, bloom, lens, size(w, h, dpr) { comp.setPixelRatio(dpr); comp.setSize(w, h); lens.uniforms.uRes.value.set(w * dpr, h * dpr); } };
}
