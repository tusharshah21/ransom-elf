// NIBS: a felt puppet with spring-driven joints and IK limbs, in his own basement scene filmed by CAM 1.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CALM, HAND, LITE, canvas, cardboard, clamp, felt, fuzz, glue, group, knit, knitMat, knitted, mesh, paper, range, rnd, smooth, tex, tinsel, yarn, bake, brass, breath } from './felt.ts';

import { fluff } from './bits.ts';
import { C, on } from './look.ts';

const V = THREE.Vector3;
type V = THREE.Vector3;
const SKIN = C.skin, BLUSH = C.blush, INK = '#15100f';

// ---------- pose: every channel is a damped spring ----------
const REST = {
  x: 0, z: 0, yaw: 0, lean: 0.05, roll: 0, crouch: 0,
  headYaw: 0, headPitch: 0, headRoll: 0,
  browL: 0, browR: 0, browY: 0, lidL: 0.34, lidR: 0.26, squint: 0.25, lookX: 0, lookY: 0,
  smirk: 0.5, frown: 0, oh: 0, grit: 0, earL: 0, earR: 0,
  lhx: -0.62, lhy: -0.05, lhz: 0.2, rhx: 0.62, rhy: -0.05, rhz: 0.2,
  lhr: 0, rhr: 0, lht: 0, rht: 0, curl: 0.5, point: 0, prop: 0, card: 0, tape: 0, mug: 0, count: 0, press: 0, jingle: 0, still: 0, needle: 0, biscuit: 0,
};
type Ch = keyof typeof REST;
type Pose = Partial<Record<Ch, number>>;
const SOFT: Partial<Record<Ch, [number, number]>> = {
  x: [40, 11], z: [46, 10], yaw: [60, 10], lean: [70, 9], roll: [60, 7], crouch: [120, 11], headYaw: [130, 13], headPitch: [120, 11], headRoll: [90, 8],
  earL: [150, 7], earR: [130, 6], lidL: [500, 40], lidR: [500, 40], lookX: [600, 45], lookY: [600, 45], prop: [160, 15], card: [160, 15], tape: [160, 15], needle: [200, 18], biscuit: [200, 18],
};

/** Beats of the repeated excuse, in seconds. */
export const REPEAT = { lean: 2.2, tape: 4.6, press: 6 };
export type Act = 'stare' | 'steeple' | 'point' | 'count' | 'cocoa' | 'threat' | 'preen' | 'watch' | 'lens' | 'hostage' | 'knit' | 'listen' | 'new' | 'repeat' | 'verdict' | 'good' | 'distress' | 'sulk' | 'shrug' | 'gloat' | 'talk' | 'warn';

