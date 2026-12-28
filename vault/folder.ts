// MOCK BOX for tests and for a laptop: a folder. Production uses box.ts.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Files } from './vault.ts';

export function folder(dir: string): Files {
  mkdirSync(dir, { recursive: true }); const safe = (n: string) => { if (!/^[\w.-]+$/.test(n)) throw new Error('bad name'); return join(dir, n); };
  return { name: 'MOCK: a folder on this computer, not Box', put: async (n, d) => { writeFileSync(safe(n), d); return n; }, get: async n => readFileSync(safe(n)), has: async n => existsSync(safe(n)) };
}
