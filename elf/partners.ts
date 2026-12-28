// The outside services NIBS uses, each through Fly's connector gateway, so ELF never holds a key. Any failure throws and the caller falls back.
import { memory, type Memory } from './memory.ts';

export interface Partners { memory: Memory; /** Are the ears connected? */ ready(): Promise<boolean>; hear(audio: Uint8Array, type: string): Promise<string>; embed(texts: string[]): Promise<number[][]>; write(rules: string, facts: string): Promise<{ line: string; distress: boolean }>; speak(text: string, calm: boolean): Promise<Uint8Array> }
export type Service = 'deepgram' | 'pinecone' | 'gemini';

// ponytail: my pick until Tushar chooses from the auditions.
export const VOICE = 'aura-2-draco-en', CALM_VOICE = 'aura-2-athena-en';
const BRAIN = 'gemini-3.5-flash-lite', SCHEMA = { type: 'object', properties: { line: { type: 'string' }, distress: { type: 'boolean' } }, required: ['line', 'distress'] };

/** `allow` counts one call against the day's budget and throws when it is spent. */
export function partners(gateway: string, allow: (s: Service) => void, ask: typeof fetch = fetch, now = Date.now, file = false): Partners {
  let list: { at: number; v: Promise<Map<string, string>> } | null = null;
  const bases = () => { if (list && now() - list.at < 60e3) return list.v; const v = (async () => { const r = await ask(gateway + '/v1/gateway/list', { signal: AbortSignal.timeout(3e3) }); if (!r.ok) throw new Error('gateway ' + r.status); const l = await r.json() as { connections?: { provider: string; gateway_base_url: string }[] }; return new Map((l.connections ?? []).map(c => [c.provider, c.gateway_base_url.replace(/\/$/, '')])); })(); list = { at: now(), v }; v.catch(() => { list = null; }); return v; };
  async function call(s: Service, path: string, body: string | Uint8Array<ArrayBuffer>, type = 'application/json', more: Record<string, string> = {}, ms = 6e3) {
    const base = (await bases()).get(s); if (!base) throw new Error(s + ' is not connected'); allow(s);
    const r = await ask(base + path, { method: 'POST', headers: { 'content-type': type, ...more }, body, signal: AbortSignal.timeout(ms), redirect: 'error' }); if (!r.ok) throw new Error(s + ' ' + r.status); return r;
  }
  return {
    memory: memory((s, path, body) => call(s, path, body, undefined, { 'x-pinecone-api-version': '2025-10' }, 3e3), file, now),
    ready: async () => (await bases().catch(() => new Map())).has('deepgram'),
    async hear(audio, type) { const r = await (await call('deepgram', '/v1/listen?model=nova-3&language=multi&language_hint=en&language_hint=hi&smart_format=true&mip_opt_out=true', new Uint8Array(audio), type)).json() as { results?: { channels?: { alternatives?: { transcript?: unknown }[] }[] } }, t = r.results?.channels?.[0]?.alternatives?.[0]?.transcript; if (typeof t !== 'string') throw new Error('deepgram: no transcript'); return t; },
    async embed(texts) { const r = await (await call('pinecone', '/embed', JSON.stringify({ model: 'multilingual-e5-large', parameters: { input_type: 'query', truncate: 'END' }, inputs: texts.map(text => ({ text })) }), undefined, { 'x-pinecone-api-version': '2025-10' }, 3e3)).json() as { data?: { values?: number[] }[] }, v = r.data?.map(d => d.values); if (v?.length !== texts.length || v.some(x => !Array.isArray(x) || x.length !== v[0]!.length)) throw new Error('pinecone: no vectors'); return v as number[][]; },
    async write(rules, facts) { const r = await (await call('gemini', '/v1beta/interactions', JSON.stringify({ model: BRAIN, store: false, system_instruction: rules, input: facts, generation_config: { thinking_level: 'minimal', max_output_tokens: 200 }, response_format: { type: 'text', mime_type: 'application/json', schema: SCHEMA } }), undefined, { 'api-revision': '2026-05-20' }, 4e3)).json() as { steps?: { content?: { text?: string }[] }[] }, v = JSON.parse(r.steps?.at(-1)?.content?.map(c => c.text ?? '').join('') ?? '') as { line?: unknown; distress?: unknown }; if (typeof v.line !== 'string' || typeof v.distress !== 'boolean') throw new Error('gemini: wrong shape'); return { line: v.line, distress: v.distress }; },
    async speak(text, calm) { return new Uint8Array(await (await call('deepgram', '/v1/speak?model=' + (calm ? CALM_VOICE : VOICE) + '&encoding=mp3&mip_opt_out=true', JSON.stringify({ text }))).arrayBuffer()); },
  };
}
