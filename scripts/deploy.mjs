// Creates and fills exactly two Sprites. Spend limits are set and read back before any code is sent. NOT RUN YET against a real account.
// Use: node scripts/deploy.mjs <fly org> <owner time zone> <box folder id>. Log in first with: fly auth login
import { spawnSync } from 'node:child_process';
const [org, tz, box] = process.argv.slice(2); if (!org || !tz || !box) throw new Error('use: node scripts/deploy.mjs <fly org> <time zone> <box folder id>');
const fly = (...a) => { console.log('> fly ' + a.join(' ')); const r = spawnSync('fly', a, { encoding: 'utf8' }); if (r.status !== 0) throw new Error((r.stderr || r.stdout || String(r.error)).trim()); return r.stdout; };
const O = ['-o', org], ELF = 'ransom-elf', VAULT = 'ransom-vault', APP = '/home/sprite/app', have = JSON.parse(fly('sprites', 'list', ...O, '--json')), names = (Array.isArray(have) ? have : have.sprites ?? []).map(s => s.name), on = (s, ...c) => fly('sprites', 'exec', ...O, '-s', s, '--no-port-forward', '--', ...c);
for (const [name, dollars] of [[ELF, '3'], [VAULT, '1']]) {
  if (!names.includes(name)) fly('sprites', 'create', ...O, name, '--label', name, '--max-cpus', '2', '--max-ram-gb', '2', '--idle-timeout', '30s', '--skip-console');
  fly('sprites', 'spend-limit', 'set', ...O, name, dollars); const back = fly('sprites', 'spend-limit', ...O, name); console.log(back); if (!new RegExp('\\$' + dollars + '(\\.00)?\\b').test(back)) throw new Error('the spend limit of ' + name + ' did not read back as $' + dollars + '. Stopping before anything is deployed.');
}
// A suspended Sprite saves its memory, which could hold V. VAULT must stop completely instead.
fly('sprites', 'api', '-o', org, '/v1/sprites/' + VAULT, '-X', 'PUT', '-H', 'content-type: application/json', '-d', '{"config":{"auto_idle":"warm"}}'); if (!/"auto_idle":\s*"warm"/.test(fly('sprites', 'api', '-o', org, '/v1/sprites/' + VAULT))) throw new Error('VAULT is not set to stop completely when idle. Stopping before anything is deployed.');
for (const s of [ELF, VAULT]) { const v = on(s, 'node', '--version').trim(); if (Number(/^v(\d+)/.exec(v)?.[1]) < 24) throw new Error(s + ' has Node ' + v + ', and 24 is needed'); on(s, 'mkdir', '-p', APP); }
fly('sprites', 'file', 'push', ...O, '-r', '-p', './vault', './package.json', VAULT + ':' + APP + '/'); fly('sprites', 'file', 'push', ...O, '-r', '-p', './elf', './dist', './package.json', ELF + ':' + APP + '/');
const owner = 'https://owner--' + VAULT + '--default--' + org + '.sprites.app/';
fly('sprites', 'services', 'register', ...O, VAULT, 'owner', '--port', '8080', '--cwd', APP, '-e', 'VAULT_HOST=0.0.0.0', '-e', 'VAULT_DATA=/home/sprite/data', '-e', 'BOX_FOLDER=' + box, '--', 'node', 'vault/main.ts'); fly('sprites', 'services', 'register', ...O, VAULT, 'status', '--port', '8081', '--needs', 'owner', '--description', 'Read-only contract status for ELF');
fly('sprites', 'services', 'register', ...O, ELF, 'http', '--port', '8080', '--cwd', APP, '-e', 'HOST=0.0.0.0', '-e', 'PORT=8080', '-e', 'VAULT_STATUS=http://status--' + VAULT + '.sprite.internal', '-e', 'OWNER_URL=' + owner, '--', 'node', 'elf/server.ts');
if (!fly('sprites', 'grants', 'list', ...O).includes('elf-reads-status')) fly('sprites', 'grants', 'create', ...O, 'elf-reads-status', '--service', 'status', '--source-label', ELF, '--target-label', VAULT, '--description', 'ELF may read the contract status and nothing else');
fly('sprites', 'config', 'update', ...O, VAULT, '--public-service', 'owner', '--private-service', 'status'); fly('sprites', 'config', 'update', ...O, ELF, '--url-auth', 'sprite'); // ELF stays private until the attacks have been run
if (!fly('sprites', 'automations', 'list', ...O, VAULT).includes('daily')) fly('sprites', 'automations', 'create', ...O, VAULT, 'daily', '--cron', '5 0 * * *', '--timezone', tz, '--exec', '--after', 'sleep_if_woken', '--timeout', '1m', '--', 'curl', '-sS', 'http://127.0.0.1:8080/health');
console.log('Done. Owner page: ' + owner + '\nThe setup code is only on VAULT. Read it yourself with: fly sprites exec -o ' + org + ' -s ' + VAULT + ' -- cat /home/sprite/data/setup-code');
