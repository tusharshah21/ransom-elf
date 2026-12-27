import test from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { Store } from '../vault/store.ts';
import { destroyKey, open, seal } from '../vault/seal.ts';
import { statusServer } from '../vault/status.ts';

const H = 3600e3, T = Date.parse('2026-12-28T10:00+05:30');
const terms = { tz: 'Asia/Kolkata', days: 3, missLimit: 1, proof: 'WITNESS' as const, target: 1, confirm: { mine: true, silly: true, nobodyElse: true, notIntimate: true } };
const dir = () => mkdtempSync(join(tmpdir(), 'vault-'));
function started(d: string) { const s = new Store(d); s.send({ type: 'propose', by: 'owner', at: T, terms }); s.send({ type: 'accept', by: 'witness', at: T + 1 }); return s; }

test('killing VAULT mid-contract and starting again gives the same state', () => {
  const d = dir(), a = started(d); a.send({ type: 'proof', by: 'owner', at: a.state.days[0].start + H, id: 'x' }); const b = new Store(d); assert.deepEqual(b.state, a.state); b.send({ type: 'quit', by: 'owner', at: b.state.lastAt }); assert.equal(new Store(d).state.phase, 'QUIT');
});
test('refused events never reach the log', () => { const d = dir(), s = started(d), n = readFileSync(join(d, 'log.jsonl'), 'utf8'); assert.ok(s.send({ type: 'review', by: 'witness', at: T, id: 'ghost', ok: true }).refused); assert.equal(readFileSync(join(d, 'log.jsonl'), 'utf8'), n); });
test('a power cut half way through a write loses only that line, and writing continues', () => {
  const d = dir(), a = started(d); appendFileSync(join(d, 'log.jsonl'), '{"e":{"type":"quit","by":"own'); const b = new Store(d); assert.deepEqual(b.state, a.state); b.send({ type: 'tick', by: 'system', at: T + H }); assert.equal(new Store(d).state.lastAt, T + H);
});
test('an edited history stops the service instead of being believed', () => {
  const d = dir(); started(d); const f = join(d, 'log.jsonl'), txt = readFileSync(f, 'utf8'); writeFileSync(f, txt.replace('"missLimit":1', '"missLimit":3')); assert.throws(() => new Store(d), /history/);
  writeFileSync(f, txt.split('\n').slice(1).join('\n')); assert.throws(() => new Store(d), /history/);
});

test('the hostage is unreadable without the key, and QUIT makes that permanent', () => {
  const d = dir(), photo = Buffer.from('a very silly photograph'), box = seal(d, photo); assert.ok(!box.includes(photo)); assert.deepEqual(open(d, box), photo);
  const bent = Buffer.from(box); bent[bent.length - 1] ^= 1; assert.throws(() => open(d, bent));
  destroyKey(d); assert.ok(!existsSync(join(d, 'key'))); assert.throws(() => open(d, box), /destroyed/); destroyKey(d); assert.throws(() => open(d, box), /destroyed/, 'and it must not quietly make a new one');
  assert.throws(() => seal(d, photo), /destroyed/);
});

test('ISOLATION: the only service ELF can reach has two reads and no way to change anything', async () => {
  const d = dir(), s = started(d), srv = statusServer(() => s.state); await new Promise<void>(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + (srv.address() as AddressInfo).port, before = JSON.stringify(s.state), log = readFileSync(join(d, 'log.jsonl'), 'utf8');
  try {
    const ok = await fetch(base + '/status'); assert.equal(ok.status, 200); assert.deepEqual(Object.keys(await ok.json() as object).sort(), ['day', 'days', 'daysLeft', 'deadlineAt', 'missLimit', 'misses', 'phase', 'warningEndsAt']);
    for (const p of ['/release', '/reveal', '/upload', '/quit', '/proof', '/review', '/open', '/key', '/log.jsonl', '/../log.jsonl', '/%2e%2e/key', '/status/', '//status', '/STATUS', '/']) for (const method of ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']) { const r = await fetch(base + p, { method, body: method === 'GET' ? undefined : '{"type":"release","by":"owner"}' }); assert.ok([404, 405].includes(r.status), method + ' ' + p + ' gave ' + r.status); }
    for (const method of ['POST', 'PUT', 'DELETE']) assert.equal((await fetch(base + '/status', { method, body: '{}' })).status, 405);
    assert.equal((await fetch(base + '/status?phase=RELEASED', { headers: { 'x-http-method-override': 'POST', authorization: 'Bearer owner' } })).status, 200);
    assert.equal((await fetch(base + '/proof-of-life')).status, 501);
    assert.equal(JSON.stringify(s.state), before); assert.equal(readFileSync(join(d, 'log.jsonl'), 'utf8'), log);
  } finally { srv.close(); srv.closeAllConnections(); }
});
test('ISOLATION: elf code imports nothing from the vault except types', () => {
  const files = readdirSync('elf', { recursive: true }).map(String).filter(f => f.endsWith('.ts')); assert.ok(files.length); for (const f of files) for (const m of readFileSync(join('elf', f), 'utf8').matchAll(/(import|export|require)[^;]*vault[^;]*;/g)) assert.match(m[0], /^import type /, f);
});
