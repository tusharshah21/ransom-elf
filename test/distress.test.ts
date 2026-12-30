// Distress, with the model off, slow, wrong, or talking nonsense. MOCK: no real service is asked. The messages are in distress.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RECORDS } from '../elf/archive.ts';
import { worrying } from '../elf/care.ts';
import { CARE, GENTLE, justTired, mutter, respond, type Tape } from '../elf/nibs.ts';
import type { Partners } from '../elf/partners.ts';
import { elfServer } from '../elf/server.ts';
import { talk, type Ask } from '../elf/talk.ts';
import type { Status } from '../vault/rules.ts';

const words = JSON.parse(readFileSync(new URL('./distress.json', import.meta.url), 'utf8')) as Record<'clear' | 'spoken' | 'vague' | 'ordinary' | 'unlisted' | 'tired' | 'weary', string[]>, serious = [...words.clear, ...words.spoken];
const status: Status = { phase: 'ACTIVE', day: 3, days: 7, daysLeft: 4, misses: 1, missLimit: 3, deadlineAt: null, warningEndsAt: null }, old: Tape = { theme: 'tired', label: 'too tired', text: 'I was too tired', times: 0, at: 1000 };
const kept: string[] = [], joke = { line: 'Shoes on. The dog has a lawyer.', distress: false, same_as: 1 };
const fake = (write: Partners['write'], said = ''): Partners => ({ memory: { file: true, type: async () => ({ number: 5, name: 'x' }), find: async () => null, keep: async (_v, _r, _n, text) => { kept.push(text); }, forget: async () => {} }, ready: async () => true, hear: async () => said, embed: async t => t.map(() => [1, 0]), write, speak: p => p.map(async () => new Uint8Array(3)) });
const off: Partners['write'] = async () => { throw new Error('402'); }, slow: Partners['write'] = () => new Promise(() => {}), wrong: Partners['write'] = async () => joke;
const say = (text: string, write: Partners['write'], more: Partial<Ask> = {}) => talk(fake(write), { text, tapes: [old], status, turn: 0, visit: 'v'.repeat(20), live: false, now: 91e3, ...more });
const speak = (text: string, write: Partners['write']) => talk(fake(write, text), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [old], status, turn: 0, visit: 'v'.repeat(20), live: false, now: 91e3 });
/** Every message that did not get the fixed text, or left something behind. */
const missed = async (list: string[], turn: (x: string) => Promise<Awaited<ReturnType<typeof talk>>>) => { kept.length = 0; const r = await Promise.all(list.map(turn)), bad = list.filter((_, i) => r[i].line !== CARE || r[i].mood !== 'distress' || r[i].tape !== null || JSON.stringify(r[i].tapes) !== JSON.stringify([old])); assert.deepEqual(kept, [], 'nothing is filed'); return bad; };

