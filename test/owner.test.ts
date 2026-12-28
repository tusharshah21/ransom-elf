// VAULT's public service over real HTTP, on a clock the test controls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { folder } from '../vault/folder.ts';
import { ownerServer } from '../vault/owner.ts';
import { checkOf } from '../vault/share.ts';
import { shrink, Vault, type Commits, type Files } from '../vault/vault.ts';
import { fromB64, lock, newShare, proofOf, toB64, unlock } from '../vault/pages/split.js';

const H = 3600e3, PHOTO = new TextEncoder().encode('PLAINTEXT-PHOTO '.repeat(20)), PASS = 'a long test passphrase', picture = { w: 24, h: 24, rgb: Buffer.alloc(24 * 24 * 3, 90).toString('base64') };
const terms = { tz: 'Asia/Kolkata', days: 3, missLimit: 1, proof: 'WITNESS', target: 1, confirm: { mine: true, silly: true, nobodyElse: true, notIntimate: true } };
const every = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? every(p) : [p]; });

async function rig(t: { after(f: () => void): void }, o: { root?: string; box?: string; files?: (f: Files) => Files; commits?: Commits; at?: number } = {}) {
  const root = o.root ?? mkdtempSync(join(tmpdir(), 'owner-')), boxDir = o.box ?? mkdtempSync(join(tmpdir(), 'box-')), clock = { t: o.at ?? Date.parse('2026-12-28T10:00+05:30') }, box = folder(boxDir), vault = new Vault(root, o.files ? o.files(box) : box, o.commits ?? null, () => clock.t);
  const srv = ownerServer(vault, root, 'vault/pages'); await new Promise<void>(r => srv.listen(0, '127.0.0.1', r)); t.after(() => { srv.close(); srv.closeAllConnections(); }); const base = 'http://127.0.0.1:' + (srv.address() as AddressInfo).port, sent: string[] = []; let cookie = '';
  const post = async (path: string, data: object = {}, headers: Record<string, string> = {}) => { const body = JSON.stringify(data); sent.push(body); const r = await fetch(base + '/api/' + path, { method: 'POST', body, headers: { cookie, ...headers } }), set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0]; return { code: r.status, v: await r.json() as Record<string, never> }; };
  const login = async () => { const code = readFileSync(join(root, 'setup-code'), 'utf8').trim(); return post('auth/claim', { code, pass: PASS }); };
  /** What the owner's page does. */
  const make = async (change = {}) => { const { v } = await post('owner/draft'), id = v.id as string, V = v.V as string, W = newShare(), sealed = toB64(await lock(fromB64(V), W, id, PHOTO)), proof = await proofOf(W, id); return { id, V, W, proof, r: await post('owner/propose', { id, box: sealed, picture, check: checkOf(proof), terms: { ...terms, ...change } }) }; };
  return { root, boxDir, clock, vault, base, post, login, make, sent, day: (n: number) => vault.state.days[n] };
}

