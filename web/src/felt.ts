// Hand-made materials: everything visible is drawn in code, no image files.
import * as THREE from 'three';
import { C, on } from './look.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const LITE = new URLSearchParams(location.search).has('lite') || (matchMedia('(pointer: coarse)').matches && !new URLSearchParams(location.search).has('full'));
export const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

let seed = 20261227;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const range = (a: number, b: number) => a + rnd() * (b - a);
export const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Lets the browser draw a frame, once this has been busy for a while. Everything is built in steps, so the loading picture never freezes. */
let busy = performance.now(); export const breath = () => performance.now() - busy < 40 ? null : new Promise<void>(r => setTimeout(() => { busy = performance.now(); r(); }));

/** `read`: its pixels are read back later, so it stays in ordinary memory. Fetching them from the graphics card stopped the page for a second. */
export function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, read = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d', { willReadFrequently: read })!, w, h);
  return c;
}
export function tex(c: HTMLCanvasElement, srgb = true, rx = 0, ry = rx) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  t.anisotropy = LITE ? 2 : 8;
  return t;
}

// Matted wool: thousands of short curled fibres. Used as both tint and bump.
const fibre = canvas(512, 512, () => {}, true);
{
  const w = 512, h = 512, g = fibre.getContext('2d')!; g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {
    if (i % 500 === 0) await breath();
    const x = rnd() * w, y = rnd() * h, a = rnd() * 6.3, l = range(6, 26), v = Math.floor(range(120, 255));
    g.strokeStyle = `rgba(${v},${v},${v},${range(0.12, 0.5)})`; g.lineWidth = range(0.6, 1.8);
    for (const ox of [0, -w, w]) { g.beginPath(); g.moveTo(x + ox, y); g.quadraticCurveTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l, x + ox + Math.cos(a + 1.1) * l, y + Math.sin(a + 1.1) * l); g.stroke(); }
  }
}
const NEW = on('materials');
/** A normal map worked out from a drawn height map. Crisper than a bump map, and one texture read instead of three. Pauses every 160 rows for whoever wants to let the page breathe. */
function* normals(c: HTMLCanvasElement, k: number) {
  const w = c.width, h = c.height, s = c.getContext('2d')!.getImageData(0, 0, w, h).data, d = new ImageData(w, h), o = d.data;
  for (let y = 0, i = 0; y < h; y++) { if (y % 160 === 159) yield; const a = (y ? y - 1 : h - 1) * w, b = (y < h - 1 ? y + 1 : 0) * w, r = y * w; for (let x = 0; x < w; x++, i += 4) { const nx = (s[(r + (x ? x - 1 : w - 1)) * 4] - s[(r + (x < w - 1 ? x + 1 : 0)) * 4]) * k / 255, ny = (s[(b + x) * 4] - s[(a + x) * 4]) * k / 255, l = 127.5 / Math.sqrt(nx * nx + ny * ny + 1); o[i] = nx * l + 127.5; o[i + 1] = ny * l + 127.5; o[i + 2] = l + 127.5; o[i + 3] = 255; } }
  return canvas(w, h, g => g.putImageData(d, 0, 0));
}
const atOnce = <T>(g: Generator<undefined, T>) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
const slowly = async <T>(g: Generator<undefined, T>) => { for (;;) { const r = g.next(); if (r.done) return r.value; await breath(); } };
/** The raised surface of a material: height map `c`, repeated, at the strength its bump map used to have. */
const reliefs = new Map<HTMLCanvasElement, THREE.Texture>();
export function relief(c: HTMLCanvasElement, rx: number, ry: number, bump: number, k = 1.6): THREE.MeshStandardMaterialParameters {
  if (!NEW) return { bumpMap: tex(c, false, rx, ry), bumpScale: bump };
  if (!reliefs.has(c)) reliefs.set(c, tex(atOnce(normals(c, k)), false, 1)); const t = reliefs.get(c)!.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return { normalMap: t, normalScale: new THREE.Vector2(bump / 5, bump / 5) };
}
const fibreTex = new Map<number, THREE.Texture>();
const fibres = (rep: number) => { if (!fibreTex.has(rep)) fibreTex.set(rep, tex(fibre, true, rep)); return fibreTex.get(rep)!; };

