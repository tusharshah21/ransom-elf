// Starts VAULT: `status` for ELF on 8081, `owner` for people on 8080. Two ports, so a grant for one can never reach the other.
import { join } from 'node:path';
import { folder } from './folder.ts';
import { box, github } from './gateway.ts';
import { ownerServer } from './owner.ts';
import { statusServer } from './status.ts';
import { Vault } from './vault.ts';

const dir = process.env.VAULT_DATA ?? 'data', host = process.env.VAULT_HOST ?? '127.0.0.1', boxFolder = process.env.BOX_FOLDER;
// With no Box folder named, this is a laptop. In production a missing connector is an error on each call, never a quiet fallback to the mock.
const files = boxFolder ? box(boxFolder) : folder(join(dir, 'mock-box'));
const vault = new Vault(dir, files, boxFolder ? github() : null);
statusServer(() => vault.status(), () => vault.picture()).listen(Number(process.env.STATUS_PORT ?? 8081), host);
ownerServer(vault, dir, join(import.meta.dirname, 'pages')).listen(Number(process.env.OWNER_PORT ?? 8080), host, () => console.log('VAULT is up. Storage: ' + files.name));
void vault.tick(); setInterval(() => void vault.tick(), 60e3); // the daily wake only has to start this program
