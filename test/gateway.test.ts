// The gateway adapters against a stand-in gateway. This shows our side is right, not that Box agrees: only a live run can show that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { box, github } from '../vault/gateway.ts';

const reply = (v: unknown, status = 200) => new Response(v instanceof Uint8Array ? Uint8Array.from(v) : JSON.stringify(v), { status });
function gateway(connections: object[], answer: (path: string, init: RequestInit) => Response) { const seen: { url: string; init: RequestInit }[] = []; const ask = (async (url: string, init: RequestInit = {}) => { seen.push({ url, init }); return url.endsWith('/gateway/list') ? reply({ connections, restricted: [{ provider: 'box' }] }) : answer(url.replace(/^http:\/\/g\/\w+/, ''), init); }) as unknown as typeof fetch; return { ask, seen }; }
const LINKS = [{ provider: 'box', gateway_base_url: 'http://g/box' }, { provider: 'github', gateway_base_url: 'http://g/github' }];

test('a restricted or missing connector is an error, never a quiet success', async () => { const { ask } = gateway([], () => reply({})); await assert.rejects(box('0', ask).put('a', new Uint8Array(3)), /no box connector/); await assert.rejects(box('0', ask).has('a'), /no box/); await assert.rejects(github(ask)('a/b', 0, 1), /no github/); });
test('Box: refusals and nonsense throw, and no request carries a credential', async () => {
  for (const status of [401, 403, 404, 429, 503]) { const { ask } = gateway(LINKS, () => reply({}, status)); await assert.rejects(box('0', ask).get('1'), new RegExp('box ' + status)); await assert.rejects(box('0', ask).has('x')); }
  const { ask, seen } = gateway(LINKS, p => p.includes('/items') ? reply({ entries: [{ name: 'c1.ended' }], total_count: 1 }) : p.endsWith('/9/content') ? reply(new Uint8Array([1, 2])) : reply({ entries: [{ id: '9' }] })), b = box('7', ask); assert.equal(await b.put('c1.sealed', new Uint8Array([1, 2])), '9'); assert.deepEqual(await b.get('9'), new Uint8Array([1, 2])); assert.ok(await b.has('c1.ended')); assert.ok(!await b.has('c2.ended'));
  for (const s of seen) assert.ok(!new Headers(s.init.headers).has('authorization')); await assert.rejects(box('7', gateway(LINKS, () => reply({ message: 'hm' })).ask).has('x'), /no list/);
});
test('GitHub: asks for exactly one local day', async () => { const { ask, seen } = gateway(LINKS, () => reply([{ sha: 'abc' }])); assert.deepEqual(await github(ask)('me/repo', Date.parse('2026-12-28T18:30Z'), Date.parse('2026-12-29T18:30Z')), ['abc']); assert.equal(seen.at(-1)!.url, 'http://g/github/repos/me/repo/commits?per_page=100&since=2026-12-28T18:30:00.000Z&until=2026-12-29T18:29:59.000Z'); });
