// The text version: for browsers without 3D, slow computers, and anyone who would rather read. The same elf, over the same call.
import type { Tape } from '../../elf/nibs.ts';
import { ask, elf, findElf, kept, label } from './call.ts';
import * as vault from './mockVault.ts';

export function start(why: string) {
  if (new URLSearchParams(location.search).has('slow')) why = 'This computer is slow at drawing the 3D room, so here he is in text. Same elf, same rules.';
  document.body.className = 'plain'; vault.start();
  document.body.innerHTML = '<main id="plain"><h1>RANSOM ELF</h1><p id="mock"></p><img id="cam" src="/nibs.jpg" width="480" height="360" alt="NIBS, a felt elf in an ugly jumper, looks into a security camera."><p id="why"></p><div id="talk" role="log" aria-live="polite"></div><form id="say" autocomplete="off"><label for="plea">Type your excuse to NIBS</label><input id="plea" maxlength="280" enterkeyhint="send"><button>send</button><small id="keep"></small></form></main>';
  const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!, cam = $<HTMLImageElement>('#cam'), log = $('#talk'), plea = $<HTMLInputElement>('#plea'), send = $<HTMLButtonElement>('#say button');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, voice = new Audio(); let tapes: Tape[] = [], turn = 0;
  const line = (who: string, text: string) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = who + ' '; p.append(b, text); p.className = who === 'NIBS' ? 'his' : 'yours'; log.append(p); p.scrollIntoView({ block: 'nearest' }); };
  const act = (on: boolean) => { if (!calm) cam.src = on ? '/nibs.webp' : '/nibs.jpg'; };
  $('#why').textContent = why; $('#mock').textContent = label(null);
  void findElf().then(ok => { $('#keep').textContent = ok ? kept() + ' Google words his answers and may use what you said to improve its products.' : ''; });
  line('NIBS', 'I have your photo. I do not even have the key. They do not trust me. Go on, why have you not done it?'); if (!calm) { act(true); setTimeout(() => act(false), 4e3); }
  $('#say').addEventListener('submit', async e => {
    e.preventDefault(); const said = plea.value.trim(); if (!said || send.disabled) return; plea.value = ''; send.disabled = true; voice.pause(); line('YOU', said);
    const r = await ask(said, { tapes, status: vault.status(), turn: turn++, date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }), promise: 'any' });
    if (r.mood === 'new' && r.tape !== null) r.tapes[r.tape] = { ...r.tapes[r.tape], date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) };
    tapes = r.tapes; $('#mock').textContent = label({ ...r, real: { ...r.real, voice: true } }); send.disabled = false; plea.focus(); // no voice is promised here, so none is missing
    if (r.mood === 'repeat' && r.tape !== null) line('TAPE', '"' + tapes[r.tape].text + '"'); line('NIBS', r.line);
    const serious = r.mood === 'distress'; if (!serious) act(true); const me = turn; let heard = false;
    for (let b = await r.next(); b && me === turn; b = await r.next()) { heard = true; voice.src = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); if (!await new Promise<boolean>(done => { voice.onended = () => done(true); voice.onpause = () => { if (!voice.ended) done(false); }; voice.play().catch(() => done(false)); })) break; }
    if (!heard) await new Promise(w => setTimeout(w, 4e3)); if (me === turn) act(false);
  });
  if (elf.ears === null) plea.focus({ preventScroll: true });
}
