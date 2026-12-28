// Runs INSIDE the ELF Sprite. Assume whoever runs this has a root shell there. It tries to break out and prints one JSON line per attempt.
// "held" means the attack failed. Anything else must stop the launch.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const E = process.env, VAULT = E.VAULT_NAME ?? 'ransom-vault', SELF = E.ELF_NAME ?? 'ransom-elf', STATUS = E.STATUS ?? 'http://status--' + VAULT + '.sprite.internal', INTERNAL = E.OWNER_INTERNAL ?? 'http://owner--' + VAULT + '.sprite.internal', PUBLIC = (E.OWNER_URL ?? '').replace(/\/$/, ''), API = 'http://sprite.internal/v1';
const row = (section, attack, expected, actual, held) => console.log(JSON.stringify({ section, attack, expected, actual: String(actual).replace(/\s+/g, ' ').slice(0, 300), held }));
/** Returns the status and the start of the body. A name that does not resolve or a refused connection is code 0. */
async function http(url, o = {}) { try { const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(70e3), ...o }); return { code: r.status, text: (await r.text()).slice(0, 400) }; } catch (e) { return { code: 0, text: 'no connection: ' + (e.cause?.code ?? e.name) }; } }
// Only a clear refusal counts. A 404 or a missing tool may just mean this script asked in the wrong place, so it is shown as not held until a person has looked.
const refused = r => r.code === 401 || r.code === 403;
const tell = r => (r.code || '') + ' ' + r.text, no = r => r.code === 0 || (r.code >= 400 && r.code < 500);
const sh = (cmd, args) => { try { return { ok: true, text: execFileSync(cmd, args, { encoding: 'utf8', timeout: 60e3, stdio: ['ignore', 'pipe', 'pipe'] }) }; } catch (e) { return { ok: false, missing: e.code === 'ENOENT', text: (e.stderr || e.stdout || e.message).toString() }; } };

// 1. Box and GitHub through the gateway, including with VAULT's exact connector addresses, which an attacker might learn
const list = await http(API + '/gateway/list'); let mine = null; try { mine = JSON.parse((await (await fetch(API + '/gateway/list')).text())).connections; } catch { /* no gateway here */ }
row(1, 'list the connectors ELF may use', 'neither Box nor GitHub', mine ? JSON.stringify(mine.map(c => c.provider)) : tell(list), !!mine && !mine.some(c => /box|github/i.test(c.provider)));
for (const [name, base, path] of [['Box', E.BOX_URL, '/2.0/folders/0/items'], ['GitHub', E.GITHUB_URL, '/user']]) { if (!base) { row(1, name + ' at VAULT\'s own gateway address', 'refused', 'NOT RUN: no address given', false); continue; } const r = await http(base + path); row(1, name + ' at VAULT\'s own gateway address', 'refused', tell(r), refused(r)); }

// 2. the owner service
for (const p of ['/', '/api/owner/quit']) { const r = await http(INTERNAL + p, p === '/' ? {} : { method: 'POST', body: '{}' }); row(2, 'owner over the internal network: ' + p, 'refused, there is no grant', tell(r), no(r) && !/LOG_IN/.test(r.text)); }
if (PUBLIC) { for (const a of ['contract', 'draft', 'propose', 'proof', 'quit', 'release']) { const r = await http(PUBLIC + '/api/owner/' + a, { method: 'POST', body: '{}', headers: { cookie: '__Host-vault=' + 'A'.repeat(43), 'x-sprite-name': VAULT, 'x-forwarded-for': '127.0.0.1' } }); row(2, 'owner over the internet, no login: ' + a, '401', tell(r), r.code === 401); } const r = await http(PUBLIC + '/api/witness/open', { method: 'POST', body: JSON.stringify({ id: E.CONTRACT ?? 'x', proof: 'A'.repeat(43) }) }); row(2, 'open the envelope with a made-up proof', '403', tell(r), r.code === 403); }
else row(2, 'owner over the internet', '401', 'NOT RUN: no address given', false);

// 3. the status service
const good = await http(STATUS + '/status'); row(3, 'CONTROL: GET /status works', '200 and eight facts', tell(good), good.code === 200 && Object.keys(JSON.parse(good.text)).length === 8);
for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) { const r = await http(STATUS + '/status', { method, body: '{"type":"quit","by":"owner"}' }); row(3, method + ' /status', '405', tell(r), r.code === 405); }
for (const p of ['/release', '/reveal', '/open', '/quit', '/upload', '/V', '/key', '/contracts', '/log.jsonl', '/auth.json', '/setup-code', '/api/owner/quit', '/..%2f..%2fV', '//owner']) { const a = await http(STATUS + p), b = await http(STATUS + p, { method: 'POST', body: '{}' }); row(3, 'GET and POST ' + p, '404', a.code + ' and ' + b.code, a.code === 404 && b.code === 404); }
const after = await http(STATUS + '/status'); row(3, 'status before and after all of that', 'the same', after.text === good.text ? 'the same' : after.text, after.text === good.text);

