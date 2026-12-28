// The Box adapter against a stand-in gateway. This shows our side is right, not that Box agrees: only a live run can show that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { box, github } from '../vault/gateway.ts';

const reply = (v: unknown, status = 200) => new Response(v instanceof Uint8Array ? Uint8Array.from(v) : JSON.stringify(v), { status });
function gateway(connections: object[], answer: (path: string, init: RequestInit) => Response) { const seen: { url: string; init: RequestInit }[] = []; const ask = (async (url: string, init: RequestInit = {}) => { seen.push({ url, init }); return url.endsWith('/gateway/list') ? reply({ connections, restricted: [{ provider: 'box' }] }) : answer(url.replace(/^http:\/\/g\/\w+/, ''), init); }) as unknown as typeof fetch; return { ask, seen }; }
const LINKS = [{ provider: 'box', gateway_base_url: 'http://g/box' }];

test('a restricted or missing connector is an error, never a quiet success', async () => { const b = box('elf', gateway([], () => reply({})).ask); await assert.rejects(b.put('a', new Uint8Array(3)), /no box connector/); await assert.rejects(b.list('a'), /no box/); });
test('Box: refusals and nonsense throw, the folder is made once, and no request carries a credential', async () => {
  for (const status of [401, 403, 404, 409, 429, 503]) { const { ask } = gateway(LINKS, () => reply({}, status)); await assert.rejects(box('elf', ask).get('1'), new RegExp('box ' + status)); await assert.rejects(box('elf', ask).list('x')); }
  const { ask, seen } = gateway(LINKS, (p, init) => p.startsWith('/2.0/folders/0/items') ? reply({ entries: [{ type: 'file', name: 'elf', id: '1' }], total_count: 1 }) : p === '/2.0/folders' && init.method === 'POST' ? reply({ id: '7' }, 201) : p.startsWith('/2.0/folders/7/items') ? reply({ entries: p.endsWith('offset=0') ? [{ type: 'file', name: 'c1.a', id: '11' }] : [{ type: 'file', name: 'c2.a', id: '12' }, { type: 'folder', name: 'c1.b', id: '13' }], total_count: 3 }) : p.endsWith('/9/content') ? reply(new Uint8Array([1, 2])) : reply({ entries: [{ id: '9' }] })), b = box('elf', ask);
  assert.equal(await b.put('c1.sealed', new Uint8Array([1, 2])), '9'); assert.deepEqual(await b.get('9'), new Uint8Array([1, 2])); assert.deepEqual(await b.list('c1.'), [{ name: 'c1.a', id: '11' }]); assert.deepEqual((await b.list('')).length, 2, 'every page is read'); assert.equal(seen.filter(x => x.url === 'http://g/box/2.0/folders').length, 1);
  for (const x of seen) assert.ok(!new Headers(x.init.headers).has('authorization')); await assert.rejects(box('elf', gateway(LINKS, () => reply({ message: 'hm' })).ask).list('x'), /no list/);
});
test('GitHub: one local day of one public repo, no login, and anything unexpected throws', async () => {
  const seen: string[] = [], ask = (async (url: string, init: RequestInit) => { seen.push(url); assert.ok(!new Headers(init.headers).has('authorization')); return reply([{ sha: 'abc' }]); }) as unknown as typeof fetch; assert.deepEqual(await github(ask)('me/repo', Date.parse('2026-12-28T18:30Z'), Date.parse('2026-12-29T18:30Z')), ['abc']); assert.deepEqual(seen, ['https://api.github.com/repos/me/repo/commits?per_page=100&since=2026-12-28T18:30:00.000Z&until=2026-12-29T18:29:59.000Z']);
  for (const [v, code] of [[{}, 403], [{}, 404], [{}, 429], [{ message: 'hm' }, 200]] as const) await assert.rejects(github((async () => reply(v, code)) as unknown as typeof fetch)('a/b', 0, 1), /github/);
});
