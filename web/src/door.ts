// What a visitor can already do while the room is being built: pick a card and answer the note about recordings. Nothing here draws. The room takes over when it opens.
import { CARDS, type PromiseId } from '../../elf/phrases.ts';
import { elf, findElf, LIVE } from './call.ts';

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!, note = $('#ask');
export const MIC = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } };
export const door = {
  /** Picked while loading. The room uses it once. */ card: null as PromiseId | null, /** The loading picture is gone. */ open: false,
  /** Only "Use my voice" is agreement. */ agreed: false, /** "I'll type" was pressed and the typing slip has not been opened yet. */ type: false, /** The browser is asking about the microphone. */ busy: false, /** It said no. */ failed: false,
  /** The line stays warm, but muted, until the first excuse, so that not one word of it is lost. */ warmed: null as MediaStream | null,
  /** The room listens here. */ asked: () => {}, answered: () => {},
};
export const cool = () => { door.warmed?.getTracks().forEach(t => t.stop()); door.warmed = null; };
/** The note about recordings. Nothing is recorded, and the browser is not asked for the microphone, before somebody has pressed "Use my voice". Lifting the phone is not agreement. */
export const closeAsk = () => { note.hidden = true; };
let shownAt = 0; const readIt = () => performance.now() - shownAt > 600; // the second half of a double click is not an answer
export function showAsk() { if (!note.hidden) return; $('#ask-file').hidden = !elf.file; $('#ask-kept').textContent = !elf.file ? 'The words: not stored.' : LIVE ? 'The words: when your contract ends.' : 'The words: when you leave, after 24 hours at most.'; note.hidden = false; shownAt = performance.now(); note.focus({ preventScroll: true }); }
$('#ask .voice').addEventListener('click', async () => {
  if (!readIt()) return; closeAsk(); door.agreed = door.busy = true; door.failed = false; door.asked();
  try { cool(); const w = door.warmed = await navigator.mediaDevices.getUserMedia(MIC); for (const t of w.getTracks()) t.enabled = false; setTimeout(() => { if (door.warmed === w) cool(); }, 120e3); } catch { door.failed = true; }
  door.busy = false; door.answered();
});
$('#ask .type').addEventListener('click', () => { if (readIt()) { closeAsk(); door.type = true; door.answered(); } });

const cards = [...document.querySelectorAll<HTMLButtonElement>('#load button')]; if (LIVE) for (const c of cards) c.remove(); // a real contract has its promise already
for (const c of cards) c.addEventListener('click', async () => {
  const id = CARDS.find(x => x === c.value); if (!id || door.open) return; door.card = id; for (const x of cards) x.setAttribute('aria-pressed', String(x === c));
  if (await findElf() && !door.open && !door.agreed && !door.type) showAsk();
});
