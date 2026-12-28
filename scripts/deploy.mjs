// Creates (if missing) and fills exactly two Sprites. Limits, labels and the idle policy are set and read back before any code is sent.
// Use: node scripts/deploy.mjs <fly org> <owner time zone> <name of the folder in Box, or stand-in> [visitor-file, only after scripts/seed.mjs has said DELETE WORKS]
import { APP, DATA, ELF, VAULT, change, facts, fly, inside, spent } from './fly.mjs';
const [, tz, box, file] = process.argv.slice(2); if (!tz || !/^[\w-]+$/.test(box ?? '')) throw new Error('use: node scripts/deploy.mjs <fly org> <time zone> <name of the folder in Box, or stand-in>');
const must = (ok, what) => { if (!ok) throw new Error(what + '. Stopping.'); console.log('ok  ' + what.replace(/ is not /, ' is ')); };
const names = fly('list', '').split('\n').map(s => s.trim().split(/\s+/)[0]);
for (const [name, cents] of [[ELF, 275], [VAULT, 100]]) {
  if (!names.includes(name)) fly('create', '', name, '--label', name, '--max-cpus', '2', '--max-ram-gb', '2', '--idle-timeout', '30s', '--skip-console');
  fly('spend-limit set', '', name, String(cents / 100)); if (name === VAULT) change(VAULT, { config: { auto_idle: 'warm' } }); // a suspended Sprite saves its memory, which could hold V
  const f = facts(name); must(f.spend_limit?.amount_cents === cents, name + ' limit is not ' + cents + ' cents'); must(JSON.stringify(f.labels) === JSON.stringify([name]), name + ' label is not exactly ' + name); if (name === VAULT) must(f.config.auto_idle === 'warm', VAULT + ' is not set to stop completely when idle');
}
spent();
for (const s of [ELF, VAULT]) { must(Number(/^v(\d+)/.exec(inside(s, [], 'node', '--version').trim())?.[1]) >= 24, s + ' Node is not 24 or newer'); inside(s, [], 'sudo', '-n', 'rm', '-rf', APP); inside(s, [], 'mkdir', '-p', APP); }
fly('file push', '', '-r', '-p', './vault', './package.json', VAULT + ':' + APP + '/'); fly('file push', '', '-r', '-p', './elf', './dist', './package.json', ELF + ':' + APP + '/');
// Ports first, so Fly can say what their addresses are. Fly does not let the default `http` service be removed: it is pointed at a port where nothing listens.
for (const [name, port, what] of [['status', '8081', 'Read-only contract status for ELF'], ['witness', '8082', 'Pages for the witness, shut unless a contract needs them'], ['http', '9', 'Nothing']]) fly('services register', '', VAULT, name, '--port', port, '--description', what);
const witness = facts(VAULT).services.witness.public_url;
fly('services register', '', VAULT, 'owner', '--port', '8080', '--cwd', APP, '-e', 'VAULT_HOST=0.0.0.0', '-e', 'VAULT_DATA=' + DATA, '-e', 'WITNESS_URL=' + witness, ...(box === 'stand-in' ? [] : ['-e', 'BOX=' + box]), '--description', 'Pages for the owner. Private.', '--', 'node', 'vault/main.ts');
fly('config update', '', VAULT, '--private-service', 'owner', '--private-service', 'status', '--private-service', 'witness'); fly('config update', '', ELF, '--url-auth', 'public'); // the gate passed on 28 December 2026, see docs/EVIDENCE.md; witness-door.mjs opens the witness service
const at = facts(VAULT).services, owner = at.owner.public_url, status = at.status.internal_url; must(owner && status && witness, 'the addresses from Fly is not complete');
// The address of VAULT's Box connector, for the bolt cutters. ELF is refused there, and the address opens nothing by itself, but it is not printed.
const gate = box === 'stand-in' ? '' : inside(VAULT, [], 'node', '-e', "fetch('http://sprite.internal/v1/gateway/list').then(r=>r.json()).then(l=>console.log(l.connections.find(c=>c.provider==='box').gateway_base_url))").trim().replace(/\/$/, ''); if (box !== 'stand-in') must(/^http:\/\/[\w.-]+\/v1\/gateway\/box\/[\w-]+$/.test(gate), 'the address for the bolt cutters is not as expected');
fly('services register', '', ELF, 'http', '--port', '8080', '--cwd', APP, '-e', 'HOST=0.0.0.0', '-e', 'PORT=8080', '-e', 'VAULT_STATUS=' + status, '-e', 'OWNER_URL=' + owner + '/', '-e', 'GATEWAY=http://sprite.internal', '-e', 'USAGE=/home/sprite/nibs-usage.json', '-e', 'CUTTERS=/home/sprite/cutters-locked.json', ...(gate ? ['-e', 'BOX_GATE=' + gate] : []), ...(process.env.ALERT_URL ? ['-e', 'ALERT_URL=' + process.env.ALERT_URL] : []), ...(file === 'visitor-file' ? ['-e', 'VISITOR_FILE=on'] : []), ...(box === 'stand-in' ? ['-e', 'BOX_STAND_IN=1'] : []), '--', 'node', 'elf/server.ts');
if (!fly('grants list', '').includes('elf-reads-status')) fly('grants create', '', 'elf-reads-status', '--service', 'status', '--source-label', ELF, '--target-label', VAULT, '--description', 'ELF may read the contract status and nothing else');
if (!fly('automations list', '', VAULT).includes('daily')) fly('automations create', '', VAULT, 'daily', '--cron', '5 0 * * *', '--timezone', tz, '--wake', '--timeout', '1m'); // waking starts the service, and the service looks at the clock when it starts
if (file === 'visitor-file' && !fly('automations list', '', ELF).includes('sweep')) fly('automations create', '', ELF, 'sweep', '--cron', '0 */6 * * *', '--timezone', tz, '--wake', '--timeout', '1m'); // waking lets ELF delete old excuses
for (const [s, n] of [[VAULT, 'owner'], [ELF, 'http']]) fly('services restart', '', s, n);
console.log('Done.\nOwner page: ' + owner + '/\nELF, public: ' + facts(ELF).url + '\nStatus, inside only: ' + status + '\n' + fly('grants list', ''));