const cache = new Map<string, THREE.MeshPhysicalMaterial>();
export function felt(color: THREE.ColorRepresentation, rep = 2, bump = 3) {
  const key = new THREE.Color(color).getHexString() + rep + bump;
  let m = cache.get(key);
  if (!m) {
    const c = new THREE.Color(color);
    m = new THREE.MeshPhysicalMaterial({ color: c, map: fibres(rep), ...relief(fibre, rep, rep, bump), roughness: 1 });
    if (!LITE) { m.sheen = 0.7; m.sheenRoughness = 0.55; m.sheenColor = c.clone().lerp(new THREE.Color('#fff3dc'), 0.45); }
    cache.set(key, m);
  }
  return m;
}

/** For paper with words on it: the sharper copy of the texture, and a little light of its own, so it can be read in a dark room. */
export const crisp = <T extends THREE.MeshStandardMaterial>(m: T) => Object.assign(m, { customProgramCacheKey: () => 'crisp', onBeforeCompile: (s: { fragmentShader: string }) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -0.9 )')).replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('spotLightShadow.shadowIntensity', 'spotLightShadow.shadowIntensity * 0.4').replace('spotLightShadow.shadowRadius', 'spotLightShadow.shadowRadius * 2.5')) /* the shadow of the television is only a hint on paper that must be read */.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.05;'); } });
export const paper = (c: HTMLCanvasElement, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ map: tex(c), color: on('colour') ? '#b2a89e' : '#ffffff' /* paper stays quieter than his face */, roughness: 0.92, ...relief(fibre, 1, 1, 0.6), side: THREE.DoubleSide, ...extra });

const corrugation = canvas(256, 64, (g, w, h) => {
  g.fillStyle = '#9a7146'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c69c68'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7);
  g.strokeStyle = '#d2a974'; g.lineWidth = 5; g.beginPath();
  for (let x = 0; x <= w; x += 2) g.lineTo(x, h / 2 + Math.sin(x / 256 * Math.PI * 2 * 9) * 21);
  g.stroke();
});
const kraft = canvas(512, 512, (g, w, h) => {
  g.fillStyle = '#b98d5a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '70,44,20' : '240,208,160'},${range(0.04, 0.2)})`; g.fillRect(rnd() * w, rnd() * h, range(2, 18), range(0.7, 1.8)); }
  for (let y = 0; y < h; y += 14) { g.fillStyle = 'rgba(60,35,15,.10)'; g.fillRect(0, y, w, 5); }
}, true);
export const cardboard = (tint: THREE.ColorRepresentation = '#ffffff', rep = 1) => new THREE.MeshStandardMaterial({ map: tex(kraft, true, rep), ...relief(kraft, rep, rep, 1.5), roughness: 0.95, color: tint });
// Worn varnish over walnut: long grain, a few knots, and patches where elbows have taken the shine off.
const grain = (g: CanvasRenderingContext2D, w: number, h: number, dark: string, light: string, a: number) => { for (let i = 0; i < 420; i++) { const y = rnd() * h, p = rnd() * 6.3, q = range(1, 7), l = rnd() < 0.7; g.strokeStyle = 'rgba(' + (l ? dark : light) + ',' + range(0.05, a) + ')'; g.lineWidth = range(0.6, l ? 4 : 1.6); for (const o of [-h, 0, h]) { g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + o + Math.sin(x / w * 6.283 + p) * q + Math.sin(x / w * 12.566 + p * 2) * q * 0.4); g.stroke(); } } };
let woods: [THREE.Texture, THREE.Texture] | null = null;
const planks = new Map<string, THREE.MeshStandardMaterial>(), edges = new Map<number, THREE.MeshStandardMaterial>();
export function wood(tint: THREE.ColorRepresentation, rep = 1) {
  if (!NEW) return cardboard(tint, rep); const key = tint + ' ' + rep, had = planks.get(key); if (had) return had;
  woods ??= [tex(canvas(512, 512, (g, w, h) => { g.fillStyle = '#cda684'; g.fillRect(0, 0, w, h); grain(g, w, h, '70,38,20', '255,226,190', 0.2); }), true, 1),
    tex(canvas(512, 512, (g, w, h) => { g.fillStyle = 'rgb(255,96,0)'; g.fillRect(0, 0, w, h); g.filter = 'blur(9px)'; for (let i = 0; i < 46; i++) { const v = Math.floor(range(60, 225)); g.fillStyle = 'rgba(255,' + v + ',0,.55)'; g.beginPath(); g.ellipse(range(40, w - 40), range(40, h - 40), range(12, 70), range(6, 26), 0, 0, 7); g.fill(); } g.filter = 'none'; grain(g, w, h, '255,215,0', '255,70,0', 0.3); }), false, 1)];
  const [map, rough] = woods.map(t => { const c = t.clone(); c.repeat.set(rep, rep); c.needsUpdate = true; return c; }); const m = new THREE.MeshStandardMaterial({ color: tint, map, roughnessMap: rough, roughness: 1, envMapIntensity: 0.9 }); planks.set(key, m); return m;
}
/** Dull brass, handled a lot. */
export const brass = (color: THREE.ColorRepresentation, metalness: number, roughness: number) => new THREE.MeshStandardMaterial(NEW ? { color, metalness: 0.95, roughness: 0.48, ...relief(fibre, 1, 1, 0.5), envMapIntensity: 1.8 } : { color, metalness, roughness });
export const cardEdge = (rep = 3) => { let m = edges.get(rep); if (!m) edges.set(rep, m = new THREE.MeshStandardMaterial({ map: tex(corrugation, true, rep, 1), roughness: 1 })); return m; };

