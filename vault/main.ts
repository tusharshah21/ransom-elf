// Starts VAULT: `status` for ELF on 8081, `owner` for people on 8080. Two ports, so a grant for one can never reach the other.
import { join } from 'node:path';
import { folder } from './folder.ts';
import { ownerServer } from './owner.ts';
import { statusServer } from './status.ts';
import { Vault } from './vault.ts';

const dir = process.env.VAULT_DATA ?? 'data', host = process.env.VAULT_HOST ?? '127.0.0.1', files = folder(join(dir, 'mock-box'));
const vault = new Vault(dir, files);
statusServer(() => vault.status(), () => vault.picture()).listen(Number(process.env.STATUS_PORT ?? 8081), host);
ownerServer(vault, dir, join(import.meta.dirname, 'pages')).listen(Number(process.env.OWNER_PORT ?? 8080), host, () => console.log('VAULT is up. Storage: ' + files.name));
void vault.tick();
