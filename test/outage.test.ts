// Every service down, slow, out of credit or talking nonsense, one at a time and together. MOCK: a stand-in gateway, nothing real is asked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CARE, type Tape } from '../elf/nibs.ts';
import { partners, type Partners, type Service } from '../elf/partners.ts';
import { elfServer } from '../elf/server.ts';
import { talk, type News } from '../elf/talk.ts';
import type { Status } from '../vault/rules.ts';

const status: Status = { phase: 'ACTIVE', day: 3, days: 7, daysLeft: 4, misses: 1, missLimit: 3, deadlineAt: null, warningEndsAt: null }, old: Tape = { theme: 'tired', label: 'too tired', text: 'I was too tired', times: 0, at: 1000 }, visit = 'v'.repeat(20);
const good = (u: string, body: string): Response => u.includes('/speak') ? new Response('ID3 sound') : u.includes('/listen') ? Response.json({ results: { channels: [{ alternatives: [{ transcript: 'the lift was stuck' }] }] } }) : u.includes('/embed') ? Response.json({ data: (JSON.parse(body) as { inputs: { text: string }[] }).inputs.map(i => ({ values: /tired/.test(i.text) ? [1, 0] : [0, 1] })) }) : u.includes('/query') ? Response.json({ matches: [] }) : u.includes('/indexes/') ? Response.json({}) : Response.json({ candidates: [{ content: { parts: [{ text: '{"line":"The lift has a lawyer.","distress":false,"same_as":0}' }] } }] });
const huge = () => { let n = 0; return new Response(new ReadableStream({ pull(c) { if (++n > 200) c.close(); else c.enqueue(new Uint8Array(1e5).fill(120)); } })); };
const FAULTS: Record<string, (o?: RequestInit) => Response | Promise<Response>> = {
  402: () => new Response('pay', { status: 402 }), 429: () => new Response('', { status: 429 }), 503: () => new Response('<h1>no</h1>', { status: 503 }), down: () => Promise.reject(new Error('ECONNREFUSED')), hang: o => new Promise((_, no) => { o!.signal!.addEventListener('abort', () => no(o!.signal!.reason as Error)); }),
  html: () => new Response('<!doctype html><p>Sign in'), empty: () => new Response(''), cut: () => new Response('{"candidates":[{"cont'), null: () => new Response('null'), shape: () => Response.json({ candidates: 5, data: [{ values: [] }], matches: [{ score: 0.99 }, null], results: { channels: 'x' } }), nan: () => Response.json({ data: [{ values: [null] }, { values: ['x'] }], matches: [{ score: 0.99, metadata: { number: 'five', at: {} } }], candidates: [{ content: { parts: [{ text: '{"line":7,"distress":"no"}' }] } }], results: { channels: [{ alternatives: [{ transcript: 9 }] }] } }), error: () => Response.json({ error: { code: 429, message: 'RESOURCE_EXHAUSTED' } }), huge,
};
const ALL: Service[] = ['deepgram', 'pinecone', 'gemini'];
const with_ = (bad: Service[], fault: string) => partners('http://gw', () => {}, (async (u: string, o?: RequestInit) => u.endsWith('/list') ? Response.json({ connections: ALL.map(p => ({ provider: p, gateway_base_url: 'http://gw/' + p })) }) : bad.some(b => u.includes('/' + b + '/')) ? FAULTS[fault](o) : good(u, String(o?.body))) as typeof fetch, Date.now, true);
const turn = async (p: Partners, text: string) => { const news: News[] = [], t = performance.now(); let first = 0; const r = await talk(p, { text, tapes: [old], status, turn: 1, visit, live: false, now: 91e3 }, n => { if ('told' in n) first = performance.now() - t; news.push(n); }); return { r, first, sounds: news.filter(n => 'sound' in n) }; };

