// Picks the room or the text version. The loading picture in index.html is already on screen by now.
const plain = (why: string) => import('./plain.ts').then(m => m.start(why));
const can3d = () => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } };
if (new URLSearchParams(location.search).has('text')) void plain('');
else if (!can3d()) void plain('This browser cannot draw the 3D room, so here he is in text. Same elf, same rules.');
else import('./main.ts').then(() => {
  const load = document.querySelector('#load')!, at = performance.now(), watch = setInterval(() => {
    if ((window as unknown as { elf: { perf: { frames: number } } }).elf.perf.frames > 2) { clearInterval(watch); load.classList.add('gone'); setTimeout(() => load.remove(), 700); }
    else if (performance.now() - at > 15e3) { clearInterval(watch); location.search = '?text&slow'; } // a fresh page, so nothing heavy stays behind
  }, 100);
  document.querySelector('#c')!.addEventListener('webglcontextlost', () => { location.search = '?text&slow'; });
}).catch(() => plain('The 3D room did not start, so here he is in text. Same elf, same rules.'));
export {};
