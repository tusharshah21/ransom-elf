// Camera, film look, and the invisible buttons that sit on top of the props.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CALM, LITE, breath, clamp } from './felt.ts';
import { PHOTO, PIXELS } from './hostage.ts';
import { on } from './look.ts';
import { makeNibs } from './nibs.ts';
import { makeRoom } from './room.ts';

const el = document.querySelector<HTMLCanvasElement>('#c')!;
await breath(); export const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: LITE, powerPreference: 'high-performance' });
await breath(); /* opening the graphics card alone takes a fifth of a second */ renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
/** Things with the same shader are drawn together. Every change of shader sends all the lights again, and there were 126 changes in a frame. */
const shaderOf = (m: THREE.Material) => ((renderer.properties.get(m) as { currentProgram?: { id: number } }).currentProgram?.id ?? 0);
renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || shaderOf(a.material) - shaderOf(b.material) || a.material.id - b.material.id || a.z - b.z || a.id - b.id);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
for (const [name, set] of [['lite', LITE], ['old-colour', !on('colour')], ['old-ui', !on('ui')]] as const) document.documentElement.classList.toggle(name, set);

const feed = new THREE.WebGLRenderTarget(LITE ? 512 : 800, LITE ? 384 : 600, { type: THREE.HalfFloatType, samples: LITE ? 0 : 2 });
/** What shiny things see: a dark warm room with one lamp, a cold window and a row of bulbs. */
function den() {
  const s = new THREE.Scene(), lit = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide });
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), lit(0.34, 0.2, 0.17)));
  for (const [x, y, z, w, h, m] of [[-6, 5, 6, 5, 3.4, lit(14, 9, 5)], [8, 3, 3, 1.6, 5, lit(5, 7, 12)], [0, 5.9, 0, 5, 5, lit(3.4, 2.2, 1.5)], [0, -5.9, 0, 18, 18, lit(0.16, 0.07, 0.05)], ...Array.from({ length: 7 }, (_, i) => [-7 + i * 2.3, 1.2 + (i % 2) * 0.5, 9, 0.5, 0.5, lit(26, 15, 6)] as const)] as const) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p); }
  return s;
}
/** Compiles in the background. Asking for a shader before it is ready is what used to freeze the page for seconds. `to` is what it will be drawn into, because that changes the shader. */
const ready = async (s: THREE.Object3D, cam: THREE.Camera, to: THREE.WebGLRenderTarget | null) => {
  const seen = new Set<string>(), jobs: Promise<unknown>[] = []; const each: THREE.Mesh[] = []; s.traverse(o => { const m = o as THREE.Mesh & { isInstancedMesh?: true; isPoints?: true; isSprite?: true }; if (m.isMesh || m.isPoints || m.isSprite) { const k = [m.material].flat().map(x => x.id) + (m.isInstancedMesh ? 'i' : ''); if (!seen.has(k)) { seen.add(k); each.push(m); } } });
  for (const o of each) { // one object at a time: all at once fills the queue, and then the page waits after all
    const one = { traverse: (f: (o: THREE.Object3D) => void) => f(o), traverseVisible: () => {} } as unknown as THREE.Object3D, was = renderer.getRenderTarget(); renderer.setRenderTarget(to); jobs.push(renderer.compileAsync(one, cam, s as THREE.Scene)); renderer.setRenderTarget(was); await idle();
  }
  await Promise.all(jobs);
};
const sheet = (m: THREE.Material[], flat = false) => { const g = new THREE.Group(), q = new THREE.PlaneGeometry(); if (flat) q.deleteAttribute('normal'); for (const x of m) g.add(new THREE.Mesh(q, x)); return g; };
/** Waits until the graphics card has done what it was given, without stopping the page. */
const idle = async () => { const gl = renderer.getContext() as WebGL2RenderingContext, f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (f) { while (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise(r => setTimeout(r, 4)); gl.deleteSync(f); } };
const pm = new THREE.PMREMGenerator(renderer), mixer = (pm as unknown as { _cubeMapGenerator: { render: (t: unknown, lod: number, m: THREE.Material) => void } })._cubeMapGenerator, blend = new Set<THREE.Material>();
const surroundings = () => pm.fromScene(on('materials') ? den() : new RoomEnvironment(), on('materials') ? 0.02 : 0.04).texture;
await breath(); mixer.render = (_t, _l, m) => { blend.add(m); }; surroundings(); delete (mixer as Partial<typeof mixer>).render; await breath(); await ready(sheet([...blend]), new THREE.PerspectiveCamera(), feed); // a dry run, only to learn which shaders it wants. three is pinned, and scripts/startup.mjs notices if this stops helping
const env = surroundings(); await breath();
export const nibs = await makeNibs(PIXELS); nibs.scene.environment = env; nibs.scene.environmentIntensity = on('materials') ? 0.3 : 0.12;
const nibsReady = ready(nibs.scene, nibs.cam, feed); // while the room is being built
export const room = await makeRoom(feed.texture, PIXELS, PHOTO); room.scene.environment = env;

export const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
let composer: EffectComposer | null = null, film: ShaderPass | null = null, bloom: UnrealBloomPass | null = null;
if (!LITE) {
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }));
  composer.addPass(new RenderPass(room.scene, camera));
  composer.addPass(bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), ...(on('grade') ? [0.34, 0.55, 1.05] : [0.38, 0.7, 1.0]) as [number, number, number]));
  film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, px: { value: new THREE.Vector2() }, sharp: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time, sharp; uniform vec2 px; varying vec2 u; float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
      void main(){ vec2 c=u-.5; float r=dot(c,c); vec3 v; v.r=texture2D(tDiffuse,u+c*r*.006).r; v.g=texture2D(tDiffuse,u).g; v.b=texture2D(tDiffuse,u-c*r*.006).b;
        vec3 d=v-.25*(texture2D(tDiffuse,u+vec2(px.x,0.)).rgb+texture2D(tDiffuse,u-vec2(px.x,0.)).rgb+texture2D(tDiffuse,u+vec2(0.,px.y)).rgb+texture2D(tDiffuse,u-vec2(0.,px.y)).rgb); v=max(v+clamp(d,-.12,.12)*sharp,0.); // fewer pixels, crisper edges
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
  camera.updateProjectionMatrix(); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); if (film) { film.uniforms.px.value.set(1 / (w * dpr), 1 / (h * dpr)); film.uniforms.sharp.value = clamp(1.6 - dpr, 0.35, 0.8); } composer?.setPixelRatio(dpr); composer?.setSize(w, h); bloom?.setSize(w * dpr / 2, h * dpr / 2); lastAt = 0; room.layout(tall); dirty = true;
}
let dirty = true, again = false; /** The strip for the captions has changed its height. */ export const refit = () => { again = true; };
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
  return Object.assign(b, { say: (t: string) => { s.textContent = t; dirty = true; }, gone: () => { b.remove(); props.splice(props.findIndex(p => p.b === b), 1); } });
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
  // a label stays inside the window, and never lies over QUIT
  const quit = props.find(p => p.b.classList.contains('stay'))?.b.getBoundingClientRect();
  for (const { b } of props) { const o = b.getBoundingClientRect(); if (!tall && quit && o.left < quit.left && o.right > quit.left && o.top < quit.bottom && o.bottom > quit.top) b.style.width = quit.left - o.left - 6 + 'px'; const s = b.firstElementChild as HTMLElement; s.style.setProperty('--dx', '0px'); const r = s.getBoundingClientRect(); if (!r.width) continue; const fit = (x: number) => clamp(x, 6, Math.max(6, innerWidth - r.width - 6)); let x = fit(r.left); const hits = (x: number) => !!quit && !b.classList.contains('stay') && x < quit.right && x + r.width > quit.left && r.top < quit.bottom && r.bottom > quit.top;
    if (hits(x)) x = [fit(quit!.right + 4), fit(quit!.left - r.width - 4)].filter(q => !hits(q)).sort((p, q) => Math.abs(p - r.left) - Math.abs(q - r.left))[0] ?? x; s.style.setProperty('--dx', x - r.left + 'px'); }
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
let cheaper = false, still = 0, feedAt = 1, level = 0, spent = 0, counted = 0, lastAt = 0, bad = 0; const bornAt = performance.now(); export const perf = { frames: 0, /** The opening may start: the picture runs smoothly. */ ready: false, took: [] as number[], dpr: () => dpr, level: () => level }; let tries = 0, sum = 0;
/** One notch cheaper each time the average falls under about 28 frames a second. Aims for a steady 30, never climbs back, so it cannot flicker. The signs stay readable: resolution goes last, and slowly. */
function stepDown() {
  level++; const all = (f: (o: THREE.Object3D) => void) => { for (const s of [room.scene, nibs.scene]) s.traverse(f); };
  if (level === 1) { room.plainer(); dpr = Math.min(dpr, 1); } // the extras go first
  if (level === 2) { feed.setSize(640, 480); all(o => { const f = o as THREE.InstancedMesh; if (f.isInstancedMesh && (f.material as THREE.Material).customProgramCacheKey() === 'fuzz') f.count = Math.ceil(f.count / 2); }); }
  if (level === 3) { dpr = Math.min(dpr, 0.85); all(o => { const l = o as THREE.SpotLight; if (l.isSpotLight) l.shadow.autoUpdate = false; }); } // shadows stay where they fell
  if (level === 4) { dpr = 0.7; feed.setSize(480, 360); }
  resize();
}
/** Everything the first frames need, a little at a time. */
export async function warm() {
  resize(); renderer.debug.checkShaderErrors = import.meta.env.DEV; const last = composer?.readBuffer ?? null; await nibsReady; await ready(room.scene, camera, last);
  if (bloom && film) { const b = bloom as unknown as Record<string, THREE.Material>; await ready(sheet([...bloom.separableBlurMaterials, b.compositeMaterial, b.materialHighPassFilter, b.blendMaterial, b._basic], true), camera, last); await ready(sheet([film.material], true), camera, null); }
  const maps = new Set<THREE.Texture>(); for (const s of [nibs.scene, room.scene]) s.traverse(o => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) for (const t of Object.values(m)) if (t?.isTexture && !t.isRenderTargetTexture) maps.add(t); });
  for (const t of maps) { renderer.initTexture(t); await idle(); }
  renderer.setRenderTarget(feed); renderer.render(nibs.scene, nibs.cam); await idle(); renderer.setRenderTarget(last); if (!tall) room.deal(true); room.update(0.05); /* with the cards and the shadows, so that nothing is left to prepare for the first real frame */ renderer.render(room.scene, camera); renderer.setRenderTarget(null); await idle(); composer?.render(0); await idle();
}
export function run(tick: (dt: number, now: number) => number) {
  renderer.setAnimationLoop(() => {
    const t0 = performance.now(); if (level >= 2 && t0 - lastAt < 26) return; lastAt = t0; // an even 30 looks better than a wobbling 40
    if (again) { again = false; resize(); } if (cheaper) { cheaper = false; stepDown(); } // before drawing, not after: a new size wipes the picture, and that was a black flash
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
    // drop resolution when the machine cannot keep up
    perf.frames++;
    // Behind the loading picture: is this good enough for the opening? If not, one notch cheaper and measure again.
    if (!perf.ready) { if (perf.frames > 12) { sum += raw; if (++tries === 24) { perf.took.push(Math.round(sum / 24 * 1000)); if (sum / 24 < 0.026 || level >= 3 || performance.now() - bornAt > 12e3) perf.ready = true; else cheaper = true; tries = sum = 0; perf.frames = 6; } } return; }
    if (raw < 0.25) { spent += raw; counted++; }
    if (spent > 1.2) { if (spent / counted > (level >= 2 ? 0.041 : 0.0315)) { if (++bad >= 2 && level < 4) { cheaper = true; bad = 0; } } else bad = 0; spent = counted = 0; }
  });
}