// Chunky knitting. paint(col,row) returns the yarn colour of one stitch.
function* weave(cols: number, rows: number, px: number, paint: (c: number, r: number) => string): Generator<undefined, { col: HTMLCanvasElement; hgt: HTMLCanvasElement }> {
  const stitch = (g: CanvasRenderingContext2D, x: number, y: number, fill: (side: number) => void) => {
    for (const s of [-1, 1]) {
      g.save(); g.translate(x + px / 2 + s * px * 0.235, y + px * 0.5); g.rotate(-s * 0.5); g.scale(1, 1.75);
      g.beginPath(); g.arc(0, 0, px * 0.31, 0, 7); fill(s); g.restore();
    }
  };
  const col = canvas(cols * px, rows * px, () => {}, true), hgt = canvas(cols * px, rows * px, () => {}, true);
  {
    const g = col.getContext('2d')!; g.fillStyle = '#0b0807'; g.fillRect(0, 0, col.width, col.height);
    for (let r = -1; r < rows + 1; r++) { for (let c = 0; c < cols; c++) {
      const base = new THREE.Color(paint(c, (r + rows) % rows)).offsetHSL(0, 0, range(-0.025, 0.025)), hex = '#' + base.getHexString();
      stitch(g, c * px, r * px, () => {
        g.fillStyle = hex; g.fill();
        g.lineWidth = px * 0.045;
        for (let i = 0; i < 3; i++) { g.strokeStyle = i % 2 ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(-px * 0.2 + i * px * 0.15, -px * 0.25); g.lineTo(-px * 0.12 + i * px * 0.15, px * 0.25); g.stroke(); }
      });
    } yield; }
  }
  {
    const g = hgt.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, hgt.width, hgt.height);
    for (let r = -1; r < rows + 1; r++) { for (let c = 0; c < cols; c++) stitch(g, c * px, r * px, () => {
      const q = g.createRadialGradient(0, 0, 0, 0, 0, px * 0.31); q.addColorStop(0, '#fff'); q.addColorStop(1, '#333'); g.fillStyle = q; g.fill(); if (NEW) { g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = px * 0.05; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(-px * 0.3, i * px * 0.1); g.lineTo(px * 0.3, i * px * 0.1 - px * 0.12); g.stroke(); } } // the twist in the yarn
    }); yield; }
  }
  return { col, hgt };
}
/** Knits at once. Only for small pieces while somebody is watching. */
export const knit = (...a: Parameters<typeof weave>) => atOnce(weave(...a));
/** Knits row by row, with pauses, while the loading picture is up. */
export const knitted = async (...a: Parameters<typeof weave>) => { const k = await slowly(weave(...a)); if (NEW) reliefs.set(k.hgt, tex(await slowly(normals(k.hgt, 2.2)), false, 1)); return k; };
export function knitMat(k: { col: HTMLCanvasElement; hgt: HTMLCanvasElement }, rx = 1, ry = 1, bump = 6) {
  const m = new THREE.MeshPhysicalMaterial({ map: tex(k.col, true, rx, ry), ...relief(k.hgt, rx, ry, bump, 2.2), roughness: 1 });
  if (!LITE) { m.sheen = 0.5; m.sheenRoughness = 0.6; m.sheenColor = new THREE.Color('#8a7a66'); }
  return m;
}

