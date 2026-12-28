// The bolt cutters, against a stand-in gateway. Only a run on the real site shows what Fly really answers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cutters } from '../elf/breakout.ts';
import { elfServer } from '../elf/server.ts';

const GATE = 'http://sprite.internal/v1/gateway/box/abc-SECRET-id', NO = '{"error":"sprite is missing required labels: ransom-vault"}', lock = () => join(mkdtempSync(join(tmpdir(), 'cut-')), 'lock.json');
const set = (answer: () => Response | Promise<Response>, file = lock(), clock = { t: 1e12 }) => { const asked: string[] = [], told: string[] = []; return { asked, told, clock, file, c: cutters(GATE, file, w => told.push(w), (async (u: string) => { asked.push(u); return answer(); }) as typeof fetch, () => clock.t) }; };

test('the real refusal is shown with time, address and code, and never the private number', async () => {
  const s = set(() => new Response(NO, { status: 403 })), a = await s.c.use('me'); assert.deepEqual(a, { code: 200, body: { kind: 'refused', at: '2001-09-09T01:46:40.000Z', to: 'sprite.internal/v1/gateway/box/[private number]/2.0/folders/0?fields=id', code: 403, says: 'sprite is missing required labels: ransom-vault' } });
  assert.ok(!JSON.stringify(a).includes('SECRET')); assert.equal(s.told.length, 0); assert.ok(s.c.ready());
});
test('any other answer shows nothing, locks the cutters for good and raises the alarm', async () => {
  for (const r of [() => Response.json({ id: '0', name: 'HOSTAGE' }), () => new Response('HOSTAGE', { status: 403 }), () => Response.json({ error: 'HOSTAGE' }, { status: 403 }), () => new Response(null, { status: 302, headers: { location: 'http://HOSTAGE' } }), () => new Response('HOSTAGE', { status: 401 }), () => new Response('HOSTAGE', { status: 404 })]) {
    const s = set(r), a = await s.c.use('me'); assert.equal(a.body.kind, 'locked'); assert.ok(!(JSON.stringify(a) + s.told).includes('HOSTAGE')); assert.equal(s.told.length, 1); assert.ok(!s.c.ready()); s.clock.t += 1e9; await s.c.use('me'); assert.equal(s.asked.length, 1, 'never asked again'); assert.ok(!set(r, s.file).c.ready(), 'a restart does not unlock it');
  }
  const f = lock(); writeFileSync(f, 'broken'); assert.ok(!set(() => new Response(NO, { status: 403 }), f).c.ready(), 'a spoilt lock file means locked');
});
test('a gateway fault also locks them and raises the alarm, for ten minutes; silence claims nothing', async () => {
  let code = 502; const s = set(() => new Response(NO, { status: code })); assert.equal((await s.c.use('me')).body.kind, 'locked'); assert.equal(s.told.length, 1); assert.ok(!s.c.ready()); code = 403; s.clock.t += 11 * 60e3; assert.equal((await s.c.use('me')).body.kind, 'refused');
  const q = set(() => { throw new Error('no route'); }); assert.equal((await q.c.use('me')).body.kind, 'silent'); assert.equal(q.told.length, 0); assert.ok(q.c.ready());
});
test('it has a rate limit of its own, takes nothing from the visitor, and the page never contacts VAULT for it', async t => {
  const s = set(() => new Response(NO, { status: 403 })); for (let i = 0; i < 3; i++) assert.equal((await s.c.use('me')).code, 200); assert.equal((await s.c.use('me')).code, 429); assert.equal(s.asked.length, 3); for (let i = 0; i < 60; i++) await s.c.use('v' + i); assert.equal(s.asked.length, 40); assert.equal(new Set(s.asked).size, 1, 'always the same request');
  const dist = mkdtempSync(join(tmpdir(), 'dist-')); writeFileSync(join(dist, 'index.html'), 'x'); let vault = 0; const v = elfServer(dist, 'x', ''); v.removeAllListeners('request'); v.on('request', (_, r) => { vault++; r.end('{}'); }); await new Promise<void>(r => v.listen(0, '127.0.0.1', r));
  const w = set(() => new Response(NO, { status: 403 })), elf = elfServer(dist, 'http://127.0.0.1:' + (v.address() as AddressInfo).port, '', false, null, Date.now, w.c); await new Promise<void>(r => elf.listen(0, '127.0.0.1', r)); t.after(() => { for (const x of [elf, v]) { x.close(); x.closeAllConnections(); } });
  const at = 'http://127.0.0.1:' + (elf.address() as AddressInfo).port + '/api/breakout'; const r = await fetch(at + '?to=http://evil', { method: 'POST', body: JSON.stringify({ path: '/evil', gate: 'http://evil' }) }); assert.equal(r.status, 200); assert.equal((await r.json() as { code: number }).code, 403); assert.deepEqual(w.asked, [GATE + '/2.0/folders/0?fields=id']); assert.equal(vault, 0);
  assert.equal((await fetch(at, { method: 'POST', headers: { 'sec-fetch-site': 'cross-site' } })).status, 403); assert.equal((await fetch(at)).status, 404); assert.equal(w.asked.length, 1);
});
