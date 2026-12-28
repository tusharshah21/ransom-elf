// Films the room: the opening, a first excuse, then the same excuse again. No sound. Needs the server running and ffmpeg. Use: node scripts/film.mjs <out.mp4>
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
const dir = mkdtempSync(join(tmpdir(), 'film-')), shots = [], browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), cdp = await page.context().newCDPSession(page);
cdp.on('Page.screencastFrame', f => { const n = join(dir, String(shots.length).padStart(5, '0') + '.jpg'); writeFileSync(n, Buffer.from(f.data, 'base64')); shots.push([n, f.metadata.timestamp]); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
await page.goto(process.env.URL ?? 'http://127.0.0.1:5173/'); await page.waitForFunction(() => window.elf?.perf.frames > 6, null, { timeout: 60000 }); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85 }); await page.waitForTimeout(8500); await page.keyboard.press('1'); await page.waitForTimeout(5500);
const b = await page.getByRole('button', { name: /Hold to plead/ }).boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up(); await page.mouse.move(640, 700); await page.waitForTimeout(6300);
await page.keyboard.type('overslept again', { delay: 25 }); await page.keyboard.press('Enter'); await page.waitForTimeout(16000); await cdp.send('Page.stopScreencast'); await browser.close();
writeFileSync(join(dir, 'list.txt'), shots.map(([n, t], i) => "file '" + n.replaceAll('\\', '/') + "'\nduration " + Math.max(0.001, (shots[i + 1]?.[1] ?? t + 0.04) - t).toFixed(4)).join('\n'));
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'fps=30,scale=1280:-2', '-pix_fmt', 'yuv420p', '-crf', '24', process.argv[2]], { encoding: 'utf8' }); rmSync(dir, { recursive: true }); console.log(shots.length + ' frames in ' + (shots.at(-1)[1] - shots[0][1]).toFixed(1) + ' s', r.stderr); process.exitCode = r.status;
