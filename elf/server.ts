// ELF's only server. It hands out the room, passes on two read-only facts from VAULT, and lets visitors talk to NIBS. It holds no key, no photo and no route that changes a contract.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import { join } from 'node:path';
import type { Status } from '../vault/rules.ts';
import { cutters } from './breakout.ts';
import type { Tape } from './nibs.ts';
import { partners, type Partners, type Service } from './partners.ts';
import { PROMISES, SET, type PromiseId } from './phrases.ts';
import { soon, talk } from './talk.ts';

const TYPES: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', webp: 'image/webp', mp3: 'audio/mpeg' };
const HEADERS = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'microphone=(self), camera=(), geolocation=()', 'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; media-src 'self' blob:" };

/** VAULT may be asleep, so the first call can be slow or fail. Each answer is kept for a minute: every call can wake VAULT and cost money. */
export function reader(base: string, ask: typeof fetch = fetch, now = Date.now, tries = 3, pause = 1500) {
  const kept = new Map<string, { at: number; v: Promise<unknown> }>();
  return (path: '/status' | '/proof-of-life') => {
    const old = kept.get(path); if (old && now() - old.at < 60e3) return old.v;
    const v = (async () => { for (let i = 1; ; i++) try { const r = await ask(base + path, { signal: AbortSignal.timeout(20e3), redirect: 'error' }); if (r.status === 404) return null; if (!r.ok) throw new Error(String(r.status)); return await r.json() as unknown; } catch (e) { if (i >= tries) throw e; await new Promise(r => setTimeout(r, pause * i)); } })();
    kept.set(path, { at: now(), v }); v.catch(() => kept.delete(path)); return v;
  };
}

