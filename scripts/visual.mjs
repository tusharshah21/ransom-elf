// The same camera positions every time, for before and after pictures. Use: node scripts/visual.mjs <folder> [names]   Needs the server running.
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright';
const out = process.argv[2], only = process.argv[3]?.split(','); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const SIZES = { desktop: { viewport: { width: 1600, height: 900 } }, phone: { ...devices['Pixel 7'] } };
const EXCUSES = ['I was too tired after work', 'It was raining sideways', 'My dog hid one shoe', 'I forgot, sorry', 'I will do it tomorrow, I promise'];
const VIEWS = { // name: [seconds to wait, what to do, only the monitor?]
  opening: [3, ''], rest: [12, ''], stare: [2.5, 'elf.dolly(1); elf.nibs.play("stare", 30)', true], listen: [2.5, 'elf.dolly(1); elf.nibs.play("listen", 30)'], talk: [2.5, 'elf.dolly(1); elf.nibs.play("talk", 30)', true], hostage: [2.4, 'elf.dolly(1); elf.nibs.play("hostage", 30)', true],
  smirk: [1.2, 'elf.dolly(1); elf.nibs.play("distress", 30); elf.nibs.pose({ smirk: 0.8 })', true], small: [1.2, 'elf.dolly(1); elf.nibs.play("distress", 30); elf.nibs.pose({ open: 0.3 })', true], wide: [1.2, 'elf.dolly(1); elf.nibs.play("distress", 30); elf.nibs.pose({ open: 1 })', true], oh: [1.2, 'elf.dolly(1); elf.nibs.play("distress", 30); elf.nibs.pose({ oh: 1 })', true], grit: [1.2, 'elf.dolly(1); elf.nibs.play("distress", 30); elf.nibs.pose({ grit: 1 })', true],
  sweater1: [1.5, 'elf.dolly(1); elf.nibs.addPatch(0); elf.nibs.play("distress", 30)', true], sweater3: [1.5, 'elf.dolly(1); for (const i of [0,1,2]) elf.nibs.addPatch(i); elf.nibs.play("distress", 30)', true], sweater5: [1.5, 'elf.dolly(1); for (const i of [0,1,2,3,4]) elf.nibs.addPatch(i); elf.nibs.play("distress", 30)', true],
};
try {
  for (const [size, o] of Object.entries(SIZES)) for (const [name, [secs, js, clip]] of Object.entries(VIEWS)) {
    if (only && !only.includes(name)) continue; if (size === 'phone' && clip) continue;
    const page = await (await browser.newContext(o)).newPage(); page.on('pageerror', e => console.log('PAGEERROR', e.message)); await page.goto(process.env.URL ?? 'http://127.0.0.1:5173/'); await page.waitForFunction(() => window.elf?.renderer.info.render.frame > 0, null, { timeout: 60000 });
    if (js) { await page.waitForTimeout(6500); await page.evaluate(js).catch(e => console.log(name, e.message.slice(0, 120))); } await page.waitForTimeout(secs * 1000);
    const box = clip ? await page.evaluate(() => { const r = [...document.querySelectorAll('#props button')].find(x => x.textContent.startsWith('CAM')).getBoundingClientRect(), x = Math.max(0, r.x), y = Math.max(0, r.y); return { x, y, width: Math.min(innerWidth, r.right) - x, height: Math.min(innerHeight, r.bottom) - y }; }) : undefined;
    await page.screenshot({ path: out + '/' + name + '-' + size + '.jpg', type: 'jpeg', quality: 88, clip: box }); await page.context().close();
  }
} finally { await browser.close(); }
