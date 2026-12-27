// The hostage is sealed here before Box ever sees it. The key stays in this directory and nowhere else.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { closeSync, existsSync, fsyncSync, openSync, readFileSync, rmSync, writeFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';

function key(dir: string, create: boolean) {
  const f = join(dir, 'key');
  if (existsSync(join(dir, 'key.destroyed'))) throw new Error('the key was destroyed');
  if (!existsSync(f)) { if (!create) throw new Error('no key'); writeFileSync(f, randomBytes(32), { mode: 0o600, flag: 'wx' }); }
  return readFileSync(f);
}
export function seal(dir: string, plain: Buffer) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(dir, true), iv);
  return Buffer.concat([iv, c.update(plain), c.final(), c.getAuthTag()]);
}
export function open(dir: string, box: Buffer) {
  const d = createDecipheriv('aes-256-gcm', key(dir, false), box.subarray(0, 12), { authTagLength: 16 });
  d.setAuthTag(box.subarray(-16));
  return Buffer.concat([d.update(box.subarray(12, -16)), d.final()]);
}
/** Overwrites, then deletes. Platform checkpoints made earlier may still hold a copy: see SPEC.md. */
export function destroyKey(dir: string) {
  const f = join(dir, 'key');
  writeFileSync(join(dir, 'key.destroyed'), '');
  if (!existsSync(f)) return;
  const fd = openSync(f, 'r+'); try { writeSync(fd, randomBytes(32), 0, 32, 0); fsyncSync(fd); } finally { closeSync(fd); }
  rmSync(f);
}
