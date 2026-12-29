// Every colour of the set in one place, and the switches that let the same build show the picture before and after each step.
// For testing: ?off=grade,light turns steps off, ?off=all shows the old room, ?palette=cosy or thriller shows the other two palettes.
const q = new URLSearchParams(location.search), off = (q.get('off') ?? '').split(',');
export type Step = 'colour' | 'materials' | 'light' | 'particles' | 'ui' | 'grade';
export const on = (s: Step) => !off.includes('all') && !off.includes(s);

const OLD = {
  // the room
  wall: ['#1a3a34', '#264d46', '#4a2028', '#5c4a26', '#5a2a30', '#54451f', '#1b3d38'], desk: '#8a5a3a', runner: '#5a101c', tv: '#c9a071', bezel: '#d0a878', shelf: '#b98455', shelfSide: '#a9764a', frame: '#94633c', boardEdge: '#94633c', sign: '#8a5a3a', plank: '#caa06c',
  garland: ['#c3202f', '#e0b13a', '#c9d3d6'], shelfTinsel: ['#2a8f86', '#d9e6e0'], fuseTinsel: ['#ffd45e', '#ffe9a8', '#e8a21c', '#c3202f'], lights: ['#ff1a0c', '#ff8a08', '#08c04e', '#1560ff', '#ff1488'], wire: '#17331f', cane: '#c8202c', tape: '#8d9294',
  phone: '#c4101c', cord: '#a80f19', lever: '#c4101c', red: '#c3202f', stamp: '#b3231d', knobs: ['#c8402f', '#e0a325', '#2b7a78'], yarnA: '#d8567c', yarnB: '#e0a325', buttons: ['#ff4fa0', '#ffb81f', '#19c2b0', '#ff5b2e', '#f3ead2', '#c8e03a'],
  typer: '#2b7a78', keys: ['#f3ead2', '#f3ead2', '#e88fa6', '#e0a325'], brass: '#e0a325', clock: '#e0a325', hazard: '#e8b21e', curtain: '#8c1420', paper: '#e6d9b8', card: '#e9dcae', cork: ['#a87443', '#8a5a30', '#c18e58', '#6f4523', '#d3a56f'],
  days: '#1f4a44', dayDone: '#0f2623', dayNow: '#d6362b', scraps: ['#d6362b', '#f0bf3a', '#2c7f86', '#e88fa6'],
  // light
  key: '#ffd9a0', sky: '#4a6a78', ground: '#2a120c', crt: '#8fd8cf', gain: [1.03, 1.03, 0.98],
  // the basement
  black: '#0b1a1b', fog: '#0d2022', block: [112, 126, 112], mortar: '#6d7a70', seam: 'rgba(230,220,180,.5)', floor: '#4c4034', pipes: ['#a84a2a', '#3c7774'], lagging: '#d8b35c', crate: '#ffffff', backTinsel: ['#c3202f', '#d9a21f', '#2a8f86'], shade: '#2a5b4a', lamp: '#ffdca3', rim: '#4fd0c4', fill: '#ffe2c0', hemi: '#6fa7a0', hemiLow: '#40281c',
  // NIBS
  skin: '#d8c49a', blush: '#8d3f63', lid: '#a8708a', bell: '#e0b040', iris: ['#ffe08a', '#d08a12', '#c97a10'], brow: '#5e2716', hat: ['#d9a21f', '#4d5668', '#2c3442'],
  knit: { body: '#2f6b4a', fleck: '#e0a325', line: '#e0a325', zig: '#e0a325', zag: '#2b7a78', checkA: '#d8567c', checkB: '#3d2a55', deer: '#e8d9b0', nose: '#ff3b2f', hemA: '#8e2f3c', hemB: '#6f2230', neckA: '#d8567c', neckB: '#8e2f3c', sleeveA: '#d8567c', sleeveB: '#e0a325', sleeveC: '#3d2a55' },
};
type Palette = typeof OLD;
const NOIR: Palette = {
  wall: ['#471a2a', '#4e1f2f', '#562131', '#5a2a34', '#5c2432', '#582b33', '#411626'], desk: '#6a3a26', runner: '#3c0b18', tv: '#8a6248', bezel: '#9c7254', shelf: '#ab7a58', shelfSide: '#94684a', frame: '#62402e', boardEdge: '#5c3322', sign: '#5c3525', plank: '#a87a58',
  garland: ['#6e1620', '#c39a50', '#a89c90'], shelfTinsel: ['#b08a4a', '#8d8078'], fuseTinsel: ['#e8b866', '#f6dcae', '#c08a34', '#7a1a22'], lights: ['#ff8a1c', '#ff9a30', '#ff1c10', '#ff8a1c', '#ff9a30', '#18a838', '#ff9428'], wire: '#1c1613', cane: '#8f1a24', tape: '#8a8286',
  phone: '#d00a14', cord: '#9c0812', lever: '#a01822', red: '#6c1620', stamp: '#6c1a1e', knobs: ['#7a2a26', '#b58a48', '#4a5464'], yarnA: '#7c3148', yarnB: '#a87a3c', buttons: ['#a84860', '#c8963c', '#56707a', '#b05a38', '#e6d8c0', '#7a7a48'],
  typer: '#3d4552', keys: ['#e6d8c4', '#e6d8c4', '#b08078', '#b08a50'], brass: '#b88c48', clock: '#a87c3e', hazard: '#d09a34', curtain: '#6c0f1c', paper: '#e6d8c0', card: '#e8dac4', cork: ['#8a5c3c', '#74492c', '#a27450', '#5c3822', '#b08460'],
  days: '#2a1826', dayDone: '#160c15', dayNow: '#9a2424', scraps: ['#9c2a28', '#c89a48', '#3c5666', '#c08e8c'],
  key: '#ffcfa0', sky: '#8a7a98', ground: '#3a1a18', crt: '#9db4e4', gain: [1.03, 1.0, 1.0],
  black: '#0b1018', fog: '#0f1622', block: [90, 106, 124], mortar: '#4a5868', seam: 'rgba(190,204,230,.32)', floor: '#3c4048', pipes: ['#54343a', '#3a4a62'], lagging: '#8c8478', crate: '#b8a8a4', backTinsel: ['#7c2430', '#a88446', '#5a6c88'], shade: '#364056', lamp: '#ffdcb8', rim: '#9cc0f8', fill: '#ffe2cc', hemi: '#7890ae', hemiLow: '#2c2a30',
  skin: '#ecd2ae', blush: '#a34858', lid: '#a06c74', bell: '#c49a54', iris: ['#ffc860', '#e08410', '#d87a0c'], brow: '#5a2818', hat: ['#b08a44', '#4a5062', '#282c38'],
  knit: { body: '#1f5236', fleck: '#e8dabc', line: '#e8dabc', zig: '#e8dabc', zag: '#94202a', checkA: '#94202a', checkB: '#e8dabc', deer: '#f0e4c8', nose: '#d8281e', hemA: '#94202a', hemB: '#741820', neckA: '#a0242c', neckB: '#741820', sleeveA: '#94202a', sleeveB: '#e8dabc', sleeveC: '#94202a' },
};
/** Cosy Christmas gone wrong: red wool, pine and honey, everything a little too warm. */
const COSY: Palette = { ...NOIR, wall: ['#5a1a1c', '#642022', '#6c2824', '#7a4a34', '#24462f', '#7a4a34', '#4e1618'], desk: '#8a5230', runner: '#1f3f2c', tv: '#b0744a', bezel: '#bd8456', shelf: '#9a643e', shelfSide: '#86532f', frame: '#7a4628', boardEdge: '#7a4628', garland: ['#2c5a38', '#d8a848', '#a02830'], lights: ['#ff8a1c', '#ff1c10', '#18a838', '#ff9a30'], typer: '#2c4e3a', days: '#1c3826', key: '#ffd0a0', sky: '#5e4a52', crt: '#c8b8c0', block: [120, 108, 104], mortar: '#5c504c', seam: 'rgba(235,215,190,.35)', floor: '#4a3c38', pipes: ['#7a3228', '#2f523c'], black: '#120e0e', fog: '#1a1414', hemi: '#a08c88', rim: '#a8b8e8', curtain: '#7c141c' };
/** Cold thriller: steel, slate and one red phone. */
const THRILLER: Palette = { ...NOIR, wall: ['#182230', '#1c2838', '#223042', '#28364a', '#242e42', '#28364a', '#141c28'], desk: '#443c3c', runner: '#1a2230', tv: '#645850', bezel: '#74665c', shelf: '#54494a', shelfSide: '#463e40', frame: '#383236', boardEdge: '#383236', garland: ['#4a5668', '#a8b0bc', '#7c8898'], shelfTinsel: ['#8a96a8', '#5c6a7c'], lights: ['#ffb060', '#ffb868', '#ffb060', '#ff1c10', '#ffb868'], typer: '#2c3644', yarnA: '#4c5468', yarnB: '#8a8478', clock: '#8c8068', key: '#dfe4f4', sky: '#4a6088', ground: '#12141c', crt: '#90b4f0', cork: ['#6c5c54', '#584a44', '#80706a', '#443a36', '#8c7c72'], block: [78, 94, 118], mortar: '#3c4658', lamp: '#ffe6d0', hemi: '#6080b8', curtain: '#5c1420', days: '#161e2c' };
const name = q.get('palette');
export const C: Palette = !on('colour') ? OLD : name === 'cosy' ? COSY : name === 'thriller' ? THRILLER : NOIR;
