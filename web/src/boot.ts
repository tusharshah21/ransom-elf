// Picks the room or the text version. The loading picture in index.html is already on screen by now, and its cards work from here on.
const text = new URLSearchParams(location.search).has('text');
const taps: HTMLButtonElement[] = [], early = (e: Event) => { const b = (e.target as Element).closest<HTMLButtonElement>('#load button'); if (b) { taps.at(-1)?.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', 'true'); taps.push(b); } }; addEventListener('click', early); // a tap that comes before the code behind the cards is kept, and given to it below
if (!text) await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); // the loading picture first: heavy work now would hold it back
const { cool, door } = await import('./door.ts'); removeEventListener('click', early); taps.at(-1)?.click();
const plain = (why: string) => { door.open = true; cool(); return import('./plain.ts').then(m => m.start(why, door.card)); }, slow = () => { location.search = '?text&slow' + (door.card ? '&card=' + door.card : ''); };
if (text) void plain('');
else {
  const load = document.querySelector('#load')!; let waited = 0; // only while somebody is looking: a page opened in a background tab draws nothing, and that is not a slow computer
  const watch = setInterval(() => {
    if ((window as unknown as { elf?: { perf: { ready: boolean } } }).elf?.perf.ready) { clearInterval(watch); door.open = true; load.classList.add('gone'); setTimeout(() => load.remove(), 700); }
    else if (!document.hidden && (waited += 100) > 40e3) { clearInterval(watch); slow(); } // a fresh page, so nothing heavy stays behind
  }, 100);
  document.querySelector('#c')!.addEventListener('webglcontextlost', slow);
  import('./main.ts').catch(() => { clearInterval(watch); return plain('This browser cannot draw the 3D room, so here he is in text. Same elf, same rules.'); }); // asking first whether 3D works cost 0.4 s of its own
}
export {};
