// Particles worked out from the time alone: a fixed number, nothing stored, nothing to clean up.
import * as THREE from 'three';
import { CALM, LITE, canvas, rnd, tex } from './felt.ts';

const soft = (stops: [number, string][]) => tex(canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [at, c] of stops) q.addColorStop(at, c); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
const dot = soft([[0, '#fff'], [0.35, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]), puff = soft([[0, 'rgba(255,255,255,.5)'], [0.5, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']]);
/** A few curled hairs, for wool that has just been stabbed with a needle. */
const hair = tex(canvas(64, 64, g => { g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = rnd() * 6.3, b = a + 2 + rnd() * 2; g.lineWidth = 1.5 + rnd() * 2; g.beginPath(); g.moveTo(32 + Math.cos(a) * 25, 32 + Math.sin(a) * 25); g.quadraticCurveTo(32 + rnd() * 20 - 10, 32 + rnd() * 20 - 10, 32 + Math.cos(b) * 22, 32 + Math.sin(b) * 22); g.stroke(); } }));

export type Bits = THREE.Points & { t: { value: number }; paint: { value: THREE.Color[] } };
/** `move` sets p (place), s (size), f (strength) and c (colour) from t (seconds), r (three dice between 0 and 1) and w (a fourth). */
function bits(parent: THREE.Object3D, n: number, map: THREE.Texture, move: string, glow = true): Bits {
  const g = new THREE.BufferGeometry(), t = { value: 0 }, px = { value: 1 }, paint = { value: [new THREE.Color('#fff'), new THREE.Color('#fff')] };
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, rnd), 3)); g.setAttribute('w', new THREE.BufferAttribute(Float32Array.from({ length: n }, rnd), 1));
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { t, px, paint, map: { value: map } }, transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `attribute float w; uniform float t,px; uniform vec3 paint[2]; varying vec4 k; float hh(float x){return fract(sin(x*91.7)*4375.5);} void main(){ vec3 r=position,p=vec3(0.),c=vec3(1.); float s=.1,f=1.; ${move} vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=s*px/max(.1,-m.z); k=vec4(c,f); }`,
    fragmentShader: 'uniform sampler2D map; varying vec4 k; void main(){ vec4 q=texture2D(map,gl_PointCoord); gl_FragColor=vec4(k.rgb,k.a*q.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  o.frustumCulled = false; const size = new THREE.Vector2(); o.onBeforeRender = (r, _s, cam) => { px.value = (r.getRenderTarget()?.height ?? r.getDrawingBufferSize(size).y) / 2 * (cam as THREE.PerspectiveCamera).projectionMatrix.elements[5]; };
  parent.add(o); return Object.assign(o, { t, paint });
}
/** White hot, then orange, then gone, falling as they go. */
export const sparks = (parent: THREE.Object3D) => bits(parent, LITE ? 30 : 56, dot, 'float a=t*(1.5+w)+r.x, l=fract(a), i=floor(a)+r.y*50., T=l*.55; vec3 v=vec3(hh(i)*2.6-1.3,hh(i+.3)*2.1-.3,hh(i+.7)*1.3); p=v*T-vec3(0.,2.4*T*T,0.); s=(.045+.06*w)*(1.-l*.6); f=1.-l*l; c=mix(vec3(3.4,2.6,1.5),vec3(2.2,.6,.12),l);');
export const smoke = (parent: THREE.Object3D) => bits(parent, 16, puff, 'float l=fract(t*.24+w); p=vec3(sin(l*5.+t*.35)*.2*l+(r.x-.5)*.1-l*.25,.05+l*1.25,(r.z-.5)*.1); s=.16+l*.62; f=smoothstep(0.,.12,l)*(1.-l)*.34; c=mix(vec3(.62,.42,.32),vec3(.2,.17,.2),min(1.,l*2.));', false);
/** Dust hangs everywhere, but it is only seen where the beam from `a` to `b` lights it. */
export const dust = (parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => { const v3 = (v: THREE.Vector3) => 'vec3(' + v.toArray().map(x => x.toFixed(3)) + ')'; return bits(parent, LITE ? 50 : 210, dot, 'p=vec3(r.x*12.-6.+sin(t*.11+w*40.)*.4,fract(r.y-t*.006*(1.+w))*6.5,r.z*6.-1.+cos(t*.09+w*30.)*.3); vec3 d=normalize(' + v3(b.clone().sub(a)) + '),q=p-' + v3(a) + '; float o=length(q-d*dot(q,d)); s=.028+.03*w; f=smoothstep(2.5,.3,o)*(.45+.35*sin(t*(.4+w)+r.x*40.))*.9; c=vec3(1.,.8,.58);'); };
/** One puff of wool, in the two colours of the new patch. Set t to 0 to start it; it is over at 2.4. */
export const fluff = (parent: THREE.Object3D) => { const o = bits(parent, LITE ? 22 : 44, hair, 'float T=t*(.8+.4*w),e=1.-exp(-3.2*T); vec3 v=vec3(r.x*2.-1.,r.y*1.7-.5,.25+r.z*.8); p=v*e*.62+vec3(sin(T*4.+w*20.)*.05,-.16*T*T,0.); s=.07+.1*w; f=smoothstep(2.3,1.2,t)*.95; c=paint[w<.5?0:1]*1.15;', false); o.t.value = 9; o.visible = false; return o; };

/** Paper squares thrown up from the desk. Each follows one formula from the throw to the place where it lies. */
export function confetti(parent: THREE.Object3D, colours: string[]) {
  const n = LITE ? 160 : 420, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(0.11, 0.16), t = { value: 0 }; g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = n;
  const c = new THREE.Color(); g.setAttribute('tint', new THREE.InstancedBufferAttribute(Float32Array.from(Array.from({ length: n }, () => c.set(colours[Math.floor(rnd() * colours.length)]).toArray()).flat()), 3)); g.setAttribute('r', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, rnd), 4));
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t }, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 tint; attribute vec4 r; uniform float t; varying vec3 c; void main(){ float e=(1.-exp(-1.5*t))/1.5; vec3 v=vec3(r.x*12.-6.,7.+r.y*9.,r.z*7.5-6.); vec3 p=vec3((r.w-.5)*.8,.8,4.2)+v*e; p.y+=3.333*e-3.333*t; p.x+=sin(t*3.+r.w*40.)*.16*smoothstep(0.,1.,p.y);
      float air=smoothstep(.04,.5,p.y); if(p.z<6.7) p.y=max(p.y,.04+r.w*.012); float a=mix(1.5708,r.w*6.+t*6.,air),b=r.x*6.+t*4.*air; vec3 q=vec3(position.x*cos(b)-position.y*sin(b),position.x*sin(b)+position.y*cos(b),0.); q=vec3(q.x,q.y*cos(a),q.y*sin(a)); c=tint*(.3+.6*abs(sin(a))); gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q,1.); }`,
    fragmentShader: 'varying vec3 c; void main(){ gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  o.frustumCulled = false; o.visible = false; parent.add(o); return { o, throw: () => { t.value = CALM ? 30 : 0; o.visible = true; }, tick: (dt: number) => { t.value += dt; } };
}
