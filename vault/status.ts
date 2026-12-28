// The one service ELF may call. Two reads. It is handed getters, so it has nothing to write with.
import { createServer } from 'node:http';
import { harden, limiter } from './guard.ts';
import type { Status } from './rules.ts';
import type { Picture } from './vault.ts';

export const statusServer = (status: () => Status, picture: () => Picture | null) => { const limit = limiter(Infinity, 120); return harden(createServer((req, res) => {
  const path = (req.url ?? '').split('?')[0], known = path === '/status' || path === '/proof-of-life';
  const send = (code: number, body: object) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body)); };
  if (!limit('')) return send(429, { error: 'slow down' }); // one count for everybody: a caller inside Fly can fake its address
  if (!known) return send(404, { error: 'not here' });
  if (req.method !== 'GET') return send(405, { error: 'read only' });
  if (path === '/status') return send(200, status());
  const p = picture(); send(p ? 200 : 404, p ?? { error: 'no hostage' });
})); };
