// NIBS with a stand-in gateway. MOCK: nothing here proves that Deepgram, Pinecone or Gemini work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CARE, type Tape } from '../elf/nibs.ts';
import { BRAINS, partners, type Partners } from '../elf/partners.ts';
import { budget, elfServer, readAsk } from '../elf/server.ts';
import { memory, type Memory } from '../elf/memory.ts';
import { demand, KEY, PROMISES, SET } from '../elf/phrases.ts';
import { fit, nearest, talk as turnOf, type Ask, type News } from '../elf/talk.ts';
import type { Status } from '../vault/rules.ts';

const status: Status = { phase: 'ACTIVE', day: 3, days: 7, daysLeft: 4, misses: 1, missLimit: 3, deadlineAt: null, warningEndsAt: null }, old: Tape = { theme: 'tired', label: 'too tired', text: 'I was too tired', times: 0, date: '3 January' };
const nothing = (o: Partial<Memory> = {}): Memory => ({ file: true, type: async () => null, find: async () => null, keep: async () => {}, forget: async () => {}, ...o }), talk = (p: Partners | null, a: Pick<Ask, 'tapes' | 'status'> & Partial<Ask>) => turnOf(p, { turn: 1, visit: 'v'.repeat(20), live: false, date: '5 January', ...a });
const fake = (o: Partial<Partners> = {}): Partners => ({ memory: nothing(), ready: async () => true, hear: async () => 'mujhe neend aa rahi thi', embed: async t => t.map(() => [1, 0]), write: async () => ({ line: 'Tired again? Shoes on.', distress: false }), speak: parts => parts.map(async () => new Uint8Array([1, 2, 3])), ...o });
const NO_KEY = KEY.join(' ');

