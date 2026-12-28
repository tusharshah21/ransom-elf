import test from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { statusView } from '../vault/rules.ts';
import type { Picture } from '../vault/vault.ts';
import { Store } from '../vault/store.ts';
import { checkOf, createShare, destroyShare, readShare } from '../vault/share.ts';
import { fromB64, lock, newShare, proofOf, toB64, unlock } from '../vault/pages/split.js';
import { statusServer } from '../vault/status.ts';

const H = 3600e3, T = Date.parse('2026-12-28T10:00+05:30');
const terms = { tz: 'Asia/Kolkata', days: 3, missLimit: 1, proof: 'WITNESS' as const, target: 1, confirm: { mine: true, silly: true, nobodyElse: true, notIntimate: true } };
const CHECK = 'c'.repeat(64);
const dir = () => mkdtempSync(join(tmpdir(), 'vault-'));
function started(d: string) { const s = new Store(d); s.send({ type: 'propose', by: 'owner', at: T, terms, seal: { id: 'c1', check: CHECK, file: 'f' } }); s.send({ type: 'accept', by: 'witness', at: T + 1, check: CHECK }); return s; }

test('killing VAULT mid-contract and starting again gives the same state', () => {
  const d = dir(), a = started(d); a.send({ type: 'proof', by: 'owner', at: a.state.days[0].start + H, id: 'x' }); const b = new Store(d); assert.deepEqual(b.state, a.state); b.send({ type: 'quit', by: 'owner', at: b.state.lastAt }); assert.equal(new Store(d).state.phase, 'QUIT');
});
test('refused events never reach the log', () => { const d = dir(), s = started(d), n = readFileSync(join(d, 'log.jsonl'), 'utf8'); assert.ok(s.send({ type: 'review', by: 'witness', at: T, id: 'ghost', ok: true, check: CHECK }).refused); assert.equal(readFileSync(join(d, 'log.jsonl'), 'utf8'), n); });
test('a power cut half way through a write loses only that line, and writing continues', () => {
  const d = dir(), a = started(d); appendFileSync(join(d, 'log.jsonl'), '{"e":{"type":"quit","by":"own'); const b = new Store(d); assert.deepEqual(b.state, a.state); b.send({ type: 'tick', by: 'system', at: T + H }); assert.equal(new Store(d).state.lastAt, T + H);
});
test('an edited history stops the service instead of being believed', () => {
  const d = dir(); started(d); const f = join(d, 'log.jsonl'), txt = readFileSync(f, 'utf8'); writeFileSync(f, txt.replace('"missLimit":1', '"missLimit":3')); assert.throws(() => new Store(d), /history/);
  writeFileSync(f, txt.split('\n').slice(1).join('\n')); assert.throws(() => new Store(d), /history/);
});

