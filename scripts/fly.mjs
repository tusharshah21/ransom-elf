// Shared by deploy.mjs and evidence.mjs: runs the Fly CLI, reads settings back from Fly, and stops when the budget is nearly used.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
export const ELF = 'ransom-elf', VAULT = 'ransom-vault', APP = '/home/sprite/app', DATA = '/home/sprite/data', org = process.argv[2]; if (!org) throw new Error('the first argument is the Fly organization');
const O = ['-o', org], local = join(homedir(), '.fly', 'bin', process.platform === 'win32' ? 'flyctl.exe' : 'flyctl'), bin = existsSync(local) ? local : 'fly';
export function run(args, quiet = false) { if (!quiet) console.log('> fly ' + args.join(' ').replace(/(gateway\/box\/)[\w-]+/g, '$1[private number]')); const r = spawnSync(bin, args, { encoding: 'utf8', maxBuffer: 1e8 }); return { code: r.status, out: r.stdout ?? '', err: r.stderr || (r.error ? String(r.error) : '') }; }
export const fly = (group, verb, ...rest) => { const r = run(['sprites', ...group.split(' '), ...(verb ? [verb] : []), ...O, ...rest]); if (r.code !== 0) throw new Error((r.err || r.out).trim().slice(0, 600)); return r.out; };
export const inside = (sprite, flags, ...c) => fly('exec', '', '-s', sprite, '--no-port-forward', '--no-stdin', ...flags, '--', ...c);
/** A Fly command that others can overlap. Gives back its exit code and what it printed. */
export const later = (...args) => new Promise(done => { let out = ''; const k = spawn(bin, ['sprites', ...args], { stdio: ['ignore', 'pipe', 'pipe'], timeout: 60e3 }); for (const s of [k.stdout, k.stderr]) s.on('data', d => { out += d; }); k.on('error', e => done({ code: -1, out: String(e) })); k.on('close', code => done({ code, out })); });
/** What Fly itself says about a Sprite: labels, limit, idle policy and the address of every service. */
export const facts = name => JSON.parse(fly('api', '', '/v1/sprites/' + name));
export const change = (name, body) => fly('api', '', '/v1/sprites/' + name, '-X', 'PUT', '-H', 'content-type: application/json', '-d', JSON.stringify(body));
/** Fly's usage at list price, in dollars, over 7 days. Fly reports late, so stop well before the real ceiling. */
export function spent(stop = 3.5) { // the ceiling is $4
  const by = {}; for (const u of JSON.parse(fly('usage', '', '--group-by', 'sprite', '--start', '7d', '--json')).usage) by[u.sprite_ref] = u.cpu_time_sec / 3600 * 0.0385 + u.reserved_memory_byte_sec / 1e9 / 3600 * 0.021875 + u.hot_storage_byte_sec / 2 ** 30 / 3600 * 0.000683 + (u.storage_byte_sec + (u.suspend_storage_byte_sec ?? 0)) / 2 ** 30 / 3600 * 0.000027 + u.storage_write_requests / 1000 * 0.005;
  const total = Object.values(by).reduce((a, b) => a + b, 0); console.log('Recorded usage at list price: $' + total.toFixed(4) + ' ' + JSON.stringify(by)); if (total >= stop) throw new Error('usage has reached $' + stop + '. Stopping.'); return { by, total };
}
/** Reaches a private port through the Fly login of whoever runs this. Returns a function that closes it. */
export async function tunnel(sprite, local, remote) {
  const k = spawn(bin, ['sprites', 'proxy', ...O, '-s', sprite, local + ':' + remote], { stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch('http://127.0.0.1:' + local + '/', { signal: AbortSignal.timeout(20e3) }); return () => k.kill(); } catch { await new Promise(r => setTimeout(r, 500)); } } k.kill(); throw new Error('no tunnel to ' + sprite);
}
