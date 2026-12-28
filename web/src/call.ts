// The page's side of the conversation: one call to ELF, and what the visitor is told about it. Shared by the room and the text version.
import { respond, type Tape } from '../../elf/nibs.ts';
import type { Told } from '../../elf/talk.ts';
import type { Status } from '../../vault/rules.ts';

/** `?live` shows the real contract. Anything else is judge mode: made-up data, in this browser only, with no way to reach a real contract. */
export const LIVE = new URLSearchParams(location.search).has('live');
export const DEMO = 'DEMO: fictional hostage';
/** A random number, not a name. A real contract keeps it in this browser until the contract ends; otherwise it lasts as long as the page. */
const visit = (LIVE && localStorage.getItem('visit')) || Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); if (LIVE) localStorage.setItem('visit', visit);
let calls = 0; if (!LIVE) addEventListener('pagehide', () => { if (calls) navigator.sendBeacon('/api/bye', JSON.stringify({ visit })); });

/** null until ELF has been asked. False means ELF has no ears here. */
export const elf = { ears: null as boolean | null, file: false };
let probe: Promise<boolean> | null = null;
export const findElf = () => probe ??= fetch('/api/nibs', { signal: AbortSignal.timeout(8e3) }).then(async r => { const v = r.ok ? await r.json() as { ears?: boolean; file?: boolean } : {}; elf.file = v.file === true; return elf.ears = v.ears === true; }).catch(() => elf.ears = false);
/** What is stored, where and for how long. It must match elf/memory.ts. */
export const kept = () => !elf.file ? 'Nothing you say is stored.' : LIVE ? 'Stored: your words and the time, at Pinecone, under a random number, until your contract ends.' : 'Stored: your words and the time, at Pinecone, under a random number. Deleted when you leave, after 24 hours at most.';

const to64 = async (b: Blob) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export interface Scene { tapes: Tape[]; status: Status; turn: number; date: string }
/** Asks ELF. Without ELF, or when it is down, typed words get the scripted elf in this browser. */
export async function ask(said: string | Blob, at: Scene): Promise<Told> {
  const plain = (l: string): Told => ({ heard: '', line: l, mood: 'talk', tape: null, tapes: at.tapes, audio: null, real: { ears: false, memory: false, brain: false, voice: false }, ms: {} });
  let sorry = 'The line is terrible. Type it instead, I will read it with contempt.';
  if (elf.ears !== false || LIVE) try {
    calls++; const r = await fetch('/api/plea', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(20e3), body: JSON.stringify({ visit, live: LIVE, date: at.date, turn: at.turn, tapes: at.tapes, status: { ...at.status, deadlineAt: undefined, warningEndsAt: undefined }, ...(typeof said === 'string' ? { text: said } : { audio: await to64(said), type: said.type }) }) });
    if (r.ok) return await r.json() as Told; if (r.status === 429 || r.status === 503) { sorry = (await r.json() as { line?: string }).line ?? sorry; if (r.status === 429) return plain(sorry); }
  } catch { /* below */ }
  if (typeof said !== 'string') return plain(sorry);
  const { reply, tapes } = respond(said, at.tapes, at.status, at.turn); await new Promise(r => setTimeout(r, 900)); return { ...plain(reply.line), heard: said, mood: reply.mood, tape: reply.tape, tapes };
}
/** The corner label. It names a part as a mock only while that part really is one. */
export const label = (r: Told | null, box = false) => { const no = [!r || r.real.brain || r.mood === 'distress' || r.mood === 'talk' /* fixed text on purpose */ ? '' : 'words', !r || r.real.voice ? '' : 'voice', box ? 'Box' : ''].filter(Boolean); return (LIVE ? 'VAULT is real' : DEMO) + (no.length ? '. MOCK ' + no.join(' and ') : ''); };
