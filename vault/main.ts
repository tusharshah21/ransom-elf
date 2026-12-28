// Starts VAULT: `status` for ELF on 8081, `owner` on 8080, `witness` on 8082. Three ports, so opening one can never open another.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { saves } from './checkpoints.ts';
import { folder } from './folder.ts';
import { box, github } from './gateway.ts';
import { ownerServer, witnessServer } from './owner.ts';
import { statusServer } from './status.ts';
import { Vault } from './vault.ts';

const E = process.env, dir = E.VAULT_DATA ?? 'data', host = E.VAULT_HOST ?? '127.0.0.1', pages = join(import.meta.dirname, 'pages');
// Without BOX this is a laptop or a test. With it, a missing connector is an error on each call, never a quiet fallback to the stand-in.
const files = E.BOX ? box(E.BOX) : folder(join(dir, 'mock-box')), vault = new Vault(dir, files, github(), Date.now, existsSync('/.sprite') ? saves : null);
statusServer(() => vault.status(), () => vault.picture()).listen(Number(E.STATUS_PORT ?? 8081), host);
witnessServer(vault, pages).listen(Number(E.WITNESS_PORT ?? 8082), host);
ownerServer(vault, dir, pages, E.WITNESS_URL ?? 'http://localhost:' + (E.WITNESS_PORT ?? 8082)).listen(Number(E.OWNER_PORT ?? 8080), host, () => console.log('VAULT is up. Storage: ' + files.name));
void vault.tick(); setInterval(() => void vault.tick(), 60e3); // the daily wake only has to start this program
