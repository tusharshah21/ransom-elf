// The outside services NIBS uses, each through Fly's connector gateway, so ELF never holds a key. Any failure throws and the caller falls back.
import { memory, type Memory } from './memory.ts';

export interface Partners { memory: Memory; /** Are the ears connected? */ ready(): Promise<boolean>; hear(audio: Uint8Array, type: string): Promise<string>; embed(texts: string[]): Promise<number[][]>; write(rules: string, facts: string): Promise<{ line: string; distress: boolean; /** Is it about their body, health, money or grief? */ tender?: boolean; /** Which old excuse this is again, counted from 1. 0 for none. */ same_as?: number }>; /** One promise for each part, in order, all started at once. */ speak(parts: string[], calm: boolean): Promise<Uint8Array>[] }
export type Service = 'deepgram' | 'pinecone' | 'gemini';

// ponytail: my pick until Tushar chooses from the auditions.
export const VOICE = 'aura-2-draco-en', CALM_VOICE = 'aura-2-athena-en';
// Fly's connector refuses Google's newer Interactions route, so this is generateContent.
export const BRAINS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
/** How long the first model has before the second is asked as well. */
const PATIENCE = 900;
const SCHEMA = { type: 'object', properties: { same_as: { type: 'integer', description: 'The number of the old excuse that gives the same reason. 0 if none, or if there are no old excuses.' }, line: { type: 'string' }, distress: { type: 'boolean' }, tender: { type: 'boolean' } }, required: ['same_as', 'line', 'distress', 'tender'] };

/** Fly's connector holds speech back until all of it is made, so a long line is asked for in sentences, side by side. */
export function pieces(text: string) { const out: string[] = []; for (const s of text.trim().split(/(?<=[.!?])\s+/)) if (out.length && out.at(-1)!.length < 20) out[out.length - 1] += ' ' + s; else out.push(s); return out.filter(Boolean); }

const MOST = 4e6;
/** The whole answer, unless it is absurdly large. */
async function whole(r: Response) { const all: Uint8Array[] = []; let n = 0; for await (const c of r.body ?? []) { if ((n += c.length) > MOST) throw new Error('an answer that never ends'); all.push(c); } return new Response(Buffer.concat(all)); }

