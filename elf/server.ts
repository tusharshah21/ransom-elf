// ELF's only server. It hands out the room and passes on two read-only facts from VAULT. It holds no key, no photo and no route that changes anything.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';

const TYPES: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css' };
const HEADERS = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };

/** VAULT may be asleep, so the first call can be slow or fail. Each answer is kept for a minute: every call can wake VAULT and cost money. */
export function reader(base: string, ask: typeof fetch = fetch, now = Date.now, tries = 3, pause = 1500) {
  const kept = new Map<string, { at: number; v: Promise<unknown> }>();
  return (path: '/status' | '/proof-of-life') => {
    const old = kept.get(path); if (old && now() - old.at < 60e3) return old.v;
    const v = (async () => { for (let i = 1; ; i++) try { const r = await ask(base + path, { signal: AbortSignal.timeout(20e3), redirect: 'error' }); if (r.status === 404) return null; if (!r.ok) throw new Error(String(r.status)); return await r.json() as unknown; } catch (e) { if (i >= tries) throw e; await new Promise(r => setTimeout(r, pause * i)); } })();
    kept.set(path, { at: now(), v }); v.catch(() => kept.delete(path)); return v;
  };
}

export function elfServer(dist: string, facts: string, owner: string, standIn = false) {
  const files = new Map<string, Buffer>(), walk = (d: string, at: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p, at + f + '/'); else files.set(at + f, readFileSync(p)); } }; walk(dist, '/');
  const read = reader(facts);
  return createServer(async (req, res) => {
    const path = (req.url ?? '').split('?')[0], json = (code: number, v: unknown) => { res.writeHead(code, { ...HEADERS, 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(v)); };
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(405, { error: 'read only' });
    if (path === '/api/live') { try { const [status, picture] = await Promise.all([read('/status'), read('/proof-of-life')]); return json(200, { owner, status, picture, ...(standIn ? { standIn } : {}) }); } catch { return json(503, { owner, error: 'VAULT did not answer' }); } }
    const file = files.get(path === '/' ? '/index.html' : path); if (!file) return json(404, { error: 'not here' });
    res.writeHead(200, { ...HEADERS, 'content-type': TYPES[path === '/' ? 'html' : path.split('.').at(-1)!] ?? 'application/octet-stream', 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' }).end(file);
  });
}
if (import.meta.main) elfServer('dist', process.env.VAULT_STATUS ?? 'http://127.0.0.1:8081', process.env.OWNER_URL ?? 'http://localhost:8080/', !!process.env.BOX_STAND_IN).listen(Number(process.env.PORT ?? 8082), process.env.HOST ?? '127.0.0.1', () => console.log('ELF is up'));