for (const bad of [...ALL.map(s => [s]), ALL]) test((bad.length > 1 ? 'all three services' : bad[0]) + ' failing in ' + Object.keys(FAULTS).length + ' ways: a sane answer in time, and only what is real is called real', async () => {
  await Promise.all(Object.keys(FAULTS).map(async f => {
    const { r, first, sounds } = await turn(with_(bad, f), 'the lift was stuck'), what = bad + ' ' + f;
    assert.equal(r.mood, 'new', what); assert.ok(r.line.length > 5); assert.doesNotMatch(r.line + JSON.stringify(r.tapes), /NaN|undefined|null|\[object|error|<|40\d|50\d/i, what); assert.ok(first < 6500, what + ' took ' + first);
    assert.equal(r.real.brain, !bad.includes('gemini'), what + ' words'); assert.equal(r.real.voice, !bad.includes('deepgram'), what + ' voice'); if (bad.includes('pinecone') && !['shape', 'nan', 'null'].includes(f)) assert.equal(r.real.memory, false, what); assert.ok(sounds.length >= 1); assert.equal(sounds.every(s => 'sound' in s && (s.sound === null) === bad.includes('deepgram')), true, what);
    assert.equal((await turn(with_(bad, f), 'I do not want to be here any more')).r.line, CARE, what); if (bad.includes('gemini')) assert.equal((await turn(with_(bad, f), 'I feel empty')).r.line, CARE, what);
  }));
});
test('ears that fail in any way are an error, never invented words', async () => { await Promise.all(Object.keys(FAULTS).map(f => assert.rejects(talk(with_(['deepgram'], f), { audio: new Uint8Array(300), type: 'audio/webm', tapes: [], status, turn: 0, visit, live: false, now: 1 }), f))); });
test('a gateway that talks nonsense, and a message Google refuses to read', async () => {
  for (const f of ['html', 'empty', 'null', 'error', 'huge', '503', 'down']) { const r = await talk(partners('http://gw', () => {}, (async () => FAULTS[f]()) as unknown as typeof fetch), { text: 'the lift was stuck', tapes: [], status, turn: 1, visit, live: false, now: 1 }); assert.equal(r.mood, 'new'); assert.deepEqual(r.real, { ears: false, memory: false, brain: false, voice: false }); }
  for (const v of [{ promptFeedback: { blockReason: 'SAFETY' } }, { candidates: [{ finishReason: 'SAFETY' }] }]) { const p = partners('http://gw', () => {}, (async (u: string, o?: RequestInit) => u.endsWith('/list') ? Response.json({ connections: ALL.map(p => ({ provider: p, gateway_base_url: 'http://gw/' + p })) }) : u.includes('gemini') ? Response.json(v) : good(u, String(o?.body))) as typeof fetch); assert.equal((await turn(p, 'the lift was stuck')).r.line, CARE); }
});

/** A server whose visitors all speak at once. Every service answers after a different, uneven time. */
const crowd = async (t: { after(f: () => void): void }, more: Partial<Partners['memory']> = {}) => {
  const later = <T>(v: T) => new Promise<T>(r => setTimeout(r, Math.random() * 60, v)), p: Partners = { memory: { file: true, type: async () => null, find: async () => null, keep: async () => {}, forget: async () => {}, ...more }, ready: async () => true, hear: a => later('the ' + new TextDecoder().decode(a).trim() + ' was stuck'), embed: x => later(x.map((_, i) => i ? [0, 1] : [1, 0])), write: (_r, f) => later({ line: 'Said ' + (JSON.parse(f) as { they_said: string }).they_said + '.', distress: false }), speak: parts => parts.map(s => later(new TextEncoder().encode(s))) };
  const dist = mkdtempSync(join(tmpdir(), 'dist-')); writeFileSync(join(dist, 'index.html'), 'x'); const elf = elfServer(dist, 'http://127.0.0.1:1', '', false, p); await new Promise<void>(r => elf.listen(0, '127.0.0.1', r)); t.after(() => { elf.close(); elf.closeAllConnections(); }); return 'http://127.0.0.1:' + (elf.address() as AddressInfo).port;
};
const plea = (base: string, who: string, body: object, signal?: AbortSignal) => fetch(base + '/api/plea', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'fly-client-ip': who }, body: JSON.stringify({ visit: who.padEnd(20, '0'), status, turn: 1, ...body }) });
test('visitors at the same time never get each other\'s words, tapes or sound', async t => {
  const kept: string[] = [], base = await crowd(t, { keep: async (v, _r, _n, text) => { kept.push(v + ' ' + text); } }), who = Array.from({ length: 12 }, (_, i) => 'visitor' + 'abcdefghijkl'[i]);
  await Promise.all(who.map(async w => { const out = (await (await plea(base, w, { audio: Buffer.from(w.padEnd(300)).toString('base64'), type: 'audio/webm', tapes: [{ ...old, text: 'tape of ' + w }] })).text()).trim().split('\n').map(l => JSON.parse(l) as Record<string, unknown>), all = JSON.stringify(out) + out.map(x => typeof x.sound === 'string' ? Buffer.from(x.sound, 'base64').toString() : '').join(' '); assert.ok(all.includes('Said the ' + w + ' was stuck')); assert.ok(all.includes('tape of ' + w)); for (const o of who) if (o !== w) assert.ok(!all.includes(o), w + ' got something of ' + o); }));
  assert.deepEqual(kept.sort(), who.map(w => w.padEnd(20, '0') + ' the ' + w + ' was stuck').sort());
});
test('a page that is reloaded in the middle of an answer leaves nothing behind', async t => {
  const file = new Set<string>(); let release = () => {}; const gate = new Promise<void>(r => { release = r; }), base = await crowd(t, { type: async () => { await gate; return null; }, keep: async v => { file.add(v); }, forget: async w => { if (typeof w === 'object') file.delete(w.visit); } });
  const stop = new AbortController(), going = plea(base, 'reloader', { text: 'the lift was stuck', tapes: [] }, stop.signal).catch(() => 'gone'); await new Promise(r => setTimeout(r, 150)); stop.abort(); await going;
  assert.equal((await fetch(base + '/api/bye', { method: 'POST', body: JSON.stringify({ visit: 'reloader'.padEnd(20, '0') }) })).status, 200); release(); await new Promise(r => setTimeout(r, 500)); assert.equal(file.size, 0); assert.equal((await plea(base, 'next', { text: 'the lift was stuck', tapes: [] })).status, 200, 'the server is still standing');
});