/** Calls a day to each service. Kept in a file so a restart does not reset it. A restore of ELF does, so the real ceiling belongs at the service. */
export const DAILY: Record<Service, number> = { deepgram: 1200, pinecone: 1500, gemini: 600 };
export function budget(file: string, now = Date.now, max = DAILY) {
  const day = () => new Date(now()).toISOString().slice(0, 10); let u: { day: string; n: Partial<Record<Service, number>> } = { day: day(), n: {} }; try { u = JSON.parse(readFileSync(file, 'utf8')) as typeof u; } catch { if (existsSync(file)) u.n = { ...max }; } // unreadable: assume it is spent
  return (s: Service) => { if (u.day !== day()) u = { day: day(), n: {} }; if ((u.n[s] ?? 0) >= max[s]) throw new Error(s + ' budget is spent'); u.n[s] = (u.n[s] ?? 0) + 1; writeFileSync(file, JSON.stringify(u)); };
}
const MAX_BODY = 700e3, MAX_AUDIO = 400e3, TURNS = 25, PER_MINUTE = 12, AUDIO = /^audio\/(webm|mp4|ogg|wav)(;[\w=. ,"-]{0,40})?$/;
/** The page is not trusted: every field is checked, and whatever fails is dropped or refused. */
export function readAsk(v: unknown) {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, str = (x: unknown, n: number) => typeof x === 'string' ? x.slice(0, n) : '', num = (x: unknown) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < 1000 ? x as number : 0, when = (x: unknown) => typeof x === 'number' && x > 0 && x < 1e14 ? x : undefined, s = (o.status ?? {}) as Record<string, unknown>;
  const tapes: Tape[] = (Array.isArray(o.tapes) ? o.tapes.slice(0, TURNS) as (Record<string, unknown> | null)[] : []).map(t => ({ theme: str(t?.theme, 20), label: str(t?.label, 30), text: str(t?.text, 90), times: num(t?.times), at: when(t?.at), type: num(t?.type) || undefined })), phase = str(s.phase, 20) as Status['phase'];
  const status: Status = { phase, day: num(s.day), days: num(s.days), daysLeft: num(s.daysLeft), misses: num(s.misses), missLimit: num(s.missLimit), deadlineAt: null, warningEndsAt: null }, type = str(o.type, 60), audio = typeof o.audio === 'string' ? new Uint8Array(Buffer.from(o.audio, 'base64')) : undefined;
  if (audio && (!AUDIO.test(type) || audio.length > MAX_AUDIO || audio.length < 200)) return null; if (!audio && typeof o.text !== 'string') return null; const visit = str(o.visit, 40); if (!/^[\w-]{16,40}$/.test(visit)) return null;
  return { visit, live: o.live === true, ask: { visit, live: o.live === true, now: when(o.now) ?? Date.now(), ...(audio ? { audio, type } : { text: str(o.text, 1000) }), after: o.after === true, tapes, status, turn: num(o.turn), promise: Object.hasOwn(PROMISES, str(o.promise, 20)) ? o.promise as PromiseId : 'any' as const } };
}
async function body(req: IncomingMessage) { const parts: Buffer[] = []; let n = 0; for await (const c of req) { n += (c as Buffer).length; if (n > MAX_BODY) return undefined; parts.push(c as Buffer); } try { return JSON.parse(Buffer.concat(parts).toString()) as unknown; } catch { return undefined; } }

export function elfServer(dist: string, facts: string, owner: string, standIn = false, nibs: Partners | null = null, now = Date.now, cut = cutters('', '', () => {})) {
  const visits = new Map<string, number>(), minute = new Map<string, number>(), left = new Set<string>(); let since = 0;
  /** Turns per visit and tries per address and minute. Counts only: nothing anybody said. */
  const tooMany = (who: string, visit: string) => { if (now() - since > 60e3) { since = now(); minute.clear(); if (visits.size > 5000) visits.clear(); } const m = (minute.get(who) ?? 0) + 1; minute.set(who, m); if (m > PER_MINUTE) return 'Slow down. I am one elf with one phone. Give it a minute.'; const t = (visits.get(visit) ?? 0) + 1; visits.set(visit, t); return t > TURNS ? 'That is all my tape for one visit. The rest of the time is for doing it. Go.' : ''; };
  const files = new Map<string, Buffer>(), walk = (d: string, at: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p, at + f + '/'); else files.set(at + f, readFileSync(p)); } }; walk(dist, '/');
  const read = reader(facts); let cleared = false;
  /** When the real contract is over, its excuses go. */
  const over = async (s: Status | null) => { if (!s || ['ACTIVE', 'FINAL_WARNING', 'AWAITING_WITNESS'].includes(s.phase)) { cleared = false; return; } if (!cleared && nibs) { await nibs.memory.forget('ended contract'); cleared = true; } };
  const sweep = () => { void nibs?.memory.forget('old').catch(() => {}); void read('/status').then(s => over(s as Status)).catch(() => {}); }; if (nibs?.memory.file) { let last = now(); sweep(); setInterval(() => { if (now() - last >= 3600e3) { last = now(); sweep(); } }, 15e3).unref(); }
  return createServer(async (req, res) => {
    const path = (req.url ?? '').split('?')[0], json = (code: number, v: unknown) => { res.writeHead(code, { ...HEADERS, 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(v)); };
    if (path === '/api/bye' && req.method === 'POST') { const v = await body(req).catch(() => undefined) as { visit?: unknown } | undefined; if (typeof v?.visit !== 'string' || !/^[\w-]{16,40}$/.test(v.visit)) return json(400, { error: 'BAD' }); if (left.size > 5000) left.clear(); left.add(v.visit); await nibs?.memory.forget({ visit: v.visit }).catch(() => { /* the sweep will get it */ }); return json(200, { ok: true }); }
    if (path === '/api/plea' && req.method === 'POST') {
      if (!/^application\/json/.test(req.headers['content-type'] ?? '') || !['same-origin', undefined].includes(req.headers['sec-fetch-site'] as string | undefined)) return json(403, { error: 'NO' });
      const ok = readAsk(await body(req).catch(() => undefined)); if (!ok) { res.setHeader('connection', 'close'); return json(400, { error: 'BAD' }); }
      const full = tooMany(String(req.headers['fly-client-ip'] ?? req.socket.remoteAddress), ok.visit); if (full) return json(429, { error: 'FULL', line: full });
      if (ok.live) try { const s = read('/status') as Promise<Status | null>; void s.then(over).catch(() => {}); ok.ask.status = await soon(s, 2500) ?? ok.ask.status; } catch { /* nobody waits for a sleeping VAULT: the page's own copy is only used to word a joke */ }
      // one line of JSON at a time, so his first sentence can be heard while the rest is still being made
      try { await talk(nibs, { ...ok.ask, left: () => left.has(ok.visit) }, n => { if (!res.headersSent) res.writeHead(200, { ...HEADERS, 'content-type': 'application/x-ndjson', 'cache-control': 'no-store, no-transform' }); res.write(JSON.stringify(n) + '\n'); }); return res.end(); } catch { if (res.headersSent) return res.end(); return json(503, { error: 'EARS', line: 'The line is terrible. I heard none of that. Type it instead.' }); }
      finally { if (left.has(ok.visit)) await nibs?.memory.forget({ visit: ok.visit }).catch(() => { /* the sweep will get it */ }); } // the page was closed or reloaded while he was answering
    }
    if (path === '/api/breakout' && req.method === 'POST') { req.resume(); if (!['same-origin', undefined].includes(req.headers['sec-fetch-site'] as string | undefined)) return json(403, { error: 'NO' }); const a = await cut.use(String(req.headers['fly-client-ip'] ?? req.socket.remoteAddress)); return json(a.code, a.body); } // whatever was sent with it is not read
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(405, { error: 'read only' });
    if (path === '/api/nibs') return json(200, { ears: !!nibs && await nibs.ready(), file: !!nibs?.memory.file, cutters: cut.ready() });
    if (path === '/api/live') { try { const [status, picture] = await Promise.all([read('/status'), read('/proof-of-life')]); void over(status as Status).catch(() => {}); return json(200, { owner, status, picture, ...(standIn ? { standIn } : {}) }); } catch { return json(503, { owner, error: 'VAULT did not answer' }); } }
    const file = files.get(path === '/' ? '/index.html' : path); if (!file) return json(404, { error: 'not here' });
    res.writeHead(200, { ...HEADERS, 'content-type': TYPES[path === '/' ? 'html' : path.split('.').at(-1)!] ?? 'application/octet-stream', 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' }).end(file);
  });
}
/** His set phrases, recorded in advance. A missing file is simply spoken by Deepgram when it is needed. */
const recordings = (dir: string) => new Map(SET.filter(([f]) => existsSync(join(dir, f + '.mp3'))).map(([f, text]) => [text, readFileSync(join(dir, f + '.mp3'))]));
/** The alarm goes to the service log, and to one address of Tushar's own if ALERT_URL is set. */
const alarm = (what: string) => { console.error('ALERT ' + what); if (process.env.ALERT_URL) void fetch(process.env.ALERT_URL, { method: 'POST', body: 'RANSOM ELF: ' + what, signal: AbortSignal.timeout(10e3) }).catch(() => {}); };
/** Why the comedian failed and how long it took. Never a word anybody said. */
const note = (what: string, ms?: number) => { console.log(new Date().toISOString() + ' ' + what + (ms === undefined ? '' : ', ' + Math.round(ms) + ' ms')); };
if (import.meta.main) elfServer('dist', process.env.VAULT_STATUS ?? 'http://127.0.0.1:8081', process.env.OWNER_URL ?? 'http://localhost:8080/', !!process.env.BOX_STAND_IN, process.env.GATEWAY ? partners(process.env.GATEWAY, budget(process.env.USAGE ?? 'usage.json'), fetch, Date.now, process.env.VISITOR_FILE === 'on', recordings('dist/voice'), note) : null, Date.now, cutters(process.env.BOX_GATE ?? '', process.env.CUTTERS ?? 'cutters-locked.json', alarm)).listen(Number(process.env.PORT ?? 8082), process.env.HOST ?? '127.0.0.1', () => console.log('ELF is up'));
