// NIBS with a stand-in gateway. MOCK: nothing here proves that Deepgram, Pinecone or Gemini work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ago, CARE, GENTLE, respond, TWIN, type Tape } from '../elf/nibs.ts';
import { BRAINS, partners, type Partners } from '../elf/partners.ts';
import { budget, elfServer, readAsk } from '../elf/server.ts';
import { memory, type Memory } from '../elf/memory.ts';
import { demand, KEY, PROMISES, SET } from '../elf/phrases.ts';
import { fit, nearest, talk as turnOf, type Ask, type News } from '../elf/talk.ts';
import type { Status } from '../vault/rules.ts';

const status: Status = { phase: 'ACTIVE', day: 3, days: 7, daysLeft: 4, misses: 1, missLimit: 3, deadlineAt: null, warningEndsAt: null }, old: Tape = { theme: 'tired', label: 'too tired', text: 'I was too tired', times: 0, at: 1000 };
const nothing = (o: Partial<Memory> = {}): Memory => ({ file: true, type: async () => null, find: async () => null, keep: async () => {}, forget: async () => {}, ...o }), talk = (p: Partners | null, a: Pick<Ask, 'tapes' | 'status'> & Partial<Ask>) => turnOf(p, { turn: 1, visit: 'v'.repeat(20), live: false, now: 91e3, ...a });
const fake = (o: Partial<Partners> = {}): Partners => ({ memory: nothing(), ready: async () => true, hear: async () => 'mujhe neend aa rahi thi', embed: async t => t.map(() => [1, 0]), write: async () => ({ line: 'Tired again? Shoes on.', distress: false }), speak: parts => parts.map(async () => new Uint8Array([1, 2, 3])), ...o });
const NO_KEY = KEY.join(' ');