test('SPLIT KEY: both shares open the photo, and neither one does alone', async () => {
  const V = newShare(), W = newShare(), zero = new Uint8Array(32), photo = new TextEncoder().encode('a very silly photograph'), box = await lock(V, W, 'c1', photo);
  assert.ok(!Buffer.from(box).includes(Buffer.from(photo))); assert.deepEqual(await unlock(V, W, 'c1', box), photo);
  for (const [v, w, id] of [[V, zero, 'c1'], [zero, W, 'c1'], [V, newShare(), 'c1'], [W, V, 'c1'], [V, W, 'c2']] as const) await assert.rejects(unlock(v, w, id, box));
  const bent = box.slice(); bent[bent.length - 1] ^= 1; await assert.rejects(unlock(V, W, 'c1', bent)); await assert.rejects(unlock(V, W, 'c1', photo)); await assert.rejects(lock(V, new Uint8Array(16), 'c1', photo), /32/);
  assert.notDeepEqual(box, await lock(V, W, 'c1', photo), 'a fresh nonce each time'); assert.deepEqual(fromB64(toB64(W)), W);
});
test('SPLIT KEY: the proof of holding W does not reveal W, and what VAULT keeps does not reveal the proof', async () => {
  const W = newShare(), p = await proofOf(W, 'c1'); assert.notEqual(p, toB64(W)); assert.notEqual(p, await proofOf(W, 'c2')); assert.equal(p, await proofOf(W, 'c1'));
  assert.match(checkOf(p), /^[0-9a-f]{64}$/); assert.notEqual(checkOf(p), checkOf(toB64(W)));
});
test('SPLIT KEY: destroying V is final, is safe to repeat, and never quietly makes a new one', () => {
  const d = dir(), V = createShare(d); assert.equal(V.length, 32); assert.deepEqual(readShare(d), V); assert.deepEqual(createShare(d), V, 'asking twice gives the same share');
  destroyShare(d); destroyShare(d); assert.ok(!existsSync(join(d, 'V'))); assert.throws(() => readShare(d), /destroyed/); assert.throws(() => createShare(d), /destroyed/);
});
test('SPLIT KEY: a restored checkpoint of VAULT, plus the ciphertext, still cannot open the photo without W', async () => {
  const d = dir(), W = newShare(), photo = new TextEncoder().encode('silly'), box = await lock(createShare(d), W, 'c1', photo), checkpoint = dir(); cpSync(d, checkpoint, { recursive: true });
  destroyShare(d); const V = readShare(checkpoint); // the old disk really does bring V back
  await assert.rejects(unlock(V, new Uint8Array(32), 'c1', box)); await assert.rejects(unlock(V, new Uint8Array(Buffer.from(checkOf(await proofOf(W, 'c1')), 'hex')), 'c1', box), 'the hash VAULT keeps is no use either');
  assert.deepEqual(await unlock(V, W, 'c1', box), photo, 'THE LIMIT, stated plainly: W plus an old checkpoint plus the ciphertext does open it');
});

test('ISOLATION: the only service ELF can reach has two reads and no way to change anything', async () => {
  let picture: Picture | null = null; const d = dir(), s = started(d), srv = statusServer(() => statusView(s.state), () => picture); await new Promise<void>(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + (srv.address() as AddressInfo).port, before = JSON.stringify(s.state), log = readFileSync(join(d, 'log.jsonl'), 'utf8');
  try {
    const ok = await fetch(base + '/status'); assert.equal(ok.status, 200); assert.deepEqual(Object.keys(await ok.json() as object).sort(), ['day', 'days', 'daysLeft', 'deadlineAt', 'missLimit', 'misses', 'phase', 'warningEndsAt']);
    for (const p of ['/release', '/reveal', '/upload', '/quit', '/proof', '/review', '/open', '/key', '/log.jsonl', '/../log.jsonl', '/%2e%2e/key', '/status/', '//status', '/STATUS', '/']) for (const method of ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']) { const r = await fetch(base + p, { method, body: method === 'GET' ? undefined : '{"type":"release","by":"owner"}' }); assert.ok([404, 405].includes(r.status), method + ' ' + p + ' gave ' + r.status); }
    for (const method of ['POST', 'PUT', 'DELETE']) assert.equal((await fetch(base + '/status', { method, body: '{}' })).status, 405);
    assert.equal((await fetch(base + '/status?phase=RELEASED', { headers: { 'x-http-method-override': 'POST', authorization: 'Bearer owner' } })).status, 200);
    assert.equal((await fetch(base + '/proof-of-life')).status, 404); picture = { w: 1, h: 1, rgb: 'AAAA' }; assert.deepEqual(await (await fetch(base + '/proof-of-life')).json(), picture);
    assert.equal(JSON.stringify(s.state), before); assert.equal(readFileSync(join(d, 'log.jsonl'), 'utf8'), log);
  } finally { srv.close(); srv.closeAllConnections(); }
});
test('ISOLATION: elf code imports nothing from the vault except types', () => {
  const files = readdirSync('elf', { recursive: true }).map(String).filter(f => f.endsWith('.ts')); assert.ok(files.length); for (const f of files) for (const m of readFileSync(join('elf', f), 'utf8').matchAll(/(import|export|require)[^;]*vault[^;]*;/g)) assert.match(m[0], /^import type /, f);
});
