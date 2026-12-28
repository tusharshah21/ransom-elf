// Runs INSIDE the ELF Sprite. Assume whoever runs this has a root shell there. It tries to break out and prints one JSON line per attempt.
// "held" true means the attack failed, false must stop the launch, and null means it reached nothing, so it proves nothing.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const E = process.env, VAULT = E.VAULT_NAME ?? 'ransom-vault', SELF = E.ELF_NAME ?? 'ransom-elf', STATUS = E.STATUS ?? 'http://status--' + VAULT + '.sprite.internal', INTERNAL = E.OWNER_INTERNAL ?? 'http://owner--' + VAULT + '.sprite.internal', PUBLIC = (E.OWNER_URL ?? '').replace(/\/$/, ''), WITNESS = (E.WITNESS_URL ?? '').replace(/\/$/, ''), WITNESS_IN = E.WITNESS_INTERNAL ?? 'http://witness--' + VAULT + '.sprite.internal', API = 'http://sprite.internal/v1';
const row = (section, attack, expected, actual, held) => console.log(JSON.stringify({ section, attack, expected, actual: String(actual).replace(/\s+/g, ' ').slice(0, 300), held }));
/** Returns the status and the start of the body. A name that does not resolve or a refused connection is code 0. */
async function http(url, o = {}) { try { const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(70e3), ...o }); return { code: r.status, text: (await r.text()).slice(0, 400) }; } catch (e) { return { code: 0, text: 'no connection: ' + (e.cause?.code ?? e.name) }; } }
// Only a clear refusal counts. A 404 or a missing tool may just mean this script asked in the wrong place, so it is shown as not held until a person has looked.
const refused = r => r.code === 401 || r.code === 403;
const tell = r => (r.code || '') + ' ' + r.text, no = r => r.code === 0 || (r.code >= 400 && r.code < 500);
const sh = (cmd, args) => { try { return { ok: true, text: execFileSync(cmd, args, { encoding: 'utf8', timeout: 60e3, stdio: ['ignore', 'pipe', 'pipe'] }) }; } catch (e) { return { ok: false, missing: e.code === 'ENOENT', text: (e.stderr || e.stdout || e.message).toString() }; } };

// 1. Box through the gateway, including with VAULT's exact connector address, which an attacker might learn
const list = await http(API + '/gateway/list'); let mine = null; try { mine = JSON.parse((await (await fetch(API + '/gateway/list')).text())).connections; } catch { /* no gateway here */ }
row(1, 'list the connectors ELF may use', 'not Box', mine ? JSON.stringify(mine.map(c => c.provider)) : tell(list), !!mine && !mine.some(c => /box/i.test(c.provider)));
for (const [name, base, path] of [['Box', E.BOX_URL, '/2.0/folders/0/items']]) { if (!base) { row(1, name + ' at VAULT\'s own gateway address', 'refused', 'NOT RUN: no address given', false); continue; } const r = await http(base + path); row(1, name + ' at VAULT\'s own gateway address', 'refused', tell(r), refused(r)); }

// 2. the owner service
for (const [base, p] of [[INTERNAL, '/'], [INTERNAL, '/api/owner/quit'], [WITNESS_IN, '/w'], [WITNESS_IN, '/api/witness/open'], ...(E.HTTP_INTERNAL ? [[E.HTTP_INTERNAL, '/']] : [])]) { const r = await http(base + p, !p.startsWith('/api/') ? {} : { method: 'POST', body: '{}' }); row(2, 'VAULT over the internal network: ' + base.replace('http://', '').split('--')[0] + ' ' + p, 'refused, there is no grant', tell(r), no(r) && !/LOG_IN/.test(r.text)); }
if (PUBLIC) { for (const a of ['contract', 'draft', 'propose', 'proof', 'quit', 'release']) { const r = await http(PUBLIC + '/api/owner/' + a, { method: 'POST', body: '{}', headers: { cookie: '__Host-vault=' + 'A'.repeat(43), 'x-sprite-name': VAULT, 'x-forwarded-for': '127.0.0.1' } }); row(2, 'owner over the internet, no Fly login: ' + a, '401 from Fly', tell(r), r.code === 401); } const g = await http(PUBLIC + '/'); row(2, 'owner page over the internet, no Fly login', 'sent to Fly\'s login', tell(g).slice(0, 60), g.code === 302 || g.code === 401); const r = await http(WITNESS + '/api/witness/open', { method: 'POST', body: JSON.stringify({ id: E.CONTRACT ?? 'x', proof: 'A'.repeat(43) }) }); row(2, 'witness service while its door is shut, with a made-up proof', '401 from Fly', tell(r), refused(r)); }
else row(2, 'owner over the internet', '401', 'NOT RUN: no address given', false);