test('without a login, nothing of the owner\'s answers', async t => {
  const { post, base, vault } = await rig(t); for (const a of ['contract', 'draft', 'propose', 'proof', 'quit', 'release', 'constructor']) assert.equal((await post('owner/' + a)).code, 401, a);
  for (const c of ['__Host-vault=' + 'x'.repeat(43), '__Host-vault=', 'vault=1']) assert.equal((await post('owner/quit', {}, { cookie: c })).code, 401);
  assert.equal((await fetch(base + '/api/owner/quit')).status, 405); for (const p of ['/auth.json', '/setup-code', '/contracts', '/..%2fauth.json', '/V', '/api/owner/', '/api/release']) assert.equal((await fetch(base + p)).status, 404, p); assert.equal(vault.id, '');
});
test('the setup code works once, and a cross-site page cannot use the owner\'s session', async t => {
  const { post, login } = await rig(t); assert.equal((await post('auth/claim', { code: 'guess', pass: PASS })).code, 403); assert.equal((await login()).code, 200); assert.equal((await post('auth/claim', { code: 'used', pass: PASS })).code, 409);
  assert.equal((await post('owner/contract')).code, 200); for (const from of ['cross-site', 'same-site', 'none']) assert.equal((await post('owner/quit', {}, { 'sec-fetch-site': from })).code, 403);
  assert.equal((await post('auth/login', { pass: 'wrong passphrase' })).code, 403); assert.equal((await post('auth/login', { pass: PASS })).code, 200); await post('auth/logout'); assert.equal((await post('owner/contract')).code, 401);
});
test('a full contract to the reveal: the witness opens it, and neither W nor the photo ever reaches VAULT or Box', async t => {
  const g = await rig(t); await g.login(); const c = await g.make(); assert.equal(c.r.code, 200, JSON.stringify(c.r.v)); const me = { id: c.id, proof: c.proof };
  assert.equal((await g.post('witness/accept', { id: c.id, proof: 'guess' })).code, 403); assert.equal((await g.post('witness/open', me)).v.error, 'NOTHING_TO_SEE'); const early = (await g.post('witness/state', me)).v; assert.ok(!('box' in early) && !('V' in early));
  assert.equal((await g.post('witness/accept', me)).code, 200); g.clock.t = g.day(0).start; await g.vault.tick(); g.clock.t = g.day(0).end + H; await g.vault.tick(); assert.equal(g.vault.state.phase, 'FINAL_WARNING');
  assert.equal((await g.post('witness/open', me)).v.error, 'TOO_EARLY'); g.clock.t += 24 * H; assert.equal((await g.post('witness/open', { ...me, proof: 'x' })).code, 403); assert.equal(g.vault.state.phase, 'FINAL_WARNING');
  const r = await g.post('witness/open', me); assert.equal(r.code, 200); assert.deepEqual(await unlock(fromB64(r.v.V), c.W, c.id, fromB64(r.v.box)), PHOTO); assert.equal((await g.post('witness/open', me)).code, 200, 'a dropped connection can be retried');
  const W = Buffer.from(c.W), marks = [Buffer.from('PLAINTEXT-PHOTO'), W, Buffer.from(toB64(c.W)), Buffer.from(W.toString('hex')), Buffer.from(W.toString('base64'))];
  for (const f of [...every(g.root), ...every(g.boxDir)]) for (const m of marks) assert.ok(!readFileSync(f).includes(m), f); for (const s of g.sent) for (const m of marks) assert.ok(!s.includes(m.toString('latin1')));
  await g.post('owner/quit'); assert.equal((await g.post('witness/open', me)).code, 409);
});
test('RESTORE: contract, checkpoint, QUIT, restore. The old disk ends the contract again and the photo stays shut', async t => {
  const g = await rig(t); await g.login(); const c = await g.make(), me = { id: c.id, proof: c.proof }; await g.post('witness/accept', me); g.clock.t = g.day(0).start; await g.vault.tick(); g.clock.t = g.day(0).end + H; await g.vault.tick();
  const old = mkdtempSync(join(tmpdir(), 'checkpoint-')); cpSync(g.root, old, { recursive: true }); assert.deepEqual((await g.post('owner/quit')).v, { marked: true });
  const back = await rig(t, { root: old, box: g.boxDir, at: g.clock.t + 24 * H }); assert.equal(back.vault.state.phase, 'FINAL_WARNING', 'the restored disk does not remember the quit'); assert.ok(existsSync(join(old, 'contracts', c.id, 'V')), 'and V is back');
  const r = await back.post('witness/open', me); assert.equal(r.code, 409); assert.equal(r.v.error, 'ENDED'); assert.equal(back.vault.state.phase, 'QUIT'); assert.ok(!existsSync(join(old, 'contracts', c.id, 'V')));
});
test('Box down: no contract starts, no reveal happens, and QUIT still works', async t => {
  let down = true; const g = await rig(t, { files: f => ({ ...f, put: async (n, d) => { if (down) throw new Error('503'); return f.put(n, d); }, get: async i => { if (down) throw new Error('503'); return f.get(i); }, has: async n => { if (down) throw new Error('503'); return f.has(n); } }) });
  await g.login(); assert.equal((await g.make()).r.code, 503); assert.equal(g.vault.state.phase, 'NONE'); down = false; const c = await g.make(), me = { id: c.id, proof: c.proof }; await g.post('witness/accept', me); g.clock.t = g.day(0).start; await g.vault.tick(); g.clock.t = g.day(0).end + H; await g.vault.tick(); g.clock.t += 24 * H;
  down = true; assert.equal((await g.post('witness/open', me)).code, 503); assert.equal(g.vault.state.phase, 'FINAL_WARNING'); assert.deepEqual((await g.post('owner/quit')).v, { marked: false }); assert.equal(g.vault.state.phase, 'QUIT'); down = false; await g.vault.tick(); assert.ok(existsSync(join(g.boxDir, c.id + '.ended')));
});
test('damaged history: VAULT refuses to go on, but QUIT still destroys V', async t => {
  const g = await rig(t); await g.login(); const c = await g.make(); appendFileSync(join(g.root, 'contracts', c.id, 'log.jsonl'), '{"e":{"type":"tick","by":"system","at":1},"h":"bad"}\n');
  const b = await rig(t, { root: g.root, box: g.boxDir }); assert.ok(b.vault.damaged); await b.post('auth/login', { pass: PASS }); assert.equal((await b.post('owner/draft')).v.error, 'HISTORY_DAMAGED'); assert.equal((await b.post('witness/open', { id: c.id, proof: c.proof })).code, 403);
  assert.equal((await b.post('owner/quit')).code, 200); assert.ok(!existsSync(join(g.root, 'contracts', c.id, 'V'))); assert.equal((await b.post('owner/draft')).code, 200, 'and a new deal is possible');
});
test('GITHUB: an unanswered check is an outage, never a miss', async t => {
  let mode: 'down' | 'none' = 'down'; const asked: string[] = [], g = await rig(t, { commits: async repo => { asked.push(repo); if (mode === 'down') throw new Error('502'); return []; } }); await g.login(); assert.equal((await g.make({ proof: 'GITHUB', repo: 'https://evil.example/x' })).r.code, 400);
  const c = await g.make({ proof: 'GITHUB', repo: 'someone/thing', days: 2 }); await g.post('witness/accept', { id: c.id, proof: c.proof }); g.clock.t = g.day(0).start + H; await g.vault.tick(); g.clock.t = g.day(0).end + H; await g.vault.tick(); assert.equal(g.vault.state.misses, 0); assert.deepEqual([...new Set(asked)], ['someone/thing']);
  mode = 'none'; g.clock.t += H; await g.vault.tick(); g.clock.t = g.day(1).end + H; await g.vault.tick(); assert.deepEqual(g.vault.state.days.map(d => d.result), ['EXCUSED', 'EXCUSED']); assert.equal(g.vault.state.phase, 'RELEASED');
});
test('the picture is 12 squares wide at most, and nothing but raw pixels is accepted', () => {
  const p = shrink(picture); assert.deepEqual([p.w, p.h, Buffer.from(p.rgb, 'base64').length], [12, 12, 432]); assert.deepEqual(shrink({ w: 3, h: 1, rgb: Buffer.alloc(9, 7).toString('base64') }), { w: 3, h: 1, rgb: Buffer.alloc(9, 7).toString('base64') });
  for (const bad of [null, {}, { w: 65, h: 1, rgb: Buffer.alloc(195).toString('base64') }, { w: 2, h: 2, rgb: 'AAAA' }, { w: 1, h: 1, rgb: '<svg>' }, { w: 1.5, h: 2, rgb: 'AAAA' }]) assert.throws(() => shrink(bad as never), /BAD_PICTURE/);
});
test('a plain photo sent by mistake is turned away before it is stored anywhere', async t => { const g = await rig(t); await g.login(); const { v } = await g.post('owner/draft'); const r = await g.post('owner/propose', { id: v.id, box: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString('base64url'), picture, check: 'c'.repeat(64), terms }); assert.equal(r.v.error, 'NOT_SEALED'); assert.equal(every(g.boxDir).length, 0); });
