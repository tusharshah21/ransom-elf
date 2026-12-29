// The room you sit in: one continuous set. Every control is an object.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { confetti, dust, smoke, sparks } from './bits.ts';
import { C, on } from './look.ts';
import { snow } from './hostage.ts';
import { CARDS, PROMISES } from '../../elf/phrases.ts';
import { CALM, HAND, LITE, bake, canvas, cardEdge, cardboard, clamp, felt, fuzz, glue, group, knitMat, knitted, mesh, paper, pick, ransom, range, rnd, tex, tinsel, wood, brass, relief, yarn, breath, crisp } from './felt.ts';
const INK = on('colour') ? '#8a0a0c' : '#b3231d'; // red letters on the signs, dark enough to stay 4.5 to 1 after the lamps and the film

const V = THREE.Vector3;
type P3 = [number, number, number];
export interface Day { result: string }

export async function makeRoom(feed: THREE.Texture, hostage: HTMLCanvasElement, photo: HTMLCanvasElement) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#050404');
  const glow = new THREE.Group(); scene.add(glow);

  // ---------- wall: one enormous jumper ----------
  await breath();
  const wallK = await knitted(48, 48, LITE ? 14 : 22, (c, r) => {
    const m = r % 24, x = c % 12;
    if (m === 2 || m === 12) return C.wall[2]; // quiet on purpose: the wall is not the star
    if (m > 3 && m < 11) { const k = Math.abs(x - 6) + Math.abs(m - 7); return k === 3 ? C.wall[3] : k < 2 ? C.wall[4] : k > 6 ? C.wall[5] : C.wall[6]; }
    return (c + r * 5) % 11 === 0 ? C.wall[1] : C.wall[0];
  });
  const wall = mesh(scene, new THREE.PlaneGeometry(26, 17), Object.assign(knitMat(wallK, 3, 2, 9), { sheen: 0 }), [0, 5.5, -2.2]); wall.castShadow = false;

  // ---------- desk ----------
  await breath();
  const desk = group(scene);
  const top = mesh(desk, new RoundedBoxGeometry(19, 0.5, 9, 4, 0.12), wood(C.desk, 3), [0, -0.25, 2.3]); top.castShadow = false;
  mesh(desk, new THREE.PlaneGeometry(19, 0.42), cardEdge(8), [0, -0.27, 6.805]);
  const run = new THREE.Shape(); run.moveTo(-3.1, -2.2); for (let i = 0; i <= 24; i++) run.lineTo(-3.1 + i * 6.2 / 24, i % 2 ? 4.5 : 4.2); run.lineTo(3.1, -2.2);
  const mat = mesh(desk, new THREE.ExtrudeGeometry(run, { depth: 0.03, bevelEnabled: false }), Object.assign(felt(C.runner, 1).clone(), on('colour') ? { sheen: 0 } : {}), [0, 0.035, 2.3], [Math.PI / 2, 0, 0]); mat.castShadow = false;
  tinsel(desk, new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => new V(-9 + i * 1.3, i % 2 ? -0.5 : -0.06, 6.85))), 2200, 0.3, C.garland, 0.026);

  // ---------- CCTV monitor ----------
  await breath();
  const tv = group(scene);
  const W = 4.9, H = 3.95, SW = 3.72, SH = 2.79, sy = 2.18;
  const shell = wood(C.tv, 1.3);
  mesh(tv, new RoundedBoxGeometry(W, H, 1.9, 4, 0.12), shell, [0, H / 2 + 0.08, -0.75]);
  const fr = new THREE.Shape(); fr.moveTo(-W / 2, -H / 2); fr.lineTo(W / 2, -H / 2); fr.lineTo(W / 2, H / 2); fr.lineTo(-W / 2, H / 2);
  const ho = new THREE.Path(), hw = SW / 2, hh = SH / 2, cr = 0.3, oy = sy - H / 2 - 0.08 + 0.08; ho.moveTo(-hw + cr, oy - hh); ho.lineTo(hw - cr, oy - hh); ho.quadraticCurveTo(hw, oy - hh, hw, oy - hh + cr); ho.lineTo(hw, oy + hh - cr); ho.quadraticCurveTo(hw, oy + hh, hw - cr, oy + hh); ho.lineTo(-hw + cr, oy + hh); ho.quadraticCurveTo(-hw, oy + hh, -hw, oy + hh - cr); ho.lineTo(-hw, oy - hh + cr); ho.quadraticCurveTo(-hw, oy - hh, -hw + cr, oy - hh); fr.holes.push(ho);
  const bez = mesh(tv, new THREE.ExtrudeGeometry(fr, { depth: 0.2, bevelEnabled: false, curveSegments: 10 }), [wood(C.bezel, 0.22), cardEdge(0.8)], [0, H / 2 + 0.08, 0.22]);
  yarn(bez, Array.from({ length: 49 }, (_, i) => { const a = i / 48 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 0.32; return [Math.sign(c) * Math.abs(c) ** e * (hw + 0.07), oy + Math.sign(s) * Math.abs(s) ** e * (hh + 0.07), 0.23] as P3; }), 0.042, '#26211f', 160);
  const scr = new THREE.PlaneGeometry(SW + 0.1, SH + 0.1, 28, 20), sp = scr.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) / hw, y = sp.getY(i) / hh; sp.setZ(i, 0.16 * (1 - (x * x + y * y) * 0.5)); } scr.computeVertexNormals();
  const osdC = canvas(640, 480, () => {}), osdT = tex(osdC); osdT.minFilter = THREE.LinearFilter; osdT.generateMipmaps = false;
  const screenU = { feed: { value: feed }, osd: { value: osdT }, time: { value: 0 }, glitch: { value: 0 }, calm: { value: CALM ? 1 : 0 }, gain: { value: on('light') ? 1.55 : 1.34 } };
  const screen = mesh(tv, scr, new THREE.ShaderMaterial({
    uniforms: screenU, vertexShader: 'varying vec2 u; varying vec3 n,e; void main(){u=uv; vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; e=-p.xyz; gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform sampler2D feed,osd; uniform float time,glitch,calm,gain; varying vec2 u; varying vec3 n,e;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){
        vec2 c=u-.5; vec2 q=.5+c*(1.+dot(c,c)*.16); float t=calm>.5?0.:time;
        float band=smoothstep(.07,0.,abs(fract(q.y+t*.043)-.5))*min(glitch*1.6,1.)*(1.-calm); // tape damage only when something is meant to go wrong
        float tear=glitch*(h(vec2(floor(q.y*38.),floor(t*24.)))-.5)*.16;
        float jig=(h(vec2(floor(q.y*240.),floor(t*30.)))-.5)*(.0005+band*.02+glitch*.002);
        q.x+=jig+tear;
        vec3 a=texture2D(feed,q).rgb, l=texture2D(feed,q+vec2(-.0022-glitch*.004,0.)).rgb, r=texture2D(feed,q+vec2(.0026+glitch*.004,.0005)).rgb;
        vec3 v=vec3(l.r*.6+a.r*.4,a.g,r.b*.6+a.b*.4);
        float y=dot(v,vec3(.3,.59,.11)); v=mix(vec3(y),v,1.18); v=pow(max(v,0.),vec3(1.16))*vec3(${C.gain.map(x => x.toFixed(2))});
        v=v*1.45/(1.+v*.45); float g=h(q*vec2(640.,480.)+floor(t*30.)*7.3); v+=(g-.5)*(.035+band*.22+glitch*.6)*(.25+y);
        v+=band*vec3(.05,.07,.07);
        vec4 o=texture2D(osd,q+vec2(tear*.5,0.)); v=mix(v,o.rgb*1.15,o.a);
        float sl=q.y*170.; v*=1.-.34*(.5+.5*sin(sl*6.28318))*smoothstep(.62,.22,fwidth(sl)); float gx=u.x*420.; v*=1.-.12*(.5+.5*sin(gx*6.28318))*smoothstep(.5,.2,fwidth(gx));
        v*=1.-smoothstep(.28,.78,length(c*vec2(1.05,1.12)))*.75;
        float edge=smoothstep(0.,.012,q.x)*smoothstep(1.,.988,q.x)*smoothstep(0.,.014,q.y)*smoothstep(1.,.986,q.y);
        float f=pow(1.-max(dot(normalize(n),normalize(e)),0.),3.);
        vec2 w=u-vec2(.17,.84); float win=smoothstep(.11,.0,abs(w.x+w.y*.4))*smoothstep(.1,.0,abs(w.y));
        vec3 shine=vec3(.55,.5,.4)*(win*.07+f*.04);
        ${on('materials') ? `vec3 rr=reflect(-normalize(e),normalize(n)); vec2 k=vec2(rr.x+.16+rr.y*.12,rr.y-.27); // a window somewhere behind you, bent by the glass
        float pane=smoothstep(.13,.1,abs(k.x))*smoothstep(.12,.08,abs(k.y))*smoothstep(.006,.014,abs(k.x))*smoothstep(.006,.014,abs(k.y+.02)); shine=vec3(.62,.6,.66)*(pane*.075+f*.05+smoothstep(-.1,.5,rr.y)*.012);` : ''}
        gl_FragColor=vec4(v*edge*gain+shine,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), [0, sy, 0.24]); screen.castShadow = false;
  // furniture on the monitor
  for (const [x, y, r, l] of [[-2.02, 3.9, 0.7, 0.9], [2.0, 3.88, -0.6, 1.0], [2.12, 0.42, 0.5, 0.8]] as const) mesh(tv, new THREE.PlaneGeometry(l, 0.24), new THREE.MeshStandardMaterial({ color: C.tape, roughness: 0.45, metalness: 0.35, bumpMap: (felt('#fff', 2) as THREE.MeshPhysicalMaterial).bumpMap, normalMap: (felt('#fff', 2) as THREE.MeshPhysicalMaterial).normalMap, side: THREE.DoubleSide }), [x, y, 0.428], [0, 0, r]);
  mesh(tv, new THREE.PlaneGeometry(1.9, 0.27), paper(canvas(760, 108, (g, w, h) => { g.fillStyle = '#17120f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f3ead2'; g.font = '700 58px "Courier New", monospace'; g.textAlign = 'center'; g.fillText('CAM 1 : BASEMENT', w / 2, 74); })), [-0.75, 0.46, 0.43], [0, 0, -0.012]);
  const knobs = [0, 1, 2].map(i => { const k = group(tv, [0.72 + i * 0.44, 0.46, 0.43]); fuzz(mesh(k, new THREE.CylinderGeometry(0.15, 0.17, 0.14, 22), felt(C.knobs[i], 1), [0, 0, 0.07], [Math.PI / 2, 0, 0]), 0.03, 50, LITE ? 3 : 6); mesh(k, new THREE.BoxGeometry(0.03, 0.15, 0.03), felt('#f3ead2'), [0, 0.06, 0.15]); k.rotation.z = [0.6, -0.9, 0.2][i]; return k; });
  // tangled fairy lights around the bezel
  const wire: P3[] = [], glint = new THREE.Color();
  for (let i = 0; i <= 26; i++) { const a = -0.42 + i / 26 * Math.PI * 1.28, c = Math.cos(a), s = Math.sin(a), e = 0.36; wire.push([Math.sign(c) * Math.abs(c) ** e * (W / 2 - 0.1) + range(-0.05, 0.05), 2.1 + Math.sign(s) * Math.abs(s) ** e * (H / 2 - 0.02) + range(-0.05, 0.05), 0.52 + rnd() * 0.05]); }
  yarn(tv, wire, 0.018, C.wire, 220).castShadow = false; // thin shadows on the set look like cracks in it
  const glass = new THREE.SphereGeometry(0.066, 14, 12), gn = glass.attributes.normal; glass.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: gn.count * 3 }, (_, i) => { const z = Math.max(0, gn.getZ(Math.floor(i / 3))); return 0.22 + 1.1 * z * z * z; }), 3)); glass.scale(1, 1.5, 1); // bright in the middle, dark at the rim, like glass with a filament in it
  const bulbs = new THREE.InstancedMesh(glass, new THREE.MeshBasicMaterial({ vertexColors: true }), wire.length), hues = wire.map((_, i) => new THREE.Color(C.lights[i % C.lights.length])); wire.forEach((p, i) => bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p[0], p[1] - 0.05, p[2] + 0.05))); bulbs.frustumCulled = false; tv.add(bulbs);
  // cotton-wool snow and candy-cane aerial
  const drift = group(tv); for (let i = 0; i < 13; i++) mesh(drift, new THREE.SphereGeometry(range(0.2, 0.36), 16, 10), felt('#e9e4d8', 1), [-2.15 + i * 0.36, H + 0.06, range(-0.7, 0.12)], [0, 0, 0], [1.25, 0.5, 1]);
  fuzz(bake(drift, felt('#ffffff', 1).clone()), 0.07, 24, LITE ? 4 : 9, '#fffaf0');
  const cane = new THREE.MeshStandardMaterial({ map: tex(canvas(64, 64, g => { g.fillStyle = '#f6efe0'; g.fillRect(0, 0, 64, 64); g.strokeStyle = C.cane; g.lineWidth = 17; for (const o of [-64, 0, 64]) { g.beginPath(); g.moveTo(o, 64); g.lineTo(o + 64, 0); g.stroke(); } }), true, 14, 1), roughness: 0.4 });
  for (const s of [-1, 1]) { const m = mesh(tv, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(s * 0.15, 0, 0), new V(s * 0.5, 0.32, 0), new V(s * 0.85, 0.62, 0), new V(s * 1.05, 0.7, 0), new V(s * 1.18, 0.56, 0)]), 40, 0.04, 8), cane, [0, H + 0.1, -0.5]); m.castShadow = true; }
  glue(tv); const crtLight = new THREE.PointLight(C.crt, 9, 8, 1.7); crtLight.position.set(0, on('light') ? 1.15 : 1.6, on('light') ? 1.9 : 2.1); tv.add(crtLight);

  // ---------- red phone ----------
  await breath();
  const phone = group(scene);
  const red = new THREE.MeshPhysicalMaterial(on('materials') ? { color: C.phone, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.16, envMapIntensity: 2.2 } : { color: C.phone, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 });
  const quitRed = red.clone(); quitRed.color.set(C.lever); red.emissive.set('#ff2a14'); red.emissiveIntensity = 0; // the phone lights up when it rings
  const pb = new RoundedBoxGeometry(1.75, 0.82, 1.45, 6, 0.16), pp = pb.attributes.position; for (let i = 0; i < pp.count; i++) { const k = (pp.getY(i) + 0.41) / 0.82; pp.setX(i, pp.getX(i) * (1 - k * 0.24)); pp.setZ(i, pp.getZ(i) * (1 - k * 0.42) - k * 0.13); } pb.computeVertexNormals();
  mesh(phone, pb, red, [0, 0.45, 0]);
  const dial = group(phone, [0, 0.56, 0.43], [-0.66, 0, 0]);
  const lamp = on('light') ? { emissive: new THREE.Color('#ffd9a4'), emissiveIntensity: 0.3 } : {}; // a dial with a little bulb behind it, so the phone is found second, after his face
  mesh(dial, new THREE.CylinderGeometry(0.47, 0.5, 0.07, 40), Object.assign(felt('#f3ead2', 1).clone(), lamp), [0, 0, 0], [Math.PI / 2, 0, 0]);
  const wheel = group(dial, [0, 0, 0.05]); mesh(wheel, new THREE.TorusGeometry(0.33, 0.125, 10, 40), red, [0, 0, 0], [0, 0, 0], [1, 1, 0.24]);
  const holes = group(wheel); for (let i = 0; i < 10; i++) { const a = i / 10 * 5.3 + 0.8; mesh(holes, new THREE.CylinderGeometry(0.066, 0.066, 0.03, 14), felt('#1b1413'), [Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0.03], [Math.PI / 2, 0, 0]); } bake(holes, felt('#ffffff', 2).clone());
  mesh(dial, new THREE.CircleGeometry(0.19, 24), paper(canvas(160, 160, g => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, 160, 160); g.fillStyle = INK; g.textAlign = 'center'; g.font = '900 70px Impact, sans-serif'; g.fillText('HOLD', 80, 106, 146); }), { color: '#ffffff' }), [0, 0, 0.09]);
  for (const s of [-1, 1]) mesh(phone, new RoundedBoxGeometry(0.16, 0.24, 0.4, 3, 0.06), red, [s * 0.42, 0.95, -0.16]);
  const handset = group(phone, [0, 1.15, -0.14]);
  mesh(handset, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(-0.78, 0, 0), new V(-0.45, 0.17, 0), new V(0.45, 0.17, 0), new V(0.78, 0, 0)]), 30, 0.125, 14), red);
  for (const s of [-1, 1]) { mesh(handset, new THREE.CylinderGeometry(0.24, 0.27, 0.24, 26), red, [s * 0.8, -0.08, 0]); mesh(handset, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), felt('#2a0b0d'), [s * 0.8, -0.205, 0]); }
  const ruff = tinsel(phone, new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new V(Math.cos(i / 8 * 6.283) * 0.95, 0.07, Math.sin(i / 8 * 6.283) * 0.8))), 420, 0.2, on('colour') ? ['#8a6a34', '#b89a68'] : ['#e0b13a', '#fff0b0'], 0.02); (ruff.material as THREE.MeshStandardMaterial).roughness = 0.6; // one mirror-bright strand here outshone the dial
  glue(phone); glue(handset);
  // coiled cord, rebuilt as it swings
  const CT = 26, CN = CT * (LITE ? 8 : 12), CR = 5, cg = new THREE.BufferGeometry(), cp = new Float32Array((CN + 1) * CR * 3), cn = new Float32Array(cp.length), ci: number[] = [];
  for (let i = 0; i < CN; i++) for (let j = 0; j < CR; j++) { const a = i * CR + j, b = i * CR + (j + 1) % CR; ci.push(a, a + CR, b, b, a + CR, b + CR); }
  cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('normal', new THREE.BufferAttribute(cn, 3)); cg.setIndex(ci);
  const cord = mesh(phone, cg, new THREE.MeshStandardMaterial({ color: C.cord, roughness: 0.45 })); cord.frustumCulled = false;
  const sag = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }, lift = { v: 0, x: 0, vv: 0, ring: 0 };
  const A = new V(-0.85, 0.2, 0.2), B = new V(), M = new V(), T = new V(), N1 = new V(), N2 = new V(), Q = new V(), UP = new V(0, 1, 0);
  function coil() {
    B.set(-0.8, -0.2, 0).applyEuler(handset.rotation).add(handset.position);
    M.set(-1.5 + sag.x, 0.1 + sag.y, 0.6 + sag.z);
    let k = 0; const at = (u: number, o: THREE.Vector3) => { const w = 1 - u; return o.set(w * w * A.x + 2 * w * u * M.x + u * u * B.x, Math.max(w * w * A.y + 2 * w * u * M.y + u * u * B.y, 0.11), w * w * A.z + 2 * w * u * M.z + u * u * B.z); };
    for (let i = 0; i <= CN; i++) {
      const u = i / CN; at(Math.min(1, u + 0.01), T).sub(at(Math.max(0, u - 0.01), Q)).normalize(); N1.crossVectors(UP, T).normalize(); N2.crossVectors(T, N1); at(u, Q);
      const a = u * CT * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), rr = 0.085 * Math.min(1, u * 14, (1 - u) * 14);
      for (let j = 0; j < CR; j++) { const b = j / CR * Math.PI * 2, r = rr + Math.cos(b) * 0.024, l = Math.sin(b) * 0.024; for (let d = 0; d < 3; d++) { const nn = N1.getComponent(d) * ca + N2.getComponent(d) * sa; cp[k + d] = Q.getComponent(d) + nn * r + T.getComponent(d) * l; cn[k + d] = nn * Math.cos(b) + T.getComponent(d) * Math.sin(b); } k += 3; }
    }
    cg.attributes.position.needsUpdate = cg.attributes.normal.needsUpdate = true;
  }

  // ---------- cassette shelf ----------
  await breath();
  const shelf = group(scene);
  for (const y of [0, 1.55]) { mesh(shelf, new RoundedBoxGeometry(3.3, 0.13, 0.95, 3, 0.03), wood(C.shelf, 1), [0, y, 0]); mesh(shelf, new THREE.PlaneGeometry(3.26, 0.11), cardEdge(3), [0, y, 0.48]); }
  for (const s of [-1, 1]) mesh(shelf, new RoundedBoxGeometry(0.12, 3.2, 0.9, 2, 0.03), wood(C.shelfSide, 1), [s * 1.62, 1.5, 0]);
  mesh(shelf, new THREE.PlaneGeometry(2.7, 0.46), crisp(paper(canvas(1080, 184, (g, w, h) => { g.fillStyle = '#c69c68'; g.fillRect(0, 0, w, h); ransom(g, 'excuses', 0, 34, w, 116); }))), [0, 3.28, 0.3], [0, 0, 0.03]);
  tinsel(shelf, new THREE.CatmullRomCurve3([new V(-1.7, 3.06, 0.35), new V(-0.8, 2.86, 0.5), new V(0, 3.02, 0.5), new V(0.8, 2.84, 0.5), new V(1.7, 3.06, 0.35)]), 420, 0.17, C.shelfTinsel);
  glue(shelf);
  // his haberdashery, until the tapes need the room
  const odds = group(shelf, [0, 0.07, 0.05]);
  for (const [x, r, c] of [[-1.05, 0.36, C.yarnA], [-0.42, 0.27, C.yarnB]] as const) { const b = group(odds, [x, r, 0.05]); mesh(b, new THREE.SphereGeometry(r * 0.93, 24, 18), felt(c, 2)); for (let i = 0; i < 16; i++) mesh(b, new THREE.TorusGeometry(r * 0.94, 0.024, 6, 34), felt(c, 4), [0, 0, 0], [rnd() * 3.1, rnd() * 3.1, rnd() * 3.1]); }
  for (const s of [-1, 1]) mesh(odds, new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8), felt('#c98f45', 1), [-1.05 + s * 0.2, 0.75, 0], [0, 0, -s * 0.42]);
  const jar = mesh(odds, new THREE.CylinderGeometry(0.33, 0.33, 0.8, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: '#cfe8e2', transparent: true, opacity: 0.2, roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), [0.85, 0.42, 0]); jar.castShadow = false;
  mesh(odds, new THREE.CylinderGeometry(0.36, 0.36, 0.1, 24), felt(C.red, 1), [0.85, 0.86, 0]);
  for (let i = 0; i < 34; i++) mesh(odds, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 12), felt(pick(C.buttons), 1), [0.85 + range(-0.22, 0.22), 0.06 + i * 0.017, range(-0.2, 0.22)], [rnd() * 3, rnd() * 3, 0]);
  bake(odds, felt('#ffffff', 2) as THREE.MeshStandardMaterial);
  const tapes: { g: THREE.Group; label: string; home: THREE.Vector3; t: number; from: THREE.Vector3; out: number }[] = [];
  const TAPE_HUES = ['#c8402f', '#e0a325', '#2b7a78', '#d8567c', '#6b4fa0', '#4d8a3a'];
  function tapeMesh(label: string, i: number) {
    const g = new THREE.Group(), hue = TAPE_HUES[i % 6];
    mesh(g, new RoundedBoxGeometry(1.44, 0.235, 0.7, 2, 0.035), new THREE.MeshStandardMaterial({ color: '#211a18', roughness: 0.45 }));
    mesh(g, new THREE.PlaneGeometry(1.36, 0.185), paper(canvas(680, 92, (c, w, h) => { c.fillStyle = '#f4e9c8'; c.fillRect(0, 0, w, h); c.fillStyle = hue; c.fillRect(0, 0, 48, h); c.fillRect(0, h - 9, w, 9); c.fillStyle = '#1b1312'; c.font = '700 43px ' + HAND; c.textBaseline = 'middle'; c.fillText(label, 62, h / 2 - 2, w - 74); })), [0, 0, 0.353]);
    return g;
  }
  const tapeHome = (i: number) => new V(i % 2 ? 0.76 : -0.76, 1.55 + 0.19 + Math.floor(i / 2) * 0.245 - (i >= 10 ? 1.55 + 1.225 : 0), 0.05);
  function addTape(label: string, from?: THREE.Vector3) {
    const i = tapes.length; if (i >= 20) return; // ponytail: the shelf holds 20; memory itself is not limited by it
    odds.visible = i < 10; const g = tapeMesh(label, i); shelf.add(g); g.rotation.y = range(-0.09, 0.09); const home = tapeHome(i);
    const f = from ? shelf.worldToLocal(from.clone()) : home.clone(); g.position.copy(f); tapes.push({ g, label, home, t: from ? 0 : 1, from: f, out: 0 });
  }
  // ---------- cork board: ransom note, evidence, string ----------
  await breath();
  const board = group(scene);
  const cork = canvas(512, 512, (g, w, h) => { g.fillStyle = C.cork[0]; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.fillStyle = pick(C.cork.slice(1)); g.globalAlpha = 0.5; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, range(1, 6), range(1, 4), rnd() * 3, 0, 7); g.fill(); } }, true);
  mesh(board, new RoundedBoxGeometry(4.0, 4.5, 0.1, 2, 0.03), new THREE.MeshStandardMaterial({ map: tex(cork, true, 1.6), ...relief(cork, 1.6, 1.6, 3), roughness: 1 }));
  for (const [x, y, w, h] of [[0, 2.27, 4.3, 0.2], [0, -2.27, 4.3, 0.2], [-2.05, 0, 0.2, 4.6], [2.05, 0, 0.2, 4.6]]) mesh(board, new RoundedBoxGeometry(w, h, 0.22, 3, 0.05), wood(C.frame, 0.6), [x, y, 0.04]);
  glue(board);
  const noteC = canvas(700, 820, () => {}), noteT = tex(noteC);
  const curl = (w: number, h: number, k: number) => { const g = new THREE.PlaneGeometry(w, h, 12, 12), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) / w, y = q.getY(i) / h; q.setZ(i, Math.max(0, -y) ** 2 * k + Math.abs(x) ** 3 * k * 1.6); } g.computeVertexNormals(); return g; };
  const note = mesh(board, curl(2.35, 2.75, 0.42), crisp(new THREE.MeshStandardMaterial({ map: noteT, color: on('colour') ? '#a89e91' : '#ffffff', roughness: 0.95, side: THREE.DoubleSide })), [-0.72, 0.62, 0.09], [0, 0, 0.045]);
  let noteText = '';
  function setNote(text: string) { if (text === noteText) return; noteText = text; const g = noteC.getContext('2d')!; g.fillStyle = C.paper; g.fillRect(0, 0, 700, 820); g.strokeStyle = 'rgba(90,130,170,.35)'; g.lineWidth = 2; for (let y = 60; y < 820; y += 44) { g.beginPath(); g.moveTo(0, y); g.lineTo(700, y); g.stroke(); } g.fillStyle = 'rgba(120,70,20,.18)'; g.beginPath(); g.arc(560, 700, 70, 0, 7); g.arc(560, 700, 60, 0, 7, true); g.fill(); let size = 104; const lines = (z: number) => { let n = 1, l = 0; for (const w of text.split(' ')) { if (l && (l + 1 + w.length) * z * 0.86 > 620) { n++; l = w.length; } else l += (l ? 1 : 0) + w.length; } return n; }; while (lines(size) * size * 1.38 > 690 || Math.max(...text.split(' ').map(w => w.length)) * size * 0.86 > 640) size -= 4; ransom(g, text, 40, 44, 620, size); noteT.needsUpdate = true; note.scale.setScalar(1.12); }
  const drawPol = (g: CanvasRenderingContext2D, hostage: HTMLCanvasElement) => { g.fillStyle = '#f7f1e2'; g.fillRect(0, 0, 300, 350); g.imageSmoothingEnabled = false; g.drawImage(hostage, 20, 20, 260, 260); g.fillStyle = '#26211f'; g.font = '700 27px ' + HAND; g.textAlign = 'center'; g.fillText('the hostage', 150, 325); };
  const polC = canvas(300, 350, g => drawPol(g, hostage)), pol = mesh(board, curl(1.22, 1.42, 0.16), paper(polC), [1.2, 0.98, 0.1], [0, 0, -0.1]);
  const pin = (x: number, y: number, c: string) => mesh(board, new THREE.SphereGeometry(0.065, 12, 10), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 1 }), [x, y, 0.2]);
  pin(-0.75, 1.93, '#ff4f4f'); pin(1.22, 1.78, '#ffce3a');   yarn(board, [[-0.75, 1.93, 0.24], [0.2, 1.8, 0.22], [1.22, 1.78, 0.24]], 0.014, '#d01f2d', 14);   // the day card: seven doors, stars, coal
  const dayC = canvas(840, 380, () => {}), dayT = tex(dayC);
  mesh(board, new THREE.PlaneGeometry(3.4, 1.54), crisp(paper(dayC, { map: dayT, ...(on('colour') ? { color: '#a89e91' } : {}) })), [0.02, -1.32, 0.12], [0, 0, -0.02]);
  function setDays(days: string[], today: number, misses: number, limit: number) {
    const g = dayC.getContext('2d')!; g.fillStyle = C.days; g.fillRect(0, 0, 840, 380); g.strokeStyle = C.brass; g.lineWidth = 9; g.setLineDash([20, 12]); g.strokeRect(12, 12, 816, 356); g.setLineDash([]);
    const n = days.length, w = 780 / n;
    days.forEach((d, i) => {
      const x = 30 + i * w, y = 44; g.fillStyle = d === 'OPEN' ? (i === today ? C.dayNow : '#efe2bf') : d === 'MISSED' ? '#f3ead2' : C.dayDone; g.fillRect(x + 5, y, w - 10, 150); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = i === today ? '#fff3d8' : '#2a1c16'; g.font = '900 62px Impact, sans-serif'; if (d === 'OPEN') g.fillText(String(i + 1), x + w / 2, y + 80);
      g.font = '82px Georgia, serif'; if (d === 'KEPT') { g.fillStyle = '#ffd24a'; star(g, x + w / 2, y + 76, 42); } if (d === 'MISSED') lump(g, x + w / 2, y + 80, 36);
      if (d === 'EXCUSED' || d === 'PENDING') { g.fillStyle = '#e88fa6'; g.font = '900 80px Georgia, serif'; g.fillText(d === 'PENDING' ? '?' : '~', x + w / 2, y + 80); }
    });
    g.textAlign = 'left'; g.fillStyle = '#efe2bf'; g.font = '900 42px Impact, sans-serif'; g.fillText('MISSED', 34, 299); for (let i = 0; i < limit; i++) { g.strokeStyle = '#efe2bf'; g.lineWidth = 5; g.beginPath(); g.arc(212 + i * 92, 284, 38, 0, 7); if (i < misses) { g.fillStyle = '#ff7a4d'; g.fill(); } g.stroke(); if (i < misses) lump(g, 212 + i * 92, 284, 23); }
    g.textAlign = 'right'; g.font = '900 40px Impact, sans-serif'; g.fillText(limit === 1 ? 'ONE MISSED DAY:' : limit + ' MISSED DAYS:', 804, 274, 318); g.fillStyle = '#ff8a6a'; g.fillText('FINAL WARNING', 804, 324, 318); dayT.needsUpdate = true;
  }
  const star = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
  const lump = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.fillStyle = '#0a0808'; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.lineTo(x + Math.cos(a) * r * (0.8 + (i * 7 % 4) * 0.08), y + Math.sin(a) * r * (0.8 + (i * 5 % 4) * 0.08)); } g.fill(); g.fillStyle = '#4b4648'; g.beginPath(); g.moveTo(x - r * 0.4, y - r * 0.3); g.lineTo(x, y - r * 0.6); g.lineTo(x + r * 0.1, y - r * 0.2); g.fill(); };

  // ---------- tinsel fuse ----------
  await breath();
  const fuse = group(scene); let burn = 0, curve = new THREE.CatmullRomCurve3([new V(), new V(1, 0, 0)]), foil: THREE.InstancedMesh | null = null, char: THREE.Mesh | null = null, wick: THREE.Mesh | null = null, shown = 0;
  const cracker = group(fuse);
  mesh(cracker, new THREE.CylinderGeometry(0.3, 0.3, 1.0, 22), felt(C.red, 1), [0, 0, 0], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) { mesh(cracker, new THREE.CylinderGeometry(s > 0 ? 0.33 : 0.09, s > 0 ? 0.09 : 0.33, 0.42, 14, 1, true), Object.assign(brass(C.brass, 0.7, 0.35), { side: THREE.DoubleSide }), [s * 0.72, 0, 0], [0, 0, -Math.PI / 2]); mesh(cracker, new THREE.TorusGeometry(0.31, 0.04, 8, 24), felt(C.brass, 3), [s * 0.32, 0, 0], [0, Math.PI / 2, 0]); }
  mesh(cracker, new THREE.PlaneGeometry(0.9, 0.36), paper(canvas(360, 144, (g, w, h) => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, w, h); g.fillStyle = '#17110f'; g.font = '900 86px Impact, sans-serif'; g.textAlign = 'center'; g.fillText('MIDNIGHT', w / 2, 104, w - 24); })), [0, 0, 0.375], [0, 0, 0.05]);
  glue(cracker); const spark = group(fuse), sl = new THREE.PointLight('#ff9a3c', 14, 6, 1.8); fuse.add(sl); // not inside spark: hiding a light makes every material compile again, a freeze of seconds
  const spot = canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.25, 'rgba(255,215,130,.95)'); q.addColorStop(1, 'rgba(255,90,10,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), spotT = tex(spot);
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: spotT, color: new THREE.Color(1.5, 1.05, 0.6), blending: THREE.AdditiveBlending, depthWrite: false })); spark.add(flare);
  const fire = sparks(spark), fumes = smoke(spark); fumes.visible = !CALM && on('particles'); fire.visible = !CALM;
  function layFuse(pts: P3[]) {
    curve = new THREE.CatmullRomCurve3(pts.map(p => new V(...p)));
    for (const o of [foil, char, wick]) if (o) { fuse.remove(o); o.geometry.dispose(); }
    char = yarn(fuse, pts, 0.028, '#0d0908', 120); wick = yarn(fuse, pts, 0.055, '#e2b04a', 120); foil = tinsel(fuse, curve, 1900, 0.13, C.fuseTinsel, 0.024);
    const e = curve.getPoint(1); cracker.position.set(e.x + 0.55, e.y, e.z + 0.1);
  }

  // ---------- typewriter: the way in without a microphone ----------
  await breath();
  const typer = group(scene);
  const tb = new RoundedBoxGeometry(2.0, 0.55, 1.5, 4, 0.12), tq = tb.attributes.position; for (let i = 0; i < tq.count; i++) if (tq.getY(i) > 0 && tq.getZ(i) > 0) tq.setY(i, tq.getY(i) - tq.getZ(i) * 0.36); tb.computeVertexNormals();
  fuzz(mesh(typer, tb, felt(C.typer, 1), [0, 0.3, 0]), 0.03, 55, LITE ? 3 : 7);
  const keys = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.085, 0.09, 14), felt('#ffffff', 1), 24), keyM = new THREE.Matrix4(); { let i = 0; for (let r = 0; r < 3; r++) for (let k = 0; k < 9 - r; k++) { keys.setMatrixAt(i, keyM.makeRotationX(0.3).setPosition(-0.78 + k * 0.195 + r * 0.1, 0.545 - r * 0.082, 0.17 + r * 0.21)); keys.setColorAt(i++, new THREE.Color(C.keys[Math.floor(rnd() * 4)])); } } keys.castShadow = keys.receiveShadow = true; keys.frustumCulled = false; typer.add(keys);
  mesh(typer, new THREE.CylinderGeometry(0.16, 0.16, 2.2, 20), felt('#201a1a', 2), [0, 0.68, -0.4], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) mesh(typer, new THREE.CylinderGeometry(0.2, 0.2, 0.12, 20), felt(C.brass, 1), [s * 1.15, 0.68, -0.4], [0, 0, Math.PI / 2]);
  glue(typer); const sheetC = canvas(480, 440, () => {}), sheetT = tex(sheetC);
  mesh(typer, new THREE.PlaneGeometry(1.45, 1.32, 1, 1), new THREE.MeshStandardMaterial({ map: sheetT, color: on('colour') ? '#aaa096' : '#ffffff', side: THREE.DoubleSide, roughness: 0.95 }), [0, 1.27, -0.62], [-0.22, 0, 0]);
  let typed = '\0';
  function setTyped(s: string) { if (s === typed) return; typed = s; const g = sheetC.getContext('2d')!; g.fillStyle = '#f3ead2'; g.fillRect(0, 0, 480, 440); g.fillStyle = '#231a17'; g.textAlign = 'left'; g.font = '700 40px "Courier New", monospace'; const t = s || 'or type your excuse'; if (!s) g.fillStyle = on('colour') ? '#5c3a2a' : '#9a6a52'; let l = '', y = 70; for (const w of t.split(' ')) { if (l && g.measureText(l + ' ' + w).width > 410) { g.fillText(l, 36, y); y += 50; l = w; } else l = l ? l + ' ' + w : w; } g.fillText(l, 36, y); sheetT.needsUpdate = true; if (s && !CALM) { const k = Math.floor(rnd() * 24), press = (d: number) => { keys.getMatrixAt(k, keyM); keyM.elements[13] += d; keys.setMatrixAt(k, keyM); keys.instanceMatrix.needsUpdate = true; }; press(-0.05); setTimeout(() => press(0.05), 80); } }
  setTyped('');

  // ---------- proof stamp ----------
  await breath();
  const proof = group(scene);
  // propped up like a menu, so it reads from the chair
  const clip = group(proof, [0, 0.07, 0.36]); clip.rotation.x = 0.88; mesh(clip, new RoundedBoxGeometry(1.42, 0.1, 1.02, 2, 0.03), wood(C.plank, 0.5), [0, 0, -0.5]);
  mesh(proof, new THREE.BoxGeometry(0.3, 0.7, 0.05), cardboard('#a9804f', 0.5), [0, 0.32, -0.42], [-0.35, 0, 0]);
  const prC = canvas(540, 380, () => {}), prT = tex(prC); mesh(clip, new THREE.PlaneGeometry(1.28, 0.9), new THREE.MeshStandardMaterial({ map: prT, roughness: 0.95, color: '#a59a82' }), [0, 0.056, -0.5], [-Math.PI / 2, 0, 0.02]).castShadow = false;
  function setProof(done: string) { const g = prC.getContext('2d')!; g.fillStyle = '#f3ead2'; g.fillRect(0, 0, 540, 380); g.fillStyle = '#17110f'; g.textAlign = 'center'; g.font = '900 138px Impact, sans-serif'; g.fillText('I DID IT', 270, 148, 500); g.strokeStyle = '#17110f'; g.lineWidth = 3; g.setLineDash([12, 9]); g.strokeRect(70, 200, 400, 140); g.setLineDash([]); if (done) { g.save(); g.translate(270, 270); g.rotate(-0.12); g.strokeStyle = g.fillStyle = '#b3231d'; g.lineWidth = 9; g.strokeRect(-185, -56, 370, 108); g.font = '900 70px Impact, sans-serif'; g.fillText(done, 0, 26, 340); g.restore(); } prT.needsUpdate = true; }
  setProof('');
  const stamp = group(proof, [1.0, 0.05, 0.2]);
  mesh(stamp, new RoundedBoxGeometry(0.5, 0.2, 0.36, 3, 0.04), felt(C.stamp, 1), [0, 0.12, 0]); mesh(stamp, new THREE.CylinderGeometry(0.06, 0.09, 0.3, 14), felt('#7d4f2b'), [0, 0.36, 0]); fuzz(mesh(stamp, new THREE.SphereGeometry(0.15, 18, 14), felt('#7d4f2b', 1), [0, 0.58, 0]), 0.02, 60, 4);

  // ---------- bolt cutters, for anybody who would rather not argue ----------
  await breath();
  const cutters = group(scene), lying = group(cutters, [0, 0.13, 0]); let cutT = 0; const steel = new THREE.MeshStandardMaterial({ color: '#aeb6ba', metalness: 0.9, roughness: 0.32 });
  const arms = [-1, 1].map(s => {
    const a = group(lying, [0.62, s * 0.035, 0]); mesh(a, new THREE.CapsuleGeometry(0.052, 1.25, 4, 12), steel, [-0.72, 0, s * 0.03], [0, 0, Math.PI / 2]); mesh(a, new THREE.CapsuleGeometry(0.1, 0.72, 5, 14), felt(C.red, 1), [-1.15, 0, s * 0.03], [0, 0, Math.PI / 2]);
    const j = new THREE.Shape(); j.moveTo(-0.08, 0); j.lineTo(-0.06, 0.2); j.quadraticCurveTo(0.2, 0.26, 0.44, 0.03); j.lineTo(0.4, 0); j.closePath(); const jaw = mesh(a, new THREE.ExtrudeGeometry(j, { depth: 0.08, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), steel, [0, -0.04, 0]); jaw.rotation.x = s > 0 ? Math.PI / 2 : -Math.PI / 2; return a; });
  mesh(lying, new THREE.CylinderGeometry(0.09, 0.09, 0.2, 18), felt('#26211f'), [0.62, 0, 0]);
  const tag = mesh(cutters, new THREE.PlaneGeometry(1.5, 0.4), paper(canvas(660, 176, (g, w, h) => { g.fillStyle = C.card; g.fillRect(0, 0, w, h); g.strokeStyle = '#b3231d'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#17110f'; g.textAlign = 'center'; g.font = '900 104px Impact, sans-serif'; g.fillText('BREAK HIM OUT', w / 2, 126, w - 44); }), { color: '#ffffff' }), [-0.15, 0.42, -0.34], [-0.16, 0, 0.02]); tag.castShadow = false;

  // ---------- time machine: an alarm clock with ideas ----------
  await breath();
  const clock = group(scene), body = group(clock, [0, 0.36, -0.05]);
  fuzz(mesh(body, new THREE.CylinderGeometry(0.56, 0.56, 0.42, 36), felt(C.clock, 1), [0, 0.68, 0], [Math.PI / 2, 0, 0]), 0.035, 50, LITE ? 3 : 7);
  mesh(body, new THREE.CircleGeometry(0.46, 36), paper(canvas(256, 256, (g) => { g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#17110f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 34px Impact, sans-serif'; for (let i = 1; i <= 12; i++) { const a = i / 12 * 6.283 - 1.571; g.fillText(String(i), 128 + Math.cos(a) * 98, 130 + Math.sin(a) * 98); } })), [0, 0.68, 0.225]);
  const hh2 = group(body, [0, 0.68, 0.25]), mh = group(body, [0, 0.68, 0.27]); mesh(hh2, new THREE.BoxGeometry(0.05, 0.24, 0.02), felt('#17110f'), [0, 0.1, 0]); mesh(mh, new THREE.BoxGeometry(0.035, 0.36, 0.02), felt('#b3231d'), [0, 0.16, 0]);
  for (const s of [-1, 1]) { mesh(body, new THREE.SphereGeometry(0.22, 20, 12, 0, 6.3, 0, 1.5), brass(C.bell, 0.9, 0.25), [s * 0.33, 1.2, 0], [0, 0, -s * 0.5]); mesh(body, new THREE.CapsuleGeometry(0.05, 0.16, 4, 8), felt('#7d4f2b'), [s * 0.33, 0.1, 0.02], [0, 0, s * 0.35]); }
  mesh(clock, new RoundedBoxGeometry(1.5, 0.46, 0.6, 3, 0.04), wood(C.sign, 1), [0, 0.23, 0]); // it stands on its own sign, so the sign never hides it
  mesh(clock, new THREE.PlaneGeometry(1.44, 0.42), paper(canvas(600, 176, (g, w, h) => { g.fillStyle = C.card; g.fillRect(0, 0, w, h); g.fillStyle = '#17110f'; g.textAlign = 'center'; g.font = '900 78px Impact, sans-serif'; g.fillText('TIME MACHINE', w / 2, 82, w - 30); g.fillStyle = INK; g.font = '900 54px Impact, sans-serif'; g.fillText('DEMO: SKIP ONE DAY', w / 2, 150, w - 40); }), { color: '#ffffff' }), [0, 0.23, 0.306]);
  let spin = 0;

  // ---------- QUIT ----------
  await breath();
  const quit = group(scene);
  const haz = canvas(256, 64, (g) => { g.fillStyle = C.hazard; g.fillRect(0, 0, 256, 64); g.fillStyle = '#17110f'; for (let x = -64; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 96, 0); g.lineTo(x + 64, 0); g.fill(); } });
  mesh(quit, new RoundedBoxGeometry(1.4, 0.42, 1.15, 3, 0.05), new THREE.MeshStandardMaterial({ map: tex(haz, true, 2, 1), roughness: 0.85 }), [0, 0.22, 0]);
  mesh(quit, new THREE.PlaneGeometry(1.3, 0.4), paper(canvas(520, 160, (g, w, h) => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.textAlign = 'center'; g.font = '900 150px Impact, sans-serif'; g.fillText('QUIT', w / 2, 137); }), { color: '#ffffff' }), [0, 0.23, 0.585]);
  const arm = group(quit, [0, 0.42, -0.1], [-0.42, 0, 0]);
  mesh(arm, new THREE.CylinderGeometry(0.055, 0.065, 0.86, 14), new THREE.MeshStandardMaterial({ color: '#c9c4b8', metalness: 0.85, roughness: 0.3 }), [0, 0.42, 0]); mesh(arm, new THREE.SphereGeometry(0.2, 24, 18), quitRed, [0, 0.92, 0]);
  const domeG = group(quit, [0, 0.43, -0.5]);
  const dome = mesh(domeG, new THREE.SphereGeometry(0.62, 32, 18, 0, 6.3, 0, 1.571), new THREE.MeshPhysicalMaterial({ color: '#dff4f0', transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), [0, 0, 0.5], [0, 0, 0], [0.95, 2.25, 0.85]); dome.castShadow = false;
  mesh(domeG, new THREE.TorusGeometry(0.58, 0.035, 8, 36), brass(C.bell, 0.8, 0.35), [0, 0.01, 0.5], [Math.PI / 2, 0, 0]);
  const q = { open: 0, pull: 0, o: 0, p: 0 };

  // ---------- confetti, curtain, dust ----------
  await breath();
  const paperRain = confetti(scene, ['#ff4fa0', '#ffb81f', '#19c2b0', '#ff5b2e', '#fff3d8', '#c8e03a']);
  // ---------- three promises, let down from the ceiling at the start ----------
  await breath();
  const deck = group(scene); let dealt = 0, dealtT = 0;
  const cards = CARDS.map((id, i) => {
    const g = group(deck), face = paper(canvas(720, 500, (c, w, h) => { c.fillStyle = ['#e9dcb9', '#dfe3cd', '#ecd3c4'][i]; c.fillRect(0, 0, w, h); c.strokeStyle = '#b3231d'; c.lineWidth = 8; c.setLineDash([22, 13]); c.strokeRect(20, 20, w - 40, h - 40); c.setLineDash([]); c.fillStyle = '#b3231d'; c.font = '900 92px Impact, sans-serif'; c.fillText(String(i + 1), 48, 122); ransom(c, PROMISES[id].card, 60, 148, w - 120, 74); }));
    mesh(g, new RoundedBoxGeometry(2.5, 1.74, 0.06, 2, 0.03), cardboard(C.boardEdge, 0.6)); mesh(g, new THREE.PlaneGeometry(2.42, 1.66), face, [0, 0, 0.035]);
    for (const s of [-1, 1]) yarn(g, [[s * 0.95, 0.84, 0], [s * 0.95, 9, 0]], 0.016, '#d01f2d', 4).castShadow = false; glue(g); return g;
  });
  const curtain = group(scene, [0, 0, 5.6]); curtain.visible = false;
  const cu = new THREE.PlaneGeometry(9, 16, 90, 1), cq = cu.attributes.position; for (let i = 0; i < cq.count; i++) cq.setZ(i, Math.sin(cq.getX(i) * 6.5) * 0.17 + Math.sin(cq.getX(i) * 2.9) * 0.07); cu.computeVertexNormals();
  const drapes = [-1, 1].map(s => mesh(curtain, cu, felt(C.curtain, 6), [s * 14, 4, 0]));
  const cs = mesh(curtain, new THREE.PlaneGeometry(3.6, 2.3), paper(canvas(960, 612, (g, w, h) => { g.fillStyle = C.paper; g.fillRect(0, 0, w, h); ransom(g, 'for the witness only', 40, 70, w - 80, 128); })), [0, 3, 0.4], [0, 0, -0.04]);
  let drape = 0, drapeT = 0;
  // ---------- the endings: one big photo, and an envelope, a scarf or a broken key to go with it ----------
  await breath();
  const finale = group(scene); finale.visible = false; let act = '', actT = 0, flicks = 0;
  const bigC = canvas(1000, 1200, () => {}), bigT = tex(bigC), big = group(finale), drawBig = (words: string) => { const g = bigC.getContext('2d')!; g.fillStyle = '#f7f1e2'; g.fillRect(0, 0, 1000, 1200); g.drawImage(photo, 60, 60, 880, 880); g.fillStyle = '#26211f'; g.textAlign = 'center'; const x = act === 'returned' ? 340 : 500, w = act === 'returned' ? 520 : 860; g.font = '700 58px ' + HAND; g.fillText(words, x, 1070, w); g.font = '700 34px ' + HAND; g.fillStyle = '#8a6a5a'; g.fillText('fictional. No tree was harmed', x, 1135, w); bigT.needsUpdate = true; };
  mesh(big, new RoundedBoxGeometry(2.5, 3, 0.05, 2, 0.02), felt('#8a8172', 1)); const print = new THREE.MeshStandardMaterial({ map: bigT, roughness: 0.55, emissiveMap: bigT, emissive: '#ffffff', emissiveIntensity: 0.3 }); mesh(big, new THREE.PlaneGeometry(2.46, 2.96), print, [0, 0, 0.03]);
  // the scarf he knitted, which stays on
  const scarf = group(big), wool = knitMat(await knitted(20, 40, LITE ? 10 : 16, (_, r) => r % 10 < 5 ? '#c3202f' : '#f3ead2'), 1, 1, 8), band = mesh(scarf, new RoundedBoxGeometry(0.46, 2.75, 0.16, 3, 0.07), wool, [0, -0.72, 0.03], [0, 0, Math.PI / 2 + 0.05]); band.castShadow = true;
  for (const [x, r, l] of [[0.62, 0.1, 1.05], [0.9, -0.12, 0.8]] as const) { const t = group(scarf, [x, -0.74, 0.13], [0, 0, r]); mesh(t, new RoundedBoxGeometry(0.4, l, 0.1, 3, 0.04), wool, [0, -l / 2, 0]); for (let i = 0; i < 6; i++) yarn(t, [[-0.16 + i * 0.064, -l, 0], [-0.17 + i * 0.068, -l - 0.2, 0.02]], 0.014, i % 2 ? '#c3202f' : '#f3ead2', 4); }
  fuzz(mesh(scarf, new THREE.SphereGeometry(0.2, 20, 16), felt('#c3202f', 2), [0.76, -0.72, 0.17], [0, 0, 0], [1.1, 0.9, 0.7]), 0.03, 50, LITE ? 3 : 6);
  const envelope = group(finale), manila = paper(canvas(256, 200, (g, w, h) => { g.fillStyle = '#c99a5b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,230,180,.12)' : 'rgba(70,35,5,.12)'; g.fillRect(rnd() * w, rnd() * h, range(2, 9), 1); } }));
  const lid = (y: number) => { const s = new THREE.Shape(); s.moveTo(-1.5, 0); s.lineTo(1.5, 0); s.lineTo(0, y); s.closePath(); const g = new THREE.ShapeGeometry(s), q = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / 3 + 0.5, Math.abs(q.getY(i)) / 2); return g; };
  mesh(envelope, new RoundedBoxGeometry(3, 2.1, 0.03, 2, 0.01), manila, [0, 0, -0.12]); mesh(envelope, new RoundedBoxGeometry(3, 2.1, 0.03, 2, 0.01), manila, [0, 0, 0.1]); // the photo travels between the two
  manila.side = THREE.DoubleSide; const flap = group(envelope, [0, 1.04, 0.13]); mesh(flap, lid(-1.25), manila); const seal = mesh(flap, new THREE.CylinderGeometry(0.24, 0.27, 0.07, 26), new THREE.MeshPhysicalMaterial({ color: '#a8121c', roughness: 0.35, clearcoat: 0.8 }), [0, -1.08, 0.04], [Math.PI / 2, 0, 0]); seal.castShadow = true;
  mesh(envelope, new THREE.PlaneGeometry(1.9, 0.5), paper(canvas(760, 200, (g, w) => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, 760, 200); ransom(g, 'open me', 20, 34, w - 40, 104); })), [0, -0.66, 0.125], [0, 0, 0.03]);
  // the key, in the two halves it was always in
  const key2 = group(finale), gold = new THREE.MeshStandardMaterial({ color: '#e0a325', metalness: 0.85, roughness: 0.3, emissive: '#5a3a05', emissiveIntensity: 0.5 }), halves = [0, 1].map(() => group(key2));
  mesh(halves[0], new THREE.TorusGeometry(0.46, 0.13, 14, 36), gold, [0, 0.98, 0]); mesh(halves[0], new THREE.CylinderGeometry(0.1, 0.1, 0.62, 16), gold, [0, 0.25, 0]); mesh(halves[1], new THREE.CylinderGeometry(0.1, 0.1, 0.95, 16), gold, [0, -0.53, 0]); for (const [y, w] of [[-0.62, 0.34], [-0.86, 0.46]]) mesh(halves[1], new THREE.BoxGeometry(w, 0.15, 0.13), gold, [0.08 + w / 2, y, 0]);
  for (const [i, y] of [[0, -0.06], [1, -0.06]]) mesh(halves[i], new THREE.ConeGeometry(0.1, 0.16, 7), gold, [0, y, 0], [i ? 0 : Math.PI, 0, 0]);
  let snows: HTMLCanvasElement[] = [], flicked = 0;
  /** The photo dissolves into TV snow. The last call always paints it over completely. */
  const flick = (fade: number) => { const g = bigC.getContext('2d')!; if (!snows.length) snows = [snow(880), snow(880), snow(880)]; g.globalAlpha = fade; g.drawImage(snows[++flicked % 3], 60, 60); g.globalAlpha = 1; bigT.needsUpdate = true; };
  /** Shows one of the endings. '' puts it all away. */
  function finish(kind: '' | 'sealed' | 'opened' | 'returned' | 'broken') { if (kind && kind === act) return; act = kind; actT = flicks = 0; finale.visible = !!kind; envelope.visible = kind === 'sealed' || kind === 'opened'; big.visible = kind !== 'sealed'; scarf.visible = kind === 'returned'; key2.visible = kind === 'broken'; { const near = kind === 'returned' && shape !== 'tall' ? 0.2 : 0.8; print.color.setScalar(near); wool.color.setScalar(Math.min(1, near * 2)); } if (kind) drawBig(kind === 'returned' ? 'Home again' : kind === 'broken' ? 'the hostage' : 'Opening night. The line was: "I am a tree."'); }
  function playEnd(dt: number) {
    actT += dt; const t = CALM ? 99 : actT, S = (a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, tall = shape === 'tall', y0 = tall ? 4.75 : 3.05, back = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
    if (act === 'sealed') { envelope.position.set(0, y0 - 0.55 + (1 - S(1, 2)) * 7, 6.35); envelope.rotation.set(0, 0, Math.sin(t * 1.7) * (CALM ? 0 : 0.025) - 0.03); envelope.scale.setScalar(tall ? 0.92 : 0.95); flap.rotation.x = 0; }
    if (act === 'opened') { const o = S(0, 0.6), up = S(0.6, 1.8), out = S(1.7, 2.7); flap.rotation.x = -o * 2.75; envelope.position.set(0, y0 - 0.55 - out * 8, 6.35); envelope.rotation.z = -0.03 * (1 - o); big.scale.setScalar(0.8 + out * (tall ? 0.28 : 0.5)); big.position.set(tall ? 0 : out * 0.12, y0 - 0.65 + up * 2.05 - out * (tall ? 1.58 : 1.35), 6.34 + out * 0.25); big.rotation.set(0, 0, 0.02 + out * 0.02); }
    if (act === 'returned') { const f = S(0.5, 1.7); big.position.set((tall ? 0 : -3.5) * f, 2.4 + ((tall ? 5.6 : 4.08) - 2.4) * f + Math.sin(f * Math.PI) * 1.2, 0.6 + 4.9 * f); big.scale.setScalar(0.12 + (tall ? 0.68 : 0.86) * back(f)); big.rotation.set(0, (1 - f) * 9, -0.05 + Math.sin(t * 1.4) * (CALM ? 0 : 0.02)); }
    if (act === 'broken') { const inn = S(0.2, 1), crack = S(1.7, 1.95), fall = clamp(t - 1.95, 0, 3); key2.position.set(tall ? 0 : -1.45, (tall ? 2.6 : 3.1) + (1 - inn) * 6, 6.1); key2.rotation.set(0, 0, 0.25); key2.scale.setScalar(tall ? 0.8 : 1.15); halves.forEach((h, i) => { const s = i ? 1 : -1; h.position.set(s * crack * 0.24 + s * fall * 0.03, -s * crack * 0.12, 0); h.rotation.z = -s * crack * 0.42; }); big.position.set(tall ? 0 : 1.75, (tall ? 5.5 : 3.05) + (1 - inn) * 7, 5.9); big.scale.setScalar(tall ? 0.8 : 1); big.rotation.set(0, 0, -0.05); const n = CALM ? 45 : Math.min(45, Math.floor((t - 1.95) * 12)); if (n > flicks) { flicks = n; flick(n > 14 ? 1 : 0.22); } }
  }
  // ---------- light: one hard key, then ruin it ----------
  await breath();
  const key = new THREE.SpotLight(C.key, 780, 30, 0.5, 0.42, 1.9); key.position.set(-6.2, 11, 9.5); key.target.position.set(on('light') ? 1.7 : 0.5, 1.3, 0.4); key.castShadow = true; key.shadow.mapSize.setScalar(LITE ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 2.5; scene.add(key, key.target);
  // the light comes through somebody else's venetian blinds
  const eye = new THREE.PerspectiveCamera(key.angle * 2 * THREE.MathUtils.RAD2DEG, 1, 0.5, 30); eye.position.copy(key.position); eye.lookAt(key.target.position); eye.updateMatrixWorld();
  key.map = tex(canvas(512, 512, (g, w, h) => {
    const soft = on('light'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.filter = soft ? 'blur(9px)' : 'blur(3px)'; g.save(); g.translate(w / 2, h / 2); g.rotate(0.1); for (let i = -14; i < 15; i++) { g.fillStyle = soft ? 'rgba(20,8,16,.62)' : 'rgba(14,6,4,.86)'; g.fillRect(-w, i * 27, w * 2, 11.5); } g.fillRect(-30, -h, 5, h * 2); g.fillRect(118, -h, 5, h * 2); g.restore();
    if (soft) { g.filter = 'blur(12px)'; g.fillStyle = '#fff'; g.beginPath(); for (const [x, y] of [[-3.5, -0.2], [3.3, -0.2], [3.3, 5.6], [-3.5, 5.6]]) { const p = new V(x, y, 0.55).project(eye); g.lineTo((p.x + 1) / 2 * w, (1 - p.y) / 2 * h); } g.fill(); } // no stripes over the television
  }), false);
  if (on('light')) key.shadow.radius = 5;
  const sky = new THREE.HemisphereLight(C.sky, C.ground, 0.42); scene.add(sky); let dim = 0, alarm = 0, rang = false;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: spotT, color: new THREE.Color(1.2, 0.3, 0.14), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); halo.scale.setScalar(4.6); scene.add(halo); // not inside the phone, whose outline is also its button
  /** The room steps back while NIBS has the floor, or while the phone is asking for you. */
  const light = () => { halo.position.set(phone.position.x, 1.05, phone.position.z - 0.6); const d = Math.max(dim, alarm * 0.55); key.intensity = 740 * (1 - d * 0.68); sky.intensity = 0.42 * (1 - d * 0.5); scene.environmentIntensity = (on('materials') ? 0.26 : 0.1) * (1 - d * 0.6); };
  const beam = new THREE.Mesh(new THREE.ConeGeometry(4.6, 15, 40, 1, true).translate(0, -7.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec3 n,e; varying float y; void main(){y=uv.y; vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-p.xyz); gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,e; varying float y; void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.2); gl_FragColor=vec4(vec3(1.,.82,.55)*f*y*.05,1.);}' }));
  const motes = dust(scene, key.position, key.target.position); motes.visible = on('particles'); beam.visible = !(LITE && on('light')); beam.position.copy(key.position); beam.quaternion.setFromUnitVectors(new V(0, -1, 0), key.target.position.clone().sub(key.position).normalize()); scene.add(beam);

  // ---------- where things stand, per screen shape ----------
  await breath();
  const parts = { tv, phone, shelf, board, fuse, typer, proof, clock, quit, cutters };
  type Name = keyof typeof parts; type Place = [P3, number, number];
  const WIDE: Record<Name, Place> = { tv: [[-0.15, 0, 0], 0.03, 1.24], phone: [[4.4, 0, 2.2], -0.32, 1.16], shelf: [[-5.5, 2.6, -1.45], 0.16, 0.9], board: [[5.55, 4.2, -1.9], -0.1, 0.92], fuse: [[0, 0, 0], 0, 1], typer: [[-5.0, 0, 2.3], 0.42, 0.94], proof: [[-1.02, 0, 3.05], 0.1, 0.94], clock: [[2.12, 0, 3.15], -0.14, 0.72], quit: [[-3.72, 0, 0.45], 0.12, 0.84], cutters: [[-2.85, 0, 4.15], 0.16, 0.95] };
  const TALL: Record<Name, Place> = { tv: [[0, 0, 0], 0, 1.16], phone: [[1.15, 0, 2.5], -0.2, 1], shelf: [[-1.5, 5.75, -1.4], 0.05, 0.74], board: [[1.55, 6.9, -1.7], -0.05, 0.72], fuse: [[0, 0, 0], 0, 1], typer: [[-1.4, 0, 2.75], 0.2, 0.86], proof: [[-1.78, 0, 4.7], 0.1, 0.78], clock: [[-0.02, 0, 4.55], 0, 0.74], quit: [[1.32, 0, 5.05], -0.1, 0.74], cutters: [[-0.15, 0, 6.0], 0.04, 0.86] };
  const FUSE_W: P3[] = [[-3.6, 5.95, -1.3], [-2.6, 6.3, -1.3], [-1.5, 5.95, -1.3], [-0.4, 6.35, -1.3], [0.7, 6.0, -1.3], [1.75, 6.2, -1.2]];
  const FUSE_T: P3[] = [[-2.9, 5.35, -0.9], [-2.0, 5.62, -0.8], [-1.1, 5.35, -0.8], [-0.2, 5.62, -0.8], [0.7, 5.38, -0.7], [1.3, 5.45, -0.6]];
  // Dark where things touch: one draw call of soft blots under every prop, along the wall and behind the shelf and board. It does the work of ambient occlusion without a second pass.
  const BLOT: Partial<Record<Name, P3>> = { tv: [5.6, 3.0, -0.55], phone: [2.7, 2.2, 0.05], typer: [2.7, 2.1, 0], proof: [2.6, 1.3, 0], clock: [1.9, 1.0, 0], quit: [1.85, 1.6, 0], cutters: [2.8, 0.6, 0] };
  const blots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#0a0305', alphaMap: tex(canvas(128, 128, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.filter = 'blur(11px)'; g.fillStyle = '#fff'; g.fillRect(27, 27, 74, 74); }), false), transparent: true, opacity: 0.72, depthWrite: false }), 11); blots.visible = on('light'); blots.frustumCulled = false; scene.add(blots);
  function blot() { const o = new THREE.Object3D(); let i = 0; const put = (x: number, y: number, z: number, rx: number, ry: number, w: number, h: number) => { o.rotation.set(rx, ry, 0, 'YXZ'); o.position.set(x, y, z); o.scale.set(w, h, 1); o.updateMatrix(); blots.setMatrixAt(i++, o.matrix); };
    for (const k in BLOT) { const p = parts[k as Name], [w, d, z] = BLOT[k as Name]!, s = p.scale.x; put(p.position.x + z * s * Math.sin(p.rotation.y), 0.042 + i * 0.001, p.position.z + z * s * Math.cos(p.rotation.y), -Math.PI / 2, p.rotation.y, w * s * 1.25, d * s * 1.3); }
    put(0, 0.35, -2.17, 0, 0, 34, 3.4); put(0, 0.04, -1.9, -Math.PI / 2, 0, 34, 2.2); for (const [k, w, h, y] of [['shelf', 4.9, 5.0, 1.35], ['board', 5.9, 6.4, -0.15]] as const) { const p = parts[k], s = p.scale.x; put(p.position.x + 0.25, p.position.y + y * s, -2.16, 0, 0, w * s, h * s); } blots.instanceMatrix.needsUpdate = true; }
  let shape = '';
  function layout(tall: boolean) {
    const s = tall ? 'tall' : 'wide'; if (s === shape) return; shape = s;
    for (const k in parts) { const o = parts[k as Name], [p, ry, sc] = (tall ? TALL : WIDE)[k as Name]; o.position.set(...p); o.rotation.y = ry; o.scale.setScalar(sc); }
    tag.position.y = tall ? 0.32 : 0.42;
    cards.forEach((c, i) => { c.position.set(tall ? [-1.02, 1.02, 0][i] : (i - 1) * 2.9, tall ? (i === 2 ? 6.06 : 7.3) : i === 1 ? 0.9 : 3.0, tall ? 5.4 - (i === 2 ? 0.1 : 0) : 5.2 - (i === 1 ? 0 : 0.2)); c.scale.setScalar(tall ? 0.71 : 0.74); c.rotation.set(0, tall ? 0 : (1 - i) * 0.12, [0.04, -0.02, 0.03][i]); /* never in front of him, or of QUIT */ });
    cs.position.x = tall ? 0 : -3.05; cs.scale.setScalar(tall ? 0.88 : 0.7); // beside the envelope, or above it on a phone: the clock and the photo never cover it
    layFuse(tall ? FUSE_T : FUSE_W); coil(); blot();
  }

  key.shadow.autoUpdate = false;
  let time = 0, tickNo = 0;
  const sm = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
  function update(dt: number, shadows = true) {
    time += dt; if ((shadows && ++tickNo % 2 === 0) || Math.abs(dealt - dealtT) > 0.01) key.shadow.needsUpdate = true; /* the cards take their shadows with them, even when the rest stay still */ screenU.time.value = time; screenU.glitch.value = Math.max(0, screenU.glitch.value - dt * 1.9);
    // handset spring and cord swing
    const beat = time % 2.8, ringing = lift.ring > 0 && beat < 1.4 && !CALM; if (lift.ring && beat < dt) rang = true;
    alarm = sm(alarm, lift.ring ? (CALM ? 0.6 : beat < 1.4 ? 0.75 + 0.25 * Math.sin(time * 9) : 0.3) : 0, 9, dt); red.emissiveIntensity = on('colour') ? 0.1 + alarm * 0.17 : alarm * 0.55; halo.material.opacity = alarm * 0.34; phone.rotation.z = ringing ? Math.sin(time * 61) * 0.022 : 0; phone.position.y = ringing ? Math.abs(Math.sin(time * 30)) * 0.05 : 0; light();
    const f = (lift.v - lift.x) * 60; lift.vv = (lift.vv + f * dt) * Math.exp(-11 * dt); lift.x += lift.vv * dt;
    const wob = ringing ? Math.sin(time * 70) * 0.045 : 0;
    handset.position.set(-lift.x * 0.35 + wob, 1.15 + lift.x * 1.25, -0.14 + lift.x * 0.75); handset.rotation.set(lift.x * 0.5, lift.x * 0.35, lift.x * 0.55 + wob);
    const px = handset.position.x * 0.5, py = -0.1 - lift.x * 0.12, pz = handset.position.z * 0.45;
    sag.vx = (sag.vx + (px - sag.x) * 55 * dt) * Math.exp(-2.4 * dt); sag.vy = (sag.vy + (py - sag.y) * 70 * dt) * Math.exp(-3 * dt); sag.vz = (sag.vz + (pz - sag.z) * 48 * dt) * Math.exp(-2.4 * dt);
    sag.x += sag.vx * dt; sag.y += sag.vy * dt; sag.z += sag.vz * dt;
    if (Math.abs(sag.vx) + Math.abs(sag.vy) + Math.abs(sag.vz) + Math.abs(lift.vv) > 0.004 || ringing) coil();
    // tapes in flight
    for (const t of tapes) if (t.t < 1 || t.g.userData.o !== t.out) { t.t = Math.min(1, t.t + dt * 1.15); const e = 1 - (1 - t.t) ** 3; t.g.position.lerpVectors(t.from, t.home, e); t.g.position.y += Math.sin(e * Math.PI) * 1.5; t.g.position.z += Math.sin(e * Math.PI) * 1.6; t.g.rotation.x = (1 - e) * 7; const go = (t.g.userData.o ?? 0) as number, n = Math.abs(t.out - go) < 0.002 ? t.out : sm(go, t.out, 7, dt); t.g.userData.o = n; t.g.position.z += n * 0.55; }
    // fuse
    shown += (burn - shown) * (1 - Math.exp(-1.1 * dt)); if (foil) foil.count = Math.floor(foil.instanceMatrix.count * (1 - shown)); wick?.geometry.setDrawRange(Math.floor(shown * 120) * 36, Infinity); // it races to the right place, then crawls
    const lit = shown < 0.995; spark.visible = lit; curve.getPoint(clamp(shown), spark.position); sl.position.copy(spark.position);
    const fl = CALM ? 1 : 0.75 + Math.sin(time * 31) * 0.13 + Math.sin(time * 47) * 0.12; sl.intensity = lit ? 3.5 * fl : 0; flare.scale.setScalar(0.5 * fl);
    fire.t.value = fumes.t.value = motes.t.value = time;
    // lights: a slow chase, never faster than two changes a second
    hues.forEach((h, i) => bulbs.setColorAt(i, glint.copy(h).multiplyScalar(CALM || (Math.floor(time * 1.6) + i) % 3 ? 2.9 - dim * 2 : 0.14).addScalar(0.02))); bulbs.instanceColor!.needsUpdate = true;
    knobs[1].rotation.z = -0.9 + screenU.glitch.value * 0.8;
    crtLight.intensity = (on('light') ? 11 : 9) * (CALM ? 1 : 0.94 + 0.06 * Math.sin(time * 17) + screenU.glitch.value * 0.5);
    note.scale.setScalar(sm(note.scale.x, 1, 9, dt));
    // clock
    spin = Math.max(0, spin - dt); const cs2 = spin > 0 ? 22 : 0.02; mh.rotation.z -= dt * cs2; hh2.rotation.z -= dt * cs2 / 6; if (!CALM) clock.rotation.z = spin > 0 ? Math.sin(time * 45) * 0.05 : 0;
    // stamp
    if (stamp.userData.t > 0) { stamp.userData.t -= dt * 1.7; const a = 1 - Math.max(0, stamp.userData.t), h = a < 0.45 ? Math.sin(a / 0.45 * 1.57) * 0.9 : a < 0.6 ? 0.9 * (1 - (a - 0.45) / 0.15) : Math.sin((a - 0.6) / 0.4 * 3.14) * 0.5, x = a < 0.6 ? Math.min(1, a / 0.45) : 1 - (a - 0.6) / 0.4; stamp.position.set(0.95 - x * 0.95, 0.05 + h, 0.15); }
    // quit
    q.o = sm(q.o, q.open, 6, dt); q.p = sm(q.p, q.pull, 9, dt); domeG.rotation.x = -q.o * 1.9; arm.rotation.x = -0.42 + q.p * 1.35;
    dealt = sm(dealt, dealtT, CALM ? 60 : 5, dt); deck.visible = dealt > 0.01; deck.position.y = (1 - dealt) * 8; if (!CALM) cards.forEach((c, i) => { c.rotation.x = Math.sin(time * 1.3 + i) * 0.03; });
    // bolt cutters: up, open, snap, twice, and back down with nothing to show for it
    if (cutT > 0) { cutT = Math.max(0, cutT - dt / 1.7); const a = 1 - cutT, up = Math.sin(Math.min(1, a * 1.15) * Math.PI); lying.position.set(0, 0.13 + up * 1.1, up * 0.3); lying.rotation.z = up * 0.5; }
    { const g = cutT > 0 ? Math.abs(Math.sin((1 - cutT) * Math.PI * 2)) * 0.3 : 0; arms.forEach((o, i) => { o.rotation.y = (i ? 1 : -1) * (0.1 + g); }); }
    paperRain.tick(dt);
    drape = sm(drape, drapeT, 2.2, dt); curtain.visible = drape > 0.01; cutters.visible = quit.visible = drape < 0.9; /* on a phone they stand in front of it */ drapes.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (14 - drape * 9.7); }); cs.position.y = 12 - smoothT(drape) * (shape === 'tall' ? 4.85 : 8.3);
    if (act) playEnd(dt);
  }
  const smoothT = (x: number) => clamp((x - 0.75) / 0.25);

  return {
    setHostage: (c: HTMLCanvasElement) => { drawPol(polC.getContext('2d')!, c); (pol.material as THREE.MeshStandardMaterial).map!.needsUpdate = true; },
    /** The boards alone, without their strings. */ finish, envelope, cards: cards.map(c => c.children[0]), deal: (on: boolean) => { dealtT = on ? 1 : 0; },
    scene, parts, dial, screen, knobs, layout, update, addTape, tapes, setNote, setDays, setTyped, setProof, osdC, osdT,
    /** Turns off what only a fast computer should pay for. */ plainer: () => { beam.visible = motes.visible = fumes.visible = false; },
    setDim: (d: number) => { dim = d; },
    phoneTip: () => handset.getWorldPosition(new V()),
    setBurn: (b: number) => { burn = clamp(b); }, lift: (v: number) => { lift.v = v; }, ring: (on: boolean) => { lift.ring = on ? 1 : 0; }, /** True once at the start of every ring. */ rang: () => { const r = rang; rang = false; return r; },
    glitch: (g = 1) => { if (!CALM) screenU.glitch.value = g; }, spin: () => { spin = 0.9; }, cut: () => { cutT = 1; }, stampDown: () => { stamp.userData.t = 1; },
    quitOpen: (o: boolean) => { q.open = o ? 1 : 0; }, quitPull: (p: boolean) => { q.pull = p ? 1 : 0; }, isQuitOpen: () => q.open > 0,
    confetti: paperRain.throw,
    curtain: (shut: boolean) => { drapeT = shut ? 1 : 0; const h = (shape === 'tall' ? TALL : WIDE).clock[0]; clock.position.set(h[0] + (shut && shape !== 'tall' ? 0.55 : 0), shut ? 1.35 : h[1], shut ? 6.25 : h[2]); if (CALM) drape = drapeT; }, pullTape: (i: number, on: boolean) => { if (tapes[i]) tapes[i].out = on ? 1 : 0; },
    clearTapes() { odds.visible = true; for (const t of tapes) shelf.remove(t.g); tapes.length = 0; paperRain.o.visible = false; },
  };
}
