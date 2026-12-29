// The page's side of the conversation: one call to ELF, and what the visitor is told about it. Shared by the room and the text version.
import type { Answer as Answered } from '../../elf/breakout.ts';
import { worrying } from '../../elf/care.ts';
import { ordinary, respond, type Tape } from '../../elf/nibs.ts';
import { demand, type PromiseId } from '../../elf/phrases.ts';
import type { News, Told } from '../../elf/talk.ts';
import type { Status } from '../../vault/rules.ts';

/** `?live` shows the real contract. Anything else is judge mode: made-up data, in this browser only, with no way to reach a real contract. */
export const LIVE = new URLSearchParams(location.search).has('live');
export const DEMO = 'DEMO: fictional hostage';
/** A random number, not a name. A real contract keeps it in this browser until the contract ends; otherwise it lasts as long as the page. */
const visit = (LIVE && localStorage.getItem('visit')) || Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); if (LIVE) localStorage.setItem('visit', visit);
let calls = 0; if (!LIVE) addEventListener('pagehide', () => { if (calls) navigator.sendBeacon('/api/bye', JSON.stringify({ visit })); });

/** null until ELF has been asked. False means ELF has no ears here. */
export const elf = { ears: null as boolean | null, file: false, cutters: null as boolean | null };
let probe: Promise<boolean> | null = null;
export const findElf = () => probe ??= fetch('/api/nibs', { signal: AbortSignal.timeout(8e3) }).then(async r => { const v = r.ok ? await r.json() as { ears?: boolean; file?: boolean; cutters?: boolean } : {}; elf.cutters = v.cutters === true; elf.file = v.file === true; return elf.ears = v.ears === true; }).catch(() => elf.ears = false);
/** What is stored, where and for how long. It must match elf/memory.ts. */
export const kept = () => !elf.file ? 'Nothing you say is stored.' : LIVE ? 'Stored: your words and the time, at Pinecone, under a random number, until your contract ends.' : 'Stored: your words and the time, at Pinecone, under a random number. Deleted when you leave, after 24 hours at most.';

/** The bolt cutters: ELF asks for the hostage's connector. Nothing is sent along. */
export const breakOut = () => fetch('/api/breakout', { method: 'POST', signal: AbortSignal.timeout(12e3) }).then(async r => { const a = await r.json() as Answered['body']; if (typeof (a.kind === 'refused' ? a.says : a.line) !== 'string') throw new Error('nonsense'); return a; }).catch((): Answered['body'] => elf.cutters ? { kind: 'silent', line: 'ELF did not answer, so nothing was tried and nothing is claimed.' } : { kind: 'none', line: 'There is no lock here to cut. The cutters only work on the real site.' });

/** Puts words on the page. The helpline's address becomes a link that can be tapped; everything else stays plain text. */
export function write(el: HTMLElement, text: string) {
  const HELP = 'findahelpline.com', all = document.createElement('span'); text.split(HELP).forEach((s, i) => { if (i) { const a = document.createElement('a'); a.href = 'https://' + HELP; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = HELP; all.append(a); } all.append(s); }); el.replaceChildren(all);
}

const to64 = async (b: Blob) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export interface Scene { tapes: Tape[]; status: Status; turn: number; now: number; promise: PromiseId; /** The message before this one was distress. */ after: boolean }
/** An answer, and his voice, sentence by sentence. Words come back instead of a sound when his voice failed for them; null means there is no more. */
export interface Answer extends Told { next(): Promise<ArrayBuffer | string | null> }
const plain = (line: string, tapes: Tape[]): Answer => ({ heard: '', line, mood: 'talk', tape: null, tapes, real: { ears: false, memory: false, brain: false, voice: false }, ms: {}, next: async () => null });
/** Asks ELF. Without ELF, or when it is down, typed words get the scripted elf in this browser. `heard` is told what the microphone said, as soon as that is known. */
export async function ask(said: string | Blob, at: Scene, heard: (text: string) => void = () => {}): Promise<Answer> {
  let sorry = 'The line is terrible. I heard none of that. Type it instead.', text = typeof said === 'string' ? said : ''; // what a lost recording said is not known, so these lines are never jokes
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), text ? worrying(text) ? 5e3 : 15e3 : 30e3);
  if (elf.ears !== false || LIVE) try {
    calls++; const r = await fetch('/api/plea', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop.signal, body: JSON.stringify({ visit, live: LIVE, now: at.now, turn: at.turn, promise: at.promise, after: at.after, tapes: at.tapes, status: { ...at.status, deadlineAt: undefined, warningEndsAt: undefined }, ...(typeof said === 'string' ? { text: said } : { audio: await to64(said), type: said.type }) }) });
    if (r.ok && r.body) {
      const news = lines(r.body), sounds: (ArrayBuffer | string)[] = []; let over = false, wake = () => {};
      for (let x; !(x = await news.next()).done;) { const n = x.value; // not for await: leaving that loop would close the stream, and with it the rest of his voice
        if ('heard' in n) { heard(text = n.heard); continue; } const told = 'told' in n ? n.told : null; if (typeof told?.line !== 'string' || !Array.isArray(told.tapes)) break;
        void (async () => { try { for await (const s of news) { if (!('sound' in s)) continue; if (s.sound === null) told.real.voice = false; sounds.push(s.sound === null ? s.text : Uint8Array.from(atob(s.sound), c => c.charCodeAt(0)).buffer); wake(); } } catch { /* the line dropped: what arrived is still played */ } over = true; wake(); })();
        return { ...told, next: async () => { while (!sounds.length && !over) { let t; await new Promise<void>(w => { wake = w; t = setTimeout(() => { over = true; told.real.voice = false; stop.abort(); w(); }, 6e3); }); clearTimeout(t); } return sounds.shift() ?? null; } }; // a stalled voice is given up, so the words are not kept back
      }
    } else if (r.status === 429) { if (!text) sorry = 'That one did not get through. Wait a minute, then try again.'; else if (!at.after && ordinary(text)) return plain((await r.json() as { line?: string }).line ?? sorry, at.tapes); }
  } catch { /* below */ } finally { clearTimeout(late); }
  if (!text) return plain(sorry, at.tapes);
  const { reply, tapes } = respond(text, at.tapes, at.status, at.turn, undefined, at.now, { after: at.after, promise: at.promise }); if (reply.mood !== 'distress') await new Promise(r => setTimeout(r, 900)); return { ...plain(reply.line + (reply.mood === 'new' ? ' ' + demand(at.promise, at.turn) : ''), tapes), heard: text, mood: reply.mood, tape: reply.tape };
}
async function* lines(body: ReadableStream<Uint8Array>): AsyncGenerator<News> { const read = body.pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>).getReader(); let rest = ''; for (;;) { const { value, done } = await read.read(); if (done) return; rest += value; const all = rest.split('\n'); rest = all.pop()!; for (const l of all) if (l) yield JSON.parse(l) as News; } }
/** The corner label. It names a part as a mock only while that part really is one. */
export const label = (r: Told | null, box = false) => { const no = [!r || r.real.brain || r.mood === 'distress' || r.mood === 'talk' /* fixed text on purpose */ ? '' : 'words', !r || r.real.voice ? '' : 'voice', box ? 'Box' : ''].filter(Boolean); return (LIVE ? 'VAULT is real' : DEMO) + (no.length ? '. MOCK ' + no.join(' and ') : ''); };
