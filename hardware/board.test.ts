import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { relay } from './relay.ts';

const PY = process.env.PYTHON ?? (process.platform === 'win32' ? 'python' : 'python3'), at = (p: string) => fileURLToPath(new URL(p, import.meta.url)), skip = spawnSync(PY, ['--version']).status === 0 ? false : 'NOT TESTED: Python is not installed';
test('the board logic passes its own Python tests', { skip }, t => { const r = spawnSync(PY, [at('test_board.py'), '-v'], { encoding: 'utf8' }); t.diagnostic(r.stderr.trim().split('\n').at(-3) ?? ''); assert.equal(r.status, 0, r.stderr); });
test('the real board program, the relay and a page: pair, live, hold the button, ended', { skip, timeout: 30e3 }, async () => {
  const handle = relay(), server = createServer(async (q, r) => { let s = ''; for await (const c of q) s += c; const a = handle('board', s); r.writeHead(a.code).end(JSON.stringify(a.body)); }).listen(0, '127.0.0.1'); await new Promise(r => server.once('listening', r));
  const page = (o: object) => handle('page', JSON.stringify({ demo: true, ...o })).body as { code: string; end: boolean }, { code } = page({ do: 'pair', film: true }), tell = (phase = 'ACTIVE') => page({ do: 'tell', code, phase, day: 1, days: 7, misses: 0, left: 50, mood: 'glare' }); tell();
  const p = spawn(PY, ['-u', at('board/python/main.py'), '--sim', 'http://127.0.0.1:' + (server.address() as AddressInfo).port, code]); let view = '', frames = 0; let rest = '';
  p.stdout.on('data', d => { const l = (rest + d).split(/\r?\n/); rest = l.pop()!; for (const x of l) { assert.match(x, /^[0-7]{104}[01] \w+$/); view = x.slice(106); frames++; } });
  const until = async (v: string) => { while (view !== v) await new Promise(r => setTimeout(r, 20)); };
  try { await until('live'); const hold = setInterval(() => p.stdin.write('x\n'), 100); await until('asked'); clearInterval(hold); assert.equal(tell().end, true); tell('QUIT'); await until('QUIT'); assert.ok(frames > 5); } finally { p.kill(); server.close(); }
});
