// MOCK BOX for tests and for a laptop: a folder. Like Box, it never overwrites a name that exists. Production uses gateway.ts.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Files } from './vault.ts';

export function folder(dir: string): Files {
  mkdirSync(dir, { recursive: true }); const safe = (n: string) => { if (!/^[\w.-]+$/.test(n)) throw new Error('bad name'); return join(dir, n); };
  return { name: 'MOCK: a folder on this computer, not Box', put: async (n, d) => { writeFileSync(safe(n), d, { flag: 'wx' }); return n; }, get: async n => readFileSync(safe(n)), list: async prefix => readdirSync(dir).filter(n => n.startsWith(prefix)).map(name => ({ name, id: name })) };
}
