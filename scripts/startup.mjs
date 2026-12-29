// How the page starts, from an empty cache: node scripts/startup.mjs <address> [runs] [profile]. A new browser each time.
// PICK=1 picks a card on the loading picture and answers the note. "Cards" then means from the ringing phone on.
import { chromium } from 'playwright';
const [url, runs = '5', prof] = process.argv.slice(2), rows = [];
for (let n = 0; n < +runs; n++) {
  const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-shader-disk-cache'] }), p = await (await b.newContext({ viewport: { width: 1536, height: 730 }, deviceScaleFactor: 1.25 })).newPage();
  await p.addInitScript(() => { // every frame the browser draws, from the very first
    const S = window.S = { f: [], room: 0, cards: 0, talk: 0 }; let drawn = 0; const loop = t => { const n = window.elf?.perf.frames ?? 0; if (!n || n !== drawn) S.f.push(performance.now()); drawn = n; /* below full quality the room skips every other chance to draw */ if (!S.room && document.querySelector('#load')?.classList.contains('gone')) S.room = performance.now(); if (!S.cards && (window.PICK ? /phone is ringing/ : /Pick a card/).test(document.querySelector('#caption')?.textContent)) S.cards = performance.now(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  });
  if (process.env.PICK) await p.addInitScript(() => { window.PICK = 1; });
  const c = await p.context().newCDPSession(p); if (prof) { await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 1000 }); await c.send('Profiler.start'); }
  await p.goto('data:text/html,<h1>warm</h1>'); await p.waitForTimeout(1500); // the browser itself has started, as it has for any visitor; the page, its files and its shaders are new
  await p.goto(url, { waitUntil: 'commit' }); if (process.env.PICK) { await p.waitForTimeout(1500); const t = Date.now(); await p.locator('#load button').first().click(); console.log('the card answered after ' + (Date.now() - t) + ' ms'); if (await p.waitForSelector('#ask:not([hidden])', { timeout: 3e3 }).catch(() => 0)) { await p.waitForTimeout(700); await p.click('#ask .type'); } } await p.waitForFunction(() => S.cards && performance.now() > S.cards + 5000, null, { timeout: 90e3, polling: 250 });
  if (prof) { const { profile } = await c.send('Profiler.stop'); (await import('node:fs')).writeFileSync(prof, JSON.stringify(profile)); }
  const r = await p.evaluate(() => { const seen = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0, g = S.f.map((t, i) => [t, t - Math.max(seen, S.f[i - 1] ?? 0)]), worst = (a, z) => Math.round(Math.max(0, ...g.filter(([t]) => t > a && t <= z).map(x => x[1]))), fps = (a, z) => +((S.f.filter(t => t > a && t <= z).length - 1) / ((z - a) / 1000)).toFixed(1), e = performance.now();
    return { paint: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1), room: Math.round(S.room), freezeLoading: worst(seen, S.room), openingFps: fps(S.room, S.cards), openingWorst: worst(S.room, S.cards), cardsFps: fps(S.cards, e), cardsWorst: worst(S.cards, e), over100: g.filter(([t, d]) => d > 100).length, late: g.filter(([t, d]) => t > S.room && d > 90).map(([t, d]) => Math.round(t - S.room) + ':' + Math.round(d)).join(' '), long: g.filter(([t, d]) => t <= S.room && d > 250).map(([t, d]) => Math.round(t - d) + ':' + Math.round(d)).join(' '), took: window.elf.perf.took + '', level: window.elf.perf.level(), made: window.elf.perf.frames, gl: n0() }; function n0() { const x = window.elf.renderer.getContext(), i = x.getExtension('WEBGL_debug_renderer_info'); return x.getParameter(i.UNMASKED_RENDERER_WEBGL).slice(0, 60); } });
  rows.push(r); console.log(JSON.stringify(r)); await b.close();
}
console.table(rows.map(({ gl, ...r }) => r));
