// Camera, film look, and the invisible buttons that sit on top of the props.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CALM, LITE, clamp } from './felt.ts';
import { PHOTO, PIXELS } from './hostage.ts';
import { on } from './look.ts';
import { makeNibs } from './nibs.ts';
import { makeRoom } from './room.ts';

const el = document.querySelector<HTMLCanvasElement>('#c')!;
export const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: LITE, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
for (const [name, set] of [['lite', LITE], ['old-colour', !on('colour')], ['old-ui', !on('ui')]] as const) document.documentElement.classList.toggle(name, set);

const feed = new THREE.WebGLRenderTarget(LITE ? 512 : 800, LITE ? 384 : 600, { type: THREE.HalfFloatType, samples: LITE ? 0 : 2 });
export const nibs = makeNibs(PIXELS), room = makeRoom(feed.texture, PIXELS, PHOTO);
/** What shiny things see: a dark warm room with one lamp, a cold window and a row of bulbs. */
function den() {
  const s = new THREE.Scene(), lit = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide });
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), lit(0.34, 0.2, 0.17)));
  for (const [x, y, z, w, h, m] of [[-6, 5, 6, 5, 3.4, lit(14, 9, 5)], [8, 3, 3, 1.6, 5, lit(5, 7, 12)], [0, 5.9, 0, 5, 5, lit(3.4, 2.2, 1.5)], [0, -5.9, 0, 18, 18, lit(0.16, 0.07, 0.05)], ...Array.from({ length: 7 }, (_, i) => [-7 + i * 2.3, 1.2 + (i % 2) * 0.5, 9, 0.5, 0.5, lit(26, 15, 6)] as const)] as const) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p); }
  return s;
}
const env = new THREE.PMREMGenerator(renderer).fromScene(on('materials') ? den() : new RoomEnvironment(), on('materials') ? 0.02 : 0.04).texture;
room.scene.environment = nibs.scene.environment = env; nibs.scene.environmentIntensity = on('materials') ? 0.3 : 0.12;

