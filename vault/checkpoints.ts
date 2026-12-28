// A checkpoint of VAULT can bring back V, so none may exist when a contract starts. Fly lets every Sprite list and delete its own.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

export interface Saves { list(): Promise<string[]>; remove(id: string): Promise<void> }
const run = promisify(execFile), env = (...a: string[]) => run('/.sprite/bin/sprite-env', ['checkpoint', ...a], { timeout: 20e3 });
export const saves: Saves = {
  async list() { const v = JSON.parse((await env('list')).stdout) as { checkpoints?: { id?: unknown }[] }; if (!Array.isArray(v.checkpoints)) throw new Error('unexpected answer'); return v.checkpoints.map(c => String(c.id)); },
  async remove(id) { await env('delete', id); },
};
