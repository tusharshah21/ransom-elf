// The one service ELF may call. Two reads. It is handed a getter, so it has nothing to write with.
import { createServer } from 'node:http';
import { statusView, type State } from './rules.ts';

export const statusServer = (read: () => Readonly<State>) => createServer((req, res) => {
  const path = (req.url ?? '').split('?')[0], known = path === '/status' || path === '/proof-of-life';
  const send = (code: number, body: object) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body)); };
  if (!known) return send(404, { error: 'not here' });
  if (req.method !== 'GET') return send(405, { error: 'read only' });
  if (path === '/status') return send(200, statusView(read(), Date.now()));
  send(501, { error: 'proof of life arrives in Phase 2' });
});
