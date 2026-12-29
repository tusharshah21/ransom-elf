// Picks the room or the text version. The loading picture in index.html is already on screen by now.
const plain = (why: string) => import('./plain.ts').then(m => m.start(why));
if (new URLSearchParams(location.search).has('text')) void plain('');
else {
  const load = document.querySelector('#load')!; let waited = 0; // only while somebody is looking: a page opened in a background tab draws nothing, and that is not a slow computer
  const watch = setInterval(() => {
    if ((window as unknown as { elf?: { perf: { ready: boolean } } }).elf?.perf.ready) { clearInterval(watch); load.classList.add('gone'); setTimeout(() => load.remove(), 700); }
    else if (!document.hidden && (waited += 100) > 40e3) { clearInterval(watch); location.search = '?text&slow'; } // a fresh page, so nothing heavy stays behind
  }, 100);
  document.querySelector('#c')!.addEventListener('webglcontextlost', () => { location.search = '?text&slow'; });
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); // the loading picture first: heavy work now would hold it back
  import('./main.ts').catch(() => { clearInterval(watch); return plain('This browser cannot draw the 3D room, so here he is in text. Same elf, same rules.'); }); // asking first whether 3D works cost 0.4 s of its own
}
export {};