/** `allow` counts one call against the day's budget and throws when it is spent. */
export function partners(gateway: string, allow: (s: Service) => void, ask: typeof fetch = fetch, now = Date.now, file = false, /** Recordings of his set phrases, by their text. */ set: ReadonlyMap<string, Uint8Array> = new Map()): Partners {
  let list: { at: number; v: Promise<Map<string, string>> } | null = null;
  const bases = () => { if (list && now() - list.at < 60e3) return list.v; const v = (async () => { const r = await ask(gateway + '/v1/gateway/list', { signal: AbortSignal.timeout(3e3) }); if (!r.ok) throw new Error('gateway ' + r.status); const l = await (await whole(r)).json() as { connections?: { provider: string; gateway_base_url: string }[] }; return new Map((l.connections ?? []).map(c => [c.provider, c.gateway_base_url.replace(/\/$/, '')])); })(); list = { at: now(), v }; v.catch(() => { list = null; }); return v; };
  async function call(s: Service, path: string, body: string | Uint8Array<ArrayBuffer>, type = 'application/json', more: Record<string, string> = {}, ms = 6e3) {
    const base = (await bases()).get(s); if (!base) throw new Error(s + ' is not connected'); allow(s);
    const r = await ask(base + path, { method: 'POST', headers: { 'content-type': type, ...more }, body, signal: AbortSignal.timeout(ms), redirect: 'error' }); if (!r.ok) throw new Error(s + ' ' + r.status); return whole(r);
  }
  const sound = async (text: string, calm: boolean) => new Uint8Array(await (await call('deepgram', '/v1/speak?model=' + (calm ? CALM_VOICE : VOICE) + '&encoding=mp3&mip_opt_out=true', JSON.stringify({ text }), undefined, undefined, 8e3)).arrayBuffer());
  /** A refusal can arrive as a success, in JSON or HTML. That is not a voice. */
  const voice = async (text: string, calm: boolean) => { const own = !calm && set.get(text); if (own) return own; const b = await sound(text, calm); if (b[0] !== 0xff && !/^(ID3|RIFF|OggS)/.test(String.fromCharCode(...b.subarray(0, 4)))) throw new Error('deepgram: no sound'); return b; };
  return {
    memory: memory((s, path, body) => call(s, path, body, undefined, { 'x-pinecone-api-version': '2025-10' }, 3e3), file, now),
    ready: async () => (await bases().catch(() => new Map())).has('deepgram'),
    async hear(audio, type) { const r = await (await call('deepgram', '/v1/listen?model=nova-3&language=multi&language_hint=en&language_hint=hi&smart_format=true&mip_opt_out=true', new Uint8Array(audio), type)).json() as { results?: { channels?: { alternatives?: { transcript?: unknown }[] }[] } }, t = r.results?.channels?.[0]?.alternatives?.[0]?.transcript; if (typeof t !== 'string') throw new Error('deepgram: no transcript'); return t; },
    async embed(texts) { const r = await (await call('pinecone', '/embed', JSON.stringify({ model: 'multilingual-e5-large', parameters: { input_type: 'query', truncate: 'END' }, inputs: texts.map(text => ({ text })) }), undefined, { 'x-pinecone-api-version': '2025-10' }, 3e3)).json() as { data?: { values?: number[] }[] }, v = r.data?.map(d => d.values); if (v?.length !== texts.length || v.some(x => !Array.isArray(x) || !x.length || x.length !== v[0]!.length || !x.every(Number.isFinite))) throw new Error('pinecone: no vectors'); return v as number[][]; },
    async write(rules, facts) {
      const body = JSON.stringify({ systemInstruction: { parts: [{ text: rules }] }, contents: [{ role: 'user', parts: [{ text: facts }] }], generationConfig: { maxOutputTokens: 200, temperature: 1.1, responseMimeType: 'application/json', responseJsonSchema: SCHEMA, thinkingConfig: { thinkingLevel: 'minimal' } } });
      const go = async (model: string) => { const r = await (await call('gemini', '/v1beta/models/' + model + ':generateContent', body, undefined, undefined, 3e3)).json() as { promptFeedback?: { blockReason?: string }; candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[] }; if (r.promptFeedback?.blockReason || /SAFETY|PROHIBITED|BLOCKLIST/.test(r.candidates?.[0]?.finishReason ?? '')) return { line: '', distress: true }; /* Google will not touch it, so it is no matter for a joke */ const v = JSON.parse(r.candidates?.[0]?.content?.parts?.map(c => c.text ?? '').join('') ?? '') as { line?: unknown; distress?: unknown; tender?: unknown; same_as?: unknown }; if (typeof v.line !== 'string' || typeof v.distress !== 'boolean') throw new Error('gemini: wrong shape'); return { line: v.line, distress: v.distress, ...(v.tender === true ? { tender: true } : {}), ...(Number.isInteger(v.same_as) ? { same_as: v.same_as as number } : {}) }; };
      let done = false; const first = go(BRAINS[0]).finally(() => { done = true; }), slow = new Promise<void>(r => { setTimeout(r, PATIENCE); first.catch(() => r()); }), failed = () => first.then(() => false, () => true);
      return Promise.any([first, slow.then(async () => { if (done && !await failed()) return first; return go(BRAINS[1]); })]);
    },
    speak: (parts, calm) => parts.map(s => voice(s, calm).catch((e: Error) => { if (e.name === 'TimeoutError') throw e; return voice(s, calm); })), // one more try: about 1 sentence in 100 is dropped
  };
}
