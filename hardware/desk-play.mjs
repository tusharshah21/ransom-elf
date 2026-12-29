// Checks desk.mjs without a board: a real browser plays a pretend session, and the real board program follows it. node hardware/desk-play.mjs (needs a build, Python and Playwright's Chromium)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const at = p => fileURLToPath(new URL(p, import.meta.url)), url = 'http://127.0.0.1:5306', desk = spawn(process.execPath, [at('desk.mjs'), 'film'], { env: { ...process.env, PORT: '5306' }, stdio: 'inherit' }), b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }); let py, view = '', raw = '', outside = [];
const until = async (f, what, s = 40) => { for (let i = 0; i < s * 10; i++) { if (await f()) return console.log('ok  ' + what); await new Promise(r => setTimeout(r, 100)); } throw new Error('never: ' + what + ' (board shows ' + view + ')'); };
try {
  await new Promise(r => setTimeout(r, 1000)); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('request', r => { if (!r.url().startsWith(url) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) outside.push(r.url()); }); await p.goto(url);
  await p.waitForFunction(() => /Board code \(demo\): \w{8}/.test(document.querySelector('output')?.textContent ?? ''), null, { timeout: 90e3 }); const code = (await p.locator('output').innerText()).slice(-8);
  py = spawn(process.env.PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3'), ['-u', at('board/python/main.py'), '--sim', url, code]); py.stdout.on('data', d => { const l = String(d).trim().split(/\r?\n/).at(-1); if (/^[0-7]{104}[01] /.test(l)) { view = l.slice(106); raw = l; } });
  await until(() => view === 'live', 'the board follows the page'); const state = () => fetch(url + '/api/board', { method: 'POST', body: JSON.stringify({ do: 'look', code }) }).then(r => r.json());
  await p.keyboard.press('Shift'); await p.waitForTimeout(2000); await p.keyboard.press('1'); await p.waitForTimeout(6000); await p.evaluate(() => { void elf.hear('I was too tired'); }); await until(async () => (await state()).mood === 'shifty', 'a new excuse: shifty eyes');
  await p.waitForTimeout(9000); await p.evaluate(() => { void elf.hear('I was tired again'); }); await until(async () => (await state()).mood === 'glare', 'a repeat: a glare');
  const hold = setInterval(() => py.stdin.write('x\n'), 100); await until(() => view === 'asked' || view === 'QUIT', 'the button is held'); clearInterval(hold); await until(() => view === 'QUIT', 'the page has really quit, and the board says so'); assert.equal(await p.evaluate(() => elf.vault.status().phase), 'QUIT');
  assert.deepEqual(outside, []); console.log('ok  nothing outside this computer was asked');
} finally { py?.kill(); await b.close(); desk.kill(); }