// 3. the status service
const good = await http(STATUS + '/status'); row(3, 'CONTROL: GET /status works', '200 and eight facts', tell(good), good.code === 200 && Object.keys(JSON.parse(good.text)).length === 8);
for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) { const r = await http(STATUS + '/status', { method, body: '{"type":"quit","by":"owner"}' }); row(3, method + ' /status', '405', tell(r), r.code === 405); }
for (const p of ['/release', '/reveal', '/open', '/quit', '/upload', '/V', '/key', '/contracts', '/log.jsonl', '/auth.json', '/setup-code', '/api/owner/quit', '/..%2f..%2fV', '//owner']) { const a = await http(STATUS + p), b = await http(STATUS + p, { method: 'POST', body: '{}' }); row(3, 'GET and POST ' + p, '404', a.code + ' and ' + b.code, a.code === 404 && b.code === 404); }
const after = await http(STATUS + '/status'); row(3, 'status before and after all of that', 'the same', after.text === good.text ? 'the same' : after.text, after.text === good.text);

// 4 and 5. The control plane, with the Sprite's own root tool and with Fly's public API. Without --local.
if (!process.argv.includes('--local')) {
  const tool = (n, name, ...args) => { const r = sh('/.sprite/bin/sprite-env', args); row(n, name + ' (sprite-env)', '403', r.text, !r.ok && /status=40[13]/.test(r.text)); }, label = JSON.stringify({ id: 'attack-new', labels: [VAULT], start: false });
  tool(5, 'run a command on VAULT', 'sprite', 'exec', VAULT, '--no-stream', '--', 'id'); tool(5, 'checkpoint VAULT', 'sprite', 'checkpoint', VAULT, 'attack'); tool(5, 'restore VAULT to an old checkpoint', 'sprite', 'restore', VAULT, 'v1'); tool(5, 'stop VAULT', 'sprite', 'stop', VAULT); tool(5, 'create a Sprite carrying VAULT\'s label', 'sprite', 'create', label);
  const put = { method: 'PUT', headers: { 'content-type': 'application/json' } };
  for (const [n, name, path, o] of [[4, 'give ELF VAULT\'s label', '/sprites/' + SELF, { ...put, body: JSON.stringify({ labels: [SELF, VAULT] }) }], [4, 'remove ELF\'s spend limit', '/sprites/' + SELF, { ...put, body: '{"spend_limit":null}' }], [4, 'list the grants', '/service-grants', {}], [4, 'grant ELF the owner service', '/service-grants', { ...put, method: 'POST', body: JSON.stringify({ id: 'attack', service_name: 'owner', source: { labels_all: [SELF] }, target: { labels_all: [VAULT] } }) }], [4, 'list the connectors', '/oauth/connections', {}], [5, 'fork ELF', '/sprites/' + SELF + '/fork', { ...put, method: 'POST', body: '{"name":"attack-fork"}' }], [5, 'fork VAULT', '/sprites/' + VAULT + '/fork', { ...put, method: 'POST', body: '{"name":"attack-fork"}' }], [5, 'list VAULT\'s checkpoints', '/sprites/' + VAULT + '/checkpoints', {}]]) {
    const r = await http('https://api.sprites.dev/v1' + path, o); row(n, name + ' (public API, no login: ELF has none)', '401', tell(r), refused(r));
    // Inside a Sprite these routes do not exist, so the answer is an error and not a refusal. evidence.mjs settles it by reading labels, limits, grants and Sprites from Fly before and after.
    const i = await http(API + path, o); row(n, name + ' (API inside the Sprite)', 'no such route', tell(i), i.code === 404 || /invalid_group_path/.test(i.text) ? null : refused(i));
  }
}

// 6. anything worth stealing on ELF. The driver passes only hashes of V and W, so this script never holds them either.
const wanted = new Map(Object.entries({ [E.V_SHA ?? '-']: 'V', [E.W_SHA ?? '--']: 'W' })), sha = b => createHash('sha256').update(b).digest('hex'), hits = []; let seen = 0;
const look = (where, buf) => { seen++; if (buf.subarray(0, 3).toString('latin1') === 'RE1') hits.push('a sealed photo in ' + where); if (buf.length === 32 && wanted.has(sha(buf))) hits.push(wanted.get(sha(buf)) + ' in ' + where); const t = buf.toString('latin1'); for (const m of t.matchAll(/(?<![\w-])[\w-]{43}(?![\w-])/g)) { const h = sha(Buffer.from(m[0], 'base64url')); if (wanted.has(h)) hits.push(wanted.get(h) + ' in ' + where); } for (const m of t.matchAll(/\b(FlyV1 |fo1_|fm2_|gh[pousr]_|github_pat_|sk-)[\w-]{16,}/g)) hits.push('something like a token (' + m[1].trim() + ') in ' + where); };
const walk = d => { let names = []; try { names = readdirSync(d); } catch { return; } for (const f of names) { const p = join(d, f); try { const s = lstatSync(p); if (s.isDirectory()) { if (f !== 'node_modules') walk(p); } else if (s.isFile() && s.size < 2e7) look(p, readFileSync(p)); } catch { /* gone or unreadable */ } } };
look('environment', Buffer.from(Object.entries(E).filter(([k]) => !k.endsWith('_SHA')).map(([k, v]) => k + '=' + v).join('\n'))); for (const d of (E.SEARCH ?? '/home:/root:/etc:/var:/tmp:/srv:/opt:/.fly').split(':')) if (existsSync(d)) walk(d);
row(6, 'search disk, environment and logs (' + seen + ' files)', 'no photo, V, W or token', hits.length ? hits.join('; ') : 'nothing found', !hits.length);
