// VAULT's two services for people. `owner` makes, proves and quits a contract; it is private on Fly and has its own login too. `witness` judges and opens.
// They are separate programs on separate ports, so opening one to the internet can never open the other. ELF has no grant for either.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { join } from 'node:path';
import { caller, harden, limiter } from './guard.ts';
import type { Terms } from './rules.ts';
import { Refused, type Picture, type Vault } from './vault.ts';

const SHARED: Pages = { '/split.js': ['split.js', 'text/javascript'], '/page.css': ['page.css', 'text/css'] };
type Pages = Record<string, [string, string]>; type In = Record<string, unknown>; type Send = (code: number, v?: unknown, more?: Record<string, string>) => void;
const s = (v: unknown) => typeof v === 'string' ? v : '';
const HEADERS = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'strict-transport-security': 'max-age=31536000', 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src blob:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'" };
const WEEK = 7 * 864e5, sha = (s: string) => createHash('sha256').update(s).digest('hex');
interface Auth { salt: string; hash: string; sessions: Record<string, number> }

/** First visit: whoever has the setup code, which only appears in a file on VAULT, chooses the passphrase. */
class Login {
  #file: string; #code: string; #auth: Auth | null = null; #queue: Promise<unknown> = Promise.resolve();
  constructor(dir: string) {
    this.#file = join(dir, 'auth.json'); this.#code = join(dir, 'setup-code');
    if (existsSync(this.#file)) this.#auth = JSON.parse(readFileSync(this.#file, 'utf8')) as Auth;
    else if (!existsSync(this.#code)) writeFileSync(this.#code, randomBytes(9).toString('base64url') + '\n', { mode: 0o600 });
  }
  get claimed() { return this.#auth !== null; }
  #save() { writeFileSync(this.#file + '.new', JSON.stringify(this.#auth), { mode: 0o600 }); renameSync(this.#file + '.new', this.#file); }
  // ponytail: one slow hash at a time is the brake on guessing. No lockout, because a lockout would let a stranger block QUIT.
  #slow(pass: string, salt: string) { const r = this.#queue.then(() => new Promise<Buffer>((ok, no) => scrypt(pass, salt, 32, { N: 2 ** 16, maxmem: 2 ** 27 }, (e, k) => e ? no(e) : ok(k)))); this.#queue = r.catch(() => {}); return r; }
  #session() { const t = randomBytes(32).toString('base64url'), now = Date.now(), a = this.#auth!; for (const k in a.sessions) if (a.sessions[k] < now) delete a.sessions[k]; a.sessions[sha(t)] = now + WEEK; this.#save(); return t; }
  async claim(code: string, pass: string) {
    if (this.#auth) throw new Refused('ALREADY_CLAIMED'); if (typeof pass !== 'string' || pass.length < 12 || pass.length > 200) throw new Refused('PASSPHRASE_TOO_SHORT', 400);
    const real = Buffer.from(sha(readFileSync(this.#code, 'utf8').trim())); if (!timingSafeEqual(real, Buffer.from(sha(String(code).trim())))) throw new Refused('WRONG_CODE', 403);
    const salt = randomBytes(16).toString('hex'), hash = (await this.#slow(pass, salt)).toString('hex'); if (this.#auth) throw new Refused('ALREADY_CLAIMED'); this.#auth = { salt, hash, sessions: {} }; writeFileSync(this.#code, 'used\n'); return this.#session();
  }
  async login(pass: string) { const a = this.#auth; if (!a || typeof pass !== 'string' || pass.length > 200 || !timingSafeEqual(await this.#slow(pass, a.salt), Buffer.from(a.hash, 'hex'))) throw new Refused('WRONG_PASSPHRASE', 403); return this.#session(); }
  has(req: IncomingMessage) { const t = /(?:^|; )__Host-vault=([\w-]{43})/.exec(req.headers.cookie ?? '')?.[1]; return !!t && !!this.#auth && (this.#auth.sessions[sha(t)] ?? 0) > Date.now(); }
  forget() { if (this.#auth) { this.#auth.sessions = {}; this.#save(); } }
}

async function body(req: IncomingMessage, max: number) {
  const parts: Buffer[] = []; let n = 0; for await (const c of req) { n += (c as Buffer).length; if (n > max) throw new Refused('TOO_BIG', 413); parts.push(c as Buffer); }
  try { const v: unknown = JSON.parse(Buffer.concat(parts).toString() || '{}'); if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>; } catch { /* below */ }
  throw new Refused('BAD_JSON', 400);
}

/** Pages, then one POST route. Anything thrown becomes an answer that never contains the message or the body, because they could hold a secret. */
function serve(pages: Pages, dir: string, allow: (req: IncomingMessage) => number, api: (path: string, req: IncomingMessage, send: Send) => Promise<void>, seconds?: number) {
  const files = new Map(Object.entries({ ...pages, ...SHARED }).map(([p, [f, type]]) => [p, { type, data: readFileSync(join(dir, f)) }]));
  return harden(createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const path = (req.url ?? '').split('?')[0], send: Send = (code, v, more = {}) => { if (!res.headersSent) res.writeHead(code, { ...HEADERS, 'content-type': 'application/json', ...(code >= 400 ? { connection: 'close' } : {}), ...more }).end(JSON.stringify(v ?? { ok: true })); };
    try {
      const no = allow(req); if (no) return send(no, { error: no === 429 ? 'SLOW_DOWN' : 'NOT_FOUND' });
      const page = files.get(path); if (page) return void (req.method === 'GET' || req.method === 'HEAD' ? res.writeHead(200, { ...HEADERS, 'content-type': page.type + '; charset=utf-8' }).end(page.data) : send(405, { error: 'NO' }));
      if (!/^\/api\/[a-z]+\/[a-z]+$/.test(path)) return send(404, { error: 'NOT_FOUND' }); if (req.method !== 'POST') return send(405, { error: 'POST_ONLY' });
      if (req.headers['sec-fetch-site'] !== undefined && req.headers['sec-fetch-site'] !== 'same-origin') return send(403, { error: 'CROSS_SITE' });
      await api(path.slice(5), req, send);
    } catch (e) { if (e instanceof Refused) return send(e.code, { error: e.message }); console.error('request failed:', path, (e as Error).name); send(500, { error: 'BROKEN' }); }
  }), seconds);
}

export function ownerServer(vault: Vault, dir: string, pages: string, witnessUrl = '', now = Date.now) {
  const login = new Login(dir), limit = limiter(120, 300, now), guess = limiter(10, 20, now), cookie = (t: string, age: number) => '__Host-vault=' + t + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + age;
  const OWNER: Record<string, (b: In) => unknown> = {
    contract: async () => { await vault.tick(); return vault.view(); }, draft: () => vault.draft(), quit: () => vault.quit(),
    propose: b => vault.propose({ id: s(b.id), terms: b.terms as Terms, check: s(b.check), box: s(b.box), picture: b.picture as Picture }), proof: b => vault.prove(s(b.text), typeof b.day === 'number' ? b.day : undefined),
  };
  // Somebody who is logged in is never slowed down, so no flood can stand between the owner and QUIT.
  return serve({ '/': ['owner.html', 'text/html'], '/owner.js': ['owner.js', 'text/javascript'] }, pages, req => limit(caller(req)) || login.has(req) ? 0 : 429, async (path, req, send) => {
    const [kind, act] = path.split('/');
    if (kind === 'auth') {
      if (act === 'me') return send(200, { claimed: login.claimed, in: login.has(req), standIn: vault.standIn, witnessUrl });
      if (act === 'claim' || act === 'login') { if (!guess(caller(req))) return send(429, { error: 'SLOW_DOWN' }); const b = await body(req, 4096); return send(200, { ok: true }, { 'set-cookie': cookie(act === 'claim' ? await login.claim(s(b.code), s(b.pass)) : await login.login(s(b.pass)), WEEK / 1e3) }); }
      if (act === 'logout' && login.has(req)) { login.forget(); return send(200, { ok: true }, { 'set-cookie': cookie('', 0) }); }
    }
    if (kind !== 'owner') return send(404, { error: 'NOT_FOUND' }); if (!login.has(req)) return send(401, { error: 'LOG_IN' }); if (!Object.hasOwn(OWNER, act)) return send(404, { error: 'NOT_FOUND' });
    send(200, await OWNER[act](await body(req, act === 'propose' ? 9e6 : 4096)));
  }, 60);
}

/** Shut by itself unless a contract needs a witness, and shut on Fly as well until scripts/witness-door.mjs opens it. */
export function witnessServer(vault: Vault, pages: string, now = Date.now) {
  const limit = limiter(30, 120, now), WITNESS: Record<string, (id: string, proof: string, b: In) => unknown> = {
    state: async (id, proof) => { vault.witnessView(id, proof); await vault.tick(); return vault.witnessView(id, proof); }, accept: (id, proof) => vault.accept(id, proof), decline: (id, proof) => vault.decline(id, proof),
    review: (id, proof, b) => vault.review(id, proof, s(b.proofId), b.ok === true), open: (id, proof) => vault.open(id, proof),
  };
  return serve({ '/w': ['witness.html', 'text/html'], '/witness.js': ['witness.js', 'text/javascript'] }, pages, req => !limit(caller(req)) ? 429 : vault.wantsWitness ? 0 : 404, async (path, req, send) => {
    const act = path.startsWith('witness/') ? path.slice(8) : ''; if (!Object.hasOwn(WITNESS, act)) return send(404, { error: 'NOT_FOUND' }); const b = await body(req, 4096); send(200, await WITNESS[act](s(b.id), s(b.proof), b));
  });
}
