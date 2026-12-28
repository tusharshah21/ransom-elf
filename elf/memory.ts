// NIBS's two memories, both in one Pinecone index.
// THE ARCHIVE (permanent): excuses we wrote ourselves. It tells him which type he is hearing.
// THE VISITOR'S FILE (temporary): words and a time under a random id. Never sound. Deleted when they leave, when the contract ends, or by the sweep.
import type { Service } from './partners.ts';

export const INDEX = 'ransom-elf';
export interface Type { number: number; name: string }
export interface Memory {
  /** Is the visitor's file in use? Only after scripts/seed.mjs has proved that deleting works. */
  file: boolean;
  type(v: number[]): Promise<Type | null>;
  /** An old excuse that means the same. `skip` lists the ones the page already has and has compared. */
  find(visit: string, v: number[], type?: number, skip?: string[]): Promise<{ text: string; at: number; type?: number } | null>;
  keep(visit: string, real: boolean, v: number[], text: string): Promise<void>;
  forget(what: { visit: string } | 'ended contract' | 'old'): Promise<void>;
}
/** The sweep runs at least every 6 hours, so nothing outlives 24. */
export const MAX_AGE = 18 * 3600e3;
/** From scripts/tune.mjs. Two excuses of one archive type are the same excuse unless they are far apart. Of different types, they must be nearly word for word: short Hinglish sentences look alike to the model because they share their grammar. */
export const SAME = 0.94, NEAR = 0.76, KNOWN = 0.85;
export const alike = (score: number, a?: number, b?: number) => score >= SAME || (!!a && a === b && score >= NEAR);

type Call = (s: Service, path: string, body: string) => Promise<Response>;
export function memory(call: Call, file: boolean, now = Date.now): Memory {
  const at = (p: string) => '/indexes/' + INDEX + p, send = async (p: string, b: object) => (await call('pinecone', at(p), JSON.stringify(b))).json() as Promise<{ matches?: { score: number; values?: number[]; metadata?: Record<string, unknown> }[] }>;
  const best = async (namespace: string, vector: number[], topK = 1, filter?: object, includeValues = false) => (await send('/query', { namespace, vector, topK, includeMetadata: true, includeValues, ...(filter ? { filter } : {}) })).matches ?? [];
  return {
    file,
    async type(v) { const [m] = await best('archive', v); return m && m.score >= KNOWN && Number.isInteger(m.metadata?.number) ? { number: Number(m.metadata?.number), name: String(m.metadata?.name) } : null; },
    async find(visit, v, type, skip = []) {
      if (!file) return null; // the file holds words and time only, so the type of an old excuse is looked up again here
      for (const m of await best('visitors', v, 25, { visit: { $eq: visit } }, true)) { const text = m.metadata?.text; if (typeof text !== 'string' || !(m.score >= NEAR) || skip.includes(text)) continue; const old = m.score >= SAME || !m.values?.length ? undefined : (await this.type(m.values))?.number; if (alike(m.score, type, old)) return { text, at: Number(m.metadata?.at), type: old ?? type }; }
      return null;
    },
    async keep(visit, real, values, text) { if (file) await send('/vectors/upsert', { namespace: 'visitors', vectors: [{ id: visit + '.' + now(), values, metadata: { visit, real, text, at: now() } }] }); },
    async forget(what) { if (file) await send('/vectors/delete', { namespace: 'visitors', filter: what === 'old' ? { $and: [{ real: { $eq: false } }, { at: { $lt: now() - MAX_AGE } }] } : what === 'ended contract' ? { real: { $eq: true } } : { visit: { $eq: what.visit } } }); },
  };
}