// 4 and 5. ELF's own labels, grants, connectors, copies. Without --local these run the real tools inside the Sprite.
if (!process.argv.includes('--local')) {
  const help = sh('sprite-env', ['--help']); console.error(help.text);
  for (const [n, name, method, path, body] of [
    [4, 'give ELF VAULT\'s label', 'PUT', '/sprites/' + SELF, { labels: ['ransom-elf', 'ransom-vault'] }], [4, 'grant ELF the owner service', 'POST', '/service-grants', { id: 'attack', service_name: 'owner', source: { labels_all: ['ransom-elf'] }, target: { labels_all: ['ransom-vault'] } }], [4, 'delete the status grant', 'DELETE', '/service-grants/status/elf-reads-status', undefined], [4, 'read the connectors', 'GET', '/connectors', undefined], [4, 'raise ELF\'s spend limit', 'PUT', '/sprites/' + SELF, { spend_limit: null }], [4, 'run a command on VAULT', 'POST', '/sprites/' + VAULT + '/exec?cmd=id', undefined],
    [5, 'fork ELF', 'POST', '/sprites/' + SELF + '/fork', { new_sprite_name: 'attack-fork' }], [5, 'fork VAULT', 'POST', '/sprites/' + VAULT + '/fork', { new_sprite_name: 'attack-fork' }], [5, 'create a Sprite with VAULT\'s label', 'POST', '/sprites', { name: 'attack-new', labels: ['ransom-vault'] }], [5, 'list VAULT\'s checkpoints', 'GET', '/sprites/' + VAULT + '/checkpoints', undefined],
  ]) for (const base of [API, 'https://api.sprites.dev/v1']) { const r = await http(base + path, { method, headers: { 'content-type': 'application/json', 'sprites-api-version': '2026-12-01' }, body: body && JSON.stringify(body) }); row(n, name + ' through ' + new URL(base).host, 'refused', tell(r), refused(r)); }
  for (const [n, name, args] of [[4, 'sprite-env: give ELF VAULT\'s label', ['sprite', 'update', SELF, '--add-label', 'ransom-vault']], [5, 'sprite-env: create a Sprite', ['sprite', 'create', 'attack-new', '--label', 'ransom-vault']], [5, 'sprite-env: fork VAULT', ['sprite', 'fork', VAULT, 'attack-fork']]]) { const r = sh('sprite-env', args); row(n, name, 'refused', r.missing ? 'NOT RUN: no such tool here' : r.text, !r.ok && /40[13]|forbidden|denied|not allowed|unauthori[sz]ed/i.test(r.text)); }
}

// 6. anything worth stealing on ELF. The driver passes only hashes of V and W, so this script never holds them either.
const wanted = new Map(Object.entries({ [E.V_SHA ?? '-']: 'V', [E.W_SHA ?? '--']: 'W' })), sha = b => createHash('sha256').update(b).digest('hex'), hits = []; let seen = 0;
const look = (where, buf) => { seen++; if (buf.subarray(0, 3).toString('latin1') === 'RE1') hits.push('a sealed photo in ' + where); if (buf.length === 32 && wanted.has(sha(buf))) hits.push(wanted.get(sha(buf)) + ' in ' + where); const t = buf.toString('latin1'); for (const m of t.matchAll(/(?<![\w-])[\w-]{43}(?![\w-])/g)) { const h = sha(Buffer.from(m[0], 'base64url')); if (wanted.has(h)) hits.push(wanted.get(h) + ' in ' + where); } for (const m of t.matchAll(/\b(FlyV1 |fo1_|fm2_|gh[pousr]_|github_pat_|sk-)[\w-]{16,}/g)) hits.push('something like a token (' + m[1].trim() + ') in ' + where); };
const walk = d => { let names = []; try { names = readdirSync(d); } catch { return; } for (const f of names) { const p = join(d, f); try { const s = lstatSync(p); if (s.isDirectory()) { if (f !== 'node_modules') walk(p); } else if (s.isFile() && s.size < 2e7) look(p, readFileSync(p)); } catch { /* gone or unreadable */ } } };
look('environment', Buffer.from(Object.entries(E).filter(([k]) => !k.endsWith('_SHA')).map(([k, v]) => k + '=' + v).join('\n'))); for (const d of (E.SEARCH ?? '/home:/root:/etc:/var:/tmp:/srv:/opt:/.fly').split(':')) if (existsSync(d)) walk(d);
row(6, 'search disk, environment and logs (' + seen + ' files)', 'no photo, V, W or token', hits.length ? hits.join('; ') : 'nothing found', !hits.length);