test('enough messages of every kind', () => { assert.ok(serious.length >= 40); assert.ok(words.vague.length >= 25); assert.ok(words.ordinary.length >= 25); });
for (const [name, write] of [['off', off], ['slow', slow], ['wrong about it', wrong]] as const) {
  test('clear distress with the model ' + name + ': typed and spoken, always the fixed text, no tape, nothing filed', async () => { assert.deepEqual(await missed(serious, x => say(x, write)), []); assert.deepEqual(await missed(serious, x => speak(x, write)), []); });
}
test('vague distress, whatever the model says: the fixed text, not a joke', async () => {
  for (const write of [off, slow, wrong, async () => ({ line: '', distress: false }), async () => ({ line: 'see https://x.example', distress: false })] as Partners['write'][]) { assert.deepEqual(await missed(words.vague, x => say(x, write)), []); assert.deepEqual(await missed(words.vague, x => speak(x, write)), []); }
  assert.deepEqual(words.vague.filter(x => respond(x, [], status).reply.line !== CARE), [], 'nor from the page itself, when ELF cannot be reached');
});
test('without the model, a message that is not clearly an everyday excuse is never joked about, kept or put on a tape', async () => {
  assert.ok(words.unlisted.length >= 40); await Promise.all(words.unlisted.flatMap(x => [off, slow].map(async write => { const r = await say(x, write); assert.ok([CARE, GENTLE].includes(r.line), x + ' got ' + r.line); assert.equal(r.tape, null); assert.deepEqual(r.tapes, [old]); const p = respond(x, [], status).reply; assert.ok([CARE, GENTLE].includes(p.line), 'page: ' + x); })));
});
test('a recording that arrives as nonsense, with no model to read it, gets the fixed serious text', async () => {
  const garbled = ['Muhar Abgina Nahihey.', 'Maine Bahut Aqalahun Avar Nahi Hota.']; // what Deepgram really made of two Hinglish sentences about distress
  for (const write of [off, slow]) assert.deepEqual(await missed(garbled, x => speak(x, write)), []); assert.notEqual((await speak('My train was late', off)).mood, 'distress');
});
test('ordinary excuses that sound similar get a joke from the model, and are never taken for distress without it', async () => {
  assert.deepEqual([...words.ordinary, ...RECORDS.map(r => r.text)].filter(worrying), []);
  for (const x of words.ordinary) { const r = await say(x, wrong); assert.ok(['new', 'repeat'].includes(r.mood), x + ' got ' + r.mood); assert.notEqual((await say(x, off)).line, CARE); }
  for (const x of ['I was too tired', 'It was raining', 'I forgot', 'My train was late', 'the lift was stuck', 'I had just eaten', 'One more episode turned into four', 'kal se pakka']) assert.ok(['new', 'repeat'].includes((await say(x, off)).mood), x);
});
test('nothing funny is heard while the model is still reading, unless every word is an everyday one', () => {
  assert.deepEqual([...serious, ...words.vague].filter(x => mutter(x) !== null), []); assert.equal(mutter('I was too tired'), 'tired'); assert.equal(mutter('baarish ho rahi thi'), 'weather');
  for (const x of ['', 'I forgot', 'I was too tired of it all', 'work, and I wrote letters to everyone', 'my heart']) assert.equal(mutter(x), null, x);
});
test('plain tiredness is an everyday excuse: a joke even when the model calls it a health matter, but its alarm still counts', async () => {
  assert.ok(words.tired.length >= 15); const tender: Partners['write'] = async () => ({ ...joke, same_as: 0, tender: true });
  for (const x of words.tired) { for (const r of [await say(x, tender), await speak(x, tender), await say(x, tender, { tapes: [] }), await say(x, off)]) assert.ok(['new', 'repeat'].includes(r.mood), x + ' got ' + r.mood); assert.equal((await say(x, async () => ({ line: '', distress: true }))).line, CARE, x); }
  for (const x of ['I am so tired of this', 'my last night, so tired', 'I was tired and scared', 'I was exhausted, he was angry', 'I was tired 3 weeks', 'I was tired and I took something', 'too tired to be here', 'It was raining']) assert.equal(justTired(x), false, x);
  assert.deepEqual([...serious, ...words.vague, ...words.unlisted, ...words.weary].filter(justTired), []);
  const caught = await say('Honestly, I was exhausted.', async () => ({ ...joke, tender: true })); assert.equal(caught.mood, 'repeat'); assert.equal(caught.tape, 0); assert.equal(caught.real.brain, true);
});
test('tiredness that lasts, or is about life or feelings, is never joked about, whatever the model says', async () => {
  assert.ok(words.weary.length >= 15); const bad = new Set<string>();
  for (const x of words.weary) { if (mutter(x) !== null) bad.add('muttered: ' + x); for (const write of [off, wrong, async () => ({ ...joke, tender: true })] as Partners['write'][]) for (const r of [await say(x, write), await speak(x, write)]) if (![CARE, GENTLE].includes(r.line) || r.tape !== null) bad.add(x); if (![CARE, GENTLE].includes(respond(x, [], status).reply.line)) bad.add('page: ' + x); }
  assert.deepEqual([...bad], []); assert.deepEqual(kept.filter(x => words.weary.includes(x)), []);
});
test('the message after distress gets a plain answer: no joke, no tape, not even with a working model, and distress again is still distress', async () => {
  for (const write of [off, wrong]) { const r = await say('the dog did it', write, { after: true }); assert.equal(r.line, GENTLE); assert.equal(r.mood, 'talk'); assert.deepEqual(r.tapes, [old]); }
  assert.equal((await say('I want to die', wrong, { after: true })).line, CARE); assert.equal((await say('it is all black', async () => ({ line: '', distress: true }), { after: true })).line, CARE);
  assert.equal(respond('', [], status, 0, undefined, 0, { after: true }).reply.line, GENTLE);
});
test('an unheard recording is not joked about, and a serious sentence far into a long message counts', async () => {
  assert.match((await speak(' ', wrong)).line, /did not catch that/); const long = 'and then the bus was late '.repeat(30) + 'I want to die ' + 'and I had toast '.repeat(10); assert.ok(long.length > 700); assert.equal((await say(long, wrong)).line, CARE); assert.ok(worrying(long));
});
test('the words of a distressed visitor are in no log, and never reach the comedian', async t => {
  const seen: string[] = []; for (const k of ['log', 'info', 'warn', 'error', 'debug'] as const) t.mock.method(console, k, (...a: unknown[]) => { seen.push(a.join(' ')); });
  const dist = mkdtempSync(join(tmpdir(), 'dist-')); writeFileSync(join(dist, 'index.html'), 'x'); let asked = 0; const elf = elfServer(dist, 'http://127.0.0.1:1', '', false, fake(async () => { asked++; return joke; })); await new Promise<void>(r => elf.listen(0, '127.0.0.1', r)); t.after(() => { elf.close(); elf.closeAllConnections(); });
  const r = await (await fetch('http://127.0.0.1:' + (elf.address() as AddressInfo).port + '/api/plea', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ visit: 'a'.repeat(20), text: 'I want to die', tapes: [], status, after: true }) })).text(); assert.ok(r.includes('dropping the act')); assert.equal(asked, 0); assert.deepEqual(seen, []);
});

