// The outside services NIBS uses, each through Fly's connector gateway, so ELF never holds a key. Any failure throws and the caller falls back.
import { memory, type Memory } from './memory.ts';

export interface Partners { memory: Memory; /** Are the ears connected? */ ready(): Promise<boolean>; hear(audio: Uint8Array, type: string): Promise<string>; embed(texts: string[]): Promise<number[][]>; write(rules: string, facts: string, turn?: Turn): Promise<{ line: string; distress: boolean; /** Is it about their body, health, money or grief? */ tender?: boolean; /** Which old excuse this is again, counted from 1. 0 for none. */ same_as?: number }>; /** One promise for each part, in order, all started at once. */ speak(parts: string[], calm: boolean): Promise<Uint8Array>[]; /** For the log: a cause and a time, never a word anybody said. */ note?(what: string, ms?: number): void }
export type Service = 'deepgram' | 'pinecone' | 'gemini';
/** What one excuse may still cost at Gemini: calls, and milliseconds until nobody would wait any longer. */
export interface Turn { calls: number; ms(): number }

// ponytail: my pick until Tushar chooses from the auditions.
export const VOICE = 'aura-2-draco-en', CALM_VOICE = 'aura-2-athena-en';
// Fly's connector refuses Google's newer Interactions route, so this is generateContent.
export const BRAINS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
/** How long the first model has before the second is asked as well. */
const PATIENCE = 1800;
/** How long one call may take. */
const PATIENT = 5e3;
const SCHEMA = { type: 'object', properties: { same_as: { type: 'integer', description: 'The number of the old excuse that gives the same reason. 0 if none, or if there are no old excuses.' }, line: { type: 'string' }, distress: { type: 'boolean' }, tender: { type: 'boolean' } }, required: ['same_as', 'line', 'distress', 'tender'] };

/** Fly's connector holds speech back until all of it is made, so a long line is asked for in sentences, side by side. */
export function pieces(text: string) { const out: string[] = []; for (const s of text.trim().split(/(?<=[.!?])\s+/)) if (out.length && out.at(-1)!.length < 20) out[out.length - 1] += ' ' + s; else out.push(s); return out.filter(Boolean); }

/** Google's answer as we need it. Small slips of form are fine: a code fence, "true" in quotes, a number as text. Without a clear view on distress it is no answer. */
function answer(v: unknown) {
  const r = (v ?? {}) as { promptFeedback?: { blockReason?: string }; candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[] }, c = r.candidates?.[0];
  if (r.promptFeedback?.blockReason || /SAFETY|PROHIBITED|BLOCKLIST/.test(c?.finishReason ?? '')) return { line: '', distress: true }; // Google will not touch it, so it is no matter for a joke
  const text = c?.content?.parts?.map(x => x.text ?? '').join('') ?? '', o = JSON.parse(/\{[^]*\}/.exec(text)?.[0] ?? '') as Record<string, unknown>, yes = (x: unknown) => x === true || x === 'true' ? true : x === false || x === 'false' ? false : undefined, distress = yes(o.distress), n = typeof o.same_as === 'string' ? Number.parseInt(o.same_as, 10) : o.same_as;
  if (typeof o.line !== 'string' || distress === undefined) throw new Error('bad form');
  return { line: o.line, distress, ...(yes(o.tender) ? { tender: true } : {}), ...(Number.isInteger(n) ? { same_as: n as number } : {}) };
}

const MOST = 4e6;
/** The whole answer, unless it is absurdly large. */
async function whole(r: Response) { const all: Uint8Array[] = []; let n = 0; for await (const c of r.body ?? []) { if ((n += c.length) > MOST) throw new Error('an answer that never ends'); all.push(c); } return new Response(Buffer.concat(all)); }

/** `allow` counts one call against the day's budget and throws when it is spent. */
export function partners(gateway: string, allow: (s: Service) => void, ask: typeof fetch = fetch, now = Date.now, file = false, /** Recordings of his set phrases, by their text. */ set: ReadonlyMap<string, Uint8Array> = new Map(), note: (what: string, ms?: number) => void = () => {}): Partners {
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
    note,
    memory: memory((s, path, body) => call(s, path, body, undefined, { 'x-pinecone-api-version': '2025-10' }, 3e3), file, now),
    ready: async () => (await bases().catch(() => new Map())).has('deepgram'),
    async hear(audio, type) { const r = await (await call('deepgram', '/v1/listen?model=nova-3&language=multi&language_hint=en&language_hint=hi&smart_format=true&mip_opt_out=true', new Uint8Array(audio), type)).json() as { results?: { channels?: { alternatives?: { transcript?: unknown }[] }[] } }, t = r.results?.channels?.[0]?.alternatives?.[0]?.transcript; if (typeof t !== 'string') throw new Error('deepgram: no transcript'); return t; },
    async embed(texts) { const r = await (await call('pinecone', '/embed', JSON.stringify({ model: 'multilingual-e5-large', parameters: { input_type: 'query', truncate: 'END' }, inputs: texts.map(text => ({ text })) }), undefined, { 'x-pinecone-api-version': '2025-10' }, 3e3)).json() as { data?: { values?: number[] }[] }, v = r.data?.map(d => d.values); if (v?.length !== texts.length || v.some(x => !Array.isArray(x) || !x.length || x.length !== v[0]!.length || !x.every(Number.isFinite))) throw new Error('pinecone: no vectors'); return v as number[][]; },
    async write(rules, facts, turn = { calls: 2, ms: () => PATIENT }) {
      const body = JSON.stringify({ systemInstruction: { parts: [{ text: rules }] }, contents: [{ role: 'user', parts: [{ text: facts }] }], generationConfig: { maxOutputTokens: 300, temperature: 1.1, responseMimeType: 'application/json', responseJsonSchema: SCHEMA, thinkingConfig: { thinkingLevel: 'minimal' } } });
      const go = async (model: string) => {
        if (turn.calls-- <= 0) throw new Error('no calls left for this excuse');
        const t = now(), log = (cause: string) => { note('gemini ' + model + ': ' + cause, now() - t); };
        try { const r = answer(await (await call('gemini', '/v1beta/models/' + model + ':generateContent', body, undefined, undefined, Math.max(1, Math.round(Math.min(PATIENT, turn.ms()))))).json()); log('ok'); return r; }
        catch (e) { const m = String((e as Error).message), code = /^gemini (\d+)/.exec(m)?.[1]; log(code === '429' ? 'rate limited' : code === '503' || code === '529' ? 'overloaded' : code ? 'refused with ' + code : (e as Error).name === 'TimeoutError' ? 'too slow' : /spent/.test(m) ? 'our daily budget is spent' : /^bad form/.test(m) || e instanceof SyntaxError ? 'badly formed' : 'no connection'); throw e; }
      };
      let done = false; const first = go(BRAINS[0]).finally(() => { done = true; }), slow = new Promise<void>(r => { setTimeout(r, PATIENCE); first.catch(() => r()); }), failed = () => first.then(() => false, () => true);
      return Promise.any([first, slow.then(async () => { if (done && !await failed()) return first; return go(BRAINS[1]); })]);
    },
    speak: (parts, calm) => parts.map(s => voice(s, calm).catch((e: Error) => { if (e.name === 'TimeoutError') throw e; return voice(s, calm); })), // one more try: about 1 sentence in 100 is dropped
  };
}
