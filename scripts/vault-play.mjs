// Two real browsers, owner and witness, on VAULT's real pages with a clock this script controls. MOCK BOX: a folder.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, devices } from 'playwright';
import { folder } from '../vault/folder.ts';
import { ownerServer, witnessServer } from '../vault/owner.ts';
import { Vault } from '../vault/vault.ts';

const out = 'docs/shots', root = mkdtempSync(join(tmpdir(), 'play-')), box = mkdtempSync(join(tmpdir(), 'playbox-')); mkdirSync(out, { recursive: true }); let t = Date.now();
const vault = new Vault(root, folder(box), null, () => t), door = witnessServer(vault, 'vault/pages'); await new Promise(r => door.listen(0, 'localhost', r)); const srv = ownerServer(vault, root, 'vault/pages', 'http://localhost:' + door.address().port); await new Promise(r => srv.listen(0, 'localhost', r)); const url = 'http://localhost:' + srv.address().port;
const b = await chromium.launch(), sent = [], errors = [], ok = m => console.log('ok  ' + m);
async function person(o = {}) { const p = await (await b.newContext(o)).newPage(); p.on('request', r => sent.push(r.url() + '\n' + JSON.stringify(r.headers()) + '\n' + (r.postData() ?? ''))); p.on('pageerror', e => errors.push(e.message)); return p; }
const says = (p, re) => p.waitForFunction(s => new RegExp(s).test(document.body.innerText), re.source);
try {
  const o = await person(), w = await person({ ...devices['Pixel 7'] }); await o.goto(url);
  await o.fill('#code', readFileSync(join(root, 'setup-code'), 'utf8').trim()); await o.fill('#pass', 'a long test passphrase'); await o.click('#gateForm button'); await says(o, /Make a deal/); ok('owner claims VAULT and is logged in');
  // a silly photo drawn here: a tree in a hat. No real person anywhere.
  const jpg = Buffer.from((await o.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 700; const g = c.getContext('2d'); g.fillStyle = '#5b2a86'; g.fillRect(0, 0, 900, 700); g.fillStyle = '#2fae5a'; g.beginPath(); g.moveTo(450, 120); g.lineTo(700, 560); g.lineTo(200, 560); g.fill(); g.fillStyle = '#d33'; g.fillRect(360, 60, 180, 80); return c.toDataURL('image/jpeg', 0.9); })).split(',')[1], 'base64');
  await o.setInputFiles('#photo', { name: 'silly.jpg', mimeType: 'image/jpeg', buffer: jpg }); await o.fill('#dayCount', '3'); await o.fill('#missLimit', '1'); for (const k of ['mine', 'silly', 'nobodyElse', 'notIntimate']) await o.check('#' + k); await o.screenshot({ path: out + '/20-vault-owner.jpg', type: 'jpeg', quality: 85, fullPage: true });
  await o.click('#makeForm > button'); await says(o, /only copy/); const link = await o.locator('#link').innerText(), W = link.split('.').at(-1); assert.equal(W.length, 43); ok('photo locked in the browser; the link is shown once');
  await w.goto(link); await says(w, /Will you do this/); assert.equal(await w.evaluate(() => location.hash), ''); assert.ok(await w.locator('#look').isHidden()); await w.screenshot({ path: out + '/21-vault-witness.jpg', type: 'jpeg', quality: 85, fullPage: true }); await w.click('#accept'); await says(w, /Thank you/); assert.equal(vault.state.phase, 'ACTIVE'); ok('witness accepts by proving they hold W, and sees no photo');
  t = vault.state.days[0].start + 3600e3; await o.reload(); await o.fill('#proofText', 'I went for a run'); await o.click('#proofForm button'); await says(o, /Your friend decides/); await w.reload(); await w.getByRole('button', { name: 'Yes, they did' }).click(); await says(w, /Noted/); assert.equal(vault.state.days[0].result, 'KEPT'); ok('proof handed in and approved');
  t = vault.state.days[1].start; await vault.tick(); // the daily wake
  t = vault.state.days[1].end + 3600e3; await w.reload(); await says(w, /They have until/); assert.ok(await w.locator('#open').isHidden()); t += 24 * 3600e3; await w.clock.setSystemTime(t); await w.reload(); await w.click('#open'); await w.waitForFunction(() => !document.querySelector('#photo').hidden); const size = await w.evaluate(() => [document.querySelector('#photo').width, document.querySelector('#photo').height]); assert.deepEqual(size, [900, 700]); await w.screenshot({ path: out + '/22-vault-opened.jpg', type: 'jpeg', quality: 85, fullPage: true }); ok('after the 24 hour warning the witness opens it, decrypted in their browser');
  await o.reload(); await o.click('#quit'); await o.click('#quit'); await says(o, /Done. The key is destroyed/); await w.reload(); await says(w, /deleted its half/); assert.equal(await w.evaluate(() => localStorage.length), 0); ok('QUIT destroys V, and the witness page deletes its copy of W');
  const hex = Buffer.from(W, 'base64url').toString('hex'); for (const s of sent) assert.ok(!s.includes(W) && !s.includes(hex) && !s.includes(jpg.toString('base64url').slice(200, 260)), 'W or the photo left a browser');
  const dir = join(root, 'contracts', vault.id); for (const [d, f] of [...readdirSync(dir).map(f => [dir, f]), ...readdirSync(box).map(f => [box, f])]) { const x = readFileSync(join(d, f)); assert.ok(!x.includes(W) && !x.includes(Buffer.from(W, 'base64url')) && !x.includes(Buffer.from([0xff, 0xd8, 0xff]))); } ok(sent.length + ' browser requests and every file on VAULT and in the mock Box searched: no W, no photo');
  assert.deepEqual(errors, []); ok('no page errors');
} finally { await b.close(); for (const x of [srv, door]) { x.close(); x.closeAllConnections(); } }