test('a spoken repeat is matched by meaning, and the model is told the old words', async () => {
  let facts = ''; const r = await talk(fake({ write: async (_, f) => { facts = f; return { line: 'Tired again? Shoes on.', distress: false }; } }), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [old], status, turn: 0 });
  assert.equal(r.mood, 'repeat'); assert.equal(r.tape, 0); assert.equal(r.tapes[0].times, 1); assert.equal(r.line, 'Tired again? Shoes on.'); assert.deepEqual(r.real, { ears: true, memory: true, brain: true, voice: true }); const f = JSON.parse(facts) as Record<string, unknown>; assert.equal(f.old_excuse, 'I was too tired');
  const n = await talk(fake({ embed: async () => [[1, 0], [0, 1]] }), { text: 'I was so tired', tapes: [old], status, turn: 0 }); assert.equal(n.mood, 'new', 'meaning beats shared words'); assert.equal(n.tapes.length, 2);
});
test('every service may fail, and each failure is admitted', async () => {
  const no = async () => { throw new Error('down'); }, r = await talk(fake({ embed: no, write: no, speak: p => p.map(no) }), { text: 'so tired', tapes: [old], status, turn: 0 }); assert.equal(r.mood, 'repeat'); assert.ok(r.line); assert.deepEqual(r.real, { ears: false, memory: false, brain: false, voice: false });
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
test('the partner calls use the addresses Fly gives, keep sound out of training, and stop at the daily budget', async () => {
  const seen: { url: string; body: unknown }[] = [], ask = (async (u: string, o?: RequestInit) => { seen.push({ url: u, body: o?.body }); return new Response(JSON.stringify(u.endsWith('/list') ? { connections: ['deepgram', 'pinecone', 'gemini'].map(p => ({ provider: p, gateway_base_url: 'http://gw/' + p + '/' })) } : u.includes('/listen') ? { results: { channels: [{ alternatives: [{ transcript: 'hello' }] }] } } : u.includes('/embed') ? { data: [{ values: [1] }] } : { candidates: [{ content: { parts: [{ text: '{"line":"Go.","distress":false}' }] } }] })); }) as typeof fetch;
  const max = { deepgram: 2, pinecone: 1, gemini: 1 }, file = join(mkdtempSync(join(tmpdir(), 'usage-')), 'u.json'), p = partners('http://gw', budget(file, Date.now, max), ask);
  assert.equal(await p.hear(new Uint8Array(3), 'audio/webm'), 'hello'); await Promise.all(p.speak(['Go.'], false)); assert.deepEqual(await p.embed(['a']), [[1]]); assert.deepEqual(await p.write('r', 'f'), { line: 'Go.', distress: false });
  assert.equal(seen.filter(s => s.url.endsWith('/list')).length, 1); for (const s of seen.filter(s => s.url.includes('/deepgram/'))) assert.match(s.url, /mip_opt_out=true/); assert.ok(seen.some(s => s.url.endsWith(':generateContent')));
  await assert.rejects(p.speak(['x'], false)[0], /spent/); assert.throws(() => budget(file, Date.now, max)('gemini'), /spent/, 'a restart does not reset it'); writeFileSync(file, 'broken'); assert.throws(() => budget(file)('gemini'), /spent/);
});
test('the talking route checks what it is sent and has limits', async t => {
  const dist = mkdtempSync(join(tmpdir(), 'dist-')); writeFileSync(join(dist, 'index.html'), 'x'); const elf = elfServer(dist, 'http://127.0.0.1:1', '', false, fake()); await new Promise<void>(r => elf.listen(0, '127.0.0.1', r)); t.after(() => { elf.close(); elf.closeAllConnections(); });
  const post = (b: unknown, h = {}) => fetch('http://127.0.0.1:' + (elf.address() as AddressInfo).port + '/api/plea', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }), visit = 'a'.repeat(20), good = { visit, text: 'it rained', tapes: [], status };
  assert.equal((await post(good)).status, 200); assert.equal((await post(good, { 'content-type': 'text/plain' })).status, 403);
  for (const bad of [{}, { visit }, { ...good, visit: 'x' }, { visit, audio: 'AAAA', type: 'audio/webm' }, { visit, audio: 'A'.repeat(600), type: 'text/html' }, { visit, audio: 'A'.repeat(560e3), type: 'audio/webm' }]) assert.equal((await post(bad)).status, 400);
  for (const v of [{}, { visit: '../x' }]) assert.equal((await fetch('http://127.0.0.1:' + (elf.address() as AddressInfo).port + '/api/bye', { method: 'POST', body: JSON.stringify(v) })).status, 400);
  assert.equal(readAsk({ ...good, tapes: Array(99).fill({ text: 'x'.repeat(999), times: -5 }) })!.ask.tapes.length, 25); let last = 200; for (let i = 0; i < 12; i++) last = (await post(good)).status; assert.equal(last, 429);
});
test('the archive names the type of excuse, and everybody hears early that he has no key', async () => {
  const p = (write?: Partners['write']) => fake({ embed: async t => t.map((_, i) => [i ? 0 : 1, i ? 1 : 0]), memory: nothing({ type: async () => ({ number: 5, name: 'The Dog Did It' }) }), ...(write ? { write } : {}) }); let facts = '';
  const a = await talk(p(async (_, f) => { facts = f; return { line: 'Shoes on.', distress: false }; }), { text: 'the dog did it', tapes: [], status, turn: 0 }); assert.ok(!/number|Did It/.test(facts), 'the number comes from the archive, never from the model'); assert.equal(a.line, 'Ah. A classic Number 5. Shoes on. ' + demand('any', 0) + ' ' + NO_KEY);
  const b = await talk(p(async () => { throw new Error('down'); }), { text: 'the dog did it', tapes: [], status }); assert.match(b.line, /^Ah\. A classic Number 5\. /); const c = await talk(p(async () => ({ line: 'Ah, a felt alibi.', distress: false })), { text: 'the dog did it', tapes: [], status }); assert.match(c.line, /^Ah\. A classic Number 5\. A felt alibi\. /); assert.ok(!b.line.includes('key'));
});
test('the visitor file: words and time only, matched after a reload, and never written for distress', async () => {
  const kept: unknown[][] = []; const m = nothing({ keep: async (...a) => { kept.push(a); }, find: async () => ({ text: 'I was too tired', date: '3 January' }) });
  const r = await talk(fake({ embed: async () => [[1, 0]], memory: m }), { text: 'so sleepy', tapes: [], status }); assert.equal(r.mood, 'repeat'); assert.equal(r.tapes[0].text, 'I was too tired'); assert.equal(r.tapes[0].date, '3 January'); assert.equal(kept.length, 0, 'a repeat is not filed again');
  const n = nothing({ keep: async (...a) => { kept.push(a); } }); await talk(fake({ embed: async () => [[1, 0]], memory: n }), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [], status, live: true }); assert.deepEqual(kept, [['v'.repeat(20), true, [1, 0], 'mujhe neend aa rahi thi', '5 January']]);
  await talk(fake({ memory: n }), { text: 'I want to die', tapes: [], status }); await talk(fake({ memory: n }), { text: 'I had a fever', tapes: [], status }); assert.equal(kept.length, 1);
  await talk(fake({ embed: async () => [[1, 0]], memory: n, write: async () => ({ line: '', distress: true }) }), { text: 'nobody would notice if I was gone', tapes: [], status }); assert.equal(kept.length, 1, 'distress seen only by the model is not filed either');
});
test('the file is off until deleting is proved, and every delete is narrow', async () => {
  const sent: [string, Record<string, unknown>][] = [], call = async (_: string, path: string, body: string) => { sent.push([path, JSON.parse(body) as Record<string, unknown>]); return new Response('{}'); };
  const off = memory(call, false, () => 1e9); await off.keep('v', false, [1], 'x', 'd'); assert.equal(await off.find('v', [1]), null); await off.forget('old'); assert.equal(sent.length, 0);
  const on = memory(call, true, () => 1e9); await on.forget({ visit: 'me' }); await on.forget('ended contract'); await on.forget('old'); for (const [path, b] of sent) { assert.match(path, /^\/indexes\/ransom-elf\/vectors\/delete$/); assert.equal(b.namespace, 'visitors', 'never the archive'); assert.ok(b.filter && !b.deleteAll); } assert.match(JSON.stringify(sent[2][1]), /"real":\{"\$eq":false\}/, 'the sweep spares a real contract');
});
test('his sentences are asked for side by side, set phrases come from a recording, and a busy or slow model has a stand-in', async () => {
  const said: string[] = [], asked: string[] = []; let busy: (m: string) => Promise<boolean> = async () => false; const fake = (async (url: string, o?: { body?: string }) => { if (url.endsWith('/list')) return Response.json({ connections: [{ provider: 'deepgram', gateway_base_url: 'http://d' }, { provider: 'gemini', gateway_base_url: 'http://g' }] }); if (url.startsWith('http://g')) { asked.push(url); return await busy(url) ? new Response('', { status: 503 }) : Response.json({ candidates: [{ content: { parts: [{ text: '{"line":"Go.","distress":false}' }] } }] }); } said.push(JSON.parse(o!.body!).text as string); return new Response('live'); }) as unknown as typeof fetch;
  const p = partners('http://x', () => {}, fake, Date.now, false, new Map([[KEY[0], new Uint8Array([7])]])), out = await Promise.all(p.speak(['Your dog has a better alibi.', KEY[0]], false)); assert.deepEqual(said, ['Your dog has a better alibi.']); assert.deepEqual([...out[1]], [7]);
  assert.equal((await p.write('', '')).line, 'Go.'); assert.equal(asked.length, 1, 'a quick answer costs one call');
  busy = async u => u.includes(BRAINS[0]); assert.equal((await p.write('', '')).line, 'Go.'); assert.equal(asked.length, 3); busy = async u => { if (u.includes(BRAINS[0])) await new Promise(r => setTimeout(r, 1500)); return false; }; const t = performance.now(); await p.write('', ''); assert.ok(performance.now() - t < 1400, 'a slow one is overtaken');
  busy = async () => true; await assert.rejects(p.write('', ''));
});
test('the page hears what was said, then the words, then his voice in order; the demand is always from our list', async () => {
  const news: News[] = []; await turnOf(fake({ hear: async () => 'it rained', write: async () => ({ line: 'Rain? How original. Even the cloud is bored.', distress: false }), embed: async t => t.map((_, i) => [i ? 0 : 1, i ? 1 : 0]), speak: p => p.map((s, i) => new Promise(r => setTimeout(() => r(new TextEncoder().encode(s)), 30 - i * 10))) }), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [], status, turn: 1, visit: 'v'.repeat(20), live: false, date: 'x', promise: 'run' }, n => news.push(n));
  assert.ok('heard' in news[0] && news[0].heard === 'it rained'); assert.ok('told' in news[1]); assert.equal(news.slice(2).map(n => 'sound' in n ? Buffer.from(n.sound!, 'base64').toString() : '?').join(' '), news[1].told.line); assert.ok(news[1].told.line.endsWith(PROMISES.run.demands[1]));
  assert.equal(readAsk({ visit: 'a'.repeat(20), text: 'x', promise: '__proto__' })!.ask.promise, 'any'); for (const [f, text] of SET) assert.ok(existsSync('web/public/voice/' + f + '.mp3'), 'no recording of: ' + text);
});
test('he mocks the excuse, never the person', () => {
  for (const bad of ['The battle cry of the horizontal coward.', 'You are a lazy one.', 'Your bones must be spun from soggy cardboard.', 'You are clearly weak.', 'What a pathetic display.']) assert.equal(fit(bad), null, bad);
  for (const good of ['Ah. The battle cry of the horizontal.', 'Rain. That excuse has a hole in it.', 'You brought me this excuse in a wet bag.']) assert.equal(fit(good), good);
});