export const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
let composer: EffectComposer | null = null, film: ShaderPass | null = null, bloom: UnrealBloomPass | null = null;
if (!LITE) {
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }));
  composer.addPass(new RenderPass(room.scene, camera));
  composer.addPass(bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), ...(on('grade') ? [0.34, 0.55, 1.05] : [0.38, 0.7, 1.0]) as [number, number, number]));
  film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time; varying vec2 u; float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
      void main(){ vec2 c=u-.5; float r=dot(c,c); vec3 v; v.r=texture2D(tDiffuse,u+c*r*.006).r; v.g=texture2D(tDiffuse,u).g; v.b=texture2D(tDiffuse,u-c*r*.006).b;
        gl_FragColor=vec4(v,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        v=gl_FragColor.rgb; float y=dot(v,vec3(.3,.59,.11)); ${on('grade')
      ? `v=mix(v,v*v*(3.-2.*v),.22); v=mix(v,v*vec3(.96,.96,1.09),(1.-smoothstep(0.,.35,y))*.7); v=mix(v,v*vec3(1.035,1.,.95),smoothstep(.45,1.,y)*.6); v+=vec3(.010,.007,.012)*(1.-y);
        float g=h(gl_FragCoord.xy+fract(time)*91.7)-.5; v+=g*.032*(1.-y*.6); v*=1.-smoothstep(.18,.7,r)*.62;`
      : `v=mix(v,v*vec3(.86,1.02,1.08),(1.-smoothstep(0.,.35,y))*.6); v=mix(v,v*vec3(1.06,1.,.9),smoothstep(.4,1.,y)*.7);
        float g=h(floor(gl_FragCoord.xy/1.5)+fract(time)*91.7)-.5; v+=g*.085*(1.-y*.6); v*=1.-smoothstep(.16,.62,r)*.85;`} gl_FragColor=vec4(v,1.); }`,
  });
  composer.addPass(film);
}

const look = new THREE.Vector3(), base = new THREE.Vector3(), aim = new THREE.Vector3(), eye = new THREE.Vector3();
let push = CALM ? 0 : 0.8, pushT = 0, rate = 2.6, trauma = 0, mx = 0, my = 0, px = 0, py = 0, dpr = Math.min(devicePixelRatio, LITE ? 1.25 : 1.5);
export let tall = false; const near = new THREE.Vector3();
/** The strip under the picture belongs to the captions, like the black bar under a film. Nothing in the room is ever drawn behind them. */
const vh = () => renderer.domElement.clientHeight;
function resize() {
  const w = innerWidth, h = vh(), a = w / h; tall = a < 0.85;
  camera.aspect = a; camera.fov = tall ? 38 : 34;
  if (tall) { base.set(0, 7.6, 17.6 * Math.max(1, 0.5 / a)); look.set(0, 2.95, 0.6); } else { base.set(0, 3.8, 14.1 * Math.max(1, 1.72 / a)); look.set(0, 2.55, 0); }
  camera.updateProjectionMatrix(); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer?.setPixelRatio(dpr); composer?.setSize(w, h); bloom?.setSize(w * dpr / 2, h * dpr / 2); room.layout(tall); dirty = true;
}
let dirty = true;
addEventListener('resize', resize);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; } });
/** 0: the whole room. 1: close to the monitor, with QUIT still in the picture. 2: his face fills the window, only for the opening. */
export const dolly = (v: number, speed = 2.6) => { pushT = v; rate = speed; };
export const shake = (v: number) => { if (!CALM) trauma = Math.min(1, trauma + v); };

// ---------- props as buttons ----------
interface Prop { b: HTMLButtonElement; o: THREE.Object3D; box: THREE.Box3 }
const props: Prop[] = [], holder = document.querySelector('#props')!;
export function prop(o: THREE.Object3D, label: string, act: (() => void) | null, under = false) {
  const b = document.createElement('button'); b.type = 'button'; const s = document.createElement('span'); s.textContent = label; b.append(s); if (under) b.className = 'under';
  if (act) b.addEventListener('click', act); holder.append(b); props.push({ b, o, box: new THREE.Box3() }); dirty = true;
  return Object.assign(b, { say: (t: string) => { s.textContent = t; }, gone: () => { b.remove(); props.splice(props.findIndex(p => p.b === b), 1); } });
}
const v = new THREE.Vector3(), LOW = new THREE.Vector3(0, -0.4, 0);
function place() {
  const high = vh(), dial = (1 - room.dial.getWorldPosition(v).add(LOW).project(camera).y) / 2 * high;
  for (const p of props) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const { min, max } = p.box.setFromObject(p.o);
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).project(camera); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * high; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (tall && p.b.classList.contains('stay')) y0 = Math.max(y0, Math.min(dial, y1 - 60)); // on a phone QUIT's glass stands in front of the red phone: the dial is the phone's, the lever and its base are QUIT's
    const w = Math.max(44, x1 - x0), h = Math.max(24, y1 - y0); Object.assign(p.b.style, { left: x0 + 'px', top: y0 + 'px', width: w + 'px', height: h + 'px' });
  }
}
export const moved = () => { dirty = true; };
/** Only these buttons work; the rest are not in the scene. Null brings them all back. */
export const only = (names: RegExp | null) => { for (const p of props) if (!p.b.dataset.off) p.b.hidden = !!names && !names.test(p.b.textContent ?? ''); dirty = true; };
addEventListener('keydown', e => { if (e.key === 'Tab') pushT = Math.min(pushT, 0); }); // somebody is looking for a control, so show them all

// A click on the monitor goes through the glass and into the basement.
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
export function patchUnder(cx: number, cy: number): number | null {
  ptr.set(cx / innerWidth * 2 - 1, 1 - cy / vh() * 2); ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObject(room.screen)[0]; if (!hit?.uv) return null;
  const c = hit.uv.clone().subScalar(0.5), q = c.multiplyScalar(1 + c.lengthSq() * 0.16); ptr.set(q.x * 2, q.y * 2); ray.setFromCamera(ptr, nibs.cam);
  for (const h of ray.intersectObjects(nibs.patches.map(p => p.g), true)) if (h.object.userData.patch !== undefined) return h.object.userData.patch as number;
  return null;
}

// ---------- frame ----------
const timer = new THREE.Timer(); timer.connect(document);
let still = 0, feedAt = 1, level = 0, spent = 0, counted = 0, lastAt = 0, bad = 0; const bornAt = performance.now(); export const perf = { frames: 0, dpr: () => dpr, level: () => level };
/** One notch cheaper each time the average falls under about 28 frames a second. Aims for a steady 30, never climbs back, so it cannot flicker. */
function stepDown() {
  level++;
  if (level === 1) { room.plainer(); dpr = Math.max(0.75, dpr - 0.25); } // the extras go first
  if (level === 2) { dpr = 0.75; for (const s of [room.scene, nibs.scene]) s.traverse(o => { const f = o as THREE.InstancedMesh; if (f.isInstancedMesh && (f.material as THREE.Material).customProgramCacheKey() === 'fuzz') f.count = Math.ceil(f.count / 2); }); }
  if (level === 3) for (const s of [room.scene, nibs.scene]) s.traverse(o => { const l = o as THREE.SpotLight; if (l.isSpotLight) l.shadow.autoUpdate = false; }); // shadows stay where they fell
  if (level === 4) { dpr = 0.6; feed.setSize(384, 288); }
  resize();
}
export function run(tick: (dt: number, now: number) => number) {
  resize();
  renderer.setAnimationLoop(() => {
    const t0 = performance.now(); if (level >= 2 && t0 - lastAt < 26) return; lastAt = t0; // an even 30 looks better than a wobbling 40
    timer.update(); const raw = timer.getDelta(), dt = clamp(raw, 0, 0.05), now = performance.now() / 1000;
    const mouth = tick(dt, now);
    feedAt += raw; const film30 = feedAt >= (level >= 4 ? 1 / 16 : 1 / 31); nibs.update(dt, mouth); room.update(dt, level < 3 && (!film30 || level >= 2)); // shadows and CCTV take turns
    const before = push + px + py;
    push += (pushT - push) * (1 - Math.exp(-(CALM ? 30 : rate) * dt)); px += ((CALM || tall ? 0 : mx) - px) * (1 - Math.exp(-3 * dt)); py += ((CALM || tall ? 0 : my) - py) * (1 - Math.exp(-3 * dt));
    trauma = Math.max(0, trauma - raw * 1.3); const k = trauma * trauma;
    const p1 = clamp(push), p2 = clamp(push - 1), tan = Math.tan(camera.fov * Math.PI / 360); room.setDim(p1);
    aim.set(tall ? 0.1 : -0.15, tall ? 2.3 : 2.35, 0); eye.copy(base).lerp(near.set(aim.x, 2.8, base.z * (tall ? 0.95 : 0.71)), p1); // QUIT stays in shot
    if (p2) { room.screen.getWorldPosition(near); const s = room.parts.tv.scale.x; aim.lerp(near, p2); near.z += s * 1.03 * Math.max(1.45 / tan, 1.91 / tan / camera.aspect); eye.lerp(near, p2); }
    camera.position.set(eye.x + px * 0.9 + Math.sin(now * 51) * k * 0.13, eye.y - py * 0.5 + Math.sin(now * 67) * k * 0.13, eye.z);
    eye.copy(look).lerp(aim, p1); camera.lookAt(eye); camera.rotateZ(Math.sin(now * 43) * k * 0.012); camera.updateMatrixWorld();
    const mv = Math.abs(push + px + py - before) > 1e-5 || k > 0; if (mv) still = 0; else still++;
    holder.classList.toggle('close', p1 > 0.05); holder.classList.toggle('moving', mv && Math.abs(pushT - push) > 0.02);
    if (dirty || (mv && perf.frames % 6 === 0) || still === 2) { place(); dirty = false; }
    // CAM 1 films at 30 frames a second, like it says on the tin. That is also half the work.
    if (film30) { feedAt = 0; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(feed); renderer.render(nibs.scene, nibs.cam); renderer.setRenderTarget(null); renderer.toneMapping = THREE.ACESFilmicToneMapping; }
    if (composer) { film!.uniforms.time.value = CALM ? 0.5 : now % 10; composer.render(raw); } else renderer.render(room.scene, camera);
    if (perf.frames === 40) { const was = renderer.getRenderTarget(); renderer.setRenderTarget(composer?.readBuffer ?? null); void renderer.compileAsync(room.scene, camera); renderer.setRenderTarget(was); } // the endings are prepared now, so they do not stutter when they come
    // drop resolution when the machine cannot keep up
    perf.frames++; if (raw < 0.25 && t0 - bornAt > 5000) { spent += raw; counted++; } // the first seconds are shader compiling, not the machine
    if (spent > 2.5) { if (spent / counted > (level >= 2 ? 0.041 : 0.036)) { if (++bad >= 2 && level < 4) { stepDown(); bad = 0; } } else bad = 0; spent = counted = 0; }
  });
}
