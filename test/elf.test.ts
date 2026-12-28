// ELF's server: read only, forgiving of a sleeping VAULT, and never a way through to anything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { createServer } from 'node:http';
import { elfServer, reader } from '../elf/server.ts';

test('a sleeping VAULT is asked again, and a good answer is kept for a minute', async () => {
  let n = 0, t = 0; const ask = (async () => { n++; if (n < 3) throw new Error('waking'); return new Response('{"phase":"ACTIVE"}'); }) as typeof fetch, read = reader('http://v', ask, () => t, 3, 1);
  assert.deepEqual(await read('/status'), { phase: 'ACTIVE' }); assert.equal(n, 3); await read('/status'); assert.equal(n, 3); t = 60e3; await read('/status'); assert.equal(n, 4);
  let m = 0; const dead = reader('http://v', (async () => { m++; throw new Error('down'); }) as typeof fetch, () => 0, 3, 1); await assert.rejects(dead('/status')); await assert.rejects(dead('/status')); assert.equal(m, 6, 'a failure is not kept');
});
test('ELF only ever asks VAULT two questions, and only with GET', async t => {
  const asked: string[] = [], vault = createServer((q, r) => { asked.push(q.method + ' ' + q.url); r.end(q.url === '/status' ? '{"phase":"NONE"}' : 'null'); }), dist = mkdtempSync(join(tmpdir(), 'dist-')); writeFileSync(join(dist, 'index.html'), '<p>room</p>');
  await new Promise<void>(r => vault.listen(0, '127.0.0.1', r)); const elf = elfServer(dist, 'http://127.0.0.1:' + (vault.address() as AddressInfo).port, 'https://owner.example/'); await new Promise<void>(r => elf.listen(0, '127.0.0.1', r)); t.after(() => { for (const s of [vault, elf]) { s.close(); s.closeAllConnections(); } }); const base = 'http://127.0.0.1:' + (elf.address() as AddressInfo).port;
  assert.deepEqual(await (await fetch(base + '/api/live')).json(), { owner: 'https://owner.example/', status: { phase: 'NONE' }, picture: null });
  for (const p of ['/api/live', '/', '/quit', '/api/owner/quit']) for (const method of ['POST', 'PUT', 'DELETE']) assert.equal((await fetch(base + p, { method })).status, 405); for (const p of ['/release', '/api/status', '/../package.json', '/%2e%2e/package.json', '/api/live/../../quit', '/owner']) assert.equal((await fetch(base + p)).status, 404, p);
  assert.deepEqual([...new Set(asked)].sort(), ['GET /proof-of-life', 'GET /status']);
});