// Loose wool standing off a surface: one instanced draw call of thin shells.
/** Glues a pile of small still objects into one mesh, colours kept, so the processor sends one draw call instead of dozens. */
export function bake(g: THREE.Group, mat: THREE.MeshStandardMaterial) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), geos: THREE.BufferGeometry[] = [], old: THREE.Mesh[] = [];
  g.traverse(o => { const m = o as THREE.Mesh, c = m.material as THREE.MeshStandardMaterial; if (!m.isMesh || c.transparent) return; const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(inv.clone().multiply(m.matrixWorld)); const n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.color.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); geos.push(q); old.push(m); });
  const one = new THREE.Mesh(mergeGeometries(geos), mat); mat.color.set('#ffffff'); mat.vertexColors = true; one.castShadow = one.receiveShadow = true; old.forEach(m => m.removeFromParent()); g.add(one); return one;
}

/** Joins the pieces lying directly in `g` that share a material and never move by themselves. Looks the same, fewer draw calls. */
export function glue(g: THREE.Object3D) {
  const same = new Map<string, THREE.Mesh[]>(); for (const o of g.children) { const m = o as THREE.Mesh; if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && !m.children.length && !Array.isArray(m.material) && m.geometry.attributes.uv) { const k = m.material.uuid + m.castShadow + m.receiveShadow; same.set(k, [...(same.get(k) ?? []), m]); } }
  for (const set of same.values()) if (set.length > 1) {
    const one = new THREE.Mesh(mergeGeometries(set.map(m => { m.updateMatrix(); const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const a in q.attributes) if (!/^(position|normal|uv)$/.test(a)) q.deleteAttribute(a); return q.applyMatrix4(m.matrix); })), set[0].material);
    one.castShadow = set[0].castShadow; one.receiveShadow = set[0].receiveShadow; for (const m of set) m.removeFromParent(); g.add(one);
  }
}

export function fuzz(mesh: THREE.Mesh, len = 0.05, dens = 60, layers = LITE ? 5 : 12, tint: THREE.ColorRepresentation = '#ffffff') {
  const src = mesh.material as THREE.MeshStandardMaterial;
  const m = new THREE.MeshStandardMaterial({ color: src.color.clone().multiply(new THREE.Color(tint)), roughness: 1, vertexColors: src.vertexColors });
  if (src.emissiveMap) { m.emissive.copy(src.emissive); m.emissiveMap = src.emissiveMap; m.emissiveIntensity = src.emissiveIntensity * 0.7; }
  m.onBeforeCompile = s => {
    s.uniforms.uLen = { value: len }; s.uniforms.uDens = { value: dens }; s.uniforms.uN = { value: layers };
    s.vertexShader = 'uniform float uLen,uN; varying vec3 vP; varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vP=position; vH=(float(gl_InstanceID)+1.)/uN; transformed+=normal*uLen*vH; transformed.y-=uLen*vH*vH*.35;');
    s.fragmentShader = 'uniform float uDens; varying vec3 vP; varying float vH;\nfloat h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n' + s.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n vec3 g=vP*uDens+vH*vec3(.9,-.4,.6); vec3 c=floor(g); float r=h3(c+7.); if(r<vH*.92||length(fract(g)-.5)>.62-vH*.42) discard; diffuseColor.rgb*=mix(.55,1.25,vH)*mix(.85,1.15,h3(c));');
  };
  m.customProgramCacheKey = () => 'fuzz';
  const f = new THREE.InstancedMesh(mesh.geometry, m, layers);
  f.receiveShadow = true; f.frustumCulled = false;
  mesh.add(f);
  return mesh;
}