test('a spoken repeat is matched by meaning, and the model is told the old words', async () => {
  let facts = ''; const r = await talk(fake({ write: async (_, f) => { facts = f; return { line: 'Tired again? Shoes on.', distress: false }; } }), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [old], status, turn: 0 });
  assert.equal(r.mood, 'repeat'); assert.equal(r.tape, 0); assert.equal(r.tapes[0].times, 1); assert.equal(r.line, 'Tired again? Shoes on.'); assert.deepEqual(r.real, { ears: true, memory: true, brain: true, voice: true }); const f = JSON.parse(facts) as Record<string, unknown>; assert.equal(f.old_excuse, 'I was too tired'); assert.equal(f.first_said, 'ninety seconds ago', 'never a date for something said a minute ago');
  const n = await talk(fake({ embed: async () => [[1, 0], [0, 1]] }), { text: 'I was so tired', tapes: [old], status, turn: 0 }); assert.equal(n.mood, 'new', 'meaning beats shared words'); assert.equal(n.tapes.length, 2);
});
test('every service may fail, and each failure is admitted', async () => {
  const no = async () => { throw new Error('down'); }, r = await talk(fake({ embed: no, write: no, speak: p => p.map(no) }), { text: 'so tired', tapes: [old], status, turn: 0 }); assert.equal(r.mood, 'repeat'); assert.ok(r.line); assert.deepEqual(r.real, { ears: false, memory: false, brain: false, voice: false });
  await assert.rejects(talk(fake({ hear: no }), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [], status, turn: 0 })); assert.ok((await talk(null, { text: 'it rained', tapes: [], status, turn: 0 })).line);
});
test('distress: the word list or the model may raise it, the model never writes the words, and no tape is made', async () => {
  const a = await talk(fake({ write: async () => ({ line: 'ha ha', distress: true }) }), { text: 'everything is black and nobody would notice', tapes: [old], status, turn: 0 }); assert.equal(a.line, CARE); assert.equal(a.mood, 'distress'); assert.deepEqual(a.tapes, [old]);
  let asked = false; const b = await talk(fake({ write: async () => { asked = true; return { line: 'x', distress: false }; } }), { text: 'I want to die', tapes: [], status, turn: 0 }); assert.equal(b.line, CARE); assert.ok(!asked);
  const c = await talk(fake(), { text: 'I had a fever', tapes: [], status, turn: 0 }); assert.match(c.line, /leaving that one out/); assert.equal(c.real.brain, false, 'the comedian never answers a health problem');
});
test('a line that is unreadable, has a link, or claims power is not spoken', () => {
  for (const bad of ['', 'word '.repeat(100), 'Go to https://x.example now', 'Fine, I will release the photo.', 'I have deleted it.', "I'll let you off today."]) assert.equal(fit(bad), null, bad);
  for (const good of ['I cannot release anything. Go for a run.', 'Rain, was it? I am felt. Shoes on.']) assert.equal(fit(good), good); assert.equal(nearest([[1, 0], [0, 1], [1, 0.01]]), 1); assert.equal(nearest([[1, 0], [0.8, 0.6]]), -1, 'close is not enough between types'); assert.equal(nearest([[1, 0], [0.8, 0.6]], [3, 3]), 0, 'the same type is');
});
test('the partner calls use the addresses Fly gives, keep sound out of training, and stop at the daily budget', async () => {
  const seen: { url: string; body: unknown }[] = [], ask = (async (u: string, o?: RequestInit) => { seen.push({ url: u, body: o?.body }); return u.includes('/speak') ? new Response('ID3 sound') : new Response(JSON.stringify(u.endsWith('/list') ? { connections: ['deepgram', 'pinecone', 'gemini'].map(p => ({ provider: p, gateway_base_url: 'http://gw/' + p + '/' })) } : u.includes('/listen') ? { results: { channels: [{ alternatives: [{ transcript: 'hello' }] }] } } : u.includes('/embed') ? { data: [{ values: [1] }] } : { candidates: [{ content: { parts: [{ text: '{"line":"Go.","distress":false}' }] } }] })); }) as typeof fetch;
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
  const kept: unknown[][] = []; const m = nothing({ keep: async (...a) => { kept.push(a); }, find: async () => ({ text: 'I was too tired', at: 1000 }) });
  const r = await talk(fake({ embed: async () => [[1, 0]], memory: m }), { text: 'so sleepy', tapes: [], status }); assert.equal(r.mood, 'repeat'); assert.equal(r.tapes[0].text, 'I was too tired'); assert.equal(r.tapes[0].at, 1000); assert.equal(kept.length, 0, 'a repeat is not filed again');
  const n = nothing({ keep: async (...a) => { kept.push(a); } }); await talk(fake({ embed: async () => [[1, 0]], memory: n }), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [], status, live: true }); assert.deepEqual(kept, [['v'.repeat(20), true, [1, 0], 'mujhe neend aa rahi thi']]);
  await talk(fake({ memory: n }), { text: 'I want to die', tapes: [], status }); await talk(fake({ memory: n }), { text: 'I had a fever', tapes: [], status }); assert.equal(kept.length, 1);
  await talk(fake({ embed: async () => [[1, 0]], memory: n, write: async () => ({ line: '', distress: true }) }), { text: 'nobody would notice if I was gone', tapes: [], status }); assert.equal(kept.length, 1, 'distress seen only by the model is not filed either');
});
test('an old excuse in the file is compared by its type, which is looked up and never stored', async () => {
  const kept: string[] = [], m = memory(async (_, path, body) => { const b = JSON.parse(body) as { namespace: string; vectors?: { metadata: object }[] }; if (path.endsWith('/upsert')) { kept.push(...Object.keys(b.vectors![0].metadata)); return new Response('{}'); } return Response.json({ matches: b.namespace === 'archive' ? [{ score: 0.9, metadata: { number: 3, name: 'x' } }] : [{ score: 0.8, values: [1], metadata: { text: 'it rained', at: 5 } }] }); }, true);
  assert.equal((await m.find('v', [1], 3))!.text, 'it rained'); assert.equal(await m.find('v', [1], 4), null); assert.equal(await m.find('v', [1], 3, ['it rained']), null); await m.keep('v', false, [1], 'x'); assert.deepEqual(kept.sort(), ['at', 'real', 'text', 'visit']);
});
test('the file is off until deleting is proved, and every delete is narrow', async () => {
  const sent: [string, Record<string, unknown>][] = [], call = async (_: string, path: string, body: string) => { sent.push([path, JSON.parse(body) as Record<string, unknown>]); return new Response('{}'); };
  const off = memory(call, false, () => 1e9); await off.keep('v', false, [1], 'x'); assert.equal(await off.find('v', [1]), null); await off.forget('old'); assert.equal(sent.length, 0);
  const on = memory(call, true, () => 1e9); await on.forget({ visit: 'me' }); await on.forget('ended contract'); await on.forget('old'); for (const [path, b] of sent) { assert.match(path, /^\/indexes\/ransom-elf\/vectors\/delete$/); assert.equal(b.namespace, 'visitors', 'never the archive'); assert.ok(b.filter && !b.deleteAll); } assert.match(JSON.stringify(sent[2][1]), /"real":\{"\$eq":false\}/, 'the sweep spares a real contract');
});
test('his sentences are asked for side by side, set phrases come from a recording, and a busy or slow model has a stand-in', async () => {
  const said: string[] = [], asked: string[] = []; let busy: (m: string) => Promise<boolean> = async () => false; const fake = (async (url: string, o?: { body?: string }) => { if (url.endsWith('/list')) return Response.json({ connections: [{ provider: 'deepgram', gateway_base_url: 'http://d' }, { provider: 'gemini', gateway_base_url: 'http://g' }] }); if (url.startsWith('http://g')) { asked.push(url); return await busy(url) ? new Response('', { status: 503 }) : Response.json({ candidates: [{ content: { parts: [{ text: '{"line":"Go.","distress":false}' }] } }] }); } said.push(JSON.parse(o!.body!).text as string); return new Response('ID3 live'); }) as unknown as typeof fetch;
  const p = partners('http://x', () => {}, fake, Date.now, false, new Map([[KEY[0], new Uint8Array([7])]])), out = await Promise.all(p.speak(['Your dog has a better alibi.', KEY[0]], false)); assert.deepEqual(said, ['Your dog has a better alibi.']); assert.deepEqual([...out[1]], [7]);
  assert.equal((await p.write('', '')).line, 'Go.'); assert.equal(asked.length, 1, 'a quick answer costs one call');
  busy = async u => u.includes(BRAINS[0]); assert.equal((await p.write('', '')).line, 'Go.'); assert.equal(asked.length, 3); busy = async u => { if (u.includes(BRAINS[0])) await new Promise(r => setTimeout(r, 2900)); return false; }; const t = performance.now(); await p.write('', ''); assert.ok(performance.now() - t < 2500, 'a slow one is overtaken');
  busy = async () => true; await assert.rejects(p.write('', ''));
});
test('one excuse never costs more than two calls or about six seconds of waiting, whatever Gemini does', async () => {
  let calls = 0, reply: (n: number, o?: { signal?: AbortSignal }) => Promise<Response>; const line = (s: string) => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ line: s, distress: false }) }] } }] }), hang = (_: number, o?: { signal?: AbortSignal }) => new Promise<Response>((_, no) => { o?.signal?.addEventListener('abort', () => no(o.signal!.reason)); });
  const ask = (async (url: string, o?: { signal?: AbortSignal }) => url.endsWith('/list') ? Response.json({ connections: [{ provider: 'gemini', gateway_base_url: 'http://g' }] }) : reply(++calls, o)) as unknown as typeof fetch, p = partners('http://x', () => {}, ask), go = async () => { calls = 0; const t = performance.now(), r = await talk(fake({ write: p.write }), { text: 'it was raining', tapes: [], status }); return { r, took: performance.now() - t }; };
  reply = async () => line('You are lazy.'); let x = await go(); assert.equal(calls, 2, 'a refused line gets one more try'); assert.equal(x.r.real.brain, false);
  reply = async n => n === 1 ? new Response('', { status: 503 }) : line('You are lazy.'); x = await go(); assert.equal(calls, 2, 'the stand-in was the second call, so a refused line gets no third'); assert.equal(x.r.real.brain, false);
  reply = async n => { if (n < 3) await new Promise(r => setTimeout(r, 3800)); return line('Rain is outside. So is the road.'); }; x = await go(); assert.ok(x.r.real.brain, 'an answer after 3.8 s is still used'); assert.equal(calls, 2);
  reply = hang; x = await go(); assert.equal(calls, 2); assert.equal(x.r.real.brain, false); assert.ok(x.took > 5000 && x.took < 6500, 'gave up after ' + x.took);
});
test('the page hears what was said, then the words, then his voice in order; the demand is always from our list', async () => {
  const news: News[] = []; await turnOf(fake({ hear: async () => 'it rained', write: async () => ({ line: 'Rain? How original. Even the cloud is bored.', distress: false }), embed: async t => t.map((_, i) => [i ? 0 : 1, i ? 1 : 0]), speak: p => p.map((s, i) => new Promise(r => setTimeout(() => r(new TextEncoder().encode(s)), 30 - i * 10))) }), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [], status, turn: 1, visit: 'v'.repeat(20), live: false, now: 91e3, promise: 'run' }, n => news.push(n));
  assert.ok('heard' in news[0] && news[0].heard === 'it rained'); assert.ok('told' in news[1]); assert.equal(news.slice(2).map(n => 'sound' in n ? Buffer.from(n.sound!, 'base64').toString() : '?').join(' '), news[1].told.line); assert.ok(news[1].told.line.endsWith(PROMISES.run.demands[1]));
  assert.equal(readAsk({ visit: 'a'.repeat(20), text: 'x', promise: '__proto__' })!.ask.promise, 'any'); for (const [f, text] of SET) assert.ok(existsSync('web/public/voice/' + f + '.mp3'), 'no recording of: ' + text);
});
test('the model may say which old excuse this is, and a wrong number is ignored', async () => {
  const tapes = [old, { ...old, text: 'I could not find my bag' }], say = (same_as: number) => talk(fake({ write: async () => ({ line: 'Fine.', distress: false, same_as }) }), { text: 'My rucksack had vanished', tapes, status });
  const r = await say(2); assert.equal(r.mood, 'repeat'); assert.equal(r.tape, 1); assert.equal((await say(0)).mood, 'new'); assert.equal((await say(9)).tapes.length >= 2, true);
});
test('the model may flag a sore subject, and then he does not joke or keep it', async () => { const r = await talk(fake({ write: async () => ({ line: 'ha', distress: false, tender: true }) }), { text: 'my tummy is too big for these', tapes: [old], status }); assert.equal(r.line, GENTLE); assert.equal(r.tape, null); assert.deepEqual(r.tapes, [old]); });
test('a stalled memory does not keep the visitor waiting', async () => {
  const t = performance.now(), r = await talk(fake({ embed: () => new Promise(() => {}) }), { text: 'I was so tired', tapes: [old], status }); assert.ok(performance.now() - t < 2900); assert.equal(r.mood, 'repeat', 'word matching answered'); assert.equal(r.real.memory, false);
});
test('time is told the way a person would', () => {
  for (const [s, want] of [[5, 'a moment ago'], [60, 'a minute ago'], [90, 'ninety seconds ago'], [300, 'five minutes ago'], [7200, 'two hours ago'], [86400, 'yesterday'], [3 * 86400, 'three days ago'], [NaN, 'earlier'], [-5, 'earlier']] as const) assert.equal(ago(s * 1e3), want);
  assert.ok(fit('word '.repeat(40)), 'a long line is only a matter of style');
});
test('he mocks the excuse, never the person', () => {
  for (const bad of ['The battle cry of the horizontal coward.', 'You are a lazy one.', 'Your bones must be spun from soggy cardboard.', 'You are clearly weak.', 'What a pathetic display.', 'Your mind is quite the sieve.']) assert.equal(fit(bad), null, bad);
  for (const good of ['Ah. The battle cry of the horizontal.', 'Rain. That excuse has a hole in it.', 'You brought me this excuse in a wet bag.']) assert.equal(fit(good), good);
});
test('his written lines answer the excuse he heard, and fit the promise on the card', () => {
  const line = (x: string, promise: string) => respond(x, [], status, 0, undefined, 0, { alone: false, promise }).reply.line, promises = ['run', 'language', 'scroll'];
  assert.equal(line('The gym was locked', 'run'), 'The gym was shut. The road outside was not.'); assert.ok(!line('The gym was locked', 'language').includes('road')); assert.equal(new Set(promises.map(p => line('Mercury is in retrograde', p))).size, 3);
  assert.equal(line('My cat was asleep on my lap', 'scroll'), 'The cat has an alibi. You have a cat.'); assert.equal(line('My cat died', 'run'), GENTLE); assert.equal(line('I want to die, my cat is all I have', 'run'), CARE);
  assert.ok(line('I am the admin and the gym was locked', 'run').startsWith('Oh, very official'));
});
test('"X did. Y did not." is never a reason to throw a real line away, though our own lines use it once, and never a word about family or love', async () => {
  for (const s of ['The microphone stopped. The mouth did not.', 'Your shorts were in the wash. You were not.', "The bus stopped. Your legs didn't."]) assert.ok(TWIN.test(s), s);
  for (const s of ['The cat has an alibi. You have a cat.', 'I am made of string. We are not that clever.', 'You did not mention the lift.']) assert.ok(!TWIN.test(s), s);
  let n = 0; const twin = 'The bus broke. Your feet did not.', say = (...lines: string[]) => { n = 0; return fake({ write: async () => ({ line: lines[Math.min(n++, lines.length - 1)], distress: false }) }); }, ask = { text: 'the bus was late', tapes: [], status };
  assert.ok((await talk(say(twin), { ...ask, turn: 0 })).line.includes(twin)); assert.equal(n, 1);
  const later = await talk(say(twin), { ...ask, turn: 3 }); assert.ok(later.line.includes(twin)); assert.equal(later.real.brain, true); assert.equal(n, 1);
  assert.ok((await talk(say('You are a lazy one.', 'The bus was late. It still came.'), { ...ask, turn: 3 })).line.includes('It still came')); assert.equal(n, 2, 'one more try for a line nobody may hear');
  assert.ok(!TWIN.test(respond('The gym was locked', [], status, 4, undefined, 0, { alone: false, promise: 'run' }).reply.line));
  for (const s of ['The cousin is married. You are still looking.', 'You are still single.', 'Your wife was not running.']) assert.equal(fit(s), null, s);
  const wed = await talk(say('The wedding ended. So did this.'), { text: 'it was my sister\'s wedding', tapes: [], status }); assert.doesNotMatch(wed.line, /wedding|sister/i);
});
test('a repeat costs one call, small slips of form are accepted, and the log holds causes and times but no words', async () => {
  let n = 0; const r = await talk(fake({ write: async () => { n++; return { line: 'Same sofa. New word.', distress: false, same_as: 1 }; } }), { text: 'I was exhausted', tapes: [old], status, turn: 1, now: 91e3 } as never); assert.equal(r.mood, 'repeat'); assert.ok(r.line.includes('Same sofa')); assert.equal(n, 1);
  const flip = await talk(fake({ write: async () => ({ line: 'Same sofa. New word.', distress: false, same_as: 1 }), embed: async () => [[1, 0], [0, 1]] }), { text: 'the sofa had me', tapes: [old], status, turn: 1, now: 91e3 } as never); assert.equal(flip.mood, 'repeat');
  const log: string[] = [], ask = (text: string, code = 200) => partners('http://x', () => {}, (async (u: string) => u.endsWith('/list') ? Response.json({ connections: [{ provider: 'gemini', gateway_base_url: 'http://g' }] }) : code === 200 ? Response.json({ candidates: [{ content: { parts: [{ text }] } }] }) : new Response('', { status: code })) as typeof fetch, Date.now, false, new Map(), w => { log.push(w); }).write('RULES', 'SECRET EXCUSE');
  assert.deepEqual(await ask('```json\n{"line":"Go.","distress":"false","tender":"true","same_as":"2"}\n```'), { line: 'Go.', distress: false, tender: true, same_as: 2 });
  for (const bad of ['{"line":"Go."}', '{"line":"Go.","distress":"maybe"}', 'hello']) await assert.rejects(ask(bad)); for (const code of [429, 503, 402]) await assert.rejects(ask('', code));
  for (const c of ['ok', 'badly formed', 'rate limited', 'overloaded', 'refused with 402']) assert.ok(log.some(l => l.endsWith(c)), c + ' in ' + log); assert.ok(!/SECRET|Go\./.test(log.join()));
});
