// The same camera positions every time, for before and after pictures. Use: node scripts/visual.mjs <folder> [names]   Needs the server running.
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright';
const out = process.argv[2], only = process.argv[3]?.split(','); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const SIZES = { desktop: { viewport: { width: 1600, height: 900 } }, phone: { ...devices['Pixel 7'] } };
const EXCUSES = ['I was too tired after work', 'It was raining sideways', 'My dog hid one shoe', 'I forgot, sorry', 'I will do it tomorrow, I promise'];
const VIEWS = { // name: [seconds to wait, what to do, only the monitor?]
  opening: [3, ''], rest: [12, ''], stare: [2.5, 'elf.dolly(1); elf.nibs.play("stare", 30)', true], listen: [2.5, 'elf.dolly(1); elf.nibs.play("listen", 30)'], talk: [2.5, 'elf.dolly(1); elf.nibs.play("talk", 30)', true], hostage: [2.4, 'elf.dolly(1); elf.nibs.play("hostage", 30)', true],
  ...Object.fromEntries([['watch', 1.8], ['steeple', 1.6], ['point', 1.6], ['count', 2.8], ['cocoa', 1.6], ['threat', 1.8], ['bell', 3.2]].map(([n, s]) => [n, [s, 'elf.dolly(1); elf.nibs.play("' + (n === 'bell' ? 'threat' : n) + '", 30)', true]])),
  ...Object.fromEntries([[0.5, 1], [1.7, 2], [3.9, 3], [5.4, 4], [7, 5]].map(([s, i]) => ['repeat' + i, [s, 'elf.nibs.setTape("too tired after work"); elf.dolly(1); elf.nibs.play("repeat", 30)', true]])),
  smirk: [1.2, 'elf.dolly(1); elf.nibs.play("distress", 30); elf.nibs.pose({ smirk: 0.8 })', true], small: [1.2, 'elf.dolly(1); elf.nibs.play("distress", 30); elf.nibs.pose({ open: 0.3 })', true], wide: [1.2, 'elf.dolly(1); elf.nibs.play("distress", 30); elf.nibs.pose({ open: 1 })', true], oh: [1.2, 'elf.dolly(1); elf.nibs.play("distress", 30); elf.nibs.pose({ oh: 1 })', true], grit: [1.2, 'elf.dolly(1); elf.nibs.play("distress", 30); elf.nibs.pose({ grit: 1 })', true],
  sweater0: [1.5, 'elf.nibs.play("distress", 30)', true], proud: [4.7, 'for (const i of [0,1,2,3]) elf.nibs.addPatch(i); elf.nibs.play("new", 30)', true], preen: [4, 'for (const i of [0,1,2,3,4]) elf.nibs.addPatch(i); elf.nibs.play("preen", 30)', true],
  sweater1: [1.5, 'elf.dolly(1); elf.nibs.addPatch(0); elf.nibs.play("distress", 30)', true], sweater3: [1.5, 'elf.dolly(1); for (const i of [0,1,2]) elf.nibs.addPatch(i); elf.nibs.play("distress", 30)', true], sweater5: [1.5, 'elf.dolly(1); for (const i of [0,1,2,3,4]) elf.nibs.addPatch(i); elf.nibs.play("distress", 30)', true],
};
try {
  for (const [size, o] of Object.entries(SIZES)) {
    let page = null;
    for (const [name, [secs, js, clip]] of Object.entries(VIEWS)) {
      if ((only && !only.includes(name)) || (size === 'phone' && clip)) continue;
      if (!page || !js) { await page?.context().close(); page = await (await browser.newContext(o)).newPage(); page.on('pageerror', e => console.log('PAGEERROR', e.message)); await page.goto(process.env.URL ?? 'http://127.0.0.1:5173/'); await page.waitForFunction(() => window.elf?.renderer.info.render.frame > 0, null, { timeout: 60000 }); if (name !== 'opening') { await page.keyboard.press('Shift'); await page.waitForTimeout(700); await page.keyboard.press('1'); } if (js) await page.waitForTimeout(6500); }
      if (js) { await page.evaluate(() => { elf.nibs.pose({}); elf.nibs.clearPatches(); elf.dolly(1); elf.nibs.play('stare', 30); for (let i = 0; i < 90; i++) elf.nibs.update(1 / 60, 0); }); await page.evaluate(([js, secs]) => { eval(js); for (let i = 0; i < secs * 60; i++) elf.nibs.update(1 / 60, 0); }, [js, secs]).catch(e => console.log(name, e.message.slice(0, 120))); await page.waitForTimeout(250); } else await page.waitForTimeout(secs * 1000); // his clock is stepped by hand, so a slow computer takes the same picture
      const box = clip ? await page.evaluate(() => { const r = [...document.querySelectorAll('#props button')].find(x => x.textContent.startsWith('CAM')).getBoundingClientRect(), x = Math.max(0, r.x), y = Math.max(0, r.y); return { x, y, width: Math.min(innerWidth, r.right) - x, height: Math.min(innerHeight, r.bottom) - y }; }) : undefined;
      await page.screenshot({ path: out + '/' + name + '-' + size + '.jpg', type: 'jpeg', quality: 88, clip: box }); if (!js) { await page.context().close(); page = null; }
    }
    await page?.context().close();
  }
} finally { await browser.close(); }
