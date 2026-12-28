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
  find(visit: string, v: number[]): Promise<{ text: string; date: string } | null>;
  keep(visit: string, real: boolean, v: number[], text: string, date: string): Promise<void>;
  forget(what: { visit: string } | 'ended contract' | 'old'): Promise<void>;
}
/** The sweep runs at least every 6 hours, so nothing outlives 24. */
export const MAX_AGE = 18 * 3600e3;
/** First guesses. scripts/tune.mjs replaces them once Pinecone answers. */
export const SAME = 0.86, KNOWN = 0.82;

type Call = (s: Service, path: string, body: string) => Promise<Response>;
export function memory(call: Call, file: boolean, now = Date.now): Memory {
  const at = (p: string) => '/indexes/' + INDEX + p, send = async (p: string, b: object) => (await call('pinecone', at(p), JSON.stringify(b))).json() as Promise<{ matches?: { score: number; metadata?: Record<string, unknown> }[] }>;
  const best = async (namespace: string, vector: number[], filter?: object) => (await send('/query', { namespace, vector, topK: 1, includeMetadata: true, ...(filter ? { filter } : {}) })).matches?.[0];
  return {
    file,
    async type(v) { const m = await best('archive', v); return m && m.score >= KNOWN ? { number: Number(m.metadata?.number), name: String(m.metadata?.name) } : null; },
    async find(visit, v) { if (!file) return null; const m = await best('visitors', v, { visit: { $eq: visit } }); return m && m.score >= SAME ? { text: String(m.metadata?.text), date: String(m.metadata?.date) } : null; },
    async keep(visit, real, values, text, date) { if (file) await send('/vectors/upsert', { namespace: 'visitors', vectors: [{ id: visit + '.' + now(), values, metadata: { visit, real, text, date, at: now() } }] }); },
    async forget(what) { if (file) await send('/vectors/delete', { namespace: 'visitors', filter: what === 'old' ? { $and: [{ real: { $eq: false } }, { at: { $lt: now() - MAX_AGE } }] } : what === 'ended contract' ? { real: { $eq: true } } : { visit: { $eq: what.visit } } }); },
  };
}
