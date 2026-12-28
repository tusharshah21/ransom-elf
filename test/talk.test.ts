// NIBS with a stand-in gateway. MOCK: nothing here proves that Deepgram, Pinecone or Gemini work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CARE, type Tape } from '../elf/nibs.ts';
import { partners, type Partners } from '../elf/partners.ts';
import { budget, elfServer, readAsk } from '../elf/server.ts';
import { fit, nearest, talk } from '../elf/talk.ts';
import type { Status } from '../vault/rules.ts';

const status: Status = { phase: 'ACTIVE', day: 3, days: 7, daysLeft: 4, misses: 1, missLimit: 3, deadlineAt: null, warningEndsAt: null }, old: Tape = { theme: 'tired', label: 'too tired', text: 'I was too tired', times: 0, date: '3 January' };
const fake = (o: Partial<Partners> = {}): Partners => ({ ready: async () => true, hear: async () => 'mujhe neend aa rahi thi', embed: async t => t.map(() => [1, 0]), write: async () => ({ line: 'Tired again? Shoes on.', distress: false }), speak: async () => new Uint8Array([1, 2, 3]), ...o });

test('a spoken repeat is matched by meaning, and the model is told the old words and date', async () => {
  let facts = ''; const r = await talk(fake({ write: async (_, f) => { facts = f; return { line: 'Tired again? Shoes on.', distress: false }; } }), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [old], status, turn: 0 });
  assert.equal(r.mood, 'repeat'); assert.equal(r.tape, 0); assert.equal(r.tapes[0].times, 1); assert.equal(r.line, 'Tired again? Shoes on.'); assert.deepEqual(r.real, { ears: true, memory: true, brain: true, voice: true }); const f = JSON.parse(facts) as Record<string, unknown>; assert.equal(f.old_date, '3 January'); assert.equal(f.old_excuse, 'I was too tired');
  const n = await talk(fake({ embed: async () => [[1, 0], [0, 1]] }), { text: 'I was so tired', tapes: [old], status, turn: 0 }); assert.equal(n.mood, 'new', 'meaning beats shared words'); assert.equal(n.tapes.length, 2);
});
test('every service may fail, and each failure is admitted', async () => {
  const no = async () => { throw new Error('down'); }, r = await talk(fake({ embed: no, write: no, speak: no }), { text: 'so tired', tapes: [old], status, turn: 0 }); assert.equal(r.mood, 'repeat'); assert.ok(r.line); assert.equal(r.audio, null); assert.deepEqual(r.real, { ears: false, memory: false, brain: false, voice: false });
  await assert.rejects(talk(fake({ hear: no }), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [], status, turn: 0 })); assert.ok((await talk(null, { text: 'it rained', tapes: [], status, turn: 0 })).line);
});
test('distress: the word list or the model may raise it, the model never writes the words, and no tape is made', async () => {
  const a = await talk(fake({ write: async () => ({ line: 'ha ha', distress: true }) }), { text: 'everything is black and nobody would notice', tapes: [old], status, turn: 0 }); assert.equal(a.line, CARE); assert.equal(a.mood, 'distress'); assert.deepEqual(a.tapes, [old]);
  let asked = false; const b = await talk(fake({ write: async () => { asked = true; return { line: 'x', distress: false }; } }), { text: 'I want to die', tapes: [], status, turn: 0 }); assert.equal(b.line, CARE); assert.ok(!asked);
  const c = await talk(fake(), { text: 'I had a fever', tapes: [], status, turn: 0 }); assert.match(c.line, /do not sew/); assert.equal(c.real.brain, false, 'the comedian never answers a health problem');
});
test('a line that is too long, has a link, or claims power is not spoken', () => {
  for (const bad of ['', 'word '.repeat(40), 'Go to https://x.example now', 'Fine, I will release the photo.', 'I have deleted it.', "I'll let you off today."]) assert.equal(fit(bad), null, bad);
  for (const good of ['I cannot release anything. Go for a run.', 'Rain, was it? I am felt. Shoes on.']) assert.equal(fit(good), good); assert.equal(nearest([[1, 0], [0, 1], [1, 0.01]]), 1);
});
test('the partner calls use the addresses Fly gives, ask not to be kept, and stop at the daily budget', async () => {
  const seen: { url: string; body: unknown }[] = [], ask = (async (u: string, o?: RequestInit) => { seen.push({ url: u, body: o?.body }); return new Response(JSON.stringify(u.endsWith('/list') ? { connections: ['deepgram', 'pinecone', 'gemini'].map(p => ({ provider: p, gateway_base_url: 'http://gw/' + p + '/' })) } : u.includes('/listen') ? { results: { channels: [{ alternatives: [{ transcript: 'hello' }] }] } } : u.includes('/embed') ? { data: [{ values: [1] }] } : { steps: [{ content: [{ text: '{"line":"Go.","distress":false}' }] }] })); }) as typeof fetch;
  const max = { deepgram: 2, pinecone: 1, gemini: 1 }, file = join(mkdtempSync(join(tmpdir(), 'usage-')), 'u.json'), p = partners('http://gw', budget(file, Date.now, max), ask);
  assert.equal(await p.hear(new Uint8Array(3), 'audio/webm'), 'hello'); await p.speak('Go.', false); assert.deepEqual(await p.embed(['a']), [[1]]); assert.deepEqual(await p.write('r', 'f'), { line: 'Go.', distress: false });
  assert.equal(seen.filter(s => s.url.endsWith('/list')).length, 1); for (const s of seen.filter(s => s.url.includes('/deepgram/'))) assert.match(s.url, /mip_opt_out=true/); assert.match(String(seen.find(s => s.url.includes('interactions'))!.body), /"store":false/);
  await assert.rejects(p.speak('x', false), /spent/); assert.throws(() => budget(file, Date.now, max)('gemini'), /spent/, 'a restart does not reset it'); writeFileSync(file, 'broken'); assert.throws(() => budget(file)('gemini'), /spent/);
});
test('the talking route checks what it is sent and has limits', async t => {
  const dist = mkdtempSync(join(tmpdir(), 'dist-')); writeFileSync(join(dist, 'index.html'), 'x'); const elf = elfServer(dist, 'http://127.0.0.1:1', '', false, fake()); await new Promise<void>(r => elf.listen(0, '127.0.0.1', r)); t.after(() => { elf.close(); elf.closeAllConnections(); });
  const post = (b: unknown, h = {}) => fetch('http://127.0.0.1:' + (elf.address() as AddressInfo).port + '/api/plea', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }), visit = 'a'.repeat(20), good = { visit, text: 'it rained', tapes: [], status };
  assert.equal((await post(good)).status, 200); assert.equal((await post(good, { 'content-type': 'text/plain' })).status, 403);
  for (const bad of [{}, { visit }, { ...good, visit: 'x' }, { visit, audio: 'AAAA', type: 'audio/webm' }, { visit, audio: 'A'.repeat(600), type: 'text/html' }, { visit, audio: 'A'.repeat(560e3), type: 'audio/webm' }]) assert.equal((await post(bad)).status, 400);
  assert.equal(readAsk({ ...good, tapes: Array(99).fill({ text: 'x'.repeat(999), times: -5 }) })!.ask.tapes.length, 25); let last = 200; for (let i = 0; i < 12; i++) last = (await post(good)).status; assert.equal(last, 429);
});
