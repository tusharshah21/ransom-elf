// V, the half of the key that VAULT holds. Useless without W, which VAULT never sees.
import { createHash, randomBytes } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, openSync, readFileSync, rmSync, writeFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';

/** VAULT stores this hash of the witness's proof, never the proof itself. */
export const checkOf = (proof: string) => createHash('sha256').update(proof).digest('hex');
export function readShare(dir: string): Uint8Array<ArrayBuffer> {
  if (existsSync(join(dir, 'V.destroyed'))) throw new Error('V was destroyed');
  return new Uint8Array(readFileSync(join(dir, 'V')));
}
export function createShare(dir: string) {
  if (!existsSync(join(dir, 'V.destroyed')) && !existsSync(join(dir, 'V'))) writeFileSync(join(dir, 'V'), randomBytes(32), { mode: 0o600, flag: 'wx' });
  return readShare(dir);
}
/** Overwrites, then deletes. A platform checkpoint may still hold an old V: that is why the key is split. See SPEC.md. */
export function destroyShare(dir: string) {
  const f = join(dir, 'V');
  writeFileSync(join(dir, 'V.destroyed'), '');
  if (!existsSync(f)) return;
  const fd = openSync(f, 'r+'); try { writeSync(fd, randomBytes(32), 0, 32, 0); fsyncSync(fd); } finally { closeSync(fd); }
  rmSync(f);
}
