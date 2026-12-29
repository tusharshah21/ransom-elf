// NIBS on the real board, following a pretend session on THIS computer. The website is not involved: this serves the built page (npm run build first) with a few extra lines in it, and holds the relay.
// node hardware/desk.mjs [film]. Your own browser uses http://127.0.0.1:5305. The board uses the address this prints, and from outside this computer only the board's two questions are answered.
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { relay } from './relay.ts';

const PORT = Number(process.env.PORT ?? 5305), film = process.argv.includes('film'), handle = relay(), dist = fileURLToPath(new URL('../dist', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };

/** Runs in the page. It reads what the page shows about its own pretend session, sends numbers only, and presses the page's own QUIT when the button on the board was held. */
const follow = async film => {
  const o = document.createElement('output'); o.style.cssText = 'position:fixed;left:12px;top:52px;z-index:9;padding:6px 10px;background:#120c0a;color:#f0e6d6;font:16px monospace;pointer-events:none'; document.body.append(o);
  const pause = ms => new Promise(r => setTimeout(r, ms)), post = async x => { const r = await fetch('/api/board', { method: 'POST', body: JSON.stringify(x) }); if (!r.ok) throw new Error(r.status); return r.json(); };
  while (!window.elf?.perf?.ready) await pause(300);
  const { code } = await post({ do: 'pair', demo: true, film }); o.textContent = 'Board code (demo): ' + code; let last = '', at = 0, next = 0, n = 0, again = 0, mood = 'idle';
  for (;; await pause(500)) {
    const s = elf.vault.status(), tapes = elf.tapes(), times = tapes.reduce((a, t) => a + t.times, 0), end = s.warningEndsAt ?? s.deadlineAt;
    if (elf.quiet()) mood = 'quiet'; else if (tapes.length < n) mood = 'idle'; else if (times > again) mood = 'glare'; else if (tapes.length > n) mood = 'shifty'; n = tapes.length; again = times;
    const facts = { phase: s.phase, day: s.day, days: s.days, misses: s.misses, mood }, key = JSON.stringify(facts); if (Date.now() < (key === last ? next : at + 2000)) continue;
    try { const a = await post({ do: 'tell', code, demo: true, ...facts, left: end ? Math.max(0, Math.round((end - elf.vault.now()) / 1000)) : null }); last = key; at = Date.now(); next = at + a.next * 1000; if (a.end) { const q = document.querySelector('#props .stay'); if (!/^Pull/.test(q.textContent)) { q.click(); await pause(800); } q.click(); } }
    catch (e) { next = at = Date.now() + 5000; if (e.message === '404') { o.textContent = 'Board code expired. Reload the page.'; return; } }
  }
};
const page = () => readFileSync(join(dist, 'index.html'), 'utf8').replace('</body>', () => '<script type="module">(' + follow + ')(' + film + ')</script></body>');

createServer(async (q, r) => {
  const here = /^(::1|(::ffff:)?127\.0\.0\.1)$/.test(q.socket.remoteAddress ?? ''), path = decodeURI((q.url ?? '/').split('?')[0]), no = c => r.writeHead(c).end();
  if (path === '/api/board' && q.method === 'POST') { let s = ''; for await (const c of q) if ((s += c).length > 300) return no(413); if (!here && !/"do": ?"(look|end)"/.test(s)) return no(403); const a = handle(q.socket.remoteAddress, s); return r.writeHead(a.code, { 'content-type': 'application/json' }).end(JSON.stringify(a.body)); }
  if (!here || q.method !== 'GET') return no(403);
  if (path === '/' || path === '/index.html') return r.writeHead(200, { 'content-type': TYPES['.html'] }).end(page());
  const f = normalize(join(dist, path)); if (!f.startsWith(dist + sep) || !statSync(f, { throwIfNoEntry: false })?.isFile()) return no(404); r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); createReadStream(f).pipe(r);
}).listen(PORT, '0.0.0.0', () => { console.log('Open http://127.0.0.1:' + PORT + ' here' + (film ? ' (filming: a check every five seconds for ten minutes)' : '')); for (const [name, list] of Object.entries(networkInterfaces())) for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) console.log('For ELF in main.py, on the network "' + name + '": http://' + a.address + ':' + PORT); });