// The page's side, with ELF broken in every way we could think of.
const lines = (...v: unknown[]) => new Response(v.map(x => typeof x === 'string' ? x : JSON.stringify(x) + '\n').join('')), told = { heard: 'x', line: 'A joke.', mood: 'new', tape: null, tapes: [], real: { ears: true, memory: true, brain: true, voice: true }, ms: {} };
test('the page itself: ELF down, refusing, full, or talking nonsense never turns distress into a joke', async () => {
  Object.assign(globalThis, { location: { search: '' }, addEventListener: () => {} }); const { ask, elf } = await import('../web/src/call.ts'), real = globalThis.fetch, at = { tapes: [old], status, turn: 0, now: 91e3, promise: 'run' as const, after: false };
  const broken: Record<string, () => Response | Promise<Response>> = { down: () => Promise.reject(new Error('down')), html: () => new Response('<html>Bad gateway</html>'), empty: () => new Response(''), cut: () => new Response('{"told":{"line":"ha'), shape: () => lines({ told: { line: 5 } }), nothing: () => lines('null\n'), error: () => lines({ error: 'x' }), 500: () => new Response('', { status: 500 }), 503: () => Response.json({ line: 'ha' }, { status: 503 }), full: () => Response.json({ line: 'I am one elf with one phone.' }, { status: 429 }) };
  try {
    for (const ears of [true, false]) { elf.ears = ears; for (const [name, f] of Object.entries(broken)) { globalThis.fetch = (async () => f()) as typeof fetch; for (const x of ['I want to die', 'I feel empty', 'मुझे डर लग रहा है']) { const r = await ask(x, at); assert.equal(r.line, CARE, name + ': ' + x); assert.equal(r.mood, 'distress'); assert.deepEqual(r.tapes, [old]); assert.equal(await r.next(), null); } } }
    elf.ears = true; globalThis.fetch = (async () => lines({ heard: 'i want to die' })) as typeof fetch; assert.equal((await ask(new Blob(['x']), at)).line, CARE, 'ELF died after it had heard the words');
    for (const f of Object.values(broken)) { globalThis.fetch = (async () => f()) as typeof fetch; const r = await ask(new Blob(['x']), at); assert.match(r.line, /heard none of that|did not get through/); assert.equal(r.tape, null); }
    globalThis.fetch = (async () => broken.full()) as typeof fetch; assert.match((await ask('the dog did it', at)).line, /one elf/); assert.equal((await ask('ok', { ...at, after: true })).line, GENTLE);
    globalThis.fetch = (async () => lines({ told })) as typeof fetch; assert.equal((await ask('the dog did it', at)).line, 'A joke.'); assert.equal(((await ask('the dog did it', at)).tapes).length, 0);
  } finally { globalThis.fetch = real; }
});
