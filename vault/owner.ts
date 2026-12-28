// VAULT's public service: the only place where a contract can be made, proved, judged, opened or quit. ELF has no grant for it.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import { join } from 'node:path';
import type { Terms } from './rules.ts';
import { Refused, type Picture, type Vault } from './vault.ts';

const PAGES: Record<string, [string, string]> = { '/': ['owner.html', 'text/html'], '/w': ['witness.html', 'text/html'], '/owner.js': ['owner.js', 'text/javascript'], '/witness.js': ['witness.js', 'text/javascript'], '/split.js': ['split.js', 'text/javascript'], '/page.css': ['page.css', 'text/css'] };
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

export function ownerServer(vault: Vault, dir: string, pages: string) {
  const login = new Login(dir), files = new Map(Object.entries(PAGES).map(([p, [f, type]]) => [p, { type, data: readFileSync(join(pages, f)) }]));
  type In = Record<string, unknown>; const s = (v: unknown) => typeof v === 'string' ? v : '', cookie = (t: string, age: number) => '__Host-vault=' + t + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + age;
  const OWNER: Record<string, (b: In) => unknown> = {
    contract: async () => { await vault.tick(); return vault.view(); }, draft: () => vault.draft(), quit: () => vault.quit(),
    propose: b => vault.propose({ id: s(b.id), terms: b.terms as Terms, check: s(b.check), box: s(b.box), picture: b.picture as Picture }), proof: b => vault.prove(s(b.text), typeof b.day === 'number' ? b.day : undefined),
  };
  const WITNESS: Record<string, (b: In) => unknown> = {
    state: async b => { vault.witnessView(s(b.id), s(b.proof)); await vault.tick(); return vault.witnessView(s(b.id), s(b.proof)); }, accept: b => vault.accept(s(b.id), s(b.proof)), decline: b => vault.decline(s(b.id), s(b.proof)),
    review: b => vault.review(s(b.id), s(b.proof), s(b.proofId), b.ok === true), open: b => vault.open(s(b.id), s(b.proof)),
  };
  return createServer(async (req, res) => {
    const path = (req.url ?? '').split('?')[0], send = (code: number, v: unknown, more = {}) => { res.writeHead(code, { ...HEADERS, 'content-type': 'application/json', ...more }).end(JSON.stringify(v ?? { ok: true })); };
    try {
      const page = files.get(path); if (page) return void (req.method === 'GET' || req.method === 'HEAD' ? res.writeHead(200, { ...HEADERS, 'content-type': page.type + '; charset=utf-8' }).end(page.data) : send(405, { error: 'NO' }));
      if (path === '/health') { await vault.tick(); return send(200, { ok: true }); } // the daily wake calls this; it can only let time pass
      const m = /^\/api\/(auth|owner|witness)\/([a-z]+)$/.exec(path); if (!m) return send(404, { error: 'NOT_FOUND' });
      if (req.method !== 'POST') return send(405, { error: 'POST_ONLY' });
      if (req.headers['sec-fetch-site'] !== undefined && req.headers['sec-fetch-site'] !== 'same-origin') return send(403, { error: 'CROSS_SITE' });
      if (m[1] === 'auth') {
        const b = await body(req, 4096);
        if (m[2] === 'me') return send(200, { claimed: login.claimed, in: login.has(req) });
        if (m[2] === 'claim' || m[2] === 'login') return send(200, { ok: true }, { 'set-cookie': cookie(m[2] === 'claim' ? await login.claim(s(b.code), s(b.pass)) : await login.login(s(b.pass)), WEEK / 1e3) });
        if (m[2] === 'logout' && login.has(req)) { login.forget(); return send(200, { ok: true }, { 'set-cookie': cookie('', 0) }); }
        return send(404, { error: 'NOT_FOUND' });
      }
      if (m[1] === 'owner' && !login.has(req)) return send(401, { error: 'LOG_IN' });
      const act = m[1] === 'owner' ? OWNER : WITNESS; if (!Object.hasOwn(act, m[2])) return send(404, { error: 'NOT_FOUND' });
      send(200, await act[m[2]](await body(req, m[2] === 'propose' ? 9e6 : 8192)));
    } catch (e) { if (e instanceof Refused) return send(e.code, { error: e.message }); console.error('request failed:', path, (e as Error).name); send(500, { error: 'BROKEN' }); } // never the message or the body: they could hold a secret
  });
}
