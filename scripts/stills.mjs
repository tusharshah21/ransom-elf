// Makes the still and the short clip of NIBS that the loading screen and the text version use: web/public/nibs.jpg and nibs.webp. Needs the server running and ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
const out = 'web/public', dir = mkdtempSync(join(tmpdir(), 'stills-')); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
await page.goto(process.env.URL ?? 'http://127.0.0.1:5173/'); await page.waitForFunction(() => window.elf?.perf.frames > 6, null, { timeout: 60e3 }); await page.keyboard.press('Shift'); await page.waitForTimeout(700); await page.keyboard.press('1'); await page.waitForTimeout(6000);
await page.evaluate(() => { const g = elf.room.osdC.getContext('2d'); g.fillText = g.fillRect = g.fill = () => {}; elf.nibs.clearPatches(); elf.dolly(2); elf.nibs.play('talk', 60); }); await page.waitForTimeout(3500);
const clip = await page.evaluate(() => { const r = [...document.querySelectorAll('#props button')].find(x => x.textContent.startsWith('CAM')).getBoundingClientRect(), h = Math.min(innerHeight - 100, r.height) * 0.9, w = h * 4 / 3; return { x: r.x + r.width / 2 - w / 2, y: Math.max(0, r.y) + r.height * 0.05, width: w, height: h }; });
for (let i = 0; i < 30; i++) { await page.evaluate(i => { elf.dolly(2); const open = i > 25 ? 0 : [0.1, 0.8, 0.3, 0.9, 0.1, 0.6, 0.2][i % 7]; for (let k = 0; k < 5; k++) elf.nibs.update(1 / 60, 0); elf.nibs.pose({ open }); }, i); await page.waitForTimeout(90); await page.screenshot({ path: join(dir, String(i).padStart(3, '0') + '.png'), clip }); }
await page.evaluate(() => { elf.dolly(2); elf.nibs.pose({}); elf.nibs.play('distress', 60); elf.nibs.pose({ smirk: 0.8, browL: 0.3, browR: -0.1 }); for (let i = 0; i < 90; i++) elf.nibs.update(1 / 60, 0); }); await page.waitForTimeout(400); await page.screenshot({ path: join(dir, 'still.png'), clip }); await browser.close();
const run = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
run('-i', join(dir, 'still.png'), '-vf', 'scale=640:480', '-q:v', '5', out + '/nibs.jpg'); run('-framerate', '12', '-i', join(dir, '%03d.png'), '-vf', 'hqdn3d=6:5:8:6,scale=400:300', '-loop', '0', '-quality', '42', out + '/nibs.webp'); rmSync(dir, { recursive: true });