export function mesh(parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s: number | [number, number, number] = 1) {
  const o = new THREE.Mesh(g, m);
  o.position.set(...p); o.rotation.set(...r);
  if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
}
export function group(parent: THREE.Object3D, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0]) {
  const o = new THREE.Group(); o.position.set(...p); o.rotation.set(...r); parent.add(o); return o;
}
export function yarn(parent: THREE.Object3D, pts: [number, number, number][], radius: number, color: string, segs = 40) {
  return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), segs, radius, 6), felt(color, 6));
}

// Tinsel: thin foil strips around a curve, ordered from its end so a fuse can burn by lowering count.
export function tinsel(parent: THREE.Object3D, curve: THREE.Curve<THREE.Vector3>, n: number, len: number, colors: string[], width = 0.018) {
  const m = new THREE.MeshStandardMaterial({ metalness: 1, roughness: NEW ? 0.27 : 0.24, side: THREE.DoubleSide, envMapIntensity: 2.2 });
  const t = new THREE.InstancedMesh(new THREE.PlaneGeometry(width, 1).translate(0, 0.5, 0), m, LITE ? Math.floor(n * 0.5) : n);
  const o = new THREE.Object3D();
  for (let i = 0; i < t.count; i++) {
    const u = 1 - i / t.count;
    curve.getPoint(u, o.position); o.rotation.set(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3); o.scale.set(1, len * range(0.55, 1.1), 1); o.updateMatrix();
    t.setMatrixAt(i, o.matrix); t.setColorAt(i, new THREE.Color(pick(colors)));
  }
  t.castShadow = false; t.frustumCulled = false;
  parent.add(t);
  return t;
}

// Letters cut from magazines. Each is its own scrap of paper.
const FACES = ['900 {}px Impact, sans-serif', '700 {}px Georgia, serif', '900 {}px "Arial Black", sans-serif', '700 {}px "Courier New", monospace', 'italic 700 {}px "Times New Roman", serif', '700 {}px "Trebuchet MS", sans-serif'];
const SCRAPS: [string, string][] = [['#f3ead2', '#161210'], [C.scraps[0], '#fff3d8'], ['#171513', '#f1e6c8'], [C.scraps[1], '#1c1408'], [C.scraps[2], '#fdf4dd'], ['#efe6d6', '#b3231d'], [C.scraps[3], '#231018'], ['#fffdf5', '#26408f']];
export function ransom(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, size: number, center = true) {
  const lines: string[] = [''], cw = size * 0.86;
  for (const w of text.toUpperCase().split(' ')) { const l = lines.at(-1)!; if (l && (l.length + 1 + w.length) * cw > maxW) lines.push(w); else lines[lines.length - 1] = l ? l + ' ' + w : w; }
  lines.forEach((l, li) => {
    let px = x + (center ? (maxW - l.length * cw) / 2 : 0);
    for (const ch of l) {
      if (ch !== ' ') {
        const [bg, fg] = pick(SCRAPS), s = size * range(0.82, 1.12), w = s * range(0.82, 1.02), h = s * range(1.05, 1.25);
        g.save(); g.translate(px + cw / 2, y + li * size * 1.38 + size / 2 + range(-4, 4)); g.rotate(range(-0.13, 0.13));
        g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 7; g.shadowOffsetY = 4;
        g.fillStyle = bg; g.beginPath(); g.moveTo(-w / 2 + range(-3, 3), -h / 2 + range(-3, 3)); g.lineTo(w / 2 + range(-3, 3), -h / 2 + range(-3, 3)); g.lineTo(w / 2 + range(-3, 3), h / 2 + range(-3, 3)); g.lineTo(-w / 2 + range(-3, 3), h / 2 + range(-3, 3)); g.fill();
        g.shadowColor = 'transparent'; g.fillStyle = fg; g.font = pick(FACES).replace('{}', String(Math.round(s * 0.92))); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 0, s * 0.05, w * 0.95);
        g.restore();
      }
      px += cw;
    }
  });
  return lines.length * size * 1.38;
}
export const HAND = '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive';
