// THE FICTIONAL HOSTAGE, drawn here. Nobody real: a grown-up who agreed to be a tree in the village panto, on opening night, at the moment of forgetting the line.
// There is one drawing. The basement shows it crushed to 18 pixels; only an ending ever shows it in full.
import { breath, canvas, HAND } from './felt.ts';

type G = CanvasRenderingContext2D; const TAU = Math.PI * 2;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, range = (a: number, b: number) => a + rnd() * (b - a); // its own dice, so it is the same photo every time
const dot = (g: G, x: number, y: number, r: number, c: string, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); };
const line = (g: G, w: number, c: string, ...p: number[]) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
/** A clump of felt leaves. */
function leaves(g: G, x: number, y: number, r: number, n: number) {
  dot(g, x, y, r, '#2f7f3c'); for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; g.save(); g.translate(px, py); g.rotate(rnd() * TAU); g.fillStyle = ['#2f8a3d', '#3f9a4a', '#4fae55', '#69c063', '#2a7436'][Math.floor(rnd() * 5)]; g.shadowColor = 'rgba(0,30,8,.55)'; g.shadowBlur = 7; g.shadowOffsetY = 4; g.beginPath(); g.ellipse(0, 0, 25, 13, 0, 0, TAU); g.fill(); g.shadowColor = 'transparent'; line(g, 2, 'rgba(10,60,20,.6)', -20, 0, 20, 0); g.restore(); }
}
export const PHOTO = canvas(1000, 1000, g => {
  // a curtain somebody's aunt made, and a stage with one good plank
  g.fillStyle = '#6a2f6b'; g.fillRect(0, 0, 1000, 1000); for (let x = 0; x < 1000; x += 50) { const q = g.createLinearGradient(x, 0, x + 50, 0); q.addColorStop(0, 'rgba(20,0,30,.55)'); q.addColorStop(0.5, 'rgba(220,130,220,.22)'); q.addColorStop(1, 'rgba(20,0,30,.55)'); g.fillStyle = q; g.fillRect(x, 0, 50, 780); }
  const spot = g.createRadialGradient(500, 420, 60, 500, 470, 560); spot.addColorStop(0, 'rgba(255,240,190,.55)'); spot.addColorStop(0.7, 'rgba(255,220,150,.12)'); spot.addColorStop(1, 'rgba(10,0,20,.5)'); g.fillStyle = spot; g.fillRect(0, 0, 1000, 1000);
  g.fillStyle = '#d9a441'; g.fillRect(0, 766, 1000, 234); for (let y = 766, h = 26; y < 1000; y += h, h += 9) line(g, 3, 'rgba(90,50,10,.55)', 0, y, 1000, y); for (let i = 0; i < 60; i++) { const y = range(775, 995), x = range(0, 1000); line(g, 2, 'rgba(120,70,20,.3)', x, y, x + range(30, 120), y + range(-2, 2)); }
  // a cardboard sun that is enjoying itself
  g.save(); g.translate(142, 168); g.rotate(-0.15); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.fillStyle = '#e8a21c'; g.beginPath(); g.moveTo(-18, 74); g.lineTo(0, 122); g.lineTo(18, 74); g.fill(); } dot(g, 0, 0, 78, '#ffc93c'); dot(g, -26, -12, 8, '#4a2a08'); dot(g, 26, -12, 8, '#4a2a08'); g.strokeStyle = '#4a2a08'; g.lineWidth = 7; g.beginPath(); g.arc(0, 4, 40, 0.3, Math.PI - 0.3); g.stroke(); g.restore(); line(g, 3, '#ddd', 142, 0, 142, 90);
  // shadow, feet in odd socks and sensible shoes
  dot(g, 500, 930, 250, 'rgba(50,20,0,.4)', 34); for (const [x, c, d] of [[428, '#e5e0d2', '#ff4f8b'], [572, '#e5e0d2', '#19a7a0']] as const) { g.fillStyle = d; g.fillRect(x - 29, 846, 58, 66); for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - 29, 854 + i * 18, 58, 7); } dot(g, x + (x < 500 ? -14 : 14), 921, 62, c, 25); line(g, 5, '#b3231d', x - 22, 906, x + 12, 912); }
  // arms: held out as branches since act one
  for (const s of [-1, 1]) { const X = (v: number) => 500 + s * v; line(g, 66, '#4d2c15', X(110), 610, X(280), 560, X(392), 470); line(g, 50, '#6b4022', X(110), 606, X(280), 556, X(390), 468); for (let i = 0; i < 5; i++) line(g, 3, 'rgba(40,20,5,.5)', X(140 + i * 46), 588 - i * 14, X(168 + i * 46), 602 - i * 20); dot(g, X(404), 450, 39, '#ffd9b0'); for (let i = 0; i < 4; i++) line(g, 19, '#ffd9b0', X(394 + i * 11), 432, X(376 + i * 27), 384 - (i % 3) * 8); leaves(g, X(322), 520, 44, 26); }
  // the trunk: a carpet tube, a costume budget of nine pounds, and parcel tape
  g.fillStyle = '#6b4022'; g.beginPath(); g.moveTo(378, 520); g.lineTo(622, 520); g.lineTo(636, 800); g.quadraticCurveTo(650, 868, 690, 880); g.lineTo(310, 880); g.quadraticCurveTo(350, 868, 364, 800); g.fill(); for (let i = 0; i < 34; i++) { const x = range(376, 624), y = range(540, 820); g.strokeStyle = rnd() < 0.5 ? 'rgba(40,20,6,.55)' : 'rgba(170,110,60,.4)'; g.lineWidth = range(3, 7); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + range(-12, 12), y + 24, x + range(-12, 12), y + 40, x + range(-6, 6), y + range(50, 90)); g.stroke(); }
  g.save(); g.translate(500, 822); g.rotate(0.05); g.fillStyle = 'rgba(205,160,90,.85)'; g.fillRect(-142, -20, 284, 38); g.restore(); dot(g, 566, 720, 27, '#3a200d', 36); dot(g, 566, 720, 14, '#1f1006', 21);
  // the crown
  for (const [x, y, r, n] of [[500, 330, 258, 330], [292, 430, 150, 130], [708, 430, 150, 130], [500, 160, 140, 130]] as const) leaves(g, x, y, r, n);
  // the face, in the hole that was cut for a smaller face
  dot(g, 500, 412, 164, '#1d5226'); dot(g, 500, 412, 150, '#ffd9b0'); const skin = g.createRadialGradient(470, 360, 20, 500, 412, 155); skin.addColorStop(0, 'rgba(255,245,225,.8)'); skin.addColorStop(1, 'rgba(225,140,95,.55)'); dot(g, 500, 412, 150, '#ffd9b0'); g.fillStyle = skin; g.beginPath(); g.arc(500, 412, 150, 0, TAU); g.fill();
  dot(g, 404, 452, 34, 'rgba(240,90,80,.5)'); dot(g, 596, 452, 34, 'rgba(240,90,80,.5)');
  for (const s of [-1, 1]) { const x = 500 + s * 62; dot(g, x, 384, 46, '#fff', 52); g.strokeStyle = '#20120c'; g.lineWidth = 5; g.stroke(); dot(g, x + 9, 392, 21, '#20120c'); dot(g, x + 2, 383, 7, '#fff'); line(g, 13, '#5a3216', x - 40, 312 - (s < 0 ? 0 : 15), x, 296 - (s < 0 ? 0 : 16), x + 40, 312 - (s < 0 ? 8 : 0)); } // both eyebrows have left
  dot(g, 500, 440, 20, '#f2b48a', 16); g.fillStyle = '#7d1420'; g.beginPath(); g.moveTo(436, 484); g.quadraticCurveTo(500, 458, 566, 482); g.quadraticCurveTo(572, 548, 502, 548); g.quadraticCurveTo(430, 548, 436, 484); g.fill(); g.strokeStyle = '#c2303a'; g.lineWidth = 9; g.stroke(); g.fillStyle = '#fff8e8'; g.fillRect(458, 480, 84, 17); line(g, 2, '#cbb', 486, 480, 486, 497); line(g, 2, '#cbb', 514, 478, 514, 497); dot(g, 502, 535, 34, '#e8707a', 12);
  for (const [x, y] of [[372, 330], [628, 356], [642, 420]]) { g.fillStyle = '#9fdcf5'; g.beginPath(); g.moveTo(x, y - 25); g.quadraticCurveTo(x + 17, y + 6, x, y + 13); g.quadraticCurveTo(x - 17, y + 6, x, y - 25); g.fill(); dot(g, x - 4, y + 2, 3, '#fff'); }
  // two apples nobody asked for, and a bird that has moved in
  for (const [x, y] of [[300, 312], [712, 290]]) { dot(g, x, y, 37, '#ff5a4a'); dot(g, x - 12, y - 12, 9, 'rgba(255,255,255,.75)'); line(g, 6, '#4a2a10', x, y - 34, x + 6, y - 52); }
  g.fillStyle = '#8a6234'; g.beginPath(); g.ellipse(500, 66, 86, 28, 0, 0, TAU); g.fill(); for (let i = 0; i < 40; i++) { const a = rnd() * TAU; line(g, 3, rnd() < 0.5 ? '#b98a4c' : '#5e3d1a', 500 + Math.cos(a) * 80, 66 + Math.sin(a) * 24, 500 + Math.cos(a + 0.7) * 92, 66 + Math.sin(a + 0.7) * 30); } dot(g, 500, 44, 34, '#ffd23c', 30); dot(g, 526, 24, 21, '#ffd23c'); dot(g, 533, 19, 4.5, '#1a1008'); g.fillStyle = '#ff8a2b'; g.beginPath(); g.moveTo(544, 21); g.lineTo(568, 28); g.lineTo(543, 34); g.fill();
  // so that everybody knows
  g.save(); g.translate(486, 652); g.rotate(-0.07); line(g, 4, '#eee', -66, -40, -40, -104); line(g, 4, '#eee', 66, -40, 44, -104); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 12; g.shadowOffsetY = 6; g.fillStyle = '#f7f1e2'; g.fillRect(-94, -42, 188, 88); g.shadowColor = 'transparent'; g.fillStyle = '#17110f'; g.font = '700 58px ' + HAND; g.textAlign = 'center'; g.fillText('TREE 2', 0, 22, 170); g.restore();
  // flash, dust and a photographer who was laughing
  const v = g.createRadialGradient(500, 480, 380, 500, 500, 760); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,15,.6)'); g.fillStyle = v; g.fillRect(0, 0, 1000, 1000); for (let i = 0; i < 5000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(rnd() * 1000, rnd() * 1000, 3, 3); }
}, true); // painted by the processor: 700 blurred leaves kept the graphics card busy for half a second, just when the room needed it
await breath();
/** What the basement shows: the same photo at 18 by 18. */
export const PIXELS = canvas(18, 18, g => { const mid = canvas(90, 90, m => { m.imageSmoothingQuality = 'high'; m.drawImage(PHOTO, 0, 0, 90, 90); }); g.imageSmoothingQuality = 'high'; g.filter = 'saturate(1.25)'; g.drawImage(mid, 0, 0, 18, 18); });
/** After RELEASED. */
export const GONE = canvas(260, 260, g => { g.fillStyle = '#2a211d'; g.fillRect(0, 0, 260, 260); g.fillStyle = '#e9dcb9'; g.font = '700 64px ' + HAND; g.textAlign = 'center'; g.fillText('IOU', 130, 116); g.font = '700 34px ' + HAND; g.fillText('one tree', 130, 168); });
/** Soft analogue TV snow: fine grain smeared along the lines, with slow bands. No blocks, so nobody tries to scan it. */
export const snow = (n: number) => canvas(n, n, g => { const w = Math.ceil(n / 2.2), h = Math.ceil(n / 1.5), dots = canvas(w, h, s => { const d = s.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 52 + (rnd() + rnd() + rnd()) / 3 * 150; d.data.set([v * 0.97, v, v * 1.05, 255], i * 4); } s.putImageData(d, 0, 0); }); g.imageSmoothingQuality = 'high'; g.filter = 'blur(' + n / 900 + 'px)'; g.drawImage(dots, 0, 0, n, n); g.filter = 'none'; for (let i = 0; i < 5; i++) { const y = rnd() * n, r = range(0.08, 0.2) * n, q = g.createLinearGradient(0, y - r, 0, y + r), c = i % 2 ? '235,240,255' : '8,10,18'; q.addColorStop(0, 'rgba(' + c + ',0)'); q.addColorStop(0.5, 'rgba(' + c + ',.2)'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.fillRect(0, y - r, n, r * 2); } });
/** After QUIT: nothing but noise. */
export const STATIC = snow(260);
