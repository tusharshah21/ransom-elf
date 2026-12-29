// The text version: for browsers without 3D, slow computers, and anyone who would rather read. The same elf, over the same call.
import { ago, type Tape } from '../../elf/nibs.ts';
import { CARDS, PROMISES, type PromiseId } from '../../elf/phrases.ts';
import { ask, breakOut, findElf, kept, label, write } from './call.ts';
import * as vault from './mockVault.ts';

export function start(why: string, card: PromiseId | null = null) {
  if (new URLSearchParams(location.search).has('slow')) why = 'This computer is slow at drawing the 3D room, so here he is in text. Same elf, same rules.';
  document.body.className = 'plain'; vault.start();
  document.body.innerHTML = '<main id="plain"><h1>RANSOM ELF</h1><p id="mock"></p><img id="cam" src="/nibs.jpg" width="480" height="360" alt="NIBS, a felt elf in an ugly jumper, looks into a security camera."><p id="why"></p><div id="talk" role="log" aria-live="polite"></div><div id="pick"></div><form id="say" autocomplete="off" hidden><label for="plea">Type your excuse to NIBS</label><input id="plea" maxlength="280" enterkeyhint="send"><button>send</button><small id="keep"></small></form><p><button id="cutters" type="button">Bolt cutters: break him out</button> <a href="/proof.html">Why he cannot let him go, in plain English</a></p></main>';
  const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!, cam = $<HTMLImageElement>('#cam'), log = $('#talk'), plea = $<HTMLInputElement>('#plea'), send = $<HTMLButtonElement>('#say button');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, voice = new Audio(); let tapes: Tape[] = [], turn = 0, promise: PromiseId = 'any', quiet = 0; // 2 straight after distress, 1 after the plain answer that follows it
  const line = (who: string, text: string) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = who + ' '; const words = document.createElement('span'); write(words, text); p.append(b, words); p.className = who === 'NIBS' ? 'his' : 'yours'; log.append(p); p.scrollIntoView({ block: 'nearest' }); };
  const act = (on: boolean) => { if (!calm) cam.src = on ? '/nibs.webp' : '/nibs.jpg'; };
  $('#why').textContent = why; $('#mock').textContent = label(null);
  void findElf().then(ok => { $('#keep').textContent = ok ? kept() + ' Google words his answers and may use what you said to improve its products.' : ''; });
  line('NIBS', 'I have your photo. I do not even have the key. They do not trust me. What did you promise this year? Pick a card.');
  for (const id of CARDS) { const b = document.createElement('button'); b.textContent = PROMISES[id].card; b.value = id; b.addEventListener('click', () => { promise = id; $('#pick').remove(); $('#say').hidden = false; line('YOU', 'I promised to ' + PROMISES[id].card + '.'); line('NIBS', 'Lovely. And why have you not done it?'); plea.focus(); }); $('#pick').append(b); } $<HTMLButtonElement>('#pick button[value="' + (card ?? CARDS.find(x => x === new URLSearchParams(location.search).get('card'))) + '"]')?.click(); if (!calm) { act(true); setTimeout(() => act(false), 4e3); }
  $('#cutters').addEventListener('click', async e => { const b = e.currentTarget as HTMLButtonElement; b.disabled = true; line('YOU', 'cut the lock.'); const a = await breakOut(); b.disabled = a.kind === 'locked'; if (a.kind !== 'refused') return line('LOCK', a.line); line('LOCK', 'REFUSED at ' + new Date(a.at).toLocaleTimeString('en-GB') + '. ELF really asked ' + a.to + '. The answer: ' + a.code + ', ' + a.says + '.'); if (!quiet) line('NIBS', 'I tried that last week.'); });
  $('#say').addEventListener('submit', async e => {
    e.preventDefault(); const said = plea.value.trim(); if (!said || send.disabled) return; plea.value = ''; send.disabled = true; voice.pause(); line('YOU', said);
    const r = await ask(said, { tapes, status: vault.status(), turn: turn++, now: Date.now(), promise, after: quiet === 2 }); quiet = r.mood === 'distress' ? 2 : !r.heard ? quiet : quiet === 2 ? 1 : 0;
    if (r.mood === 'new' && r.tape !== null) r.tapes[r.tape] = { ...r.tapes[r.tape], at: Date.now() };
    tapes = r.tapes; $('#mock').textContent = label({ ...r, real: { ...r.real, voice: true } }); send.disabled = false; plea.focus(); // no voice is promised here, so none is missing
    if (r.mood === 'repeat' && r.tape !== null) line('TAPE, ' + ago(Date.now() - (tapes[r.tape].at ?? NaN)) + ':', '"' + tapes[r.tape].text + '"'); line('NIBS', r.line);
    if (!quiet) act(true); const me = turn; let heard = false;
    for (let b = await r.next(); b && me === turn; b = await r.next()) { if (typeof b === 'string') continue; heard = true; voice.src = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); if (!await new Promise<boolean>(done => { voice.onended = () => done(true); voice.onpause = () => { if (!voice.ended) done(false); }; voice.play().catch(() => done(false)); })) break; }
    if (!heard) await new Promise(w => setTimeout(w, 4e3)); if (me === turn) act(false);
  });
}