export async function makeNibs(hostage: HTMLCanvasElement) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.black);
  scene.fog = new THREE.Fog(C.fog, 4.5, 10);
  const cam = new THREE.PerspectiveCamera(50, 4 / 3, 0.05, 30);

  // ---------- basement ----------
  await breath();
  const block = canvas(512, 512, (g, w, h) => {
    g.fillStyle = C.mortar; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
      const x = c * 128 + (r % 2) * 64, v = range(-14, 14);
      g.fillStyle = `rgb(${C.block.map(x => x + v)})`; g.fillRect(x + 3, r * 64 + 3, 122, 58);
      g.fillStyle = 'rgba(16,18,28,.25)'; g.fillRect(x + 3, r * 64 + 52, 122, 9);
      g.strokeStyle = C.seam; g.setLineDash([9, 7]); g.lineWidth = 2; g.strokeRect(x + 9, r * 64 + 9, 110, 46);
    }
  });
  await breath();
  const wall = new THREE.MeshStandardMaterial({ map: tex(block, true, 3, 2), bumpMap: tex(block, false, 3, 2), bumpScale: 4, roughness: 1 });
  mesh(scene, new THREE.PlaneGeometry(12, 6), wall, [0, 2.6, -2.4]);
  mesh(scene, new THREE.PlaneGeometry(8, 6), wall, [-4.2, 2.6, 0.6], [0, Math.PI / 2, 0]);
  mesh(scene, new THREE.PlaneGeometry(8, 6), wall, [4.2, 2.6, 0.6], [0, -Math.PI / 2, 0]);
  mesh(scene, new THREE.PlaneGeometry(14, 10), felt(C.floor, 5), [0, 0, 1.5], [-Math.PI / 2, 0, 0]);
  await breath();
  glue(scene);
  // boiler pipes lagged with yarn
  const pipes = group(scene); for (const [y, c] of [[3.35, C.pipes[0]], [3.05, C.pipes[1]]] as const) {
    const p = mesh(pipes, new THREE.CylinderGeometry(0.11, 0.11, 9, 14), felt(c, 6), [0, y, -2.15], [0, 0, Math.PI / 2]);
    for (let i = -8; i < 9; i++) mesh(p, new THREE.TorusGeometry(0.115, 0.022, 6, 16), felt(C.lagging, 4), [0, i * 0.5 + range(-0.05, 0.05), 0], [Math.PI / 2, 0, 0]);
  }
  bake(pipes, felt('#ffffff', 5).clone());
  await breath();
  // crates
  const crate = (x: number, z: number, s: number, r: number, label: string) => {
    const c = mesh(scene, new RoundedBoxGeometry(s, s * 0.8, s, 3, 0.02), cardboard(C.crate), [x, s * 0.4, z], [0, r, 0]);
    mesh(c, new THREE.PlaneGeometry(s * 0.7, s * 0.35), paper(canvas(256, 128, (g, w, h) => { g.fillStyle = '#eadfc4'; g.fillRect(0, 0, w, h); g.fillStyle = '#8e1f1a'; g.font = '700 38px "Courier New", monospace'; g.textAlign = 'center'; label.split('|').forEach((l, i) => g.fillText(l, w / 2, 52 + i * 44)); })), [0, 0, s / 2 + 0.006], [0, 0, range(-0.06, 0.06)]);
  };
  crate(-2.5, -1.4, 1.1, 0.25, 'EXCUSES|A TO M'); crate(2.65, -1.5, 1.2, -0.2, 'EXCUSES|N TO ZZZ'); crate(-3.0, -0.2, 0.8, 0.5, 'GLITTER|(EVIDENCE)');
  await breath();
  // a very small sad tree
  const tree = group(scene, [2.55, 0.98, -1.35], [0, 0, 0.09]);
  for (let i = 0; i < 3; i++) fuzz(mesh(tree, new THREE.ConeGeometry(0.34 - i * 0.08, 0.42, 16, 4), felt('#2f5d3f', 2), [0, 0.22 + i * 0.24, 0]), 0.06, 34, LITE ? 4 : 8);
  tinsel(tree, new THREE.CatmullRomCurve3(Array.from({ length: 26 }, (_, i) => new V(Math.sin(i * 0.9) * (0.36 - i * 0.012), 0.08 + i * 0.031, Math.cos(i * 0.9) * (0.36 - i * 0.012)))), 260, 0.07, ['#ffd36b', '#ff5a4a'], 0.012);
  await breath();
  // the hostage, pegged out on a washing line
  const line = group(scene, [-1.42, 1.5, -0.35], [0, 0.22, 0]); yarn(line, [[-1.6, 0.34, 0], [-0.5, 0.05, 0], [0, 0, 0], [0.5, 0.04, 0], [2.2, 0.3, -0.5]], 0.018, '#e6d3a0', 40);
  for (const s of [-1, 1]) mesh(line, new RoundedBoxGeometry(0.05, 0.17, 0.05, 2, 0.012), felt('#d9a05a', 2), [s * 0.26, -0.03, 0.03], [0, 0, s * 0.1]);
  // tinsel along the back wall because he "decorated"
  tinsel(scene, new THREE.CatmullRomCurve3([[-4, 2.9, -2.2], [-2.6, 2.3, -2.2], [-1, 2.85, -2.2], [0.6, 2.25, -2.2], [2.2, 2.8, -2.2], [4, 2.4, -2.2]].map(p => new V(...p as [number, number, number]))), 1100, 0.14, C.backTinsel);
  await breath();
  // hanging bulb
  const bulb = group(scene, [0.45, 4.95, 1.0]);
  mesh(bulb, new THREE.CylinderGeometry(0.012, 0.012, 1.1, 6), felt(INK), [0, -0.55, 0]);
  const shade = mesh(bulb, new THREE.ConeGeometry(0.42, 0.3, 24, 1, true), new THREE.MeshStandardMaterial({ color: C.shade, side: THREE.DoubleSide, roughness: 0.6 }), [0, -1.12, 0]); shade.castShadow = false;
  mesh(bulb, new THREE.SphereGeometry(0.09, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.4, 2.4) }), [0, -1.2, 0]).castShadow = false;
  const lamp = new THREE.SpotLight(C.lamp, 8.5, 10, 0.98, 0.5, 1); lamp.position.set(0, -1.12, 0); lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(LITE ? 512 : 1024); lamp.shadow.bias = -0.002; lamp.shadow.normalBias = 0.03;
  bulb.add(lamp); lamp.target.position.set(0, -4, 0.3); bulb.add(lamp.target);
  const rim = new THREE.DirectionalLight(C.rim, on('light') ? 3.6 : 2.4); rim.position.set(-3, on('light') ? 3.4 : 2.5, -2.5); scene.add(rim);
  const ir = new THREE.PointLight(C.fill, on('light') ? 3.7 : 2.7, 6, 1.4); ir.position.set(-0.7, 1.5, 3.4); scene.add(ir);
  scene.add(new THREE.HemisphereLight(C.hemi, C.hemiLow, 0.5));

  // ---------- puppet ----------
  await breath();
  const root = group(scene); root.scale.setScalar(0.86);
  const hips = group(root, [0, 0.66, 0]);
  const torso = group(hips);
  const RAD = [0.5, 0.64, 0.7, 0.68, 0.6, 0.49, 0.37, 0.25], TH = 1.06;
  const R = (h: number) => { const f = clamp(h / TH) * (RAD.length - 1), i = Math.min(RAD.length - 2, Math.floor(f)), t = f - i, p = (k: number) => RAD[clamp(k, 0, RAD.length - 1)]; const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
  const onBelly = (a: number, h: number, out = 0) => new V(Math.sin(a) * (R(h) + out), h, Math.cos(a) * (R(h) + out) * 0.92);
  // The sweater starts ugly. The reindeer has six legs and that is final.
  const DEER = ['..#.#.......#.#..', '..###.......###..', '....#.......#....', '....##.....##....', '.....#######.....', '....#########....', '...##o#####o##...', '....#########....', '.....###R###.....', '......#####......', '...###########...', '..#############..', '..#############..', '..#.#.#.#.#.#.#..', '..#.#.#.#.#.#.#..'];
  const K = 68, KR = 40, K0 = C.knit;
  const jumper = await knitted(K, KR, LITE ? 14 : 24, (c, r) => {
    const f = KR - 1 - r, y = r - 12, x = c - Math.floor(K / 2) + 8;
    if (y >= 0 && y < DEER.length && x >= 0 && x < 17) { const p = DEER[y][x]; if (p === '#') return K0.deer; if (p === 'R') return K0.nose; if (p === 'o') return '#1a1412'; }
    if (f < 4) return f % 2 ? K0.hemA : K0.hemB;
    if (f === 5 || f === 34) return K0.line;
    if (f >= 6 && f < 10) return Math.abs((c % 8) - 4) === f - 6 || Math.abs((c % 8) - 4) === f - 5 ? K0.zig : K0.zag;
    if (f >= 29 && f < 33) return (c + f) % 4 < 2 ? K0.checkA : K0.checkB;
    if (f >= 35) return f % 2 ? K0.neckA : K0.neckB;
    return (c * 7 + r * 13) % 29 === 0 ? K0.fleck : K0.body;
  });
  const wool = knitMat(jumper, 1, 1, 7); wool.map!.offset.x = (wool.normalMap ?? wool.bumpMap)!.offset.x = 0.5;
  const pts = Array.from({ length: 30 }, (_, i) => new THREE.Vector2(R(i / 29 * TH), i / 29 * TH));
  mesh(torso, new THREE.LatheGeometry(pts, 56), wool, [0, 0, 0], [0, 0, 0], [1, 1, 0.92]);
  const rib = await knitted(10, 4, 24, c => c % 2 ? K0.neckA : K0.neckB), ribM = knitMat(rib, 3, 1);
  mesh(torso, new THREE.TorusGeometry(0.27, 0.1, 14, 36), ribM, [0, TH - 0.01, 0], [Math.PI / 2, 0, 0]);
  mesh(torso, new THREE.TorusGeometry(0.5, 0.075, 12, 44), ribM, [0, 0.03, 0], [Math.PI / 2, 0, 0], [1, 0.92, 1]);

  // head: a turnip somebody was rude to
  const head = group(torso, [0, TH + 0.06, 0.03]);
  const hg = new THREE.SphereGeometry(0.5, 48, 36), pos = hg.attributes.position, col = new Float32Array(pos.count * 3), ca = new THREE.Color(), cs = new THREE.Color(SKIN), cb = new THREE.Color(BLUSH);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const low = smooth(0.25, -0.35, y);
    x *= 1.04 + low * 0.3; z *= 0.94 + low * 0.12; y = y * 0.86 + 0.4;
    if (z > 0) z += Math.exp(-((x * x) / 0.05 + (y - 0.18) ** 2 / 0.03)) * 0.05; // muzzle
    pos.setXYZ(i, x, y, z);
    ca.copy(cs).lerp(cb, clamp(smooth(0.5, 0.86, y) * 0.85 + Math.exp(-((Math.abs(x) - 0.42) ** 2 / 0.014 + (y - 0.26) ** 2 / 0.016)) * 0.62)); ca.toArray(col, i * 3);
  }
  hg.setAttribute('color', new THREE.BufferAttribute(col, 3)); hg.computeVertexNormals();
  const skinV = felt(SKIN, 3).clone(); skinV.color.set('#ffffff'); skinV.vertexColors = true;
  fuzz(mesh(head, hg, skinV), 0.026, 105);
  const skin = felt(SKIN, 2), blush = felt(BLUSH, 2);
  // Lamp light coming through the thin parts: a warm glow that is strongest at the tips.
  const through = (m: THREE.MeshPhysicalMaterial, k: number, stops: [number, number][], up = false) => { if (!on('light')) return m; const o = m.clone(); o.emissive.set('#ff5426'); o.emissiveIntensity = k; o.emissiveMap = tex(canvas(up ? 4 : 64, up ? 64 : 4, (g, w, h) => { const q = up ? g.createLinearGradient(0, h, 0, 0) : g.createLinearGradient(0, 0, w, 0); for (const [at, v] of stops) q.addColorStop(at, 'rgb(' + [v, v, v] + ')'); g.fillStyle = q; g.fillRect(0, 0, w, h); })); return o; };
  // nib nose: long, split at the tip like the pen he signs his notes with
  const nose = group(head, [0, 0.42, 0.45], [0.06, 0, 0]);
  const ng = new THREE.ConeGeometry(0.105, 0.46, 22, 10); ng.rotateX(Math.PI / 2); ng.translate(0, 0, 0.2);
  const np = ng.attributes.position; for (let i = 0; i < np.count; i++) { const z = np.getZ(i); np.setY(i, np.getY(i) + z * z * 0.12); } ng.computeVertexNormals();
  fuzz(mesh(nose, ng, through(blush, 0.13, [[0, 0], [0.5, 120], [0.9, 255]], true)), 0.014, 130);
  yarn(nose, [[0, 0.062, 0.24], [0, 0.042, 0.34], [0, 0.03, 0.43]], 0.005, INK, 10);
  // eyes
  const eyeTex = (iris: string) => tex(canvas(512, 256, (g) => {
    g.fillStyle = '#f4ead0'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 9; i++) { const a = rnd() * 6.3; g.strokeStyle = 'rgba(190,50,40,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98); g.lineTo(128 + Math.cos(a + 0.12) * 74, 128 + Math.sin(a + 0.12) * 74); g.lineTo(128 + Math.cos(a) * 60, 128 + Math.sin(a) * 60); g.stroke(); }
    const q = g.createRadialGradient(128, 128, 10, 128, 128, 50); q.addColorStop(0, C.iris[0]); q.addColorStop(0.75, iris); q.addColorStop(1, '#3a1d08'); g.fillStyle = q; g.beginPath(); g.arc(128, 128, 50, 0, 7); g.fill();
    g.fillStyle = '#080506'; g.beginPath(); g.arc(128, 128, 25, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(114, 110, 9, 0, 7); g.fill();
  }));
  const eye = (x: number, y: number, r: number, iris: string) => {
    const g = group(head, [x, y, 0.4]);
    const ball = mesh(g, new THREE.SphereGeometry(r, 28, 20), new THREE.MeshPhysicalMaterial({ map: eyeTex(iris), emissive: '#ffffff', emissiveMap: eyeTex(iris), emissiveIntensity: 0.5, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }));
    ball.castShadow = false;
    const lidM = felt(C.lid, 1);
    const up = mesh(g, new THREE.SphereGeometry(r * 1.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM), lo = mesh(g, new THREE.SphereGeometry(r * 1.09, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidM);
    const lash: [number, number, number][] = Array.from({ length: 9 }, (_, i) => { const a = -1.2 + i * 0.3; return [Math.sin(a) * r * 1.12, 0.004, Math.cos(a) * r * 1.12]; });
    yarn(up, lash, 0.011, INK, 18);
    return { g, ball, up, lo };
  };
  const eL = eye(-0.2, 0.57, 0.175, C.iris[1]), eR = eye(0.2, 0.555, 0.138, C.iris[2]);
  // one long eyebrow, two opinions
  const browM = felt(C.brow, 3);
  const brow = [-1, 1].map(s => { const g = group(head, [0, 0.77, 0.56]); fuzz(mesh(g, new THREE.CapsuleGeometry(0.046, 0.32, 6, 12).rotateZ(Math.PI / 2).translate(s * 0.185, 0, -0.03), browM), 0.028, 90, LITE ? 4 : 9); return g; });
  // mouth
  const mouth = group(head, [0, 0.17, 0.545], [-0.1, 0, 0]);
  // One outline, two edges: the lip follows both, and the dark fills whatever lies between them. Shut means the edges meet, so there is never a second line.
  const MN = 17, upper = Array.from({ length: MN }, () => new V()), lower = Array.from({ length: MN }, () => new V());
  const strip = () => { const g = new THREE.BufferGeometry(), ix: number[] = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MN * 6), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(MN * 6).map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(MN * 4).map((_, i) => i % 2 ? (i >> 1) % 2 : (i >> 2) / (MN - 1)), 2)); for (let i = 0; i < MN - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(ix); return g; };
  const hole = mesh(mouth, strip(), new THREE.MeshBasicMaterial({ color: '#1c0507', side: THREE.DoubleSide })); hole.castShadow = false; hole.frustumCulled = false;
  const teeth = mesh(mouth, strip(), new THREE.MeshStandardMaterial({ map: tex(canvas(512, 96, g => { g.fillStyle = '#f0e4bd'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#4a2a20'; g.lineWidth = 9; for (let x = 64; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 5, 96); g.stroke(); } g.lineWidth = 11; g.beginPath(); g.moveTo(0, 50); g.lineTo(512, 46); g.stroke(); })), roughness: 0.6, side: THREE.DoubleSide })); teeth.castShadow = false; teeth.frustumCulled = false;
  const tongue = mesh(mouth, new THREE.SphereGeometry(0.1, 14, 10), felt('#c8505a', 1)); tongue.castShadow = false;
  const lip = mesh(mouth, new THREE.BufferGeometry(), felt('#7c3350', 5)); lip.castShadow = false; let lipKey = -1;
  const tooth = mesh(mouth, new RoundedBoxGeometry(0.07, 0.09, 0.03, 2, 0.012), felt('#f6ecc9', 1), [0, 0, 0], [0, 0, 0.1]); let say = 0, wasOpen = 0, round = 0, ohNow = 0;
  function shapeMouth(open: number, smirk: number, frown: number, oh: number, grit: number, dt: number) {
    if (wasOpen < 0.05 && open >= 0.05) round = [0, 0.15, 1, 0, 0.7, 0.1][say++ % 6]; wasOpen = open; ohNow += (Math.max(oh, open > 0.05 ? round : 0) - ohNow) * Math.min(1, dt * 22); // every syllable picks a shape
    const o = Math.max(clamp(open), oh * 0.75), u = ohNow * smooth(0.02, 0.2, o), w = (0.235 + smirk * 0.035) * (1 - u * 0.52) + grit * 0.02 - o * 0.015, up = o * 0.03 + u * o * 0.035 + grit * 0.045, down = o * 0.155 + grit * 0.05, curve = (smirk * 0.085 - frown * 0.08) * (1 - u) * (1 - grit * 0.7);
    for (let i = 0; i < MN; i++) { const a = i / (MN - 1) * 2 - 1, x = Math.sin(a * Math.PI / 2), r = Math.sqrt(Math.max(0, 1 - x * x)), y = x * x * curve * (x > 0 ? 1 + smirk * 0.55 : 1), z = 0.066 - (x * w / 0.24) ** 2 * 0.115; upper[i].set(x * w, y + r * up, z); lower[i].set(x * w, y - r * down, z - r * down * 0.12); }
    const shut = up + down < 0.02; hole.visible = !shut; teeth.visible = grit > 0.3; tongue.visible = o > 0.3 && grit < 0.3;
    if (!shut) for (const [m, z] of [[hole, 0], [teeth, 0.005]] as const) if (m.visible) { const q = m.geometry.attributes.position; for (let i = 0; i < MN; i++) { q.setXYZ(i * 2, upper[i].x, upper[i].y, upper[i].z + z); q.setXYZ(i * 2 + 1, lower[i].x, lower[i].y, lower[i].z + z); } q.needsUpdate = true; }
    tongue.position.set(0, -down * 0.72, 0.045 - down * 0.1); tongue.scale.set((w / 0.24) * 0.95, 0.36 * o, 0.3);
    const key = Math.round(o * 24) + Math.round(u * 8) * 100 + Math.round((smirk - frown) * 14) * 1e4 + Math.round(grit * 8) * 1e7; if (key !== lipKey) { lipKey = key; lip.geometry.dispose(); lip.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shut ? upper : [...upper, ...lower.slice(1, -1).reverse()], !shut), shut ? 24 : 40, 0.016, 6, !shut); }
    const ti = 0.27, tx = ti * w, tr = Math.sqrt(1 - ti * ti); tooth.position.set(tx, ti * ti * curve * (1 + smirk * 0.55) + tr * up - 0.043, 0.082 - (tx / 0.24) ** 2 * 0.115); // it hangs from the gum, whatever the jaw does
  }
  // ears: long, one notched and pinned back together
  const ears = [-1, 1].map(s => {
    const g = group(head, [s * 0.52, 0.42, -0.04]);
    const sh = new THREE.Shape(); sh.moveTo(0, -0.13); sh.quadraticCurveTo(0.36, -0.17, 0.66, 0.1); if (s > 0) { sh.lineTo(0.46, 0.1); sh.lineTo(0.5, 0.17); } sh.quadraticCurveTo(0.3, 0.25, 0, 0.15);
    const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 3, curveSegments: 12 });
    const m = mesh(g, eg, through(felt(SKIN, 4), 0.32, [[0, 0], [0.2, 30], [0.62, 255]]), [0, 0, 0], [0, s > 0 ? -0.35 : Math.PI + 0.35, 0]); if (s < 0) m.position.z = 0.04;
    fuzz(m, 0.015, 120, LITE ? 3 : 7);
    const inner = new THREE.Shape(); inner.moveTo(0.05, -0.07); inner.quadraticCurveTo(0.3, -0.09, 0.47, 0.07); inner.quadraticCurveTo(0.25, 0.15, 0.05, 0.09);
    mesh(m, new THREE.ExtrudeGeometry(inner, { depth: 0.01, bevelEnabled: false }), through(blush, 0.26, [[0, 20], [0.45, 255]]), [0, 0, s > 0 ? 0.088 : -0.056]);
    if (s > 0) mesh(m, new THREE.TorusGeometry(0.045, 0.008, 6, 18), brass(C.bell, 0.9, 0.3), [0.5, 0.14, 0.05]);
    return g;
  });
  // hat: a rolled-up ski mask, eyeholes still showing, bell taped so he can sneak
  const cap = await knitted(12, 8, 24, (c, r) => r === 5 ? C.hat[0] : (c + r) % 6 === 0 ? C.hat[1] : C.hat[2]), capM = knitMat(cap, 4, 2);
  const hat = group(head, [0, 0.725, -0.12], [-0.36, 0, 0]);
  mesh(hat, new THREE.SphereGeometry(0.475, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), capM, [0, 0.02, 0], [0, 0, 0], [1.02, 0.8, 0.98]);
  mesh(hat, new THREE.TorusGeometry(0.47, 0.085, 14, 48), capM, [0, 0.03, 0], [Math.PI / 2, 0, 0], [1.02, 0.98, 1]);
  for (const s of [-1, 1]) { const h = mesh(hat, new THREE.TorusGeometry(0.072, 0.02, 8, 20), felt('#c8402f', 3), [s * 0.15, 0.27, 0.355], [-0.75, s * 0.32, 0], [1.15, 0.8, 1]); mesh(h, new THREE.CircleGeometry(0.07, 18), felt('#0c0a0c'), [0, 0, 0.004]); }
  const tail: THREE.Group[] = []; let tp: THREE.Object3D = group(hat, [0, 0.33, -0.1], [-0.4, 0, -0.5]);
  for (let i = 0; i < 4; i++) { const g = group(tp, [0, i ? 0.2 : 0, 0]); mesh(g, new THREE.CylinderGeometry(0.17 - i * 0.04, 0.215 - i * 0.04, 0.25, 16), capM, [0, 0.1, 0]); tail.push(g); tp = g; }
  const bell = mesh(tp, new THREE.SphereGeometry(0.095, 18, 14), brass(C.bell, 0.8, 0.35), [0, 0.28, 0]);
  mesh(bell, new THREE.TorusGeometry(0.094, 0.03, 4, 20), new THREE.MeshStandardMaterial({ color: '#b9bcb8', roughness: 0.6 }), [0, 0, 0], [0.5, 0.6, 0], [1, 1, 1.4]);

  // limbs
  const slv = await knitted(10, 10, 24, (_, r) => r === 2 ? K0.sleeveA : r === 5 ? K0.sleeveB : r === 8 ? K0.sleeveC : K0.body), sleeve = knitMat(slv, 2, 1);
  const sock = knitMat(await knitted(8, 8, 24, (_, r) => r % 4 < 2 ? '#e8d9b0' : '#b3302b'), 2, 1.5);
  const down = new V(0, -1, 0), D = new V(), E = new V(), P = new V();
  const limb = (parent: THREE.Object3D, base: V, l1: number, l2: number, r1: number, r2: number, m: THREE.Material, bend: V) => {
    const a = group(parent), b = group(parent);
    mesh(a, new THREE.CapsuleGeometry(1, 1, 8, 18).scale(r1, l1 / 3, r1).translate(0, -l1 / 2, 0), m);
    mesh(b, new THREE.CapsuleGeometry(1, 1, 8, 18).scale(r2, l2 / 3, r2).translate(0, -l2 / 2, 0), m);
    const joint = mesh(a, new THREE.SphereGeometry((r1 + r2) / 2, 16, 12), m, [0, -l1, 0]); joint.castShadow = false;
    return (target: V) => {
      D.subVectors(target, base); let d = D.length(); const max = (l1 + l2) * 0.998; if (d > max) { D.multiplyScalar(max / d); d = max; target.copy(base).add(D); }
      const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1); D.normalize();
      P.copy(bend).addScaledVector(D, -bend.dot(D)).normalize();
      E.copy(base).addScaledVector(D, l1 * c).addScaledVector(P, l1 * Math.sqrt(1 - c * c));
      a.position.copy(base); a.quaternion.setFromUnitVectors(down, P.subVectors(E, base).normalize());
      b.position.copy(E); b.quaternion.setFromUnitVectors(down, P.subVectors(target, E).normalize());
      return b;
    };
  };
  const armL = limb(torso, new V(-0.4, 0.84, 0.02), 0.44, 0.44, 0.135, 0.115, sleeve, new V(-0.8, -0.5, -0.5)), armR = limb(torso, new V(0.4, 0.84, 0.02), 0.44, 0.44, 0.135, 0.115, sleeve, new V(0.8, -0.5, -0.5));
  const legBase = [new V(), new V()]; // moved every frame; the solver reads them by reference
  const legL = limb(root, legBase[0], 0.36, 0.34, 0.12, 0.1, sock, new V(-0.15, 0, 1)), legR = limb(root, legBase[1], 0.36, 0.34, 0.12, 0.1, sock, new V(0.15, 0, 1));
  const boots = [-1, 1].map(s => { const g = group(root), b = felt('#3a2430', 2); fuzz(mesh(g, new THREE.SphereGeometry(0.17, 20, 14), b, [0, -0.02, 0.07], [0, 0, 0], [0.9, 0.62, 1.4]), 0.03, 60, LITE ? 3 : 7); mesh(g, new THREE.ConeGeometry(0.085, 0.24, 14), b, [0, 0.05, 0.32], [0.75, 0, 0]); mesh(g, new THREE.SphereGeometry(0.045, 10, 8), felt('#e0a325'), [0, 0.15, 0.39]); g.userData.s = s; return g; });
  const tips = through(skin, 0.3, [[0, 255], [0.45, 60], [1, 0]], true);
  const hand = (s: number) => {
    const o = group(torso), g = group(o); g.scale.setScalar(1.35); const palm = mesh(g, new THREE.SphereGeometry(0.125, 20, 14), skin, [0, -0.09, 0], [0, 0, 0], [1, 1.05, 0.62]); fuzz(palm, 0.02, 95, LITE ? 3 : 6);
    mesh(g, new THREE.TorusGeometry(0.1, 0.035, 10, 20), ribM, [0, 0.01, 0], [Math.PI / 2, 0, 0]);
    const fingers = [-1, 0, 1].map(i => { const f = group(g, [i * 0.075, -0.18, 0]); mesh(f, new THREE.CapsuleGeometry(0.043, 0.09, 5, 12).translate(0, -0.055, 0), tips); f.rotation.z = i * 0.2; return f; });
    mesh(g, new THREE.CapsuleGeometry(0.046, 0.08, 5, 12), tips, [-s * 0.13, -0.09, 0.03], [0, 0, -s * 0.9]);
    return { g: o, fingers };
  };
  const HL = hand(-1), HR = hand(1);
  // wristwatch
  const watch = group(HL.g, [0, 0.05, 0]); watch.scale.setScalar(1.45);
  mesh(watch, new THREE.TorusGeometry(0.115, 0.022, 8, 24), felt('#5a1f1f', 3), [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 1.6]);
  mesh(watch, new THREE.CylinderGeometry(0.075, 0.075, 0.035, 20), new THREE.MeshStandardMaterial({ color: '#e3b645', metalness: 0.9, roughness: 0.3 }), [0, 0, 0.12], [Math.PI / 2, 0, 0]);
  mesh(watch, new THREE.CircleGeometry(0.062, 20), new THREE.MeshStandardMaterial({ map: tex(canvas(64, 64, g => { g.fillStyle = '#fff6da'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 32); g.lineTo(32, 10); g.moveTo(32, 32); g.lineTo(20, 24); g.stroke(); })), emissive: '#554422' }), [0, 0, 0.14]);
  // props
  const drawPhoto = (g: CanvasRenderingContext2D, hostage: HTMLCanvasElement) => { g.fillStyle = '#f6f0df'; g.fillRect(0, 0, 300, 360); g.imageSmoothingEnabled = false; g.drawImage(hostage, 22, 22, 256, 256); g.fillStyle = '#a3211c'; g.font = '700 30px ' + HAND; g.textAlign = 'center'; g.fillText('proof of life', 150, 326); };
  const photoC = canvas(300, 360, g => drawPhoto(g, hostage));
  const photo = mesh(HR.g, new THREE.PlaneGeometry(0.52, 0.62), paper(photoC, { emissive: '#ffffff', emissiveMap: tex(photoC), emissiveIntensity: 0.1 }), [0, -0.5, 0.1], [0, 0, Math.PI]);
  const seat = mesh(line, new THREE.PlaneGeometry(0.78, 0.93), paper(photoC, { emissive: '#ffffff', emissiveMap: tex(photoC), emissiveIntensity: 0.42 }), [0, -0.5, 0.01], [0, 0, 0.05]);
  for (const [y, r] of [[-0.62, 0.1], [-0.74, -0.08]] as const) yarn(seat, [[-0.41, y + 0.5, 0.02], [0, y + 0.5 + r, 0.05], [0.41, y + 0.5 - r, 0.02]], 0.016, '#c8402f', 12);
  const cardC = canvas(320, 200, () => {}), cardT = tex(cardC);
  const card = mesh(HL.g, new THREE.PlaneGeometry(0.56, 0.35), new THREE.MeshStandardMaterial({ map: cardT, emissive: '#ffffff', emissiveMap: cardT, emissiveIntensity: 0.18, side: THREE.DoubleSide }), [0, -0.38, 0.1], [0, 0, Math.PI]);
  const setDate = (s: string) => { const g = cardC.getContext('2d')!; g.fillStyle = '#efe4c6'; g.fillRect(0, 0, 320, 200); g.fillStyle = '#17110f'; g.textAlign = 'center'; g.font = '900 30px Impact, sans-serif'; g.fillText('TODAY IS', 160, 52); g.fillStyle = '#b3231d'; g.font = '900 68px Impact, sans-serif'; g.fillText(s, 160, 140, 300); cardT.needsUpdate = true; };
  setDate('?');
  const tapeC = canvas(256, 160, () => {}), tapeT = tex(tapeC);
  const heldTape = mesh(HR.g, new RoundedBoxGeometry(0.42, 0.27, 0.05, 2, 0.02), [new THREE.MeshStandardMaterial({ color: '#1b1716', roughness: 0.5 })], [0, -0.34, 0.13], [0, 0, Math.PI]); heldTape.userData.s = 1.35;
  mesh(heldTape, new THREE.PlaneGeometry(0.38, 0.235), new THREE.MeshStandardMaterial({ map: tapeT, roughness: 0.7 }), [0, 0, 0.027]);
  const needle = group(HR.g, [-0.02, -0.32, 0.12], [0.5, 0, 1.2]);
  mesh(needle, new THREE.CylinderGeometry(0.012, 0.004, 0.5, 8), new THREE.MeshStandardMaterial({ color: '#e8ebe6', metalness: 0.9, roughness: 0.2, emissive: '#556', emissiveIntensity: 0.4 }), [0, -0.12, 0]);
  yarn(needle, [[0, 0.13, 0], [0.12, 0.26, 0.05], [0.02, 0.4, 0.1], [0.2, 0.52, 0.02]], 0.012, '#ff4fa0', 20);
  const bs = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = a > 0.9 && a < 1.9 ? 0.1 + Math.abs(Math.sin(a * 9)) * 0.02 : 0.17 + Math.cos(a * 18) * 0.008; bs[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const biscuit = group(HR.g, [0, -0.38, 0.1]); mesh(biscuit, new THREE.ExtrudeGeometry(bs, { depth: 0.035, bevelSize: 0.01, bevelThickness: 0.01 }), felt('#c98f45', 2)); for (const [x, y] of [[-0.08, -0.05], [0.03, -0.1], [-0.02, 0.03], [-0.1, 0.06]]) mesh(biscuit, new THREE.SphereGeometry(0.016, 8, 6), felt('#4a2a14'), [x, y, 0.045]);
  // the cocoa he threatens to dunk the photo in
  const mug = group(torso, [0.02, 0.4, 0.88]); mug.visible = false;
  mesh(mug, new THREE.CylinderGeometry(0.21, 0.18, 0.34, 26, 1, true), new THREE.MeshPhysicalMaterial({ color: '#c8202c', clearcoat: 1, roughness: 0.3, side: THREE.DoubleSide })); mesh(mug, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 24), felt('#4a2413', 1), [0, 0.12, 0]);
  mesh(mug, new THREE.TorusGeometry(0.1, 0.03, 10, 20), new THREE.MeshPhysicalMaterial({ color: '#c8202c', clearcoat: 1, roughness: 0.3 }), [0.24, 0, 0]); for (const [x, z] of [[-0.08, 0.06], [0.06, 0.1], [0.02, -0.06]]) mesh(mug, new RoundedBoxGeometry(0.08, 0.06, 0.08, 2, 0.02), felt('#fff4e2', 1), [x, 0.15, z], [0, x * 9, 0.2]);
  const steam = [-0.07, 0.07].map(x => { const s = yarn(mug, [[x, 0.2, 0], [x + 0.05, 0.3, 0], [x - 0.04, 0.4, 0], [x + 0.03, 0.5, 0]], 0.012, '#dfe6e0', 14); s.castShadow = false; return s; });
  const setTape = (label: string) => { const g = tapeC.getContext('2d')!; g.fillStyle = '#f1e4bd'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#c8402f'; g.fillRect(0, 0, 256, 16); g.fillStyle = '#1a1313'; g.font = '700 27px ' + HAND; g.textAlign = 'center'; g.fillText(label, 128, 56, 240); g.fillStyle = '#17120f'; g.fillRect(48, 80, 160, 56); g.fillStyle = '#f1e4bd'; for (const x of [84, 172]) { g.beginPath(); g.arc(x, 108, 18, 0, 7); g.fill(); } tapeT.needsUpdate = true; };

  // ---------- patches sewn on by excuses ----------
  await breath();
  // Each one is bigger and ruder than the last. The fifth goes on top of the others.
  const SPOTS: [number, number, number][] = [[-0.5, 0.68, 0.5], [0.52, 0.36, 0.55], [0.6, 0.86, 0.46], [-0.56, 0.24, 0.5], [0.0, 0.54, 0.56], [-1.2, 0.5, 0.5], [1.2, 0.55, 0.5], [0.05, 0.16, 0.42], [-1.1, 0.85, 0.4], [1.1, 0.2, 0.44]];
  const YARNS = ['#ff4fa0', '#ffe14d', '#19c2b0', '#ff5b2e', '#c8e03a', '#9b5cff', '#ff2f3f', '#fff3d8', '#3aa0ff', '#ffb81f'];
  interface Patch { g: THREE.Group; id: number; born: number; lights: THREE.MeshBasicMaterial[]; pops: number; at: [number, number]; sz: number; more: THREE.Object3D[] }
  const patches: Patch[] = [], handL = HL.fingers[0].parent!;
  /** Fairy lights as two sets that take turns, so a string costs two draws. */
  const fairy = (parent: THREE.Object3D, at: THREE.Vector3[]) => [0, 1].map(k => { const own = at.filter((_, i) => i % 2 === k), m = new THREE.MeshBasicMaterial(), im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 10, 8), m, own.length), o = new THREE.Object3D(); own.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color(['#ff3a2a', '#ffc21a', '#2affa0', '#4a9bff', '#ff4fd0'][(i * 2 + k) % 5])); }); im.frustumCulled = false; parent.add(im); return m; });
  const wisps = fluff(torso);
  function addPatch(id: number) {
    const i = patches.length, [a0, h0, sz] = SPOTS[i] ?? [range(-1.2, 1.2), range(0.15, 0.85), 0.4], g = group(torso), c1 = YARNS[i * 2 % 10], c2 = YARNS[(i * 2 + 1) % 10], c3 = YARNS[(i * 2 + 4) % 10], lift = 0.02 + i * 0.012, more: THREE.Object3D[] = [];
    const at = onBelly(a0, h0); g.position.copy(at); const on = (x: number, y: number, out: number) => onBelly(a0 + x / R(h0), clamp(h0 + y, 0.02, TH), out).sub(at);
    const pg = new THREE.PlaneGeometry(sz, sz, 10, 10), pq = pg.attributes.position; for (let j = 0; j < pq.count; j++) { const w = 1 + Math.sin(j * 2.3 + id) * 0.02, p = on(pq.getX(j) * w, pq.getY(j) * w, lift); pq.setXYZ(j, p.x, p.y, p.z); } pg.computeVertexNormals();
    const km = knitMat(knit(12, 12, 16, (c, r) => i % 4 === 0 ? ((c + r) % 6 < 3 ? c1 : c2) : i % 4 === 1 ? (r % 4 < 2 ? c1 : c2) : i % 4 === 2 ? (((c / 3) | 0) + ((r / 3) | 0)) % 2 ? c1 : c2 : (Math.hypot(c - 5.5, r - 5.5) / 1.6 | 0) % 2 ? c1 : c2)); km.side = THREE.DoubleSide; km.emissive.set('#ffffff'); km.emissiveMap = km.map; km.emissiveIntensity = 0.16; mesh(g, pg, km);
    const sewn = group(g); for (let k = 0; k < 24; k++) { const s = Math.floor(k / 6), t = ((k % 6) + 0.5) / 6 - 0.5, [x, y] = [[t, 0.5], [0.5, t], [t, -0.5], [-0.5, t]][s], n = s % 2 ? [0.06, 0] : [0, 0.06], p = (e: number) => on(x * sz + n[0] * e, y * sz + n[1] * e, lift + 0.014).toArray(); yarn(sewn, [p(-0.7), p(0.8)], 0.013, c3, 2); } bake(sewn, felt('#ffffff', 6).clone()); // blanket stitch in a colour that hates the patch
    const pom = (x: number, y: number, r: number, c: string) => fuzz(mesh(g, new THREE.SphereGeometry(r, 16, 12), felt(c, 1), on(x, y, lift + r * 0.7).toArray()), r * 0.6, 42, LITE ? 4 : 9), edge = (n: number) => Array.from({ length: n }, (_, k) => { const a = k / n * 6.283, m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return on(Math.cos(a) / m * sz * 0.42, Math.sin(a) / m * sz * 0.42, lift + 0.04); });
    const lights = i % 3 === 1 ? fairy(g, edge(12)) : [];
    if (i === 0) pom(0, 0, 0.12, c3);
    if (i === 2) { const b = mesh(g, new THREE.CylinderGeometry(0.12, 0.12, 0.035, 22), new THREE.MeshPhysicalMaterial({ color: c3, clearcoat: 1, roughness: 0.3 }), on(0, 0, lift + 0.03).toArray()); b.quaternion.setFromUnitVectors(new V(0, 1, 0), new V(Math.sin(a0), 0.1, Math.cos(a0)).normalize()); for (const [x, y] of [[-0.18, 0.18], [0.18, 0.18], [-0.18, -0.18]]) pom(x, y, 0.05, c1); }
    if (i === 3) { // one sleeve is now far too long
      const s = group(HL.g, [0, -0.02, 0]), sm = knitMat(knit(10, 12, 20, (_, r) => r % 4 < 2 ? c1 : c2), 2, 1); mesh(s, new THREE.CylinderGeometry(0.17, 0.225, 0.62, 20, 1, true), Object.assign(sm, { side: THREE.DoubleSide }), [0, -0.31, 0]); mesh(s, new THREE.TorusGeometry(0.215, 0.05, 10, 24), felt(c3, 3), [0, -0.62, 0], [Math.PI / 2, 0, 0]); fuzz(mesh(s, new THREE.SphereGeometry(0.1, 14, 10), felt('#19c2b0', 1), [0, -0.72, 0]), 0.06, 42, LITE ? 4 : 8); more.push(s); handL.visible = false; pom(0, 0, 0.09, '#19c2b0');
    }
    if (i === 4) { for (const [x, y, c] of [[-0.24, 0.24, '#ff4fa0'], [0.24, 0.24, '#c8e03a'], [-0.24, -0.24, '#ff5b2e'], [0.24, -0.24, '#9b5cff']] as const) pom(x, y, 0.1, c); const neck = group(torso, [0, TH + 0.03, 0]); more.push(neck); lights.push(...fairy(neck, Array.from({ length: 16 }, (_, k) => new V(Math.sin(k / 16 * 6.283) * 0.37, Math.sin(k * 1.9) * 0.03, Math.cos(k / 16 * 6.283) * 0.37)))); }
    for (const o of [g, ...more]) o.traverse(x => { x.userData.patch = id; }); wisps.position.copy(at).multiplyScalar(1.06); wisps.rotation.y = a0; wisps.paint.value[0].set(c1); wisps.paint.value[1].set(c2); wisps.t.value = 0; patches.push({ g, id, born: time, lights, pops: 0, at: [a0, h0], sz, more });
  }
  // Repeating an excuse does not earn a new patch. It earns the old one a pom-pom.
  function shamePatch(id: number) {
    const p = patches.find(q => q.id === id); if (!p) return;
    p.born = time; if (p.pops > 4) return;
    const a = p.pops * 1.26, v = onBelly(p.at[0] + Math.sin(a) * p.sz / 2 / R(p.at[1]), clamp(p.at[1] + Math.cos(a) * p.sz / 2, 0.05, TH - 0.05), 0.1).sub(p.g.position);
    const m = fuzz(mesh(p.g, new THREE.SphereGeometry(0.075, 12, 10), felt(YARNS[(id + p.pops + 5) % 10], 1), v.toArray()), 0.05, 46, LITE ? 4 : 8); m.userData.patch = id; p.pops++;
  }

  // ---------- acting ----------
  await breath();
  const cur: Record<string, number> = { ...REST }, vel: Record<string, number> = {}, tgt: Record<string, number> = { ...REST };
  for (const k in REST) vel[k] = 0;
  let time = 0, act: Act = 'stare', t0 = 0, dur = 6, queue: Act[] = [], mood = 0, blinkAt = 2, blink = 0, walk = 0, wasX = 0, stress = 0, done: (() => void) | null = null;
  const LEN: Record<Act, number> = { stare: 6, steeple: 5.5, point: 4, count: 5, cocoa: 6.5, threat: 6.5, watch: 4.2, lens: 5, hostage: 6, knit: 6, listen: 9, new: 6.8, preen: 5.5, repeat: 9, verdict: 9, good: 5.6, distress: 9, sulk: 7, shrug: 4.6, gloat: 6, talk: 5, warn: 7 };
  const pulse = (t: number, a: number, b: number, s = 0.25) => smooth(a, a + s, t) * (1 - smooth(b - s, b, t));
  const WAIST_L: Pose = { lhx: -0.6, lhy: 0.52, lhz: 0.45 }, WAIST_R: Pose = { rhx: 0.6, rhy: 0.52, rhz: 0.45 };
  /** The face he waits with: both eyes open, brow low, nothing moving. */
  const COLD: Pose = { browL: 0.5, browR: 0.5, browY: -0.1, lidL: 0.24, lidR: 0.24, squint: 0.6, smirk: 0.12, headPitch: 0.07, still: 1 };
  const PRESENT: Pose = { rhx: 0.6, rhy: 0.66, rhz: 0.66, rhr: Math.PI, lhx: -0.6, lhy: 0.6, lhz: 0.66, lhr: Math.PI };

  // Each act sets targets as a function of its own clock. The springs supply weight and overshoot.
  const ACTS: Record<Act, (t: number) => Pose> = {
    stare: t => ({ ...COLD, z: 0.9, headRoll: Math.sin(t * 0.5) * 0.03, lhx: -0.2, lhy: 0.56, lhz: 0.72, lhr: 1.1, rhx: 0.2, rhy: 0.62, rhz: 0.78, rhr: 1.1, curl: 0.45 + Math.max(0, Math.sin(t * 5)) * 0.25 * pulse(t, 2.5, 4.5) }),
    steeple: t => ({ ...COLD, z: 1.0, headPitch: 0.12, smirk: 0.55, lhx: -0.17, lhy: 0.7, lhz: 0.78, lhr: 3.42, rhx: 0.17, rhy: 0.7, rhz: 0.78, rhr: 3.42, curl: 0.05 + Math.abs(Math.sin(t * 3.2)) * 0.3 }),
    point: t => ({ ...COLD, z: 1.05 + pulse(t, 0.4, 3.4) * 0.15, headPitch: 0.1, smirk: 0.3, rhx: 0.26, rhy: 1.0 + Math.sin(t * 5) * 0.03, rhz: 0.74 + Math.max(0, Math.sin(t * 5)) * 0.12, rht: 1.2, point: 1, curl: 1.9, ...WAIST_L }),
    count: t => { const n = Math.min(3, Math.floor(t / 1.05) + 1); return { z: 1.0, headRoll: 0.08 * n, headYaw: 0.16, lookX: 0.35, lookY: -0.05, browL: 0.3, browR: 0.05, browY: 0.03, lidL: 0.3, lidR: 0.3, smirk: 0.8, rhx: 0.44, rhy: 0.82 + (t % 1.05 < 0.2 ? 0.07 : 0), rhz: 0.74, rhr: Math.PI, count: n, curl: 1.5, lhx: -0.2, lhy: 0.42, lhz: 0.74, lhr: 0.8 }; },
    cocoa: t => { const dip = pulse(t, 2.4, 4.6, 0.7); return { ...COLD, z: 0.85, headPitch: 0.1 + dip * 0.1, headYaw: -0.12, lookX: 0, lookY: dip * -0.5, smirk: 0.4 + dip * 0.6, still: 0, prop: 1, mug: 1, rhx: 0.12, rhy: 1.4 - dip * 0.16, rhz: 0.68, rhr: Math.sin(t * 2.6) * 0.13, curl: 1.1, lhx: -0.3, lhy: 0.62, lhz: 0.76, lhr: 0.7 }; },
    // total menace, then the bell
    threat: t => t < 2.4 ? { ...COLD, z: 0.9 + 0.55 * smooth(0, 1.8, t), crouch: 0.2 * smooth(0, 1.8, t), lean: 0.14, browL: 0.62, browR: 0.62, browY: -0.05, grit: smooth(0.6, 1.2, t), ...WAIST_L, ...WAIST_R }
      : t < 4.1 ? { z: 1.4, crouch: 0.2, lean: 0.12, jingle: t < 3.6 ? 1 : 0, browL: 0.1, browR: 0.1, browY: 0.07, lidL: 0.06, lidR: 0.06, squint: 0, lookX: t < 2.9 ? 0 : 0.6, lookY: t < 2.9 ? 0 : 0.7, smirk: 0, oh: t < 2.9 ? 0 : 0.25, earL: 0.4, earR: 0.4, ...WAIST_L, ...WAIST_R }
        : { ...COLD, z: 1.1, headPitch: 0.12, frown: 0.7, smirk: 0, lhx: -0.17, lhy: 0.4, lhz: 0.72, lhr: 0.9, rhx: 0.17, rhy: 0.46, rhz: 0.76, rhr: 0.9, jingle: t > 5.2 && t < 5.5 ? 0.6 : 0, lidL: t > 5.3 ? 0.7 : 0.3, lidR: t > 5.3 ? 0.7 : 0.3 },
    watch: t => { const tap = pulse(t, 0.9, 3.3); return { z: 0.6, lean: 0.05, headPitch: t < 1.7 ? 0.42 : -0.02, headRoll: t < 1.7 ? 0 : 0.16, lookY: t < 1.7 ? -0.5 : 0.1, browL: 0.35, browR: -0.1, browY: t < 1.7 ? 0 : 0.05, lhx: 0.12, lhy: 0.86, lhz: 0.66, lhr: 1.75, rhx: 0.3, rhy: 0.95 + tap * Math.abs(Math.sin(t * 8.5)) * 0.1, rhz: 0.72, rhr: 0.7, point: 1, curl: 1.3, smirk: 0.2, lidL: 0.48, lidR: 0.4 }; },
    lens: t => { const i = pulse(t, 0.2, 4.6, 0.7); return { z: 1.5 * i, crouch: 0.3 * i, lean: 0.2 * i, headPitch: -0.1 * i, headRoll: 0.2 * i * Math.sin(t * 0.9), lookX: Math.sin(t * 2.3) * 0.35, lookY: 0.12, browL: 0.3 * i, browR: 0.5 * i, lidL: 0.4, lidR: 0.4, squint: 0.7, smirk: 0.9, ...WAIST_L, ...WAIST_R }; },
    hostage: t => { const i = smooth(0.6, 1.2, t); return { z: 0.95, lean: 0.02, prop: i, card: i, ...(t < 0.5 ? { rhx: 0.8, rhy: 0.3, rhz: -0.3 } : PRESENT), headRoll: Math.sin(t * 1.4) * 0.14, headYaw: t > 2.6 && t < 4 ? 0.4 : 0, lookX: t > 2.6 && t < 4 ? 0.6 : 0, lookY: t > 2.6 && t < 4 ? -0.3 : 0, smirk: 1, browL: 0.3, browR: 0.3, browY: 0.05, curl: 1.2 }; },
    knit: t => ({ z: 0.35, x: 0.45, yaw: -0.25, lean: 0.12, headPitch: 0.4, lookY: -0.45, lhx: -0.13 + Math.sin(t * 9) * 0.06, lhy: 0.55, lhz: 0.72, rhx: 0.13 + Math.cos(t * 9) * 0.06, rhy: 0.55 + Math.sin(t * 9) * 0.05, rhz: 0.72, needle: 1, lhr: 0.6, rhr: 0.6, curl: 1.3, lidL: 0.5, lidR: 0.45, smirk: 0.4 }),
    listen: t => ({ z: 0.8, x: 0.05, lean: 0.12, headYaw: 0.42, headRoll: -0.3 + Math.sin(t * 1.7) * 0.04, headPitch: 0.02, earR: 0.5, lookX: -0.55, rhx: 0.62, rhy: 1.3, rhz: 0.2, rhr: 2.7, curl: 0.35, browL: 0.35, browR: -0.12, browY: 0.04, lidL: 0.3, lidR: 0.55, smirk: 0.3, ...WAIST_L }),
    // he thinks he looks wonderful
    preen: t => t < 2.6 ? { z: 1.0, lean: -0.05, headPitch: 0.42, headRoll: 0.2 * Math.sin(t * 1.6), lookY: -0.6, smirk: 1, browL: -0.2, browR: -0.2, browY: 0.06, lidL: 0.35, lidR: 0.35, lhx: -0.5, lhy: 0.55, lhz: 0.5, rhx: 0.18 + Math.sin(t * 5) * 0.14, rhy: 0.6, rhz: 0.84, rhr: 0.5, curl: 0.2 } : { z: 1.0, lean: -0.2, headPitch: -0.12, headYaw: Math.sin(t * 1.5) * 0.3, headRoll: 0.1, smirk: 1, browY: 0.07, lidL: 0.45, lidR: 0.45, ...WAIST_L, ...WAIST_R, lhy: 0.72, rhy: 0.72, roll: Math.sin(t * 3) * 0.08 },
    // delight, then needlework
    new: t => t < 1.3 ? { z: 1.0, lean: -0.12, headPitch: -0.12, browY: 0.13, browL: -0.15, browR: -0.15, lidL: 0, lidR: 0, squint: 0, earL: 0.7, earR: 0.7, smirk: 1, crouch: t < 0.3 ? 0.09 : -0.03, lhx: -0.5, lhy: 0.95, lhz: 0.5, rhx: 0.5, rhy: 0.95, rhz: 0.5, lhr: 2.6, rhr: 2.6, curl: 0.1 }
      : t < 3.7 ? { z: 1.05, lean: 0.1, headPitch: 0.5, lookY: -0.6, browL: 0.32, browR: 0.32, smirk: 0.7, lidL: 0.35, lidR: 0.3, lhx: -0.3, lhy: 0.5, lhz: 0.78, lhr: 1, rhx: 0.12 + Math.sin(t * 7) * 0.2, rhy: 0.62 + Math.max(0, Math.sin(t * 7 + 1)) * 0.34, rhz: 0.86, rhr: 1, curl: 1.3, needle: 1 }
      : t < 5.1 ? { z: 1.0, lean: -0.05, headPitch: 0.42, headRoll: 0.2, lookY: -0.6, lookX: 0.1, smirk: 1, browL: -0.2, browR: -0.2, browY: 0.07, lidL: 0.35, lidR: 0.35, lhx: -0.5, lhy: 0.5, lhz: 0.5, rhx: 0.18 + Math.sin(t * 5) * 0.12, rhy: 0.6, rhz: 0.84, rhr: 0.5, curl: 0.2 }
        : { z: 1.05, lean: -0.14, headPitch: -0.08, headRoll: 0.18, smirk: 1, browY: 0.07, lhx: -0.52, lhy: 0.2, lhz: 0.38, rhx: 0.52, rhy: 0.2, rhz: 0.38, lidL: 0.4, lidR: 0.62 },
    // The best joke he has. Freeze, slow turn, lean into the lens, say nothing for too long, then the tape. main.ts cuts the sound to these times.
    // the tape comes down, and he only looks
    verdict: t => { const d = smooth(0.15, 1.1, t); return { still: 1, z: 1.1 + 0.3 * d, crouch: 0.05 + 0.1 * d, lean: 0.06 + 0.08 * d, tape: 1, rhx: 0.36, rhy: 0.86 - 0.95 * d, rhz: 0.76, rhr: Math.PI, press: 1, curl: 1.3, ...WAIST_L, headRoll: 0.1 * (1 - d), headYaw: 0.1 * (1 - d), headPitch: -0.05 * d, browL: 0.15 + 0.3 * d, browR: 0.15 - 0.25 * d, browY: 0.02, lidL: 0.32 + 0.1 * d, lidR: 0.32 + 0.1 * d, squint: 0.3 * d, smirk: 0 }; },
    repeat: t => { const turn = smooth(0.9, 2.1, t), near = smooth(2.0, 3.0, t), eyes = smooth(0.7, 1.0, t);
      if (t < REPEAT.tape) return { still: 1, z: 0.8 + 0.78 * near, crouch: 0.26 * near, lean: 0.2 * near, yaw: -0.7 * (1 - turn), headYaw: -0.55 * (1 - turn), headPitch: -0.08 * near, lookX: -0.5 * (1 - eyes) + (eyes - turn) * 0.75, headRoll: 0.1 * smooth(3.4, 4.2, t), browL: 0.45 * turn, browR: 0.45 * turn, browY: -0.04 * turn, lidL: 0.1 + 0.28 * near, lidR: 0.1 + 0.28 * near, squint: 0.7 * near, smirk: 0, earL: t > 3.7 && t < 3.85 ? 0.5 : -0.2, earR: -0.2, ...WAIST_L, ...WAIST_R };
      const pressed = t > REPEAT.press; return { z: 1.1, crouch: 0.05, lean: 0.06, tape: 1, rhx: 0.36, rhy: 0.86 + (t < REPEAT.tape + 0.3 ? 0.08 : 0), rhz: 0.76, rhr: Math.PI + (pressed ? Math.sin(t * 9) * 0.04 : 0), press: 1, curl: 1.3, ...(t < REPEAT.press - 0.5 ? WAIST_L : { lhx: 0.02 + (pressed ? -0.12 : 0.06), lhy: 0.86, lhz: 0.86, lhr: -1.75 }), headRoll: pressed ? 0.12 * Math.sin(t * 2.4) : 0.1, headYaw: 0.1, lookX: t > REPEAT.press - 0.5 && !pressed ? 0.5 : 0, lookY: t > REPEAT.press - 0.5 && !pressed ? -0.4 : 0, browL: pressed ? 0.15 : 0.45, browR: pressed ? 0.15 : 0.45, browY: pressed ? 0.06 : -0.03, lidL: 0.32, lidR: 0.32, smirk: pressed ? 1 : 0.2 }; },
    // physically pained by your competence
    good: t => t < 0.9 ? { z: 0.5, lean: -0.3, headPitch: -0.2, lidL: 0, lidR: 0, squint: 0, browY: 0.15, browL: -0.3, browR: -0.3, earL: 0.9, earR: 0.9, frown: 1, smirk: 0, lhx: -0.5, lhy: 1.0, lhz: 0.45, rhx: 0.5, rhy: 1.0, rhz: 0.45, curl: 0 }
      : t < 3.1 ? { z: 0.5, crouch: 0.13, lean: 0.44, headPitch: 0.42, headRoll: 0.12, earL: -1.0, earR: -1.0, lidL: 0.75, lidR: 0.75, browL: -0.5, browR: -0.5, grit: 1, smirk: 0, lhx: -0.5, lhy: 0.4, lhz: 0.55, rhx: 0.5, rhy: 0.4, rhz: 0.55, curl: 0.9, lookY: -0.6 }
        : { z: 0.35, yaw: -0.85, headYaw: t > 4 ? 0.7 : -0.1, headPitch: 0.1, frown: 1, smirk: 0, lidL: 0.6, lidR: 0.5, browL: 0.45, browR: 0.45, browY: -0.05, earL: -0.6, earR: -0.6, lhx: 0.2, lhy: 0.5, lhz: 0.68, rhx: -0.2, rhy: 0.58, rhz: 0.72, lhr: 1.5, rhr: 1.5, curl: 1 },
    distress: t => ({ z: 0.95, crouch: 0.05, lean: 0.08, headRoll: 0.09, headPitch: 0.05, browL: -0.36, browR: -0.36, browY: 0.02, lidL: 0.24, lidR: 0.24, squint: 0.05, smirk: 0, earL: -0.45, earR: -0.45, lhx: -0.14, lhy: 0.5, lhz: 0.7, rhx: 0.14, rhy: 0.5, rhz: 0.7, lhr: 0.5, rhr: 0.5, curl: 0.9 }),
    sulk: t => ({ z: -0.35, x: 0.4, yaw: 2.5, crouch: 0.16, lean: 0.42, headPitch: 0.35, headYaw: t % 4 > 3 ? 0.85 : 0, earL: -1.1, earR: -1.1, frown: 1, smirk: 0, lidL: 0.6, lidR: 0.6 }),
    shrug: t => { const s = pulse(t, 0.3, 1.7), b = t > 2.1; return { z: 0.95, headRoll: s * 0.32, crouch: -0.03 * s, lhx: -0.62, lhy: 0.3 + s * 0.5, lhz: 0.42, lhr: s * 1.5, rhx: b ? 0.06 : 0.62, rhy: b ? 1.18 + Math.sin(t * 9) * 0.03 : 0.3 + s * 0.5, rhz: b ? 0.74 : 0.42, rhr: b ? 2.4 : -s * 1.5, biscuit: b ? 1 : 0, browY: s * 0.12, browL: 0, browR: 0, smirk: 0.3, lidL: 0.4, lidR: 0.4, curl: b ? 1.1 : 0.1 }; },
    gloat: t => ({ z: 1.1, lean: -0.18, headPitch: -0.22, headRoll: Math.sin(t * 6) * 0.07, crouch: Math.abs(Math.sin(t * 6)) * 0.05, smirk: 1, browL: 0.4, browR: 0.4, browY: 0.06, lidL: 0.4, lidR: 0.4, lhx: -0.12, lhy: 0.6 + Math.sin(t * 8) * 0.04, lhz: 0.68, rhx: 0.12, rhy: 0.6 - Math.sin(t * 8) * 0.04, rhz: 0.68, curl: 1.1 }),
    talk: t => ({ z: 0.95, x: Math.sin(t * 0.7) * 0.12, lean: 0.06 + Math.sin(t * 2.1) * 0.05, headYaw: Math.sin(t * 1.3) * 0.22, headRoll: Math.sin(t * 1.9) * 0.12, browL: 0.25 + Math.sin(t * 2.7) * 0.25, browR: 0.1 + Math.sin(t * 2.2 + 1) * 0.3, browY: 0.04, lhx: -0.5, lhy: 0.55 + Math.sin(t * 2.6) * 0.16, lhz: 0.55, lhr: 1.6, rhx: 0.5, rhy: 0.6 + Math.sin(t * 2.6 + 1.7) * 0.2, rhz: 0.6, rhr: 1.8, curl: 0.35, smirk: 0.7 }),
    warn: t => ({ z: 1.35 * smooth(0, 1.4, t), crouch: 0.2 * smooth(0, 1.4, t), lean: 0.12, headPitch: 0.02, headRoll: 0, browL: 0.62, browR: 0.62, browY: -0.05, lidL: 0.42, lidR: 0.42, squint: 0.7, smirk: 0.2, grit: t < 1.4 ? 1 : 0, prop: smooth(1.4, 1.9, t), rhx: 0.34, rhy: 0.9, rhz: 0.74, rhr: Math.PI, lhx: -0.62, lhy: 0.5 + Math.sin(t * 5) * 0.03, lhz: 0.6, lhr: 0.4, point: 1, curl: 1.3 }),
  };
  const IDLE: Act[] = ['stare', 'watch', 'stare', 'cocoa', 'steeple', 'threat', 'stare', 'preen', 'count', 'point', 'knit'];
  let idleAt = 0;
  function play(a: Act, hold = 0) { done?.(); done = null; act = a; t0 = time; dur = Math.max(LEN[a], hold); queue = []; return new Promise<void>(r => { done = r; }); }

  let rang = false, onBell = () => {};
  let forced: Pose & { open?: number } = {}; // held still for photographs
  const tmp = new V(), q = new THREE.Quaternion(), qt = new THREE.Quaternion();
  function update(dt: number, mouthOpen: number) {
    time += dt; const t = time - t0;
    if (act === 'threat' && t > 2.4 && !rang) { rang = true; onBell(); } else if (t < 2.4) rang = false;
    if (t > dur) { done?.(); done = null; act = queue.shift() ?? (mood < 0 ? 'sulk' : IDLE[idleAt++ % IDLE.length]); if (act === 'preen' && !patches.length) act = 'stare'; t0 = time; dur = LEN[act]; }
    const p = ACTS[act](time - t0);
    for (const k in REST) tgt[k] = forced[k as Ch] ?? p[k as Ch] ?? REST[k as Ch]; mouthOpen = forced.open ?? (act === 'distress' ? 0 : mouthOpen); // serious words come with a still face
    if (mouthOpen > 0.02) { tgt.headPitch -= mouthOpen * 0.12; tgt.browY += mouthOpen * 0.03; }
    for (const k in REST) { const [ks, d] = SOFT[k as Ch] ?? [170, 15]; for (let i = 0; i < 2; i++) { vel[k] += ((tgt[k] - cur[k]) * ks - vel[k] * d) * dt / 2; cur[k] += vel[k] * dt / 2; } }
    const c = cur as typeof REST;
    if (time > blinkAt) { blink = 1; blinkAt = time + (c.still > 0.5 ? range(4, 8) : rnd() < 0.2 ? 0.28 : range(1.8, 5)); } blink = Math.max(0, blink - dt * 7);

    const speed = (c.x - wasX) / Math.max(dt, 0.001); wasX = c.x; walk += Math.abs(speed) * dt * 5.2;
    const go = clamp(Math.abs(speed) * 1.6), br = Math.sin(time * 1.9) * 0.012 * (1 - clamp(c.still) * 0.6);
    root.position.set(c.x, 0, c.z); root.rotation.y = c.yaw;
    const bob = Math.abs(Math.sin(walk)) * 0.055 * go;
    hips.position.set(Math.sin(walk) * 0.03 * go, 0.68 - c.crouch * 1.2 + bob + br, 0); hips.rotation.z = Math.sin(walk) * 0.07 * go;
    torso.rotation.set(c.lean, 0, c.roll); torso.scale.set(1 - br * 0.6, 1 + br, 1 - br * 0.6);
    // feet: planted, or stepping in whichever way he is facing
    const legs = [legL, legR];
    boots.forEach((b, i) => { const s = b.userData.s as number, ph = walk + (i ? Math.PI : 0), st = Math.sin(ph) * 0.24 * go, up = Math.max(0, Math.cos(ph)) * 0.13 * go; b.position.set(s * 0.21, 0.11 + up, st); b.rotation.x = -up * 2; b.rotation.y = s * 0.22; tmp.set(s * 0.21, 0.17 + up, st - 0.02); legBase[i].set(s * 0.2 + hips.position.x, hips.position.y + 0.02, 0); legs[i](tmp); });
    // hands
    const place = (H: typeof HL, arm: typeof armL, x: number, y: number, z: number, r: number, s: number, t: number) => { tmp.set(x, y, z); arm(tmp); H.g.position.copy(tmp); q.setFromAxisAngle(new V(0, 0, 1), r * -s).multiply(qt.setFromAxisAngle(new V(1, 0, 0), -t)); H.g.quaternion.slerp(q, 0.5); };
    place(HL, armL, c.lhx, c.lhy, c.lhz, c.lhr, 1, c.lht); place(HR, armR, c.rhx, c.rhy, c.rhz, c.rhr, -1, c.rht);
    HL.fingers.forEach((f, i) => { f.rotation.x = -(i === 1 ? c.curl * (1 - c.press) : c.curl) * (1 + i * 0.08); }); HR.fingers.forEach((f, i) => { f.scale.setScalar(i === 1 ? 1 + 0.45 * c.point * clamp(c.rht) : 1); f.rotation.x = -(i < c.count - 0.5 ? 0 : i === 1 ? c.curl * (1 - c.point) : c.curl) * (1 + i * 0.08); });
    biscuit.visible = c.biscuit > 0.05; biscuit.scale.setScalar(clamp(c.biscuit, 0.01, 1.2)); needle.visible = c.needle > 0.05; needle.scale.setScalar(clamp(c.needle, 0.01, 1.2)); photo.visible = c.prop > 0.05; photo.scale.setScalar(clamp(c.prop, 0.01, 1.2)); seat.visible = !photo.visible; card.visible = c.card > 0.05; card.scale.setScalar(clamp(c.card, 0.01, 1.2)); heldTape.visible = c.tape > 0.05; heldTape.scale.setScalar(clamp(c.tape, 0.01, 1.2) * 1.35); photo.rotation.z = Math.cos(c.rhr) > 0 ? 0 : Math.PI;
    mug.visible = c.mug > 0.05; mug.scale.setScalar(clamp(c.mug, 0.01, 1.2)); steam.forEach((s, i) => { s.rotation.y = time * 1.4 + i * 2; });
    // face
    head.rotation.set(c.headPitch - c.lean * 0.6, c.headYaw, c.headRoll);
    const j = CALM ? 0 : Math.sin(time * 13) * 0.012 * (Math.sin(time * 0.7) > 0.6 ? 1 : 0);
    for (const [e, lid, k] of [[eL, c.lidL, 1], [eR, c.lidR, 0.85]] as const) { e.ball.rotation.set(-c.lookY * 0.55 + j, c.lookX * 0.55 + j, 0); const cl = Math.max(lid, blink * k); e.up.rotation.x = -0.75 + cl * 1.75; e.lo.rotation.x = 0.85 - Math.max(c.squint * 0.75, blink * 0.5); }
    const by = 0.735 + clamp(c.browY, -0.05, 0.02); brow.forEach((b, i) => { const f = clamp(i ? c.browR : c.browL); b.position.set(0, by - f * 0.1, 0.5 + f * 0.06); }); brow[0].rotation.z = -c.browL * 0.5 - 0.03; brow[1].rotation.z = c.browR * 0.5 + 0.03; // positive is a frown
    shapeMouth(mouthOpen, c.smirk, c.frown, clamp(c.oh), clamp(c.grit), dt);
    ears[0].rotation.set(0, -vel.headYaw * 0.03, -0.12 - c.earL * 0.45 - vel.headPitch * 0.03 + Math.sin(time * 2.3) * 0.02); ears[1].rotation.set(0, -vel.headYaw * 0.03, 0.12 + c.earR * 0.45 + vel.headPitch * 0.03);
    tail.forEach((g, i) => { g.rotation.z = -0.36 - i * 0.05 - vel.headRoll * 0.05 - vel.x * 0.09 + Math.sin(time * 1.7 - i * 0.6) * 0.03 + (CALM ? 0 : Math.sin(time * 27 - i * 0.9) * 0.2 * c.jingle); g.rotation.x = -vel.headPitch * 0.045 - vel.z * 0.05 + (i ? 0.12 : 0); });
    nose.rotation.x = 0.06 + Math.max(0, Math.sin(time * 0.9) - 0.93) * Math.sin(time * 40) * 1.2;
    for (const p of patches) { const a = time - p.born, s = a < 0.9 ? 1 + Math.exp(-a * 5) * Math.cos(a * 19) * 0.75 : 1; p.g.scale.setScalar(Math.max(0.05, s)); p.lights.forEach((l, i) => l.color.setScalar(CALM || (Math.floor(time * 1.6) + i) % 2 ? 2.6 : 0.12)); /* under two changes a second */ }
    wisps.t.value += dt; wisps.visible = wisps.t.value < 2.4 && act !== 'distress' && !CALM && on('particles');
    bulb.rotation.z = CALM ? 0 : Math.sin(time * 0.9) * 0.045; bulb.rotation.x = CALM ? 0 : Math.cos(time * 0.73) * 0.03;
    lamp.intensity = 8.5 * (stress && !CALM && Math.sin(time * 23) * Math.sin(time * 7.1) > 0.75 ? 0.55 : 1);
  }

  function frame(tight: number) { cam.position.set(0, 1.6, 3.28 - tight * 0.3); cam.lookAt(0, 1.45 + tight * 0.1, 0.2); cam.updateMatrixWorld(); }
  frame(0);
  return {
    setHostage: (c: HTMLCanvasElement) => { drawPhoto(photoC.getContext('2d')!, c); for (const o of [photo, seat]) { const m = o.material as THREE.MeshStandardMaterial; m.map!.needsUpdate = m.emissiveMap!.needsUpdate = true; } }, scene, cam, update, play, bell: (f: () => void) => { onBell = f; }, pose: (p: Pose & { open?: number }) => { forced = p; }, skip: (s: number) => { t0 -= s; dur += s; }, clearPatches() { for (const p of patches) for (const o of [p.g, ...p.more]) o.removeFromParent(); patches.length = 0; handL.visible = true; }, addPatch, shamePatch, patches, setDate, setTape, frame, setMood: (m: number) => { mood = m; }, setStress: (s: number) => { stress = s; }, busy: () => !!done, get act() { return act; }, spot: (id: number) => patches.find(p => p.id === id) };
}
